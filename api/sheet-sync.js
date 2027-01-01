export default async function handler(req, res) {
  const rawUrl =
    req.method === 'POST' ? req.body?.url : req.query?.url;

  if (!rawUrl || typeof rawUrl !== 'string') {
    return res.status(400).json({ ok: false, error: 'Sheet URL is required' });
  }

  let targetUrl = rawUrl.trim();
  const isAppsScript = targetUrl.startsWith('https://script.google.com/macros/s/');
  const isGoogleSheet = targetUrl.startsWith('https://docs.google.com/spreadsheets/d/');

  if (!isAppsScript && !isGoogleSheet) {
    return res.status(400).json({
      ok: false,
      error: 'Only Google Apps Script (/exec) or Google Sheets URLs are allowed.',
    });
  }

  if (isGoogleSheet) {
    const pubMatch = targetUrl.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
    const gidMatch = targetUrl.match(/[?&#]gid=(\d+)/);
    if (pubMatch) {
      targetUrl = `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?output=csv${
        gidMatch ? `&gid=${gidMatch[1]}&single=true` : ''
      }`;
    } else {
      const idMatch = targetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!idMatch) {
        return res.status(400).json({ ok: false, error: 'Invalid Google Sheet URL' });
      }
      targetUrl = `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=csv${
        gidMatch ? `&gid=${gidMatch[1]}` : ''
      }`;
    }
  }

  try {
    const resp = await fetch(targetUrl, { redirect: 'follow' });
    const text = await resp.text();
    if (!resp.ok) {
      return res.status(502).json({
        ok: false,
        error: `Google returned HTTP ${resp.status}. Make sure Sheet/Web App is shared with Anyone.`,
      });
    }
    return res.status(200).json({
      ok: true,
      contentType: resp.headers.get('content-type') || 'text/plain',
      text,
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to fetch Google Sheet data.',
    });
  }
}
