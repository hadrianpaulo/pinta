export { PintaElement, adoptStyles, deepActiveElement, defineComponent, getCachedSheet, getCachedSheetCount, nextUid } from './core/base';
export {
  THEME_INIT_SNIPPET,
  announce,
  clearThemePreview,
  detectLowPowerEnvironment,
  getEnvironmentState,
  getLocaleString,
  initPintaEnvironment,
  previewTheme,
  registerLocale,
  resolveAutoTheme,
  setLanguage,
  setPowerMode,
  setTheme,
  setThemeFamily,
  type AutoThemeReason,
  type AutoThemeResolution,
  type EnvironmentState,
  type LowPowerSnapshot,
  type PintaEnvironmentOptions,
  type PintaPowerMode,
  type PintaTheme,
  type PintaThemeFamily,
  type ResolveAutoThemeOptions,
} from './core/environment';

export { PtButton } from './components/pt-button';
export { PtCard } from './components/pt-card';
export { PtInput } from './components/pt-input';
export { PtTextarea } from './components/pt-textarea';
export { PtSwitch } from './components/pt-switch';
export { PtBadge } from './components/pt-badge';
export { PtAlert } from './components/pt-alert';
export { PtProgress } from './components/pt-progress';
export { PtBreadcrumbs } from './components/pt-breadcrumbs';
export { PtAvatar } from './components/pt-avatar';
export { PtTooltip } from './components/pt-tooltip';
export { PtMenu, PtMenuItem } from './components/pt-menu';
export { PtChip } from './components/pt-chip';
export { PtOtpInput } from './components/pt-otp-input';
export { PtCombobox, type PtComboboxOption } from './components/pt-combobox';
export { PtDateInput } from './components/pt-date-input';
export { PtFileInput } from './components/pt-file-input';
export { PtTab, PtTabPanel, PtTabs } from './components/pt-tabs';
export { PtDialog } from './components/pt-dialog';
export { PtAccordion, PtAccordionItem } from './components/pt-accordion';
export { PtNetworkBanner } from './components/pt-network-banner';
export { PtMedia } from './components/pt-media';
export { PtSkeleton } from './components/pt-skeleton';
export { PtWeaveDivider } from './components/pt-weave-divider';
export { PtToast, PtToastGroup } from './components/pt-toast';
export { PtSelect } from './components/pt-select';
export { PtCheckbox } from './components/pt-checkbox';
export { PtRadio, PtRadioGroup } from './components/pt-radio';
export { PtDrawer } from './components/pt-drawer';
export { PtNavbar } from './components/pt-navbar';
export { PtPagination } from './components/pt-pagination';
export { PtTable } from './components/pt-table';
export { PtThemeToggle } from './components/pt-theme-toggle';
export { PtCodeBlock } from './components/pt-code-block';
export { PtSegmented, type PtSegmentedOption } from './components/pt-segmented';
export { PtStat } from './components/pt-stat';
export { PtTile, PtTileGroup } from './components/pt-tile-group';
export { PtTimeline, PtTimelineItem } from './components/pt-timeline';
export { PtTallman, formatTallManParts, type TallManPart } from './components/pt-tallman';
export { PtBarChart, type PtBarChartDatum } from './components/pt-bar-chart';

import { defineComponent } from './core/base';
import { PtButton } from './components/pt-button';
import { PtCard } from './components/pt-card';
import { PtInput } from './components/pt-input';
import { PtTextarea } from './components/pt-textarea';
import { PtSwitch } from './components/pt-switch';
import { PtBadge } from './components/pt-badge';
import { PtAlert } from './components/pt-alert';
import { PtProgress } from './components/pt-progress';
import { PtBreadcrumbs } from './components/pt-breadcrumbs';
import { PtAvatar } from './components/pt-avatar';
import { PtTooltip } from './components/pt-tooltip';
import { PtMenu, PtMenuItem } from './components/pt-menu';
import { PtChip } from './components/pt-chip';
import { PtOtpInput } from './components/pt-otp-input';
import { PtCombobox } from './components/pt-combobox';
import { PtDateInput } from './components/pt-date-input';
import { PtFileInput } from './components/pt-file-input';
import { PtTab, PtTabPanel, PtTabs } from './components/pt-tabs';
import { PtDialog } from './components/pt-dialog';
import { PtAccordion, PtAccordionItem } from './components/pt-accordion';
import { PtNetworkBanner } from './components/pt-network-banner';
import { PtMedia } from './components/pt-media';
import { PtSkeleton } from './components/pt-skeleton';
import { PtWeaveDivider } from './components/pt-weave-divider';
import { PtToast, PtToastGroup } from './components/pt-toast';
import { PtSelect } from './components/pt-select';
import { PtCheckbox } from './components/pt-checkbox';
import { PtRadio, PtRadioGroup } from './components/pt-radio';
import { PtDrawer } from './components/pt-drawer';
import { PtNavbar } from './components/pt-navbar';
import { PtPagination } from './components/pt-pagination';
import { PtTable } from './components/pt-table';
import { PtThemeToggle } from './components/pt-theme-toggle';
import { PtCodeBlock } from './components/pt-code-block';
import { PtSegmented } from './components/pt-segmented';
import { PtStat } from './components/pt-stat';
import { PtTile, PtTileGroup } from './components/pt-tile-group';
import { PtTimeline, PtTimelineItem } from './components/pt-timeline';
import { PtTallman } from './components/pt-tallman';
import { PtBarChart } from './components/pt-bar-chart';

const REGISTRY: Array<[string, CustomElementConstructor]> = [
  ['pt-button', PtButton],
  ['pt-card', PtCard],
  ['pt-input', PtInput],
  ['pt-textarea', PtTextarea],
  ['pt-switch', PtSwitch],
  ['pt-badge', PtBadge],
  ['pt-alert', PtAlert],
  ['pt-progress', PtProgress],
  ['pt-breadcrumbs', PtBreadcrumbs],
  ['pt-avatar', PtAvatar],
  ['pt-tooltip', PtTooltip],
  ['pt-menu', PtMenu],
  ['pt-menu-item', PtMenuItem],
  ['pt-chip', PtChip],
  ['pt-otp-input', PtOtpInput],
  ['pt-combobox', PtCombobox],
  ['pt-date-input', PtDateInput],
  ['pt-file-input', PtFileInput],
  ['pt-tab', PtTab],
  ['pt-tab-panel', PtTabPanel],
  ['pt-tabs', PtTabs],
  ['pt-dialog', PtDialog],
  ['pt-accordion-item', PtAccordionItem],
  ['pt-accordion', PtAccordion],
  ['pt-network-banner', PtNetworkBanner],
  ['pt-media', PtMedia],
  ['pt-skeleton', PtSkeleton],
  ['pt-weave-divider', PtWeaveDivider],
  ['pt-toast', PtToast],
  ['pt-toast-group', PtToastGroup],
  ['pt-select', PtSelect],
  ['pt-checkbox', PtCheckbox],
  ['pt-radio', PtRadio],
  ['pt-radio-group', PtRadioGroup],
  ['pt-drawer', PtDrawer],
  ['pt-navbar', PtNavbar],
  ['pt-pagination', PtPagination],
  ['pt-table', PtTable],
  ['pt-theme-toggle', PtThemeToggle],
  ['pt-code-block', PtCodeBlock],
  ['pt-segmented', PtSegmented],
  ['pt-stat', PtStat],
  ['pt-tile', PtTile],
  ['pt-tile-group', PtTileGroup],
  ['pt-timeline-item', PtTimelineItem],
  ['pt-timeline', PtTimeline],
  ['pt-tallman', PtTallman],
  ['pt-bar-chart', PtBarChart],
];

/** Idempotently registers all Pinta custom elements. */
export function registerAll(): void {
  for (const [tag, ctor] of REGISTRY) defineComponent(tag, ctor);
}

declare global {
  interface HTMLElementTagNameMap {
    'pt-button': PtButton;
    'pt-card': PtCard;
    'pt-input': PtInput;
    'pt-textarea': PtTextarea;
    'pt-switch': PtSwitch;
    'pt-badge': PtBadge;
    'pt-alert': PtAlert;
    'pt-progress': PtProgress;
    'pt-breadcrumbs': PtBreadcrumbs;
    'pt-avatar': PtAvatar;
    'pt-tooltip': PtTooltip;
    'pt-menu': PtMenu;
    'pt-menu-item': PtMenuItem;
    'pt-chip': PtChip;
    'pt-otp-input': PtOtpInput;
    'pt-combobox': PtCombobox;
    'pt-date-input': PtDateInput;
    'pt-file-input': PtFileInput;
    'pt-tab': PtTab;
    'pt-tab-panel': PtTabPanel;
    'pt-tabs': PtTabs;
    'pt-dialog': PtDialog;
    'pt-accordion-item': PtAccordionItem;
    'pt-accordion': PtAccordion;
    'pt-network-banner': PtNetworkBanner;
    'pt-media': PtMedia;
    'pt-skeleton': PtSkeleton;
    'pt-weave-divider': PtWeaveDivider;
    'pt-toast': PtToast;
    'pt-toast-group': PtToastGroup;
    'pt-select': PtSelect;
    'pt-checkbox': PtCheckbox;
    'pt-radio': PtRadio;
    'pt-radio-group': PtRadioGroup;
    'pt-drawer': PtDrawer;
    'pt-navbar': PtNavbar;
    'pt-pagination': PtPagination;
    'pt-table': PtTable;
    'pt-theme-toggle': PtThemeToggle;
    'pt-code-block': PtCodeBlock;
    'pt-segmented': PtSegmented;
    'pt-stat': PtStat;
    'pt-tile': PtTile;
    'pt-tile-group': PtTileGroup;
    'pt-timeline-item': PtTimelineItem;
    'pt-timeline': PtTimeline;
    'pt-tallman': PtTallman;
    'pt-bar-chart': PtBarChart;
  }
}
