# Button Component

## Ghost Button Fill Rules

Ghost buttons use surface-matched fills for hover and active states — never `fill-transparent-*` tokens.

### Rule

| Surface context | Hover/active token |
|---|---|
| Base surface | `fill-match-hover` / `fill-match-active` |
| Outset surface (card, panel, popover, etc.) | `fill-match-outset-hover` / `fill-match-outset-active` |

### Why

`fill-transparent` tokens use a fixed alpha value that looks correct on one surface level but breaks on others. `fill-match-*` tokens are surface-aware — they reference the fill color of their intended surface so the hover tint is always visually consistent regardless of theme or surface color.

### Usage

By default, ghost buttons assume they sit on a **base surface**. Apply the modifier class `btn--on-outset` when the button is placed on an outset surface (e.g. inside a card or elevated panel).

```html
<!-- On a base surface (default) -->
<button class="btn btn--md btn--contrast-ghost">Label</button>

<!-- On an outset surface -->
<button class="btn btn--md btn--contrast-ghost btn--on-outset">Label</button>
```

### Ghost variants affected

- `btn--contrast-ghost`
- `btn--default-ghost`

Any future ghost tone variant follows the same rule.

---

## Tone × Variant matrix

| Tone | Solid | Outline | Ghost |
|---|---|---|---|
| Brand | ✓ | — | — |
| Critical | ✓ | ✓ | — |
| Contrast | ✓ | ✓ | ✓ |
| Default | ✓ | ✓ | ✓ |

## Sizes

| Class | Height | Use case |
|---|---|---|
| `btn--lg` | 50px | Primary CTAs |
| `btn--md` | 44px | Default |
| `btn--sm` | 38px | Compact UI |
| `btn--tiny` | 32px | Dense/inline |

Append `btn--icon-only` for square icon-only buttons at the same size scale.

## Token mapping (new schema)

| Old token | New token |
|---|---|
| `--fill-brand-solid` | `--fill-brand-strong` |
| `--fill-error-solid` | `--fill-error-strong` |
| `--fill-inverse` | `--fill-inverted` |
| `--text-on-fill-solid` | `--fg-on-color` |
| `--text-on-fill-inverse` | `--fg-inverted` |
| `--text-primary` | `--fg-base` |
| `--text-error` | `--fg-error-base` |
| `--icon-*` | `--fg-*` (icons use fg tokens now) |
