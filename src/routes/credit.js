const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');

router.post('/:merchantId/compute', async (req, res) => {
  const { merchantId } = req.params;

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('merchant_id', merchantId)
    .eq('type', 'vente')
    .order('created_at', { ascending: true });

  if (!transactions || transactions.length < 5) {
    return res.status(400).json({ error: 'Historique insuffisant (min. 5 ventes)' });
  }

  // Regroupement par mois
  const byMonth = {};
  transactions.forEach(t => {
    const month = t.created_at.slice(0, 7);
    byMonth[month] = (byMonth[month] || 0) + Number(t.amount);
  });

  const monthlyValues = Object.values(byMonth);
  const avg = monthlyValues.reduce((a, b) => a + b, 0) / monthlyValues.length;
  const variance = monthlyValues.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / monthlyValues.length;
  const volatility = Math.sqrt(variance) / avg;

  // Score simple : régularité + volume + ancienneté
  const regularite = Math.max(0, 100 - volatility * 100);
  const volume = Math.min(100, (avg / 500000) * 100); // seuil ajustable
  const anciennete = Math.min(100, monthlyValues.length * 10);
  const score = Math.round(regularite * 0.4 + volume * 0.4 + anciennete * 0.2);

  const report = {
    monthly_avg_revenue: Math.round(avg),
    volatility: Math.round(volatility * 100) / 100,
    months_active: monthlyValues.length,
    by_month: byMonth
  };

  const { data, error } = await supabase.from('credit_scores').insert({
    merchant_id: merchantId,
    score,
    monthly_avg_revenue: avg,
    volatility,
    report_json: report
  }).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
