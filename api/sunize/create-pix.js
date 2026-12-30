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
    const rawAmount = Number(body.amount || 0);
    const amount = Math.round(rawAmount * 100) / 100;

    const rawPhone = String((body.customer && body.customer.phone) || '').replace(/\D/g, '');
    const phone = rawPhone
      ? (rawPhone.startsWith('55') ? `+${rawPhone}` : `+55${rawPhone}`)
      : '+5511999999999';

    const docDigits = String((body.customer && (body.customer.document || body.customer.cpf)) || '').replace(/\D/g, '');
    const documentType = docDigits.length === 14 ? 'CNPJ' : 'CPF';

    const forwardedFor = req.headers['x-forwarded-for'];
    const clientIp = (Array.isArray(forwardedFor) ? forwardedFor[0] : String(forwardedFor || '')).split(',')[0].trim() || '127.0.0.1';

    const rawItems = Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : [{ id: 'tenis-1', title: 'Tênis Olympikus', price: amount, quantity: 1 }];

    const items = rawItems.map((item, idx) => {
      const itemPrice = Math.round(Number(item.price || amount) * 100) / 100;
      return {
        id: String(item.id || `item-${idx + 1}`),
        title: String(item.title || item.name || 'Tênis Olympikus'),
        description: String(item.description || item.title || item.name || 'Tênis Olympikus'),
        price: itemPrice,
        quantity: Math.max(1, Number(item.quantity || 1)),
        is_physical: true,
      };
    });

    const originHeader = req.headers.origin || (req.headers.host ? `https://${req.headers.host}` : 'https://promodotenis.vercel.app');

    const rawTracking = (body.tracking && typeof body.tracking === 'object') ? body.tracking : {};
    const rawMeta = (body.metadata && typeof body.metadata === 'object') ? body.metadata : {};
    const tracking = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => {
      const val = String(rawTracking[k] || rawMeta[k] || '').trim();
      if (val) tracking[k] = val;
    });

    const payload = {
      external_id: `pedido-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      amount,
      payment_method: 'PIX',
      ip: clientIp,
      items,
      customer: {
        name: String((body.customer && body.customer.name) || 'Cliente').trim() || 'Cliente',
        email: String((body.customer && body.customer.email) || 'cliente@email.com').trim() || 'cliente@email.com',
        phone,
        document_type: documentType,
        document: docDigits,
      },
      sales_channel: {
        type: 'store',
        url: originHeader,
      },
      ...(Object.keys(tracking).length > 0 ? { tracking } : {}),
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
