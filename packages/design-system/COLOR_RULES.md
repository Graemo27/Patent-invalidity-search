# Design System Color Rules

## Architecture

The color system has two layers. Components only use **semantic tokens**.

| Layer | File | Purpose |
|-------|------|---------|
| Primitives | `styles/primitive-tokens.css` | Raw palette values. Never use directly in components. |
| Semantic | `styles/semantic-tokens.css` | Aliases to primitives via `var()`. Light and dark mode defined separately. |

## Primitives

Based on Radix UI color scales. 7 solid families, 8 alpha families, each with 12 steps in light and dark.

### Solid families

neutral, blue, purple, pink, green, yellow, red

### Alpha families

black, white, blue, purple, pink, green, yellow, red

### Step guidelines (approximate, from Radix UI)

| Steps | Use |
|-------|-----|
| 1-2 | Backgrounds |
| 2-5 | Interactive components |
| 6-8 | Borders and separators |
| 9-10 | Solid colors |
| 11-12 | Accessible text |

### Naming convention

- Solids: `--solids-{family}-{light|dark}-{1-12}`
- Alphas: `--alphas-{family}-{1-12}`
- Misc: `--solids-misc-outset-{light|dark}`

## Semantic Token Categories

### 1. bg (background)

Full-app page background only. Never applied to individual elements.

| Token | Purpose |
|-------|---------|
| `--bg-base` | App background |

### 2. surface

Container backgrounds for hierarchy and elevation. Don't use fill tokens as container backgrounds.

**Neutral / Elevation:**
`--surface-base`, `--surface-raised`, `--surface-outset`, `--surface-outset-raised`, `--surface-disabled`

**Semantic surfaces** (each has `-base` and `-subtle`):
`--surface-brand-*`, `--surface-purple-*`, `--surface-error-*`, `--surface-warning-*`, `--surface-success-*`

### 3. fill

Interactive elements only (buttons, toggles, chips). Always provide rest, hover, and active states.

**Intensity scale:** muted < subtle < base < strong

**Neutral fills:**
`--fill-muted`, `--fill-subtle`, `--fill-base` (each with `-hover` and `-active`)
`--fill-inverted` (with hover/active)

**Match fills** (transparent at rest, visible on hover — for list items, menus):
`--fill-match`, `--fill-match-raised`, `--fill-match-outset`, `--fill-match-outset-raised`

**Special:**
`--fill-disabled`, `--fill-transparent` (with hover/active)

**Colored fills** (each follows muted/subtle/base/strong pattern with hover/active):
`--fill-brand-*` (blue), `--fill-purple-*`, `--fill-error-*` (red), `--fill-warning-*` (yellow), `--fill-success-*` (green)

**Context-aware variants** (use when element sits on a known surface):
`--fill-subtle-on-raised-*`, `--fill-subtle-on-outset-raised-*`

### 4. border

Border colors only — never for text or fills.

**Intensity scale:** muted < subtle < base < strong

**Neutral borders:**
`--border-muted`, `--border-subtle`, `--border-base`, `--border-strong` (muted/subtle/base include hover/active)
`--border-disabled`, `--border-selected`, `--border-focus`, `--border-empty`

**Colored borders** (each has subtle/base/strong, with hover/active on subtle and base):
`--border-brand-*` (blue), `--border-purple-*`, `--border-error-*` (red), `--border-warning-*` (yellow), `--border-success-*` (green)

**Context-aware variants:**
`--border-on-raised-*`, `--border-on-outset-*`, `--border-on-outset-raised-*`

### 5. fg (foreground)

All foreground content: labels, copy, numerics, icons.

**Neutral hierarchy:** base > subtle > muted > placeholder > disabled

| Token | Use |
|-------|-----|
| `--fg-base` | Primary text |
| `--fg-subtle` | Secondary text |
| `--fg-muted` | Tertiary text |
| `--fg-placeholder` | Input placeholders |
| `--fg-disabled` | Disabled text |

**Semantic foregrounds** (each has `-base` and `-subtle`):
`--fg-brand-*` (blue), `--fg-purple-*`, `--fg-error-*` (red), `--fg-warning-*` (yellow), `--fg-success-*` (green)

**On-color text:**
| Token | Use |
|-------|-----|
| `--fg-on-color` | Text on colored fills |
| `--fg-inverted` | Inverted contrast text |

### 6. misc

| Token | Use |
|-------|-----|
| `--misc-backdrop-base` | Overlay backdrop |
| `--misc-backdrop-strong` | Heavy overlay backdrop |

## Color Targets

| Target | Meaning |
|--------|---------|
| base | Main content area |
| outset | Navigation sidebar |
| inverse | Opposite of current mode |
| brand | Primary brand color (blue) |
| purple | Purple accent |
| error | Error / critical (red) |
| warning | Warning states (yellow) |
| success | Success states (green) |
| transparent | Alpha-based overlays |
| raised | One level above base |

## Key Rules

1. **Never use primitives directly.** Always go through semantic tokens.
2. **Brand = blue** across all categories (fill, border, fg, surface). Purple is a separate accent.
3. **Interactive states come in triplets**: rest / hover / active. Always define all three.
4. **Use context-aware tokens** (`on-raised`, `on-outset`) when the parent surface is known.
5. **Use match tokens** for items that should be transparent at rest and visible on hover (list items, menus).
6. **Use surface tokens for containers**, fill tokens for interactive elements. Don't mix them.
7. **Dark mode** is handled automatically by the semantic layer — same token names, different primitives.
