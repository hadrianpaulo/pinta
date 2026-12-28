# Eye Comfort and Typography Research

I built Pinta's color and typography defaults around peer-reviewed visual ergonomics and UX research, not just aesthetic taste. Here's what the studies show and how Pinta applies them in [tokens.css](../src/tokens/tokens.css) and [pinta.css](../src/tokens/pinta.css).

## 1. Positive Polarity and Warm Off-White (`araw`)

Piepenbrock, Mayr, and Buchner (2013, 2014) found that people read faster and catch more proofreading errors with dark text on a light background. A brighter screen constricts the pupil, which increases depth of field and sharpens the retinal image.

That advantage grows stronger at small font sizes and for readers with astigmatism. At the same time, pure `#000000` ink on pure `#FFFFFF` creates harsh screen glare during long sessions.

- **How Pinta applies this:** `araw` is the default theme. It uses warm *Apog* limewash (`#FAF7F2`) instead of pure white, paired with aged *Narra* ink (`#231A14`) instead of pure black.

## 2. Halation Control in Dark Mode (`gabi`)

In dim rooms, dark mode cuts overall glare, yet pure `#FFFFFF` text on `#000000` triggers **halation**. Bright pixels bleed outward into the dark canvas, making letters look fuzzy or doubled for people with astigmatism.

- **Lifted background:** `gabi` uses `#161210` (*Kamagong* dark timber) instead of `#000000`.
- **Softened foreground:** `gabi` uses `#EBE3D7` warm off-white instead of pure white, keeping strong APCA perceptual contrast (`Lc -89`) while cutting glare.
- **Optical tracking:** Light strokes bloom slightly outward on dark backgrounds. `gabi` sets `--pt-tracking-body: 0.012em` to keep characters crisp and prevent crowding.

## 3. APCA Perceptual Contrast + WCAG 2.2

WCAG 2.x treats dark-on-light and light-on-dark symmetrically, so a dark-mode pair can pass 4.5:1 and still feel fatiguing. The WCAG 3 candidate **APCA (Accessible Perceptual Contrast Algorithm)** accounts for polarity, spatial frequency, and human lightness perception.

- **Automated checks:** [contrast.test.ts](../tests/contrast.test.ts) tests every theme token pair with WCAG 2.2 and APCA-W3 (`|Lc| >= 75` for body text, `>= 60` for UI).
- **Outdoor glare (`tirik`):** Bright midday sunlight washes out low-contrast grays. `tirik` raises body contrast to `19.38:1` (`Lc 106`), thickens borders to `2px`, and draws `3px` focus rings.

## 4. Measure, Leading, and Scanning (`.pt-prose`)

Baymard Institute UX studies show that lines past 80 characters raise content skipping by 41%. Wide lines make the eye lose its place on the return sweep. Nielsen Norman Group eye-tracking research also shows that roughly 79% of readers scan pages before reading word for word.

- **Optimal line length:** `--pt-measure: 65ch` keeps paragraphs inside the 50–75 character target range.
- **Comfortable line height:** `--pt-leading-body: 1.6` sits right in the WCAG AAA / Baymard range (1.5–1.6) so lines never bleed together.
- **Reading utility:** Apply `.pt-prose` to long-form text blocks to get `65ch` measure, `1.6` line height, paragraph spacing (WCAG 1.4.12), `text-wrap: pretty`, and `text-wrap: balance` on headings.
- **Soft selection:** `.pt-app ::selection` uses `--pt-tonal-bg` and `--pt-tonal-fg` instead of jarring neon blue highlights.
