# UI Planning Notes

## Global Navigation Concept (NTCA)
- **Top App Bar**
  - Left: `Account` entry point (profile avatar or "Account" label).
  - Center: NTCA logotype.
  - Right: shopping bag icon (cart shortcut).
- **Bottom Floating Nav**
  - Glassmorphism: semi-transparent, blurred backdrop, floating above content.
  - 5 tabs: `Home`, `Menu`, `Discover`, `Search`, `Notification`.
  - Should adapt per-site theme tokens from `src/sites/config.ts` (e.g., NTCA gradients, future sites will override).
- Apply same pattern across iOS/Android/Web builds so switching sites only swaps assets/colors.

> TODO: design Tamagui components for the glass nav (blur view + icon labels) and wire them into the shared layout `_layout.tsx` when implementing the tab structure.
