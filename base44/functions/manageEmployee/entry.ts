import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Управление сотрудниками бизнеса на сервере.
 * Права проверяются здесь, а не только в браузере: владелец бизнеса,
 * администратор-сотрудник или сотрудник с правом manage_employees.
 * Свой профиль сотрудник может менять сам — но только безопасные поля.
 */

const EDITABLE_FIELDS = [
  'name', 'full_name', 'user_email', 'phone', 'phone2', 'whatsapp', 'telegram',
  'age', 'address', 'avatar_url', 'profile_sticker', 'profile_frame',
  'role', 'role_id', 'permissions', 'is_admin', 'is_active', 'is_frozen', 'deleted_at',
  'salary_per_box', 'salary_method', 'salary_rate',
  'login_session_token', 'change_history', 'last_login_at', 'device_info', 'description',
];

// Поля, которые сотрудник может менять в собственной карточке.
const SELF_FIELDS = [
  'name', 'full_name', 'phone', 'phone2', 'whatsapp', 'telegram', 'age', 'address',
  'avatar_url', 'profile_sticker', 'profile_frame',
  'last_login_at', 'device_info', 'description',
];

function pick(source: any, fields: string[]) {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const f of fields) {
    if (source[f] !== undefined) out[f] = source[f];
  }
  return out;
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes).map(b => chars[b % chars.length]).join('');
}

async function isActiveMember(base44, user, businessId) {
  if (user.role === 'admin' || user.data?.is_platform_admin === true) return true;
  const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
  const business = businesses[0];
  if (!business) return false;
  if (String(business.owner_email || '').toLowerCase() === String(user.email || '').toLowerCase()) return true;
  const employees = await base44.asServiceRole.entities.Employee.filter({ business_id: businessId });
  return employees.some(
    (e) => String(e.user_email || '').toLowerCase() === String(user.email || '').toLowerCase()
      && e.is_active !== false && !e.is_frozen
  );
}

async function authorize(base44, user, businessId) {
  if (user.role === 'admin' || user.data?.is_platform_admin === true) {
    return { ok: true, privileged: true };
  }

  const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
  const business = businesses[0];
  if (!business) return { ok: false, status: 404, error: 'Business not found' };

  if (String(business.owner_email || '').toLowerCase() === String(user.email || '').toLowerCase()) {
    return { ok: true, business, privileged: true };
  }

  const employees = await base44.asServiceRole.entities.Employee.filter({ business_id: businessId });
  const me = employees.find(
    (e) => String(e.user_email || '').toLowerCase() === String(user.email || '').toLowerCase()
      && e.is_active !== false && !e.is_frozen
  );
  if (!me) return { ok: false, status: 403, error: 'Forbidden' };

  if (me.is_admin) return { ok: true, business, me, privileged: true };

  let rolePermissions = {};
  if (me.role_id) {
    const roles = await base44.asServiceRole.entities.Role.filter({ id: me.role_id });
    rolePermissions = roles[0]?.permissions || {};
  }
  const effective = {
    ...rolePermissions,
    ...Object.fromEntries(
      Object.entries(me.permissions || {}).filter(([, v]) => v !== undefined)
    ),
  };
  if (effective.manage_employees === true) return { ok: true, business, me, privileged: false };

  return { ok: false, status: 403, error: 'Forbidden' };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const businessId = body.business_id;

    if (!businessId) {
      return Response.json({ error: 'business_id is required' }, { status: 400 });
    }

    if (action === 'create') {
      const auth = await authorize(base44, user, businessId);
      if (!auth.ok) {
        return Response.json({ error: auth.error }, { status: auth.status });
      }

      const data = pick(body.employee, EDITABLE_FIELDS);
      // Только владелец или админ-сотрудник может назначить администратора.
      if (!auth.privileged) delete data.is_admin;
      if (!data.name || !data.user_email) {
        return Response.json({ error: 'Укажите имя и почту сотрудника' }, { status: 400 });
      }
      data.business_id = businessId;
      data.user_email = String(data.user_email).trim().toLowerCase();
      data.is_active = data.is_active !== false;
      if (!data.login_session_token) data.login_session_token = generateCode();
      if (!data.role_id) data.role_id = null;

      const employee = await base44.asServiceRole.entities.Employee.create(data);
      return Response.json({ success: true, employee });
    }

    if (action === 'update') {
      const employeeId = body.employee_id;
      if (!employeeId) {
        return Response.json({ error: 'employee_id is required' }, { status: 400 });
      }
      const target = await base44.asServiceRole.entities.Employee
        .get(employeeId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!target || target.business_id !== businessId) {
        return Response.json({ error: 'Сотрудник не найден' }, { status: 404 });
      }

      const isSelf = String(target.user_email || '').toLowerCase() === String(user.email || '').toLowerCase();

      let changes;
      if (isSelf) {
        changes = pick(body.changes, SELF_FIELDS);
      } else {
        // Переименование отметки «от имени» доступно любому сотруднику бизнеса.
        const keys = Object.keys(body.changes || {});
        const renameOnly = keys.length === 1 && keys[0] === 'name';
        let privileged = false;
        if (renameOnly) {
          const member = await isActiveMember(base44, user, businessId);
          if (!member) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
          }
        } else {
          const auth = await authorize(base44, user, businessId);
          if (!auth.ok) {
            return Response.json({ error: auth.error }, { status: auth.status });
          }
          privileged = auth.privileged === true;
        }
        changes = pick(body.changes, EDITABLE_FIELDS);
        // Назначать администратора может только владелец или админ-сотрудник.
        if (!privileged) delete changes.is_admin;
      }

      if (Object.keys(changes).length === 0) {
        return Response.json({ success: true, employee: target });
      }
      const employee = await base44.asServiceRole.entities.Employee.update(employeeId, changes);
      return Response.json({ success: true, employee });
    }

    if (action === 'delete') {
      const auth = await authorize(base44, user, businessId);
      if (!auth.ok) {
        return Response.json({ error: auth.error }, { status: auth.status });
      }
      const employeeId = body.employee_id;
      if (!employeeId) {
        return Response.json({ error: 'employee_id is required' }, { status: 400 });
      }
      const target = await base44.asServiceRole.entities.Employee
        .get(employeeId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!target || target.business_id !== businessId) {
        return Response.json({ error: 'Сотрудник не найден' }, { status: 404 });
      }
      await base44.asServiceRole.entities.Employee.delete(employeeId);
      return Response.json({ success: true });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('manageEmployee error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}