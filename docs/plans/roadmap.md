# Roadmap

## Fait

- MVP web : groupes, invitations, dépenses égales/personnalisées, multi-devises, soldes,
  remboursements suggérés, marquage payé, isolation des accès.
- Page détail des comptes : soldes détaillés, calcul des remboursements étape par étape,
  récap par cadeau avec parts barrées des remboursements déjà faits.
- Remboursements liés à un cadeau, annulables avec confirmation ; édition des dépenses.
- Modes de remboursement : direct (chacun paie ceux qui ont avancé pour lui) et simplifié.
- Archiver, désarchiver et supprimer un groupe (depuis le groupe ou la liste).
- CI GitHub Actions : qualité, intégration PocketBase, build de l'image Docker.
- Serveur unique Docker (PocketBase + front statique), image GHCR multi-arch,
  manifest Kubernetes (`deploy/k8s.yaml`).
- PWA installable (iPhone, Android, desktop) avec manifest et icônes.

## Prochain

1. **Desktop Tauri** : empaqueter le front en app macOS/Windows/Linux, avec un serveur PocketBase
   configurable ; PKGBUILD AUR pour Arch.
2. **Client iOS natif** (si besoin d'une vraie app App Store).
3. **Import Splitwise**.
4. **Simplification optimale des dettes** (algorithme exact pour petits groupes ; le greedy actuel
   n'est pas garanti minimal).
5. **Photos de reçus, catégories, dépenses récurrentes**.
6. **Mode hors-ligne complet** (hors PWA installable).
7. **Multi-langue (FR/EN)**.
