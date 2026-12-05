# Portfolio handoff · 26 November 2026

Work paused at the owner's request. The edits are in the local working tree. No commit or deployment was made during this pass.

## Intended experience

Vertical document scroll should bring each of the 18 certificates to the center of a 3D ring, then turn each of the 13 CTF cases from spine to cover. Forward travel should leave the shelf for Projects. Reverse travel should select the same records in reverse order. The courtyard, camera and collection should read as one space.

## Changes on disk

- `src/components/portfolio/archive-scroll.ts` maps a bounded stretch of document scrolling to record position. The shared controller also handles arrows and horizontal drag. The galleries no longer consume vertical wheel events. Category changes reset the certificate collection to its first item.
- `CertificateRibbon.tsx` and `certificate-ring-motion.ts` use the real certificate records. `CtfRibbon.tsx` and `ctf-shelf-motion.ts` use one case per competition. Record controls, evidence dialogs and original document links are present.
- `archive-world.ts`, `FoundryBackdrop.tsx` and `foundry-backdrop.css` add a Three.js camera path, bronze seal, rails, and cloth standards to the existing courtyard. The still plates provide the fallback when WebGL is unavailable. The portfolio uses reduced-motion poses.
- The previous pass added the eight projects from `projects.txt` alongside WebRekon and VulnSpectra, and added the Build for Campus second-place award for VenueRelay.
- Installed `threejs-lighting` and `threejs-animation` in the user's Codex skills directory. `build-threejs-scroll-worlds` and `gsap-scrolltrigger` were already installed.

## Verification at pause

The production build, TypeScript check within the build, and lint passed for the gallery and scene changes. A final CSS edit corrected the Newsreader font URL to `/fonts/ctf-archive/newsreader-normal.woff2` after that build had begun. That experimental font set was later removed after no current frontend code referenced it.

The new finite-gallery browser test timed out waiting eight seconds for `.foundry-ready` on desktop Chromium with software WebGL. It stopped before checking the gallery boundaries. An earlier test passed for the previous gallery behavior and does not validate this revision.

## Resume point

Rebuild after the font edit. The local Playwright check is at `/tmp/portfolio-finite-gallery.cjs` with a longer startup timeout and page-error logging. Run it against the production preview on port 3623. If startup still times out, inspect hydration errors and compare WebGL startup with the fallback. Verify the first and last items, natural wheel exit, reverse scrolling, mobile swipe, category changes, and opening and closing evidence. Inspect the rendered courtyard and shelf before calling the visual work complete.
