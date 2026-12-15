# MyGES Lite

Client web léger pour consulter ses données MyGES (planning, notes, absences, projets, cours, intervenants,
classe, actualités, partenaires) via l'API Kordis utilisée par l'application mobile officielle.
Conçu comme solution de secours quand le site myges.fr est indisponible.

## Lancer

```powershell
docker compose up -d --build     # puis ouvrir http://localhost:8080
docker compose down              # arrêter
```

Sans Docker (Node ≥ 24, aucune dépendance) : `npm start`. Tests : `npm test`.

## Fonctionnalités

| Page | Endpoints Kordis |
|---|---|
| Accueil (cours du jour, rendus, stats, annonces) | agrégat de plusieurs endpoints |
| Planning (semaine, détail, salle + plan, export `.ics`) | `/me/agenda` |
| Notes (par semestre, moyenne pondérée, ECTS) | `/me/{année}/grades` |
| Absences (bilan, par semestre) | `/me/{année}/absences` |
| Projets (étapes, documents, mon groupe, historique) | `/me/{année}/projects`, `/me/projects/{id}`, `/me/projectFiles/{id}`, `/me/nextProjectSteps` |
| Cours (+ prochaines séances) | `/me/{année}/courses`, `/me/courses/{id}` |
| Intervenants (+ cours enseignés) | `/me/{année}/teachers` |
| Ma classe (trombinoscope) | `/me/{année}/classes`, `/me/classes/{id}/students` |
| Actualités, Partenaires | `/me/news`, `/me/news/{id}`, `/me/news/banners`, `/me/partners` |
| Profil | `/me/profile`, `/me/schools` |

Non disponible : dépôt de rendus (endpoint d'envoi non identifié, pas testé à l'aveugle sur des projets notés).

## Architecture

```
src/
  domain/            Modèle métier + règles pures (moyennes, absences, classification du planning)
  application/       Cas d'usage (AuthService, StudentService), ports (interfaces), erreurs
  infrastructure/
    kordis/          Adaptateur API Kordis : client HTTP, authentification, DTO bruts, mappers
    security/        Sessions en mémoire, limiteur de débit
  interfaces/http/   Routeur, routes, fichiers statiques, pipeline HTTP + sécurité
  main.ts            Composition root
public/              SPA sans framework ni build (modules ES)
  js/core/           Client API (cache), routeur hash, store
  js/ui/             DOM sûr, assainisseur HTML, composants, formats, export iCal
  js/views/          Une vue par page
test/                Tests métier + tests d'intrusion
```

Le front ne connaît jamais le format Kordis : le backend renvoie un modèle propre (camelCase, dates ISO).

## Sécurité

- **Identifiants** : le mot de passe sert uniquement à obtenir un jeton Kordis ; il n'est ni stocké ni journalisé.
- **Jeton** : reste côté serveur, en mémoire. Le navigateur ne reçoit qu'un identifiant de session aléatoire
  (256 bits) dans un cookie `HttpOnly; SameSite=Strict`, stocké haché (SHA-256) côté serveur.
  Expiration à l'échéance du jeton ou après 2 h d'inactivité.
- **CSRF** : cookie `SameSite=Strict` + vérification de l'en-tête `Origin` + `Content-Type: application/json` obligatoire.
- **DNS rebinding** : seuls les en-têtes `Host` attendus sont servis (`ALLOWED_HOSTS`).
- **Force brute** : 5 tentatives de connexion / 15 min par IP (`X-Forwarded-For` ignoré).
- **XSS** : aucun `innerHTML` ; le HTML distant (actus, partenaires) passe par une liste blanche qui recrée les
  nœuds ; CSP stricte (`script-src 'self'`, pas de style ni script inline).
- **Entrées** : tous les paramètres validés (année, identifiants, dates), corps limité à 4 Ko,
  téléchargement de fichier vérifié contre le projet (pas d'IDOR).
- **En-têtes** : CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, COOP/CORP, Permissions-Policy.
- **Conteneur** : utilisateur non-root, système de fichiers en lecture seule, `cap_drop: ALL`,
  `no-new-privileges`, limites mémoire/PID, port publié **uniquement sur 127.0.0.1**.

## Configuration (variables d'environnement)

| Variable | Défaut |
|---|---|
| `PORT` | `8080` |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1,[::1]` |
| `SECURE_COOKIES` | `false` (mettre `true` derrière HTTPS) |
| `UPSTREAM_TIMEOUT_MS` | `15000` |
| `KORDIS_API_URL` / `KORDIS_AUTH_URL` / `KORDIS_CLIENT_ID` | valeurs de l'app mobile |
