# BODMOD

BODMOD — momentum-first food, movement and wellness app.

Migrated from the existing BODMOD Figma Make project into a standalone React + TypeScript + Vite app for GitHub + Netlify.

## Body and blood guide

Health → Blood contains the shared BODMOD × Raymond guide for 13 markers. Log a reading links to its selected marker. `public/body-guide.html` is a standalone, dependency-free educational guide with a schematic body map, reverse body-area lookup and source links. Cross-app URLs contain only a marker slug; the guide never reads or transfers health records and requests no camera access.

This branch has guide logic checked for marker selection, region highlights, reverse lookup, invalid input, cross-app direction and absence of storage/network/camera calls. Full Vite build and browser/mobile verification remain required before release; the local execution environment disconnected during implementation.
