# Eye Comfort and Typography Research

I built Pinta's color and typography defaults around peer-reviewed visual ergonomics and UX research. Here's what the studies show and how Pinta applies them in [tokens.css](../src/tokens/tokens.css) and [pinta.css](../src/tokens/pinta.css).

## 1. Positive Polarity and Warm Off-White (`araw`)

Piepenbrock, Mayr, and Buchner (2013, 2014) found that people read faster and catch more proofreading errors with dark text on a light background. A brighter screen constricts the pupil, which increases depth of field and sharpens the retinal image.

That advantage grows stronger at small font sizes and for readers with astigmatism. At the same time, pure `#000000` ink on pure `#FFFFFF` creates harsh screen glare during long sessions.

- **How Pinta applies this:** `araw` is the default theme. It uses warm *Apog* limewash (`#FAF7F2`) instead of pure white, paired with dark-stained *Narra* ink (`#231A14`) instead of pure black.

## 2. Halation Control in Dark Mode (`gabi`)

In dim rooms, dark mode cuts overall glare, yet pure `#FFFFFF` text on `#000000` triggers **halation**. Bright pixels bleed outward into the dark canvas, making letters look fuzzy or doubled for people with astigmatism.

- **Lifted background:** `gabi` uses `#161210` (*Kamagong* dark timber) instead of `#000000`.
- **Softened foreground:** `gabi` uses `#EBE3D7` warm off-white instead of pure white, keeping strong APCA perceptual contrast (`Lc -89.7`) while cutting glare.
- **Optical tracking:** Light strokes bloom slightly outward on dark backgrounds. `gabi` sets `--pt-tracking-body: 0.012em` to keep characters crisp and prevent crowding.

## 3. APCA Perceptual Contrast + WCAG 2.2

WCAG 2.x treats dark-on-light and light-on-dark symmetrically, so a dark-mode pair can pass 4.5:1 and still feel fatiguing. The WCAG 3 candidate **APCA (Accessible Perceptual Contrast Algorithm)** accounts for polarity, spatial frequency, and human lightness perception.

- **Automated checks:** [contrast.test.ts](../tests/contrast.test.ts) tests every theme token pair with WCAG 2.2 and APCA-W3 (`|Lc| >= 75` for body text, `>= 60` for UI).
- **Outdoor glare (`tirik`):** Bright midday sunlight washes out low-contrast grays. `tirik` raises body contrast to `19.38:1` (`Lc 104.7`), thickens borders to `2px`, and draws `3px` focus rings.

## 4. Measure, Leading, and Scanning (`.pt-prose`)

Baymard Institute UX studies show that lines past 80 characters raise content skipping by 41%. Wide lines make the eye lose its place on the return sweep. Nielsen Norman Group usability research also shows that 79% of readers scan pages instead of reading word for word.

- **Optimal line length:** `--pt-measure: 65ch` keeps paragraphs inside the 50–75 character target range.
- **Comfortable line height:** `--pt-leading-body: 1.6` sits right in the WCAG AAA / Baymard range (1.5–1.6) so lines never bleed together.
- **Reading utility:** Apply `.pt-prose` to long-form text blocks to get `65ch` measure, `1.6` line height, paragraph spacing (WCAG 1.4.12), `text-wrap: pretty`, and `text-wrap: balance` on headings.
- **Soft selection:** `.pt-app ::selection` uses `--pt-tonal-bg` and `--pt-tonal-fg` instead of jarring neon blue highlights.

## 5. Clinical and Pharmacy Ergonomics (`lunas`, `bantay`, `linaw`)

Electronic health records (EHR) and pharmacy dispensing screens add safety demands beyond general reading:

- **Neutral daylight surround (`lunas`):** Warm sepia backgrounds can shift the apparent color of pills, test strips, and skin photos. `lunas` uses neutral porcelain (`#F4F7F8`) and deep slate ink (`#122026`).
- **Night-shift slate (`bantay`):** Hospital and pharmacy night rounds happen in dim rooms. `bantay` pairs soft ink (`#E6EDF0`) with slate (`#0F161A`) and `0.012em` tracking to prevent halation. Primary teal buttons stay above `4.5:1` WCAG (`4.57:1`).
- **Slashed-zero dosages (`.pt-dosage`):** Uses `--pt-font-mono` with `tabular-nums slashed-zero lining-nums`. System sans fonts often lack slashed-zero glyphs. Monospace glyph design keeps `0`, `O`, `1`, `l`, and `I` distinct in doses and batch codes.
- **Tall-Man Lettering (`.pt-tallman`):** Applies bold weight and a calm teal underline with zero horizontal padding to prevent mid-word splits like `hydrOXYzine`. Pair with a `.pt-sr-only` plain drug name and `aria-hidden="true"` visual spans for screen readers.
- **Outdoor vs indoor high contrast (`linaw`):** `linaw` uses `#FFFFFF` raised surfaces (`18.97:1`) for sunlit triage and low vision. Indoor clinicians should use `lunas` to avoid glare.
