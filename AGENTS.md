# Project — Ardoise

## Playbook

This project follows the playbook: `/Users/thomo/Documents/Projets/context-engineering/AGENTS.md`.
In case of conflict: security > correctness > user instructions > project rules > playbook > style.

## Stack

| Layer                     | Choice              | Version |
| ------------------------- | ------------------- | ------- |
| Runtime / package manager | Bun                 | 1.4.5   |
| Frontend                  | SvelteKit           | 3.7.0   |
| UI                        | Svelte              | 5.63.0  |
| Backend                   | PocketBase          | 0.43.3  |
| Database                  | SQLite (PocketBase) | —       |
| Tests                     | Vitest              | 5.1.0   |

## Commands

- Install: `bun install`
- Backend: `cd backend && ./pocketbase serve` (http://127.0.0.1:8090)
- Dev: `bun run dev`
- Test: `bun test`
- Lint: `bun run lint`
- Typecheck: `bun run check`
- Build: `bun run build`

## Invariants

- Les montants sont stockés en centimes entiers (`amount_cents`), jamais en flottants.
- Un non-membre d'un groupe ne peut ni lire ni écrire ses données (règles PocketBase).
- La somme des parts d'une dépense est égale au montant de la dépense.
- La somme des soldes d'un groupe est zéro.
- `backend/pb_data/` n'est jamais commité.

## Data and secrets

- Never touch: `backend/pb_data/`
- Environment variables: `.env.example`
- No secrets in the repository.

## Workflow

- 1 feature/bug = 1 issue = 1 PR.
- Worktree: `.worktrees/issue-<id>-<slug>`.
- Independent reviewer + independent evidence verifier.
- Human merge.

## Exceptions to the playbook

- Pas encore de remote GitHub ni de CI distante au moment du bootstrap (repo local) — CI préparée dans `.github/workflows/ci.yml` dès la création du repo public.
- Nom « ardoise » : non unique sur GitHub à l'échelle globale, unique sur le compte du projet.

## Notes

- App web d'abord, packaging desktop Tauri (macOS, Windows, Linux/AUR) ensuite.
- MVP : voir `docs/specs/001-mvp.md` et `docs/plans/001-mvp.md`.
- Preuves : `docs/evidence/001-mvp.md`.
- Pièges PocketBase 0.43 : pas de `sort=-created` côté API, `maxSelect: 0` non persisté,
  batch requests désactivées par défaut.
