# Project Setup

## Requirements
- Node.js 18+
- npm 9+
- Expo CLI (`npm i -g expo-cli`) and EAS CLI (`npm i -g eas-cli`) if building native binaries.

## Install
```bash
cd mobile-client
npm install
cd backend-stubs
npm install
```

## Environment Variables
- Duplicate `.env.example` to `.env` in the repo root (Expo app) and fill the proxy URL/site id.
- Duplicate `backend-stubs/.env.example` to `backend-stubs/.env` and paste the Magento credentials (consumer key/secret + access token/secret).

## Local Development
1. Start the Magento proxy:
   ```bash
   cd backend-stubs
   npm run dev
   ```
2. In a second terminal, run the Expo web dev server:
   ```bash
   cd mobile-client
   npm run web
   ```
3. Open http://localhost:8081 for the Expo web preview. The proxy listens on `http://localhost:8787` (configurable via `.env`).

## Scripts
- `npm run web` – Expo Router web preview.
- `npm run ios` / `npm run android` – launch Expo on devices/simulators.
- `npm run lint` – ESLint（零 warning）。
- `npm run typecheck` – TypeScript 静态检查。
- `npm run check` – 连续执行 lint + typecheck，推荐提交前运行。
- `backend-stubs npm run dev` – tsx-based dev server.
- `backend-stubs npm run build && npm start` – compile to `dist/` and run in production mode.
