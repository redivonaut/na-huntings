# Project Roadmap Issues

This repo's project roadmap has been consolidated into GitHub Issues. See the linked issues below for current priorities, phase tracking, and backlog items.

## Phase Overview

The following issues organize work by priority and effort (RICE scoring framework):

- **Phase 1: Foundations** — Build & typecheck pass, live data fetching, accessibility baseline, theme toggle, responsive design
- **Phase 2: Usability Enhancements** — Hunt type filtering (discarded), advanced directory search, stats timestamp transparency, chat log world filter
- **Phase 3: Data & Analytics** — Real-time relayer counts, coverage Sankey improvements, deferred world-to-world flow matrix
- **Phase 4: Integration & Extensibility** — Form delivery status endpoint, Discord webhook test button, export network diagram, Faloop queue status check, system theme Auto persist
- **Phase 5: Long-Term** — Historical coverage tracking, multi-region expansion, Faloop queue auto-check, Discord Rich Presence, API rate-limit dashboard

## How to Use Issues as Documentation

1. **View roadmap progress**: Sort issues by `label:roadmap` or filter by milestone
2. **Check item status**: Look for labels like `status: shipped`, `status: deferred`, `status: discarded`
3. **Understand effort**: Read the description for "L" (low), "M" (medium), or "H" (high) effort tags
4. **Review recent commits**: See `/home/kyoufuku/na-huntings/.github/workflows/ci.yml` for automated CI checks

## Roadmap Legend

| Symbol | Meaning                                                    |
| ------ | ---------------------------------------------------------- |
| ✅     | Shipped                                                    |
| ⏸      | Deferred — blocked on data, API or operational constraints |
| ❌     | Discarded by the maintainer                                |
| L      | Low effort (≤ 8 hours)                                     |
| M      | Medium effort (1-3 days)                                   |
| H      | High effort (3+ days)                                      |

---

_Note: This file is a pointer to GitHub Issues. No standalone ROADMAP.md exists._
