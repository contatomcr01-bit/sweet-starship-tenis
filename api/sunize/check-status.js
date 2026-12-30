// Vercel Function: GET /api/sunize/check-status?id=<transactionId>
// Configure as variáveis de ambiente na Vercel (Settings -> Environment Variables):
//   SUNIZE_CLIENT_KEY    -> sua Client Key (API v2)
//   SUNIZE_CLIENT_SECRET -> sua Client Secret (API v2)
//   SUNIZE_API_BASE      -> opcional (padrão: https://api.sunize.com.br/v2)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  const id = (req.query && req.query.id) || '';
  if (!id) {
    return res.status(400).json({ error: 'Parâmetro id é obrigatório' });
  }

  const clientKey = process.env.SUNIZE_CLIENT_KEY;
  const clientSecret = process.env.SUNIZE_CLIENT_SECRET;
  const apiBase = (process.env.SUNIZE_API_BASE || 'https://api.sunize.com.br/v2').replace(/\/+$/, '');

  if (!clientKey || !clientSecret) {
    return res.status(500).json({ error: 'Credenciais da Sunize não configuradas na Vercel.' });
  }

  try {
    const resp = await fetch(`${apiBase}/transactions/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': clientKey.trim(),
        'x-api-secret': clientSecret.trim(),
      },
    });
    const data = await resp.json().catch(() => ({}));
    return res.status(resp.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro ao consultar status na Sunize' });
  }
}
