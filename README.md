# Etulib (refonte)

Plateforme de soutien scolaire : des parents et des élèves trouvent un professeur, réservent des cours et suivent leurs progrès. Projet industriel (EMSE).

**Application en ligne : https://etulib.fly.dev/**

Cette version est une refonte de [Etulib](https://github.com/So6oN-Maximix/Etulib) : le front HTML/JS et le serveur Express sont remplacés par une application **SvelteKit** unique, écrite en TypeScript.

> **État : refonte en cours de développement.** L'authentification par sessions, les profils (tuteur, parent, élève), la recherche de tuteurs par matière, ville et rayon géographique, la réservation d'un cours, la messagerie chiffrée avec pièces jointes, les pages de cours avec pièces jointes chiffrées, l'évaluation mutuelle des cours (notes et commentaires), la page de documents et le calendrier des cours du tuteur fonctionnent.

## Technologies

- **Framework** : SvelteKit 3 (Svelte 5, mode runes), Vite 8, TypeScript
- **Build et conteneurisation** : `@sveltejs/adapter-node`, Docker (`Dockerfile` et `docker-compose.yml`)
- **Hébergement** : [Fly.io](https://fly.io/) (application `etulib`, région `fra`), volume persistant pour les fichiers chiffrés
- **Base de données** : PostgreSQL (hébergée sur [Neon](https://neon.tech/) en production), via Prisma 7 (`prisma.config.ts` et adaptateur PostgreSQL)
- **Authentification** : mots de passe hachés avec `bcrypt` et sessions stockées en base avec cookie `httpOnly` / `sameSite: "lax"`
- **Chiffrement** : AES-256-GCM (module `node:crypto`) pour les messages et les fichiers joints (cours et messagerie)
- **Données géographiques** : API Géo de l'État (`geo.api.gouv.fr`) et calcul de distance par formule de Haversine (`src/lib/server/geo.ts`)
- **Variables d'environnement** : déclarées explicitement dans `src/env.ts`
- **CI/CD** : GitHub Actions. Tests unitaires et tests fonctionnels (cas d'utilisation) en parallèle, puis migrations Neon et déploiement Fly.io automatiques sur `main`

## Fonctionnalités

| Domaine                  | Description                                                                                                                                      |
|--------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| Connexion et inscription | Création de compte (parent, élève majeur, tuteur), vérification de majorité, connexion sécurisée par session en base                             |
| Profils                  | Pages de profil pour les tuteurs (expériences, cours, disponibilités, bio), les parents (gestion des enfants mineurs) et les élèves              |
| Recherche                | Recherche de tuteurs par matière, par ville et par rayon autour de la ville (`0`, `5`, `10`, `20` ou `50 km`), tri (prix croissant, meilleure note ou prochaine disponibilité), pagination et notes moyennes      |
| Fiche d'un tuteur        | Disponibilités chargées depuis la base, réservation d'un créneau (pour soi ou pour un enfant), page de confirmation dynamique                     |
| Messagerie               | Conversations chiffrées entre tuteurs et élèves, consultation en lecture seule pour les parents, envoi et téléchargement de pièces jointes       |
| Espace élève             | Liste de ses cours, page de détails d'un cours, liste de ses tuteurs et prochain créneau disponible                                              |
| Espace tuteur            | Liste de ses cours et de ses élèves, calendrier des cours                                                                                        |
| Détails d'un cours       | Pièces jointes chiffrées échangées entre participants et système d'évaluation (note et commentaire entre tuteur, élève et parent)                |
| Documents                | Page de documents accessible aux tuteurs et aux élèves, avec un état vide quand il n'y a rien à afficher                                         |
| Pages d'information      | Pages publiques accessibles sans connexion (`/cgu`, `/privacy`, `/legal_notices`, `/contact`)                                                    |

## Structure

```
src/
  env.ts              déclaration des variables d'environnement
  hooks.server.ts     vérification de session et contrôle d'accès centralisé (liste blanche)
  lib/                code partagé (alias #lib), dont lib/server/ : crypto.ts, geo.ts, prisma.ts, uploads.ts
  routes/             pages et endpoints SvelteKit
  tests/
    usecases/         tests fonctionnels par persona (visiteur, élève, parent, tuteur, sécurité)
    unitary/          tests unitaires des fonctionnalités (planner, lesson, autocomplete, securité, slots, élève, upload, utils)
prisma/
  schema.prisma       modèle de données (User, Session, Lesson, Note, Conversation, Message, Attachment, etc.)
  seed.ts             jeu de données de départ
prisma.config.ts      configuration Prisma 7 (connexion et migrations)
static/               fichiers statiques
Dockerfile            image de l'application
docker-compose.yml    application + base PostgreSQL
vite.config.ts        configuration de Vite et de SvelteKit
fly.toml              configuration Fly.io (région, port, volume, machine)
.github/workflows/    ci.yml : tests, migrations Neon et déploiement
```

## Installation

Prérequis : Node.js et une base PostgreSQL (ou Docker).

```bash
npm install
```

Crée un fichier `.env` à la racine (jamais commité) :

```env
DATABASE_URL="postgresql://utilisateur:motdepasse@localhost:5432/etulib"
MESSAGE_KEY_V1=une_cle_hexadecimale_de_64_caracteres
UPLOAD_DIR=./uploads
```

- `MESSAGE_KEY_V1` : clé maîtresse de chiffrement (32 octets, soit 64 caractères hexadécimaux). Pour la générer :

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

- `UPLOAD_DIR` : dossier de stockage des fichiers chiffrés (`uploads/lessons/` et `uploads/messages/`). Obligatoire (déclarée dans `src/env.ts`), par exemple `./uploads` en local et `/app/uploads` en production.

> ⚠️ Ne pas perdre `MESSAGE_KEY_V1` : sans elle, les messages et les fichiers déjà chiffrés ne sont plus lisibles. Changer la clé les rend illisibles.

Puis crée les tables, génère le client Prisma et lance le serveur de développement :

```bash
npx prisma migrate dev
npx prisma generate
npm run dev
```

Pour réinitialiser complètement la base en développement :

```bash
npx prisma migrate reset
```

Pour remplir la base avec des données de départ :

```bash
npm run seed
```

## Scripts

| Commande            | Description                                                               |
|---------------------|---------------------------------------------------------------------------|
| `npm run dev`       | Serveur de développement                                                  |
| `npm run prepare`   | Mise à jour des dépendances + vérification de la typo                     |
| `npm run build`     | Build de production                                                       |
| `npm run preview`   | Prévisualisation du build                                                 |
| `npm run check`     | Synchronise SvelteKit et vérifie les types                                |
| `npm run seed`      | Remplit la base avec les données de `prisma/seed.ts`                      |
| `npm run test`      | Exécute l'ensemble de la suite de tests Vitest                            |
| `npm run test:unit` | Exécute uniquement les tests unitaires                                    |
| `npm run test:user` | Exécute uniquement les tests utilisateurs / cas d'utilisation (`usecases`) |

En production (`adapter-node`), le `.env` n'est pas lu automatiquement : charge-le au lancement.

```bash
npm run build
node --env-file=.env build
```

## Tests

La suite de tests repose sur **Vitest** avec un mock complet de Prisma (`prismaMock`) et se divise en deux niveaux :

1. **Tests unitaires (`npm run test:unit`)** : validation des fonctions utilitaires et règles métier isolées (chiffrement, calculs géographiques, créneaux horaires, etc.).
2. **Tests utilisateurs / Cas d'utilisation (`npm run test:user`)** : scénarios complets de bout en bout par rôle dans `src/tests/usecases/` :
   - **Visiteur** (`visiteur.usecase.test.ts`) : inscription par rôle, contrôle de majorité, validation des champs et connexion.
   - **Élève** (`eleve.usecase.test.ts`) : réservation de créneaux, dépôt/suppression de pièces jointes et notation d'un cours.
   - **Parent** (`parent.usecase.test.ts`) : création de compte enfant mineur, réservation pour un enfant, suivi de cours et notation.
   - **Tuteur** (`tutor.usecase.test.ts`) : gestion des cours, expériences, disponibilités, messagerie chiffrée et évaluation de l'élève.
   - **Sécurité** (`security.usecase.test.ts`) : contrôle d'accès aux routes publiques/privées, expiration de session et protection anti-IDOR.

À chaque push ou pull request, GitHub Actions exécute un job de préparation (installation et génération Prisma/SvelteKit), puis lance les tests unitaires et les tests utilisateurs en parallèle. Sur `main`, le déploiement ne démarre que si les deux passent.

## Docker

```bash
docker compose up -d
```

Le service `app` est exposé sur `http://localhost:5173`. Il faut lui fournir `MESSAGE_KEY_V1` et `UPLOAD_DIR` (par exemple dans la section `environment` de `docker-compose.yml`), en plus de `DATABASE_URL` déjà définie : sans elles, l'application refuse de démarrer.

## Déploiement

L'application est en production sur **https://etulib.fly.dev/** : Node (`adapter-node`) dans un conteneur Docker sur [Fly.io](https://fly.io/), avec une base PostgreSQL [Neon](https://neon.tech/).

### Pipeline CI/CD (`.github/workflows/ci.yml`)

À chaque push, GitHub Actions installe les dépendances puis lance les tests. Sur un push vers `main`, si les tests unitaires et utilisateurs passent, le job `deploy` :

1. applique les migrations Prisma sur Neon (`prisma migrate deploy`) ;
2. déploie sur Fly.io (`flyctl deploy --remote-only`).

Secrets à configurer dans GitHub (*Settings → Secrets and variables → Actions*) :

| Secret | Rôle |
|--------|------|
| `DATABASE_URL` | URL de la base Neon, utilisée pour les migrations |
| `FLY_API_TOKEN` | Jeton de déploiement Fly.io (`fly tokens create deploy`) |

Les branches autres que `main` et les pull requests lancent les tests, mais pas le déploiement.

### Configuration Fly.io (`fly.toml`)

- application `etulib`, région `fra` (Francfort), HTTPS forcé ;
- le serveur écoute sur `0.0.0.0:3000` ;
- une machine de 1 Go / 1 CPU, arrêtée automatiquement quand elle est inactive et relancée à la première requête (le premier chargement après une période d'inactivité est donc plus lent) ;
- volume `etulib_uploads` monté sur `/app/uploads` : les fichiers chiffrés (`lessons/` et `messages/`) survivent aux redéploiements.

### Variables d'environnement en production

Les trois variables de `src/env.ts` sont obligatoires. Elles se définissent sur Fly.io, jamais dans le dépôt :

```bash
fly secrets set \
  DATABASE_URL="postgresql://...neon.tech/etulib?sslmode=require" \
  MESSAGE_KEY_V1="<64 caractères hexadécimaux>" \
  UPLOAD_DIR="/app/uploads"
```

`UPLOAD_DIR` n'étant pas sensible, il peut aussi se mettre dans la section `[env]` de `fly.toml`. Il doit pointer vers le volume monté, sinon les fichiers sont perdus à chaque déploiement.

> ⚠️ Comme en local, `MESSAGE_KEY_V1` ne doit jamais être perdue ni modifiée : les messages et fichiers déjà chiffrés deviendraient illisibles.

### Le build Docker et les variables d'environnement

SvelteKit valide les variables d'environnement (`src/env.ts`) pendant `npm run build`, mais le builder Fly n'a pas accès aux secrets. Le `Dockerfile` fournit donc des valeurs factices pour cette seule étape :

```dockerfile
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    MESSAGE_KEY_V1="build-time-placeholder" \
    UPLOAD_DIR="/tmp/uploads" \
    npm run build
```

Elles ne sont pas conservées : les vraies valeurs sont lues au démarrage. Si tu ajoutes une variable dans `src/env.ts`, ajoute-la aussi ici, sinon le build échoue avec `env_invalid`.

Au démarrage, le conteneur lance `prisma migrate deploy` puis `node build`.

### Base de données Neon

- Utilise une URL avec `sslmode=require`.
- Pour les migrations, l'URL **directe** de Neon (sans `-pooler` dans le nom d'hôte) est plus fiable que l'URL poolée.
- Pour tester une migration risquée, crée d'abord une branche Neon à partir de la production.

### Commandes utiles

```bash
fly logs                 # logs en direct
fly status               # état de la machine
fly ssh console          # shell dans le conteneur
fly secrets list         # variables définies (sans les valeurs)
fly deploy --remote-only # déploiement manuel
```

## Base de données

![Schéma de la base de données](prisma/ERD.svg)

Le schéma complet est dans `prisma/schema.prisma`.

## Sécurité et chiffrement

### Authentification et contrôle d'accès (`src/hooks.server.ts`)

- **Sessions en base** : un jeton aléatoire de 32 octets (`crypto.randomBytes(32)`) est stocké en base (`Session`) avec date d'expiration et transmis via un cookie `httpOnly` (`sameSite: "lax"`, `secure` en production).
- **Liste blanche de routes** : seules les routes publiques (`/`, `/login`, `/signup`, `/research`, `/tutor`, `/CGU`, `/privacy`, `/legal_notices`, `/contact`) sont accessibles sans session ; toutes les autres routes redirigent automatiquement vers l'accueil.
- **Contrôle d'appartenance (anti-IDOR)** : chaque action serveur et endpoint vérifie que l'utilisateur connecté est bien propriétaire ou participant de la ressource manipulée (cours, expérience, conversation, pièce jointe, notation).

### Chiffrement des données (`src/lib/server/crypto.ts`)

Les messages et les fichiers joints sont chiffrés avant d'être stockés :

- **Messages** : AES-256-GCM, format `v1:iv:tag:données`. L'identifiant de la conversation est lié au chiffrement (AAD) : un message copié dans une autre conversation ne se déchiffre pas. Le préfixe `v1` permet de changer de clé plus tard.
- **Fichiers (cours et messagerie)** : AES-256-GCM avec une clé dérivée de `MESSAGE_KEY_V1` (HKDF-SHA256). L'identifiant et le contexte (`lessons:<id>` ou `messages:<id>`) sont liés au chiffrement via l'AAD. Les fichiers sont écrits sous le nom `<uuid>.enc` dans `uploads/lessons/` ou `uploads/messages/`, avec les droits `0600`.

### Envoi de fichiers (`src/lib/server/uploads.ts`)

- 10 Mo maximum par fichier, 10 fichiers maximum par envoi
- Formats acceptés : PDF, PNG, JPEG, DOC, DOCX
- Le type est vérifié sur le **contenu** du fichier (signature d'octets), en plus de l'extension
- Les noms de fichiers sont nettoyés avant stockage et les fichiers sont supprimés du disque en cas d'erreur d'enregistrement ou de suppression de la pièce jointe

## À faire

- Espaces parent : factures et historique de paiement
- Règle de majorité : le parent n'a plus accès au compte d'un enfant devenu majeur
- Vérification des tuteurs (diplômes, identité) avant publication de leur fiche
- Annulation / report d'un cours réservé
- Surveillance en production (alertes, sauvegardes Neon)