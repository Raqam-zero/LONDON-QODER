# monopo london — extracted homepage design system

## Reference, scope and provenance

- Reference: https://monopo.london/ (production homepage, captured 2026-12-03).
- Scope: the entire homepage, initial loading, desktop pointer lens, project scrolling, navigation overlay, cookies and footer. Linked case studies/services/team/news are destinations, not additional pages requested for reconstruction.
- Workspace was empty at inspection. Next.js must be initialized after this report.
- Raw production HTML: `.reference/index.html`; readable markup: `.reference/markup.html`.
- Production CSS is embedded in HTML, not a linked stylesheet. All embedded styles are preserved in `.reference/inline.css`. There are no authored `:root` token variables or `clamp()` rules in this CSS; the fluid type system uses `max(vw, px)`.
- Production JavaScript: `_nuxt/d361f7a.js`, `fc1ae5f.js`, `4998ad2.js`, `c906f4c.js`, `aaa3fb1.js`, plus static build `1796215956` state/payload/manifest. Copies and readable `.pretty.js` versions are in `.reference/`.
- Source shorthand below: **A** = `aaa3fb1.pretty.js`, **H** = `fc1ae5f.pretty.js`, **V** = `c906f4c.pretty.js`, **P** = `payload.pretty.js`.
- Firecrawl: `npx --yes firecrawl-cli scrape "https://monopo.london/" --format branding,markdown,images --full-page --full-page-screenshot --max-age 0 --json -o .firecrawl/design-reference.json`. Scrape ID `01a23d82-2b12-743f-bee0-46bc549a811e`, HTTP 200. JSON and downloaded screenshot `.firecrawl/design-reference.png` retained.
- Firecrawl's full-page screenshot has large blank areas because fixed WebGL content does not participate in ordinary full-page capture. Its inferred palette is unreliable; actual production CSS, CMS payload, computed styles and CDP screenshots take precedence.
- Built-in browser was used for the live DOM/accessibility inspection, but its native viewport was unavailable. Standalone Chrome `--headless=new --remote-debugging-port` CDP was used for real screenshot pixels and measurements.
- Reproduce captures with `node scripts/capture-reference.mjs` and `node scripts/reference-states.mjs`.
- Captures: desktop 1440×900, tablet 768×1024, mobile 390×844, DPR 1. Additional tablet/mobile captures explicitly enable touch emulation; width alone does NOT enable production touch behavior.
- Evidence: `.reference/{desktop,tablet,mobile}-{hero,mid,work,work-end,footer}.png`, `desktop-clean-hero.png`, `desktop-project-{1,2,3,4}.png`, `desktop-menu.png`, `{tablet-touch,mobile-touch}-clean-hero.png`, touch project states and menus. These screenshots were actually opened and reviewed.
- Computed measurements: `browser-inspection.json`, `state-measurements.json`, runtime requests: `network-urls.json`; asset provenance/dimensions: `assets.json`, `asset-dimensions.json`.
- Third-party marks, copy, images and fonts remain their owners' property. Downloading public files does not confer redistribution or font-license rights.

## 1. Global design tokens (extracted, not estimates)

### Colors and surfaces

| Role | Value | Evidence |
|---|---|---|
| Homepage/background/footer | `#000000` | inline.css:37,1560,1705 |
| Homepage foreground | `#ffffff` | inline.css:37,1604 |
| Light navigation surface on desktop | `#ffffff`, text `#000000` | inline.css:1636 |
| Mobile overlay surface | `#000000`, text `#ffffff` | inline.css:1637 |
| Footer secondary copy | `#666970` | inline.css:1718 |
| Social/nav muted text | `#7f7f7f` | inline.css:1729,1735 |
| Secondary hero/caption copy | white at opacity `.5` | inline.css:1570,1576,1620 |
| Menu backdrop | `rgba(0,0,0,.5)` | inline.css:1779 |
| Pill borders | `1px solid #fff` (black inverse variant exists) | inline.css:60,64 |
| Validation error (shared system) | `red` | inline.css:110 |
| Shared input separator | inset `0 -1px 0 #7f7f7f`; focus `0 -2px 0 #fff` | inline.css:121–123 |

No card shadows, decorative rounded cards, gradients in CSS, or section divider lines are used on the homepage. Shadows are absent apart from shared form inset separators. Imagery is square-cornered.

### Typography

Local original family: **Roobert**; Japanese lens: **Noto Sans CJK JP**. Roobert CSS weights are 400 Regular, 600 SemiBold, **800 Bold**; italic files exist for all three weights. Use `next/font/local`, preload the actual normal and Japanese fonts, `font-display: swap`, preserve these weights. Body smoothing is antialiased, kerning/ligatures enabled.

| Token | Desktop/tablet CSS | Mobile ≤767px | Line height / weight |
|---|---|---|---|
| h1 | `max(5.9895833333vw,47px)` | `max(12.5333333333vw,47px)` | `.934`, 400 |
| h2 | `max(3.125vw,25px)` | `max(6.6666666667vw,25px)` | `1.087`, 400 |
| h3/project title | `max(2.34375vw,24px)` | `max(6.4vw,24px)` | `1.2`, 400 |
| h4 | `max(1.8229166667vw,23px)` | `max(6.1333333333vw,23px)` | `1.114`, 400, uppercase |
| h5/email | `max(1.5625vw,18px)` | `max(4.8vw,18px)` | `1.16`, 400 |
| h6/nav/category | `max(.6770833333vw,12px)` | `max(3.4666666667vw,12px)` | `1.23`, 800, uppercase |
| small | `max(.6770833333vw,12px)` | `max(3.2vw,12px)` | `1.23`, 400 |
| body | `max(.8333333333vw,14px)` | same | `1.4375`, 400 |
| large/manifesto | `max(.9895833333vw,17px)` | `max(4.5333333333vw,17px)` | `1.157` desktop; `1.294` mobile |
| button | `max(.6770833333vw,12px)` | same | uppercase, 400 |
| Japanese PIXI | `max(5vw,39px)` | no PIXI on touch | white, 400 |

At 1440px: h1 86.25px; h2 45px; h3 33.75px; h5 22.5px; nav 12px; body 14px. At 390px: DOM h1 48.88px; h2 26px; h3 24.96px; h6 13.52px. Categories use `.15em` letter spacing. Some project-title `o`/`i` glyphs become italic in text initialization; no character stagger.

### Grid, responsive behavior and spacing

- Desktop container: width 100%, padding `0 3.9vw` (56.16px at 1440).
- Tablet ≤979px: padding `0 24px`.
- Mobile ≤767px: padding `0 3.65vw` (14.235px at 390).
- Main grid: 24 equal columns; mobile 12 columns. Nested 16/10/11/7-column grids exist. All widths and offsets are exact column fractions.
- Desktop column half-gutter `.54vw`, row negative half-gutter; ≤979px half-gutter 6px.
- Primary breakpoints: 767/768, 979/980; project CTA bottom changes at 1441px. Shared CSS also provides a 1920-based fluid scale, not a fixed max-width content box.
- Homepage: full-width/full-height visual stages. Height is initial viewport height; touch recalculates when width changes, not when browser toolbar height alone changes.
- Spacing values in use: 10px, 15px, 16px, 17px, 20px, 25px, 30px, 35px, 40px, 50px, 60px, 75px, 85px, 100px, 200px, plus vw and vh values below. There is no strict inferred eight-point scale.
- Radius: 42px pill, 30px pill-hover pseudo circle, 50% circular menu/cursor/top button. Project image radius 0.
- Standard hover ease: `cubic-bezier(.165,.84,.44,1)`.
- Panel ease: `cubic-bezier(.77,0,.175,1)`.
- Title exit ease: `cubic-bezier(.895,.03,.685,.22)`.

## 2. Complete top-to-bottom structure

### 2.1 Initial transition/loading

Black full-viewport transition layer, centered white monopo logo. Readiness waits for font load AND page mount; not an artificial timed progress counter. Logo fades, then header, hero text and manifesto enter. No Lottie or frame-sequence preloader is used here.

### 2.2 Header (absolute over hero)

- Desktop top padding 35px; logo is 158×27.81 CSS px, top offset −6px.
- 24-column layout: logo 6/24, inner nav 16/24, remaining 2/24.
- Inner layout: nav group 10/16, clocks 4/16 with offset 2/16.
- Nav columns: Home / Work / Services and Team / Contact / Press & News. Items separated by 16px. Active/hover items reveal a tiny right-facing triangle (3px top/bottom, 5px left).
- Clocks link to London, Tokyo and NYC. Actual current local times are computed; do not hardcode screenshot times.
- At 768px header remains the desktop grid, including clocks.
- Below 768px: logo only in the top header, top padding 20px, separate fixed thin-line burger on right. Overlay contains all navigation.
- Header scrolls away naturally. Floating round burger becomes visible when scroll exceeds half the viewport on desktop; always eligible below 768px.

### 2.3 Intro / bilingual lens / manifesto

- Hero height H = viewport minHeight.
- English three lines: `We are a brand` / `of collective` / `creativity`.
- DOM touch title line offsets: 0, `16.51vw`, `10.416vw`, centered as a whole. Mobile visually centers near x195/y422.
- Desktop English is rendered as PIXI text, not visible DOM text. Each line's y increment is `1.4 × trimmed first-line height`; whole group centered. At 1440 screenshot approximate visible lines y324,411,499; reference actual glyph metrics are controlled by Roobert.
- Japanese: `私たちは` / `創造性を結集した` / `ブランド`, centered as its own group, visible inside a pointer-following circular lens.
- Lens is fixed **250×250px**, initial center viewport; decoration from original transparent `lense.png`. It translates English to Japanese; it does not magnify/refract the gradient.
- Bottom strip: padding bottom 35px desktop / 30px mobile. Circles 36×18px in first 6/24. Manifesto occupies 16/24, three groups on nested grid: Based in London / Born in Tokyo; Design-driven / creative agency; Branding, digital / and communications. First line bold, second opacity .5.
- Arrow at far right is original 34×105px raster shown at 17×52.5px. On touch mobile only first manifesto group remains and circles are hidden.

### 2.4 Recent work — four full-height stages

Projects in exact order:

1. **YONEX ‣ EZONE ESPRESSO BROWN CAMPAIGN** — CAMPAIGN · VIDEO.
2. **ONITSUKA TIGER ‣ FINISH LINE CAFE — POP-UP** — SPATIAL.
3. **NKORA COFFEE ‣ BRAND IDENTITY** — BRAND DESIGN.
4. **BARBOUR X WALLACE & GROMIT ‣ CHRISTMAS ACTIVATION** — SPATIAL · CAMPAIGN.

Each occupies H; parent height is 4H. A sticky viewport overlays the project sections.

- Desktop image frame: 13/24 columns, offset 6/24; x≈388px, width≈704px, height≈440px at 1440×900. Aspect ratio **1900/1188**, CSS ratio `62.5263157895%`. Vertically centered.
- Titles overlap the left part of imagery: 9/24 columns; x≈224px, width≈488px at 1440.
- Ruler: 1/24 columns with offset 2/24, x≈168px. Vertical white major/minor ticks, 16px spacing, active triangle moves to one of four project cue positions.
- RECENT WORK label sits above title, 15px gap. Categories 15px below title.
- A central `DISCOVER ALL PROJECTS →` outlined pill is at bottom 13vh (117px at 900), 8vh at width≥1441; 75px mobile.
- Mobile title aligns at top 75px, full-width; no ruler. Touch image uses normal DOM project sections, full container width≈362px and height≈227px, centered vertically. Desktop-style non-touch at 390px uses a smaller PIXI frame; this is a separate behavior captured for evidence.
- Native touch scroll moves separate static images through the viewport. Desktop uses a vertically masked image stack with internal parallax, hover scaling and scroll-speed bulge.
- Project title/caption and gradient palette switch at midpoint thresholds (not just when top reaches viewport top).

### 2.5 Footer

Black opaque footer begins after 5H; at 1440×900 y4500, height≈776px. Tablet height≈578px; mobile ≈1089px, depending on font wrapping.

- Container matches global gutters.
- Inner top 85px desktop, 60px tablet, 50px mobile; bottom 25px desktop, 20px mobile.
- Heading block: 9/24 columns offset 1/24; circles 36×18px (44px wide mobile), heading margin-top 30px.
- Heading: `WE WOULD LOVE TO HEAR FROM YOU.` h2, wraps to two lines desktop.
- Second row: contact 7/24 offset 1/24; three detail columns within 11/24 offset 4/24. Tablet changes contact/details proportions; mobile all stack full width.
- Contact description: `Feel free to reach out if you want to collaborate with us, or simply have a chat.` muted, inner 5/7 desktop / 7/12 mobile.
- Email: `contact@monopo.london →`, margin-top 40px desktop / 15px mobile.
- Address: Unit 16C, Perseverance Works; 38 Kingsland Road; E2 8DD, London; United Kingdom; VAT: 319656475; Company no. 11843590; Registered in England & Wales.
- Social links: Instagram / Linkedin, then MONOPO TKY / MONOPO NYC / POWERED BY TOKYO.
- Footer nav: Home, Work, Services, Team, Contact, Press & News, Privacy Policy.
- Mobile detail columns have 50px top margins.
- Copyright: `© MONOPO LONDON LTD 2024 All rights reserved`.
- Foot margin-top 200px desktop, 100px tablet, 50px mobile. TOP ↑ at far right, circular 65×65 desktop; no border on tablet/mobile.
- Desktop footer inner has scroll-linked reveal parallax with clipping; touch has none.

## 3. Procedural gradient (exact source specification)

Production uses custom raw WebGL2/WebGL1 `monopo-gradient`, then a PIXI compositor. No Three.js. Gradient canvas CSS-pixel resolution (`noretina=true`), fullscreen 2×2 plane, alpha false. No time uniform: it is NOT an autonomous animated mesh gradient.

CMS hero values (P:59–60):

```text
color1 #16254b; color2 #23418a; color3 #aadfd9; color4 #e64f0f
colorSize .75; colorSpacing .52; colorRotation -.381592653589793
colorSpread 4.52; colorOffset [-.7741174697875977,-.20644775390624992]
displacement 4.66; seed -.06
transformPosition [-.2816110610961914,-.43914794921875]
zoom .72; spacing 4.27; noiseSize .5; noiseIntensity .04
```

Desktop initializes displacement 5 and seed .18. Pointer maps force=`5*x/width`, seed=`2*y/H-1`; both lerp .1/frame. Touch preserves CMS displacement/seed.

Shader provenance: A:6789 vertex; 6791 uniform header; 6793 fragment; 6702 hash; 6704–6706 analytic gradient-noise derivatives. Preserve the included Inigo Quilez MIT license when reusing its noise helper.

Exact algorithm:

1. `position=vPosition`; aspect-scale x by `min(1,w/h)` and y by `min(1,h/w)`.
2. Divide by zoom and add transformPosition.
3. Evaluate analytic derivative noise at `vec3(position*.5+.5,seed)`; take `.xyz`, then displace by **`.xz`** times displacement.
4. Subtract colorOffset, wrap with `mod(position-spacing,vec2(spacing*2))-spacing`, rotate by −colorRotation using `mat2(c,-s,s,c)`.
5. Divide by colorSize; x scales by `1/colorSpread`.
6. Mix four fields sequentially against black with `smoothstep(0,1,distance(...))`, centers y=`colorSpacing * [1.5,.5,-.5,-1.5]`.
7. Add procedural grain `computeNoise(vPosition*viewportSize/noiseSize)*noiseIntensity`, clamp 0…1.

Project palettes (ONLY color1–4 change, over .8s Quart.out):

| State | color1 | color2 | color3 | color4 |
|---|---|---|---|---|
| Intro | #16254b | #23418a | #aadfd9 | #e64f0f |
| YONEX | #4C332E | #FF7B25 | #FF7B25 | #FF7B25 |
| Onitsuka | #E00022 | #E00022 | #E00022 | #000000 |
| NKORA | #A25028 | #A25028 | #476217 | #FEF5B3 |
| Barbour | #023A15 | #023A15 | #023A15 | #e3dc92 |

## 4. Complete homepage motion / interaction inventory

| Behavior | Trigger / parameters | Motion |
|---|---|---|
| Font/page readiness | both loaded, page emits mounted after 100ms | then entrance; no fake long preloader |
| Intro English + Japanese + effect lines | readiness | 1.2s, delay .4s, Quart.out; lines start together, x offsets −10vw/+10vw/−10vw and alpha 0→1 |
| Header + manifesto | readiness | translateY −100% / +100%→0, 1.2s, delay .4s, CSS standard ease |
| Smooth wheel | Lenis 1.1.20 default | smoothWheel true; lerp .1; frame blend `1-exp(-6*dt)`; touch not synchronized |
| Hero DOM exit | smooth scroll S | opacity `max(0,1-3*S/H)` |
| PIXI hero exit | smooth scroll S | alpha `max(0,1-1.5*S/H)`; line x drift −.05S/+ .05S/−.05S |
| Pointer lens | pointer Y<H, non-touch | fixed125px radius; x/y lerp .1/frame; translate all masks, sprites and displacement in sync |
| Japanese lens distortion | continuously on non-touch | displacement scale20px; center DisplacementFilter; outer soft mask uses displacement + RGBSplit red[-2,2], green[1,1], blue[2,-2] |
| Pointer gradient deformation | non-touch pointer | force/seed mapping above, lerp .1/frame; no idle time-based morph |
| Section cue | project absolute top − viewportHeight/2 | active index 0 intro,1…4 projects; title/ruler/palette updates |
| Masked project wipe | S in H…4H | container[i].y=`i*frameHeight-(S-H)*frameHeight/H`; image.y=`frameHeight/2+.1*(S-H)-.1*H*i` |
| Image frame pin | H…4H | stationary centered viewport; before/after translates with document |
| Image hover | pointer enters/leaves image region | all images scale base→base+.1, .6s Quart.out, no stagger; baseline reference uses width/950 |
| Scroll bulge | abs(targetScroll−animatedScroll) | target strength clamp(error/2000,0,.3), lerp .1/frame; center [.5,.5], radius 2*viewportWidth/3 |
| Project title exit | previous/next active index | translateY −40/+40, opacity→0, .4s exit ease |
| Project title entrance | active index | y→0, opacity→1, .8s with .4s delay, standard CSS ease |
| Ruler indicator | active project change | discrete quarter-height positions, .8s standard ease |
| Palette transition | active cue change | four simultaneous .8s Quart.out tweens |
| Floating menu button | desktop S>H/2; mobile always | scale .8→1, opacity 0→1, .8s standard ease |
| Floating circular backing hover | pointer hover | scale1.1, .6s standard ease |
| Menu icon | toggle | bars become X, .6s standard ease; third disappears immediately |
| Navigation open/close | toggle/backdrop/Escape | desktop slide from top; mobile slide from right; .8s open/.6s close panel ease; backdrop opacity0→1; no link stagger |
| Menu automatic close | desktop below threshold or scroll >±H/2 from open | close; production does not lock Lenis |
| Nav triangle | hover/active | opacity0→1, .6s standard ease |
| Hero down arrow | click | Lenis scrollTo H, .6s; production effective default exponential easing because source incorrectly uses `ease` rather than `easing` |
| Footer top | click | Lenis scrollTo0, 1.2s, same effective default exponential easing |
| Footer parallax | non-touch scroll | translateY `.5*(S-innerTop+viewportHeight-innerHeight)`, outer clipping |
| Footer email arrow | hover | translateX5px, .6s standard ease |
| Footer links | hover | muted→white, triangle reveal, .6s standard ease |
| Footer top ring | hover | scale1.1, .6s standard ease |
| Primary pill | hover | white pseudo-circle translate(-150%,50%)→translate(-50%,-50%) scale4, .6s standard ease; foreground white→black |
| Project pointer cursor | hover image | white circle10.4vw, scale0→1 in .8s, out .3s, standard ease; label View case study → |
| Cookie banner | after readiness, no acceptance stored | opacity0, y40%→visible, .8s standard ease; leave .8s panel ease; ACCEPT persists dismissal |
| Route transition | navigation away | black opacity0→1 .6s standard ease; exit .6s panel ease with .2s delay |

Source-supported caveat: a wheel snap handler is bundled (300ms wheel debounce, .3s tween), but the root scroll-height guard appears to suppress ordinary snapping; do not introduce forced scroll snapping. Source has some unclamped negative alpha calculations; safe clamping preserves visible results. No ScrollTrigger, no Three.js, no homepage Lottie/sequence/video, no SplitText character animation. GSAP3.6, PIXI6.2 and Lenis1.1.20 are actually used; SplitText3.6 is registered globally but not instantiated by homepage markup.

## 5. Assets — downloaded originals and intrinsic dimensions

| Local file | Intrinsic dimensions | Exact source/use |
|---|---|---|
| `public/images/monopo-logo.svg` | 158×27.81 declared; browser natural158×28; viewBox0 0 926.2 163 | inline production header SVG |
| `public/images/footer-circles.svg` | browser default296×150; viewBox0 0 1188.8 603.4 | https://monopo.london/footer-circles.svg; show36×18 or44px mobile |
| `public/images/arrow-scroll.png` | 34×105 | https://monopo.london/arrow_scroll.png; show17×52.5 |
| `public/images/lense.png` | 250×250 | https://monopo.london/lense.png; lens decoration |
| `public/images/mask.png` | 250×250 | https://monopo.london/mask.png; outer lens effect mask |
| `public/images/displace.png` | 250×250 | https://monopo.london/displace.png; Japanese distortion |
| `public/images/yonex-ezone.png` | 1900×1188 | https://images.prismic.io/monopolondon/EbOrYFKDVXAfYva2_YONEX_EZONE_ESPRESSO-BROWN_Campaign_Homepage_Cover_1900px_opt.png?auto=format |
| `public/images/onitsuka-tiger.jpg` | 1900×1188 | https://images.prismic.io/monopolondon/aLckPWGNHVfTOiDn_Onitsuka_Tiger_Finish-Line-Cafe_London_pop-up_Homepage_Cover.jpg?auto=format |
| `public/images/nkora-coffee.jpg` | 1900×1188 | https://images.prismic.io/monopolondon/aNJt_p5xUNkB1Amn_Nkora_Coffee_Branding_Homepage-Cover.jpg?auto=format |
| `public/images/barbour-wallace-gromit.jpg` | 1900×1188 | https://images.prismic.io/monopolondon/bQozchbmU1yjco9w_Barbour_Wallace%26Gromit_Christmas-Activation_HPcover.jpg?auto=format |
| `public/favicon.png` | 32×32 | https://monopo.london/favicon/favicon-32x32.png |

Fonts downloaded from `https://monopo.london/fonts/{name}.woff2` into `public/fonts/`: Roobert-Regular (30584bytes), RegularItalic(33292), SemiBold(30824), SemiBoldItalic(33716), Bold(30980), BoldItalic(33668), NotoSansCJKjp-Regular(3184). Font assets have no raster intrinsic dimensions. Noto is a small provided glyph subset, sufficient for the exact Japanese headline.

No homepage videos, Lottie JSONs or image sequences are required or observed in runtime requests. Shared components/routes containing such capabilities do not make them homepage dependencies. Gradient is procedural, so there is no missing gradient image to download. Cookie policy PDF is an external destination, not a visual asset.

## 6. Next.js implementation contract (implementation choices)

1. Scaffold App Router with TypeScript; retain this evidence outside the app bundle.
2. `next/font/local` for the original font files. Semantic DOM headings remain accessible even when desktop text is composited in canvas.
3. `next/image` with1900×1188 dimensions for covers and declared logo/circle dimensions; `unoptimized` for SVG. All visual assets local, no analytics/Prismic toolbar/third-party scripts.
4. `next/link` for navigation. Homepage anchors remain local; unbuilt reference subpages/case studies remain explicit original-site destinations, never dead local routes.
5. Reuse the exact procedural shader/noise, preserve its license, use a local raw-WebGL canvas and PIXI for lens and scroll image filters. Reproduce actual timing/easing rather than adding arbitrary animation libraries or staggers.
6. One frame loop for Lenis, gradient updates and scene rendering; do not create unbounded listeners or high-frequency React state updates. Stop rendering when page is hidden; pause motion for `prefers-reduced-motion`; destroy textures, filters, contexts and listeners on unmount.
7. Native touch follows documented DOM title/image path. Fix viewport height against toolbar resizing; images reserve aspect ratio and all fonts/hero assets load before readiness.
8. Navigation must be keyboard-operable (labelled button, aria-expanded, Escape close, focus restoration); this is an accessibility improvement over inaccessible source states, not a visual redesign.
9. Rebuild intro first, project sequence second, footer/menu/cookies third; inspect actual browser screenshots before declaring fidelity.
10. Final checks: `npx tsc --noEmit`, `npm run lint`, `npm run build`, then CDP against `npm run start` at1440×900/390×844. Check overflowX0, no console errors/warnings, no HTTP4xx/5xx asset failures, every DOM image complete/naturalWidth>0; inspect hero, every project, menu and footer screenshots.

## 7. Known limits and interpretation

- Faithfulness is evaluated from reviewed states and extracted parameters, not a claim of legal rights or byte-for-byte equivalence to the Nuxt application.
- Width390 with no touch and true touch produce materially different production layouts. The touch path is the authoritative mobile design; preserve the non-touch lens behavior on narrow pointer devices separately.
- Firecrawl branding guesses and full-page blank canvas output are not implementation specifications.
- Reference currently presents 2024 copyright and the exact four listed projects; these are preserved rather than inventing updated content.
- Pixel differences from GPU/font rasterization and using a maintained patch version of PIXI/GSAP may remain. Document verified results and any material approximations after comparison; do not hide them behind a 'pixel-perfect' claim.

# /work — deep extraction completed before component implementation

## 8. Work reference evidence and scope

Captured production https://monopo.london/work on 2026-12-05. Existing homepage implementation is retained; this task adds the work index, not 35 individual case studies. Project links remain the actual production case-study destinations.

- HTML: `.reference/work/index.html`; readable markup: `markup.html`.
- All linked JavaScript downloaded: `d361f7a.js`, `4998ad2.js`, `c906f4c.js`, `aaa3fb1.js`, `a7e85d3.js`, plus build `1796215956` `state.js`, `payload.js`, `manifest.js`. Production has embedded CSS, not a linked authored stylesheet; extracted into `inline.css` and `inline.pretty.css`.
- Work-specific authored bundle: `a7e85d3.js`, formatted with Prettier (ignore-path disabled for evidence). Shared navigation, footer, cookies, root animation and ParallaxObject are in `aaa3fb1.js`; GSAP/PIXI/Lenis are bundled in the shared vendor code.
- Browser MCP was unavailable. Actual Chromium `--headless=new --remote-debugging-port` driven through Node/WebSocket CDP captured 1440×900 desktop, 768×1024 touch tablet, 390×844 touch mobile, DPR1.
- Reproduction scripts: `capture-work-reference.mjs`, `work-reference-states.mjs`, `extract-work.mjs`, `extract-work-data.mjs`, `download-work-assets.mjs`. The shared CDP launcher was made Linux-compatible before extraction, without app changes.
- Screenshots reviewed: desktop/tablet/mobile hero, grid, hover, category filter, collection and next collection, expanded menu, footer. Stored in `.reference/work/`; computed DOM geometry in `measurements.json` and `states.json`; actual network URLs in `network-urls.json`.
- The supplied screenshot shows the existing extraction scripts, not a target layout. The live page, CSS and CMS are authoritative.

### Observed production defects, not redesign opportunities

The live `monopo-gradient` custom element has no canvas/shadow content in all three captures; the intro is visibly pure black. CMS still contains gradient colors `#CF0F02 / #FFBB4D / #65D7E1 / #017FF7`, with the exact same other shader parameters as the homepage. Do not add a visible rainbow background that is absent in the observed reference.

Desktop collection images are blank in the reference because its PixiImage component cannot find a parent PIXI application; touch DOM images are visible. Rebuild uses working local DOM images at the exact intended dimensions instead of reproducing a broken blank image area. Main grid uses the production 2D circular reveal, not the homepage Japanese lens. No work-page videos, Lottie JSON or frame sequences are present in payload, markup or observed requests. Bundled support for other routes does not make those assets required here.

## 9. Work tokens and layout (extracted values)

Global Roobert font files/weights, type tokens, grid and easing values in sections 1 and 5 apply. No authored `:root` color tokens, `clamp()` rules, shadows or rounded project cards exist in production. Black intro/footer; white content; black content text/separators; muted categories `#7f7f7f`; inactive filters black at opacity `.4`. No max-width wrapper: layout scales with viewport.

| Work token | Desktop / tablet | Mobile ≤767px |
|---|---|---|
| Intro height | `65vh`, bottom padding65px | auto; top150px, bottom65px |
| Intro h1 | `max(5.9895833333vw,47px)` / `.934` | `max(12.5333333333vw,47px)` / `.934` |
| Card title h4 | `max(1.8229166667vw,23px)` / `1.114`, 400, uppercase | `max(6.1333333333vw,23px)` / `1.114` |
| Category/filter | h6, 800, `.15em` tracking | h6 responsive13.52px at390 |
| Main content top/bottom |150px; ≤979px100px |60px |
| Card row margin |150px; ≤979px60px |60px including first card |
| Alternate column offset | top150px, inner translateY `-.1*scroll` on pointer | top0, no parallax on touch |
| Card image ratio | `119.5833333333%` (`1435/1200` CSS) | same |
| Intrinsic original images |1200×1436 (slight source/CSS ratio mismatch preserved) |same |
| Card caption | margin-top30px, border-top1px black |same |
| Categories/title spacing |15px /20px |same |
| Filter sticky top |150px |static native select |
| Collection bottom margin |150px (also tablet) |60px |
| Collection header |border-top1px; padding-top34px |padding-top20px |
| Collection header title |h2 uppercase, margin-top5px |h2 responsive, wraps |
| Collection cards top margin |60px |30px |
| Refresh button |65×65 ring rgba(0,0,0,.4); 24×28 SVG |same, text hidden |

Production global container: 3.9vw, ≤979px24px, ≤767px3.65vw. Rows: negative `.54vw` or6px at≤979px. Importantly individual desktop column padding remains `.54vw` even on tablet; mobile overrides to6px. Consequently tablet hero/logo x≈20.28px rather than24px. Keep this subtle nested-grid behavior, not a flattened approximate grid.

At1440×900: intro height585px; h1 x56.156,y278.359,width656.062,height241.641; body x839.672,y459.625,width320.266,height60.375; bottom520px. First image x391.938,y735,width432.203; alternate image x951.594,y885,width432.203 before parallax. At768×1024: intro665.594px; first image x203.281,y765.594,width237.359; alternate x510.328,y765.594. At390×844: h1 x14.234,y150,width361.531,height136.922; body y336.922,width299.266; intro bottom464.688; select top524.688,height39.641; first image top624.328,width361.531.

## 10. Work structure, top to bottom

### 10.1 Header and initial readiness

Same158×27.81 white logo, absolute header at35px desktop/20px mobile. Unlike homepage, navigation links and clocks are hidden initially. Right-side MENU plus38×12 thin three-line icon; MENU label hidden≤979px, entire inline control hidden≤767px. Clicking it reveals the nav/clocks inline, preserving the black header surface, rather than sliding a full-screen panel. After scroll exceeds half viewport, the shared fixed55px round burger takes over; mobile uses fixed thin-line burger from the outset. Shared overlay is white/black-text desktop, black/white-text mobile. Active navigation now Work, not Home. Header logo still links to local homepage.

Readiness waits for actual fonts and mount, then removes black logo preloader. No fake progress percentages or delayed canvas dependency.

### 10.2 Intro

Exact heading `We choose a different → starting point`, split into the three observed lines `We choose a` / `different →` / `starting point`. First line of title per-word source heuristic italicizes repeated matching `o` or `i` glyphs only when a matching letter is not initial and its preceding letter is not `y`; h1 and project/collection titles use this behavior. No Japanese headline is displayed on /work.

Outer row:22/24 content plus1/24 arrow with1/24 offset. Inside22-column row:12/22 title;6/22 paragraph offset2/22, paragraph becomes8/22 tablet (≤979px). Mobile: title full12/12; paragraph10/12 with margin-top50px; arrow hidden. All align bottom on desktop.

Paragraph: `Every project is a chance to try something new. Look at something with a fresh perspective. Do something for the first time.` Left1px white rule, padding-left10px. Original17×52.5 scroll arrow at far right.

### 10.3 Filter sidebar and project catalogue

Outer24-column grid: sidebar3/24; project area18/24 with3/24 offset. Nested18-column projects:8/18 card, second card offset2/18. Flex rows equal-height per row, not masonry. Desktop alternate inner card has top150px combined with scroll parallax-.1S; true touch removes both. Mobile: sidebar and catalogue full12/12; single column, no horizontal overflow.

Sidebar All plus seven categories in CMS order: Spatial, Campaign, Photography, Brand design, Video, Digital, Illustration. 22px item gaps. Active triangle has30px right margin, inactive triangle opacity0; all labels remain aligned. Ruler atleft10px; seven groups of4 fine ticks plus ending major tick. Tick1px high, spacing8px, fine width2px/major6px. Filter sticks at150px until catalogue ends, does not overlap collections/footer.

Mobile native select: uppercase Roobert h6, black, width100%, line-height1.75,8px vertical padding, no border/radius, inset bottom1px separator/focus2px. Right triangle7px tall/5px side. Label must be programmatically associated for accessibility.

35 visible projects, exact order (titles and categories preserved in `public/work/catalog.json`):

1. yonex-ezone-espresso-brown
2. barbour-wallace-gromit-christmas
3. astrox-99-launch-campaign
4. nkora-coffee
5. yonex-players-lounge-paris
6. yonex-viktor-axelsen-collection-launch-campaign
7. onitsuka-tiger-finish-line-cafe
8. yonex-all-england-athlete-clubhouse
9. barbour-icons-in-quilting
10. 1337-world-building
11. outfry-korean-fried-chicken-branding
12. kodama-capital
13. hotel-onitsuka-tiger
14. quest-portal-brand-universe
15. yonex-astrox-88-sd-launch-campaign
16. yonex-athlete-lounge
17. onitsuka-tiger-astro-boy
18. yonex-all-england-brand-identity
19. ghost-messaging-app-brand-identity
20. meridian-book
21. mission-barns-cultivated-meat
22. babettesbranding
23. arcfest-badminton-digital-festival
24. yonex-arcsaber-11-launch-campaign
25. tacos-padre-canned-cocktails
26. presight-partners-website-branding
27. canada-goose-the-art-of-film-berlin-2021
28. we-are-third-website
29. yonex-astrox-88sd-launch-campaign
30. super-dan-origin
31. lin-dan-x-yonex-the-memories-we-shared
32. ocha-jetro-japanese-green-tea
33. musiversal-brand-identity-video
34. cellular-agriculture-society-website
35. canada-goose-city-sense-urban-excursion-guides

Caption:1px top rule; muted uppercase categories, first prefix triangle5×6, subsequent3px dot with10px margins; wrapping allowed. Uppercase h4 title20px below categories. Each entire card links to its actual production case study. No additional card shadow/CTA/pill.

### 10.4 What we could do together — cycling collection

Centered20/24 columns desktop, full24/24 tablet,12/12 mobile. At1440: x168.094,width1103.812; at768:x24,width720; at390:x14.234,width361.531. Header subtitle and title on left, discovery label and ring refresh on right. Label `Click here to discover` / `more collections` in12px uppercase normal weight.

Four collections cycle, each with three projects:

- Integrated Campaigns: yonex-astrox-88-sd-launch-campaign; yonex-arcsaber-11-launch-campaign; canada-goose-the-art-of-film-berlin-2021.
- Creating immersive spaces: onitsuka-tiger-finish-line-cafe; yonex-all-england-athlete-clubhouse; hotel-onitsuka-tiger.
- Building brand universes: outfry-korean-fried-chicken-branding;1337-world-building;ghost-messaging-app-brand-identity.
- Bringing personality to digital:we-are-third-website;lin-dan-x-yonex-the-memories-we-shared;ocha-jetro-japanese-green-tea.

Cards6/20 with1/20 offsets; no alternate top/parallax. Mobile horizontal slider:9/12 card with1/12 offsets, non-wrapping, clipped by collection outer container. At390:first image268.141px wide; second x326px. Native accessible scrolling can replace direct transforms while retaining geometry and smooth drag behavior. Preserve mobile horizontal scrollbar invisibility without hiding page overflow errors.

### 10.5 Footer/cookies/route destinations

Same complete footer structure/tokens in section2.5; Work marked active. Keep original2024 copyright/address. Footer top button scrolls to0; contact/social links are actual extracted links. Black cookie box bottom45px/right3.9vw/width30%, tablet45%, mobile full-width bottom0. Accept persists local dismissal; do not load third-party tracking. Work nav and homepage Discover All Projects become local `/work`; unbuilt case studies remain explicit production destinations, never dead local URLs.

## 11. Complete /work motion inventory

| Behavior | Trigger and exact extracted parameters |
|---|---|
| Font/readiness |fonts ready, mount,40ms after split lines; black preloader fades with shared.6s panel ease/.2s delay |
| Intro lines |opacity0→1,y40→0; .8s standard ease; delays.5,.6,.7s for three lines (shared stylesheet supports up to5) |
| Intro paragraph/arrow |opacity0→1,y40→0;.8s standard ease/.4s delay |
| Intro hidden subtitle token |.8s/.4s but not present in rendered markup |
| Smooth wheel |Lenis1.1.20, lerp.1; native touch; no forced snap |
| Arrow/filter scroll |GSAP ScrollTo, target.65*viewportHeight,duration.6s,shared easeInOut |
| Category change |fade cards .8s standard ease; wait800ms then swap filtered projects and recalculate positions; fade back; no stagger |
| Card image loading |IntersectionObserver lazy load; opacity0→1,.8s standard CSS ease; tiny4×5 placeholder |
| Alternate column parallax |pointer only;ratio.1;inner translateY=-.1*animatedScroll; touch disabled |
| Circular reveal |pointer enter/move;2D canvas draws alternate full image, destination-in circle radius60*smoothScale; pointer XY lerp.1/frame; targetScale=1+max(abs(pointerX-smoothedX),abs(pointerY-smoothedY))/100; smoothScale lerp.1/frame |
| Brush leave |GSAP .6s shared easeOut to scale0 and smoothScale0; stop hover on complete |
| Hover scaling capability |CircleMask supports1.05/.6s but /work does NOT enable useHover; do not add image zoom |
| Collection next |immediately begin title slide+fade100%→0/out-100%,.8s standard ease; fade card area.8s; per-card hide stagger100ms; swap collection after600ms; reveal cards stagger100ms; reset slider to0 |
| Refresh ring |hover scale1→1.1,.6s standard ease |
| Mobile collection drag |production threshold10px;touch multiplier1.6;lerp.1/frame;bounds clamp;100ms delayed drag-end flag; no magnetic snapping by default |
| Filter active/hover |opacity.4→1,triangle0→1,.6s standard ease |
| Inline header |nav/clocks opacity/visibility.8s;bars becomeX,.6s;MENU label fades.6s |
| Floating navigation |same thresholds/icon/panel/backdrop/keyboard states as section4; desktop thresholdhalf viewport |
| Footer reveal |shared non-touch scroll-linked parallax,ratio-.5;touch disabled |
| Footer links/top/cookie |same .6s standard hover and.8s cookie entry/exit from section4 |

GSAP3.6, ScrollToPlugin and SplitText lines are actually used by /work (unlike homepage). No ScrollTrigger instances, no scroll-scrubbed GSAP timeline, no Lottie, no image sequence, no autoplay video. The rebuild may express known three line splits with semantic React spans rather than importing licensed SplitText; equivalent native CSS timing is intentional. Canvas brush is active only for hovered, visible cards, destroyed on leave/unmount; no perpetually rendering35-card canvas scene.

## 12. Work asset inventory and implementation contract

All70 required originals were downloaded before components:35 covers plus35 alternate reveal images, totaling11,214,527bytes. **Every original is exactly1200×1436** verified by Sharp metadata, not guessed from filenames. Exact per-file local path, source URL, actual intrinsic dimensions and bytes are recorded in `public/work/assets.json`. `public/work/catalog.json` contains local asset paths/dimensions,4×5 original placeholder data URIs, project copy/categories and all four collection mappings. Cover filenames follow `<uid>-image.jpg|png`; alternate `<uid>-reveal.jpg|png`. Existing7 original font files and logo/arrow/footer SVG are reused locally. Extracted refresh SVG: `public/work/refresh.svg`, declared24×28, viewBox0 0 53.929 61.238. No external runtime CMS, fonts or visual assets are needed.

Implementation order: documented extraction → compact header/readiness + intro → catalogue/filter + brush/parallax → collection cycling/mobile slider → shared footer/cookies. Use Next.js16.5 documented `next/image` with intrinsic dimensions, responsive sizes and reserved ratio, SVG unoptimized, `next/font/local`, `next/link`. Keep native focus/Escape navigation, aria-current/aria-pressed, labelled select, reduced-motion handling and listener/timeout/RAF cleanup. Preserve homepage behavior; do not restructure its existing canvas system.

Verification required: `npx tsc --noEmit`, `npm run lint --max-warnings=0` (script already enforces0), `npm run build`; then production `npm run start` CDP1440/390 plus768, all catalogue/collection states, filter counts, hover/leave, navigation/keyboard, mobile slider, cookie persistence, reduced-motion, resize, footer/top and homepage navigation regression. Assert overflowX0, no console errors/warnings, no HTTP4xx/5xx, all images decoded after scrolling through them. Capture and open screenshots before claiming fidelity. Live Preview tool is not available in this session; production localhost/CDP checks are evidence, not an externally reachable phone Preview.

## 13. Final implementation and verification evidence

Verified on 2026-12-05 against the production `npm run start -- --hostname 0.0.0.0` server, listening on `0.0.0.0:3000`; a separate HTTP request confirmed the server answers after startup.

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with the existing `--max-warnings=0` enforcement.
- `npm run build`: passed; `/` and `/work` statically prerendered.
- `node scripts/verify-work-browser.mjs`: **117 assertions passed**, zero runtime console errors/warnings, zero network failures or HTTP4xx/5xx. Desktop1440×900, mobile390×844 and tablet768×1024 were tested with actual touch emulation where applicable.
- Verified all35 catalogue projects, all7 category counts, all4 collection mappings, title visibility on every collection, circular mouse reveal and600ms leave cleanup, all DOM images decoded after traversing the page, all70 local originals returned HTTP200, cover-loading fades completed, actual touch-dispatched horizontal slider swipes, inline/floating navigation, focus wrapping and Escape, cookie persistence, arrow/top scrolling, reduced motion, resizing, and homepage-to-work client navigation. A separate work-to-home client navigation check also passed with readiness,0 overflow and no runtime/network errors.
- Additional width sweep320/375/390/430/767/768/979/980/1024/1440/1920: document horizontal overflow was0 at every width, including both breakpoint boundaries.
- Browser measurements reproduce the390px first image top624.328125px, width361.53125px; desktop first image x391.9375px, y735px, width432.203125px. Heading positions and font sizes follow the extracted geometry, including tablet column padding.
- Opened and visually compared rebuilt desktop/tablet/mobile hero, grid, filters, collection/next-collection, menu and footer screenshots with their live-reference counterparts. Desktop header alignment, sidebar flex-line spacing, mobile paragraph size and first-card60px gap were corrected from those comparisons. Reference images and rebuilt images differ in rasterization/encoding; no pixel-perfect claim is made.

Evidence: `.reference/work/rebuild/browser-report.json` and responsive state screenshots. The reference extraction, downloaded original bundles and measurements remain under ignored `.reference/work/` rather than shipping inside application bundles.

### Intentional adaptations and remaining verification limits

- Desktop collection images render correctly instead of reproducing the live reference's blank PIXI images. Native mobile horizontal scrolling replaces the source's custom transform physics while preserving card/gap geometry.
- Collection titles reserve the active title's natural height rather than always using the first title's height, preventing longer titles from being clipped on narrow screens. Card entrance animation delays are0/100/200ms; reduced motion removes the entrance animation.
- A pre-existing homepage initialization failure was isolated to `document.fonts.load()` requesting the entire next/font stack, including unavailable local fallback faces. `app/lib/scene.ts` now explicitly loads the actual first Roobert/Japanese family; existing fallback styling and canvas architecture are unchanged.
- Homepage regression screenshots have0 overflow, all images loaded, zero runtime errors/warnings/network failures, and passing navigation/cookie/scroll/keyboard interactions. **Its full regression command is not green**: desktop hover-cursor and canvas-resize assertions fail because this sandbox Chromium reports WebGL disabled and no GL renderer. Direct WebGL2 probes and browser `SystemInfo.getInfo` confirmed the limitation; the existing static fallback renders. GPU-dependent homepage rendering still requires validation in a WebGL-capable browser. The `/work` circular reveal uses Canvas2D and was independently verified.
- No external Preview, deployment or merge has been verified. A source archive was delivered separately. The user subsequently requested GitHub publication; the authorized destination is `mahmoudkhamisdev/london-qoder`, branch `qoder/general-session-r8kg5p`, not `main`.


---

# /work/[slug] + Live WebGL Re-Audit of /work & Footer

## 14. Live WebGL re-audit of `/work` and shared `Footer` (2026-12-06)

Captured live against `https://monopo.london/work` and representative `/work/[slug]` pages using real Windows Chrome Headless CDP with WebGL2 enabled (`scripts/capture-slug-reference.mjs`), stored in `.reference/live-audit/` (`work-audit.json`, `footer-audit.json`, `slug-measurements.json`, and 24 Desktop `1440×900` / Tablet `768×1024` / Mobile `390×844` screenshots).

### Discrepancies identified and scheduled for correction

1. **`/work` Hero `IntroGradient` (major mismatch in prior non-WebGL capture)**:
   - Prior Linux sandbox Chromium had WebGL disabled, causing `<monopo-gradient>` to appear pure black (`DESIGN.md` §8). In real WebGL Chrome (`work-desktop-hero.png`, `work-audit.json`), `<monopo-gradient>` renders a `1440×585` procedural WebGL canvas inside `.c-Works-intro` (`color1="#CF0F02"`, `color2="#FFBB4D"`, `color3="#65D7E1"`, `color4="#017FF7"`, `colorSize=0.75`, `colorSpacing=0.52`, `colorRotation=-0.381592653589793`, `colorSpread=4.52`, `colorOffset=[-0.7741174697875977, -0.20644775390624992]`, `transformPosition=[-0.2816110610961914, -0.43914794921875]`, `zoom=0.72`, `spacing=4.27`, initial `displacement=5`, `seed=0.18`, pointer-reactive lerp `.1/frame`).
2. **`/work` Sidebar Filter Ruler height & tick alignment**:
   - Production `.c-Works-filters-ruler` renders 7 `.c-Works-filters-ruler-cm` groups of 4 `.c-Works-filters-ruler-mm` ticks (`8px` spacing, first `7px`) plus a closing `.c-Works-filters-ruler-cm`, measuring `260px` tall (`y: 735..995` inside `272px` filter list `735..1007`). The prior CSS `repeating-linear-gradient` overshot `ILLUSTRATION`; replacing it with exact DOM ticks matches production `260px` geometry.
3. **`/work` and `/` Project Card Destinations**:
   - `WorkCard` (catalogue + collections) and homepage `ProjectShowcase` previously linked externally to `https://monopo.london/work/<uid>`. All 35 slugs now resolve locally via Next.js `<Link href="/work/<uid>">`.
4. **Shared `Footer` issues**:
   - **Heading `v-italic` (`WorkType`)**: Production `<h4 class="c-Footer-title t-h2" v-italic>` italicizes `o` in `WOULD`, `LOVE`, `TO`, `FROM` (`We w<i>o</i>uld l<i>o</i>ve t<i>o</i>&nbsp;hear fr<i>o</i>m you.`), whereas `Footer.tsx` rendered unitalicized text.
   - **External tertiary links (`↗ MONOPO TKY`, `↗ MONOPO NYC`, `↗ POWERED BY TOKYO`)**: In `footer-audit.json` (`1440px`), `.t-link-tertiary` is `inline-flex` (`align-items: center`), `.t-link-tertiary-icon` (`↗`) is `#7f7f7f` at `max(0.8854166667vw, 16px)` (`16px` tall, `9.58px` wide) with `margin-right: 5px` (`icon x=951.58`, `label x=966.16`), and `.t-link-tertiary-label` is `#ffffff` on **all** pages (previously gray `#7f7f7f` on `/` and missing the `5px` gap, `16px` icon scale, and `.6s` hover shift + underline reveal).
   - **`.footer-top` (`TOP ↑`)**: Production `.c-Footer-top` uses `display: flex; align-items: center; justify-content: center` inside the `65×65` ring (`white-space: nowrap` prevents wrapping on narrow viewports).
   - **Global mobile `.text` size**: `.t-text` at `≤767px` is `max(3.7333333333vw, 14px)` globally (`inline.pretty.css:1059`), previously scoped only to `.work-page .text`.
   - **Footer scroll parallax clamping & `ResizeObserver`**: Observe `document.body` resize so dynamic slice/image heights keep `Lenis` and footer parallax synchronized, clamping at `0px` at max scroll.

## 15. `/work/[slug]` reference evidence and tokens

- **Sources**: `.reference/work-slug/{yonex-ezone-espresso-brown,onitsuka-tiger-finish-line-cafe,ghost-messaging-app-brand-identity,1337-world-building,lin-dan-x-yonex-the-memories-we-shared}.html`, embedded stylesheet `.reference/work-slug/inline.pretty.css`, route bundle `_nuxt/d3ebf4f.js` (`d3ebf4f.pretty.js`), shared bundle `_nuxt/aaa3fb1.pretty.js`, and full 35-project Nuxt/Prismic state `.reference/work/state.js`.
- **Tokens**: Inherits global Roobert / Noto Sans CJK JP font faces, fluid `max(vw, px)` scale, 24-column desktop/tablet & 12-column mobile grid, and `cubic-bezier(.165,.84,.44,1)` / `cubic-bezier(.77,0,.175,1)` easings from §1.
- **Case-study specific tokens**:
  - Page surface `.c-Project`: `#ffffff`, text `#000000`.
  - Per-project accent `document.color || '#FFFFFF'`: applied to Intro metadata headings (`CLIENT`, `ROLE`, `DELIVERABLES`, `DATE`, `RECOGNITIONS`), numbered text-slice `<h2>` subtitle (`/01 CHALLENGE`, while `/01` index itself stays `#000000` weight `400`), audio player icon (`mix-blend-mode: difference`), and `CREDITS` label.
  - Per-project `monopo-gradient`: parsed per slug from `document.gradient` (`color1..4`, `colorsize`, `colorspacing`, `colorrotation`, `colorspread`, `coloroffset`, `displacement`, `seed`, `position`, `zoom`, `spacing || 5`), rendered in **both** `.c-Project-intro` and `.c-Project-credits` (`ruler: false`).
  - Type additions: `.t-h5--bold` (`font-weight: 600` on subintro, text-slice `h3`, credits `The team` / `Partners`); `.t-wysiwyg p + p` (`margin-top: 24px`), `strong` (`font-weight: 800`), `a` (`font-weight: 800`, hover underline); `.t-btn-primary--black.t-btn-primary--inverse` (`color: #000`, `border: 1px solid #000`, `padding: 14px 24px 13px 14px`, `:before` `#000`, hover text `#fff`).

## 16. `/work/[slug]` top-to-bottom section structure

1. **Header (`Navigation` compact + back link)**:
   - Absolute top header (`35px` desktop/tablet, `20px` mobile) with white `monopo | london` logo (`6/24`), expandable inline nav/clocks (`16/24`), inline `MENU` toggle (`2/24`), plus centered `<Link href="/work">` (`← BACK TO THE WORK LIST`, `left: 50%; top: 35px; transform: translateX(-50%)`, hidden when inline menu expands and `display: none` at `≤767px`). Floating `55×55` round burger appears after `scrollY > innerHeight / 2` (always active on mobile with `mix-blend-mode: difference`).
2. **Project Intro (`.c-Project-intro` on `IntroGradient`)**:
   - `padding-top: 220px` desktop, `120px` tablet (`≤979px`), `60px` mobile (`≤767px`); text `#fff`.
   - Head row (`.row.bottom.between`): `12/24` (`12/12` mobile) `<h1 class="t-h2 t-h2--upper">` with `WorkType` italicization; `4/24` (`12/12` mobile, `margin-top: 30px`, full-width centered pill on mobile) optional `SEE LIVE ↗` pill (`document.live.url`).
   - Inner split (`padding: 100px 0 175px` desktop; `60px 0 80px` + `column-reverse` tablet; `30px 0 40px` + `column-reverse` mobile):
     - Left `31.1%` (`padding-left: 3.9vw; padding-right: 1.08vw`; `100%` width with `24px` gutters & `margin-top: 60px` tablet; `3.65vw` gutters & `margin-top: 40px` mobile): two `3/7` (`6/12` mobile) columns — Col 1: `Client` + `Role`; Col 2: `Deliverables` + `Date` (`en-GB` `DD MMM YYYY` uppercase) + optional `Recognitions` (linked with `.t-link-default` when URL present). Info blocks spaced by `42px`; list `margin-top: 10px; line-height: 1.53; text-transform: uppercase`.
     - Right `68.9%` (`100%` `≤979px`, flush to right viewport edge): cover image box (`padding-top: 56.2688821752%`, `1324×745` ratio) with blur placeholder and `.8s` opacity fade.
3. **Optional Sticky Audio Player (`.c-Project-player`)**:
   - Rendered when `document.audio` exists (e.g. `ghost-messaging-app-brand-identity`). Desktop: `position: absolute; top: calc(100vh - 54px); left: 3.9vw; mix-blend-mode: difference`, sticky through `.js-sticky-container` (`gapBottom: -96`); `≤979px`: `position: fixed; bottom: 40px; left: var(--gutter)`. Play triangle (`8×10px`) / dual-bar pause icon + `LISTEN` + `16×10px` `SinusCanvas` waveform.
4. **Subintro (`.c-Project-subintro.container`)**:
   - `margin: 150px 0` (`100px` tablet, `60px` mobile). Left `6/24 offset-4/24` (`8/24 offset-2/24` tablet, `12/12` mobile) and optional Right `6/24 offset-1/24` (`8/24 offset-2/24` tablet, `12/12` mobile, zero vertical gap on mobile so left `1px solid #000` borders form one continuous rule); `t-h5 t-h5--bold`, `padding-left: 15px; border-left: 1px solid #000`.
5. **Dynamic Body Slices (`document.body`, each `margin: 150px 0` / `100px` tablet / `60px` mobile)**:
   - `full-width_image`: edge-to-edge 100% width, items `margin-top: 10px`; renders `VideoAutoplay` (`56.25%`) or responsive image (`height/width * 100%`) with optional 2D circular reveal `reveal_image`.
   - `text`: optional left column (`5/24 offset-4/24`, tablet `7/24 offset-2/24`, mobile `12/12`) with `/01` numbered `h2` (`t-h6--spacing` in `document.color`, `/01` in `#000` weight `400`) + `h3` (`t-h5--bold`); right body column (`7/24` with `offset-2/24` if left column present else `offset-11/24`; tablet `10/24`; mobile `12/12` with `margin-top: 15px` when following heading) rendering Prismic rich text (`paragraphs`, `strong`, `em`, `hyperlink`).
   - `in-margin_image`: `20/24 offset-2/24` (`22/24 offset-1/24` tablet, `12/12` mobile), items `margin-top: 30px`; `VideoAutoplay` (`56.25%`) or image with optional circular reveal.
   - `two_columns`: rows `margin-top: 25px`; left `10/24 offset-2/24` (`11/24 offset-1/24` tablet, `6/12` mobile) + right `10/24` (`11/24` tablet, `6/12` mobile — remains side-by-side 2-up on mobile); each cell renders `VideoAutoplay` or image at its intrinsic aspect ratio (fallback `1824/1460`).
   - `video`: `20/24 offset-2/24` (`22/24 offset-1/24` tablet, `12/12` mobile); `16:9` poster cover + `10.4vw` circular white-ring play button (`hover scale(1.1)`), mounting `https://player.vimeo.com/video/<id>?autoplay=1` iframe on click.
   - `gallery`: `20/24 offset-2/24` (`22/24 offset-1/24` tablet, `12/12` mobile); `16:9` (`56.25%`) crossfading slide stage, left/right 50% hit areas triggering directional `10.4vw` white circular arrow cursor (`prev` `rotate(90deg)`, `next` `rotate(-90deg)`), plus `01 / NN` counter (`margin-top: 12px`, `#7f7f7f`).
6. **Credits (`.c-Project-credits.container` on `IntroGradient`)**:
   - `padding: 180px 3.9vw 175px` (`100px 24px` tablet, `60px 3.65vw` mobile), `#fff` over interactive `document.gradient`.
   - `CREDITS` (`6/24 offset-4/24`, tablet `10/24 offset-1/24`, mobile `12/12`, `t-h6--spacing` in `document.color`, `margin-bottom: 10px`).
   - `The team` (`6/24 offset-4/24`, tablet `10/24 offset-1/24`, mobile `12/12`) and optional `Partners` (`7/24 offset-1/24`, tablet `10/24`, mobile `12/12` with `margin-top: 28px`), lists `margin-top: 28px; line-height: 1.4375`, items `role: name`.
7. **Discover More Projects (`.c-PixiRelatedProjects.container`)**:
   - `padding: 150px 3.9vw` (`100px 24px` tablet, `60px 3.65vw` mobile), `text-align: center`.
   - `DISCOVER MORE PROJECTS` (`t-h6--spacing`), followed by first 5 other visible projects in `t-h2` uppercase (`margin: 25px 0 50px`), separated by `—` (`margin: 0 1.1875vw; opacity: .1`, `1` on mobile), links `opacity: .1` (`1` on hover and `1` on mobile) with `WorkType` italicization.
   - Pointer hover reveals a PIXI displacement-filtered floating thumbnail (`5/24` width contain-fit, `/images/4226-bump.jpg` `scale=2.5`, `DisplacementFilter` `scale=60`, `.6s` alpha fade, `.1` pointer lerp) behind the typography.
   - Inverse black pill `<Link href="/work">` (`← BACK TO THE WORK LIST`).
8. **Shared Footer & Cookie Banner**.

## 17. `/work/[slug]` motion & interaction inventory

| Element / interaction | Trigger | Parameters |
|---|---|---|
| Preloader readiness | Fonts ready + mount | `.6s cubic-bezier(.77,0,.175,1)` with `.2s` delay |
| Smooth wheel scroll | Non-touch wheel | Lenis `1.1.20` (`smoothWheel: !reducedMotion`) |
| `IntroGradient` (Intro & Credits) | `pointermove` on section | `force = 5 * x/w`, `seed = 2 * y/h - 1`, lerp `.1/frame`, WebGL2/WebGL1 shader |
| Header `← BACK TO THE WORK LIST` | Hover | `←` `#7f7f7f → #fff`, label underline `scaleX(0 → 1)`, `.6s var(--ease)` |
| Lazy images | Viewport intersect / load | Blur placeholder → `opacity 0 → 1`, `.8s var(--ease)` |
| Slice circular reveal (`use-brush`) | Mouse enter / move / leave | 2D `destination-in` circle `60 * smoothScale`, velocity scale `1 + max(|dx|,|dy|)/100`, `.1` lerp; `.6s` Quart-out shrink on leave |
| `VideoAutoplay` | `IntersectionObserver` | Muted loop `playsInline`; `play()` in view, `pause()` out of view; hides poster once `playing` |
| `VideoIframe` | Play button click | Ring hover `scale(1.1)` `.6s`; cover fades `opacity 1 → 0` `.8s` and mounts Vimeo iframe |
| `PixiGallery` + directional cursor | Prev/next hover & click | Slide crossfade `.6s`/`.8s`; `10.4vw` white circle `scale(0 → 1)` `.8s` in / `.3s` out, `.1` pointer lerp, arrow `±90deg` |
| Sticky audio player + `SinusCanvas` | Scroll / click `LISTEN` | Sticky `calc(100vh - 54px)` through body slices; `16×10px` sine wave `amp=3`, `freq=2`, `time += 0.3`/frame while playing |
| `PixiRelatedProjects` preview | Link `pointerenter` / `pointermove` | PIXI `DisplacementFilter` (`/images/4226-bump.jpg`, `scale=60`), `.6s` alpha `0 → 1`, `.1` XY lerp |
| Footer reveal parallax | Non-touch scroll | `translateY(min(0, .5 * (S - footerTop + winH - innerH)))`, `ResizeObserver` synced |

## 18. Case-study local asset inventory & Next.js 16.5 contract

- **Local assets downloaded (`scripts/download-case-study-assets.mjs`)**: **757 files (151.46 MB)** recorded with exact intrinsic dimensions and byte sizes in `public/work/project-assets.json`, structured for all 35 routes in `public/work/projects.json`:
  - `718` original case-study images (`public/work/projects/img-*.{jpg,png}`, exact `sharp` `width × height` + `8×8` base64 `blurDataURL`), covering 100% of covers, full-width, in-margin, two-column, reveal, Vimeo poster, and gallery images across **all 35 projects**.
  - `36` local MP4 videos (`public/work/projects/vid-*.mp4`) for the flagship & homepage case studies (`yonex-ezone-espresso-brown`, `onitsuka-tiger-finish-line-cafe`, `nkora-coffee`, `barbour-wallace-gromit-christmas`, `ghost-messaging-app-brand-identity`, `canada-goose-the-art-of-film-berlin-2021`); remaining secondary project videos keep their local `next/image` posters and verified MP4 sources.
  - `1` local voiceover MP3 (`public/work/projects/aud-da17fe61e7d0.mp3`, `1,522,989` bytes) for `ghost-messaging-app-brand-identity`.
  - `public/images/4226-bump.jpg` (`512×512`, `32,768` bytes) and `public/images/cursor-arrow.svg` (`16.6×51.7`, `viewBox 0 0 33.2 103.4`).
- **Next.js 16.5 App Router contract**:
  - `app/work/[slug]/page.tsx`: Server Component using `generateStaticParams()` for all 35 slugs, `generateMetadata({ params }: { params: Promise<{ slug: string }> })`, async `params` resolution (`const { slug } = await params`), and `notFound()` for unknown slugs.
  - Reusable `<IntroGradient>` component powering `/work` hero, `/work/[slug]` intro, and `/work/[slug]` credits without shader duplication.

# /services — deep extraction completed before component implementation

## 19. `/services` reference evidence and provenance

- **Live route audited**: `https://monopo.london/services` (Nuxt 2 static build + Prismic CMS payload `services/payload.js` + route chunk `3e738f3.js` + `lottie-web` chunk `c052d3a.js`).
- **Captured local reference artifacts** (`.reference/services/`):
  - `index.html` (`168,864` bytes), `inline.css` (`106,973` bytes), `clean-markup.pretty.html` (`1,111` lines).
  - `payload.js` -> `payload.json` (100% of copy, gradient params, images, 9 client logos, 18 awards/press rows, contact details).
  - Unpacked webpack modules in `.reference/services/modules/`: `mod-447.js` (`PixiImage`), `mod-450.js` (`CursorTrigger`), `mod-455.js` (`IntroGradient` + dual rulers), `mod-458.js` (`PixiColor`), `mod-464.js` (`CirclesLottie`), `mod-470.js` (`DefaultSlider`), `mod-476.js` (`AppearObject`), `mod-515.js` (`CitiesParallax`), `mod-558.css` (503-line `.c-Services` stylesheet), `mod-581.js` (`Services` Vue component).
  - Live Headless Chrome CDP captures & DOM measurements (`scripts/capture-services-reference.mjs` -> `.reference/services/measurements.json` + 38 PNG screenshots):
    - Desktop `1440×900` (non-touch): `scrollHeight = 13059px`, `overflowX = 0` (12 scroll stops + Yonex `CursorTrigger` hover + Recent Work card brush hover).
    - Tablet `768×1024` (touch): `scrollHeight = 10530px`, `overflowX = 0` (12 scroll stops).
    - Mobile `390×844` (touch): `scrollHeight = 10745px`, `overflowX = 0` (12 scroll stops).

## 20. `/services` design tokens, fluid typography & grid

- **Surfaces & Ink**:
  - Page canvas: `#ffffff` (`.c-Services`), primary ink `#000000`, eyebrow & table borders `#7f7f7f`, muted contact copy `opacity: 0.4` (`.t-text--gray`).
  - Hero WebGL gradient (`<monopo-gradient>`): `color1: "#f5e1a4"`, `color2: "#ee7f27"`, `color3: "#bc162a"`, `color4: "#231a1c"`, `colorSize: 0.58`, `colorSpacing: 0.52`, `colorRotation: -0.381592653589793`, `colorSpread: 4.52`, `colorOffset: [-0.7741174697875977, -0.20644775390624992]`, `displacement: 4.66`, `seed: -0.06`, `transformPosition: [-0.2816110610961914, -0.43914794921875]`, `zoom: 0.72`, `spacing: 4.27`.
  - Alternating dark bands (`.c-Services-black`, `.c-Services-black--alt`): `#000000` background, `#ffffff` ink, `1px solid #ffffff` rules and dividers.
  - Floating circular menu button: `#ffffff` disc (`55×55px`) with `#000000` bars (`mix-blend-mode: difference` on mobile `<= 767px`), blending invisibly on white sections and popping on black bands.
- **Typography scale (Roobert, all weights from `app/layout.tsx`)**:
  - Hero H1 (`.c-Services-intro-title.t-h1`): `max(5.9895833333vw, 47px)` desktop (`86.25px` @ 1440), `max(12.5333333333vw, 47px)` mobile (`48.88px` @ 390), `line-height: 1`, `font-weight: 400`, `margin-bottom: 30px`. Line 1 indented `margin-left: 10.416vw`.
  - Intro statement & Cities marquee (`.t-h2`): `max(3.125vw, 25px)` desktop (`45px` @ 1440), `max(6.6666666667vw, 25px)` mobile (`26px` @ 390), `line-height: 1.087`, `font-weight: 400`.
  - Section display titles (`.c-Services-section-title.t-h2`): uppercase, `font-size: 4.1666666667vw` (`60px` @ 1440, `32px` @ 768), `9.0666666667vw` mobile (`35.36px` @ 390), `line-height: 1.087`.
  - Pillar numbers (`.c-Services-points-item-number`): `11.12vw` (`160.13px` @ 1440, `85.4px` @ 768), `24vw` mobile (`93.6px` @ 390), `font-weight: 800` (Roobert Bold), `line-height: 1`.
  - Pillar labels (`.t-text--lg`): `max(0.9895833333vw, 17px)` (`17px` @ 1440), `line-height: 1.157` (`max(4.5333333333vw, 17px)` / `1.294` mobile), uppercase.
  - Capability list & Recent Work titles (`.t-h4`): `max(1.8229166667vw, 23px)` (`26.25px` @ 1440), `max(6.1333333333vw, 23px)` mobile (`23.92px` @ 390), `line-height: 1.114`, uppercase.
  - Client quotes (`.t-h5.t-h5--bold`): `max(1.5625vw, 18px)` (`22.5px` @ 1440), `max(4.8vw, 18px)` mobile (`18.72px` @ 390), `line-height: 1.16`, `font-weight: 600` (Roobert SemiBold).
  - Body text (`.t-text`): `max(0.8333333333vw, 14px)` (`14px` @ 1440), `max(3.7333333333vw, 14px)` mobile (`14.56px` @ 390), `line-height: 1.4375`.
  - Eyebrow / Justified baselines / Quote authors / Credits (`.t-text--sm`): `max(0.6770833333vw, 12px)` (`12px` @ 1440), `max(3.2vw, 12px)` mobile (`12.48px` @ 390), `line-height: 1.23`, uppercase.
  - Awards rows (`.t-h6` + `.t-h6--spacing`): `max(0.6770833333vw, 12px)` desktop, `max(3.4666666667vw, 12px)` mobile, `font-weight: 800`, `letter-spacing: 0.15em` on date/type, `font-weight: 400` on project name; `↗` arrow `1.3020833333vw` (`18.75px` @ 1440), `6.6666666667vw` (`26px` @ 390), `line-height: 1`.
- **24-column responsive grid & container**:
  - Desktop (`>= 980px`): `.container { padding: 0 3.9vw }`, `.row { margin: 0 -0.54vw }`, `.col { padding: 0 0.54vw }`.
  - Tablet (`<= 979px`): `.container { padding: 0 24px }`, `.row { margin: 0 -6px }`, `.col { padding: 0 6px }`.
  - Mobile (`<= 767px`, 12-col system): `.container { padding: 0 3.65vw }`, `.row { margin: 0 -6px }`, `.col { padding: 0 6px }`.

## 21. `/services` section-by-section structure (top to bottom)

1. **Header (`Navigation compact`)**:
   - Absolute over hero; logo left (`monopo | london`), `MENU | ||` compact toggle right (`MENU` text hidden `<= 979px`), expands inline header nav over hero or opens white slide-down panel (black slide-in on mobile) once scrolled past `50vh`.
2. **Hero (`IntroGradient` with dual rulers, `height: var(--stage-height)`)**:
   - Interactive procedural WebGL gradient canvas behind DOM.
   - Dual vertical rulers (`.services-ruler` left `3.9vw`, `.services-ruler--alt` right `3.9vw`; hidden `<= 767px`): 2 cm groups × 9 mm ticks + closing cm tick (`306px` tall), white 5×6px triangle pointer tracking `pointerY` (left) and `pointerX` (right).
   - Centered 2-line H1 with `WorkType` italicization: `We bu<i>i</i>ld` / `express<i>i</i>ve brands` (`margin-left: 10.416vw`).
   - Baseline `[ Across branding, communications and digital. ]` in `4/24 offset-7/24` (`9/12` pinned `bottom: 25px` mobile), uppercase, `text-align: justify; text-align-last: justify`.
   - Bottom-right scroll button (`/images/arrow-scroll.png`, `17×52.5px`, `bottom: 50px; right: 3.9vw; margin-right: 15px`, mobile `bottom: 25px; right: 3.65vw; margin-right: 0`), smoothly scrolls to `var(--stage-height)`.
3. **Services Intro & 01 / 02 / 03 Capability Pillars (White section, `margin: 200px 0`, tablet `100px 0`, mobile `60px 0`, no top border)**:
   - Left sticky eyebrow (`2/24`, tablet `24/24`, mobile `12/12`): `▸ SERVICES` (`position: sticky; top: 70px`).
   - Right (`22/24`, mobile `12/12`):
     - Statement (`14/22`, mobile `12/12`, `.t-h2`): *"We help brands be their most inspiring selves. Own their quirks - their edge - their culture. Help them be confidently attractive. At home, and abroad."*
     - Black pill CTA (`margin-top: 45px`, `<Link href="/work">`): `DISCOVER ALL PROJECTS →`.
     - 3-column capability grid (`.services-points`, `margin-top: 200px`, tablet `100px`, mobile `60px`):
       - Col 1 (`6/22`, tablet `7/22`, mobile `12/12`): `01` / `BRANDING` -> Brand strategy, Visual identity, Copywriting, Creative Direction.
       - Col 2 (`6/24 offset-2/24`, tablet `7/24 offset-1/24`, mobile `12/12`): `02` / `COMMUNICATIONS` -> Advertising, Print, Social media, Photography & Film, Art Direction, Retail, Assets production.
       - Col 3 (`6/24 offset-2/24`, tablet `7/24 offset-1/24`, mobile `12/12`): `03` / `DIGITAL` -> Web design, Augmented reality, Digital experiences, Installations.
       - Each column has a `1px` (`2px` mobile) vertical black left rule animated `scaleY(0 → 1)` via `AppearObject`, `padding-left: 20px`, `300px` (`120px` `<= 979px`) spacer between head and bottom-aligned `.t-h4` list.
4. **Black Band #1 — Cities Parallax + Three "Call Us If" Chapters (`.services-black`, `padding: 100px 0`, tablet `80px 0`, mobile `60px 0`, `#000` bg, `#fff` ink)**:
   - **Top Cities Parallax**: single-line `.t-h2` (`new york ↔ london ↔ tokyo ↔ ... ×3`), horizontal scroll-scrubbed parallax `translateX(-0.2 * (scroll - triggerTop)px)`.
   - **Chapter 1 (`margin: 100px 0`, tablet `80px 0`, mobile `60px 0`, `border-top: 1px solid #fff`, `padding-top: 75px`, mobile `30px`)**:
     - Eyebrow `▸ CALL US IF` (`2/24`) + title `YOU NEED A FRESH\n→ PERSPECT<i>I</i>VE` (`14/24`).
     - Bottom-aligned row (`margin-top: 70px`, mobile `0`):
       - Left (`6/24 offset-2/24`, tablet `10/24`, mobile `11/12`): justified `[ Uniting different perspectives, in and around the agency. ]` (`4/6`, mobile `10/11`, `margin-bottom: 100px`, mobile `25px`) + editorial paragraph.
       - Right (`7/24 offset-7/24`, tablet `10/24 offset-4/24`, mobile `12/12`, `border-left: 1px solid #fff` desktop/tablet, centered): `MEET THE TEAM →` tertiary link (`https://monopo.london/team`, hidden mobile), arch-framed `team.jpg` (`792×1292`, aspect `163.13%`, `margin: 30px 0`), `MONOPO LONDON ©2021` (hidden mobile).
   - **Chapter 2**:
     - Eyebrow `▸ CALL US IF` + title `YOU WANT T<i>O</i> CAPTURE\n→ THE <i>I</i>MAG<i>I</i>NAT<i>I</i>ON`.
     - Stretch row (`margin-top: 325px`, tablet `150px`, mobile `0`):
       - Left (`6/24 offset-2/24`): justified `[ WE ARE DESIGN - DRIVEN ]` + two paragraphs.
       - Right (`blockquote`, `7/24 offset-7/24`, tablet `10/24 offset-4/24`, mobile `10/12`, flex column `justify-content: space-between`): bold quote from Casey Yoneyama + top-bordered uppercase attribution (`3/7`, mobile `7/10`).
     - Full-span showcase image (`20/24 offset-2/24`, tablet `24/24`, mobile `12/12`, `margin-top: 130px`, mobile `40px`): `yonex-showcase.jpg` (`2960×1665`, `16:9`) wrapped in `<Link href="/work/yonex-astrox-88sd-launch-campaign">` with masked `1.05` hover zoom + floating `10.4vw` white circular cursor (`VIEW / PROJECT / →`).
   - **Chapter 3**:
     - Eyebrow `▸ CALL US IF` + title `YOU ARE L<i>O</i><i>O</i>KING F<i>O</i>R A PARTNER RATHER THAN A SUPPL<i>I</i>ER`.
     - Stretch row (`margin-top: 325px`, tablet `150px`, mobile `0`): justified `[ WORKING COLLABORATIVELY towards a shared goal. ]` + paragraph on left; Kristopher Gasteratos (CAS Founder & CD) quote + attribution on right.
     - Full-span showcase image (`20/24 offset-2/24`, `margin-top: 130px`, mobile `40px`): `cas-showcase.jpg` (`2960×1666`, `16:9`, non-interactive).
   - **Bottom Cities Parallax**: identical horizontal parallax strip closing the dark band.
5. **Recent Work Showcase (White section, `padding: 170px 0`, tablet `100px 0`, mobile `60px 0`, `overflow: hidden`)**:
   - Centered `20/24` wrapper (`24/24` tablet, `12/12` mobile).
   - Header (`border-top: 1px solid #000`, `padding-top: 30px`, `margin-bottom: 60px`, mobile `30px`):
     - Left (`14/20`, mobile `12/12`): `What we could do together` (`.t-text`) + `RECENT W<i>O</i>RK` (`.t-h2` uppercase).
     - Right (`6/20`, hidden mobile): black pill `<Link href="/work">` `DISCOVER ALL PROJECTS →`.
   - 3-card showcase (`filteredProjects = catalog.projects.slice(0, 3)` -> Yonex EZONE, Barbour x Wallace & Gromit, Yonex Astrox 99):
     - Desktop/Tablet: 3 cards side-by-side (`6/20` each, `offset-1/20` on cards 2 & 3 -> `30%` width, `5%` gaps), `1200/1435` (`119.58%`) cover + circular 2D-canvas brush reveal (`use-brush`), `1px solid #000` info rule, triangle/dot categories, uppercase `WorkType` `.t-h4` titles.
     - Mobile (`<= 767px`): drag/touch horizontal slider (`.services-works-slider`), cards `75%` (`9/12`) with `8.333%` (`1/12`) left spacing, pointer/touch swipe with `0.1` lerp clamping (`DefaultSlider`).
6. **Black Band #2 — Clients ("Partnerships we value", `.services-black--alt`, `padding: 160px 0`, mobile `60px 0`)**:
   - Eyebrow `▸ CLIENTS` (`2/24`) + title `PARTNERSH<i>I</i>PS WE VALUE` (`9/24`).
   - Logo grid (`13/24 offset-9/24`, tablet `18/24 offset-6/24`, mobile `10/12 offset-2/12`, `margin-top: 100px`, mobile `45px`):
     - Desktop/Tablet (`>= 768px`): `3`-column CSS grid (`grid-template-columns: repeat(3, auto)`, `justify-content: space-between`, `row-gap: 35px`), height `84px` (`58px` `<= 979px`), `1px` full-row white horizontal divider line after every 3rd logo (3 rows × 3 logos = 9 logos, 3 divider lines).
     - Mobile (`<= 767px`): `2`-column CSS grid (`row-gap: 20px`), height `46px`, `1px` divider line after every 2nd logo (4 full rows + 1 single logo row).
7. **Media — Awards & Recognition (White section, `margin: 200px 0`, tablet `100px 0`, mobile `60px 0`)**:
   - Top `1px solid #000` rule, `padding-top: 75px` (mobile `30px`).
   - Eyebrow `▸ MEDIA` (`2/24`) + title `AWARDS & REC<i>O</i>GNITI<i>O</i>N` (`9/24`).
   - Body row (`margin-top: 140px`, mobile `60px`):
     - Left (`4/24 offset-2/24`, tablet `4/24 offset-0`, mobile `8/12`): justified `[   STORIES    THAT                      SPREAD  ]`.
     - Right (`13/24 offset-3/24`, tablet `18/24 offset-2/24`, mobile `12/12`): 18-row linked table (`border-top/bottom: 1px solid #7f7f7f`, bottom border removed mobile), each row `padding: 25px 0` (mobile `18px 0`), columns `2/13` formatted `Month YYYY` (`en-GB`, hidden mobile), `10/13` split `5/10` uppercase bold type + `5/10` regular name (stacked `12/12` mobile), `1/13` (`2/12` mobile) right-aligned `↗` arrow. Hover shifts inner `.row` `translateX(10px)` over `0.6s var(--ease)`.
     - Centered black pill button (`margin-top: 60px`): `VISIT OUR PRESS PAGE →` (`https://monopo.london/press`).
8. **Contact CTA Section (White section, `margin: 200px 0`, tablet `100px 0`, mobile `60px 0`)**:
   - Top `1px solid #000` rule, `padding-top: 75px` (mobile `30px`).
   - Eyebrow `▸ CONTACT` (`2/24`) + title `LET’S W<i>O</i>RK\n→ T<i>O</i>GETHER` (`9/24`).
   - Right (`10/24 offset-1/24`, tablet `14/24`, mobile `12/12`):
     - `CirclesLottie` (`circles-white.json`, `width: 23.22vw` centered, mobile `52vw; margin-top: 30px`, plays once via `IntersectionObserver` using `lottie-web` canvas renderer).
     - Contact card (`margin-top: 60px`, mobile `30px`; `padding-top: 15px`; `border-top: 1px solid #7f7f7f`): flex `between` row with muted `.t-text` (`3/10`, mobile `12/12`) on left and bold `contact@monopo.london ↗` (`.t-link-secondary`, `5/10`, mobile `12/12`) on right (`flex-end`, mobile `flex-start; margin-top: 10px`).
     - Black pill CTA (`margin-top: 45px`): `GO TO THE CONTACT PAGE →` (`https://monopo.london/contact`).
9. **Shared Footer + Cookie Banner + Preloader**:
   - Identical shared `<Footer>` (with scroll-reveal parallax on non-touch desktop), `<Navigation compact>`, cookie banner, and preloader; `navigation` in `app/lib/projects.ts` updated so `Services` links directly to `/services` (`aria-current="page"` highlighted across header & footer).

## 22. Complete `/services` motion & interaction inventory

| Element / interaction | Trigger | Exact parameters |
|---|---|---|
| Preloader dismissal | Fonts ready + mount | `opacity` & `visibility` `.6s cubic-bezier(.77,0,.175,1) .2s` |
| Smooth wheel scroll | Non-touch wheel | Lenis `1.1.20`, `smoothWheel: !reducedMotion` |
| Hero title entrance (`.services-intro-line`) | Page ready (`.is-ready`) | Line 0 `translateX(-2vw) → 0`, Line 1 `translateX(2vw) → 0`, `opacity 0 → 1`, `1.2s cubic-bezier(.165,.84,.44,1) .4s` |
| Hero baseline entrance | Page ready (`.is-ready`) | `opacity 0 → 1`, `1.2s cubic-bezier(.165,.84,.44,1) .4s` |
| Hero `IntroGradient` + dual rulers | `pointermove` over hero | `force = 5 * x/w`, `seed = 2 * y/h - 1`, `.1` lerp/frame; left ruler cursor `translateY(y * rulerH)`, right ruler cursor `translateY(x * rulerH)`, CSS `transform .8s var(--ease)` |
| Scroll down arrow | Click | Smooth scroll to `stageHeight`, `0.6s`, quartic easeInOut |
| Sticky `▸ SERVICES` eyebrow | Scroll through intro section | CSS `position: sticky; top: 70px` |
| Pillar vertical rules (`AppearObject`) | Scroll reaches `offsetTop - 0.8 * winH` (`ratio: 0.2`, `once: true`) | `scaleY(0 → 1)` from `transform-origin: top`, `1.2s cubic-bezier(.25,.46,.45,.94)`, staggered delays `.1s`, `.2s`, `.3s` (immediate on touch / reduced motion) |
| Cities marquee parallax (`CitiesParallax`) | Scroll while in `[offsetTop - winH, offsetTop + elH]` | `translateX(-0.2 * (scroll - triggerTop)px)` (`0` on reduced motion) |
| Yonex showcase image hover + cursor | Non-touch `pointerenter` / `pointermove` / `pointerleave` | Image inner `scale(1 → 1.05)` `.6s cubic-bezier(.165,.84,.44,1)` masked inside overflow-hidden frame; `10.4vw` white circle cursor `VIEW / PROJECT / →`, `scale(0 → 1)` `.8s` in / `.3s` out, `.1` XY lerp |
| Recent Work card circular brush reveal | Non-touch mouse hover | 2D canvas `destination-in` arc `r = 60 * smoothScale`, velocity scale `1 + max(|dx|,|dy|)/100`, `.1` lerp; `.6s` quartic fade out on leave |
| Recent Work mobile slider (`DefaultSlider`) | Pointer/touch horizontal drag (`<= 767px`) | Drag threshold `10px`, touch multiplier `1.6`, lerp `0.1`, clamped `[-(contentW - containerW), 0]` (plus native horizontal scroll accessibility) |
| Awards row hover | Hover | Inner `.row` `translateX(0 → 10px)`, `.6s cubic-bezier(.165,.84,.44,1)` |
| `CirclesLottie` geometric animation | `IntersectionObserver` (`isIntersecting`) | `lottie-web` canvas renderer loading `/services/circles-white.json` (`896×449`, `60fps`, `109` frames), `loop: false`, `play()` in view, `pause()` out of view (static final frame under `prefers-reduced-motion`) |
| Pill buttons (`t-btn-primary--black`) | Pointer hover (`hover:hover`) | Expanding `60px` circle `scale(4)` fill `#000`, text `#000 → #fff`, `.6s var(--ease)` |
| Footer reveal parallax | Non-touch scroll | `translate3d(0, min(0, 0.5 * (scroll - footerTop + winH - innerH)), 0)` |

## 23. `/services` local asset inventory & Next.js 16.5 contract

- **Downloaded `/services`-specific local assets** (`scripts/download-services-assets.mjs` -> `.reference/services/asset-dimensions.json`, structured in `public/services/data.json`):
  - `public/services/team.jpg` (`792×1292`, JPEG, `170 KB`, blurDataURL embedded)
  - `public/services/yonex-showcase.jpg` (`2960×1665`, JPEG, `262 KB`, blurDataURL embedded)
  - `public/services/cas-showcase.jpg` (`2960×1666`, JPEG, `665 KB`, blurDataURL embedded)
  - `public/services/logos/yonex.png` (`296×168`, PNG) — display `148×84`
  - `public/services/logos/musiversal.png` (`521×168`, PNG) — display `261×84`
  - `public/services/logos/jfoodo.png` (`352×168`, PNG) — display `176×84`
  - `public/services/logos/yamaha.png` (`334×168`, PNG) — display `167×84`
  - `public/services/logos/cas.png` (`362×168`, PNG) — display `181×84`
  - `public/services/logos/canada-goose.png` (`479×168`, PNG) — display `240×84`
  - `public/services/logos/onefinestay.png` (`394×168`, PNG) — display `197×84`
  - `public/services/logos/third.png` (`274×168`, PNG) — display `137×84`
  - `public/services/logos/apeiron.png` (`394×168`, PNG) — display `197×84`
  - `public/services/circles-white.json` (`896×449`, Lottie JSON, 60fps, 109 frames, 10 shape layers)
- **Reused local assets**:
  - `public/fonts/Roobert-*.woff2`, `public/images/monopo-logo.svg`, `public/images/arrow-scroll.png` (`34×105`), `public/images/footer-circles.svg` (`36×18`), `public/shaders/gradient.{vert,frag}`, and first 3 project cover + reveal images in `public/work/`.
- **Next.js 16.5 implementation contract**:
  - Route: `app/services/page.tsx` (Server Component exporting `metadata`) + `app/services/services.css` + modular client components (`Services.tsx`, `ServicesIntro.tsx`, `ServicesPoints.tsx`, `ServicesCallUs.tsx`, `ServicesWorks.tsx`, `ServicesClients.tsx`, `ServicesAwards.tsx`, `ServicesContact.tsx`, `CirclesLottie.tsx`).
  - `IntroGradient.tsx` extended with optional `ruler?: boolean` prop for the dual left/right pointer-tracking vertical rulers on `/services` (zero breaking change to `/work` and `/work/[slug]`).
  - `app/lib/projects.ts`: update `Services` nav link from `https://monopo.london/services` to `/services`.
  - Use `next/image` with exact intrinsic `width`/`height` + `sizes` + `placeholder="blur"` for photos and `unoptimized` for static SVGs; use `preload` (Next.js 16.5) instead of deprecated `priority`.

# /team — deep extraction completed before component implementation

## 24. `/team` reference evidence and provenance

- **Live route audited**: `https://monopo.london/team` (Nuxt 2 static build + Prismic CMS payload `team/payload.js` + Vuex store `team/state.js` (`members`) + route chunk `6db90d2.js` + `lottie-web` chunk `c052d3a.js`).
- **Captured local reference artifacts** (`.reference/team/`):
  - `index.html` (`156,657` bytes), `payload.json` (hero, We Are, Tokyo & London founders, 4 global offices, community, Spitalfields studio gallery, jobs/careers/freelance), `members.json` (all 9 London team members).
  - Unpacked webpack modules in `.reference/team/modules/`: `mod-477.js` + `mod-483.css` (`PixiGallery`), `mod-499.css` + `mod-516.js` (`TeamCircles` scroll-scrubbed 3-ring rotation), `mod-560.css` (389-line `.c-Team` stylesheet), `mod-582.js` (`Team` Vue component).
  - Live Headless Chrome CDP captures & DOM measurements (`scripts/capture-team-reference.mjs` -> `.reference/team/measurements.json` + 31 PNG screenshots):
    - Desktop `1440×900` (non-touch): `scrollHeight = 12314px`, `overflowX = 0` (10 scroll stops + Studio gallery directional cursor hover).
    - Tablet `768×1024` (touch): `scrollHeight = 8908px`, `overflowX = 0`.
    - Mobile `390×844` (touch): `scrollHeight = 12414px`, `overflowX = 0`.

## 25. `/team` design tokens, fluid typography & grid

- **Surfaces & Ink**:
  - Page canvas: `#ffffff` (`.c-Team`), primary ink `#000000`, eyebrows & roles `#7f7f7f`, dark bands `.c-Team-weare` and `.c-Team-network` `#000000` background with `#ffffff` ink.
  - Hero WebGL gradient (`<monopo-gradient>`): `color1: "#47AFFF"`, `color2: "#5E68E8"`, `color3: "#4D24AE"`, `color4: "#3957C0"`, `colorSize: 0.58`, `colorSpacing: 0.52`, `colorRotation: -0.381592653589793`, `colorSpread: 4.52`, `colorOffset: [-0.7741174697875977, -0.20644775390624992]`, `displacement: 4.66`, `seed: -0.06`, `transformPosition: [-0.2816110610961914, -0.43914794921875]`, `zoom: 0.72`, `spacing: 4.27`.
- **Typography scale (Roobert)**:
  - Hero H1 (`.c-Team-intro-title.t-h1`): `max(5.9895833333vw, 47px)` desktop (`86.25px` / `line-height: 0.934` = `80.56px` @ 1440), `max(12.5333333333vw, 47px)` mobile (`48.88px` @ 390), `margin-bottom: 70px`. Line 1 `margin-left: 16.51vw`, Line 2 `margin-left: 10.416vw` (`0` and `text-align: center` mobile).
  - "We Are" display collage (`.c-Team-weare-title`): uppercase `5.7291666667vw` (`82.5px` @ 1440, `44px` @ 768), `9.0666666667vw` mobile (`35.36px` @ 390), `line-height: 1`.
  - Section H2 titles (`.c-Team-section-title.t-h2`, `.c-Team-title .t-h2`): `max(3.125vw, 25px)` (`45px` @ 1440), `max(6.6666666667vw, 25px)` mobile (`26px` @ 390), `line-height: 1.087`, uppercase on `.c-Team-section-title`.
  - Member names (`.t-h4`): `max(1.8229166667vw, 23px)` (`26.25px` @ 1440), `max(6.1333333333vw, 23px)` mobile (`23.92px` @ 390), `line-height: 1.114`, uppercase.
  - Jobs column headings (`.t-h5.t-h5--bold`): `max(1.5625vw, 18px)` (`22.5px` @ 1440), `font-weight: 600`, `line-height: 1.16`.
  - Network member counts (`.t-text--lg`, `font-weight: 800`): `max(0.9895833333vw, 17px)` (`17px` @ 1440), `line-height: 1.157`.
  - Section eyebrows (`.c-Team-section-info.t-text`): `max(0.8333333333vw, 14px)`, `#7f7f7f`, uppercase, `align-items: flex-start`, 5×6px black triangle (`margin-top: 6px`).
  - Body text & bold editorial copy (`.t-text`, `.c-Team-section-bold`): `max(0.8333333333vw, 14px)`, `line-height: 1.4375`, `font-weight: 800` on bold blocks.
  - Member roles (`.t-h6.t-h6--spacing`): `max(0.6770833333vw, 12px)`, `font-weight: 800`, `letter-spacing: 0.15em`, `#7f7f7f`, triangle bullets.

## 26. `/team` section-by-section structure (top to bottom)

1. **Header (`Navigation compact`)**: shared compact header with `Team` marked `aria-current="page"`.
2. **Hero (`IntroGradient` with dual rulers, `height: var(--stage-height)`)**:
   - Centered 3-line `WorkType` H1: `We seek` / `un<i>i</i>que` / `perspect<i>i</i>ves`.
   - Bottom bar (`bottom: 70px`, mobile `25px`): justified `[ a city-based global network ]` (`3/24 offset-6/24`, tablet `5/24 offset-1/24`, mobile `6/12`) + editorial paragraph (`5/24 offset-5/24`, tablet `7/24 offset-5/24`, hidden mobile).
   - Bottom-right scroll arrow (`/images/arrow-scroll.png`, `17×52.5px`).
3. **London Team Members Grid (`.team-members`, `margin: 150px 0`, tablet `100px 0`, mobile `60px 0`)**:
   - Sticky left title (`4/24`, mobile `9/12`, `position: sticky; top: 70px`): `→` (`1/4`, mobile `1/9`) + `Meet our l<i>o</i>nd<i>o</i>n team` (`3/4`, mobile `8/9`).
   - 2-column member grid (`17/24 offset-3/24`, mobile `10/12 offset-2/12`): 9 members (`8/17`, odd cards `offset-1/17`, mobile `100%`; `margin-top: 125px`, tablet `80px`, mobile `30px`; first two `margin-top: 0`, mobile `40px`).
   - Each card: `1310/1770` (`135.11%`) portrait with masked hover zoom (`scale(1.05)` `.6s var(--ease)`), `1px solid #000` rule (`margin-top: 20px`, mobile `15px`), uppercase `WorkType` `.t-h4` name, triangle-bulleted roles list; links to `https://monopo.london/team/<uid>`.
4. **Black Band #1 — "We Are" Typographic Collage (`.team-weare`, `padding: 200px 0`, tablet `100px 0`, mobile `60px 0`, `#000` bg, `#fff` ink)**:
   - Centered `20/24` (`12/12` mobile) 4-line `AppearObject` display statement with inline pill cutouts (`/team/all-1.png` right, `all-2.png` right, `all-3.png` left on right-aligned line 2, `all-4.png` left on right-aligned line 3; `top: 13%; height: 74%`).
   - On mobile (`<= 767px`): inline cutouts hidden; `we-are.jpg` (`width: 80%`, `56.19%` aspect) sits behind the bottom of the text (`padding-bottom: 110px`).
   - Bottom right foot (`10/24 offset-12/24`, tablet `14/24 offset-8/24`, mobile `12/12`, `margin-top: 60px; border-top: 1px solid #fff; padding-top: 70px`, mobile `40px`): justified `[ A safe space for independent spirits. ]` (`4/10`, tablet `4/14`, mobile `8/12`) + bold editorial paragraph (`4/10 offset-1/10`, tablet `8/14 offset-2/14`, mobile `9/12 offset-1/12`).
5. **Tokyo Founders (2011) (White `.team-section`, `margin: 200px 0`, tablet `100px 0`, mobile `60px 0`, `border-top: 1px solid #000; padding-top: 75px`)**:
   - Eyebrow `▸ 2011` (`2/24`), title `F<i>O</i>UNDED IN T<i>O</i>KY<i>O</i> BY YOSH<i>I</i> & SHUN` (`10/24`, tablet `12/24`, `margin-bottom: 110px`, mobile `30px`), names (`4/10`, tablet `5/12`, mobile `6/12`) + bold story (`5/10 offset-1/10`, tablet `7/12`, mobile `11/12 offset-1/12`), and photo `tokyo-founders.jpg` (`10/24 offset-2/24`, mobile `12/12`).
6. **London Founders (2019) (White `.team-section`)**:
   - Eyebrow `▸ 2019`, title `L<i>O</i>ND<i>O</i>N OFF<i>I</i>CE F<i>O</i>UNDED BY MÉLAN<i>I</i>E & MATT<i>I</i>JS`, names + bold story, and vertical arch portrait `london-founders.jpg` (`7/24 offset-4/24`, mobile `12/12`).
7. **Black Band #2 — Global Network & Scroll-Scrubbed `TeamCircles` (`.team-network`, `padding: 100px 0 170px`, tablet `80px 0 100px`, mobile `60px 0`)**:
   - Centered `8/24` (`12/12` mobile) square (`1:1`) `TeamCircles`: 3 concentric circular typography PNG rings (`ring-1.png`, `ring-2.png`, `ring-3.png`) + center `logo.png`, rotating on scroll (`+0.2 / -0.15 / +0.1 * (scroll - triggerTop) / 360 rad`).
   - Centered `16/24` (`24/24` tablet, `12/12` mobile) 4-column city bar (`margin-top: 60px; border-top: 1px solid #fff; padding-top: 35px`, mobile `margin-top: 40px; padding-top: 0`): London (13), Tokyo (40 + `↗ VISIT TOKYO WEBSITE`), Paris (3 + `↗ VISIT PARIS WEBSITE`), New York (2 + `↗ VISIT NYC WEBSITE`).
8. **Community Section (White `.team-section`)**:
   - Eyebrow `▸ LDN / TKY / NYC`, title `A C<i>O</i>MMUNITY OF TALENTED INDEPENDENT SP<i>I</i>R<i>I</i>TS`, intro (`3/10`, tablet `7/12`, mobile `10/12`) + 20-item bold discipline list (`5/10 offset-2/10`, tablet `4/12 offset-1/12`, mobile `11/12 offset-1/12` with `column-count: 2`), and `community.jpg` (`10/24 offset-2/24`).
9. **Studio Life Gallery (White `.team-section`)**:
   - Eyebrow `▸ STUDIO / LIFE`, title `A PEEK <i>I</i>NS<i>I</i>DE OUR SP<i>I</i>TALF<i>I</i>ELDS STUD<i>I</i>O →` (`7/24`, tablet `9/24`), and 3-slide `16:9` gallery (`14/24 offset-1/24`, mobile `12/12`) with left/right 50% hit areas, floating `10.4vw` white circular directional arrow cursor (`←` / `→`), crossfade transition, and `01 / 03` counter.
10. **Jobs & Careers (White `.team-section`)**:
    - Eyebrow `▸ JOBS`, title `WE W<i>O</i>ULD L<i>O</i>VE T<i>O</i> W<i>O</i>RK W<i>I</i>TH YOU.` (`7/24`), right (`11/24 offset-2/24`, tablet `14/24 offset-1/24`):
      - `Open applications` (`6/11`, tablet `7/14`) & `Freelance collaborators` (`4/11 offset-1/11`, tablet `6/14 offset-1/14`) with `1px solid #000` left border (`padding-left: 12px`), `WorkType` semibold `.t-h5` headings, and rich text paragraphs with bold emails (`jobs@monopo.london`, `freelance@monopo.london`).
      - `CirclesLottie` (`width: 23.22vw; margin: 80px auto 0;`, hidden mobile `<= 767px`).
11. **Shared Footer + Cookie Banner + Preloader**.

## 27. Complete `/team` motion & interaction inventory

| Element / interaction | Trigger | Exact parameters |
|---|---|---|
| Hero 3-line title entrance | `.is-ready` | Line 0/2 `translateX(-2vw) → 0`, Line 1 `translateX(2vw) → 0`, `opacity 0 → 1`, `1.2s var(--ease) .4s` |
| Hero foot entrance | `.is-ready` | `opacity 0 → 1`, `1.2s var(--ease) .4s` |
| Hero `IntroGradient` + dual rulers | `pointermove` | Blue/violet WebGL shader (`spacing: 4.27`), left cursor `y * rulerH`, right cursor `x * rulerH`, `.1` lerp |
| Sticky `→ Meet our london team` | Scroll through members grid | `position: sticky; top: 70px` |
| Member portrait hover | Non-touch pointer hover | Masked `scale(1 → 1.05)`, `.6s var(--ease)` |
| "We Are" 4-line stagger (`AppearObject`) | Scroll reaches `offsetTop - 0.8 * winH` (`once: true`) | `translateY(40px) → 0`, `opacity 0 → 1`, `1.2s var(--ease)`, delays `.1s`, `.2s`, `.3s`, `.4s` |
| `TeamCircles` concentric rotation | Scroll inside `[offsetTop - winH, offsetTop + height]` (desktop `>= 980px`, non-touch, non-reduced) | Ring 1 `rotate(+0.2 * d / 360 rad)`, Ring 2 `rotate(-0.15 * d / 360 rad)`, Ring 3 `rotate(+0.1 * d / 360 rad)`, center logo static |
| Studio `PixiGallery` + directional cursor | Left/right 50% hover & click | Crossfade `.6s/.8s`; `10.4vw` white circle `scale(0 → 1)` `.8s` in / `.3s` out, `.1` XY lerp, `/images/cursor-arrow.svg` rotated `90deg` (prev `←`) / `-90deg` (next `→`) |
| `CirclesLottie` (Jobs section) | `IntersectionObserver` | Canvas renderer playing `/services/circles-white.json` once on desktop/tablet (`display: none` mobile) |
| Footer reveal parallax | Non-touch scroll | `translate3d(0, min(0, 0.5 * (scroll - footerTop + winH - innerH)), 0)` |

## 28. `/team` local asset inventory & Next.js 16.5 contract

- **Downloaded `/team`-specific local assets** (`scripts/download-team-assets.mjs` -> `.reference/team/asset-dimensions.json`, structured in `public/team/data.json`):
  - Cutout strips: `all-1.png` (`554×169`), `all-2.png` (`1604×169`), `all-3.png` (`1166×169`), `all-4.png` (`347×169`).
  - Concentric network rings & mark: `ring-1.png`, `ring-2.png`, `ring-3.png`, `logo.png` (`1058×1058` each, transparent PNG).
  - 9 London member portraits (`public/team/members/<uid>.jpg`, `1310×1770` each + blurDataURLs).
  - Editorial & studio photography: `we-are.jpg` (`840×472`), `tokyo-founders.jpg` (`1460×980`), `london-founders.jpg` (`1032×1588`), `community.jpg` (`1460×864`), `studio-01.jpg`..`studio-03.jpg` (`2060×1158` each).
- **Next.js 16.5 contract**:
  - Route: `app/team/page.tsx` + `app/team/team.css` + modular components (`Team.tsx`, `TeamIntro.tsx`, `TeamMembers.tsx`, `TeamWeAre.tsx`, `TeamFounders.tsx`, `TeamNetwork.tsx`, `TeamCommunity.tsx`, `TeamStudio.tsx`, `TeamJobs.tsx`).
  - `app/lib/projects.ts` + `app/components/ServicesCallUs.tsx`: update `Team` navigation and `Meet the team` links to local `/team` route.

# /contact — deep extraction completed before component implementation

## 29. `/contact` reference evidence and provenance

- **Live route audited**: `https://monopo.london/contact` (Nuxt 2 static build + Prismic CMS payload `contact/payload.js` + route chunk `6d58c99.js` + `lottie-web` chunk `c052d3a.js`).
- **Captured local reference artifacts** (`.reference/contact/`):
  - `index.html` (`131,472` bytes), `payload.json` (contact copy, email, address, Google Maps link, form heading/copy, careers & freelance rich text, SEO metadata).
  - Unpacked webpack modules in `.reference/contact/modules/`: `mod-513.js` (`WordSwap`), `mod-545.css` (304-line `.c-Contact` stylesheet), `mod-577.js` (`Contact` Vue component).
  - Live Headless Chrome CDP captures & DOM measurements (`scripts/capture-contact-reference.mjs` -> `.reference/contact/measurements.json` + 12 PNG screenshots):
    - Desktop `1440×900` (non-touch): `scrollHeight = 3476px` (`2700px` 3×900vh + `776px` footer), `overflowX = 0`.
    - Tablet `768×1024` (touch): `scrollHeight = 2922px`, `overflowX = 0`.
    - Mobile `390×844` (touch): `scrollHeight = 3699px`, `overflowX = 0`.

## 30. `/contact` design tokens, fluid typography & grid

- **Surfaces & Theme Inversion**:
  - Light default surface: `#ffffff` canvas, `#000000` ink, `#000000` top header (`.contact-page .site-header { color: #000 }` with inverted black logo SVG).
  - Section 2 dark inversion (`.is-section-1` on desktop `>= 980px`): fixed full-viewport `::before` backdrop (`background: #000`) fades `opacity: 0 → 1` over `0.8s cubic-bezier(.165,.84,.44,1)`, inverting the sticky H1 and 3-stop vertical ruler from `#000` to `#fff`. On tablet/mobile (`<= 979px`), Section 2 has static `background: #000; color: #fff` while the top stacked title stays `#000` on `#fff`.
  - Muted info copy `.t-text--gray`: `opacity: 0.4`; divider rules `#7f7f7f`; form field underlines `inset 0 -1px 0 #7f7f7f` (`#fff` when focused `2px`).
- **Typography scale (Roobert)**:
  - Sticky H1 (`.contact-title`): `max(5.9895833333vw, 47px)` desktop (`86.25px` / `line-height: 0.934` = `80.56px` @ 1440), `max(10vw, 47px)` tablet/mobile (`76.8px` @ 768, `47px` @ 390), `padding-left: 15px` mobile.
  - Form / Careers headings (`.t-h5.t-h5--bold`): `max(1.5625vw, 18px)` (`22.5px` @ 1440), `font-weight: 600`, `line-height: 1.16`.
  - Labels & tertiary links (`.micro`): `max(0.6770833333vw, 12px)`, `font-weight: 800`, uppercase.
  - Inputs & textarea (`.t-input--text`, `.t-textarea`): `max(0.8333333333vw, 14px)`, `line-height: 1.75`, transparent background, bottom `box-shadow` underline (`1px` -> `2px` `#fff` on focus).

## 31. `/contact` section-by-section structure (top to bottom)

1. **Header (`Navigation compact` light variant)**:
   - Black logo (`filter: invert(1)`), black `MENU | ||` toggle, `Contact` highlighted `aria-current="page"`.
2. **Sticky Left Panel (`.contact-left`, desktop `width: 50%; position: absolute; inset: 0 auto 0 0;`, tablet/mobile `order: -1; width: 100%; padding-top: 125px`)**:
   - Sticky container (`position: sticky; top: 0; height: var(--stage-height); display: flex; align-items: center`).
   - 3-stop vertical ruler (`1/11`, tablet `2/24`, mobile `1/12`): 2 cm groups × 16 mm ticks (`margin-top: 0.9375vw`, mobile `7px`) + closing cm tick; triangle cursor slides `translateY(rulerSectionHeight * currentIndex)` over `0.8s var(--ease)` and inverts `#000 ↔ #fff` on Section 2.
   - `WordSwap` H1 (`7/11`, tablet `18/24`, mobile `7/12`):
     - Section 0 & 2: `We w<i>o</i>uld l<i>o</i>ve / t<i>o</i> hear fr<i>o</i>m / → you.`
     - Section 1: `We w<i>o</i>uld l<i>o</i>ve / t<i>o</i> w<i>o</i>rk w<i>i</i>th / → you.`
3. **Section 1 — Direct Contact & Address (`100vh` desktop, right `11/24 offset-12/24`, tablet `24/24`, mobile `12/12`)**:
   - `CirclesLottie` (`white: true` -> `/services/circles-white.json`, `width: 23.22vw`, mobile `52vw`).
   - Row 1 (`margin-top: 60px; padding-top: 15px; border-top: 1px solid #7f7f7f`): muted copy (`3/11`, mobile `7/12`) + black tertiary link `CONTACT@MONOPO.LONDON ↗` (`5/11`, mobile `12/12`).
   - Row 2: muted address (`Unit 16C, Perseverance Works / 38 Kingsland Road / E2 8DD, London / United Kingdom`) + black tertiary link `VIEW ON GOOGLE MAPS ↗`.
   - Bottom-right black scroll-down arrow (`/images/arrow-scroll-black.png`, `17×52.5px`, hidden mobile), smooth scrolls to Section 2 (`height`).
4. **Section 2 — Dark Project Inquiry Form (`100vh` desktop, `.contact-section--2`)**:
   - Header row (`row is-middle`): left-bordered `Let’s make your pr<i>o</i>ject a real<i>i</i>ty` + copy (`5/11`, mobile `12/12`) + `CirclesLottie` (`white: false` -> `/services/circles-black.json`, `width: 11.98vw`, hidden mobile).
   - 2-column form (`margin-top: 65px`, mobile `60px`):
     - Left (`5/11`, mobile `12/12`): `FIRST NAME*`, `LAST NAME *`, `EMAIL*`, `PHONE NUMBER` (`margin-bottom: 42px`).
     - Right (`5/11 offset-1/11`, mobile `12/12` `margin-top: 60px`): `YOUR MESSAGE*` full-height textarea (`200px` mobile).
   - Form footer (`margin-top: 38px`): white pill `SUBMIT →` button + status feedback (`Thank you for your message` / `Sorry, an error occured... please try again`), backed by Next.js Route Handler `POST /api/contact`.
5. **Section 3 — Careers & Freelance (`100vh` desktop, `.contact-section--3`)**:
   - Two left-bordered columns: `Open appl<i>i</i>cat<i>i</i>ons` (`6/11`, bold `jobs@monopo.london.`) and `Freelance c<i>o</i>llab<i>o</i>rat<i>o</i>rs` (`4/11 offset-1/11`, mobile `margin-top: 60px`, bold `freelance@monopo.london.`).
   - `CirclesLottie` (`white: true`, `margin-top: 80px`, mobile `60px`).
6. **Shared Footer + Cookie Banner + Preloader**.

## 32. Complete `/contact` motion & interaction inventory

| Element / interaction | Trigger | Exact parameters |
|---|---|---|
| Active section detection | Scroll across `[sectionTop - halfH, nextSectionTop - halfH]` | Updates `currentIndex` (`0`, `1`, `2`) driving `.is-section-1`, ruler cursor, and `WordSwap` |
| Page background & ink inversion | `currentIndex === 1` (desktop `>= 980px`) | Fixed `#000` `::before` `opacity 0 ↔ 1`, title color `#000 ↔ #fff`, ruler ticks `#000 ↔ #fff`, `0.8s var(--ease)` |
| 3-stop vertical ruler cursor | `currentIndex` change | `translateY((rulerH / 2) * currentIndex)`, `0.8s var(--ease)` |
| `WordSwap` headline words | `currentIndex` change | `.is-prev` `translateY(-100%) opacity: 0`, `.is-active` `translateY(0) opacity: 1`, `.is-next` `translateY(100%) opacity: 0`, `0.8s var(--ease)` |
| Wheel section snap | Non-touch wheel pause (`100ms` debounce, desktop `>= 980px`, above footer) | Smooth scroll to active section top over `0.3s` |
| Scroll down arrow | Click | Smooth scroll to `innerHeight` (`0.6s`) |
| `CirclesLottie` (3 instances) | `IntersectionObserver` | Section 1 & 3 load `/services/circles-white.json`; Section 2 loads `/services/circles-black.json` (white strokes on dark) |
| Contact form submit | Form submit | `POST /api/contact`, validates required fields, resets form & displays `"Thank you for your message"` |

## 33. `/contact` local asset inventory & Next.js 16.5 contract

- **Downloaded `/contact`-specific local assets**:
  - `public/images/arrow-scroll-black.png` (`34×105`, PNG, `1,370` bytes)
  - `public/services/circles-black.json` (`896×449`, Lottie JSON, 60fps, 103 frames, 10 layers, `20 KB`)
  - Structured CMS payload: `public/contact/data.json`
- **Next.js 16.5 contract**:
  - `app/contact/page.tsx` + `app/contact/contact.css` + `app/components/Contact.tsx` + `app/api/contact/route.ts`.
  - `CirclesLottie.tsx` extended with optional `white?: boolean` prop (default `true`).
  - `app/lib/projects.ts` and `app/components/ServicesContact.tsx` updated so `Contact` links point directly to `/contact`.

---

## 34. `/press` reference extraction (live HTML, bundles, Prismic payload & Chrome CDP)

Extracted directly from `https://monopo.london/press` on 2026-12-06:
- **Production bundles & payload**:
  - Route bundle `24fd9b3.js` (`Press` page `mod-579.js`, `PressItem` `mod-541.js`, `CircleMask` `mod-469.js`, `CollapseObject` `mod-514.js`, plus CSS modules `mod-554.css`, `mod-497.css`, `mod-493.css`, `mod-473.css`).
  - Series chunk `ada9993.js` (`PressSeries` `mod-540.js`, `CursorTrigger` `mod-450.js`, `PixiColor` `mod-458.js`, plus CSS module `mod-552.css`).
  - Prismic payload (`press/payload.js`) + Vuex news state (`press/state.js`): 49 total news articles across 4 categories (`News [13]`, `Events [5]`, `Features [25]`, `Articles [6]`), 2 featured articles, 1 three-volume series (`Designing for the future`), and press contact/media kit CTA.
- **Live Chrome CDP measurements (`scripts/capture-press-reference.mjs`)**:
  - **Desktop (`1440×900`, non-touch)**: `scrollHeight = 12066px`, `overflowX = 0`, 18 initial cards rendered (2 featured + 16 non-featured), H1 `86.25px / 80.56px`, `.c-Press-intro` `475px`, `.c-Press-featured` `1186px`, `.c-Press-content--1` `1939px`, `.c-PressSeries` `2700px` (`3 × 900vh`), `.c-Press-content--2` `1997px`, `.c-Press-contact` `851px`.
  - **Tablet (`768×1024`, touch)**: `scrollHeight = 9754px`, `overflowX = 0`, 18 initial cards.
  - **Mobile (`390×844`, touch)**: `scrollHeight = 16714px`, `overflowX = 0`, 18 initial cards, collapsible `CATEGORIES +` accordion collapsed by default.

## 35. `/press` design tokens, grid system & typography

- **Theme rhythm (dark/light alternation)**:
  - Dark `#000000` canvas (`#ffffff` ink): Header, `.press-intro`, `.press-featured`, `.press-series`, and shared `Footer`.
  - Light `#ffffff` canvas (`#000000` ink): `.press-content--1`, `.press-content--2`, `.press-content` (3-column archive), `.press-more`, and `.press-contact`.
  - Note: on live `monopo.london/press`, `PixiColor` drew `#000` rectangles on non-touch desktop while CSS only set `background: #000` below `767px`; setting `background: #000` directly on `.press-featured` and `.press-series` matches desktop & mobile 1:1 while also fixing the live touch-tablet white-on-white contrast gap.
- **24-column / 3-column / 12-column CSS Grid system**:
  - `.press-grid-24`: `display: grid; grid-template-columns: repeat(24, 1fr); gap: 30px;` (mobile `<= 767px`: `repeat(12, 1fr); gap: 6px;`).
  - `.press-grid-3`: `display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px;` (mobile `<= 767px`: `repeat(12, 1fr); gap: 50px 0;`).
  - Asymmetric band 1 (`.press-content--1`, 5 items): `span 11`, `span 13` (row 1); `span 7`, `span 10`, `span 7` (row 2).
  - Asymmetric band 2 (`.press-content--2`, 5 items): `span 7`, `span 10`, `span 7` (row 1); `span 13`, `span 11` (row 2).
  - Archive band (`.press-content`, items 10..`pageLength`): equal 3-column grid (`grid-3`), all items `span 12` on mobile.
- **Typography scale (Roobert + `WorkType` selective italic)**:
  - Intro H1 (`.press-h1`): `max(5.9895833333vw, 47px)` desktop (`86.25px` @ 1440), `line-height: 0.934`; mobile `max(12.5333333333vw, 47px)`.
  - Category links & Load More (`.press-h3`): `max(2.34375vw, 24px)` (`33.75px` @ 1440), `line-height: 1.2`; mobile `max(6.4vw, 24px)`. Small count badge `font-size: 40%; font-weight: 700; vertical-align: top; padding-top: 0.3em`.
  - Card titles & Series head (`.press-h4`): `max(1.8229166667vw, 23px)` (`26.25px` @ 1440), `line-height: 1.114`, uppercase; mobile `max(6.1333333333vw, 23px)`.
  - Series volume title (`.press-h2`): `max(3.125vw, 25px)` (`45px` @ 1440), `line-height: 1.087`, uppercase; mobile `max(6.6666666667vw, 25px)`.
  - Card header meta (`.press-text-sm`): `max(0.6770833333vw, 12px)`, `line-height: 1.23`, `font-weight: 600`, uppercase, UK dotted date `DD.MM.YYYY`.
  - Contact giant title (`.press-contact-title`): `13.5vw` (`194.4px` @ 1440), `line-height: 0.934`, uppercase flex row with inline `CirclesLottie` (`width: 18vw`) replacing the `O` in `CONTACT US`.
  - Contact description (`.press-text-lg`): `max(0.9895833333vw, 17px)`, `line-height: 1.157`, uppercase (`col-8 start-17` on desktop).
  - Contact pill links (`.press-contact-links-item`): `font-size: 5.7vw`, `padding: 2.7vw 0 2.7vw 5vw`, `border-radius: 5.8vw`; mobile `padding: 5.3vw 6vw; border-radius: 10.6vw; border: 2px solid #000`.

## 36. `/press` section-by-section structure (top to bottom)

1. **Header (`Navigation compact` dark variant)**: White logo + `MENU | ||` toggle, `Press` highlighted `aria-current="page"`.
2. **Intro & Category Filter Bar (`.press-intro`, dark `#000`)**:
   - Left (`col-13 col-sm-12`): `PRESS & NEWS` H1.
   - Right (`col-11 col-sm-12`): `CollapseObject` (`CATEGORIES +` toggle visible on mobile `<= 767px`, auto-expanded on `>= 768px`) containing a 2-column grid of 6 filter buttons with bottom `1px solid #fff` dividers:
     - `→ ALL` (default active), `SER<i>I</i>ES` (resets category and smooth-scrolls to `.press-series`), `NEWS [13]`, `EVENTS [5]`, `FEATURES [25]`, `ART<i>I</i>CLES [6]`.
3. **Featured Row (`.press-featured`, dark `#000`, `padding-bottom: 160px`, mobile `75px`)**:
   - Unfiltered (`ALL`): 2-column asymmetric `col-13` + `col-11` grid showing `FEATURED ON THE BRAND IDENTITY ‣ NKORA COFFEE` and `MONOPO NIGHT VOL.11 ‣ ‘BEACH PLEASE’`.
   - Filtered (when a category is active): 3-column `grid-3` showing the first 3 filtered items on `#000`, followed by remaining items (`3..pageLength`) in a light `grid-3` section.
4. **Asymmetric News Band 1 (`.press-content--1`, light `#fff`, items `0..5` of non-featured news)**:
   - 5 `PressItem` cards arranged `11/13` then `7/10/7`.
5. **Interactive 3D Series Showcase (`.press-series`, dark `#000`, height `3 × var(--stage-height)`)**:
   - Sticky `100vh` viewport with top bordered header (`▸ SERIES` + pill `DESIGNING FOR THE FUTURE`), right-edge 3-bar vertical pagination indicator (`width: 140px`), centered 3D perspective card deck (`perspective: 100vw`, `width: 50%` desktop `54.37%` ratio, `width: 70%` mobile `109.85%` ratio), and left-aligned sliding volume titles (`Vol 01`..`Vol 03`).
   - Hovering the card deck on pointer devices reveals the circular white `DISCOVER` custom cursor (`10.4vw`).
6. **Asymmetric News Band 2 (`.press-content--2`, light `#fff`, items `5..10`)**:
   - 5 `PressItem` cards arranged `7/10/7` then `13/11`.
7. **Archive Grid (`.press-content`, light `#fff`, items `10..pageLength`)**:
   - Equal 3-column grid (`grid-3`), initially showing 6 items (`pageLength = 16`, total 18 visible cards with featured).
8. **Load More CTA (`.press-more`, light `#fff`)**:
   - Centered `↓↓  LOAD MORE  ↓↓` button incrementing `pageLength` by `+6` per click until all articles in the current view are displayed.
9. **Press Contact & Media Kit CTA (`.press-contact`, light `#fff`, `border-top: 1px solid #000`)**:
   - Full-width `C [CirclesLottie] NTACT US` headline (`13.5vw`).
   - Right-aligned uppercase caption `[ If you're looking for a fresh perspective, don't hesitate to reach out ]`.
   - Two full-width pill CTAs with clip-path pill-to-circle hover morph (`PRESS@MONOPO.LONDON →` and `DOWNLOAD OUR PRESS KIT ↓`).
10. **Shared Footer + Cookie Banner + Preloader**.

## 37. Complete `/press` motion & interaction inventory

| Element / interaction | Trigger | Exact parameters |
|---|---|---|
| Category filter hover / active | Hover (`pointer: fine`) or `.is-active` | Left `→` icon slides `-1em -> 0`, label shifts `0 -> 1em`, `0.6s cubic-bezier(.165,.84,.44,1)` |
| Mobile `CATEGORIES +` accordion | Click (mobile `<= 767px`) | Plus icon vertical bar rotates `45deg` + fades `opacity: 0` (`0.6s`); drawer animates height `0 ↔ scrollHeight` (`0.8s`) |
| `Series` quick-jump button | Click | Resets active category to `ALL` and smooth-scrolls via Lenis to `.press-series` (`0.8s`) |
| `PressItem` `CircleMask` hover reveal | Pointer enter / move / leave (`pointer: fine`) | 2D DPR-scaled `<canvas>` renders `imageReveal` masked by `destination-in` circle (`radius = 60 * smoothScale`, velocity scale `1 + max(|dx|,|dy|)/100`, cursor lerp `0.1`, leave scale eases `-> 0` over `0.6s`) |
| `PressSeries` 3D card stack | Scroll through `[offsetTop - H, offsetTop + 2H]` | Each card translates `translate3d(0, y, z)` (`z`: `0 -> 500px` desktop / `200px` mobile; `y`: `-50 -> 50px` / `-45 -> 45px`), opacity `0.5 -> 1 -> 0` |
| `PressSeries` titles & pagination | Active volume index changes | Pagination indicator scales `scaleX(0.5) -> 1` + arrow fades in (`0.8s`); titles crossfade with `±40px` vertical slide (`0.4s` exit, `0.8s` delayed `0.4s` enter) |
| `PressSeries` `DISCOVER` cursor | Pointer hover over series deck (`pointer: fine`) | `10.4vw` white circular cursor follows pointer with `0.15` lerp and scales `0 -> 1` (`0.8s`) |
| `LOAD MORE` pagination | Click | Appends `+6` articles (`pageLength = min(pageLength + 6, list.length)`) |
| Contact pill links hover | Hover (`pointer: fine`) | Outer & inner `clip-path: inset(...)` morphs full pill into right-edge `10.69vw` circle around icon (`0.6s cubic-bezier(.165,.84,.44,1)`) |
| `CirclesLottie` in `C○NTACT US` | `IntersectionObserver` | `/services/circles-white.json` (black strokes on `#fff` canvas) |

## 38. `/press` local asset inventory & Next.js 16.5 contract

- **Downloaded `/press`-specific local assets (`scripts/download-press-assets.mjs`)**:
  - `public/press/news/<id>-main.{jpg,png}` & `<id>-reveal.{jpg,png}`: 98 retina images (`1424×1780`, exact 4:5 ratio, 0 dimension mismatches) covering all 49 articles.
  - `public/press/series/s1-vol0{1,2,3}-desktop.{jpg,png}` (`1464×796`) & `-mobile.{jpg,png}` (`670×736`): 6 retina series images.
  - Structured CMS payload: `public/press/data.json`.
- **Next.js 16.5 contract**:
  - `app/press/page.tsx` + `app/press/press.css` + `app/components/Press.tsx`, `app/components/PressItem.tsx`, `app/components/PressSeries.tsx`.
  - `app/lib/projects.ts` updated so `Press & News` navigation link points to `/press`.
  - Uses `next/image` with exact intrinsic dimensions, `preload` for above-the-fold featured images, and `loading="eager"` on responsive/stacked series images so zero images report `naturalWidth === 0`.

---

## 39. `/policy` reference extraction (live HTML, bundle, Prismic payload & Chrome CDP)

Extracted directly from `https://monopo.london/policy` on 2026-12-06:
- **Production bundle & payload**:
  - Route chunk `4a6a338.js` (`Policy` page `mod-578.js`, `IntroGradient` `mod-455.js`, plus CSS modules `mod-547.css` and `mod-461.css`) and `policy/payload.js` (`cookie_policy` Prismic document with 25 rich-text blocks).
- **Live Chrome CDP measurements (`scripts/capture-policy-reference.mjs`)**:
  - **Desktop (`1440×900`, non-touch)**: `scrollHeight = 6189px` (`5413px` main + `776px` footer), `overflowX = 0`, H1 `86.25px / 80.56px`, H3 `26.25px / 29.24px`, H4 `22.5px / 26.1px` bold uppercase, P `26.25px / 35px`.
  - **Tablet (`768×1024`, touch)**: `scrollHeight = 6873px`, `overflowX = 0`, H1 `47px`, H3 `23px`, H4 `18px`, P `23px / 30.67px`.
  - **Mobile (`390×844`, touch)**: `scrollHeight = 6897px`, `overflowX = 0`, H1 `48.88px`, H3 `23.92px`, H4 `18.72px`, P `18px / 24px`.

## 40. `/policy` design tokens, layout & typography

- **Theme**: Full dark `#000000` canvas with `#ffffff` ink throughout (Header, IntroGradient Hero, Rich Text Policy Body, Footer).
- **WebGL Hero Gradient (`IntroGradient`, `ruler={false}`)**:
  - Uses the warm `#CF0F02` / `#FFBB4D` / `#65D7E1` / `#017FF7` shader preset (`colorSize: 0.75`, `colorSpacing: 0.52`, `colorRotation: -0.381592653589793`, `colorSpread: 4.52`, `displacement: 4.66`, `seed: -0.06`, `zoom: 0.72`, `spacing: 4.27`) with pointer-reactive force/seed warping on non-touch devices.
- **24-column / 18-column / 12-column Grid**:
  - Hero & content column span `col-18 start-2` (`18/24` starting at column 2 on desktop/tablet, `12/12` full width on mobile `<= 767px`).
  - Subtitle sits inside a nested `grid-18` (`col-14` desktop/tablet, `col-sm-12` mobile) beneath a `1px solid #fff` hairline rule (`margin-top: 135px; padding-top: 40px`; mobile `margin-top: 75px`).
- **Typography scale (Roobert)**:
  - H1: `max(5.9895833333vw, 47px)` desktop, `max(12.5333333333vw, 47px)` mobile, `line-height: 0.934`.
  - Subtitle H2: `max(3.125vw, 25px)` desktop, `max(6.6666666667vw, 25px)` mobile, `line-height: 1.087`.
  - Policy H3 (`PRIVACY POLICY FOR MONOPO LONDON`): `max(1.8229166667vw, 23px)` desktop, `max(6.1333333333vw, 23px)` mobile, `line-height: 1.114`, uppercase, `border-bottom: 1px solid #fff; padding-bottom: 24px; margin-top: 80px`.
  - Policy H4 (`WHAT ARE COOKIES`, `CONSENT`, etc.): `max(1.5625vw, 18px)` desktop, `max(4.8vw, 18px)` mobile, `line-height: 1.16`, `font-weight: 700`, uppercase, `margin-top: 50px` (`0` on `:first-child`).
  - Policy P: inherits `max(1.8229166667vw, 23px)` desktop/tablet (`18px` mobile), `line-height: 1.3333333333`, `text-transform: none`, `margin-top: 50px`, preserving Prismic `\n` line breaks as `<br />`.
  - Links (`contact@monopo.london →`): `font-weight: 400; text-decoration: underline` (`none` on hover).

## 41. `/policy` section-by-section structure & motion inventory

1. **Header (`Navigation compact` dark variant)**: White logo + `MENU | ||` toggle.
2. **Hero (`IntroGradient`, `ruler={false}`)**: Pointer-reactive WebGL gradient backdrop, `COOKIE POLICY FOR MONOPO LONDON` H1, hairline rule, and `This is the Cookie Policy for monopo london, accessible from monopo.london` H2 subtitle.
3. **Policy Rich Text Body (`.policy-content`)**: 25 structured blocks covering Cookie Policy (`What Are Cookies`, `How We Use Cookies`, `Disabling Cookies`, `Forms related cookies`, `More Information`, `mailto:contact@monopo.london`) and Privacy Policy (`Privacy Policy for MONOPO LONDON`, `Consent`, `Cookies and Web Beacons`, `Advertising Partners Privacy Policies`, `GDPR Data Protection Rights`).
4. **Shared Footer + Cookie Banner + Preloader** (with Footer `Privacy policy` link updated to internal `/policy` route and `aria-current="page"`).

## 42. `/policy` local asset inventory & Next.js 16.5 contract

- **Local assets**: Zero external image dependencies; uses structured `public/policy/data.json` + existing shared WebGL shader (`app/lib/gradient.ts`) and `IntroGradient` component.
- **Next.js 16.5 contract**:
  - `app/policy/page.tsx` + `app/policy/policy.css` + `app/components/Policy.tsx`.
  - `app/components/Footer.tsx` updated so `Privacy policy` routes internally to `/policy`.

---

## 43. Global WebGL route transition (`AppTransition`) & unified `CircleBrush` audit

Extracted directly from `monopo.london`'s shared app bundle (`aaa3fb1.js` `mod-182.js` + `mod-324.css`) and `PixiImage` / `CircleMask` (`mod-447.js` / `mod-469.js`) across all routes:
- **Global WebGL Route Transition (`app/components/RouteTransition.tsx` mounted in `app/layout.tsx`)**:
  - Fullscreen fixed WebGL overlay (`.app-transition`, `z-index: 9999`) running the exact `monopo-gradient` shader with `color1: "#9A4D33"`, `color2: "#FEA900"`, `color3: "#FEA900"`, `color4: "#9BC99B"`, `colorSpacing: 0.52`, `colorRotation: -0.381592653589793`, `colorSpread: 4.52`, `colorOffset: [-0.7741174697875977, -0.20644775390624992]`, `transformPosition: [-0.2816110610961914, -0.43914794921875]`, `zoom: 0.72`, `spacing: 4.27`.
  - Intercepts internal `<a href="/...">` navigations (skipping modifier keys, external origins, `target="_blank"`, `download`, `mailto:`, `tel:`, and hash-only links), prefetches the destination route, animates `colorSize: 0 -> 1` with randomized `displacement` (`1..5`) and `seed` (`-0.3..-0.1`) over `800ms`, yields background Home WebGL rendering via `monopo:transition`, navigates and scrolls to top at `800ms`, then animates `colorSize: 1 -> 0` over `800ms` once the destination route renders.
- **Unified `CircleBrush` Hover Reveal (`app/components/CircleBrush.tsx`)**:
  - Standardized across every section on `monopo.london` that uses `PixiImage use-brush` / `CircleMask`:
    - `/work`: all 35 staggered project cards + Collections carousel (`INTEGRATED CAMPAIGNS`, etc.) via `WorkCard.tsx`.
    - `/services`: `Recent work` cards via `ServicesWorks.tsx`.
    - `/press`: all 49 press/news cards via `PressItem.tsx`.
    - `/work/[slug]`: all 81 case study reveal images across 23 studies via `ProjectMedia.tsx` (`RevealImage`).
  - Uses exact `60 * smoothScale` circular `destination-in` mask, `0.1` cursor lerp, `1 + max(|dx|,|dy|) / 100` velocity scaling, `600ms` quartic collapse on leave, exact `object-fit: cover` draw geometry, and eager `IntersectionObserver` image preloading.
- **Hybrid Touchscreen Laptop Fix (`app/lib/device.ts`)**:
  - Replaced `navigator.maxTouchPoints > 0` / `'ontouchstart' in document.documentElement` checks across all pages with `isTouchOnlyDevice()` (`(pointer: coarse) && !(pointer: fine)`), ensuring Windows/macOS touchscreen laptops with a mouse/trackpad get full hover brush reveals, custom cursors, Pixi displacement, and pointer-reactive WebGL gradients while phones/tablets stay in touch mode.

---

## 44. Global Scroll-Linked Animation Engine (`ScrollEffects`) across all pages

- **Global Engine (`app/components/ScrollEffects.tsx` mounted in `app/layout.tsx`)**:
  - **Continuous Scroll-Scrubbed Inner Image Parallax**: Tracks normalized viewport progress `[-1, +1]` per visible media frame across `/work`, `/work/[slug]`, `/services`, `/team`, and `/press`, smoothly translating each inner cover photo `±5.5%` inside a `scale(1.12)` `overflow: hidden` frame (`--scroll-parallax-y`, `--scroll-parallax-scale`), synced 1:1 with `CircleBrush` via `dataset.parallaxY` & `dataset.parallaxScale` so hover reveal masks never drift from the underlying photo.
  - **Scroll-Velocity Bulge/Pinch Warp**: Replicates live `PixiApp` (`mod-183`) scroll velocity physics (`0.1` lerp toward `clamp(|delta| / 140, 0, 0.3)` + signed velocity tilt), warping visible media containers organically while scrolling and cleanly relaxing to `transform: ''` at rest (zero idle RAF when stationary).
  - **Continuous Horizontal & Ruler Scrubs**:
    - `/` (`ProjectShowcase` in `app/lib/scene.ts`): Vertical ruler marker continuously scrubs across measured `ruler.offsetHeight` alongside the 4-project image deck and WebGL `BulgePinchFilter`.
    - `/contact` (`Contact.tsx`): Vertical 3-stop ruler cursor scrubs continuously with scroll progress across sections 1–3.
    - `/team` (`ScrollEffects.tsx` + `Team.tsx`): `WE ARE A COLLECTIVE OF CREATIVE MINDS` display lines scrub horizontally in alternating directions (`±48px` passing through `0` at center), alongside `TeamCircles` concentric ring rotation.
    - `/services` (`Services.tsx`): `CitiesParallax` bands scrub horizontally (`-0.2 × delta`).
    - `/work` (`Work.tsx`): Even-column project cards scrub vertically (`-0.1 × scroll`), re-synced immediately on category filter changes.
    - `/press` (`PressSeries.tsx`): Sticky `3 × 100vh` 3D perspective card deck scrubs `translate3d(0, y, z)` and `opacity` directly to scroll.
