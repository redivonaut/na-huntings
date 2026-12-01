# NA Hunts Relay Network — Roadmap

*Last updated: 2026-12-01*

This roadmap outlines planned enhancements for the NA Hunts Relay Network site,
organized by priority, estimated effort, and dependency. Items are derived from
the codebase analysis, user needs, and the project's existing direction.

---
## 🎯 Vision
A fast, accessible, and reliable multi-page site for North American FFXIV hunt
coordination — with live data, clear statistics, and tools that help relayers
share S ranks, hunt trains, and Boss FATEs across worlds and data centers.

---
## 📬 Quick Feedback Loop
| Metric | Target |
|--------|--------|
| First-contentful-paint | < 1s on 3G |
| Time-to-interactive | < 3s |
| Live data staleness | < 5 min (Cache TTL) |
| Accessibility score | > 90 (axe) |

---
## 🚀 Phase 1 — Foundations (Current State ✅)
| Status | Item | Effort | Notes |
|--------|------|--------|-------|
| ✅ | **Build & typecheck pass** | — | `npm run check` : 0 errors, 0 warnings |
| ✅ | **Live data fetching** | — | `/api/stats` and `/api/relayers` with sheet fallback |
| ✅ | **Accessibility baseline** | — | sr-only labels, ARIA labels, reduced-motion support |
| ✅ | **Theme toggle** | — | Auto (system) / light / dark |
| ✅ | **Responsive design** | — | Mobile-first breakpoints at 900px/560px |

*This phase is complete. The project is solid and deployable.*

---
## 🌟 Phase 2 — Usability Enhancements (Priority: High)
| Status | Effort | Item | Description | Dependencies |
|--------|--------|------|-------------|------------|
| ❌ | **L** | **Hunt type filtering** | Discarded by the maintainer on 2026-12-01. | — |
| ✅ | **L** | **Advanced directory search** | Regex/keyword search over name, world and DC; per-DC world options; saved search, DC and world in localStorage; Reset button. | site.ts relayer API, world DC data |
| ✅ | **L** | **Stats timestamp transparency** | Live/Saved/Reconnecting badge and fallback notice; `updatedAt` from the API is displayed. | site.ts applyStats(), stats-status notice |
| ✅ | **L** | **Chat log world/CWL filter** | Filter disclosure with CWL1–8 chips and a world select, persisted in localStorage. | chat-logs.ts, site.ts renderLogs() |

---
## 📊 Phase 3 — Data & Analytics (Priority: Medium)
| Status | Effort | Item | Description | Dependencies |
|--------|--------|------|-------------|------------|
| ✅ | **M** | **Real-time relayer counts** | `/api/stats` polled every 60s while the tab is visible, with a re-fetch on focus and a Reconnecting badge on failure. | site.ts fetchJson(), existing polling pattern |
| ✅ | **M** | **Coverage Sankey improvements** | Bar widths already scale with relayer counts; added keyboard-focusable hover tooltips (count and share), escaped text, and a bounded label-driven height. Hunt-type layers do not apply — the statistics sheet has no hunt-type dimension. | sankey.ts, NetworkDiagram component |
| ⏸ | **M** | **World-to-world flow matrix** | Deferred: the published sheet records coverage per world, not flows between worlds, so the data does not exist yet. | stats data, new component |
| ✅ | **M** | **Data center comparison tool** | Pick any two data centers; side-by-side relayer count, network share, covered worlds and top-five worlds. | stats API, new UI component |

---
## ⚙️ Phase 4 — Integration & Extensibility (Priority: Lower)
| Status | Effort | Item | Description | Dependencies |
|--------|--------|------|-------------|------------|
| ✅ | **L** | **Form delivery status endpoint** | `/api/join-status` reports `{ configured, method }` without exposing the webhook URL; the form shows the result above the submit button. | join.ts, env configuration |
| ⏸ | **L** | **Discord webhook test button** | Deferred: a public button would post to the production channel and needs operator-only auth to be useful. | join.ts, JOIN_WEBHOOK_URL env |
| ✅ | **L** | **Export network diagram** | "Download SVG" button inlines same-origin CSS and a backdrop, then downloads `na-hunts-network.svg`. | NetworkDiagram component |
| ⏸ | **L** | **Faloop queue status check** | Deferred: no documented public API contract to build against; revisit if Faloop publishes one. | External API, new component |
| ✅ | **L** | **System theme "Auto" persist** | Toggle cycles Auto → Light → Dark; Auto follows the OS live and the choice persists in localStorage. | site.ts applyTheme(), existing theme toggle |

---
## 🌐 Phase 5 — Long-Term (Priority: Future)
| Effort | Item | Description | Notes |
|--------|------|-------------|-------|
| **H** | **Historical coverage tracking** | Store monthly relayer counts per DC/World in KV or database, enable trend charts and "coverage over time" views. Requires backend changes. |
| **H** | **Multi-region expansion** | Extend beyond NA data centers to EU/Asia, with region-selective filters and i18n copy. Major feature. |
| **M** | **Faloop queue auto-check** | Before relaying, automatically check Faloop's queue and show whether the mark is already reported. Guidelines rule #06. |
| **L** | **Discord Rich Presence** | Show current world/DC and relay status in Discord RPC when on the site. |
| **L** | **API rate-limit dashboard** | Show total API calls, cache hit rate, and last successful fetch time for transparency. |

---
## 📌 Legend
| Symbol | Meaning |
|--------|---------|
| ✅ | Shipped |
| ⏸ | Deferred — blocked on data, API or operational constraints |
| ❌ | Discarded by the maintainer |
| **L** = Low effort (≤ 8 hours) | Straightforward UI tweaks, API additions |
| **M** = Medium effort (1-3 days) | New components, data flow changes |
| **H** = High effort (3+ days) | Backend changes, multi-region, historical tracking |

---
## 🛠️ Contributing & Decision Framework
- **New items**: Open a discussion in the repo or submit a feature request via the GitHub issues.
- **Priority scoring**: Use the [RICE framework](https://intercom on-product-complaint) (Reach, Impact, Confidence, Effort).
- **Dependencies**: Always check if an item depends on live API stability first (Phases 2→3→4→5).
- **Accessibility**: All new UI must pass reduced-motion testing and screen-reader review.
- **Feature freeze**: Phase 2 is closed (hunt filtering discarded); Phase 3–4 items ship as they are ready.

---
## 📅 Recent Activity
| Date | Commit | Summary |
|------|--------|---------|
| 2026-12-01 | unreleased | Phase 2–4: directory search + saved filters, chat CWL/world filter, stats polling, Sankey tooltips, DC comparison, join-status endpoint, SVG export, Auto theme |
| 2026-12-01 | 9bb4fca | Improve accessibility and robustness: sr-only labels, ARIA labels, sankey fallback, deprecated API fix |
| 2026-11-30 | 84bd35c | Fix review findings: theme-aware tags, donut helper, ribbon clamp |
| 2026-11-28 | e350169 | Rework statistics, chart colours and the relay-format world strip |
| 2026-11-25 | cc6f533 | Validate stats rows before rendering live figures |
| 2026-11-23 | 545a213 | Share DC chart colours and harden the relayer directory |

---
*This roadmap is a living document. Check the git log for the latest commits, and open an issue if you'd like to propose a new item or re-prioritize existing ones.*