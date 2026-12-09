import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

function escapeHtml(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Простое ограничение частоты обращений по IP (в памяти процесса)
const recentByIp = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (recentByIp.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  arr.push(now);
  recentByIp.set(ip, arr);
  return arr.length > RATE_MAX;
}

// Обращения со страницы «Контакты».
// Получатели задаются на сервере (администраторы приложения) — посетитель
// не может указать, кому уйдёт письмо. Функция может отправить письмо,
// поэтому требует вход: анонимный вызов вернёт 401.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return Response.json({ error: 'Слишком много сообщений. Попробуйте позже.' }, { status: 429 });
    }
    const body = await req.json().catch(() => ({}));

    const name = (body?.name || '').toString().trim().slice(0, 100);
    const contact = (body?.contact || '').toString().trim().slice(0, 150);
    const message = (body?.message || '').toString().trim().slice(0, 1000);

    if (!name || !message) {
      return Response.json({ error: 'Укажите имя и сообщение' }, { status: 400 });
    }

    const admins = await base44.asServiceRole.entities.User.filter({ role: 'admin' });
    const recipients = (admins || []).filter(u => u?.email).slice(0, 5).map(u => u.email);
    if (recipients.length === 0) {
      return Response.json({ error: 'Получатель не настроен' }, { status: 500 });
    }

    const text = [
      'Новое сообщение со страницы «Контакты».',
      '',
      `Имя: ${escapeHtml(name)}`,
      `Контакт: ${escapeHtml(contact || 'не указан')}`,
      '',
      escapeHtml(message),
    ].join('\n');

    const results = await Promise.allSettled(
      recipients.map(to => base44.asServiceRole.integrations.Core.SendEmail({
        to,
        subject: `Сообщение с сайта BarakatCRM — ${escapeHtml(name)}`,
        body: text,
      }))
    );
    const delivered = results.filter(r => r.status === 'fulfilled').length;
    if (delivered === 0) {
      console.error('sendContactMessage: письмо не отправлено', results.map(r => r.reason?.message));
      return Response.json({ error: 'Не удалось отправить сообщение' }, { status: 500 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error('sendContactMessage error:', error);
    return Response.json({ error: error.message || 'Внутренняя ошибка' }, { status: 500 });
  }
}