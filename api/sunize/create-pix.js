// Vercel Function: POST /api/sunize/create-pix
// Configure as variáveis de ambiente na Vercel (Settings -> Environment Variables):
//   SUNIZE_CLIENT_KEY    -> sua Client Key (API v2)
//   SUNIZE_CLIENT_SECRET -> sua Client Secret (API v2)
//   SUNIZE_API_BASE      -> opcional (padrão: https://api.sunize.com.br/v2)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientKey = process.env.SUNIZE_CLIENT_KEY;
  const clientSecret = process.env.SUNIZE_CLIENT_SECRET;
  const apiBase = (process.env.SUNIZE_API_BASE || 'https://api.sunize.com.br/v2').replace(/\/+$/, '');

  if (!clientKey || !clientSecret) {
    return res.status(500).json({
      error: 'Credenciais da Sunize não configuradas (defina SUNIZE_CLIENT_KEY e SUNIZE_CLIENT_SECRET na Vercel).',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const amountCents = Number.isInteger(body.amount)
      ? body.amount
      : Math.round(Number(body.amount || 0) * 100);

    const payload = {
      payment_method: 'PIX',
      amount: amountCents,
      customer: {
        name: (body.customer && body.customer.name) || 'Cliente',
        email: (body.customer && body.customer.email) || '',
        phone: (body.customer && body.customer.phone) || '',
        tax_id: (body.customer && body.customer.document) || '',
      },
      items: (body.items || []).map((item) => ({
        title: item.title || item.name || 'Produto',
        unit_price: Number.isInteger(item.price)
          ? item.price
          : Math.round(Number(item.price || 0) * 100),
        quantity: Number(item.quantity || 1),
      })),
      metadata: body.metadata || {},
      tracking: body.tracking || {},
    };

    const resp = await fetch(`${apiBase}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': clientKey.trim(),
        'x-api-secret': clientSecret.trim(),
      },
      body: JSON.stringify(payload),
    });

    const data = await resp.json().catch(() => ({}));
    return res.status(resp.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno ao criar PIX na Sunize' });
  }
}
