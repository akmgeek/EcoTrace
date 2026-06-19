# 🌿 EcoTrace — AI Carbon Footprint Assistant

> **PromptWars Hackathon | Hack2Skill | Challenge 3**

A smart, AI-powered web assistant that helps individuals understand, track, and reduce their personal carbon footprint through real-time contextual insights, dynamic decision-making, and a personalised reduction roadmap.

---

## 🎯 Chosen Vertical

**Carbon Footprint Awareness** — helping everyday users understand how their lifestyle choices contribute to greenhouse gas emissions, and giving them actionable, prioritised steps to reduce their impact.

---

## 🌟 Live Demo

> Deploy on any static host (Netlify, Vercel, GitHub Pages) — no backend or build step required.

---

## 🤖 Smart Assistant — How It Works

The EcoTrace Assistant is a context-aware, rule-based AI that reads the user's current slider values in real time and provides personalised, data-driven responses.

### Supported Intents

| Query type | Example |
|---|---|
| Biggest source | "What is my biggest emission source?" |
| Category deep-dive | "Why is my transport footprint high?" |
| Benchmark comparison | "Am I above the India average?" |
| Score & rating | "How am I doing overall?" |
| Paris target | "Am I on track for 2030?" |
| Tree offset | "How many trees do I need to plant?" |
| General reduction | "How can I reduce my footprint?" |
| History & progress | "How have I improved since last time?" |

### Decision Logic

1. The assistant parses the user's free-text input using keyword matching across a curated intent map.
2. It pulls live values from the tracker (no page reload needed).
3. Responses include actual numbers from the user's footprint, category breakdowns, and percentage comparisons — never generic text.
4. Tips are sorted dynamically by emission size so the highest-impact advice always appears first.

---

## 🧠 Full Feature Set

### 1. Real-Time Carbon Tracker
- 5 lifestyle sliders: car travel, flights, electricity, diet, shopping
- Instant total, score bar (0–100), and 4 comparison metrics
- Emission factors from IPCC AR6, EPA, and Our World in Data

### 2. AI Chat Assistant
- Natural-language Q&A grounded in the user's current footprint
- Quick-question chips for common queries
- Contextual, number-specific answers (not templates)

### 3. Emission Breakdown
- Category-by-category bar chart with colour coding
- Real-world equivalents (trees, km driven, kWh, burgers)

### 4. Personalised Tips
- Dynamically re-ordered every time sliders change
- Tagged high / medium / low impact with estimated CO₂e savings

### 5. Goal Setter & Roadmap
- Preset targets: 1.5t (ambitious), 2.0t (Paris 2030), 3.0t (moderate)
- Custom target input
- Progress bar from current footprint to target
- Ranked action roadmap: focus areas ordered by emission size

### 6. Snapshot History
- Save footprint snapshots to localStorage (up to 5)
- Delta indicators (▼ down / ▲ up vs. previous snapshot)
- Per-category breakdown for each snapshot
- Ask the assistant "how have I improved?" for a narrative summary

### 7. Pledge System
- Choose a commitment; share on X/Twitter or copy to clipboard

---

## 📁 Project Structure

```
ecotrace/
├── index.html          # Main app — semantic HTML5, CSP headers
├── css/
│   └── style.css       # Responsive CSS, accessibility-first
├── js/
│   └── main.js         # Emission engine, AI assistant, history, goal setter
├── tests/
│   ├── test.html       # Visual test runner
│   └── test.js         # Unit tests for all core calculation functions
└── README.md
```

---

## ✅ Test Suite

Open `tests/test.html` in a browser to run all unit tests. Tests cover:

- Zero-input edge case
- Each individual emission category
- Combined total calculation
- Maximum slider values
- Sustainability score (0–100 clamping)
- India / Global comparison ratios
- Trees-needed calculation
- Paris 2030 gap

---

## ⚙️ How to Run

**Option 1 — Open directly:**
```bash
# Windows: double-click index.html
# macOS: open index.html
```

**Option 2 — Local dev server:**
```bash
npx serve .
# Visit http://localhost:3000
```

**Option 3 — GitHub Pages:**
1. Push to a public GitHub repo
2. Settings → Pages → Deploy from `main` branch
3. Live at `https://<username>.github.io/<repo-name>`

---

## 🏗️ Technical Decisions & Assumptions

### Emission Factors

| Category | Factor | Source |
|---|---|---|
| Car travel | 0.21 kg CO₂e/km | EPA avg petrol car |
| Aviation | 0.255 tCO₂e/hr | IPCC incl. radiative forcing |
| Electricity | 0.82 kg CO₂e/kWh | India national grid average |
| Meat meals | 2.7 kg CO₂e/meal | FAO beef/poultry average |
| Shopping | 25 kg CO₂e/item | Ellen MacArthur Foundation |

### Design Decisions

- **Pure vanilla JS + HTML + CSS** — zero dependencies, zero build steps, fast loading, fully auditable
- **Content Security Policy** — strict CSP meta tag; no inline scripts, no `eval()`, no external API calls
- **Accessibility first** — skip link, `aria-live` regions on dynamic content, `role="log"` on chat, ARIA labels on all controls, focus-visible rings, reduced-motion support
- **No tracking / no storage leakage** — localStorage only, nothing leaves the browser
- **Responsive** — mobile-first, works down to 320px

---

## ✅ Evaluation Coverage

| Criterion | How addressed |
|---|---|
| **Code Quality** | Strict mode, separated concerns (HTML/CSS/JS), named constants, pure functions, no magic numbers |
| **Security** | CSP meta header, no eval(), no inline handlers, XSS-safe `escapeHTML()` on all user input, `noopener,noreferrer` on external links |
| **Efficiency** | Single DOM update pass per slider event, no framework overhead, localStorage with error handling for quota/private mode |
| **Testing** | 30+ unit tests in `tests/test.html` covering all core functions, edge cases, and boundary conditions |
| **Accessibility** | Skip link, ARIA live regions, role="log" on chat, role="progressbar" on bars, semantic HTML, keyboard navigation, focus rings, reduced-motion media query |
| **Problem Statement Alignment** | Conversational AI assistant with intent detection and real-time context; goal setter with roadmap; snapshot history with progress tracking |

---

## 📚 Data Sources

- [IPCC AR6 Working Group III (2022)](https://www.ipcc.ch/report/ar6/wg3/)
- [EPA Greenhouse Gas Equivalencies Calculator](https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator)
- [Our World in Data — CO₂ and GHG Emissions](https://ourworldindata.org/co2-and-greenhouse-gas-emissions)
- [FAO — Livestock's Long Shadow](https://www.fao.org/3/a0701e/a0701e00.htm)
- [Ellen MacArthur Foundation — Fashion and Climate](https://ellenmacarthurfoundation.org/fashion-and-the-circular-economy)

---

## 👤 Author

Built for **PromptWars Virtual Hackathon** by Hack2Skill — Challenge 3.
