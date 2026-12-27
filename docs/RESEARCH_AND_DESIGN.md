# Pinta — Cultural Research, UX Ideation & Design System Specification

*Pinta* (Filipino: *paint*) celebrates the warmth and honesty of Philippine pigments and surfaces—*Loko* botanical root-bark red, *Tayum* indigo, *Dulaw* turmeric ochre, *Apog* limewash, *Machuca* hand-pressed cement tiles, and sunlight diffusing through *kapis* shell panes into a breathable tropical room.

---

## 1. Architectural & Material Heritage

Modern Filipino architecture—pioneered by National Artists Leandro V. Locsin and Francisco "Bobby" Mañosa—synthesizes two distinct vernacular lineages into **Tropical Modernism**:

| Vernacular Lineage / Material | Accurate Historical Function | Digital UX & CSS Translation in Pinta |
| :--- | :--- | :--- |
| **Bahay Kubo** *(Austronesian vernacular)* | Elevated stilt frame (*silong*), steep *nipa*/*cogon* pitch, slatted breathable bamboo floor (*sahig*), propped *tukod* awning windows | Passive-cooling whitespace, single-axis reading flow, flat DOM trees, `4px` woven spacing rhythm. |
| **Bahay na Bato** *(arquitectura mestiza)* | Ground *adobe* (volcanic tuff) & *argamasa* mortar base, overhanging *volada*, *media agua* rain awnings, *ventanilla* floor vents, *persiana* louvers, pierced *calado* transoms | Vertical surface elevation (`bato` -> `machuca` -> `capiz`), flush top pigment `.lintel` bars, breathable progressive disclosures (`<pt-accordion>`, `<pt-media>`). |
| **Kapis / Capiz** (*Placuna placenta*) | Small **square** translucent shell panes set in thin wooden mullions (*palillos*) across Panay (Capiz/Iloilo), Cavite, Negros, and Bataan | Warm diffused layers (`--pt-bg` *Apog* -> `--pt-surface` *Capiz* -> `--pt-surface-raised`) with zero GPU blur and crisp square CSS lattice panes on deferred media. |
| **Solihiya** *(from Spanish celosía)* | Open hexagonal/octagonal *yantok* (rattan) cane weave on *butaka* lounge chairs and cabinets preventing mildew | Lightweight, scannable disclosure rows (`<pt-accordion>`) keeping complexity breathable until expanded. |
| **Machuca Tiles** (*baldosas mosaicos*) | Unbaked, **hand-pressed** hydraulic cement tiles pioneered in San Miguel, Manila by Don José "Pepe" Machuca y Romero (1903) | Double-inset framed feature card (`variant="machuca"`) and stamped button press depth (`--pt-press-shadow`). |
| **Barong Callado** | Traditional *piña*/*jusi* openwork embroidery creating pattern through *removing* threads ("ornament by subtraction") | Cultural ethos for Pinta's low-byte, zero-blur, zero-web-font minimalism. |
| **Hardwoods** (*Kamagong*, aged *Narra* / *Balayong*) | *Kamagong* (*Diospyros blancoi*, ebony) dark timber; *Narra* (*Pterocarpus indicus*) warm amber-red heartwood (dark when aged/stained) | Warm ebony dark-mode canvas (`#161210` *Kamagong*) and aged timber ink (`#231A14`) instead of cold `#000` or blue-slate. |

---

## 2. Regional Dye & Textile Heritage (Ethical Guardrails)

Philippine weaving traditions encode sophisticated crystallographic symmetry across Luzon, Visayas, and Mindanao:

- **Luzon**: *Inabel* (Ilokano *abel*, "to weave") handloom cotton across Ilocos and Abra—including *Binakol* optical-illusion concentric geometry—and *Tayum* (*Indigofera tinctoria*) indigo dyeing; *Adobe* volcanic tuff stone from Rizal, Bulacan, and Laguna.
- **Visayas**: *Kapis* (*Placuna placenta*) craft centers in Panay and Negros, *Dulaw* (*Curcuma longa*, Visayan/Mindanao turmeric ochre; Tagalog *luyang dilaw*—never truncated to *"luyang"*), *Banig* interlaced *pandan*/*buri*/*tikog* mat plaiting, and Aklan *piña* weaving.
- **Mindanao**: Botanical *loko* (*Morinda citrifolia* root-bark earth red) and *k'nalum* (*Diospyros* spp. leaf dye) used by T'boli dreamweavers of Lake Sebu, alongside *Yakan* *tennun* diagonal geometric precision from Basilan/Zamboanga.

### Ethical Guardrail
In T'boli heritage, *t'nalak* is sacred ritual abaca warp-ikat cloth gifted through dreams by *Fu Dalu*. Pinta **retires sacred textile names from generic UI chrome**: accent bars consistently reference botanical dye pigments (`accent="loko"`, `tayum`, `anahaw`, `dulaw`), and decorative dividers use pure geometric repeats (`inabel`, `banig`, `capiz`, `calado`) masked dynamically via `--pt-border` so they honor living communities and adapt to all themes.

---

## 3. Verified Color Palette & Contrast System

Every pair is parsed and verified directly from [tokens.css](../src/tokens/tokens.css) by `tests/contrast.test.ts`:

### `araw` (Default Warm Daylight — *Apog* & *Capiz*)
| Token | Hex | Heritage Source | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--pt-pigment-apog` | `#FAF7F2` | *Apog* slaked mineral limewash | Canvas (`--pt-bg`) |
| `--pt-pigment-capiz` | `#F2ECE1` | *Kapis* shell pane | Surface (`--pt-surface`) |
| `--pt-pigment-narra` | `#231A14` | Aged dark-stained *Narra* / *Balayong* ink | `15.99:1` on bg, `14.53:1` on surface |
| `--pt-ink-muted` | `#57493E` | Aged rattan | `7.36:1+` on bg & surface |
| `--pt-border` | `#7E6F62` | *Adobe* volcanic tuff & *argamasa* mortar | `4.12:1` on surface (`> 3:1` UI) |
| `--pt-pigment-loko` | `#8C2626` | *Loko* (*Morinda citrifolia*) root-bark red | `8.12:1` with `#FAF7F2` |
| `--pt-pigment-tayum` | `#1D3B60` | *Tayum* (*Indigofera tinctoria*) indigo | `10.64:1` with `#FAF7F2` |
| `--pt-pigment-anahaw` | `#1B5E3A` | *Anahaw* palm leaf green | Accent lintel & success family |
| `--pt-pigment-dulaw` | `#7A4B00` | *Dulaw* / *luyang dilaw* turmeric ochre | Accent lintel & warning family |

### `gabi` (Dark Mode — *Kamagong*) & `tirik` (Outdoor Sunlight AAA)
- **`gabi`**: `#161210` *Kamagong* canvas, `#F5EFE6` ink (`16.29:1`), `#E88B7D` coral-loko primary (`7.46:1`), `#F0B94E` golden focus ring (`10.42:1`).
- **`tirik`** (*tirik ang araw* — high-noon sun): `#FFFDF9` canvas, `#0F0A07` ink (`19.38:1`), `2px` `#3B3028` borders (`12.61:1`), `3px` `#0F294A` focus ring.
- **OS High-Contrast**: Separate `@media (prefers-contrast: more)` blocks for light and dark so dark-mode high-contrast users never receive a broken hybrid palette.

---

## 4. Cross-Browser Low-Power & Connectivity-Aware Architecture

- **Zero-download typography**: Calibrated system editorial serif (`--pt-font-display`) + humanist sans (`--pt-font-sans`) + tabular monospace (`--pt-font-mono`).
- **Cross-browser Lite / *Tipid Data* mode**: Driven by inherited CSS custom properties on `[data-power="lite"]` and reset on `[data-power="standard"]` (zero `:host-context()`, ensuring full support across **Chrome, Safari/iOS, and Firefox**).
- **Motion vs. Data separation**: `prefers-reduced-motion: reduce` disables motion independently via CSS without forcing *Tipid Data* image blocking on fast connections.
- **Component Inventory (13 Primitives + Sub-Elements)**: `<pt-button>`, `<pt-card>` (with opt-in `lazy` for `content-visibility: auto` on long feeds), `<pt-input>`, `<pt-switch>`, `<pt-badge>`, `<pt-tabs>`/`<pt-tab>`/`<pt-tab-panel>`, `<pt-dialog>`, `<pt-accordion>`/`<pt-accordion-item>`, `<pt-network-banner>`, `<pt-media>`, `<pt-skeleton>`, `<pt-weave-divider>` (`inabel`, `banig`, `capiz`, `calado`), `<pt-toast>`.
