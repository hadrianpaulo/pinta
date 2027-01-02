import { PintaElement, defineComponent } from '../core/base';

/** Single datum for `<pt-bar-chart>`. */
export interface PtBarChartDatum {
  label: string;
  value: number;
  display?: string;
  tone?: 'primary' | 'secondary' | 'anahaw' | 'dulaw' | 'sambong' | 'lagundi';
}

const SVG_NS = 'http://www.w3.org/2000/svg';

const TONE_MAP: Record<NonNullable<PtBarChartDatum['tone']>, string> = {
  primary: 'var(--pt-primary)',
  secondary: 'var(--pt-secondary)',
  anahaw: 'var(--pt-accent-anahaw)',
  dulaw: 'var(--pt-accent-dulaw)',
  sambong: 'var(--pt-accent-sambong)',
  lagundi: 'var(--pt-accent-lagundi)',
};

const CSS = /*css*/ `
:host{display:block}
.wrap{position:relative;margin:0;padding:0;width:100%}
.chart{display:block;width:100%;height:auto;overflow:visible}
.lbl{font-family:var(--pt-font-sans);fill:var(--pt-ink)}
.val{font-family:var(--pt-font-sans);fill:var(--pt-ink-muted);font-variant-numeric:tabular-nums}
.track{fill:var(--pt-surface-alt)}
@media (forced-colors:active){
  .track{fill:Canvas;stroke:CanvasText;stroke-width:1}
  .bar{fill:Highlight!important}
  .lbl,.val{fill:CanvasText}
}
@media print{
  .wrap{break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .bar{stroke:var(--pt-ink);stroke-width:.5}
  .track{stroke:var(--pt-ink-muted);stroke-width:.5}
}
`;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function parseDataAttr(raw: string | null): PtBarChartDatum[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PtBarChartDatum =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as PtBarChartDatum).label === 'string' &&
        typeof (item as PtBarChartDatum).value === 'number' &&
        Number.isFinite((item as PtBarChartDatum).value),
    );
  } catch {
    return [];
  }
}

/** Zero-dependency inline SVG horizontal bar chart with an accessible table mirror. */
export class PtBarChart extends PintaElement {
  static observedAttributes = ['label', 'unit', 'max', 'compact', 'show-values', 'data'];

  private _wrap: HTMLElement;
  private _svg: SVGSVGElement;
  private _caption: HTMLTableCaptionElement;
  private _tbody: HTMLTableSectionElement;
  private _thLabel: HTMLTableCellElement;
  private _thValue: HTMLTableCellElement;
  private _data: PtBarChartDatum[] = [];

  constructor() {
    super();
    this.applyStyles('pt-bar-chart', CSS);
    this.initTemplate(
      `<figure class="wrap" part="chart" role="region">` +
        `<svg class="chart" part="svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet"></svg>` +
        `<table class="sr"><caption></caption><thead><tr><th scope="col" class="th-l"></th><th scope="col" class="th-v"></th></tr></thead><tbody></tbody></table>` +
        `</figure>`,
      '.wrap',
    );
    this._wrap = this._shadow.querySelector('.wrap')!;
    this._svg = this._shadow.querySelector('.chart')!;
    this._caption = this._shadow.querySelector('caption')!;
    this._tbody = this._shadow.querySelector('tbody')!;
    this._thLabel = this._shadow.querySelector('.th-l')!;
    this._thValue = this._shadow.querySelector('.th-v')!;
  }

  connectedCallback(): void {
    if (this.hasAttribute('data') && !this._data.length) {
      this._data = parseDataAttr(this.getAttribute('data'));
    }
    this._rendered = true;
    this._render();
  }

  attributeChangedCallback(name: string, _oldVal: string | null, newVal: string | null): void {
    if (name === 'data') {
      this._data = parseDataAttr(newVal);
    }
    if (this._rendered) this._render();
  }

  get data(): PtBarChartDatum[] {
    return this._data;
  }
  set data(items: PtBarChartDatum[]) {
    this._data = Array.isArray(items)
      ? items.filter(
          (item) =>
            item &&
            typeof item.label === 'string' &&
            typeof item.value === 'number' &&
            Number.isFinite(item.value),
        )
      : [];
    if (this._rendered) this._render();
  }

  private _showValues(): boolean {
    return this.hasAttribute('show-values') && this.getAttribute('show-values') !== 'false';
  }

  private _render(): void {
    const label = this.getAttribute('label') ?? '';
    const unit = this.getAttribute('unit') ?? '';
    const compact = this.getBool('compact');
    const showValues = this._showValues();
    const chartLabel = label || this.t('chart.label', 'Bar chart', 'Tsart');

    this._wrap.setAttribute('aria-label', chartLabel);
    this._caption.textContent = chartLabel;
    this._thLabel.textContent = this.t('chart.category', 'Category', 'Kategorya');
    this._thValue.textContent = this.t('chart.value', 'Value', 'Halaga');

    const rows = this._data;
    if (!rows.length) {
      this._svg.setAttribute('viewBox', '0 0 600 0');
      this._svg.replaceChildren();
      this._tbody.replaceChildren();
      return;
    }

    const attrMax = Number(this.getAttribute('max'));
    const maxVal =
      this.hasAttribute('max') && Number.isFinite(attrMax) && attrMax > 0
        ? attrMax
        : Math.max(...rows.map((d) => Math.max(0, d.value)), 1);

    const width = 600;
    const rowH = compact ? 26 : 36;
    const barH = compact ? 10 : 14;
    const padY = compact ? 6 : 10;
    const fontSize = compact ? 11 : 13;
    const labelW = 170;
    const trackX = labelW + 12;
    const valW = showValues ? 84 : 0;
    const trackW = width - trackX - valW - (showValues ? 10 : 0);
    const height = rows.length * rowH + padY * 2;
    const radius = Math.min(barH / 2, compact ? 4 : 6);

    this._svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const svgFrag = document.createDocumentFragment();
    const tbodyFrag = document.createDocumentFragment();

    rows.forEach((d, i) => {
      const cy = padY + i * rowH + rowH / 2;
      const barY = cy - barH / 2;
      const ratio = Math.min(1, Math.max(0, d.value / maxVal));
      const fillW = Math.round(ratio * trackW * 100) / 100;
      const fillColor = (d.tone && TONE_MAP[d.tone]) || 'var(--pt-primary)';
      const displayText = d.display ?? (unit ? `${d.value} ${unit}` : String(d.value));

      const lblEl = svgEl('text', {
        class: 'lbl',
        x: 0,
        y: cy,
        'dominant-baseline': 'central',
        'font-size': fontSize,
        'font-weight': 600,
      });
      lblEl.textContent = d.label;
      svgFrag.append(lblEl);

      svgFrag.append(
        svgEl('rect', {
          class: 'track',
          x: trackX,
          y: barY,
          width: trackW,
          height: barH,
          rx: radius,
          ry: radius,
        }),
      );

      if (fillW > 0) {
        const barEl = svgEl('rect', {
          class: 'bar',
          x: trackX,
          y: barY,
          width: fillW,
          height: barH,
          rx: radius,
          ry: radius,
          fill: fillColor,
        });
        svgFrag.append(barEl);
      }

      if (showValues) {
        const valEl = svgEl('text', {
          class: 'val',
          x: width,
          y: cy,
          'text-anchor': 'end',
          'dominant-baseline': 'central',
          'font-size': fontSize,
          'font-weight': 600,
        });
        valEl.textContent = displayText;
        svgFrag.append(valEl);
      }

      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.setAttribute('scope', 'row');
      th.textContent = d.label;
      const td = document.createElement('td');
      td.textContent = displayText;
      tr.append(th, td);
      tbodyFrag.append(tr);
    });

    this._svg.replaceChildren(svgFrag);
    this._tbody.replaceChildren(tbodyFrag);
  }
}

defineComponent('pt-bar-chart', PtBarChart);
