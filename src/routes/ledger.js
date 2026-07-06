const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');

// Résumé financier d'un marchand
router.get('/:merchantId/summary', async (req, res) => {
  const { merchantId } = req.params;

  const { data: transactions, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('merchant_id', merchantId)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });

  const ventes = transactions.filter(t => t.type === 'vente');
  const depenses = transactions.filter(t => t.type === 'depense');
  const totalVentes = ventes.reduce((s, t) => s + Number(t.amount), 0);
  const totalDepenses = depenses.reduce((s, t) => s + Number(t.amount), 0);
  const anomalies = transactions.filter(t => t.is_anomaly);

  res.json({
    total_ventes: totalVentes,
    total_depenses: totalDepenses,
    solde: totalVentes - totalDepenses,
    nombre_transactions: transactions.length,
    anomalies: anomalies.length,
    par_categorie: ventes.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
      return acc;
    }, {}),
    transactions: transactions.slice(0, 50)
  });
});

module.exports = router;
