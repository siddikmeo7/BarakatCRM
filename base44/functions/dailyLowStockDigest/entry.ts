import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function escapeHtml(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');

async function sendTelegram(chatId, text) {
  if (!chatId || !botToken) return;
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
  });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Требуем вход: функция рассылает массовые уведомления по всем бизнесам.
    let caller = null;
    try { caller = await base44.auth.me(); } catch { caller = null; }
    if (!caller) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Рассылка по всем бизнесам — обслуживающая задача администратора платформы.
    if (caller.role !== 'admin' && caller.data?.is_platform_admin !== true) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const businesses = await base44.asServiceRole.entities.Business.filter({});
    const results = [];

    for (const business of businesses) {
      const limit = business.low_stock_limit ?? 2;
      const businessId = business.id;

      // Respect per-business digest frequency setting
      const frequency = business.low_stock_digest_frequency || 'monthly';
      if (frequency === 'never') {
        results.push({ business: business.name, skipped: true, reason: 'digest disabled (never)' });
        continue;
      }
      const now = Date.now();
      const lastSent = business.low_stock_digest_last_sent ? new Date(business.low_stock_digest_last_sent).getTime() : 0;
      const minIntervalMs = {
        daily: 1 * 24 * 60 * 60 * 1000,
        weekly: 7 * 24 * 60 * 60 * 1000,
        monthly: 30 * 24 * 60 * 60 * 1000,
      }[frequency] ?? 30 * 24 * 60 * 60 * 1000;
      if (now - lastSent < minIntervalMs) {
        results.push({ business: business.name, skipped: true, reason: `${frequency}: not due yet` });
        continue;
      }

      const products = await base44.asServiceRole.entities.Product.filter({ business_id: businessId });
      const lowStockProducts = products.filter(p => (p.boxes_in_stock ?? 0) <= limit);

      if (lowStockProducts.length === 0) {
        results.push({ business: business.name, skipped: true, reason: 'no low stock products' });
        continue;
      }

      const sorted = [...lowStockProducts].sort((a, b) => (a.boxes_in_stock ?? 0) - (b.boxes_in_stock ?? 0));

      // Build recipients list: owner + admin employees
      const recipients = [];
      if (business.owner_email) {
        recipients.push({ email: business.owner_email, telegram: business.owner_telegram || null });
      }
      const employees = await base44.asServiceRole.entities.Employee.filter({ business_id: businessId, is_active: true });
      for (const emp of employees) {
        if (emp.is_admin && emp.user_email && emp.user_email !== business.owner_email) {
          recipients.push({ email: emp.user_email, telegram: emp.telegram || null });
        }
      }

      if (recipients.length === 0) {
        results.push({ business: business.name, skipped: true, reason: 'no recipients' });
        continue;
      }

      // --- Build email HTML ---
      const tableRows = sorted.map(p => {
        const name = `${p.brand || ''} ${p.model || ''}`.trim();
        const boxes = p.boxes_in_stock ?? 0;
        const color = boxes === 0 ? '#dc2626' : '#ea580c';
        return `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtml(name)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtml(p.product_type || '—')}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;font-weight:700;color:${color};">${boxes} кор.</td>
        </tr>`;
      }).join('');

      const emailBody = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:linear-gradient(135deg,#ef4444,#f97316);color:white;padding:20px;border-radius:8px 8px 0 0;">
            <h1 style="margin:0;font-size:20px;">⚠️ Сводка: Мало товаров на складе</h1>
            <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">Бизнес: <strong>${escapeHtml(business.name)}</strong></p>
            <p style="margin:2px 0 0;font-size:12px;opacity:0.75;">${new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
          </div>
          <div style="background:#fff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;padding:20px;">
            <p style="color:#475569;margin:0 0 16px;">Следующие товары достигли или ниже лимита <strong>${limit} кор.</strong>:</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <thead>
                <tr style="background:#f8fafc;">
                  <th style="padding:8px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Товар</th>
                  <th style="padding:8px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Тип</th>
                  <th style="padding:8px 12px;text-align:center;font-size:12px;color:#64748b;font-weight:600;border-bottom:2px solid #e2e8f0;">Остаток</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
            <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">Лимит «мало на складе»: ${limit} коробок. Это ежедневное автоматическое уведомление от BarakatCRM.</p>
          </div>
        </div>`.trim();

      // --- Build Telegram message ---
      const tgLines = sorted.map(p => {
        const name = `${p.brand || ''} ${p.model || ''}`.trim();
        const boxes = p.boxes_in_stock ?? 0;
        const icon = boxes === 0 ? '🔴' : '🟠';
        return `${icon} *${name}* — ${boxes} кор.`;
      });
      const tgText = `⚠️ *Мало товаров на складе — ${business.name}*\n\n${tgLines.join('\n')}\n\n_Лимит: ${limit} кор. Всего: ${sorted.length} товаров_`;

      // Send emails to all recipients
      for (const recipient of recipients) {
        try {
          await base44.asServiceRole.integrations.Core.SendEmail({
            to: recipient.email,
            subject: `⚠️ ${lowStockProducts.length} товаров заканчиваются — ${business.name}`,
            body: emailBody,
          });
        } catch (e) {
          console.error(`Email to ${recipient.email} failed:`, e.message);
        }
      }

      // Send Telegram to all configured telegram_recipients
      const tgRecipients = Array.isArray(business.telegram_recipients) && business.telegram_recipients.length > 0
        ? business.telegram_recipients
        : (business.telegram_chat_id ? [{ name: 'Владелец', chat_id: business.telegram_chat_id }] : []);
      for (const tgr of tgRecipients) {
        if (tgr.chat_id) await sendTelegram(tgr.chat_id, tgText);
      }

      // Send WhatsApp notifications
      const waRecipients = Array.isArray(business.whatsapp_recipients) ? business.whatsapp_recipients.filter(r => r.phone) : [];
      if (waRecipients.length > 0) {
        try {
          await base44.asServiceRole.functions.invoke('sendWhatsAppBroadcast', {
            business_id: businessId,
            message_type: 'low_stock',
            business_name: business.name,
            low_stock_items: sorted.map(p => ({ brand: p.brand || '', model: p.model || '', boxes_in_stock: p.boxes_in_stock ?? 0 })),
          });
        } catch (e) {
          console.error('WhatsApp broadcast error:', e.message);
        }
      }

      // Stamp last_sent so frequency gating works on the next run
      try {
        await base44.asServiceRole.entities.Business.update(businessId, {
          low_stock_digest_last_sent: new Date().toISOString(),
        });
      } catch (e) {
        console.error('Failed to update last_sent:', e.message);
      }

      results.push({
        business: business.name,
        low_stock_count: lowStockProducts.length,
        recipients: recipients.length,
        sent: true,
      });
    }

    return Response.json({ success: true, results });
  } catch (error) {
    console.error('dailyLowStockDigest error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});