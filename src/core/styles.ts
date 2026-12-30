/**
 * Shared minimal CSS injected once into each component's Constructable Stylesheet.
 * Keep ultra-compact to protect low-end mobile memory and bundle budget.
 */
export const BASE_CSS = /*css*/ `
*,*::before,*::after{box-sizing:border-box}
:host{font-family:var(--pt-font-sans);color:var(--pt-ink)}
[hidden],:host([hidden]){display:none!important}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap;border:0}
:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus,#1D3B60);outline-offset:var(--pt-focus-offset,2px)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:0ms!important;animation-duration:0ms!important;animation-iteration-count:1!important}}
@media (forced-colors:active){:focus-visible{outline:2px solid Highlight}}
`;
