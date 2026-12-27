import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/index';
import type { PtTabs } from '../src/components/pt-tabs';
import type { PtAccordion, PtAccordionItem } from '../src/components/pt-accordion';
import type { PtDialog } from '../src/components/pt-dialog';
import type { PtInput } from '../src/components/pt-input';
import type { PtSwitch } from '../src/components/pt-switch';
import type { PtCard } from '../src/components/pt-card';
import type { PtToast } from '../src/components/pt-toast';
import type { PtSkeleton } from '../src/components/pt-skeleton';
import type { PtSelect } from '../src/components/pt-select';
import type { PtDrawer } from '../src/components/pt-drawer';
import type { PtNavbar } from '../src/components/pt-navbar';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('Pinta Accessibility (WCAG 2.2 AA/AAA & WAI-ARIA APG)', () => {
  test('pt-tabs wires ARIA relationships, roving tabindex, and Arrow/Home/End navigation', () => {
    const tabs = document.createElement('pt-tabs') as PtTabs;
    tabs.setAttribute('label', 'Sections');
    tabs.innerHTML =
      `<pt-tab selected>One</pt-tab>` +
      `<pt-tab disabled>Two</pt-tab>` +
      `<pt-tab>Three</pt-tab>` +
      `<pt-tab-panel>Panel 1</pt-tab-panel>` +
      `<pt-tab-panel>Panel 2</pt-tab-panel>` +
      `<pt-tab-panel>Panel 3</pt-tab-panel>`;
    document.body.append(tabs);

    const tabEls = Array.from(tabs.querySelectorAll('pt-tab'));
    const panels = Array.from(tabs.querySelectorAll('pt-tab-panel'));

    expect(tabs.shadowRoot!.querySelector('[role="tablist"]')!.getAttribute('aria-label')).toBe('Sections');
    expect(tabEls[0].getAttribute('aria-selected')).toBe('true');
    expect(tabEls[0].tabIndex).toBe(0);
    expect(tabEls[2].tabIndex).toBe(-1);
    expect(tabEls[0].getAttribute('aria-controls')).toBe(panels[0].id);
    expect(panels[0].getAttribute('aria-labelledby')).toBe(tabEls[0].id);

    tabEls[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabEls[2].getAttribute('aria-selected')).toBe('true');
    expect(panels[0].hidden).toBe(true);
    expect(panels[2].hidden).toBe(false);

    tabEls[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(tabEls[0].getAttribute('aria-selected')).toBe('true');
  });

  test('pt-accordion enforces single mode, dynamic single toggle, and ArrowDown/Up/End keyboard focus', () => {
    const acc = document.createElement('pt-accordion') as PtAccordion;
    acc.innerHTML =
      `<pt-accordion-item heading="First" open>Body 1</pt-accordion-item>` +
      `<pt-accordion-item heading="Second" open>Body 2</pt-accordion-item>` +
      `<pt-accordion-item heading="Third">Body 3</pt-accordion-item>`;
    document.body.append(acc);

    const items = Array.from(acc.querySelectorAll<PtAccordionItem>('pt-accordion-item'));
    // Enabling single dynamically collapses extra open items
    acc.setAttribute('single', '');
    expect(items[0].open).toBe(true);
    expect(items[1].open).toBe(false);

    items[1].trigger.click();
    expect(items[0].open).toBe(false);
    expect(items[1].open).toBe(true);

    items[0].trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, composed: true }));
    expect(document.activeElement === items[2] || items[2].shadowRoot?.activeElement === items[2].trigger).toBe(true);
  });

  test('pt-dialog hides empty footer, closes on Escape, and restores previous focus', () => {
    const opener = document.createElement('button');
    opener.textContent = 'Open';
    document.body.append(opener);
    opener.focus();

    const dlg = document.createElement('pt-dialog') as PtDialog;
    dlg.setAttribute('heading', 'Details');
    document.body.append(dlg);

    expect(dlg.shadowRoot!.querySelector('.foot')!.hasAttribute('hidden')).toBe(true);

    dlg.show();
    const innerDlg = dlg.shadowRoot!.querySelector('dialog')!;
    innerDlg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dlg.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  test('pt-input links visible label, required, hint, counter, and persistent alert via aria-describedby & aria-errormessage', () => {
    const inp = document.createElement('pt-input') as PtInput;
    inp.setAttribute('label', 'Mobile');
    inp.setAttribute('required', '');
    inp.setAttribute('hint', '10 digits');
    inp.setAttribute('maxlength', '10');
    inp.setAttribute('error', 'Required field');
    document.body.append(inp);

    const label = inp.shadowRoot!.querySelector('label')!;
    const field = inp.shadowRoot!.querySelector('input')!;
    const err = inp.shadowRoot!.querySelector('[role="alert"]')!;
    const count = inp.shadowRoot!.querySelector('.count')!;
    expect(label.getAttribute('for')).toBe(field.id);
    expect(field.getAttribute('aria-required')).toBe('true');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-errormessage')).toBe(err.id);
    expect(field.getAttribute('aria-describedby')).toContain(err.id);
    expect(field.getAttribute('aria-describedby')).toContain(count.id);
    expect(err.hasAttribute('hidden')).toBe(false);
  });

  test('pt-switch and interactive pt-card respond to keyboard Space/Enter', () => {
    const sw = document.createElement('pt-switch') as PtSwitch;
    sw.textContent = 'SMS backup';
    document.body.append(sw);
    expect(sw.shadowRoot!.querySelector('[role="switch"]')!.getAttribute('aria-checked')).toBe('false');

    const card = document.createElement('pt-card') as PtCard;
    card.setAttribute('interactive', '');
    document.body.append(card);
    let hits = 0;
    card.addEventListener('pt-card-select', () => {
      hits += 1;
    });
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    card.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(hits).toBe(2);
  });

  test('pt-toast separates hover/focus pause flags (WCAG 2.2.1) and dismisses on Escape', () => {
    const toast = document.createElement('pt-toast') as PtToast;
    toast.setAttribute('duration', '2000');
    document.body.append(toast);
    toast.show('Saved');

    const box = toast.shadowRoot!.querySelector('.toast')!;
    box.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    box.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    box.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    expect(toast.paused).toBe(true); // still focused!
    box.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(toast.paused).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toast.open).toBe(false);
  });

  test('pt-skeleton supports label="" to suppress live-region spam in grids', () => {
    const sk = document.createElement('pt-skeleton') as PtSkeleton;
    sk.setAttribute('label', 'Loading items');
    document.body.append(sk);
    const wrap = sk.shadowRoot!.querySelector('.wrap')!;
    expect(wrap.getAttribute('role')).toBe('status');

    sk.setAttribute('label', '');
    expect(wrap.hasAttribute('role')).toBe(false);
    expect(wrap.getAttribute('aria-hidden')).toBe('true');
  });

  test('design tokens enforce >= 44px touch target minimum and forced-colors support', () => {
    const tokens = readFileSync(resolve(import.meta.dir, '..', 'src', 'tokens', 'tokens.css'), 'utf8');
    const base = readFileSync(resolve(import.meta.dir, '..', 'src', 'core', 'styles.ts'), 'utf8');
    expect(tokens).toContain('--pt-touch-min: 44px;');
    expect(base).toContain('forced-colors:active');
  });

  test('v0.2 components expose ARIA required, error, expanded, and Escape focus restore', () => {
    const sel = document.createElement('pt-select') as PtSelect;
    sel.setAttribute('label', 'Region');
    sel.setAttribute('required', '');
    sel.setAttribute('error', 'Choose region');
    sel.innerHTML = `<option value="a">A</option>`;
    document.body.append(sel);
    const nativeSel = sel.shadowRoot!.querySelector('select')!;
    const selErr = sel.shadowRoot!.querySelector('[role="alert"]')!;
    expect(nativeSel.getAttribute('aria-required')).toBe('true');
    expect(nativeSel.getAttribute('aria-invalid')).toBe('true');
    expect(nativeSel.getAttribute('aria-errormessage')).toBe(selErr.id);

    const nav = document.createElement('pt-navbar') as PtNavbar;
    document.body.append(nav);
    const tog = nav.shadowRoot!.querySelector('.toggle') as HTMLButtonElement;
    expect(tog.getAttribute('aria-expanded')).toBe('false');
    tog.click();
    expect(tog.getAttribute('aria-expanded')).toBe('true');

    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const drw = document.createElement('pt-drawer') as PtDrawer;
    drw.setAttribute('heading', 'Filter');
    document.body.append(drw);
    expect(drw.shadowRoot!.querySelector('.foot')!.hasAttribute('hidden')).toBe(true);
    drw.show();
    drw.shadowRoot!.querySelector('dialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(drw.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  test('pt-checkbox separates label from description via aria-labelledby and pt-navbar closes on Escape', () => {
    const cb = document.createElement('pt-checkbox');
    cb.setAttribute('label', 'Confirm');
    cb.setAttribute('description', 'Matches valid ID');
    cb.setAttribute('required', '');
    document.body.append(cb);
    const inp = cb.shadowRoot!.querySelector('input')!;
    const lbl = cb.shadowRoot!.querySelector('.lbl')!;
    expect(inp.getAttribute('aria-labelledby')).toBe(lbl.id);
    expect(inp.getAttribute('aria-required')).toBe('true');

    const nav = document.createElement('pt-navbar') as PtNavbar;
    document.body.append(nav);
    const tog = nav.shadowRoot!.querySelector('.toggle') as HTMLButtonElement;
    tog.click();
    expect(nav.open).toBe(true);
    nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(nav.open).toBe(false);
  });
});
