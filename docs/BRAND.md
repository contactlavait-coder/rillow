# Rillow brand

## The mark

An **"R" whose bowl and shoulder fold into a pitched roof.** It reads as a letter
at wordmark size and as a house at favicon size, which is the whole point — one
shape, two readings, no separate icon needed.

Source of truth: `src/components/Logo.jsx` (`<LogoMark />`), duplicated as a
standalone file at `public/favicon.svg`.

```
M15 40V13.5L24 6l9 7.5V21c0 3.4-2 6.3-4.9 7.6L34 40h-6.6l-5.2-10H21v10h-6Z
m6-15h4a4 4 0 0 0 0-8h-4v8Z
```

Usage:
- `<Logo />` — mark in a rounded red tile plus the Manrope wordmark. Default.
- `<Logo invert />` — white tile, red glyph, for dark surfaces.
- `<LogoMark tile={false} color="#fff" />` — bare glyph, for the dark hero panels.

Clear space: half the mark's height on all sides. Never recolour the glyph to
anything but white-on-brand or brand-on-white.

## Colour

Zillow's blue is replaced by red throughout — it is the primary action colour,
not an accent.

| Token | Hex | Use |
|---|---|---|
| `brand-600` | `#E4002B` | Primary. Buttons, active states, the mark, map pins |
| `brand-700` | `#BE0023` | Hover on primary, link text |
| `brand-50` | `#FFF1F2` | Tinted panels, chips, the "salary not commission" callout |
| `brand-900` | `#7F0A20` | Gradient partner on dark promo panels |
| `ink` | `#0E1420` | Body text, dark sections |
| `ink-soft` | `#3C4757` | Secondary text |
| `ink-mute` | `#6B7787` | Tertiary text, labels |
| `ink-line` | `#E4E8EE` | Borders, rules, chart grid |
| `ink-bg` | `#F6F7F9` | Page tint blocks |
| `good` | `#0E8F5A` | Verified, price cuts, below-market |
| `warn` | `#B26A00` | Encumbrances, above-market |

### Chart palette

Two-series categorical pair, validated for colour-vision deficiency in both light
and dark surfaces (lightness band, chroma floor, CVD ΔE, normal-vision ΔE,
contrast — all pass):

- Series 1 — `#E4002B` (principal)
- Series 2 — `#5B6BD6` (interest)

Single-series charts (price history) use `brand-600` alone with no legend; the
section title names the series. Charts carry a hover crosshair and a table view.

## Type

- **Manrope** (variable) — display: headings, wordmark, numbers that carry weight
- **Inter** — everything else, 400/500/600/700

Both are bundled from npm and self-hosted. Headings use `-0.02em` to `-0.035em`
tracking; large numbers are set in Manrope ExtraBold.

## Voice

Plain, specific, and willing to say the unflattering thing. The product's claim is
that it publishes facts that hurt the seller, so the copy has to sound like it
means it. Concretely:

- State the mechanism, not the adjective. "Their pay does not change whether you
  buy this home" beats "we're honest".
- Admit limits out loud. The estimate is a range because the model can't see the
  view from the window — say that.
- No exclamation marks, no "revolutionary", no scare-quoting competitors. The
  comparison table names the *incentive* as the problem, not the people.
