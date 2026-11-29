# Aruns Interior Design — website

Static site (no build step). Open `index.html` through any static server:

```bash
python3 -m http.server 5173
```

## Structure

```
index.html              markup for every section
assets/css/tokens.css   design tokens — colour, type, space, radius, depth, motion, layers
assets/css/style.css    components + layout (desktop horizontal journey, .is-vertical stack)
assets/js/main.js       loader, smooth scroll, scroll scenes, cursor, menu, enquiry sheet
```

Libraries (CDN, pinned): GSAP 3.13 (ScrollTrigger, SplitText), Lenis 1.3.1.
Fonts: Outfit (sans) + Instrument Serif (Google Fonts).

## Design system

| Token group | Use |
| --- | --- |
| `--c-ink / paper / sand / mist / clay / sage / stone` | Brand palette. Each section owns one surface colour. |
| `--f-sans`, `--f-serif` | Sans for UI, wordmark and hero; serif for editorial headlines, numbers and italics. |
| `--t-*` | Type scale. The root size is fluid (`calc(62.5% + .48vw)`), so everything in `rem` scales with the viewport and the user's text size. |
| `--tr-*`, `--lh-*` | Tracking and leading per size. Display text is tight, body text is neutral. |
| `--ease-*`, `--d-*` | Motion. Entrances are critically damped (expo-out, no overshoot). Exits mirror the entrance. |
| `--z-*` | Layer order: content, then menu, then brand chrome, then sheet, then cursor. |

## Motion map

1. **Loader:** the wordmark letters slide out of masks in the centre while the progress line and % count run. The logo then splits: `ARUNS` goes to the top-left and `interior / DESIGN` (flipped) to the bottom-right. Both stay fixed with `mix-blend-mode: difference`.
2. **Horizontal journey (desktop):** vertical scroll drives a pinned track. Floating photos drift at their own speeds (`data-px`). Headlines rise out of line masks (`data-split`). The dark panel reveals word by word. The rotated "Principles" band scrolls vertically. The pillar words slide at different speeds and show a photo that follows the cursor.
3. **Vertical close:** a photo grows to fill the screen on terracotta. In "Book your consultation" the letters settle onto one baseline. In the footer, stretched serif letters rise from the floor.
4. **Interactions:** the cursor dot grows into a labelled lens over `[data-cursor]`. The menu grows out of the pill as a circle and shrinks back into it. The enquiry sheet slides in from the right and leaves the same way. Every gesture can be interrupted mid-flight.

Phones, tablets in portrait and `prefers-reduced-motion` get a vertical stacked layout (`.is-vertical`). Reduced motion also skips the parallax and the scrubbed effects.

## Content to replace

- Photography is hot-linked from Unsplash (free licence) as placeholders. Swap in Aruns' own project photos when available, keeping the same crops.
- The enquiry form opens the visitor's email app (`mailto:`) with the details filled in. To receive submissions directly, connect a form backend (e.g. Formspree or a small API).
