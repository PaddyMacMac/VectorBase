# VectorBase

A local product catalogue with vector search and a Gemini-powered assistant.

[Open the offline demo](https://paddymacmac.github.io/VectorBase/) · [View the source](https://github.com/PaddyMacMac/VectorBase)

![VectorBase homepage](screenshots/vectorbase-home.png)

The public demo runs in your browser with sample data. It does not connect to a backend or send requests to Gemini.

## Run on Windows

Extract the source ZIP and double-click `VectorBase.cmd`. The launcher offers to install Java 27, Node.js and Docker Desktop if missing, builds the frontend and backend, starts the local database and opens the browser. Internet access and first-time installation approvals are required. Restart Windows if requested. Each fresh start builds from source; no executable is bundled.

The existing local `pgvector19` container and `tutorial-pg19-data` volume are retained. Back up existing data before upgrading. Enter the database password when prompted. Gemini is optional; configure it in AI Settings. AI requests send relevant catalogue data and conversation content to Google. Keep credentials out of source control.

Double-click again to open or stop the running app. Closing the browser does not stop it. `VectorBase.cmd Check`, `Stop`, `Status`, `Install`, `Shortcut` and `Preview` are optional commands. Logs are in `%LOCALAPPDATA%\ClaireTech\Vectorbase`. The app listens on localhost port 8080; the database uses port 5435. Do not expose either to the internet.

The internal Windows launcher and shortcut icon live in `scripts/`. Use the root `VectorBase.cmd` rather than running the PowerShell script directly.

## Development

Use Node.js 22.12+ (or a compatible newer version), Java 27 and Docker Desktop. From `frontend`, run `npm ci`, `npm run dev` for Vite development, `npm test` for unit tests, `npm run build` for production output, or `npm run demo` for the offline preview (`frontend/demo/index.html`). The Vite development server proxies API requests to the backend on port 8080.

Build the frontend before running `backend/mvnw.cmd clean verify` (or `./mvnw clean verify` on Unix). Maven packages `frontend/dist` as Spring static resources and writes the executable to `backend/target`. The launcher builds with tests skipped; CI runs tests separately. For browser tests, run `npm run bundle` then `npm run test:browser` in `frontend` with Chrome installed. The offline demo uses sample data, not the live database.

Source assets belong in `frontend/src/assets`; public files belong in `frontend/public`. Generated build files belong in `dist`, `demo` or `target`. The root `preview.html` is a lightweight link to the hosted offline demo, not a bundled copy of the app. GitHub Pages builds the demo from frontend sources; run `npm run demo` or `VectorBase.cmd Preview` to generate and open a local offline preview. Third-party licence obligations still apply when distributing builds.

## Backend structure

The Java code is organised by feature: `catalogue`, `search`, `assistant`, `indexing`, `settings` and `ai` (Gemini integration and status). Each uses only the subpackages it needs (`controller`, `service`, `repository`, `model`, `exception`). Shared validation lives in `shared`, typed properties in `configuration`, and `web.advice` turns domain exceptions into `ProblemDetail` responses. Vite builds a single HTML entry point. Spring Boot serves it using default static resource auto-configuration; React handles fragment navigation (for example `/#/catalogue`) and the typed API client uses relative `/api` URLs. No custom Java page routing or resource resolver is required. REST controllers handle API requests. Manual API requests are in `backend/src/test/http/api.http`. Maven and npm use version 1.0.0.

## Verification

This source revision has not been fully compiled or tested on Windows. The Java 27 toolchain and frontend dependencies are required to verify the build.

### Local HTTP and CORS

The production frontend and API share `http://127.0.0.1:8080`. Vite development and preview proxy `/api` to that address. No cross-origin access is required or enabled; do not add wildcard CORS headers. Both servers bind to loopback. This is a local application, not an authenticated public service. Existing `catalog.*` configuration overrides must be renamed to `catalogue.*`.

### Database upgrades

Flyway applies versioned PostgreSQL migrations at startup. Existing tutorial databases without Flyway history are baselined at version 0 and upgraded using the idempotent first migration. Back up an existing database before the first upgrade. Demonstration products are seeded only once; the development reset script is deliberately manual.

Frontend source is organised by feature under `frontend/src/features` (catalogue, search, assistant, lab, guide, home and settings). Application composition lives in `app`, HTTP transport in `api`, offline examples in `demo`, shared UI and utilities in `shared`, and navigation and animation retain their dedicated directories. Tests remain alongside their features or in `src/tests` for cross-feature checks.

### Loading performance and search visibility

Hero artwork uses WebP; assistant, lab, guide and settings are loaded on demand in the normal SPA build. Spring Boot compresses eligible text and JSON responses. The local application remains `noindex`. For an intentionally public **offline demonstration** only, set `VITE_PUBLIC_SITE=true` before running `npm run demo` to enable indexing of the single landing document. Fragment routes are not independently indexable pages; public multi-page SEO would require a separate public site or prerendered routes. No canonical URL or sitemap is invented without a deployment URL. The public UI flag is not access control; never expose the local REST service on its strength.

Engineering conventions for future changes are in [AGENTS.md](AGENTS.md).
