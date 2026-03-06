# Design System Specs
**Source:** Figma System Foundations — *Ideation* collection
**Token files:** `primitive-tokens.css`, `semantic-tokens.css`

---

## Token Usage Rules

### 1. Page
Used exclusively as the full-app background color. Never applied to individual elements or containers. It is not a token components should reference — only the root layout or `<body>` background should use it. Exposed to users only as a last resort (e.g., truly empty states spanning the entire viewport).

### 2. Surface
Applied to containers that sit on top of the page or a parent container. Surface tokens express hierarchy and elevation. Every nested container should pick the surface token that corresponds to its elevation relative to its parent — not just any surface token. Do not use fill tokens as background colors for containers; surface tokens serve that role.

Available targets: `base`, `outset`, `raised`, `float`, `outset-raised`, and semantic surfaces for `brand`, `purple`, `pink`, `error`, `warning`, `success` in `subtle` and `default` strengths.

### 3. Fill
Applied to interactive elements (buttons, toggles, chips, tags, etc.) that sit on a surface. Fill tokens are interactive tokens — they always have rest, hover, and active states. Never use fill tokens as backgrounds for non-interactive containers.

Four categories:
- **`solid`** — Opaque, high-contrast fills. Used for primary or prominent interactive elements.
- **`subtle`** — Softer fills at a lower step on the color scale. Used for secondary interactive elements.
- **`transparent`** — Semi-transparent fills using alpha primitives. Used for ghost or low-emphasis interactive elements. Note: transparent fills may look inconsistent when placed on different surface levels — prefer `match-*` fills when surface context varies.
- **`match-*`** — Rest-state color exactly matches the parent surface. The element is visually invisible at rest, becoming visible only on hover/active. Preferred over `fill-transparent-*` for ghost-style elements when surface awareness matters.

Available color targets: neutral (implied), `inverse`, `brand`, `purple`, `pink`, `error`, `warning`, `success`.
Available states: rest, `-hover`, `-active`.

### 4. Border
Used for border colors only — never for text, fills, or backgrounds. Available strengths: `subtle`, `default`, `strong`, `heavy` (strongest). Border tokens are interactive when needed: hover, active, focus, and selected states are defined separately. Special-purpose states: `focus`, `selected`, `disabled`, `empty` (invisible border, reserves space).

`on-*` variants are explicitly paired with a named surface elevation — use these when you know the surface context precisely.

Color targets mirror the semantic surface palette: neutral, `brand`, `purple`, `pink`, `error`, `warning`, `success`.

### 5. Text
Applied to all foreground content: text labels, numerics, and any non-fill foreground values. Organized by attention hierarchy — use the lowest hierarchy that still meets contrast needs.

Hierarchy: `primary` → `secondary` → `tertiary` → `disabled` → `placeholder`
Semantic targets: `brand`, `purple`, `error`, `warning`, `success`
`on-fill-*` variants: used when text sits directly on a fill token (e.g., a button label on `fill-brand-solid`). Never use a standard text token on a colored fill — use the appropriate `text-on-fill-*` token instead.

### 6. Icon
Same hierarchy and semantic targets as text. Icon tokens are distinct from text tokens to allow independent theming. Use `icon-on-fill-inverse` and `icon-on-fill-inverse-2` for icons on inverse-colored fills (the `‑2` variant is for the secondary icon in that context).

### 7. Misc
Reserved for tokens that don't belong in any category above. Currently limited to overlay and backdrop tokens (`--misc-backdrop-bg`, `--misc-backdrop-bg-heavy`). Component-specific tokens that can't be categorized should be defined locally in the component's own CSS, not in semantic-tokens.

---

## Color Targets

| Target | Meaning |
|---|---|
| `base` | Main content area of the app |
| `outset` | Navigation sidebar / outset panel |
| *(neutral)* | Omitted from names — implied when no color is specified and the primitive is grayscale |
| `inverse` | The opposite of the current mode (dark on light, light on dark) |
| `brand` | Primary brand color — blue |
| `purple` | Purple accent |
| `pink` | Pink accent |
| `error` | Error and critical states |
| `warning` | Warning states |
| `success` | Success states |
| `transparent` | Alpha-based, context-sensitive overlays (use `match-*` when surface varies) |

---

## Elevation Targets

| Target | Meaning |
|---|---|
| `raised` | One level above the base surface (e.g., cards, inline panels) |
| `float` | Highest elevation (modals, popovers, dropdowns, tooltips) |

**Dark mode note:** Elevated surfaces (`raised`, `float`) are intentionally set to a brighter neutral step than `base` to convey elevation without drop shadows.

---

## Relationship Modifiers

| Modifier | Meaning |
|---|---|
| `on` | Token is designed specifically for use on top of a named surface or elevation target. Choosing the wrong `on-*` pairing will produce incorrect contrast. |
| `match` | Rest-state color is identical to the named surface — element is invisible at rest and appears on interaction. |

---

---

## Primitive Tokens

Primitives are raw palette values. Do not use them directly in components — always reference semantic tokens.

Each color family has 12 steps: 1 (lightest/most subtle) → 12 (darkest/most expressive). Step 9 is typically the brand/vivid solid value. Light and dark scales are separate palettes optimized for their respective modes.

---

### Neutral

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-neutral-light-1` | `#ffffff` | `--solids-neutral-dark-1` | `#202020` |
| `--solids-neutral-light-2` | `#f9f9f9` | `--solids-neutral-dark-2` | `#272727` |
| `--solids-neutral-light-3` | `#f0f0f0` | `--solids-neutral-dark-3` | `#2f2f2f` |
| `--solids-neutral-light-4` | `#e8e8e8` | `--solids-neutral-dark-4` | `#353535` |
| `--solids-neutral-light-5` | `#e0e0e0` | `--solids-neutral-dark-5` | `#3c3c3c` |
| `--solids-neutral-light-6` | `#d9d9d9` | `--solids-neutral-dark-6` | `#444444` |
| `--solids-neutral-light-7` | `#cecece` | `--solids-neutral-dark-7` | `#505050` |
| `--solids-neutral-light-8` | `#bbbbbb` | `--solids-neutral-dark-8` | `#676767` |
| `--solids-neutral-light-9` | `#8d8d8d` | `--solids-neutral-dark-9` | `#747474` |
| `--solids-neutral-light-10` | `#838383` | `--solids-neutral-dark-10` | `#7f7f7f` |
| `--solids-neutral-light-11` | `#646464` | `--solids-neutral-dark-11` | `#b6b6b6` |
| `--solids-neutral-light-12` | `#202020` | `--solids-neutral-dark-12` | `#eeeeee` |

---

### Blue (Brand)

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-blue-light-1` | `#fdfdfe` | `--solids-blue-dark-1` | `#151825` |
| `--solids-blue-light-2` | `#f7f9ff` | `--solids-blue-dark-2` | `#161b2b` |
| `--solids-blue-light-3` | `#edf2ff` | `--solids-blue-dark-3` | `#1d264d` |
| `--solids-blue-light-4` | `#e1e9ff` | `--solids-blue-dark-4` | `#232e66` |
| `--solids-blue-light-5` | `#d2deff` | `--solids-blue-dark-5` | `#2a3777` |
| `--solids-blue-light-6` | `#c0d0ff` | `--solids-blue-dark-6` | `#334286` |
| `--solids-blue-light-7` | `#abbdfc` | `--solids-blue-dark-7` | `#3d4e9a` |
| `--solids-blue-light-8` | `#8da3f3` | `--solids-blue-dark-8` | `#485bb5` |
| `--solids-blue-light-9` | `#4a5ee0` | `--solids-blue-dark-9` | `#4a5ee0` |
| `--solids-blue-light-10` | `#4153c7` | `--solids-blue-dark-10` | `#4659b3` |
| `--solids-blue-light-11` | `#4457cb` | `--solids-blue-dark-11` | `#98b1ff` |
| `--solids-blue-light-12` | `#212b60` | `--solids-blue-dark-12` | `#d7e1ff` |

---

### Purple

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-purple-light-1` | `#fdfcff` | `--solids-purple-dark-1` | `#1a1626` |
| `--solids-purple-light-2` | `#faf8ff` | `--solids-purple-dark-2` | `#1e182d` |
| `--solids-purple-light-3` | `#f3efff` | `--solids-purple-dark-3` | `#2c1e4c` |
| `--solids-purple-light-4` | `#ebe3ff` | `--solids-purple-dark-4` | `#372164` |
| `--solids-purple-light-5` | `#e1d6ff` | `--solids-purple-dark-5` | `#402872` |
| `--solids-purple-light-6` | `#d5c6ff` | `--solids-purple-dark-6` | `#4b3281` |
| `--solids-purple-light-7` | `#c4b1ff` | `--solids-purple-dark-7` | `#5b4098` |
| `--solids-purple-light-8` | `#af92fe` | `--solids-purple-dark-8` | `#7451c0` |
| `--solids-purple-light-9` | `#8449eb` | `--solids-purple-dark-9` | `#8449eb` |
| `--solids-purple-light-10` | `#7541d2` | `--solids-purple-dark-10` | `#724ebd` |
| `--solids-purple-light-11` | `#733ecf` | `--solids-purple-dark-11` | `#bea3ff` |
| `--solids-purple-light-12` | `#391c6c` | `--solids-purple-dark-12` | `#e4dbff` |

---

### Pink

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-pink-light-1` | `#fffcfd` | `--solids-pink-dark-1` | `#1f1619` |
| `--solids-pink-light-2` | `#fef7f9` | `--solids-pink-dark-2` | `#25171c` |
| `--solids-pink-light-3` | `#ffe9f1` | `--solids-pink-dark-3` | `#3b1a28` |
| `--solids-pink-light-4` | `#fcdce8` | `--solids-pink-dark-4` | `#4f1731` |
| `--solids-pink-light-5` | `#f8cfdd` | `--solids-pink-dark-5` | `#5c1d3b` |
| `--solids-pink-light-6` | `#f1c0d2` | `--solids-pink-dark-6` | `#6c2947` |
| `--solids-pink-light-7` | `#e8adc3` | `--solids-pink-dark-7` | `#84385a` |
| `--solids-pink-light-8` | `#df95b2` | `--solids-pink-dark-8` | `#aa4974` |
| `--solids-pink-light-9` | `#db468e` | `--solids-pink-dark-9` | `#db468e` |
| `--solids-pink-light-10` | `#cc3882` | `--solids-pink-dark-10` | `#cc3782` |
| `--solids-pink-light-11` | `#c12f79` | `--solids-pink-dark-11` | `#ff89c0` |
| `--solids-pink-light-12` | `#62183c` | `--solids-pink-dark-12` | `#fed3e2` |

---

### Green (Success)

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-green-light-1` | `#fbfefd` | `--solids-green-dark-1` | `#131b18` |
| `--solids-green-light-2` | `#f4fbf7` | `--solids-green-dark-2` | `#16211c` |
| `--solids-green-light-3` | `#e4f7ee` | `--solids-green-dark-3` | `#143126` |
| `--solids-green-light-4` | `#d4f1e4` | `--solids-green-dark-4` | `#0f3e2e` |
| `--solids-green-light-5` | `#c2e9d7` | `--solids-green-dark-5` | `#144a37` |
| `--solids-green-light-6` | `#acdec8` | `--solids-green-dark-6` | `#1e5743` |
| `--solids-green-light-7` | `#8cceb2` | `--solids-green-dark-7` | `#286851` |
| `--solids-green-light-8` | `#5cb996` | `--solids-green-dark-8` | `#2f7e61` |
| `--solids-green-light-9` | `#2ea37c` | `--solids-green-dark-9` | `#2ea37c` |
| `--solids-green-light-10` | `#259671` | `--solids-green-dark-10` | `#1a9670` |
| `--solids-green-light-11` | `#00805c` | `--solids-green-dark-11` | `#63d1a7` |
| `--solids-green-light-12` | `#1d3b2f` | `--solids-green-dark-12` | `#adf0d3` |

---

### Yellow (Warning)

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-yellow-light-1` | `#fefdfa` | `--solids-yellow-dark-1` | `#1b1913` |
| `--solids-yellow-light-2` | `#fffbea` | `--solids-yellow-dark-2` | `#201e15` |
| `--solids-yellow-light-3` | `#fff6bc` | `--solids-yellow-dark-3` | `#2e290d` |
| `--solids-yellow-light-4` | `#ffee9a` | `--solids-yellow-dark-4` | `#3a3000` |
| `--solids-yellow-light-5` | `#ffe479` | `--solids-yellow-dark-5` | `#443900` |
| `--solids-yellow-light-6` | `#f3d672` | `--solids-yellow-dark-6` | `#50450a` |
| `--solids-yellow-light-7` | `#e1c76e` | `--solids-yellow-dark-7` | `#63571c` |
| `--solids-yellow-light-8` | `#ceb045` | `--solids-yellow-dark-8` | `#7c6e25` |
| `--solids-yellow-light-9` | `#ffdd00` | `--solids-yellow-dark-9` | `#ffdd00` |
| `--solids-yellow-light-10` | `#fed531` | `--solids-yellow-dark-10` | `#f1d434` |
| `--solids-yellow-light-11` | `#927500` | `--solids-yellow-dark-11` | `#f7d93c` |
| `--solids-yellow-light-12` | `#443c21` | `--solids-yellow-dark-12` | `#f7ecb5` |

---

### Red (Error / Critical)

| Token | Light Hex | Token | Dark Hex |
|---|---|---|---|
| `--solids-red-light-1` | `#fffcfc` | `--solids-red-dark-1` | `#1f1716` |
| `--solids-red-light-2` | `#fff7f7` | `--solids-red-dark-2` | `#251817` |
| `--solids-red-light-3` | `#ffebea` | `--solids-red-dark-3` | `#3f1616` |
| `--solids-red-light-4` | `#ffdcd9` | `--solids-red-dark-4` | `#531215` |
| `--solids-red-light-5` | `#ffcdca` | `--solids-red-dark-5` | `#63181b` |
| `--solids-red-light-6` | `#febdb9` | `--solids-red-dark-6` | `#742526` |
| `--solids-red-light-7` | `#f5a9a5` | `--solids-red-dark-7` | `#8d3435` |
| `--solids-red-light-8` | `#eb8f8b` | `--solids-red-dark-8` | `#b54546` |
| `--solids-red-light-9` | `#e5484d` | `--solids-red-dark-9` | `#e5484d` |
| `--solids-red-light-10` | `#d73840` | `--solids-red-dark-10` | `#d63941` |
| `--solids-red-light-11` | `#cc2e39` | `--solids-red-dark-11` | `#ff8f8b` |
| `--solids-red-light-12` | `#64181b` | `--solids-red-dark-12` | `#ffd2ce` |

---

### Misc Solids

| Token | Hex | Usage |
|---|---|---|
| `--solids-misc-outset-light` | `#f9f9f9` | Outset surface (sidebar) in light mode |
| `--solids-misc-outset-dark` | `#191919` | Outset surface (sidebar) in dark mode |

---

### Alpha — Black (for light mode overlays)

Base color: `#191919`

| Token | Hex | Opacity |
|---|---|---|
| `--alphas-black-1` | `#1919190d` | ~5% |
| `--alphas-black-2` | `#1919191a` | ~10% |
| `--alphas-black-3` | `#19191926` | ~15% |
| `--alphas-black-4` | `#19191933` | ~20% |
| `--alphas-black-5` | `#1919194d` | ~30% |
| `--alphas-black-6` | `#19191966` | ~40% |
| `--alphas-black-7` | `#19191980` | ~50% |
| `--alphas-black-8` | `#19191999` | ~60% |
| `--alphas-black-9` | `#191919b3` | ~70% |
| `--alphas-black-10` | `#191919cc` | ~80% |
| `--alphas-black-11` | `#191919e6` | ~90% |
| `--alphas-black-12` | `#191919f2` | ~95% |

---

### Alpha — White (for dark mode overlays)

Base color: `#ffffff`

| Token | Hex | Opacity |
|---|---|---|
| `--alphas-white-1` | `#ffffff0d` | ~5% |
| `--alphas-white-2` | `#ffffff1a` | ~10% |
| `--alphas-white-3` | `#ffffff26` | ~15% |
| `--alphas-white-4` | `#ffffff33` | ~20% |
| `--alphas-white-5` | `#ffffff4d` | ~30% |
| `--alphas-white-6` | `#ffffff66` | ~40% |
| `--alphas-white-7` | `#ffffff80` | ~50% |
| `--alphas-white-8` | `#ffffff99` | ~60% |
| `--alphas-white-9` | `#ffffffb3` | ~70% |
| `--alphas-white-10` | `#ffffffcc` | ~80% |
| `--alphas-white-11` | `#ffffffe6` | ~90% |
| `--alphas-white-12` | `#fffffff2` | ~95% |

---

### Alpha — Blue

Base color: `#4a5ee0`

| Token | Hex |
|---|---|
| `--alphas-blue-1` | `#4a5ee00d` |
| `--alphas-blue-2` | `#4a5ee01a` |
| `--alphas-blue-3` | `#4a5ee026` |
| `--alphas-blue-4` | `#4a5ee033` |
| `--alphas-blue-5` | `#4a5ee04d` |
| `--alphas-blue-6` | `#4a5ee066` |
| `--alphas-blue-7` | `#4a5ee080` |
| `--alphas-blue-8` | `#4a5ee099` |
| `--alphas-blue-9` | `#4a5ee0b3` |
| `--alphas-blue-10` | `#4a5ee0cc` |
| `--alphas-blue-11` | `#4a5ee0e6` |
| `--alphas-blue-12` | `#4a5ee0f2` |

---

### Alpha — Purple

Base color: `#8449eb`

| Token | Hex |
|---|---|
| `--alphas-purple-1` | `#8449eb0d` |
| `--alphas-purple-2` | `#8449eb1a` |
| `--alphas-purple-3` | `#8449eb26` |
| `--alphas-purple-4` | `#8449eb33` |
| `--alphas-purple-5` | `#8449eb4d` |
| `--alphas-purple-6` | `#8449eb66` |
| `--alphas-purple-7` | `#8449eb80` |
| `--alphas-purple-8` | `#8449eb99` |
| `--alphas-purple-9` | `#8449ebb3` |
| `--alphas-purple-10` | `#8449ebcc` |
| `--alphas-purple-11` | `#8449ebe6` |
| `--alphas-purple-12` | `#8449ebf2` |

---

### Alpha — Pink

Base color: `#db468e` (steps 1–11); step 12 uses base `#fed3e2` (the light-12 solid)

| Token | Hex |
|---|---|
| `--alphas-pink-1` | `#db468e0d` |
| `--alphas-pink-2` | `#db468e1a` |
| `--alphas-pink-3` | `#db468e26` |
| `--alphas-pink-4` | `#db468e33` |
| `--alphas-pink-5` | `#db468e4d` |
| `--alphas-pink-6` | `#db468e66` |
| `--alphas-pink-7` | `#db468e80` |
| `--alphas-pink-8` | `#db468e99` |
| `--alphas-pink-9` | `#db468eb3` |
| `--alphas-pink-10` | `#db468ecc` |
| `--alphas-pink-11` | `#db468ee6` |
| `--alphas-pink-12` | `#fed3e2f2` *(base shifted to pink-light-12)* |

---

### Alpha — Green

Base color: `#2ea37c`

| Token | Hex |
|---|---|
| `--alphas-green-1` | `#2ea37c0d` |
| `--alphas-green-2` | `#2ea37c1a` |
| `--alphas-green-3` | `#2ea37c26` |
| `--alphas-green-4` | `#2ea37c33` |
| `--alphas-green-5` | `#2ea37c4d` |
| `--alphas-green-6` | `#2ea37c66` |
| `--alphas-green-7` | `#2ea37c80` |
| `--alphas-green-8` | `#2ea37c99` |
| `--alphas-green-9` | `#2ea37cb3` |
| `--alphas-green-10` | `#2ea37ccc` |
| `--alphas-green-11` | `#2ea37ce6` |
| `--alphas-green-12` | `#2ea37cf2` |

---

### Alpha — Yellow

Base color: `#ffdd00`

| Token | Hex |
|---|---|
| `--alphas-yellow-1` | `#ffdd000d` |
| `--alphas-yellow-2` | `#ffdd001a` |
| `--alphas-yellow-3` | `#ffdd0026` |
| `--alphas-yellow-4` | `#ffdd0033` |
| `--alphas-yellow-5` | `#ffdd004d` |
| `--alphas-yellow-6` | `#ffdd0066` |
| `--alphas-yellow-7` | `#ffdd0080` |
| `--alphas-yellow-8` | `#ffdd0099` |
| `--alphas-yellow-9` | `#ffdd00b3` |
| `--alphas-yellow-10` | `#ffdd00cc` |
| `--alphas-yellow-11` | `#ffdd00e6` |
| `--alphas-yellow-12` | `#ffdd00f2` |

---

### Alpha — Red

Base color: `#e5484d`

| Token | Hex |
|---|---|
| `--alphas-red-1` | `#e5484d0d` |
| `--alphas-red-2` | `#e5484d1a` |
| `--alphas-red-3` | `#e5484d26` |
| `--alphas-red-4` | `#e5484d33` |
| `--alphas-red-5` | `#e5484d4d` |
| `--alphas-red-6` | `#e5484d66` |
| `--alphas-red-7` | `#e5484d80` |
| `--alphas-red-8` | `#e5484d99` |
| `--alphas-red-9` | `#e5484db3` |
| `--alphas-red-10` | `#e5484dcc` |
| `--alphas-red-11` | `#e5484de6` |
| `--alphas-red-12` | `#e5484df2` |

---

---

## Semantic Tokens

Semantic tokens alias primitives. They must never hardcode a hex value — always reference a primitive token via `var()`.

Light mode is defined on `:root`. Dark mode is defined on `[data-theme="dark"]` on `<html>`. Tokens listed below show their aliased primitive for both modes.

---

### Page

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--page` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` |

---

### Surface

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--surface-base` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` |
| `--surface-outset` | `--solids-misc-outset-light` | `--solids-misc-outset-dark` |
| `--surface-raised` | `--solids-neutral-light-1` | `--solids-neutral-dark-2` |
| `--surface-float` | `--solids-neutral-light-1` | `--solids-neutral-dark-3` |
| `--surface-outset-raised` | `--solids-neutral-light-2` | `--solids-neutral-dark-1` |
| `--surface-disabled` | `--alphas-black-1` | `--alphas-white-1` |
| `--surface-brand-subtle` | `--alphas-blue-1` | `--alphas-blue-1` |
| `--surface-brand-default` | `--alphas-blue-2` | `--alphas-blue-2` |
| `--surface-purple-subtle` | `--alphas-purple-1` | `--alphas-purple-1` |
| `--surface-purple-default` | `--alphas-purple-2` | `--alphas-purple-2` |
| `--surface-pink-subtle` | `--alphas-pink-1` | `--alphas-pink-1` |
| `--surface-pink-default` | `--alphas-pink-2` | `--alphas-pink-2` |
| `--surface-error-subtle` | `--alphas-red-1` | `--alphas-red-1` |
| `--surface-error-default` | `--alphas-red-2` | `--alphas-red-2` |
| `--surface-warning-subtle` | `--alphas-yellow-1` | `--alphas-yellow-1` |
| `--surface-warning-default` | `--alphas-yellow-2` | `--alphas-yellow-2` |
| `--surface-success-subtle` | `--alphas-green-1` | `--alphas-green-1` |
| `--surface-success-default` | `--alphas-green-2` | `--alphas-green-2` |

---

### Fill

#### Neutral

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-subtle` | `--solids-neutral-light-3` | `--solids-neutral-dark-3` |
| `--fill-subtle-hover` | `--solids-neutral-light-4` | `--solids-neutral-dark-4` |
| `--fill-subtle-active` | `--solids-neutral-light-5` | `--solids-neutral-dark-5` |
| `--fill-solid` | `--solids-neutral-light-9` | `--solids-neutral-dark-9` |
| `--fill-solid-hover` | `--solids-neutral-light-10` | `--solids-neutral-dark-10` |
| `--fill-inverse` | `--solids-neutral-dark-1` | `--solids-neutral-light-1` |
| `--fill-inverse-hover` | `--solids-neutral-dark-3` | `--solids-neutral-light-3` |
| `--fill-inverse-active` | `--solids-neutral-dark-4` | `--solids-neutral-light-4` |

#### Transparent (alpha-based)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-transparent` | `--alphas-black-1` | `--alphas-white-2` |
| `--fill-transparent-hover` | `--alphas-black-2` | `--alphas-white-3` |
| `--fill-transparent-active` | `--alphas-black-3` | `--alphas-white-4` |
| `--fill-transparent-brand` | `--alphas-blue-1` | `--alphas-blue-2` |
| `--fill-transparent-brand-hover` | `--alphas-blue-2` | `--alphas-blue-3` |
| `--fill-transparent-brand-active` | `--alphas-blue-3` | `--alphas-blue-4` |
| `--fill-transparent-purple` | `--alphas-purple-1` | `--alphas-purple-2` |
| `--fill-transparent-purple-hover` | `--alphas-purple-2` | `--alphas-purple-3` |
| `--fill-transparent-purple-active` | `--alphas-purple-3` | `--alphas-purple-4` |
| `--fill-transparent-pink` | `--alphas-pink-1` | `--alphas-pink-2` |
| `--fill-transparent-pink-hover` | `--alphas-pink-2` | `--alphas-pink-3` |
| `--fill-transparent-pink-active` | `--alphas-pink-3` | `--alphas-pink-4` |
| `--fill-transparent-error` | `--alphas-red-1` | `--alphas-red-2` |
| `--fill-transparent-error-hover` | `--alphas-red-2` | `--alphas-red-3` |
| `--fill-transparent-error-active` | `--alphas-red-3` | `--alphas-red-4` |
| `--fill-transparent-warning` | `--alphas-yellow-1` | `--alphas-yellow-2` |
| `--fill-transparent-warning-hover` | `--alphas-yellow-2` | `--alphas-yellow-3` |
| `--fill-transparent-warning-active` | `--alphas-yellow-3` | `--alphas-yellow-4` |
| `--fill-transparent-success` | `--alphas-green-1` | `--alphas-green-2` |
| `--fill-transparent-success-hover` | `--alphas-green-2` | `--alphas-green-3` |
| `--fill-transparent-success-active` | `--alphas-green-3` | `--alphas-green-4` |

#### Brand (Blue)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-brand-solid` | `--solids-blue-light-9` | `--solids-blue-dark-9` |
| `--fill-brand-solid-hover` | `--solids-blue-light-10` | `--solids-blue-dark-10` |
| `--fill-brand-subtle` | `--solids-blue-light-3` | `--solids-blue-dark-3` |
| `--fill-brand-subtle-hover` | `--solids-blue-light-4` | `--solids-blue-dark-4` |
| `--fill-brand-subtle-active` | `--solids-blue-light-5` | `--solids-blue-dark-5` |

#### Purple

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-purple-solid` | `--solids-purple-light-9` | `--solids-purple-dark-9` |
| `--fill-purple-solid-hover` | `--solids-purple-light-10` | `--solids-purple-dark-10` |
| `--fill-purple-subtle` | `--solids-purple-light-3` | `--solids-purple-dark-3` |
| `--fill-purple-subtle-hover` | `--solids-purple-light-4` | `--solids-purple-dark-4` |
| `--fill-purple-subtle-active` | `--solids-purple-light-5` | `--solids-purple-dark-5` |

#### Pink

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-pink-solid` | `--solids-pink-light-9` | `--solids-pink-dark-9` |
| `--fill-pink-solid-hover` | `--solids-pink-light-10` | `--solids-pink-dark-10` |
| `--fill-pink-subtle` | `--solids-pink-light-3` | `--solids-pink-dark-3` |
| `--fill-pink-subtle-hover` | `--solids-pink-light-4` | `--solids-pink-dark-4` |
| `--fill-pink-subtle-active` | `--solids-pink-light-5` | `--solids-pink-dark-5` |

#### Error (Red)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-error-solid` | `--solids-red-light-9` | `--solids-red-dark-9` |
| `--fill-error-solid-hover` | `--solids-red-light-10` | `--solids-red-dark-10` |
| `--fill-error-subtle` | `--solids-red-light-3` | `--solids-red-dark-3` |
| `--fill-error-subtle-hover` | `--solids-red-light-4` | `--solids-red-dark-4` |
| `--fill-error-subtle-active` | `--solids-red-light-5` | `--solids-red-dark-5` |

#### Warning (Yellow)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-warning-solid` | `--solids-yellow-light-9` | `--solids-yellow-dark-9` |
| `--fill-warning-solid-hover` | `--solids-yellow-light-10` | `--solids-yellow-dark-10` |
| `--fill-warning-subtle` | `--solids-yellow-light-3` | `--solids-yellow-dark-3` |
| `--fill-warning-subtle-hover` | `--solids-yellow-light-4` | `--solids-yellow-dark-4` |
| `--fill-warning-subtle-active` | `--solids-yellow-light-5` | `--solids-yellow-dark-5` |

#### Success (Green)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-success-solid` | `--solids-green-light-9` | `--solids-green-dark-9` |
| `--fill-success-solid-hover` | `--solids-green-light-10` | `--solids-green-dark-10` |
| `--fill-success-subtle` | `--solids-green-light-3` | `--solids-green-dark-3` |
| `--fill-success-subtle-hover` | `--solids-green-light-4` | `--solids-green-dark-4` |
| `--fill-success-subtle-active` | `--solids-green-light-5` | `--solids-green-dark-5` |

#### Match — Base

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-match-base` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` |
| `--fill-match-base-hover` | `--solids-neutral-light-2` | `--solids-neutral-dark-2` |
| `--fill-match-base-active` | `--solids-neutral-light-3` | `--solids-neutral-dark-3` |

#### Match — Outset

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-match-outset` | `--solids-misc-outset-light` | `--solids-misc-outset-dark` |
| `--fill-match-outset-hover` | `--solids-neutral-light-3` | `--solids-neutral-dark-1` |
| `--fill-match-outset-active` | `--solids-neutral-light-4` | `--solids-neutral-dark-2` |

#### Match — Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-match-raised` | `--solids-neutral-light-1` | `--solids-neutral-dark-2` |
| `--fill-match-raised-hover` | `--solids-neutral-light-2` | `--solids-neutral-dark-3` |
| `--fill-match-raised-active` | `--solids-neutral-light-3` | `--solids-neutral-dark-4` |

#### Match — Float

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-match-float` | `--solids-neutral-light-1` | `--solids-neutral-dark-3` |
| `--fill-match-float-hover` | `--solids-neutral-light-2` | `--solids-neutral-dark-4` |
| `--fill-match-float-active` | `--solids-neutral-light-3` | `--solids-neutral-dark-5` |

#### Match — Outset Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-match-outset-raised` | `--solids-misc-outset-light` | `--solids-neutral-dark-1` |
| `--fill-match-outset-raised-hover` | `--solids-neutral-light-3` | `--solids-neutral-dark-2` |
| `--fill-match-outset-raised-active` | `--solids-neutral-light-4` | `--solids-neutral-dark-3` |

#### Fill Subtle — On Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-subtle-on-raised` | `--solids-neutral-light-3` | `--solids-neutral-dark-4` |
| `--fill-subtle-on-raised-hover` | `--solids-neutral-light-4` | `--solids-neutral-dark-5` |
| `--fill-subtle-on-raised-active` | `--solids-neutral-light-5` | `--solids-neutral-dark-6` |

#### Fill Subtle — On Outset Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--fill-subtle-on-outset-raised` | `--solids-neutral-light-3` | `--solids-neutral-dark-2` |
| `--fill-subtle-on-outset-raised-hover` | `--solids-neutral-light-4` | `--solids-neutral-dark-3` |
| `--fill-subtle-on-outset-raised-active` | `--solids-neutral-light-5` | `--solids-neutral-dark-4` |

---

### Border

#### Neutral

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-subtle` | `--solids-neutral-light-4` | `--solids-neutral-dark-4` |
| `--border-subtle-hover` | `--solids-neutral-light-5` | `--solids-neutral-dark-5` |
| `--border-subtle-active` | `--solids-neutral-light-6` | `--solids-neutral-dark-6` |
| `--border-default` | `--solids-neutral-light-5` | `--solids-neutral-dark-5` |
| `--border-default-hover` | `--solids-neutral-light-6` | `--solids-neutral-dark-6` |
| `--border-default-active` | `--solids-neutral-light-7` | `--solids-neutral-dark-7` |
| `--border-strong` | `--solids-neutral-light-6` | `--solids-neutral-dark-6` |
| `--border-heavy` | `--solids-neutral-light-7` | `--solids-neutral-dark-7` |
| `--border-disabled` | `--alphas-black-2` | `--alphas-white-2` |
| `--border-selected` | `--solids-neutral-light-12` | `--solids-neutral-dark-10` |
| `--border-focus` | `--solids-blue-light-10` | `--solids-blue-dark-9` |
| `--border-empty` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` |

#### Outset

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-outset` | `--solids-neutral-light-4` | *(not defined)* |
| `--border-outset-hover` | `--solids-neutral-light-5` | *(not defined)* |
| `--border-outset-active` | `--solids-neutral-light-6` | *(not defined)* |

#### Brand (Blue)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-brand-subtle` | `--solids-blue-light-4` | `--solids-blue-dark-4` |
| `--border-brand-subtle-hover` | `--solids-blue-light-5` | `--solids-blue-dark-5` |
| `--border-brand-subtle-active` | `--solids-blue-light-6` | `--solids-blue-dark-6` |
| `--border-brand-default` | `--solids-blue-light-5` | `--solids-blue-dark-5` |
| `--border-brand-default-hover` | `--solids-blue-light-6` | `--solids-blue-dark-6` |
| `--border-brand-default-active` | `--solids-blue-light-7` | `--solids-blue-dark-7` |
| `--border-brand-strong` | `--solids-blue-light-6` | `--solids-blue-dark-6` |

#### Purple

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-purple-subtle` | `--solids-purple-light-4` | `--solids-purple-dark-4` |
| `--border-purple-subtle-hover` | `--solids-purple-light-5` | `--solids-purple-dark-5` |
| `--border-purple-subtle-active` | `--solids-purple-light-6` | `--solids-purple-dark-6` |
| `--border-purple-default` | `--solids-purple-light-5` | `--solids-purple-dark-5` |
| `--border-purple-default-hover` | `--solids-purple-light-6` | `--solids-purple-dark-6` |
| `--border-purple-default-active` | `--solids-purple-light-7` | `--solids-purple-dark-7` |
| `--border-purple-strong` | `--solids-purple-light-6` | `--solids-purple-dark-6` |

#### Pink

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-pink-subtle` | `--solids-pink-light-4` | `--solids-pink-dark-4` |
| `--border-pink-subtle-hover` | `--solids-pink-light-5` | `--solids-pink-dark-5` |
| `--border-pink-subtle-active` | `--solids-pink-light-6` | `--solids-pink-dark-6` |
| `--border-pink-default` | `--solids-pink-light-5` | `--solids-pink-dark-5` |
| `--border-pink-default-hover` | `--solids-pink-light-6` | `--solids-pink-dark-6` |
| `--border-pink-default-active` | `--solids-pink-light-7` | `--solids-pink-dark-7` |
| `--border-pink-strong` | `--solids-pink-light-6` | `--solids-pink-dark-6` |

#### Error (Red)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-error-subtle` | `--solids-red-light-4` | `--solids-red-dark-4` |
| `--border-error-subtle-hover` | `--solids-red-light-5` | `--solids-red-dark-5` |
| `--border-error-subtle-active` | `--solids-red-light-6` | `--solids-red-dark-6` |
| `--border-error-default` | `--solids-red-light-5` | `--solids-red-dark-5` |
| `--border-error-default-hover` | `--solids-red-light-6` | `--solids-red-dark-6` |
| `--border-error-default-active` | `--solids-red-light-7` | `--solids-red-dark-7` |
| `--border-error-strong` | `--solids-red-light-6` | `--solids-red-dark-6` |

#### Warning (Yellow)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-warning-subtle` | `--solids-yellow-light-4` | `--solids-yellow-dark-4` |
| `--border-warning-subtle-hover` | `--solids-yellow-light-5` | `--solids-yellow-dark-5` |
| `--border-warning-subtle-active` | `--solids-yellow-light-6` | `--solids-yellow-dark-6` |
| `--border-warning-default` | `--solids-yellow-light-5` | `--solids-yellow-dark-5` |
| `--border-warning-default-hover` | `--solids-yellow-light-6` | `--solids-yellow-dark-6` |
| `--border-warning-default-active` | `--solids-yellow-light-7` | `--solids-yellow-dark-7` |
| `--border-warning-strong` | `--solids-yellow-light-6` | `--solids-yellow-dark-6` |

#### Success (Green)

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-success-subtle` | `--solids-green-light-4` | `--solids-green-dark-4` |
| `--border-success-subtle-hover` | `--solids-green-light-5` | `--solids-green-dark-5` |
| `--border-success-subtle-active` | `--solids-green-light-6` | `--solids-green-dark-6` |
| `--border-success-default` | `--solids-green-light-5` | `--solids-green-dark-5` |
| `--border-success-default-hover` | `--solids-green-light-6` | `--solids-green-dark-6` |
| `--border-success-default-active` | `--solids-green-light-7` | `--solids-green-dark-7` |
| `--border-success-strong` | `--solids-green-light-6` | `--solids-green-dark-6` |

#### On — Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-on-raised` | `--solids-neutral-light-4` | `--solids-neutral-dark-5` |
| `--border-on-raised-hover` | `--solids-neutral-light-5` | `--solids-neutral-dark-6` |
| `--border-on-raised-active` | `--solids-neutral-light-6` | `--solids-neutral-dark-7` |

#### On — Float

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-on-float` | `--solids-neutral-light-4` | `--solids-neutral-dark-6` |
| `--border-on-float-hover` | `--solids-neutral-light-5` | `--solids-neutral-dark-7` |

#### On — Outset Raised

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--border-on-outset-raised` | `--solids-neutral-light-5` | `--solids-neutral-dark-4` |
| `--border-on-outset-raised-hover` | `--solids-neutral-light-6` | `--solids-neutral-dark-5` |
| `--border-on-outset-raised-active` | `--solids-neutral-light-7` | `--solids-neutral-dark-6` |

---

### Text

#### Hierarchy

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--text-primary` | `--solids-neutral-light-12` | `--solids-neutral-dark-12` |
| `--text-secondary` | `--solids-neutral-light-11` | `--solids-neutral-dark-11` |
| `--text-tertiary` | `--solids-neutral-light-10` | `--solids-neutral-dark-10` |
| `--text-disabled` | `--solids-neutral-light-8` | `--solids-neutral-dark-8` |
| `--text-placeholder` | `--solids-neutral-light-9` | `--solids-neutral-dark-10` |

#### Semantic

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--text-brand` | `--solids-blue-light-12` | `--solids-blue-dark-12` |
| `--text-purple` | `--solids-purple-light-12` | `--solids-purple-dark-12` |
| `--text-error` | `--solids-red-light-12` | `--solids-red-dark-12` |
| `--text-warning` | `--solids-yellow-light-12` | `--solids-yellow-dark-12` |
| `--text-success` | `--solids-green-light-12` | `--solids-green-dark-12` |

#### On Fill

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--text-on-fill-solid` | `--solids-neutral-light-1` | `--solids-neutral-dark-12` |
| `--text-on-fill-inverse` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` |
| `--text-on-fill-brand-subtle` | `--solids-blue-light-11` | `--solids-blue-dark-11` |
| `--text-on-fill-purple-subtle` | `--solids-purple-light-11` | `--solids-purple-dark-11` |
| `--text-on-fill-error-subtle` | `--solids-red-light-11` | `--solids-red-dark-11` |
| `--text-on-fill-warning-subtle` | `--solids-yellow-light-11` | `--solids-yellow-dark-11` |
| `--text-on-fill-success-subtle` | `--solids-green-light-11` | `--solids-green-dark-11` |

---

### Icon

#### Hierarchy

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--icon-primary` | `--solids-neutral-light-12` | `--solids-neutral-dark-12` |
| `--icon-secondary` | `--solids-neutral-light-11` | `--solids-neutral-dark-11` |
| `--icon-tertiary` | `--solids-neutral-light-10` | `--solids-neutral-dark-10` |
| `--icon-disabled` | `--solids-neutral-light-8` | `--solids-neutral-dark-8` |

#### Semantic

| Token | Light → Primitive | Dark → Primitive |
|---|---|---|
| `--icon-brand` | `--solids-blue-light-11` | `--solids-blue-dark-11` |
| `--icon-error` | `--solids-red-light-11` | `--solids-red-dark-11` |
| `--icon-warning` | `--solids-yellow-light-11` | `--solids-yellow-dark-11` |
| `--icon-success` | `--solids-green-light-11` | `--solids-green-dark-11` |

#### On Fill

| Token | Light → Primitive | Dark → Primitive | Notes |
|---|---|---|---|
| `--icon-on-fill-inverse` | `--solids-neutral-light-1` | `--solids-neutral-dark-1` | Primary icon on inverse fill |
| `--icon-on-fill-inverse-2` | `--solids-neutral-light-1` | `--solids-neutral-dark-12` | Secondary icon on inverse fill |

---

### Misc

| Token | Light → Primitive | Dark → Primitive | Usage |
|---|---|---|---|
| `--misc-backdrop-bg` | `--alphas-black-4` | `--alphas-black-4` | Modal/drawer overlay |
| `--misc-backdrop-bg-heavy` | `--alphas-black-5` | `--alphas-black-5` | Heavy overlay (e.g. full-screen modal) |
