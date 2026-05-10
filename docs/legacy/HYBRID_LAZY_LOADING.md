# Hybrid ROM Lazy Loading

## What changed

- Startup no longer performs global ZIP extraction.
- APK preload now includes a starter pack (up to 6 ROM files per system folder).
- Library loads local ROMs first, then fetches remote catalog asynchronously.
- Remote ROMs are downloaded on demand when selected.
- ZIP extraction is lazy and cached.

## Runtime flow

1. App startup copies starter-pack assets only.
2. Library renders installed local ROMs quickly.
3. Remote catalog from `https://kika-ia.deepdarkness.com.br/roms` loads in background.
4. User taps remote ROM:
    - download to `DocumentDirectoryPath/roms`
    - extract if ZIP (lazy)
    - launch via existing Libretro core loader

## Key files

- `lib/libretro-emulador.ts`
- `services/romCatalogService.ts`
- `services/romScanner.ts`
- `app/(tabs)/biblioteca.tsx`
- `app/(tabs)/index.tsx`
- `android/app/build.gradle`

## Notes

- Core loading (`.so`) pipeline remains unchanged.
- Remote download URL currently uses:
    - `https://kika-ia.deepdarkness.com.br/roms/download?path=<remotePath>`
- If your backend uses a different download route, update `resolverUrlDownloadRom` in
  `services/romCatalogService.ts`.

