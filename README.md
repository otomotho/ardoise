# Ardoise

Web app de partage de dépenses entre amis : groupes, dépenses multi-devises,
répartition égale ou personnalisée, soldes et remboursements suggérés.

## Pourquoi

Tricount est une app mobile fermée. Ardoise offre le même usage en web ouvert,
installable (PWA) et self-hostable, puis en app desktop (macOS, Windows, Linux/AUR).

## Stack

- Front : SvelteKit 3.7 + Svelte 5.63 (TypeScript)
- Backend : PocketBase 0.43.3 (auth, SQLite, API, service des fichiers statiques)
- Runtime / gestionnaire de paquets / tests : Bun 1.4.5 + Vitest

## Lancer en local

```sh
bun install
cd backend && ./pocketbase serve   # http://127.0.0.1:8090
bun run dev                       # http://localhost:5173
```

Le binaire PocketBase se télécharge depuis https://pocketbase.io/docs/ (voir `backend/README.md`).
La première fois, créer le superuser : `./pocketbase superuser upsert <email> <password>`.

En développement, `.env` pointe le front vers `http://127.0.0.1:8090` (dev server Vite sur 5173).

## Déploiement (Docker / Kubernetes)

Le front est compilé en SPA statique et servi par PocketBase : un seul conteneur fait
le serveur et l'interface. L'image est publiée par la CI sur
`ghcr.io/otomotho/ardoise` (tags `latest`, branche, versions `v*`).

```sh
docker run -d --name ardoise -p 8090:8090 -v ardoise-data:/pb/pb_data ghcr.io/otomotho/ardoise:latest
```

- http://localhost:8090 : l'app
- http://localhost:8090/_/ : le dashboard PocketBase

Kubernetes : `kubectl apply -f deploy/k8s.yaml` (adapter namespace, host de l'Ingress
et storage class). Le volume `/pb/pb_data` est à sauvegarder.

Sans image : `bun run build`, copier `build/` dans `backend/pb_public/`, puis
`cd backend && ./pocketbase serve`.

## iPhone et mobile

Ardoise est une PWA : dans Safari, ouvrir l'URL du serveur, toucher **Partager →
Sur l'écran d'accueil**. Elle se lance alors en plein écran avec son icône, sans App Store.
Un client desktop (Tauri) est prévu pour macOS, Windows et Linux/AUR.

## Qualité

```sh
bun run lint     # prettier + eslint
bun run check    # svelte-check
bun test         # vitest
bun run test:api # intégration PocketBase (serveur local requis)
bun run build
```

La CI GitHub Actions exécute la qualité, l'intégration PocketBase et le build de l'image.

## Documentation

- `docs/specs/` : les specs (G0)
- `docs/plans/` : les plans techniques (G1) et la roadmap
- `docs/evidence/` : les preuves
- `AGENTS.md` : règles du projet et pointeur vers le playbook
