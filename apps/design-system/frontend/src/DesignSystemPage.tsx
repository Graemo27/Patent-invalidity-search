import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './design-system.css';
import { ColorRow } from './ColorRow';

const SOLIDS = {
  neutral: {
    light: ['#ffffff','#f9f9f9','#f0f0f0','#e8e8e8','#e0e0e0','#d9d9d9','#cecece','#bbbbbb','#8d8d8d','#838383','#646464','#202020'],
    dark:  ['#202020','#272727','#2f2f2f','#353535','#3c3c3c','#444444','#505050','#676767','#747474','#7f7f7f','#b6b6b6','#eeeeee'],
  },
  blue: {
    light: ['#fdfdfe','#f7f9ff','#edf2ff','#e1e9ff','#d2deff','#c0d0ff','#abbdfc','#8da3f3','#4a5ee0','#4153c7','#4457cb','#212b60'],
    dark:  ['#1c1f2c','#1d2232','#242e55','#2a366f','#313e7f','#39488d','#4253a0','#4b5fb9','#4a5ee0','#4659b3','#99b1ff','#d7e1ff'],
  },
  purple: {
    light: ['#fdfcff','#faf8ff','#f3efff','#ebe3ff','#e1d6ff','#d5c6ff','#c4b1ff','#af92fe','#8449eb','#7541d2','#733ecf','#391c6c'],
    dark:  ['#211d2d','#252035','#342655','#3f296c','#472f7a','#513887','#60459e','#7754c4','#8449eb','#7739db','#bfa3ff','#e4dbff'],
  },
  pink: {
    light: ['#fffcfd','#fef7f9','#ffe9f1','#fcdce8','#f8cfdd','#f1c0d2','#e8adc3','#df95b2','#db468e','#cc3882','#c12f79','#62183c'],
    dark:  ['#261d20','#2c1e23','#43212f','#571f39','#642541','#73304d','#8a3e5f','#af4d78','#db468e','#cc3782','#ff89c0','#fed3e2'],
  },
  green: {
    light: ['#fbfefd','#f4fbf7','#e4f7ee','#d4f1e4','#c2e9d7','#acdec8','#8cceb2','#5cb996','#2ea37c','#259671','#00805c','#1d3b2f'],
    dark:  ['#1a221f','#1d2823','#1b392d','#184535','#1d513e','#265e49','#2e6e56','#348266','#2ea37c','#1a9670','#64d1a8','#adf0d3'],
  },
  yellow: {
    light: ['#fefdfa','#fffbea','#fff6bc','#ffee9a','#ffe479','#f3d672','#e1c76e','#ceb045','#ffdd00','#fed531','#927500','#443c21'],
    dark:  ['#222019','#28261c','#363015','#413702','#4c4100','#584d14','#6a5e24','#82742c','#ffdd00','#f1d434','#f9db3e','#f7ecb5'],
  },
  red: {
    light: ['#fffcfc','#fff7f7','#ffebea','#ffdcd9','#ffcdca','#febdb9','#f5a9a5','#eb8f8b','#e5484d','#d73840','#cc2e39','#64181b'],
    dark:  ['#261e1d','#2c1f1e','#471e1d','#5c1b1c','#6b2122','#7c2c2c','#933a3a','#bb4a4a','#e5484d','#c35251','#ff8f8b','#ffd2ce'],
  },
} as const;

const ALPHAS = {
  black:  { base: '#191919', bg: '#ffffff', dark: false, vals: ['#1919190d','#1919191a','#19191926','#19191933','#1919194d','#19191966','#19191980','#19191999','#191919b3','#191919cc','#191919e6','#191919f2'] },
  white:  { base: '#ffffff', bg: '#181818', dark: true,  vals: ['#ffffff0d','#ffffff1a','#ffffff26','#ffffff33','#ffffff4d','#ffffff66','#ffffff80','#ffffff99','#ffffffb3','#ffffffcc','#ffffffe6','#fffffff2'] },
  blue:   { base: '#4a5ee0', bg: '#edf2ff', dark: false, vals: ['#4a5ee00d','#4a5ee01a','#4a5ee026','#4a5ee033','#4a5ee04d','#4a5ee066','#4a5ee080','#4a5ee099','#4a5ee0b3','#4a5ee0cc','#4a5ee0e6','#4a5ee0f2'] },
  purple: { base: '#8449eb', bg: '#f3efff', dark: false, vals: ['#8449eb0d','#8449eb1a','#8449eb26','#8449eb33','#8449eb4d','#8449eb66','#8449eb80','#8449eb99','#8449ebb3','#8449ebcc','#8449ebe6','#8449ebf2'] },
  pink:   { base: '#db468e', bg: '#ffe9f1', dark: false, vals: ['#db468e0d','#db468e1a','#db468e26','#db468e33','#db468e4d','#db468e66','#db468e80','#db468e99','#db468eb3','#db468ecc','#db468ee6','#fed3e2f2'] },
  green:  { base: '#2ea37c', bg: '#e4f7ee', dark: false, vals: ['#2ea37c0d','#2ea37c1a','#2ea37c26','#2ea37c33','#2ea37c4d','#2ea37c66','#2ea37c80','#2ea37c99','#2ea37cb3','#2ea37ccc','#2ea37ce6','#2ea37cf2'] },
  yellow: { base: '#ffdd00', bg: '#fff6bc', dark: false, vals: ['#ffdd000d','#ffdd001a','#ffdd0026','#ffdd0033','#ffdd004d','#ffdd0066','#ffdd0080','#ffdd0099','#ffdd00b3','#ffdd00cc','#ffdd00e6','#ffdd00f2'] },
  red:    { base: '#e5484d', bg: '#ffebea', dark: false, vals: ['#e5484d0d','#e5484d1a','#e5484d26','#e5484d33','#e5484d4d','#e5484d66','#e5484d80','#e5484d99','#e5484db3','#e5484dcc','#e5484de6','#e5484df2'] },
} as const;

const RULES = [
  { name: 'Page',    body: 'Used exclusively as the full-app background. Never applied to individual elements. Exposed to users only as a last resort.' },
  { name: 'Surface', body: "Container backgrounds — hierarchy and elevation. Nested containers pick the surface token for their elevation level. Don't use fill tokens as container backgrounds." },
  { name: 'Fill',    body: 'Interactive elements only (buttons, toggles, chips). Always have rest/hover/active states. Variants: solid, subtle, transparent, match. Prefer match-* over fill-transparent-* when surface context varies.' },
  { name: 'Border',  body: 'Border colors only — never for text or fills. Strengths: subtle → default → strong → heavy. Supports interactive states. Use on-* variants when surface is known precisely.' },
  { name: 'Text',    body: 'All foreground content: labels, copy, numerics. Hierarchy: primary → secondary → tertiary → disabled → placeholder. Use text-on-fill-* when text sits on a colored fill.' },
  { name: 'Icon',    body: 'Same hierarchy as text. Separate tokens allow independent theming. icon-on-fill-solid is for the secondary icon in inverse fill contexts.' },
  { name: 'Misc',    body: "Tokens that don't fit other categories. Currently overlay/backdrop only. Component-specific tokens belong in component CSS, not in semantic-tokens.css." },
];

const TARGETS = [
  { name: 'base',        desc: 'Main content area' },
  { name: 'outset',      desc: 'Navigation sidebar' },
  { name: 'inverse',     desc: 'Opposite of current mode' },
  { name: 'brand',       desc: 'Primary brand — blue' },
  { name: 'purple',      desc: 'Purple accent' },
  { name: 'pink',        desc: 'Pink accent' },
  { name: 'error',       desc: 'Error / critical' },
  { name: 'warning',     desc: 'Warning states' },
  { name: 'success',     desc: 'Success states' },
  { name: 'transparent', desc: 'Alpha-based overlays' },
  { name: 'raised',      desc: 'One level above base' },
  { name: 'float',       desc: 'Modals, popovers, tooltips' },
];

const SEMANTICS: Record<string, Record<string, { t: string; l: string; d: string }[]>> = {
  Page: {
    _flat: [
      { t: '--page', l: '--solids-neutral-light-1', d: '--solids-neutral-dark-1' },
    ]
  },
  Surface: {
    'Neutral / Elevation': [
      { t: '--surface-base',          l: '--solids-neutral-light-1',   d: '--solids-neutral-dark-1' },
      { t: '--surface-outset',        l: '--solids-misc-outset-light', d: '--solids-misc-outset-dark' },
      { t: '--surface-raised',        l: '--solids-neutral-light-1',   d: '--solids-neutral-dark-2' },
      { t: '--surface-float',         l: '--solids-neutral-light-1',   d: '--solids-neutral-dark-3' },
      { t: '--surface-outset-raised', l: '--solids-neutral-light-2',   d: '--solids-neutral-dark-1' },
      { t: '--surface-disabled',      l: '--alphas-black-1',           d: '--alphas-white-1' },
    ],
    'Brand / Semantic': [
      { t: '--surface-brand-subtle',    l: '--alphas-blue-1',   d: '--alphas-blue-1' },
      { t: '--surface-brand-default',   l: '--alphas-blue-2',   d: '--alphas-blue-2' },
      { t: '--surface-purple-subtle',   l: '--alphas-purple-1', d: '--alphas-purple-1' },
      { t: '--surface-purple-default',  l: '--alphas-purple-2', d: '--alphas-purple-2' },
      { t: '--surface-pink-subtle',     l: '--alphas-pink-1',   d: '--alphas-pink-1' },
      { t: '--surface-pink-default',    l: '--alphas-pink-2',   d: '--alphas-pink-2' },
      { t: '--surface-error-subtle',    l: '--alphas-red-1',    d: '--alphas-red-1' },
      { t: '--surface-error-default',   l: '--alphas-red-2',    d: '--alphas-red-2' },
      { t: '--surface-warning-subtle',  l: '--alphas-yellow-1', d: '--alphas-yellow-1' },
      { t: '--surface-warning-default', l: '--alphas-yellow-2', d: '--alphas-yellow-2' },
      { t: '--surface-success-subtle',  l: '--alphas-green-1',  d: '--alphas-green-1' },
      { t: '--surface-success-default', l: '--alphas-green-2',  d: '--alphas-green-2' },
    ],
  },
  Fill: {
    'Neutral': [
      { t: '--fill-faint',          l: '--solids-neutral-light-2',  d: '--solids-neutral-dark-2' },
      { t: '--fill-faint-hover',    l: '--solids-neutral-light-3',  d: '--solids-neutral-dark-3' },
      { t: '--fill-faint-active',   l: '--solids-neutral-light-4',  d: '--solids-neutral-dark-4' },
      { t: '--fill-subtle',         l: '--solids-neutral-light-3',  d: '--solids-neutral-dark-3' },
      { t: '--fill-subtle-hover',   l: '--solids-neutral-light-4',  d: '--solids-neutral-dark-4' },
      { t: '--fill-subtle-active',  l: '--solids-neutral-light-5',  d: '--solids-neutral-dark-5' },
      { t: '--fill-solid',          l: '--solids-neutral-light-9',  d: '--solids-neutral-dark-9' },
      { t: '--fill-solid-hover',    l: '--solids-neutral-light-10', d: '--solids-neutral-dark-10' },
      { t: '--fill-inverse',        l: '--solids-neutral-dark-1',   d: '--solids-neutral-light-1' },
      { t: '--fill-inverse-hover',  l: '--solids-neutral-dark-3',   d: '--solids-neutral-light-3' },
      { t: '--fill-inverse-active', l: '--solids-neutral-dark-4',   d: '--solids-neutral-light-4' },
    ],
    'Transparent (Neutral)': [
      { t: '--fill-transparent',        l: '--alphas-black-1', d: '--alphas-white-2' },
      { t: '--fill-transparent-hover',  l: '--alphas-black-2', d: '--alphas-white-3' },
      { t: '--fill-transparent-active', l: '--alphas-black-3', d: '--alphas-white-4' },
    ],
    'Faint (Brand)': [
      { t: '--fill-faint-brand',        l: '--alphas-blue-1', d: '--alphas-blue-2' },
      { t: '--fill-faint-brand-hover',  l: '--alphas-blue-2', d: '--alphas-blue-3' },
      { t: '--fill-faint-brand-active', l: '--alphas-blue-3', d: '--alphas-blue-4' },
    ],
    'Faint (Purple)': [
      { t: '--fill-faint-purple',        l: '--alphas-purple-1', d: '--alphas-purple-2' },
      { t: '--fill-faint-purple-hover',  l: '--alphas-purple-2', d: '--alphas-purple-3' },
      { t: '--fill-faint-purple-active', l: '--alphas-purple-3', d: '--alphas-purple-4' },
    ],
    'Faint (Pink)': [
      { t: '--fill-faint-pink',        l: '--alphas-pink-1', d: '--alphas-pink-2' },
      { t: '--fill-faint-pink-hover',  l: '--alphas-pink-2', d: '--alphas-pink-3' },
      { t: '--fill-faint-pink-active', l: '--alphas-pink-3', d: '--alphas-pink-4' },
    ],
    'Faint (Error)': [
      { t: '--fill-faint-error',        l: '--alphas-red-1', d: '--alphas-red-2' },
      { t: '--fill-faint-error-hover',  l: '--alphas-red-2', d: '--alphas-red-3' },
      { t: '--fill-faint-error-active', l: '--alphas-red-3', d: '--alphas-red-4' },
    ],
    'Faint (Warning)': [
      { t: '--fill-faint-warning',        l: '--alphas-yellow-1', d: '--alphas-yellow-2' },
      { t: '--fill-faint-warning-hover',  l: '--alphas-yellow-2', d: '--alphas-yellow-3' },
      { t: '--fill-faint-warning-active', l: '--alphas-yellow-3', d: '--alphas-yellow-4' },
    ],
    'Faint (Success)': [
      { t: '--fill-faint-success',        l: '--alphas-green-1', d: '--alphas-green-2' },
      { t: '--fill-faint-success-hover',  l: '--alphas-green-2', d: '--alphas-green-3' },
      { t: '--fill-faint-success-active', l: '--alphas-green-3', d: '--alphas-green-4' },
    ],
    'Brand (Blue)': [
      { t: '--fill-brand-solid',         l: '--solids-blue-light-9',  d: '--solids-blue-dark-9' },
      { t: '--fill-brand-solid-hover',   l: '--solids-blue-light-10', d: '--solids-blue-dark-10' },
      { t: '--fill-brand-subtle',        l: '--solids-blue-light-3',  d: '--solids-blue-dark-3' },
      { t: '--fill-brand-subtle-hover',  l: '--solids-blue-light-4',  d: '--solids-blue-dark-4' },
      { t: '--fill-brand-subtle-active', l: '--solids-blue-light-5',  d: '--solids-blue-dark-5' },
    ],
    'Purple': [
      { t: '--fill-purple-solid',         l: '--solids-purple-light-9',  d: '--solids-purple-dark-9' },
      { t: '--fill-purple-solid-hover',   l: '--solids-purple-light-10', d: '--solids-purple-dark-10' },
      { t: '--fill-purple-subtle',        l: '--solids-purple-light-3',  d: '--solids-purple-dark-3' },
      { t: '--fill-purple-subtle-hover',  l: '--solids-purple-light-4',  d: '--solids-purple-dark-4' },
      { t: '--fill-purple-subtle-active', l: '--solids-purple-light-5',  d: '--solids-purple-dark-5' },
    ],
    'Pink': [
      { t: '--fill-pink-solid',         l: '--solids-pink-light-9',  d: '--solids-pink-dark-9' },
      { t: '--fill-pink-solid-hover',   l: '--solids-pink-light-10', d: '--solids-pink-dark-10' },
      { t: '--fill-pink-subtle',        l: '--solids-pink-light-3',  d: '--solids-pink-dark-3' },
      { t: '--fill-pink-subtle-hover',  l: '--solids-pink-light-4',  d: '--solids-pink-dark-4' },
      { t: '--fill-pink-subtle-active', l: '--solids-pink-light-5',  d: '--solids-pink-dark-5' },
    ],
    'Error (Red)': [
      { t: '--fill-error-solid',         l: '--solids-red-light-9',  d: '--solids-red-dark-9' },
      { t: '--fill-error-solid-hover',   l: '--solids-red-light-10', d: '--solids-red-dark-10' },
      { t: '--fill-error-subtle',        l: '--solids-red-light-3',  d: '--solids-red-dark-3' },
      { t: '--fill-error-subtle-hover',  l: '--solids-red-light-4',  d: '--solids-red-dark-4' },
      { t: '--fill-error-subtle-active', l: '--solids-red-light-5',  d: '--solids-red-dark-5' },
    ],
    'Warning (Yellow)': [
      { t: '--fill-warning-solid',         l: '--solids-yellow-light-9',  d: '--solids-yellow-dark-9' },
      { t: '--fill-warning-solid-hover',   l: '--solids-yellow-light-10', d: '--solids-yellow-dark-10' },
      { t: '--fill-warning-subtle',        l: '--solids-yellow-light-3',  d: '--solids-yellow-dark-3' },
      { t: '--fill-warning-subtle-hover',  l: '--solids-yellow-light-4',  d: '--solids-yellow-dark-4' },
      { t: '--fill-warning-subtle-active', l: '--solids-yellow-light-5',  d: '--solids-yellow-dark-5' },
    ],
    'Success (Green)': [
      { t: '--fill-success-solid',         l: '--solids-green-light-9',  d: '--solids-green-dark-9' },
      { t: '--fill-success-solid-hover',   l: '--solids-green-light-10', d: '--solids-green-dark-10' },
      { t: '--fill-success-subtle',        l: '--solids-green-light-3',  d: '--solids-green-dark-3' },
      { t: '--fill-success-subtle-hover',  l: '--solids-green-light-4',  d: '--solids-green-dark-4' },
      { t: '--fill-success-subtle-active', l: '--solids-green-light-5',  d: '--solids-green-dark-5' },
    ],
    'Match — Base': [
      { t: '--fill-match-base',        l: '--solids-neutral-light-1', d: '--solids-neutral-dark-1' },
      { t: '--fill-match-base-hover',  l: '--solids-neutral-light-2', d: '--solids-neutral-dark-2' },
      { t: '--fill-match-base-active', l: '--solids-neutral-light-3', d: '--solids-neutral-dark-3' },
    ],
    'Match — Outset': [
      { t: '--fill-match-outset',        l: '--solids-misc-outset-light', d: '--solids-misc-outset-dark' },
      { t: '--fill-match-outset-hover',  l: '--solids-neutral-light-3',   d: '--solids-neutral-dark-1' },
      { t: '--fill-match-outset-active', l: '--solids-neutral-light-4',   d: '--solids-neutral-dark-2' },
    ],
    'Match — Raised': [
      { t: '--fill-match-raised',        l: '--solids-neutral-light-1', d: '--solids-neutral-dark-2' },
      { t: '--fill-match-raised-hover',  l: '--solids-neutral-light-2', d: '--solids-neutral-dark-3' },
      { t: '--fill-match-raised-active', l: '--solids-neutral-light-3', d: '--solids-neutral-dark-4' },
    ],
    'Match — Float': [
      { t: '--fill-match-float',        l: '--solids-neutral-light-1', d: '--solids-neutral-dark-3' },
      { t: '--fill-match-float-hover',  l: '--solids-neutral-light-2', d: '--solids-neutral-dark-4' },
      { t: '--fill-match-float-active', l: '--solids-neutral-light-3', d: '--solids-neutral-dark-5' },
    ],
    'Match — Outset Raised': [
      { t: '--fill-match-outset-raised',        l: '--solids-misc-outset-light', d: '--solids-neutral-dark-1' },
      { t: '--fill-match-outset-raised-hover',  l: '--solids-neutral-light-3',   d: '--solids-neutral-dark-2' },
      { t: '--fill-match-outset-raised-active', l: '--solids-neutral-light-4',   d: '--solids-neutral-dark-3' },
    ],
    'Disabled': [
      { t: '--fill-disabled',           l: '--solids-neutral-light-2', d: '--solids-neutral-dark-2' },
      { t: '--fill-disabled-on-raised', l: '--solids-neutral-light-2', d: '--solids-neutral-dark-3' },
      { t: '--fill-disabled-on-float',  l: '--solids-neutral-light-2', d: '--solids-neutral-dark-4' },
    ],
    'On Raised — Subtle': [
      { t: '--fill-subtle-on-raised',        l: '--solids-neutral-light-3', d: '--solids-neutral-dark-4' },
      { t: '--fill-subtle-on-raised-hover',  l: '--solids-neutral-light-4', d: '--solids-neutral-dark-5' },
      { t: '--fill-subtle-on-raised-active', l: '--solids-neutral-light-5', d: '--solids-neutral-dark-6' },
    ],
    'On Outset Raised — Subtle': [
      { t: '--fill-subtle-on-outset-raised',        l: '--solids-neutral-light-3', d: '--solids-neutral-dark-2' },
      { t: '--fill-subtle-on-outset-raised-hover',  l: '--solids-neutral-light-4', d: '--solids-neutral-dark-3' },
      { t: '--fill-subtle-on-outset-raised-active', l: '--solids-neutral-light-5', d: '--solids-neutral-dark-4' },
    ],
  },
  Border: {
    'Neutral': [
      { t: '--border-subtle',         l: '--solids-neutral-light-4',  d: '--solids-neutral-dark-4' },
      { t: '--border-subtle-hover',   l: '--solids-neutral-light-5',  d: '--solids-neutral-dark-5' },
      { t: '--border-subtle-active',  l: '--solids-neutral-light-6',  d: '--solids-neutral-dark-6' },
      { t: '--border-default',        l: '--solids-neutral-light-5',  d: '--solids-neutral-dark-5' },
      { t: '--border-default-hover',  l: '--solids-neutral-light-6',  d: '--solids-neutral-dark-6' },
      { t: '--border-default-active', l: '--solids-neutral-light-7',  d: '--solids-neutral-dark-7' },
      { t: '--border-strong',         l: '--solids-neutral-light-6',  d: '--solids-neutral-dark-6' },
      { t: '--border-heavy',          l: '--solids-neutral-light-7',  d: '--solids-neutral-dark-7' },
      { t: '--border-disabled',       l: '--alphas-black-2',          d: '--alphas-white-2' },
      { t: '--border-selected',       l: '--solids-neutral-light-12', d: '--solids-neutral-dark-10' },
      { t: '--border-focus',          l: '--solids-blue-light-10',    d: '--solids-blue-dark-9' },
      { t: '--border-empty',          l: '--solids-neutral-light-1',  d: '--solids-neutral-dark-1' },
    ],
    'Outset': [
      { t: '--border-outset',        l: '--solids-neutral-light-4', d: '--solids-neutral-dark-3' },
      { t: '--border-outset-hover',  l: '--solids-neutral-light-5', d: '--solids-neutral-dark-4' },
      { t: '--border-outset-active', l: '--solids-neutral-light-6', d: '--solids-neutral-dark-5' },
    ],
    'Brand (Blue)': [
      { t: '--border-brand-subtle',         l: '--solids-blue-light-4', d: '--solids-blue-dark-4' },
      { t: '--border-brand-subtle-hover',   l: '--solids-blue-light-5', d: '--solids-blue-dark-5' },
      { t: '--border-brand-subtle-active',  l: '--solids-blue-light-6', d: '--solids-blue-dark-6' },
      { t: '--border-brand-default',        l: '--solids-blue-light-5', d: '--solids-blue-dark-5' },
      { t: '--border-brand-default-hover',  l: '--solids-blue-light-6', d: '--solids-blue-dark-6' },
      { t: '--border-brand-default-active', l: '--solids-blue-light-7', d: '--solids-blue-dark-7' },
      { t: '--border-brand-strong',         l: '--solids-blue-light-6', d: '--solids-blue-dark-6' },
    ],
    'Purple': [
      { t: '--border-purple-subtle',         l: '--solids-purple-light-4', d: '--solids-purple-dark-4' },
      { t: '--border-purple-subtle-hover',   l: '--solids-purple-light-5', d: '--solids-purple-dark-5' },
      { t: '--border-purple-subtle-active',  l: '--solids-purple-light-6', d: '--solids-purple-dark-6' },
      { t: '--border-purple-default',        l: '--solids-purple-light-5', d: '--solids-purple-dark-5' },
      { t: '--border-purple-default-hover',  l: '--solids-purple-light-6', d: '--solids-purple-dark-6' },
      { t: '--border-purple-default-active', l: '--solids-purple-light-7', d: '--solids-purple-dark-7' },
      { t: '--border-purple-strong',         l: '--solids-purple-light-6', d: '--solids-purple-dark-6' },
    ],
    'Pink': [
      { t: '--border-pink-subtle',         l: '--solids-pink-light-4', d: '--solids-pink-dark-4' },
      { t: '--border-pink-subtle-hover',   l: '--solids-pink-light-5', d: '--solids-pink-dark-5' },
      { t: '--border-pink-subtle-active',  l: '--solids-pink-light-6', d: '--solids-pink-dark-6' },
      { t: '--border-pink-default',        l: '--solids-pink-light-5', d: '--solids-pink-dark-5' },
      { t: '--border-pink-default-hover',  l: '--solids-pink-light-6', d: '--solids-pink-dark-6' },
      { t: '--border-pink-default-active', l: '--solids-pink-light-7', d: '--solids-pink-dark-7' },
      { t: '--border-pink-strong',         l: '--solids-pink-light-6', d: '--solids-pink-dark-6' },
    ],
    'Error (Red)': [
      { t: '--border-error-subtle',         l: '--solids-red-light-4', d: '--solids-red-dark-4' },
      { t: '--border-error-subtle-hover',   l: '--solids-red-light-5', d: '--solids-red-dark-5' },
      { t: '--border-error-subtle-active',  l: '--solids-red-light-6', d: '--solids-red-dark-6' },
      { t: '--border-error-default',        l: '--solids-red-light-5', d: '--solids-red-dark-5' },
      { t: '--border-error-default-hover',  l: '--solids-red-light-6', d: '--solids-red-dark-6' },
      { t: '--border-error-default-active', l: '--solids-red-light-7', d: '--solids-red-dark-7' },
      { t: '--border-error-strong',         l: '--solids-red-light-6', d: '--solids-red-dark-6' },
    ],
    'Warning (Yellow)': [
      { t: '--border-warning-subtle',         l: '--solids-yellow-light-4', d: '--solids-yellow-dark-4' },
      { t: '--border-warning-subtle-hover',   l: '--solids-yellow-light-5', d: '--solids-yellow-dark-5' },
      { t: '--border-warning-subtle-active',  l: '--solids-yellow-light-6', d: '--solids-yellow-dark-6' },
      { t: '--border-warning-default',        l: '--solids-yellow-light-5', d: '--solids-yellow-dark-5' },
      { t: '--border-warning-default-hover',  l: '--solids-yellow-light-6', d: '--solids-yellow-dark-6' },
      { t: '--border-warning-default-active', l: '--solids-yellow-light-7', d: '--solids-yellow-dark-7' },
      { t: '--border-warning-strong',         l: '--solids-yellow-light-6', d: '--solids-yellow-dark-6' },
    ],
    'Success (Green)': [
      { t: '--border-success-subtle',         l: '--solids-green-light-4', d: '--solids-green-dark-4' },
      { t: '--border-success-subtle-hover',   l: '--solids-green-light-5', d: '--solids-green-dark-5' },
      { t: '--border-success-subtle-active',  l: '--solids-green-light-6', d: '--solids-green-dark-6' },
      { t: '--border-success-default',        l: '--solids-green-light-5', d: '--solids-green-dark-5' },
      { t: '--border-success-default-hover',  l: '--solids-green-light-6', d: '--solids-green-dark-6' },
      { t: '--border-success-default-active', l: '--solids-green-light-7', d: '--solids-green-dark-7' },
      { t: '--border-success-strong',         l: '--solids-green-light-6', d: '--solids-green-dark-6' },
    ],
    'On Raised': [
      { t: '--border-on-raised',        l: '--solids-neutral-light-4', d: '--solids-neutral-dark-5' },
      { t: '--border-on-raised-hover',  l: '--solids-neutral-light-5', d: '--solids-neutral-dark-6' },
      { t: '--border-on-raised-active', l: '--solids-neutral-light-6', d: '--solids-neutral-dark-7' },
    ],
    'On Float': [
      { t: '--border-on-float',       l: '--solids-neutral-light-4', d: '--solids-neutral-dark-6' },
      { t: '--border-on-float-hover', l: '--solids-neutral-light-5', d: '--solids-neutral-dark-7' },
    ],
    'On Outset Raised': [
      { t: '--border-on-outset-raised',        l: '--solids-neutral-light-5', d: '--solids-neutral-dark-4' },
      { t: '--border-on-outset-raised-hover',  l: '--solids-neutral-light-6', d: '--solids-neutral-dark-5' },
      { t: '--border-on-outset-raised-active', l: '--solids-neutral-light-7', d: '--solids-neutral-dark-6' },
    ],
  },
  Text: {
    'Hierarchy': [
      { t: '--text-primary',     l: '--solids-neutral-light-12', d: '--solids-neutral-dark-12' },
      { t: '--text-secondary',   l: '--solids-neutral-light-11', d: '--solids-neutral-dark-11' },
      { t: '--text-tertiary',    l: '--solids-neutral-light-10', d: '--solids-neutral-dark-10' },
      { t: '--text-disabled',    l: '--solids-neutral-light-8',  d: '--solids-neutral-dark-8' },
      { t: '--text-placeholder', l: '--solids-neutral-light-9',  d: '--solids-neutral-dark-10' },
    ],
    'Semantic': [
      { t: '--text-brand',   l: '--solids-blue-light-12',   d: '--solids-blue-dark-12' },
      { t: '--text-purple',  l: '--solids-purple-light-12', d: '--solids-purple-dark-12' },
      { t: '--text-pink',    l: '--solids-pink-light-12',   d: '--solids-pink-dark-12' },
      { t: '--text-error',   l: '--solids-red-light-12',    d: '--solids-red-dark-12' },
      { t: '--text-warning', l: '--solids-yellow-light-12', d: '--solids-yellow-dark-12' },
      { t: '--text-success', l: '--solids-green-light-12',  d: '--solids-green-dark-12' },
    ],
    'On Fill': [
      { t: '--text-on-fill-solid',          l: '--solids-neutral-light-1',  d: '--solids-neutral-dark-12' },
      { t: '--text-on-fill-inverse',        l: '--solids-neutral-light-1',  d: '--solids-neutral-dark-1' },
      { t: '--text-on-fill-brand-subtle',   l: '--solids-blue-light-11',    d: '--solids-blue-dark-11' },
      { t: '--text-on-fill-purple-subtle',  l: '--solids-purple-light-11',  d: '--solids-purple-dark-11' },
      { t: '--text-on-fill-pink-subtle',    l: '--solids-pink-light-11',    d: '--solids-pink-dark-11' },
      { t: '--text-on-fill-error-subtle',   l: '--solids-red-light-11',     d: '--solids-red-dark-11' },
      { t: '--text-on-fill-warning-subtle', l: '--solids-yellow-light-11',  d: '--solids-yellow-dark-11' },
      { t: '--text-on-fill-success-subtle', l: '--solids-green-light-11',   d: '--solids-green-dark-11' },
    ],
  },
  Icon: {
    'Hierarchy': [
      { t: '--icon-primary',   l: '--solids-neutral-light-12', d: '--solids-neutral-dark-12' },
      { t: '--icon-secondary', l: '--solids-neutral-light-11', d: '--solids-neutral-dark-11' },
      { t: '--icon-tertiary',  l: '--solids-neutral-light-10', d: '--solids-neutral-dark-10' },
      { t: '--icon-disabled',  l: '--solids-neutral-light-8',  d: '--solids-neutral-dark-8' },
    ],
    'Semantic': [
      { t: '--icon-brand',   l: '--solids-blue-light-11',   d: '--solids-blue-dark-11' },
      { t: '--icon-purple',  l: '--solids-purple-light-11', d: '--solids-purple-dark-11' },
      { t: '--icon-pink',    l: '--solids-pink-light-11',   d: '--solids-pink-dark-11' },
      { t: '--icon-error',   l: '--solids-red-light-11',    d: '--solids-red-dark-11' },
      { t: '--icon-warning', l: '--solids-yellow-light-11', d: '--solids-yellow-dark-11' },
      { t: '--icon-success', l: '--solids-green-light-11',  d: '--solids-green-dark-11' },
    ],
    'On Fill': [
      { t: '--icon-on-fill-inverse', l: '--solids-neutral-light-1', d: '--solids-neutral-dark-1' },
      { t: '--icon-on-fill-solid',   l: '--solids-neutral-light-1', d: '--solids-neutral-dark-12' },
    ],
  },
  Misc: {
    _flat: [
      { t: '--misc-backdrop-bg',       l: '--alphas-black-4', d: '--alphas-black-4' },
      { t: '--misc-backdrop-bg-heavy', l: '--alphas-black-5', d: '--alphas-black-5' },
    ]
  },
};

const SEM_DESCS: Record<string, string> = {
  Page:    'Full-app background. Never applied to individual elements.',
  Surface: 'Container backgrounds — hierarchy and elevation contexts.',
  Fill:    'Interactive element fills — always have rest/hover/active states.',
  Border:  'Border colors only — strengths: subtle → default → strong → heavy.',
  Text:    'All foreground content. Use text-on-fill-* when on a colored fill.',
  Icon:    'Same hierarchy as text. Separate tokens for independent theming.',
  Misc:    'Overlay/backdrop tokens only. Component tokens belong in component CSS.',
};

function buildPrimMap() {
  const P: Record<string, string> = {};
  Object.entries(SOLIDS).forEach(([f, { light, dark }]) => {
    light.forEach((h, i) => { P[`--solids-${f}-light-${i + 1}`] = h; });
    dark.forEach((h, i)  => { P[`--solids-${f}-dark-${i + 1}`]  = h; });
  });
  P['--solids-misc-outset-light'] = '#f9f9f9';
  P['--solids-misc-outset-dark']  = '#191919';
  Object.entries(ALPHAS).forEach(([n, { vals }]) =>
    vals.forEach((h, i) => { P[`--alphas-${n}-${i + 1}`] = h; })
  );
  return P;
}

function needsBorder(hex: string) {
  const h = hex.toLowerCase().replace('#', '').slice(0, 6);
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return r > 230 && g > 230 && b > 230;
}

function renderPage(root: HTMLElement) {
  const P = buildPrimMap();

  function el(tag: string, cls?: string, children?: string | Node[]) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (typeof children === 'string') n.textContent = children;
    else if (Array.isArray(children)) children.forEach(c => c && n.append(c));
    return n;
  }
  const div = (cls: string, children?: Node[]) => el('div', cls, children) as HTMLDivElement;
  const span = (cls: string, text: string) => { const s = el('span', cls); s.textContent = text; return s; };

  function sectionLabel(str: string) {
    return div('ds-section-label', [
      div('ds-section-label-line'),
      span('ds-section-label-text', str),
      div('ds-section-label-line'),
    ]);
  }

  function primRef(primToken: string) {
    const hex = P[primToken] || '#cccccc';
    const short = primToken
      .replace('--solids-', '')
      .replace('--alphas-', 'alpha-')
      .replace('--solids-misc-', 'misc-');
    const dot = div('ds-prim-dot');
    dot.style.background = hex;
    if (needsBorder(hex)) dot.style.borderColor = 'rgba(0,0,0,0.15)';
    return div('ds-prim-ref', [dot, span('ds-prim-name', short)]);
  }

  function semTable(rows: { t: string; l: string; d: string }[]) {
    const wrap = document.createElement('div');
    wrap.append(
      div('ds-sem-table-head', [
        span('ds-sem-th', 'Token'),
        span('ds-sem-th', 'Light → Primitive'),
        span('ds-sem-th', 'Dark → Primitive'),
      ])
    );
    rows.forEach(row => {
      wrap.append(div('ds-sem-row', [
        span('ds-token-name', row.t),
        primRef(row.l),
        primRef(row.d),
      ]));
    });
    return wrap;
  }

  function semGroup(name: string, desc: string, data: Record<string, { t: string; l: string; d: string }[]>) {
    const g = div('ds-sem-group');
    g.append(el('div', 'ds-sem-group-title', name), el('div', 'ds-sem-group-desc', desc));
    const isFlat = data._flat;
    if (isFlat) {
      const sub = div('ds-sem-subsection');
      sub.append(semTable(isFlat));
      g.append(sub);
    } else {
      Object.entries(data).forEach(([subName, rows]) => {
        const sub = div('ds-sem-subsection');
        sub.append(el('div', 'ds-sem-sub-label', subName));
        sub.append(semTable(rows));
        g.append(sub);
      });
    }
    return g;
  }

  const page = div('ds-page');

  // Header
  const header = div('ds-header');
  header.innerHTML = `
    <div class="ds-header-eyebrow">Color Token Reference</div>
    <h1 class="ds-header-title">System Foundations</h1>
    <p class="ds-header-subtitle">Primitive &amp; Semantic Tokens · Light &amp; Dark Mode</p>
    <div class="ds-header-meta">
      <div class="ds-header-meta-item"><strong>Source:</strong> Figma System Foundations</div>
      <div class="ds-header-meta-item"><strong>Files:</strong> primitive-tokens.css &amp; semantic-tokens.css</div>
      <div class="ds-header-meta-item"><strong>7</strong> color families · <strong>12</strong> steps · light + dark</div>
      <div class="ds-header-meta-item"><strong>8</strong> alpha families</div>
    </div>
  `;
  page.append(header);

  // Rules
  const rulesSection = div('ds-section');
  rulesSection.append(sectionLabel('01 · Token Usage Rules'));
  const rulesGrid = div('ds-rules-grid');
  RULES.forEach((r, i) => {
    const card = div('ds-rule-card');
    card.append(
      span('ds-rule-tag', `Rule ${String(i + 1).padStart(2, '0')}`),
      el('div', 'ds-rule-name', r.name),
      el('div', 'ds-rule-body', r.body),
    );
    rulesGrid.append(card);
  });
  rulesSection.append(rulesGrid);
  rulesSection.append(el('div', 'ds-targets-header', 'Color Targets'));
  const tg = div('ds-targets-grid');
  TARGETS.forEach(t => {
    const pill = div('ds-target-pill');
    pill.append(el('div', 'ds-target-name', t.name), el('div', 'ds-target-desc', t.desc));
    tg.append(pill);
  });
  rulesSection.append(tg);
  page.append(rulesSection);

  // Solids and Alphas are rendered as React JSX (see solidsMountRef)
  const solidsMount = div('ds-solids-mount');
  page.append(solidsMount);

  // Primitives — Alphas

  // Primitives — Alphas
  const alphasSection = div('ds-section');
  alphasSection.append(sectionLabel('03 · Primitives — Alpha Scales'));
  const alphaGrid = div('ds-alpha-grid');
  Object.entries(ALPHAS).forEach(([name, { base, bg, dark, vals }]) => {
    const card = div('ds-alpha-card');
    if (name === 'white') card.setAttribute('data-theme', 'dark');
    if (name === 'black') card.setAttribute('data-theme', 'light');
    const hdr = div('ds-alpha-card-header');
    hdr.append(el('div', 'ds-alpha-card-name', `alpha-${name}`), el('div', 'ds-alpha-card-base', `base: ${base}`));
    const swGrid = div('ds-alpha-swatches-grid');
    vals.forEach((hex, i) => {
      const s = div('ds-asw');
      const chip = div('ds-asw-chip'); chip.style.background = hex;
      const stepEl = span('ds-asw-step', String(i + 1));
      s.append(chip, stepEl);
      swGrid.append(s);
    });
    card.append(hdr, swGrid);
    alphaGrid.append(card);
  });
  alphasSection.append(alphaGrid);
  page.append(alphasSection);

  // Semantics
  Object.entries(SEMANTICS).forEach(([name, data], i) => {
    const section = div('ds-section');
    section.append(sectionLabel(`${String(i + 4).padStart(2, '0')} · Semantic — ${name}`));
    section.append(semGroup(name, SEM_DESCS[name], data));
    page.append(section);
  });

  root.append(page);
  return solidsMount;
}

export default function DesignSystemPage() {
  const contentRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [solidsMountEl, setSolidsMountEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (contentRef.current && contentRef.current.childElementCount === 0) {
      const mount = renderPage(contentRef.current);
      setSolidsMountEl(mount);
    }
  }, []);

  const solidsJSX = (
    <>
      <div className="ds-section">
        <div className="ds-section-label">
          <div className="ds-section-label-line" />
          <span className="ds-section-label-text">02 · Primitives — Solid Scales</span>
          <div className="ds-section-label-line" />
        </div>
        <div className="ds-prim-card">
          <div className="ds-prim-card-header">
            <div className="ds-prim-card-title">7 Color Families · 12 Steps Each</div>
            <div className="ds-prim-card-hint">See radix UI for primitive color scale documentation.</div>
          </div>
          {Object.entries(SOLIDS).map(([family, { light, dark }]) => (
            <>
              <ColorRow key={`${family}-light`} label={`${family}-light`} colors={light} mode="light" />
              <ColorRow key={`${family}-dark`} label={`${family}-dark`} colors={dark} mode="dark" />
            </>
          ))}
          <div className="ds-color-row">
            <span className="ds-row-label">misc</span>
            <div className="ds-swatches">
              <div className="ds-sw" data-mode="light">
                <div className="ds-sw-chip" style={{ background: '#f9f9f9', border: '1px solid rgba(0,0,0,0.1)' }} />
                <span className="ds-sw-step">outset-light</span>
                <span className="ds-sw-hex">#f9f9f9</span>
              </div>
              <div className="ds-sw" data-mode="dark">
                <div className="ds-sw-chip" style={{ background: '#191919' }} />
                <span className="ds-sw-step">outset-dark</span>
                <span className="ds-sw-hex">#191919</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="ds-root" data-theme={theme}>
      <button
        className="ds-theme-toggle"
        onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
        aria-label="Toggle theme"
      >
        {theme === 'light' ? 'Dark' : 'Light'}
      </button>
      <div ref={contentRef} />
      {solidsMountEl && createPortal(solidsJSX, solidsMountEl)}
    </div>
  );
}
