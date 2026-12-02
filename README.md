# dd-scaffold-studio-mobile

Appli mobile **DD Scaffold Studio** : consultation des projets (visu 3D et documents) conçus avec le logiciel DD Scaffold Studio (échafaudages compatibles ULMA BRIO).

Application web progressive (PWA) : installable sur téléphone, consultable hors ligne après la première visite.

## Utilisation

- **Sur ordinateur** : ouvrir l'application, onglets *Conception*, *Rendu*, *Documents*.
- **Sur mobile** : installer l'app (menu du navigateur → « Ajouter à l'écran d'accueil »), se connecter avec son compte DD Scaffold Studio, puis choisir un projet dans la liste : la 3D et les documents sont consultables, l'interface de dessin est masquée.

Hébergement : GitHub Pages (workflow `.github/workflows/deploy.yml` — activer *Settings → Pages → Source: GitHub Actions* sur le dépôt).

## Structure du dépôt

| Fichier | Rôle |
|---|---|
| `index.html` | Application complète (source) |
| `sw.js` | Service worker : cache hors ligne, versionné automatiquement |
| `manifest.webmanifest` | Manifeste PWA |
| `icon-192.png`, `icon-512.png` | Icônes de l'app |
| `scripts/build.js` | Découpe `index.html` en `styles.css` + `vendor/*.js` + `app.js` dans `dist/`, et estampille le cache du service worker |
| `scripts/validate.js` | Vérifications : JSON du manifeste, fichiers et références présents, tailles |

## Développement

Node 18+ requis, aucune dépendance npm à installer.

```bash
npm run validate                  # vérifie le dépôt
npm run build                     # produit dist/ (index.html allégé, JS séparés, cache SW versionné)
node scripts/validate.js --dist   # vérifie le build produit
```

La CI (`.github/workflows/ci.yml`) exécute ces vérifications à chaque push/PR sur `main`.

## Sécurité

- La clé Supabase embarquée est une clé **publishable** (`sb_publishable_…`) : prévue pour être publique, la sécurité repose sur les règles RLS de la base. Ne jamais y mettre la clé `service_role`/secrets.
- La session de connexion est stockée dans `localStorage` (clé `dd-cloud-session`).
- Les données serveur (noms de projets, clients, aperçus) sont échappées via `esc()` avant rendu HTML.

## Reste à faire (manuel)

- Compresser `icon-512.png` (106 Ko) et fournir une icône `maskable` dédiée avec marge de sécurité.
- Protéger la branche `main` (*Settings → Branches → Add rule*).
- Migrer Three.js (r159 embarqué) vers une version récente chargée en module ES.

## Licence

[MIT](LICENSE)
