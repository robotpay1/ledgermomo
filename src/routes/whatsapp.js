const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { parseTransaction, detectAnomaly } = require('../lib/groq');
const { sendWhatsAppMessage, buildConfirmation } = require('../lib/whatsapp-sender');

router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

router.post('/webhook', async (req, res) => {
  try {
    const entry = req.body.entry?.[0]?.changes?.[0]?.value;
    const message = entry?.messages?.[0];
    if (!message) return res.sendStatus(200);

    const phone = message.from;
    const text = message.text?.body;
    if (!text) return res.sendStatus(200);

    let { data: merchant } = await supabase
      .from('merchants').select('*').eq('phone', phone).single();

    if (!merchant) {
      const { data: newMerchant } = await supabase
        .from('merchants').insert({ phone }).select().single();
      merchant = newMerchant;
    }

    const parsed = await parseTransaction(text, merchant.language);
    if (parsed.error) {
      await sendWhatsAppMessage(phone, "Désolé, je n'ai pas compris. Essaie par exemple : 'j'ai vendu 3 sacs de riz à 15000'");
      return res.sendStatus(200);
    }

    const { data: recent } = await supabase
      .from('transactions')
      .select('*')
      .eq('merchant_id', merchant.id)
      .order('created_at', { ascending: false })
      .limit(20);

    const anomaly = await detectAnomaly(parsed, recent || []);

    await supabase.from('transactions').insert({
      merchant_id: merchant.id,
      type: parsed.type,
      amount: parsed.amount,
      description: parsed.description,
      category: parsed.category,
      operator: parsed.operator,
      raw_input: text,
      is_anomaly: anomaly.is_anomaly
    });

    await sendWhatsAppMessage(phone, buildConfirmation(parsed, anomaly));

    res.sendStatus(200);
  } catch (err) {
    console.error('Erreur webhook WhatsApp:', err);
    res.sendStatus(200);
  }
});

module.exports = router;
