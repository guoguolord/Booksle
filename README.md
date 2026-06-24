# Booksle

Booksle is a personal bookshelf app built with React, Vite, Tailwind CSS, and Capacitor for Android.
It is designed for managing physical books, recording storage locations, maintaining a wishlist, and using AI to speed up metadata entry.

## Features

- Personal library management with read status, progress, tags, and purchase info
- Multi-location storage tracking for the same book
- Wishlist management for books you want to read later
- ISBN barcode scanning on Android with ML Kit
- AI-assisted metadata completion for title, author, publisher, summary, and category
- Cover photo capture and gallery selection
- AI-based title recognition from a book cover photo
- Local persistence through `localStorage`
- Android packaging through Capacitor

## Tech Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS 4
- Capacitor Android
- `@capacitor/camera`
- `@capacitor-mlkit/barcode-scanning`

## Project Structure

```text
src/
  App.tsx                Main app UI and interactions
  LoginScreen.tsx        Local login/onboarding UI
  types.ts               Data models and seed data
  api/deepseek.ts        OpenAI-compatible AI client
  utils/image.ts         Cover image orientation normalization
  assets/                Local fonts and cover assets
android/                 Capacitor Android project
scripts/                 Utility scripts
```

## Local Development

Prerequisites:

- Node.js 20+
- npm
- Android Studio and Android SDK for Android builds
- ADB if you want to install to a device

Install dependencies:

```bash
npm install
```

Run the web app locally:

```bash
npm run dev
```

Build the web bundle:

```bash
npm run build
```

Type-check the project:

```bash
npm run lint
```

## Android

Sync web assets into the Android project:

```bash
npm run android:sync
```

Build a debug APK:

```bash
npm run android:build
```

Install the debug APK to a connected device:

```bash
npm run android:install
```

Generated APK path:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## AI Configuration

Booksle uses an OpenAI-compatible chat completions API for AI features.
You configure the provider directly inside the app.

Required fields in the in-app settings:

- Base URL
- API Key
- Model name

Current supported AI flows:

- Fill book metadata from a title or ISBN
- Recognize a book title from a cover image

For cover title recognition, the configured model must support image input.

## Notes

- App data is currently stored locally in the device or browser.
- The current lint command may fail because of an existing type issue in `vite.config.ts`.
- This repository includes the Capacitor Android project and web source together.

## Branching

The `v1` branch is intended to capture the current app baseline for the first packaged version.
