# 🌙 Tamao — Bot Discord de Valky (Cloudflare Workers)

Bot 100 % gratuit, hébergé sur **Cloudflare Workers** (zéro dépendance, zéro carte bancaire, actif 24h/24).

## Fonctionnalités
- **Boutons de rôles** dans `#🃏・rôles` (`🔔 Ping Live`, `📢 Ping Annonces`)
- **Alertes live Twitch automatiques** toutes les 2 minutes dans `#🔴・alertes-live`
- **Commandes `/`** :
  - `/miaou <question>` — Oracle chat sorcier (oui/non) avec les emotes de Valky
  - `/caresser` — Caresser Tamao (ronronnements, sieste ou coup de patte)
  - `/tamao` — Voir ce que fait Tamao en ce moment
  - `/dire <message>` — Faire parler Tamao (Staff uniquement)

## Déploiement via GitHub + Cloudflare Workers
1. Pousse ce repo sur GitHub.
2. Sur [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Workers** → **Connect to Git** (sélectionne ton repo GitHub).
   - **Root directory** : `tamao-bot`
   - **Deploy command** : `npx wrangler deploy`
3. Dans le Worker déployé → **Settings → Variables and Secrets**, ajoute ces secrets :
   - `DISCORD_TOKEN` : le token de Tamao
   - `TWITCH_CLIENT_ID` : Client ID d'une appli créée sur [dev.twitch.tv/console](https://dev.twitch.tv/console) *(pour les alertes live)*
   - `TWITCH_CLIENT_SECRET` : Client Secret de cette appli Twitch
   - *(Vérifie aussi `TWITCH_USERNAME` dans `wrangler.toml` si ton pseudo Twitch est différent de `valkyvi`.)*
4. Dans **Storage & Databases → KV** : crée un namespace `TAMAO_KV`, puis lie-le dans le Worker (**Settings → Bindings → Add → KV Namespace**, nom de variable : `TAMAO_KV`).
5. Copie l'URL de ton Worker (`https://tamao-bot.<ton-compte>.workers.dev`) et colle-la dans le portail Discord (**General Information → Interactions Endpoint URL**) → **Save Changes**.
