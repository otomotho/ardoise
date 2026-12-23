# Ardoise

Web app de partage de dépenses entre amis : groupes, dépenses multi-devises,
répartition égale ou personnalisée, soldes et remboursements suggérés.

## Pourquoi

Tricount est une app mobile fermée. Ardoise offre le même usage en web ouvert,
puis en app desktop (macOS, Windows, Linux/AUR).

## Stack

- Front : SvelteKit 3.7 + Svelte 5.63 (TypeScript)
- Backend : PocketBase 0.43.3 (auth, SQLite, API)
- Runtime / gestionnaire de paquets / tests : Bun 1.4.5 + Vitest

## Lancer en local

```sh
bun install
cd backend && ./pocketbase serve   # http://127.0.0.1:8090
bun run dev                       # http://localhost:5173
```

Le binaire PocketBase se télécharge depuis https://pocketbase.io/docs/ (voir `backend/README.md`).
La première fois, créer le superuser : `./pocketbase superuser create <email> <password>`.

## Qualité

```sh
bun run lint     # prettier + eslint
bun run check    # svelte-check
bun test         # vitest
bun run build
```

La CI GitHub Actions exécute les quatre.

## Documentation

- `docs/specs/` : les specs (G0)
- `docs/plans/` : les plans techniques (G1)
- `AGENTS.md` : règles du projet et pointeur vers le playbook
