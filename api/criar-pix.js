export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return res.status(500).json({ error: "MP_ACCESS_TOKEN não configurado na Vercel" });
  }

  const { valor, plano, modelo } = req.body || {};
  const valoresPermitidos = [6.99, 11.99, 14.99];
  const amount = Number(valor);

  if (!valoresPermitidos.includes(amount)) {
    return res.status(400).json({ error: "Valor de plano inválido" });
  }

  try {
    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`,
        "X-Idempotency-Key": `${Date.now()}-${Math.random().toString(36).slice(2)}`
      },
      body: JSON.stringify({
        transaction_amount: amount,
        description: `${plano || "Sensi VIP FF"} - ${modelo || "Geral"}`,
        payment_method_id: "pix",
        payer: {
          email: "cliente@exemplo.com"
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.message || "Erro ao criar pagamento Pix no Mercado Pago"
      });
    }

    const pixInfo = data.point_of_interaction?.transaction_data || {};

    return res.status(200).json({
      id: data.id,
      status: data.status,
      qr_code: pixInfo.qr_code,
      qr_code_base64: pixInfo.qr_code_base64
    });
  } catch (err) {
    return res.status(500).json({ error: "Falha interna ao comunicar com o Mercado Pago" });
  }
}
