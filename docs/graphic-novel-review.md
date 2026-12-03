# The Talent Factory: graphic-novel opening
**Review build. Not deployed.**

## What the story needs to explain
EmpowerED’s AI Talent Factory is an operating model for developing talent through real work, not simply a course catalogue or a job portal. The original industry enquiry now reveals two separate outputs: a deliverable the business can review and evidence it can evaluate about the people who did the work. Those outputs lead naturally into expert-led Product Engineering PODs, ETAF™ readiness assessment, and Talent as a Service. AI for Everyone is the path for applying AI in existing professions and teams.

Sources: [EmpowerED Careers and its Factory Model](https://empoweredcareers.ai/), [AI for Everyone](https://empoweredcareers.ai/ai-for-everyone/), the website’s existing journeys, and the supplied eight-scene brief. No new metrics, customer outcomes, employment guarantees, commercial terms, or savings claims were added.

## Audit and creative decisions
The live main branch began with the newer workbench exercise. The older ink-comic assets and the Catmull–Rom centreline still existed in source. That earlier presentation relied on scrolling past planes, had incomplete dialogue, and loaded multiple peripheral scraps. The workbench exercise demonstrated a specific decision, but did not introduce the full business model. This revision restores the original eight-beat story, retains the exercise in text view, uses existing character art and the Ink Guide, and progressively brings material into view instead of replacing the main illustrations.

| Chapter | What the visitor sees or does |
| --- | --- |
| The Opportunity | A new enquiry arrives; unfold the illustrated customer brief. |
| The Pressure | Compare the manual and AI-assisted routes to a reviewable quote. |
| The Adoption Gap | Inspect a tablet cutaway while the Ink Guide points toward the ownership gap. |
| The Graduate | Connect the experience problem to the three role-based pathways. |
| The Engineer | See what an experienced engineer checks that a generated draft cannot own. |
| The Connection | Inspect the supplied overhead workbench shot and see who does what in an expert-led POD. |
| The Proof | Separate the reviewed workflow from the contributor’s ETAF™ readiness evidence. |
| Your Next Chapter | Follow the Ink Guide through an illustrated corridor that opens into the live factory. |

The visual references were used as follows: the four original hand sprites animate grip, point, open palm and wave at different beats; the uploaded hand study informed their staging. The uploaded tablet and overhead frames are secondary inserts, not replacements. The corridor reference informed the portal, which uses the existing translucent doorway illustration over the live Three.js scene. Character and clothing movement was not simulated from flattened art.

## Files changed
- `src/story/novel-copy.ts`: eight chapters, captions, English and Tamil copy.
- `src/story/novel.ts`: one continuous progress model for wheel, swipe, chapter markers, keyboard, and range scrub; inspection states, Web Audio, focus, replay and fallback transcript.
- `src/story/opening-stage.ts`: authored stops on the existing centreline, depth-composited art, Ink Guide, progressive texture loading and portal.
- `src/factory/controller.ts`, `src/main.ts`, `src/styles/novel.css`: integrate with the current Three.js renderer, existing lobby and routing, and responsive UI.
- `public/opening/novel-reference-*.jpg`: the two supplied inspection inserts. Original WebP assets remain unchanged.
- `scripts/novel-smoke.mjs`: production-preview interaction regression tests.

## Architecture, performance and remaining work
No new application dependency and no separate render loop. The existing renderer draws the novel; the actual factory scene is composited only for the final reveal. The control surface derives its current chapter from the same progress value as the camera. Guest controls and text view work without sound; audio is synthesized only after opt-in. Asset loading is progressive; full-bleed plates are existing WebPs and insert JPEGs load on inspection, not on the first frame. The intro disposes scene geometry, textures and audio, and cancels active listeners when it closes.

The next production-quality step is separates: layered character and environment artwork for bespoke eyelines, arms, and richer instrument movement. That is where to raise the bar beyond Zero on visual storytelling, not by adding more controls. Final Tamil copy and approved client evidence should be reviewed by EmpowerED before publication. This is a reviewed iteration, not a claim of subjective parity.

## Running checks
Run `npm ci`, `npm run build` and `npm run preview`. Browser checks use `node scripts/novel-smoke.mjs` with Playwright installed in the test environment; set `PLAYWRIGHT_MODULE` or `CHROMIUM_BIN` if using external tools. The standard build keeps the existing GitHub Pages base path. No public deployment or push is part of this package.

## Results for this review build
- `npm run build` and `git diff --check` passed. Vite’s existing large-chunk warning remains; entry JavaScript is about 313 kB gzip versus about 302 kB for the released workbench build.
- Production-preview Chromium checks passed for all eight chapters, buttons, keyboard, scrolling, dragging/scrub, scene details, audio toggle, finale, menu replay, final-scene replay, skip, and workforce navigation. Desktop frames in all eight chapters were inspected; portrait mobile framing and controls were checked separately.
- Tamil switching, reduced-motion entry, touch swipe, all three direct journey URLs, and the WebGL-disabled transcript passed. The fallback retains the interactive workbench exercise.
- The two optional inspection images add about 1.5 MB combined, fetched only when their inserts open. No new application libraries or font downloads.

## GitHub release polish
The release adds an optional drag-to-open enquiry placed on the illustrated workbench with click, touch and keyboard alternatives; visual inspections live on the artwork as well as in text. Every panel now has its own camera framing, colour treatment and depth. A lit paper backdrop, original cutaway illustrations and a restrained page seam connect the chapters; the doorway reveal adds a clearly named arrival into the real factory. Motion effects are disabled or simplified under reduced motion. No new application dependency or visual downloads were added for this polish; existing layered images are fetched only when used. The build continues to make the business workflow and talent evidence visible separately, rather than copying Zero’s art or gestures.
