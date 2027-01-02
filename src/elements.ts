// Side-effect-free Pinta class and helper exports (no automatic customElements.define).
// Register only the elements you use with defineComponent('pt-button', PtButton).
import { PintaElement, adoptStyles, deepActiveElement, defineComponent, getCachedSheet, getCachedSheetCount, nextUid } from './core/base';
import {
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
import { PtCombobox, type PtComboboxOption } from './components/pt-combobox';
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
import { PtSegmented, type PtSegmentedOption } from './components/pt-segmented';
import { PtStat } from './components/pt-stat';
import { PtTile, PtTileGroup } from './components/pt-tile-group';
import { PtTimeline, PtTimelineItem } from './components/pt-timeline';
import { PtTallman, formatTallManParts, type TallManPart } from './components/pt-tallman';
import { PtBarChart, type PtBarChartDatum } from './components/pt-bar-chart';

/** Pure map of all Pinta element classes (no automatic registration). */
export const PINTA_ELEMENTS = {
  PtButton,
  PtCard,
  PtInput,
  PtTextarea,
  PtSwitch,
  PtBadge,
  PtAlert,
  PtProgress,
  PtBreadcrumbs,
  PtAvatar,
  PtTooltip,
  PtMenu,
  PtMenuItem,
  PtChip,
  PtOtpInput,
  PtCombobox,
  PtDateInput,
  PtFileInput,
  PtTab,
  PtTabPanel,
  PtTabs,
  PtDialog,
  PtAccordion,
  PtAccordionItem,
  PtNetworkBanner,
  PtMedia,
  PtSkeleton,
  PtWeaveDivider,
  PtToast,
  PtToastGroup,
  PtSelect,
  PtCheckbox,
  PtRadio,
  PtRadioGroup,
  PtDrawer,
  PtNavbar,
  PtPagination,
  PtTable,
  PtThemeToggle,
  PtCodeBlock,
  PtSegmented,
  PtStat,
  PtTile,
  PtTileGroup,
  PtTimeline,
  PtTimelineItem,
  PtTallman,
  PtBarChart,
} as const;

export {
  PintaElement,
  adoptStyles,
  deepActiveElement,
  defineComponent,
  getCachedSheet,
  getCachedSheetCount,
  nextUid,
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
  PtButton,
  PtCard,
  PtInput,
  PtTextarea,
  PtSwitch,
  PtBadge,
  PtAlert,
  PtProgress,
  PtBreadcrumbs,
  PtAvatar,
  PtTooltip,
  PtMenu,
  PtMenuItem,
  PtChip,
  PtOtpInput,
  PtCombobox,
  PtDateInput,
  PtFileInput,
  PtTab,
  PtTabPanel,
  PtTabs,
  PtDialog,
  PtAccordion,
  PtAccordionItem,
  PtNetworkBanner,
  PtMedia,
  PtSkeleton,
  PtWeaveDivider,
  PtToast,
  PtToastGroup,
  PtSelect,
  PtCheckbox,
  PtRadio,
  PtRadioGroup,
  PtDrawer,
  PtNavbar,
  PtPagination,
  PtTable,
  PtThemeToggle,
  PtCodeBlock,
  PtSegmented,
  PtStat,
  PtTile,
  PtTileGroup,
  PtTimeline,
  PtTimelineItem,
  PtTallman,
  formatTallManParts,
  PtBarChart,
};

export type { AutoThemeReason, AutoThemeResolution, EnvironmentState, LowPowerSnapshot, PintaEnvironmentOptions, PintaPowerMode, PintaTheme, PintaThemeFamily, PtBarChartDatum, PtComboboxOption, PtSegmentedOption, ResolveAutoThemeOptions, TallManPart };
