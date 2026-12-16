# Etulib

Plateforme de mise en relation entre élèves (ou parents) et professeurs de soutien scolaire, en ligne ou à domicile.

**Production : https://etulib.fly.dev/**

## Fonctionnalités

- **Recherche de professeurs** par matière, niveau (primaire, collège, lycée, supérieur), lieu et budget
- **Comptes** élève, parent et tuteur (inscription, connexion, profils dédiés)
- **Réservation de cours** avec créneaux, planning hebdomadaire et page de détail d'une séance
- **Messagerie** entre élèves/parents et tuteurs
- **Documents** et pièces jointes (stockés dans `UPLOAD_DIR`)
- **Pages légales** : mentions légales, confidentialité, CGU, contact

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | [SvelteKit](https://svelte.dev/docs/kit) (Svelte + TypeScript), build avec Vite |
| Serveur | Node 22, `adapter-node` |
| ORM | [Prisma](https://www.prisma.io/) |
| Base de données | PostgreSQL hébergé sur [Neon](https://neon.tech/) |
| Hébergement | [Fly.io](https://fly.io/) (`etulib.fly.dev`) |
| CI/CD | GitHub Actions + `flyctl deploy --remote-only` (builder Depot) |

## Structure du projet

```
.
├── prisma/            # schéma et migrations
├── src/
│   ├── routes/        # pages et endpoints SvelteKit
│   ├── lib/           # composants, utilitaires, code serveur
│   └── hooks.server.ts
├── static/            # fichiers statiques
├── Dockerfile
└── fly.toml           # configuration Fly.io
```

## Variables d'environnement

L'application valide ses variables d'environnement au démarrage (et pendant le build, voir plus bas). Elles sont toutes obligatoires.

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL (Neon) |
| `MESSAGE_KEY_V1` | Clé utilisée pour la protection des messages. À générer une fois et à ne jamais perdre ni committer |
| `UPLOAD_DIR` | Dossier de stockage des fichiers envoyés (volume Fly en production) |

Exemple de fichier `.env` pour le développement local :

```env
DATABASE_URL="postgresql://user:password@ep-xxxx.eu-central-1.aws.neon.tech/etulib?sslmode=require"
MESSAGE_KEY_V1="<valeur générée>"
UPLOAD_DIR="./uploads"
```

Le fichier `.env` est ignoré par Git. Ne committez jamais de secrets.

## Développement local

Prérequis : Node.js 22+ et une base PostgreSQL (une branche Neon de développement convient très bien).

```bash
npm install
cp .env.example .env        # ou créer .env à la main (voir ci-dessus)
npx prisma generate
npx prisma migrate dev      # applique les migrations sur la base de dev
npm run dev
```

L'application est disponible sur http://localhost:5173.

Autres commandes :

```bash
npm run build      # build de production
npm run preview    # prévisualiser le build
```

## Base de données (Neon)

La base de production est hébergée sur Neon.

- Utilisez une URL avec `sslmode=require`.
- Au démarrage du conteneur, `prisma migrate deploy` applique automatiquement les migrations en attente.
- Neon propose une URL « pooled » (PgBouncer) et une URL directe. Pour les migrations Prisma, l'URL **directe** est plus fiable. Si vous rencontrez des erreurs de verrou ou de timeout lors du `migrate deploy`, utilisez l'URL directe pour `DATABASE_URL`, ou déclarez un `directUrl` dans `schema.prisma`.
- Pour tester une migration sans risque, créez une branche Neon depuis la production.

## Déploiement (Fly.io)

Le déploiement est automatique via GitHub Actions à chaque push sur `main` (`flyctl deploy --remote-only`). Le secret GitHub `FLY_API_TOKEN` doit être configuré dans le dépôt.

### Secrets de production

Les valeurs sensibles sont stockées comme secrets Fly (jamais dans le dépôt) :

```bash
fly secrets set DATABASE_URL="postgresql://..." MESSAGE_KEY_V1="..."
```

`UPLOAD_DIR` n'est pas secret : il se définit dans la section `[env]` de `fly.toml`, et doit pointer vers un volume Fly monté pour que les fichiers survivent aux redéploiements :

```toml
[env]
  UPLOAD_DIR = "/data/uploads"

[mounts]
  source = "etulib_data"
  destination = "/data"
```

Création du volume (une seule fois) :

```bash
fly volumes create etulib_data --size 1
```

### Build Docker et variables d'environnement

Le build SvelteKit analyse les routes et charge le code serveur, ce qui déclenche la validation des variables d'environnement. Le builder Fly n'a pas accès aux secrets : le `Dockerfile` fournit donc des **valeurs factices** uniquement pour l'étape `npm run build` :

```dockerfile
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    MESSAGE_KEY_V1="build-time-placeholder" \
    UPLOAD_DIR="/tmp/uploads" \
    npm run build
```

Ces valeurs ne sont pas utilisées en production : les variables sont lues au démarrage (`$env/dynamic/private`). Si vous ajoutez une nouvelle variable obligatoire, ajoutez-la aussi ici, sinon le build échouera avec `env_invalid`.

### Port

Le conteneur expose le port `5173`. `internal_port` dans `fly.toml` doit correspondre au port sur lequel Node écoute (variable `PORT`).

### Commandes utiles

```bash
flyctl logs                 # logs en direct
flyctl status               # état des machines
flyctl ssh console          # shell dans le conteneur
flyctl deploy --remote-only # déploiement manuel
```

## Dépannage

| Symptôme | Cause probable |
| --- | --- |
| `env_invalid` au build | Variable manquante dans l'étape `npm run build` du Dockerfile |
| `env_invalid` au démarrage | Secret Fly manquant : `fly secrets list` |
| L'app déploie mais reste injoignable | `internal_port` ≠ port d'écoute de Node |
| Erreur Prisma au démarrage | URL Neon invalide, `sslmode` manquant, ou base suspendue (réessayer) |
| Fichiers uploadés perdus après déploiement | `UPLOAD_DIR` ne pointe pas vers le volume monté |

## Licence

Tous droits réservés © 2026 Etulib.