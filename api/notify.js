export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      type = 'notification',
      toEmail,
      labName = 'LNMIIT Lab',
      subject,
      summary,
      details = [],
      portalUrl = '',
    } = req.body || {};

    if (!toEmail || typeof toEmail !== 'string' || !toEmail.includes('@')) {
      return res.status(400).json({ error: 'Valid recipient email is required' });
    }

    const emailSubject = subject || `[LNMIIT Central Lab Portal] ${labName} — New ${type} alert`;
    const detailRowsHtml = (Array.isArray(details) ? details : [])
      .map(
        (d) =>
          `<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:600;color:#334155;background:#f8fafc;">${escapeHtml(
            d.label
          )}</td><td style="padding:6px 10px;border:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(
            d.value
          )}</td></tr>`
      )
      .join('');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#333545;color:#ffffff;padding:16px 20px;">
          <div style="font-size:15px;font-weight:700;">LNMIIT Central Lab Portal</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:2px;">${escapeHtml(labName)}</div>
        </div>
        <div style="padding:20px;background:#ffffff;">
          <p style="margin:0 0 12px;font-size:14px;color:#1f2533;">${escapeHtml(
            summary || 'You have a new pending request on the portal.'
          )}</p>
          ${
            detailRowsHtml
              ? `<table style="width:100%;border-collapse:collapse;font-size:13px;margin:12px 0;">${detailRowsHtml}</table>`
              : ''
          }
          ${
            portalUrl
              ? `<div style="margin-top:18px;"><a href="${escapeHtml(
                  portalUrl
                )}" style="display:inline-block;background:#F84464;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:13px;">Open Lab Portal →</a></div>`
              : ''
          }
        </div>
        <div style="padding:12px 20px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
          Automated alert from LNMIIT Central Lab Portal.
        </div>
      </div>
    `;

    // 1. Resend API (free tier: 3,000 emails/month)
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const from = process.env.NOTIFY_FROM_EMAIL || 'LNMIIT Lab Portal <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [toEmail],
          subject: emailSubject,
          html,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return res.status(502).json({ ok: false, provider: 'resend', error: data });
      }
      return res.status(200).json({ ok: true, provider: 'resend', id: data.id });
    }

    // 2. Brevo (Sendinblue) API (free tier: 300 emails/day, no domain required for sender)
    const brevoKey = process.env.BREVO_API_KEY;
    if (brevoKey) {
      const senderEmail = process.env.NOTIFY_FROM_EMAIL || 'noreply@lnmiit.ac.in';
      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'LNMIIT Central Lab Portal', email: senderEmail },
          to: [{ email: toEmail }],
          subject: emailSubject,
          htmlContent: html,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return res.status(502).json({ ok: false, provider: 'brevo', error: data });
      }
      return res.status(200).json({ ok: true, provider: 'brevo', id: data.messageId });
    }

    return res.status(200).json({
      ok: false,
      skipped: true,
      message: 'Set RESEND_API_KEY or BREVO_API_KEY in Vercel Environment Variables to enable silent email alerts.',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Internal error' });
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
