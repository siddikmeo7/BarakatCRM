import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/* Управление администраторами платформы.

   Администратор платформы видит админ-панель: все бизнесы, их сотрудников,
   продажи, расходы и подписки. Список таких людей хранится в профиле
   пользователя (поле is_platform_admin). Менять чужие профили из приложения
   нельзя, поэтому выдача и снятие доступа выполняются здесь, на сервере,
   после проверки, что запрос делает действующий администратор платформы. */

const LEGACY_ADMIN_EMAILS = ['siddikme2007@gmail.com'];

const norm = (email) => String(email || '').toLowerCase().trim();

const isAdminUser = (user) =>
  user?.is_platform_admin === true ||
  user?.data?.is_platform_admin === true ||
  LEGACY_ADMIN_EMAILS.includes(norm(user?.email));

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const myEmail = norm(user.email);
    if (!isAdminUser(user)) {
      console.log('managePlatformAdmins forbidden for:', myEmail);
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list';
    const targetEmail = norm(body.email);

    const users = await base44.asServiceRole.entities.User.list();

    const toAdmin = (u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name || '',
      owner: LEGACY_ADMIN_EMAILS.includes(norm(u.email)),
      is_me: norm(u.email) === myEmail,
    });

    if (action === 'list') {
      const admins = users
        .filter((u) => isAdminUser(u))
        .map(toAdmin)
        .sort((a, b) => (a.owner === b.owner ? String(a.email).localeCompare(String(b.email)) : a.owner ? -1 : 1));
      return Response.json({ admins, my_email: myEmail });
    }

    if (!targetEmail || !targetEmail.includes('@')) {
      return Response.json({ error: 'Укажите корректную почту' }, { status: 400 });
    }

    const target = users.find((u) => norm(u.email) === targetEmail);

    if (action === 'grant') {
      if (!target) {
        // Такого человека ещё нет среди пользователей приложения:
        // приглашаем его, а админку можно будет выдать после первого входа.
        let invited = false;
        try {
          await base44.users.inviteUser(targetEmail, 'user');
          invited = true;
        } catch (inviteError) {
          console.log('managePlatformAdmins invite error:', inviteError.message);
        }
        return Response.json({
          ok: false,
          needs_signup: true,
          invited,
          message: invited
            ? 'Приглашение отправлено. Этот человек ещё не входил в приложение — добавьте почту снова после его входа.'
            : 'Этот человек ещё не входил в приложение. Добавьте почту после его регистрации.',
        });
      }

      await base44.asServiceRole.entities.User.update(target.id, { is_platform_admin: true });
      return Response.json({ ok: true, admin: toAdmin({ ...target, is_platform_admin: true }) });
    }

    if (action === 'revoke') {
      if (!target) return Response.json({ error: 'Пользователь не найден' }, { status: 404 });
      if (LEGACY_ADMIN_EMAILS.includes(targetEmail)) {
        return Response.json({ error: 'У владельца платформы доступ снять нельзя' }, { status: 400 });
      }
      if (targetEmail === myEmail) {
        return Response.json({ error: 'Нельзя снять админку с самого себя' }, { status: 400 });
      }

      await base44.asServiceRole.entities.User.update(target.id, { is_platform_admin: false });
      return Response.json({ ok: true });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.log('managePlatformAdmins error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}