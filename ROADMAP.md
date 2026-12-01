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
| ✅ | **Theme toggle** | — | Light/dark with OS preference respect |
| ✅ | **Responsive design** | — | Mobile-first breakpoints at 900px/560px |

*This phase is complete. The project is solid and deployable.*

---
## 🌟 Phase 2 — Usability Enhancements (Priority: High)
| Effort | Item | Description | Dependencies |
|--------|------|-------------|------------|
| **L** | **Hunt type filtering** | Add tag buttons (S rank / Hunt train / Boss FATE) that filter the network diagram, stats donut, relay format tags, and chat log simultaneously. Matching the existing RelayFormat tag-group UI. | RelayFormat component, stats donut logic |
| **L** | **Advanced directory search** | Add regex/keyword search, world+DC combination filters, and saved search preferences in localStorage. Enhance the relayer directory page. | site.ts relayer API, world DC data |
| **L** | **Stats timestamp transparency** | Show "Last synced: HH:MM:SS" with live indicator when data is fresh, and a notice when using fallback figures. Already partially implemented — polish the UI. | site.ts applyStats(), stats-status notice |
| **L** | **Chat log world/CWL filter** | Let users filter the in-game chat log by specific CWL numbers (1-8) or by world, with persistent localStorage preference. | chat-logs.ts, site.ts renderLogs() |

---
## 📊 Phase 3 — Data & Analytics (Priority: Medium)
| Effort | Item | Description | Dependencies |
|--------|------|-------------|------------|
| **M** | **Real-time relayer counts** | Replace page-load-only stats refresh with interval-based polling (every 30-60s) using `/api/stats`. Show a "live" badge when data is fresh. | site.ts fetchJson(), existing polling pattern |
| **M** | **Coverage Sankey improvements** | - Node sizes proportional to relayer count<br>- Hunt-type layer toggles (show/hide S-rank/hunt-train-boss paths)<br>- Hover tooltips with world/DC details | sankey.ts, NetworkDiagram component |
| **M** | **World-to-world flow matrix** | Add a table showing relayer flow between worlds (which worlds send/receive the most). complementary to the Sankey diagram. | stats data, new component |
| **M** | **Data center comparison tool** | Let users select two data centers and view side-by-side stats, world coverage, and ribbon comparison. | stats API, new UI component |

---
## ⚙️ Phase 4 — Integration & Extensibility (Priority: Lower)
| Effort | Item | Description | Dependencies |
|--------|------|-------------|------------|
| **L** | **Form delivery status endpoint** | Add `/api/join-status` that reports whether JOIN_WEBHOOK_URL or JOIN_SUBMISSIONS KV is configured, so users know if their submission will be processed. | join.ts, env configuration |
| **L** | **Discord webhook test button** | On the join page, add a "Test webhook" button that sends a dummy submission and reports success/failure. | join.ts, JOIN_WEBHOOK_URL env |
| **L** | **Export network diagram** | Add a "Download SVG" button on the network diagram page, generating a static SVG from the current state. | NetworkDiagram component, dom-to-image or similar |
| **L** | **Faloop queue status check** | Integrate with Faloop's public API (or queue status endpoint) to show whether a mark is already reported, matching guideline rule #06. | External API, new component |
| **L** | **System theme "Auto" persist** | Add a "Follow system preference" option that can be manually overridden, with the override stored in localStorage. | site.ts applyTheme(), existing theme toggle |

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
| **L** = Low effort (≤ 8 hours) | Straightforward UI tweaks, API additions |
| **M** = Medium effort (1-3 days) | New components, data flow changes |
| **H** = High effort (3+ days) | Backend changes, multi-region, historical tracking |

---
## 🛠️ Contributing & Decision Framework
- **New items**: Open a discussion in the repo or submit a feature request via the GitHub issues.
- **Priority scoring**: Use the [RICE framework](https://intercom on-product-complaint) (Reach, Impact, Confidence, Effort).
- **Dependencies**: Always check if an item depends on live API stability first (Phases 2→3→4→5).
- **Accessibility**: All new UI must pass reduced-motion testing and screen-reader review.
- **Feature freeze**: No Phase 4 items until Phase 2 is validated with real users.

---
## 📅 Recent Activity
| Date | Commit | Summary |
|------|--------|---------|
| 2026-12-01 | 9bb4fca | Improve accessibility and robustness: sr-only labels, ARIA labels, sankey fallback, deprecated API fix |
| 2026-11-30 | 84bd35c | Fix review findings: theme-aware tags, donut helper, ribbon clamp |
| 2026-11-28 | e350169 | Rework statistics, chart colours and the relay-format world strip |
| 2026-11-25 | cc6f533 | Validate stats rows before rendering live figures |
| 2026-11-23 | 545a213 | Share DC chart colours and harden the relayer directory |

---
*This roadmap is a living document. Check the git log for the latest commits, and open an issue if you'd like to propose a new item or re-prioritize existing ones.*