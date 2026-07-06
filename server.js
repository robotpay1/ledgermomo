const express = require('express');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');

app.use('/whatsapp', require('./src/routes/whatsapp'));
app.use('/ledger', require('./src/routes/ledger'));
app.use('/credit', require('./src/routes/credit'));

app.get('/', (req, res) => res.send('LedgerMoMo API — en ligne'));

app.get('/dashboard/:merchantId', async (req, res) => {
  const supabase = require('./src/lib/supabase');
  const { merchantId } = req.params;

  const { data: merchant } = await supabase
    .from('merchants').select('*').eq('id', merchantId).single();

  const { data: transactions } = await supabase
    .from('transactions').select('*').eq('merchant_id', merchantId)
    .order('created_at', { ascending: false }).limit(100);

  const { data: scores } = await supabase
    .from('credit_scores').select('*').eq('merchant_id', merchantId)
    .order('computed_at', { ascending: false }).limit(1);

  const ventes = (transactions || []).filter(t => t.type === 'vente');
  const depenses = (transactions || []).filter(t => t.type === 'depense');
  const totalVentes = ventes.reduce((s, t) => s + Number(t.amount), 0);
  const totalDepenses = depenses.reduce((s, t) => s + Number(t.amount), 0);

  res.render('dashboard', {
    merchant,
    transactions: transactions || [],
    totalVentes,
    totalDepenses,
    solde: totalVentes - totalDepenses,
    anomalies: (transactions || []).filter(t => t.is_anomaly),
    score: scores?.[0] || null
  });
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`LedgerMoMo actif sur le port ${process.env.PORT || 3000}`);
});
