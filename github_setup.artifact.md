# GitHub Upload Preparation

This document outlines the steps to prepare and upload the **DeepEmule Xbox Elite** project to GitHub.

## 1. Prerequisites
- [ ] Large binary files (>100MB) identified? (None currently, largest is `libfbneo.so` at 64MB).
- [ ] Sensitive keys removed? (Checking `.env` and `keystore` locations).
- [ ] `.gitignore` optimized for React Native/Expo?

## 2. `.gitignore` Configuration
The following patterns must be ignored to prevent repo bloat and leakage:
```text
node_modules/
.expo/
dist/
build/
android/app/build/
android/.gradle/
android/app/*.keystore
ios/build/
*.apk
*.idsig
index.android.bundle
.pnpm-debug.log
.env
```

## 3. Upload Strategy
- **Repository Name**: `deep-emule-xbox-elite`
- **Visibility**: Private/Public (User to decide)
- **Method**: Git CLI
    - `git init`
    - `git add .`
    - `git commit -m "Initial commit: DeepEmule v3.5.2 Xbox Elite Master Stable"`
    - `git remote add origin <url>`
    - `git push -u origin main`

## 4. Large Files Note
Although no files exceed 100MB, `libfbneo.so` (64MB) and `executionHistory.bin` (23MB) are significant. Git LFS (Large File Storage) is recommended for `.so` files to keep the history light.
