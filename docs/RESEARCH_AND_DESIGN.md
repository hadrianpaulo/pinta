# Pinta: Cultural Research and Design System

*Pinta* means *paint* in Filipino. I built this system around Philippine pigments, warm light, and breathable layouts that don't depend on heavy frameworks.

---

## 1. Architectural and Material Heritage

National Artists Leandro V. Locsin and Francisco "Bobby" Mañosa shaped Modern Filipino architecture. Their work blends two local building styles into Tropical Modernism:

| Reference | Historical Function | Translation in Pinta |
| :--- | :--- | :--- |
| **Bahay Kubo** *(Austronesian vernacular)* | Raised stilt frame (*silong*), steep *nipa* or *cogon* roof, bamboo slat floor (*sahig*), *tukod* awning windows. | Open whitespace, single-axis flow, flat DOM trees, and a `4px` spacing grid. |
| **Bahay na Bato** *(arquitectura mestiza)* | *Adobe* stone base, overhanging *volada*, *media agua* awnings, *ventanilla* vents, *persiana* louvers, and pierced *calado* transoms. | Layered surfaces (`bato`, `machuca`, `capiz`), top pigment `.lintel` bars, and expandable sections (`<pt-accordion>`, `<pt-media>`). |
| **Kapis / Capiz** (*Placuna placenta*) | Small square translucent shell panes set in thin wooden frames (*palillos*). | Warm surface layers (`--pt-bg` *Apog* to `--pt-surface` *Capiz*) with zero blur and CSS square lattice placeholders. |
| **Solihiya** *(from Spanish celosía)* | Open hexagonal or octagonal *yantok* (rattan) cane weave that lets air through furniture. | Scannable `<pt-accordion>` rows that hide detail until a user opens them. |
| **Machuca Tiles** (*baldosas mosaicos*) | Hand-pressed hydraulic cement tiles started in San Miguel, Manila by Don José "Pepe" Machuca y Romero (1903). | Double-inset frame card (`variant="machuca"`) and stamped button press shadow (`--pt-press-shadow`). |
| **Barong Calado** | *Piña* or *jusi* openwork embroidery that forms patterns by removing threads. | Low-byte CSS, zero blur, and zero web fonts. |
| **Hardwoods** (*Kamagong*, aged *Narra*) | *Kamagong* (*Diospyros blancoi*) dark ebony timber and aged *Narra* (*Pterocarpus indicus*) warm brown wood. | Dark-mode canvas (`#161210` *Kamagong*) and dark text ink (`#231A14`). |

---

## 2. Regional Dye and Textile Heritage

Philippine craft traditions use clear geometric symmetry across Luzon, Visayas, and Mindanao:

- **Luzon:** Ilocos and Abra weavers make *inabel* cotton cloth, including *binakol* optical patterns. *Tayum* (*Indigofera tinctoria*) gives indigo dye, and volcanic *adobe* comes from Rizal, Bulacan, and Laguna.
- **Visayas:** Panay and Negros produce *kapis* (*Placuna placenta*) shell craft. *Dulaw* (*Curcuma longa*, Tagalog *luyang dilaw*) gives turmeric ochre, and Aklan weaves *piña* cloth.
- **Mindanao:** T'boli weavers in Lake Sebu use *loko* (*Morinda citrifolia* root bark) for red and *k'nalum* (*Diospyros* leaves) for dark dye. Yakan weavers in Basilan and Zamboanga weave *tennun* diagonal patterns.

### Ethical Guardrail

In T'boli culture, *t'nalak* is sacred ritual cloth tied to *Fu Dalu*. Pinta does not use sacred textile names for generic UI parts.

Accent bars use botanical pigment names: `loko`, `tayum`, `anahaw`, and `dulaw`. Dividers use geometric repeats (`inabel`, `banig`, `capiz`, `calado`) masked with `--pt-border` so they adapt to every theme.

---

## 3. Tested Color Palette and Contrast

`tests/contrast.test.ts` parses and checks every color pair directly from [tokens.css](../src/tokens/tokens.css).

### `araw` (Default Daylight: *Apog* and *Capiz*)

| Token | Hex | Heritage Source | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--pt-pigment-apog` | `#FAF7F2` | *Apog* slaked mineral limewash | Canvas (`--pt-bg`) |
| `--pt-pigment-capiz` | `#F2ECE1` | *Kapis* shell pane | Surface (`--pt-surface`) |
| `--pt-pigment-narra` | `#231A14` | Aged dark-stained *Narra* or *Balayong* ink | `15.99:1` on bg, `14.53:1` on surface |
| `--pt-ink-muted` | `#57493E` | Aged rattan | `7.36:1+` on bg and surface |
| `--pt-border` | `#7E6F62` | *Adobe* tuff and *argamasa* mortar | `4.12:1` on surface (`> 3:1` UI) |
| `--pt-pigment-loko` | `#8C2626` | *Loko* (*Morinda citrifolia*) root-bark red | `8.12:1` with `#FAF7F2` |
| `--pt-pigment-tayum` | `#1D3B60` | *Tayum* (*Indigofera tinctoria*) indigo | `10.64:1` with `#FAF7F2` |
| `--pt-pigment-anahaw` | `#1B5E3A` | *Anahaw* palm leaf green | Accent lintel and success family |
| `--pt-pigment-dulaw` | `#7A4B00` | *Dulaw* or *luyang dilaw* turmeric ochre | Accent lintel and warning family |

### `gabi` (Dark Mode: *Kamagong*) and `tirik` (Outdoor Sunlight AAA)

- **`gabi`:** `#161210` *Kamagong* canvas, `#EBE3D7` softened off-white ink (`14.5:1` WCAG AAA, `Lc -89.7` APCA, `0.012em` tracking to reduce halation), `#F49E92` coral-loko primary (`Lc 62.9` APCA), and `#F0B94E` focus ring (`10.42:1`).
- **`tirik`** (*tirik ang araw*, high-noon sun): `#FFFDF9` canvas, `#0F0A07` ink (`19.38:1`), `2px` `#3B3028` borders (`12.61:1`), and `3px` `#0F294A` focus ring.
- **OS high-contrast:** Separate `@media (prefers-contrast: more)` blocks handle light and dark modes independently.

---

## 4. Low-Power and Slow-Network Architecture

- **System fonts only:** Pinta uses `--pt-font-display`, `--pt-font-sans`, and `--pt-font-mono` with zero font downloads.
- **Cross-browser Lite mode (*Tipid Data*):** Inherited CSS custom properties on `[data-power="lite"]` and `[data-power="standard"]` avoid `:host-context()` for Chrome, Safari, and Firefox support.
- **Separate motion and data controls:** `prefers-reduced-motion: reduce` stops animation without blocking images on fast connections.
- **Component inventory (31 modules):**
  - Layout and navigation: `<pt-breadcrumbs>`, `<pt-card>` (opt-in `lazy`), `<pt-menu>` (`<pt-menu-item>`), `<pt-navbar>`, `<pt-pagination>`, `<pt-tabs>` (`<pt-tab>`, `<pt-tab-panel>`), and `<pt-weave-divider>`.
  - Forms: `<pt-button>`, `<pt-checkbox>`, `<pt-chip>`, `<pt-combobox>`, `<pt-date-input>`, `<pt-input>`, `<pt-otp-input>`, `<pt-radio-group>` (`<pt-radio>`), `<pt-select>`, `<pt-switch>`, and `<pt-textarea>`.
  - Feedback and overlays: `<pt-alert>`, `<pt-dialog>`, `<pt-drawer>`, `<pt-network-banner>`, `<pt-progress>`, `<pt-skeleton>`, `<pt-toast>`, and `<pt-tooltip>`.
  - Data and media: `<pt-accordion>` (`<pt-accordion-item>`), `<pt-avatar>`, `<pt-badge>`, `<pt-media>`, and `<pt-table>`.
