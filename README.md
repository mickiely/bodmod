# BODMOD

BODMOD — momentum-first food, movement and wellness app.

Migrated from the existing BODMOD Figma Make project into a standalone React + TypeScript + Vite app for GitHub + Netlify.

## Body and blood guide

Health → Blood contains the shared BODMOD × Raymond guide for 13 markers. Log a reading links to its selected marker. `public/body-guide.html` is a standalone, dependency-free educational guide with a schematic body map, reverse body-area lookup and source links. Cross-app URLs contain only a marker slug; the guide never reads or transfers health records and requests no camera access.

Validation on 18 December 2026: `npm run build` passed (Vite production build; existing large-bundle warning only). `Health.tsx` transpilation passed. Chrome verified the embedded guide on Health → Blood, the Creatinine reading's marker-specific help link, GGT and Creatinine selection, liver → related-test → GGT navigation, and cross-app link targets. At 390 × 844 the standalone guide's content width was 390 px with no horizontal overflow. Guide logic checked all 13 markers and 8 regions, invalid input fallback, both app directions and absence of storage/network/camera calls. No production deployment was performed.
