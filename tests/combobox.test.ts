import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import '../src/index';
import type { PtCombobox, PtComboboxOption } from '../src/components/pt-combobox';
import { registerCebuanoLocale } from '../src/locales/ceb';
import { setLanguage } from '../src/core/environment';

beforeEach(() => {
  document.body.innerHTML = '';
  setLanguage('en');
});

describe('PtCombobox performant search & select', () => {
  test('indexes 50,000 programmatic options cleanly with diacritic folding, prefix ranking, and DOM pooling', () => {
    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('label', 'Barangay / City');
    cb.setAttribute('max-results', '50');
    document.body.append(cb);

    const data: PtComboboxOption[] = [
      { value: 'gensan', label: 'General Santos', group: 'Mindanao', description: 'South Cotabato' },
      { value: 'paranaque', label: 'Parañaque', group: 'NCR', description: 'Metro Manila' },
      { value: 'binan', label: 'Biñan', group: 'Luzon', description: 'Laguna' },
      { value: 'san-pedro', label: 'San Pedro', group: 'Luzon', description: 'Laguna' },
      { value: 'san-fernando', label: 'San Fernando', group: 'Luzon', description: 'Pampanga' },
    ];
    for (let i = data.length; i < 50_000; i++) {
      data.push({
        value: `brgy-${i}`,
        label: `Barangay ${i}`,
        description: i % 2 === 0 ? 'Province A' : 'Province B',
        keywords: `zone-${i % 100}`,
      });
    }

    const t0 = performance.now();
    cb.options = data;
    const indexMs = performance.now() - t0;
    expect(indexMs).toBeLessThan(1200);
    expect(cb.querySelectorAll('option').length).toBe(0);

    const firstPool = Array.from(cb.shadowRoot!.querySelectorAll<HTMLLIElement>('.o'));
    expect(firstPool.length).toBe(50);

    const input = cb.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    input.dispatchEvent(new Event('focus'));

    // Diacritic-folded search + <mark> highlight
    const t1 = performance.now();
    input.value = 'paranaque';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const searchMs = performance.now() - t1;
    expect(searchMs).toBeLessThan(100);
    const paranaqueOpts = cb.shadowRoot!.querySelectorAll('.o');
    expect(paranaqueOpts.length).toBe(1);
    const mark = paranaqueOpts[0].querySelector('mark');
    expect(mark?.textContent).toBe('Parañaque');
    // Pooled first <li> node is reused across searches
    expect(paranaqueOpts[0]).toBe(firstPool[0]);

    // Prefix-first ranking ("San ..." before "General Santos")
    input.value = 'san';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const sanLabels = Array.from(cb.shadowRoot!.querySelectorAll('.o .ot')).map((el) => el.textContent);
    expect(sanLabels.slice(0, 2)).toEqual(['San Pedro', 'San Fernando']);
    expect(sanLabels[2]).toBe('General Santos');
    expect(cb.shadowRoot!.querySelectorAll('.o')[0]).toBe(firstPool[0]);

    // O(1) programmatic value & selectedOption lookup
    cb.value = 'binan';
    expect(cb.selectedOption).toEqual(data[2]);
    expect(input.value).toBe('Biñan');

    // Revert back to DOM mode via null
    cb.innerHTML = `<option value="cebu">Cebu</option>`;
    cb.options = null;
    expect(cb.options.map((o) => o.value)).toEqual(['cebu']);
  });

  test('supports declarative optgroup, disabled skipping, data-description, and data-keywords', () => {
    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('label', 'City');
    cb.innerHTML = `
      <optgroup label="Luzon">
        <option value="mnl" data-description="NCR" data-keywords="capital metro">Manila</option>
        <option value="closed" disabled>Closed Office</option>
      </optgroup>
      <optgroup label="Visayas">
        <option value="ceb" data-description="Region VII">Cebu City</option>
      </optgroup>
    `;
    document.body.append(cb);

    const groups = Array.from(cb.shadowRoot!.querySelectorAll('.grp')).map((g) => g.textContent);
    expect(groups).toEqual(['Luzon', 'Visayas']);
    expect(cb.shadowRoot!.querySelector('.od')?.textContent).toBe('NCR');

    const input = cb.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    input.dispatchEvent(new Event('focus'));

    // Disabled option cannot be selected via mousedown
    const closedOpt = cb.shadowRoot!.querySelectorAll<HTMLLIElement>('.o')[1];
    expect(closedOpt.getAttribute('aria-disabled')).toBe('true');
    closedOpt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(cb.value).toBe('');

    // Keyboard ArrowDown skips disabled option from index 0 -> index 2
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Manila');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Cebu City');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Manila');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(cb.value).toBe('mnl');

    // Keyword search matches Manila
    input.dispatchEvent(new Event('focus'));
    input.value = 'capital';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(Array.from(cb.shadowRoot!.querySelectorAll('.o .ot')).map((el) => el.textContent)).toEqual(['Manila']);
  });

  test('supports clearable, Escape-to-clear, loading, debounce, async options, custom filter, PageDown/PageUp, SR status, and FACE lifecycle', async () => {
    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('label', 'Municipality');
    cb.setAttribute('name', 'municipality');
    cb.setAttribute('required', '');
    cb.setAttribute('clearable', '');
    cb.setAttribute('debounce', '25');
    cb.options = Array.from({ length: 12 }, (_, i) => ({ value: `m-${i}`, label: `Town ${i + 1}` }));
    document.body.append(cb);

    const changes: Array<{ value: string; label: string }> = [];
    const searches: string[] = [];
    cb.addEventListener('pt-change', (e) => changes.push((e as CustomEvent).detail));
    cb.addEventListener('pt-search', (e) => searches.push((e as CustomEvent).detail.query));

    const input = cb.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    const clr = cb.shadowRoot!.querySelector<HTMLButtonElement>('.clr')!;
    const lb = cb.shadowRoot!.querySelector<HTMLUListElement>('.ls')!;
    const sr = cb.shadowRoot!.querySelector<HTMLSpanElement>('.sr')!;

    expect(clr.hidden).toBe(true);
    expect(cb.checkValidity()).toBe(false);

    // Alt+ArrowDown opens listbox, PageDown jumps 8 options, PageUp jumps back
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }));
    expect(cb.open).toBe(true);
    expect(sr.textContent).toBe('12 results');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Town 1');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Town 9');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.o.a .ot')?.textContent).toBe('Town 1');

    // Select via clearable flow & button
    cb.value = 'm-2';
    expect(cb.checkValidity()).toBe(true);
    expect(clr.hidden).toBe(false);
    clr.click();
    expect(cb.value).toBe('');
    expect(input.value).toBe('');
    expect(clr.hidden).toBe(true);
    expect(changes.at(-1)).toEqual({ value: '', label: '', name: 'municipality' });

    // Escape when closed clears selection
    cb.value = 'm-3';
    cb.open = false;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(cb.value).toBe('');

    // Debounce coalesces rapid input events into one pt-search
    input.value = 't';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.value = 'to';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.value = 'tow';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(searches.length).toBe(0);
    await new Promise((r) => setTimeout(r, 50));
    expect(searches).toEqual(['tow']);

    // Loading state + localized label + async options preserving active input query
    cb.loading = true;
    expect(lb.getAttribute('aria-busy')).toBe('true');
    expect(lb.querySelector('.empty')?.textContent).toBe('Loading…');
    expect(sr.textContent).toBe('Loading…');
    setLanguage('fil');
    expect(lb.querySelector('.empty')?.textContent).toBe('Naglo-load…');
    registerCebuanoLocale();
    setLanguage('ceb');
    expect(lb.querySelector('.empty')?.textContent).toBe('Nag-load…');
    setLanguage('en');

    // Update options while open: must NOT overwrite user's active typing
    cb.loading = false;
    cb.filter = () => true;
    cb.options = [{ value: 'srv-1', label: 'Server Match A' }];
    expect(input.value).toBe('tow');
    expect(Array.from(cb.shadowRoot!.querySelectorAll('.o .ot')).map((el) => el.textContent)).toEqual(['Server Match A']);

    // FACE lifecycle
    cb.formStateRestoreCallback('srv-1');
    expect(cb.value).toBe('srv-1');
    cb.formDisabledCallback(true);
    expect(cb.disabled).toBe(true);
    expect(input.disabled).toBe(true);
    expect(cb.checkValidity()).toBe(true);
    cb.formDisabledCallback(false);
    cb.setAttribute('value', '');
    cb.formResetCallback();
    expect(cb.value).toBe('');
  });
});
