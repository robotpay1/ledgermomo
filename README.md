# LedgerMoMo

## Déploiement sur Render
1. Push ce repo sur GitHub
2. Créer un Web Service sur render.com, connecter le repo
3. Build command: npm install
4. Start command: node server.js
5. Ajouter les variables d'env : SUPABASE_URL, SUPABASE_SERVICE_KEY, GROQ_API_KEY, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_VERIFY_TOKEN

## Configuration WhatsApp Cloud API
1. Créer une app sur developers.facebook.com
2. Ajouter le produit "WhatsApp"
3. Webhook URL : https://ton-app.onrender.com/whatsapp/webhook
4. Verify token : celui défini dans .env
5. S'abonner au champ "messages"

## Base de données
Exécuter schema.sql dans l'éditeur SQL Supabase avant le premier lancement.

## Accès dashboard
https://ton-app.onrender.com/dashboard/:merchantId
