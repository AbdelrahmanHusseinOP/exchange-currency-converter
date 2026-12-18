# FX Checker: foreign exchange currency converter

A solution to the [Foreign exchange currency converter challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/foreign-exchange-currency-converter), built with Next.js (Pages Router), React Context, and CSS Modules.

## Features

- Convert an amount between any two of the 30 ECB currencies, with a searchable currency picker and one-click swap
- Live markets ticker with each pair's latest rate and change from the previous fixing
- Rate-history chart for the active pair, from 1 day up to 5 years, with open/last/change stats
- Compare one amount across several currencies side by side
- Pin favorite pairs and load them back into the converter
- Conversion log with delete and clear (behind a confirmation dialog)
- The active pair, amount and range are kept in the URL, so a conversion can be bookmarked or shared
- Responsive from 375px to 1440px, visible hover and focus states, and full keyboard support

## Tech decisions

| Requirement              | How it is met                                                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| State management         | A single React Context (`context/FxContext.tsx`) with a reducer. Components read state and actions through `useFx()`.                                           |
| Styling                  | CSS Modules only. Design tokens are CSS variables in `styles/globals.css`; shared button and card styles live in `styles/ui.module.css`.                        |
| Modals                   | `components/Modal` renders through `createPortal` into `#modal-root` (declared in `pages/_document.tsx`), with a focus trap, Escape to close and focus restore. |
| Routing                  | Pages Router: one server-rendered page (`pages/index.tsx`) and API routes under `pages/api`.                                                                    |
| Everything on the server | The browser never calls the exchange-rate provider. See the architecture section below.                                                                         |
| Production-ready secrets | Validated server-only env vars, signed httpOnly cookies, and security headers. See the security section below.                                                  |

## Architecture

```mermaid
flowchart LR
  Browser["Browser: Context + CSS Modules"] -->|"fetch /api/*"| ApiRoutes["Next API routes"]
  Gssp["getServerSideProps"] --> FxService
  ApiRoutes --> FxService["lib/server/fx.ts"]
  FxService -->|"server-only fetch"| Frankfurter["Frankfurter API (ECB)"]
  ApiRoutes --> CookieStore["lib/server/session.ts signed cookie"]
  Gssp --> CookieStore
```

- `getServerSideProps` renders the page with currencies, the current rate, compare rows, favorites and the log already filled in. The chart and ticker are included when they are ready within 2.5 seconds; otherwise the client loads them through the API routes so a slow upstream never blocks the page.
- `pages/api/*` is a backend-for-frontend: `convert`, `history`, `compare`, `ticker`, `favorites` and `log`. Inputs are validated with zod and currencies are checked against the provider's list.
- `lib/server/fx.ts` fetches EUR-based reference tables (the ECB publishes against EUR) and derives every cross rate on the server. This means one cached upstream call serves all pairs. Responses are cached in memory, and if a refresh fails the last good value is served instead of an error.
- Chart paths are computed on the server (`lib/server/chart.ts`), so the client only renders an SVG.
- Favorites and the conversion log are stored in an HMAC-signed, httpOnly cookie that only the API routes write. The server computes log entries itself; amounts or results sent by the client are never trusted.
- ESLint blocks importing `lib/server/*` from components or context, so server code cannot leak into the client bundle.

## Security

- `COOKIE_SECRET` signs the storage cookie (HMAC-SHA256, constant-time verification). A tampered or re-signed cookie is discarded. Rotating the secret simply resets stored favorites and logs.
- All server configuration is validated at startup by `lib/server/env.ts`; the app refuses to run with a missing or weak secret.
- No secrets use the `NEXT_PUBLIC_` prefix, and `.env*.local` files are git-ignored. Only `.env.example` is committed.
- A per-request nonce Content-Security-Policy is set in `proxy.ts`; HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy` are set in `next.config.ts`, and the `X-Powered-By` header is disabled.
- State-changing API calls (`POST`/`DELETE`) reject cross-origin requests, and the cookie is `SameSite=Lax`, `HttpOnly`, and `Secure` in production.
- Upstream requests have timeouts and errors are mapped to safe messages.

## Getting started

Requirements: Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
# Put a real secret in .env.local:
openssl rand -base64 48
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Name                       | Required | Default                          | Purpose                                                              |
| -------------------------- | -------- | -------------------------------- | -------------------------------------------------------------------- |
| `COOKIE_SECRET`            | Yes      | none                             | Signs the favorites/log cookie. At least 32 characters.              |
| `FX_API_BASE_URL`          | No       | `https://api.frankfurter.dev/v1` | Frankfurter-compatible rates API.                                    |
| `FX_API_KEY`               | No       | empty                            | Sent as a Bearer token from the server if your provider needs a key. |
| `FX_API_TIMEOUT_MS`        | No       | `8000`                           | Timeout for latest-rate requests.                                    |
| `FX_API_SERIES_TIMEOUT_MS` | No       | `30000`                          | Timeout for time-series requests, which are slow on a cold cache.    |

## Scripts

| Command                | What it does                             |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Start the dev server                     |
| `npm run build`        | Production build                         |
| `npm start`            | Serve the production build               |
| `npm run lint`         | ESLint                                   |
| `npm run format:check` | Prettier check (`npm run format` to fix) |
| `npm run typecheck`    | TypeScript                               |
| `npm test`             | Vitest unit tests for the server code    |

## Deployment (Vercel)

1. Import the repository in Vercel.
2. In **Settings → Environment Variables**, add `COOKIE_SECRET` (generate a new one; do not reuse your local value). Add the optional variables only if you need to change the defaults.
3. Deploy. The page and API routes run as serverless functions, and API responses send `Cache-Control: s-maxage` so rates are cached at the edge.

## Notes and limitations

- Frankfurter serves European Central Bank reference rates, published once per business day around 16:00 CET. The "1D" range and the ticker's change therefore compare the last two business-day fixings, which the UI states.
- The in-memory cache is per server instance. For multi-instance deployments with heavy traffic, swap it for a shared cache such as Redis.
