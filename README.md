# Aethelon — Interactive Film Universe

An interactive, explorable 3D cinematic universe built with **React 19**, **TypeScript**, **Three.js**, **GSAP**, **Zustand**, and **Firebase**. Visitors step into a central **Astral Archive Hub** and enter five original, atmospheric film worlds featuring procedural PBR materials, custom lighting, spatial Web Audio soundscapes, third-person character navigation, environmental storytelling, physics collision boundaries, adaptive rendering quality, mobile touch controls, and optional cloud synchronization.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Creative Vision](#2-creative-vision)
3. [Key Features](#3-key-features)
4. [Cinematic Worlds](#4-cinematic-worlds)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture](#6-system-architecture)
7. [Complete Folder Structure](#7-complete-folder-structure)
8. [Prerequisites](#8-prerequisites)
9. [Installation Instructions](#9-installation-instructions)
10. [VS Code Setup](#10-vs-code-setup)
11. [Local Development Instructions](#11-local-development-instructions)
12. [Environment Variables](#12-environment-variables)
13. [API and External Service Evaluation](#13-api-and-external-service-evaluation)
14. [Firebase Setup](#14-firebase-setup)
15. [Authentication Configuration](#15-authentication-configuration)
16. [Database Setup](#16-database-setup)
17. [Storage Configuration](#17-storage-configuration)
18. [Security Rules](#18-security-rules)
19. [Asset Management](#19-asset-management)
20. [Adding a New World](#20-adding-a-new-world)
21. [Adding New Interactive Objects](#21-adding-new-interactive-objects)
22. [Adding Story Chapters](#22-adding-story-chapters)
23. [Adding 3D Models](#23-adding-3d-models)
24. [Performance Optimization](#24-performance-optimization)
25. [Testing Instructions](#25-testing-instructions)
26. [Production Build Instructions](#26-production-build-instructions)
27. [GitHub Publishing Instructions](#27-github-publishing-instructions)
28. [Vercel Deployment](#28-vercel-deployment)
29. [Netlify Deployment](#29-netlify-deployment)
30. [Troubleshooting](#30-troubleshooting)
31. [Security Considerations](#31-security-considerations)
32. [Accessibility](#32-accessibility)
33. [License and Asset Attribution](#33-license-and-asset-attribution)

---

## 1. Project Overview

**Aethelon** treats a film anthology as a living spatial medium rather than a static catalog of trailers and synopsis cards. Visitors begin in an atmospheric obsidian chamber—the **Astral Archive Hub**—anchored by a rotating gyroscopic astrolabe and five living portals. Each portal transports the explorer into a self-contained film set with distinct terrain geometry, lighting mood, environmental particles, interactive characters and artifacts, triggered set-piece events, and synchronized chapters in a Discovery Journal.

The application runs immediately offline/locally using browser `localStorage` persistence and procedural WebGL/Canvas/Web Audio synthesis (requiring zero paid API keys or external media servers), while seamlessly integrating **Firebase Authentication** and **Cloud Firestore** when configured.

---

## 2. Creative Vision

- **Original IP Only**: All worlds, characters, organizations, architecture, lore chapters, and emblems are original creations designed specifically for Aethelon.
- **Cinematography First**: Every world opens with a skippable **GSAP** establishing camera sweep, ACES Filmic tone mapping, studio-derived PMREM environment reflections, depth fog, and reactive spatial audio.
- **Zero Friction, Dual Access**: Visitors can explore every world freely in 3D **or** read unlocked/available narrative chapters, dossiers, and fast-travel destinations directly from accessible modal interfaces without needing to hunt manually across every corner of a map.

---

## 3. Key Features

- **Astral Archive Hub + 5 Original Film Worlds**: Independently streamed via dynamic `import()` code-splitting.
- **Third-Person Character Rig & Physics**: Smooth third-person avatar (`ExplorerRig`) with walk kinematics, sprint, jump, deterministic heightmap ground sampling, cylindrical/AABB obstacle resolution, circular boundary clamping, and camera ground-collision protection (`PhysicsWorld`).
- **Interactive Storytelling**: Click-to-inspect raycasting, proximity `E` key / action-button prompts, character dialogues, lore transmissions, artifact inspections, and scripted world events.
- **Portal Dossier & Fast Travel**: Inspect world dossiers from the hub before entering, or fast-travel directly to key film landmarks inside any world via the collapsible **Bottom Control Dock**.
- **Adaptive Quality & Software-GL Guardrails**: Three quality tiers (`low` Performance, `balanced` Balanced, `high` High Fidelity with optional `EffectComposer` + `UnrealBloomPass`), plus automatic software-renderer detection (`SwiftShader` / `llvmpipe` fallback frame pacing).
- **Procedural Web Audio Synthesizer (`AudioEngine`)**: World-specific harmonic pads, ambient noise filters, interaction chimes, portal swooshes, and event swells—fully gated behind user gesture unlock and per-channel mixers (`Master`, `Music`, `Ambience`, `Effects`, `Mute`).
- **Mobile & Responsive Controls**: Touch virtual joystick, drag-to-orbit touch camera zone, jump button, and compact responsive HUD.
- **Hybrid Persistence (`localStorage` + Cloud Firestore)**: Instant anonymous local progress and preferences with optional verified Google Sign-In cloud synchronization and timestamp/union merge logic (`mergeProgressMaps`).
- **SEO & Accessibility**: Canonical Open Graph/Twitter meta tags, Schema.org `WebApplication` JSON-LD, `robots.txt`, `sitemap.xml`, keyboard shortcuts (`WASD`/Arrows, `Shift`, `Space`, `E`, `H` Zen HUD toggle, `Esc`), `prefers-reduced-motion` toggle, React `ErrorBoundary`, and a full **WebGL Fallback Archive View**.

---

## 4. Cinematic Worlds

| World ID | Film Title | Genre | Tone & Visual Identity |
| :--- | :--- | :--- | :--- |
| `last-frontier` | **The Last Frontier: Kaelen-IV** | Sci-Fi Survival | Cold titanium research outpost (`#d89a56`), red iron-oxide ridge terrain, rotating comms tower, survey rover, drifting dust haze. |
| `forgotten-kingdom` | **The Forgotten Kingdom: Aurelia Vallis** | Mythic Fantasy | Golden-hour mist, mossy basalt colonnades, sunken fountain, ancient obelisk, rising amber spores. |
| `city-never-sleeps` | **The City That Never Sleeps: Sector 9** | Neo-Noir Urban | Wet asphalt boulevard with clearcoat reflections, procedural glowing facade windows, cyan/magenta signage, transit tram, rainfall particles. |
| `silent-ocean` | **The Silent Ocean: Thalassa** | Abyssal Mystery | Deep pelagic indigo fog, sunlit caustic floor, sunken bathysphere station, hydrothermal vents, drifting bioluminescence. |
| `final-hour` | **The Final Hour: New Meridian Crossing** | Post-Collapse Drama | Overcast amber dusk, rusted girder truss bridge, abandoned tramcar, swaying wind reeds, distant horizon dust. |

---

## 5. Technology Stack

- **UI Framework**: React 19 + TypeScript + Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS tokens (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **3D Rendering**: Three.js (`WebGLRenderer`, `PMREMGenerator`, `RoomEnvironment`, `EffectComposer`, `UnrealBloomPass`, custom GLSL portal shader)
- **Camera Choreography**: GSAP (`gsap`)
- **Physics & Collisions**: Deterministic custom `PhysicsWorld` (zero WASM bundle overhead, instant startup, React 19 safe)
- **State Management**: Zustand (`useUniverseStore`)
- **Audio**: Web Audio API procedural soundscape & SFX synthesizer (`AudioEngine`)
- **Backend / Auth**: Firebase SDK (`firebase/app`, `firebase/auth`, `firebase/firestore`)
- **Testing & Linting**: Vitest (`vitest`), TypeScript (`tsc --noEmit`), ESLint (`eslint` + `@firebase/eslint-plugin-security-rules`)

---

## 6. System Architecture

```
+-------------------------------------------------------------------+
|                        React UI Layer (src/App.tsx)               |
|  LandingOverlay · TopBar · BottomControlDock · MobileTouchControls |
|  PortalDossierModal · StoryInspectionModal · UniverseModals       |
+---------------------------------+---------------------------------+
                                  | Zustand Store (useUniverseStore)
        +-------------------------+-------------------------+
        v                                                   v
+-------------------------------+       +-------------------------------+
|    3D Engine (UniverseStage)  |       |  Services & Repositories      |
|  - Three.js WebGLRenderer     |       |  - UniverseRepository         |
|  - Dynamic World Streaming    |       |    (localStorage + Firestore) |
|  - PhysicsWorld & ExplorerRig |       |  - AuthService (Google Popup) |
|  - GSAP Intro & AudioEngine   |       |  - firebaseClient (DB + Auth) |
+---------------+---------------+       +-------------------------------+
                | dynamic import()
                v
+-------------------------------------------------------------------+
|  Isolated Scene Builders                                          |
|  buildHubScene · buildLastFrontier · buildForgottenKingdom        |
|  buildCityNeverSleeps · buildSilentOcean · buildFinalHour         |
+-------------------------------------------------------------------+
```

Separation of concerns:
- **Rendering** lives strictly inside `src/scene/`, `src/universe/`, and `src/worlds/` with full GPU `.dispose()` cleanup between transitions.
- **State & Persistence** live inside `src/stores/` and `src/services/`.
- **UI & Accessibility** live inside `src/components/` without coupling React re-renders to `requestAnimationFrame`.

---

## 7. Complete Folder Structure

```text
.
├── .env.example
├── .gitignore
├── .prettierrc
├── LICENSE
├── README.md
├── eslint.config.js
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── netlify.toml
├── package.json
├── security_spec.md
├── storage.rules
├── tsconfig.json
├── vercel.json
├── vite.config.ts
├── public/
│   ├── robots.txt
│   └── sitemap.xml
├── tests/
│   └── universe.test.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── components/
    │   ├── controls/
    │   │   └── MobileTouchControls.tsx
    │   ├── navigation/
    │   │   ├── BottomControlDock.tsx
    │   │   └── TopBar.tsx
    │   └── ui/
    │       ├── ErrorBoundary.tsx
    │       ├── LandingOverlay.tsx
    │       ├── PortalDossierModal.tsx
    │       ├── StoryInspectionModal.tsx
    │       ├── UniverseModals.tsx
    │       ├── WebGLFallbackView.tsx
    │       └── WorldArtwork.tsx
    ├── data/
    │   ├── assetManifest.ts
    │   └── worlds.ts
    ├── scene/
    │   ├── core/
    │   │   ├── UniverseStage.ts
    │   │   └── WorldBuilderUtils.ts
    │   ├── materials/
    │   │   └── proceduralTextures.ts
    │   ├── physics/
    │   │   └── PhysicsWorld.ts
    │   └── player/
    │       └── ExplorerRig.ts
    ├── services/
    │   ├── audio/
    │   │   └── AudioEngine.ts
    │   ├── auth/
    │   │   └── AuthService.ts
    │   ├── firebase/
    │   │   └── firebaseClient.ts
    │   └── repositories/
    │       └── UniverseRepository.ts
    ├── stores/
    │   └── useUniverseStore.ts
    ├── types/
    │   └── universe.ts
    ├── universe/
    │   ├── UniverseHub/
    │   │   └── buildHubScene.ts
    │   └── WorldManager/
    │       └── loadWorldBuilder.ts
    └── worlds/
        ├── city-never-sleeps/
        │   └── buildCityNeverSleeps.ts
        ├── final-hour/
        │   └── buildFinalHour.ts
        ├── forgotten-kingdom/
        │   └── buildForgottenKingdom.ts
        ├── last-frontier/
        │   └── buildLastFrontier.ts
        └── silent-ocean/
            └── buildSilentOcean.ts
```

---

## 8. Prerequisites

- **Node.js**: `v20.x` or `v22.x` recommended
- **npm**: `v10.x`+ (or `bun` / `pnpm`)
- **Modern WebGL2-capable Browser**: Chrome, Edge, Firefox, or Safari (graceful WebGL fallback UI renders automatically if WebGL is disabled)
- **Optional**: A Firebase project (free Spark tier supported) if you want cloud authentication and cross-device Firestore synchronization outside the provisioned default configuration.

---

## 9. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd aethelon-film-universe

# 2. Install dependencies
npm install
```

---

## 10. VS Code Setup

Recommended VS Code extensions:
- **ESLint** (`dbaeumer.vscode-eslint`)
- **Prettier - Code formatter** (`esbenp.prettier-vscode`)
- **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
- **Firebase** / Firestore rules syntax highlighting if editing `firestore.rules`

Open the project folder in VS Code (`code .`), open the integrated terminal, and run `npm run dev`.

---

## 11. Local Development Instructions

```bash
# Start the Vite dev server on http://localhost:3000
npm run dev
```

Deep-linking into specific worlds works directly via query string:
- Hub: `http://localhost:3000/`
- Specific World: `http://localhost:3000/?world=last-frontier` (or `forgotten-kingdom`, `city-never-sleeps`, `silent-ocean`, `final-hour`)

---

## 12. Environment Variables

Copy `.env.example` to `.env.local` if overriding defaults:

```env
# Optional server-side key if you later add Gemini/AI server routes
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# Canonical URL used in deployment & metadata documentation
APP_URL="MY_APP_URL"

# Optional Firebase Web Config overrides (otherwise firebase-applet-config.json is used)
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_FIRESTORE_DATABASE_ID=""
```

Rules:
- Never commit `.env` or `.env.local` (already ignored in `.gitignore`).
- Only `VITE_*` variables are exposed to browser code.

---

## 13. API and External Service Evaluation

1. **Features requiring zero external APIs**: 3D worlds, procedural PBR materials, physics/collisions, lighting, Web Audio soundscapes, narrative chapters, local save state (`localStorage`).
2. **Features using optional external backend**: Cross-device user account sign-in (`Google Sign-In`) and synchronized progress/preferences.

| Service | Purpose | Credentials Needed | Configured In | Free Tier | Local Alternative |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Firebase Authentication & Cloud Firestore** | Verified Google login + per-user saved progress & settings | Public Firebase Web SDK config (`apiKey`, `projectId`, `appId`, `authDomain`, `firestoreDatabaseId`) | `firebase-applet-config.json` or `VITE_FIREBASE_*` env vars | Yes (Spark Plan) | Full anonymous `localStorage` persistence built in |

---

## 14. Firebase Setup

This project is pre-wired for Firebase via `firebase-applet-config.json` and `src/services/firebase/firebaseClient.ts`. If you connect your own Firebase project:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a **Web App** and copy its SDK configuration into `firebase-applet-config.json` or `.env.local` (`VITE_FIREBASE_*`).
3. Enable **Cloud Firestore** (note custom `firestoreDatabaseId` if not `(default)`).
4. Deploy `firestore.rules` and `storage.rules`:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```

---

## 15. Authentication Configuration

1. In Firebase Console, open **Authentication → Sign-in method**.
2. Enable **Google** provider.
3. Under **Authentication → Settings → Authorized domains**, add:
   - `localhost` (for local development)
   - Your production Vercel/Netlify domain(s).
4. Note: Anonymous exploration never requires authentication. Verified Google Sign-In (`email_verified == true`) activates cloud synchronization inside **Account**.

---

## 16. Database Setup

Firestore follows the schema defined in `firebase-blueprint.json`:

- `/users/{userId}` — Non-sensitive profile root (`uid`, `displayName`, `favoriteWorldIds`, `createdAt`, `updatedAt`).
- `/users/{userId}/private/info` — Strictly owner-isolated PII (`uid`, `email`, `createdAt`, `updatedAt`).
- `/users/{userId}/progress/{worldId}` — Per-world discoveries, triggered events, and unlocked chapters (`userId`, `worldId`, `discoveredIds`, `activatedEventIds`, `completedChapterIds`, `visited`, `createdAt`, `updatedAt`).
- `/users/{userId}/settings/preferences` — Synchronized rendering quality and audio mix settings.

---

## 17. Storage Configuration

`storage.rules` is included for future optional user-owned image/snapshot captures under `/users/{userId}/captures/{fileName}`:
- Enforces `request.auth.token.email_verified == true` and `request.auth.uid == userId`.
- Restricts uploads to `webp`, `png`, or `jpeg` under `5 MB`.
- Denies all other paths by default.

---

## 18. Security Rules

`firestore.rules` enforces strict owner-only access with defensive validation:
- Global default deny (`allow read, write: if false`).
- Requires verified email (`request.auth.token.email_verified == true`) and `request.auth.uid == userId`.
- Prevents collection scraping (`allow list: if false` on `/users`, `private`, and `settings`; owner-constrained `list` on `progress`).
- Immutable ownership (`uid`, `userId`, `worldId`, `createdAt`) and server-enforced timestamps (`request.time`).
- Strict field allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) plus bounded arrays and safe ID regex checks (`^[a-zA-Z0-9_-]+$`).

Validate rules locally anytime with:
```bash
npm run lint:rules
```
See `security_spec.md` for the full list of invariants and adversarial payload checks.

---

## 19. Asset Management

- **Zero External 404 Guarantee**: All 3D textures (`stone`, `asphalt`, `metal`, `rust`, `facade`, `neon signage`, `contact shadows`), 2D world cover artwork (`WorldArtwork.tsx`), and soundscapes (`AudioEngine.ts`) are procedurally generated on the client.
- **`src/data/assetManifest.ts`**: Central typed registry auditing each asset category, memory strategy, and zero-404 status.
- If adding static binary files later, place compressed `.glb`, `.ktx2`, `.webp`, or `.mp3` assets inside `public/assets/`.

---

## 20. Adding a New World

1. Add the new slug to `WorldId` in `src/types/universe.ts` and add its slug to `isValidWorldId()` in `firestore.rules` (then re-run `npm run lint:rules` and deploy rules).
2. Add the complete `WorldDefinition` (metadata, chapters, destinations, interactables, events, lighting palette) to `src/data/worlds.ts`.
3. Create `src/worlds/<new-world>/build<NewWorld>.ts` returning a `BuiltWorldScene` (`root`, `dispose`, `update`, `triggerEvent`).
4. Register the lazy `import()` chunk in `src/universe/WorldManager/loadWorldBuilder.ts`.
5. Add a matching soundscape preset in `src/services/audio/AudioEngine.ts` and visual artwork theme in `src/components/ui/WorldArtwork.tsx`.

---

## 21. Adding New Interactive Objects

1. In `src/data/worlds.ts`, add an entry to the target world's `entities` array (`id`, `kind`, `title`, `roleOrType`, `summary`, `dialogueOrLog`, `position`, optional `storyChapterId`, optional `eventId`).
2. In that world's builder file (`src/worlds/.../build*.ts`), construct the 3D prop/character mesh and call `ctx.registerInteractable(entitySpec, group, interactionRadius)` plus `createInteractionBeacon(accentColor)` so visitors receive hover raycast hits, proximity prompts (`E`), and story modal inspection.

---

## 22. Adding Story Chapters

Add a `StoryChapter` entry (`id`, `number`, `title`, `excerpt`, `locationName`, `transcript`) to `chapters` in `src/data/worlds.ts`, then reference its `id` via `storyChapterId` on an interactive entity in that world. Inspecting that entity unlocks the chapter in both the Discovery Journal (`UniverseModals.tsx`) and Firestore progress sync.

---

## 23. Adding 3D Models

To load external `.glb`/`.gltf` models with Draco or Meshopt compression:
1. Place compressed `.glb` assets under `public/assets/models/` and decoder WASM files under `public/assets/draco/`.
2. Import `GLTFLoader` (`three/addons/loaders/GLTFLoader.js`) and `DRACOLoader` (`three/addons/loaders/DRACOLoader.js`) inside the world builder or shared loader helper.
3. Traverse loaded meshes to set `castShadow`/`receiveShadow`, attach colliders to `ctx.physics`, and ensure `geometry.dispose()`, `material.dispose()`, and texture `.dispose()` execute inside the world's `dispose()` hook.

---

## 24. Performance Optimization

- **World-Level Code Splitting**: Only the requested scene chunk (`buildHubScene` or one world builder) is downloaded and instantiated via `loadWorldBuilder.ts`.
- **Resource Disposal**: `UniverseStage.loadScene` invokes `activeWorld.dispose()` before building the next environment, preventing geometry, material, texture, and render-target leaks.
- **Zero-GC Frame Loop**: Reusable pre-allocated `THREE.Vector3` and `THREE.Vector2` helpers in `UniverseStage.ts` and `PhysicsWorld.ts` avoid per-frame allocations.
- **Adaptive Quality Tiers**: Adjusts `devicePixelRatio` cap (`1`, `1.5`, `2`), directional shadow maps (`PCFSoftShadowMap`), and `UnrealBloomPass` composer activation.
- **Software Renderer Protection**: Detects SwiftShader/llvmpipe environments and disables expensive shadows/bloom automatically while capping pixel ratio to `1`.

---

## 25. Testing Instructions

```bash
# Run unit & integration checks (world integrity, asset manifest, physics bounds/collisions, sync merge)
npm test

# Run TypeScript typechecking
npm run lint

# Validate Firestore security rules with ESLint
npm run lint:rules
```

---

## 26. Production Build Instructions

```bash
# Build optimized static bundle into dist/
npm run build

# Preview the production bundle locally
npm run preview
```

---

## 27. GitHub Publishing Instructions

```bash
git init
git add .
git commit -m "feat: initial Aethelon interactive film universe"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

Verify `.gitignore` excludes `node_modules/`, `dist/`, and `.env*` files before pushing.

---

## 28. Vercel Deployment

`vercel.json` is pre-configured with Vite build settings, SPA catch-all rewrites, and security/CSP headers.

1. Import your GitHub repository in [Vercel](https://vercel.com/).
2. Keep Build Command `npm run build` and Output Directory `dist`.
3. Add optional `VITE_FIREBASE_*` environment variables in Project Settings if using a custom Firebase project.
4. Deploy and add the assigned `.vercel.app` domain to Firebase **Authentication → Authorized domains**.

---

## 29. Netlify Deployment

`netlify.toml` is pre-configured with SPA redirects (`/* -> /index.html`, status `200`) and HTTP security headers.

1. Connect your GitHub repository in [Netlify](https://www.netlify.com/).
2. Build Command: `npm run build`, Publish directory: `dist`.
3. Configure any optional `VITE_FIREBASE_*` environment variables under Site Configuration.
4. Add the `.netlify.app` domain to Firebase **Authentication → Authorized domains**.

---

## 30. Troubleshooting

- **Black screen or WebGL error**: Confirm hardware acceleration is enabled in browser settings. If WebGL is unavailable, Aethelon automatically switches to `WebGLFallbackView` so all world dossiers and chapters remain accessible.
- **Audio does not play immediately**: Browsers block Web Audio until a user click/tap/keypress; clicking **Enter Universe** or toggling audio in Settings unlocks the `AudioContext`.
- **Google Sign-In popup blocked or unauthorized-domain error**: Allow popups for `localhost` / your deployment domain and confirm the domain is listed under Firebase **Authentication → Authorized domains**.
- **Firestore permission denied**: Ensure the signed-in Google account has a verified email (`email_verified == true`) and that `firestore.rules` is deployed to the configured database (`ai-studio-6577ab2a-2c66-463a-8560-3b27470af7e0` or your own project's database).

---

## 31. Security Considerations

- **No Secret Leakage**: No private API keys or admin credentials exist in frontend code (`firebase-applet-config.json` contains only standard public Firebase Web SDK identifiers).
- **Content Security Policy & Security Headers**: `vercel.json` and `netlify.toml` set `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a scoped `Content-Security-Policy` permitting Firebase Auth/Firestore/Fonts while blocking `object-src` and unsafe framing.
- **Backend-Enforced Ownership**: UI hiding is never treated as security; `firestore.rules` and `storage.rules` enforce verified identity, owner UID binding, field allowlists, array bounds, and PII isolation on Google servers.
- **Recommended Before Public Launch**: Review `firestore.rules` carefully, enable **Firebase App Check** (reCAPTCHA Enterprise) in the Firebase Console for production abuse protection, and confirm authorized OAuth domains.

---

## 32. Accessibility

- **Keyboard Navigation**: `W/A/S/D` or Arrow keys move, `Shift` sprints, `Space` jumps, `E` interacts, `H` toggles Zen HUD, `Escape` closes modals or skips intro fly-ins.
- **Non-3D Story Access**: Every world, fast-travel location, dossier, and story chapter is readable through the **Worlds** switcher, **Journal** modal, and **WebGL Fallback View** (`role="dialog"`, `aria-modal="true"`, semantic landmarks).
- **Reduced Motion**: Automatically detects OS `(prefers-reduced-motion: reduce)` and offers a manual toggle in Settings to skip camera sweeps and soften motion.

---

## 33. License and Asset Attribution

- **License**: Released under the **MIT License** (see `LICENSE`).
- **Assets & Original Content**: All 3D scene compositions, procedural Canvas2D textures, shaders, sound synthesis patches, world lore, and UI artwork are original assets created for Aethelon with zero third-party copyrighted film IP or unattributed external media dependencies.
