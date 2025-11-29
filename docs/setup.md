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
- Optional backend toggles:
  - `MAGENTO_DEFAULT_CARRIER_CODE` / `MAGENTO_DEFAULT_METHOD_CODE` - shipping carrier + method codes (defaults to `flatrate`).
  - `MAGENTO_PAYMENT_METHOD` - payment method code (defaults to `checkmo`).
  - `MAGENTO_USE_DEMO_ORDERS=true` - keep in-memory demo orders for local testing.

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
- `npm run web` - Expo Router web preview.
- `npm run ios` / `npm run android` - launch Expo on devices or simulators.
- `npm run lint` - ESLint (zero warnings allowed).
- `npm run typecheck` - TypeScript static type checks.
- `npm run check` - Runs lint followed by typecheck, recommended before commits.
- `backend-stubs npm run dev` - tsx-based dev server.
- `backend-stubs npm run build && npm start` - compile to `dist/` and run in production mode.

## In-app signup
- The Account tab exposes a `Sign up` button that navigates to `/signup`.
- On iOS/Android the Magento registration form renders inside an embedded WebView.
- On Expo Web we open the registration page in a new tab because `react-native-webview` is not available.
