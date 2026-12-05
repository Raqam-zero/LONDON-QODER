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
