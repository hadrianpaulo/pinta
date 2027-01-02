# Pinta: Cultural Research and Design System

*Pinta* (from Spanish *pintar*) refers to painting or painted color in Filipino (*pintura* is the everyday noun for paint). I built this system around Philippine pigments, warm light, and breathable layouts that stay light without heavy frameworks.

---

## 1. Architectural and Material Heritage

National Artists Leandro V. Locsin and Francisco "Bobby" Mañosa shaped Modern Filipino architecture in distinct ways. Locsin created monumental Brutalist concrete forms that echoed the floating volume of the *bahay kubo*. Mañosa championed Neo-Vernacular design with indigenous organic materials, drawing from *bahay kubo*, *bahay na bato*, and regional sources such as Cordillera rice terraces.

Pinta's current card and surface metaphors draw primarily from lowland urban *bahay na bato* and early-20th-century Manila craft, paired with *bahay kubo* layout rhythm:

| Reference | Historical Function | Translation in Pinta |
| :--- | :--- | :--- |
| **Bahay Kubo** *(Austronesian vernacular)* | Vertical stilt posts (*haligi*) framing an open shaded understory (*silong*), steep *nipa* or *cogon* roof, bamboo slat floor (*sahig*), and awning windows propped open with *tukod* rods. | Open whitespace, single-axis flow, flat DOM trees, and a `4px` spacing grid. |
| **Bahay na Bato** *(arquitectura mestiza)* | *Adobe* (volcanic tuff) stone base, overhanging *volada*, *media agua* awnings, low *ventanilla* windows with balusters (*barandillas*) and sliding shutters, *persiana* louvers, and pierced wooden *calado* transoms. | Layered surfaces (`bato`, `machuca`, `capiz`), top pigment `.lintel` bars, and expandable sections (`<pt-accordion>`, `<pt-media>`). |
| **Kapis / Capiz** (*Placuna placenta*) | Small square translucent shell panes set in thin wooden frames (*palillos*). | Warm surface layers (`--pt-bg` *Apog* to `--pt-surface` *Capiz*) with zero blur and CSS square lattice placeholders. |
| **Solihiya** *(from Spanish celosía)* | Six-strand hexagonal *yantok* (rattan) cane webbing that lets air through furniture. | Scannable `<pt-accordion>` rows that hide detail until a user opens them. |
| **Machuca Tiles** (*baldosas mosaicos*) | Hand-pressed hydraulic cement tiles started in San Miguel, Manila by Spanish colonial jurist Don José "Pepe" Machuca y Romeo (1903). *Machuca Tile Inc.* remains an active family-owned heritage brand, not an anonymous folk craft. | Double-inset frame card (`variant="machuca"`) and stamped button press shadow (`--pt-press-shadow`). |
| **Barong Calado** | *Calado* (Spanish for pierced openwork) is drawn-thread embroidery made by artisans in Lumban, Laguna and Taal, Batangas on *barong Tagalog* or *camisa* using Aklan *piña* or *jusi* (historically silk with banana or abaca fiber). It is distinct from wooden architectural *calado* transoms. | Low-byte CSS, zero blur, and zero web fonts. |
| **Hardwoods** (*Kamagong*, dark-stained *Narra*) | *Kamagong* (*Diospyros blancoi*) dark ebony timber and dark-stained *Narra* (*Pterocarpus indicus*; natural *Narra* heartwood is golden-amber to rose-red). | Dark-mode canvas (`#161210` *Kamagong*) and dark text ink (`#231A14`). |

---

## 2. Regional Dye, Textile, and Mat Heritage

Philippine craft traditions use clear geometric symmetry across Luzon, Visayas, and Mindanao:

- **Luzon:** Lowland **Ilocano** and Indigenous **Itneg / Tingguian** weavers of Abra make *inabel* cotton cloth. This includes *binakol* optical patterns, historically woven to ward off spirits. *Tayum* (*Indigofera tinctoria*, Tagalog *nila*) gives indigo dye across Luzon, Visayas, and parts of Mindanao. Cavite and Bataan produce *kapis* shell craft, and volcanic *adobe* (tuff) comes from Rizal, Bulacan, and Laguna.
- **Visayas:** **Panay (especially Capiz)** and Negros produce *kapis* (*Placuna placenta*) shell craft (*Capiz* is the Hispanicized name tied to *kapis*; *kapid* appears in legend). *Dulaw* (*Curcuma longa*, Tagalog *luyang dilaw*, Hiligaynon *kalawag*, Ilocano *kunig*) supplies turmeric pigment across Visayas and Mindanao. Aklan weaves *piña* cloth, and **Basey, Samar** *paraglaras* weavers craft *tikog* *banig* mats alongside *buri* and *pandan* traditions in Romblon, Bohol, and Luzon.
- **Mindanao:** T'boli weavers in Lake Sebu use *loko* (*Morinda citrifolia* roots and inner bark) for red dye. They use *k'nalum* (*Diospyros* leaves, bark, or fruits) for dark dye in *t'nalak*. Yakan weavers from **Basilan** (and a hub in Zamboanga City) weave *tennun* ("woven cloth"). Common motifs include *bunga-sama*, *seputangan*, and *sinalu'an*. **Sama / Sama-Bajau** weavers in Laminusa (Siasi, Sulu) and Tawi-Tawi weave *tepo* mats, and **Maranao** artisans in Lanao weave *sesed* mats.

### Ethical Guardrail

In T'boli culture, *t'nalak* is sacred ritual cloth tied to *Fu Dalu*. Its red dye name, `loko`, is also a T'boli cultural term and collides with everyday Filipino *loko* (meaning crazy or fool).

For SemVer compatibility in `v1.x`, Pinta keeps `--pt-pigment-loko` and `accent="loko"` working with explicit T'boli attribution. Pinta also adds **`--pt-pigment-sibukaw`** and **`accent="sibukaw"`** (*Biancaea sappan*, sappanwood red) as the recommended secular Philippine red dye alias. Unless guided by T'boli cultural bearers, `loko` is slated for deprecation in `v2.0`.

Divider patterns (`inabel`, `banig`, `capiz`, `calado`) use abstract geometric repeats masked with `--pt-border`, not specific sacred or proprietary motifs.

---

## 3. Tested Color Palette and Contrast

`tests/contrast.test.ts` parses and checks every color pair directly from [tokens.css](../src/tokens/tokens.css).

### `araw` (Default Daylight: *Apog* and *Capiz*)

| Token | Hex | Heritage Source | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--pt-pigment-apog` | `#FAF7F2` | *Apog* slaked mineral limewash | Canvas (`--pt-bg`) |
| `--pt-pigment-capiz` | `#F2ECE1` | *Kapis* shell pane | Surface (`--pt-surface`) |
| `--pt-pigment-narra` | `#231A14` | Dark-stained *Narra* (*Pterocarpus indicus*) ink | `15.99:1` on bg, `14.53:1` on surface |
| `--pt-ink-muted` | `#57493E` | Aged rattan | `7.36:1+` on bg and surface |
| `--pt-border` | `#7E6F62` | *Adobe* (volcanic tuff) and *argamasa* mortar | `4.12:1` on surface (`> 3:1` UI) |
| `--pt-pigment-sibukaw` | `#8C2626` | *Sibukaw* (*Biancaea sappan*) sappanwood red (secular alias) | `8.12:1` with `#FAF7F2` |
| `--pt-pigment-loko` | `#8C2626` | *Loko* (*Morinda citrifolia*) T'boli root dye (v1.x compat) | `8.12:1` with `#FAF7F2` |
| `--pt-pigment-tayum` | `#1D3B60` | *Tayum* (*Indigofera tinctoria*) indigo | `10.64:1` with `#FAF7F2` |
| `--pt-pigment-anahaw` | `#1B5E3A` | *Anahaw* (*Saribus rotundifolius*) palm green | Accent lintel and success family |
| `--pt-pigment-dulaw` | `#7A4B00` | *Dulaw* (*Curcuma longa*), WCAG-darkened turmeric ochre | Accent lintel and warning family |

### `gabi` (Dark Mode: *Kamagong*) and `tirik` (Outdoor Sunlight AAA)

- **`gabi`:** Uses `#161210` *Kamagong* canvas and `#EBE3D7` ink (`14.63:1` WCAG AAA, `Lc -89.7` APCA, `0.012em` tracking). Muted text `#DDD3C8` keeps `12.61:1` (`Lc -80.1`). Borders use `#918275` (`5.01:1`). Primary `#C2463C` (*Sibukaw*) pairs with `#FAF7F2` (`4.64:1`, `Lc -73.8`). Secondary `#4573AB` (*Tayum*) pairs with `#FAF7F2` (`4.58:1`, `Lc -74.1`). Focus ring uses `#F0B94E`.
- **`tirik`** (*tirik ang araw*, high-noon sun): `#FFFDF9` canvas, `#0F0A07` ink (`19.38:1`), `2px` `#3B3028` borders (`12.61:1`), and `3px` `#0F294A` focus ring.
- **OS high-contrast:** Separate `@media (prefers-contrast: more)` blocks handle light and dark modes independently.

---

## 4. Low-Power and Slow-Network Architecture

- **System fonts only:** Pinta uses `--pt-font-display`, `--pt-font-sans`, and `--pt-font-mono` with zero font downloads.
- **Cross-browser Lite mode (*Tipid Data*):** Inherited CSS custom properties on `[data-power="lite"]` and `[data-power="standard"]` avoid `:host-context()` for Chrome, Safari, and Firefox support.
- **Separate motion and data controls:** `prefers-reduced-motion: reduce` stops animation without blocking images on fast connections.
- **Component inventory (40 modules, 48 tags):**
  - Layout and navigation: `<pt-breadcrumbs>`, `<pt-card>` (opt-in `lazy`), `<pt-menu>` (`<pt-menu-item>`), `<pt-navbar>`, `<pt-pagination>`, `<pt-segmented>`, `<pt-tabs>` (`<pt-tab>`, `<pt-tab-panel>`), `<pt-timeline>` (`<pt-timeline-item>`), and `<pt-weave-divider>`.
  - Forms: `<pt-button>`, `<pt-checkbox>`, `<pt-chip>`, `<pt-combobox>`, `<pt-date-input>`, `<pt-file-input>`, `<pt-input>`, `<pt-otp-input>`, `<pt-radio-group>` (`<pt-radio>`), `<pt-select>`, `<pt-switch>`, `<pt-textarea>`, and `<pt-tile-group>` (`<pt-tile>`).
  - Feedback and overlays: `<pt-alert>`, `<pt-dialog>`, `<pt-drawer>`, `<pt-network-banner>`, `<pt-progress>`, `<pt-skeleton>`, `<pt-toast>` (`<pt-toast-group>`), and `<pt-tooltip>`.
  - Data and media: `<pt-accordion>` (`<pt-accordion-item>`), `<pt-avatar>`, `<pt-badge>`, `<pt-bar-chart>`, `<pt-code-block>`, `<pt-media>`, `<pt-stat>`, `<pt-table>`, `<pt-tallman>`, and `<pt-theme-toggle>`.

---

## 5. Medical and Pharmaceutical Theme Suite (`medical.css`)

Pinta ships an opt-in clinical theme suite in [medical.css](../src/tokens/medical.css) (`pinta-ui/medical.css`, also imported by `pinta.css`) for clinics, pharmacies, and health apps. Set `data-family="medical"` on `<html>` or call `setThemeFamily('medical')` to opt in.

### Cultural Grounding (RA 8423)

NIRPROMP (founded 1974) validated and standardized *Lagundi* and *Sambong* prior to Republic Act 8423 (TAMA of 1997). DOH and PITAHC endorse ten studied plants. UP Manila NIH-IHM (established 2007) continues that work.

- **`--pt-pigment-sambong` (`#0B5D66`):** Clinical teal inspired by *Sambong* (*Blumea balsamifera*).
- **`--pt-pigment-lagundi` (`#28467A`):** Clinical slate-blue inspired by *Lagundi* (*Vitex negundo*).

### Theme Names and Regional Language Notes

- **`lunas`** (default medical daylight): Tagalog and Hiligaynon for remedy or cure (also *Lunasia amara*). `lunas` also means smooth bamboo (Cebuano) or boat keel (Cebuano and Waray). *Tambal* means medicine; Ilocano uses *agas*. Uses neutral porcelain (`#F4F7F8`) so pill and lesion photos do not shift color.
- **`bantay`** (night-shift slate dark): Watch, guard, or hospital caregiver in Tagalog, Cebuano, Hiligaynon, and Waray. It means "mountain" in Ilocano, and "Watch out!" when used alone as an exclamation.
- **`linaw`** (AAA clinical clarity): Clarity in Tagalog. In Cebuano, Hiligaynon, and Waray, it means calm water or lagoon (*tin-aw* means clear). Ilocano uses *nalawag* or *talna*. Uses `2px` borders, `3px` focus rings, and zero shadows.

### Clinical Safety Guardrail

Red causes alarm fatigue when used on routine buttons. In `lunas`, `bantay`, and `linaw`, primary controls use *Sambong* teal (`G > R && B > R`, enforced in `tests/contrast.test.ts`), and red (`--pt-danger-*`) is strictly reserved for severe drug allergies, contraindications, and safety stops.
