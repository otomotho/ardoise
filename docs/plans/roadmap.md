# Roadmap

## Fait

- MVP web : groupes, invitations, dépenses égales/personnalisées, multi-devises, soldes,
  remboursements suggérés, marquage payé, isolation des accès.

## Prochain

1. **CI d'intégration PocketBase** : job GitHub Actions qui télécharge PocketBase, démarre le
   serveur, applique les migrations et rejoue les tests d'accès (AC6).
2. **Desktop Tauri** : empaqueter le front en app macOS/Windows/Linux, avec un serveur PocketBase
   configurable ; PKGBUILD AUR pour Arch.
3. **Import Splitwise**.
4. **Simplification optimale des dettes** (algorithme exact pour petits groupes ; le greedy actuel
   n'est pas garanti minimal).
5. **Photos de reçus, catégories, dépenses récurrentes**.
6. **Mode hors-ligne / PWA**.
7. **Multi-langue (FR/EN)**.
