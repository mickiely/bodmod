# BODMOD

BODMOD — momentum-first food, movement and wellness app.

Migrated from the existing BODMOD Figma Make project into a standalone React + TypeScript + Vite app for GitHub + Netlify.

## Body and blood guide

Health → Blood contains the shared BODMOD × Raymond guide for 13 markers. Log a reading links to its selected marker. `public/body-guide.html` is a standalone, dependency-free educational guide with a schematic body map, reverse body-area lookup and source links. Cross-app URLs contain only a marker slug; the guide never reads or transfers health records and requests no camera access.

Validation on 18 December 2026: `npm run build` passed (Vite production build; existing large-bundle warning only). `Health.tsx` transpilation passed. Chrome verified the embedded guide on Health → Blood, the Creatinine reading's marker-specific help link, GGT and Creatinine selection, liver → related-test → GGT navigation, and cross-app link targets. At 390 × 844 the standalone guide's content width was 390 px with no horizontal overflow. Guide logic checked all 13 markers and 8 regions, invalid input fallback, both app directions and absence of storage/network/camera calls. No production deployment was performed.

## Report-driven 3D anatomy
The guide now uses real rotatable GLB models, with marker-related anatomy highlighted. It has whole-body and close-up views and device-gated AR (WebXR/Android Scene Viewer/iOS Quick Look). AR uses a generic model only; report values stay on the page. The anatomy is original, stylised and approximate, not a medical scan or body-aligned overlay.

BODMOD reads its own device-local readings and supplies its embedded guide through an origin- and window-checked message. A standalone page can open a BODMOD JSON backup locally. Results above a supplied upper limit get review flags; missing lower bounds mean a result below that upper limit is never declared normal. No patient data is embedded in source or cross-app URLs.

Optional care and GP questions have medical source links. Medicine/supplement topics are clinician-review prompts, never automatic treatment. The WhatStack handoff saves/exports a local care plan with readings excluded by default; a live WhatStack receiver is unverified.

Run `npm install` and `npm run build`. The build generates all13 models and copies the pinned model-viewer/Three.js assets and licences; generated files do not need to be checked in. No paid API or external runtime CDN is used by the health guide.
Validation: original geometry generated and rendered in Chrome; GGT/Creatinine switching and focus/care views checked; BODMOD synthetic-reading test displayed the expected flag and value. Guide logic tests passed for all13 markers, care coverage, latest values, missing/reference-limit caveats, private handoff and origin/source guards. A previous BODMOD Vite production build passed. The new reproducible asset pipeline awaits a build receipt because the Mac went offline. Native AR on a physical phone, offline reinstall and camera-tracking regression are unverified. Preview test-data cleanup was interrupted when the browser disconnected; do not treat its synthetic reading as patient data.
