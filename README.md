# FX Onyx — Premium Forex Academy

A static, framework-free, ultra-modern Forex education site. Pure HTML, CSS and vanilla JS — no build step required.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Hero/landing with animated SVG candlestick chart, live price ticker, features grid, program preview, testimonials. |
| `learn.html` | Learning Hub with Beginner / Intermediate / Advanced course cards and animated progress bars. |
| `mentorship.html` | Mentorship Portal with three coaching tiers, 12-week curriculum timeline, mentor profiles, and booking module. |
| `signals.html` | Live Signals Dashboard with KPI counters, TP/SL bars, pulsing live indicators, equity curve, setup distribution. |

## Tech

- Semantic HTML5
- Modern CSS using design tokens for **dark** and **light** themes (toggle persists in `localStorage`)
- Vanilla JS (no framework, no build) — IntersectionObserver for scroll reveals, SVG for charts, `setInterval` for live ticks
- Inter + JetBrains Mono via Google Fonts
- Fully responsive (mobile, tablet, desktop)
- Respects `prefers-reduced-motion`

## Run it

Just open `index.html` in any modern browser. No server, no install.

For local development with proper relative-asset behaviour:

```bash
# Python
python3 -m http.server 8080

# Node
npx serve .
```

## File structure

```
.
├── index.html
├── learn.html
├── mentorship.html
├── signals.html
├── assets/
│   ├── css/style.css
│   └── js/app.js
└── README.md
```

## Design tokens

Defined in `assets/css/style.css` under `:root` and `[data-theme="light"]`:

- Obsidian Black `#0B0C10`
- Electric Emerald `#00E676`
- Crimson `#FF3B5C`
- Platinum White `#F5F7FA`
- Gold accent `#D4AF7A`

## Customizing

- Update Tier prices in `mentorship.html`
- Update KPIs in `signals.html` (`data-kpi` attributes)
- Add courses in `learn.html` — duplicate any `.course` card and set `data-tier` and `data-progress`
- Replace simulated signal feed with a real WebSocket inside `data-signals` block in `assets/js/app.js`

## Risk note

Trading carries real risk. Educational signals are not financial advice.
