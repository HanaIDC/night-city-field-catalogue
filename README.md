# Night City Field Catalogue

An offline Windows desktop companion & 100% completion hub for **Cyberpunk 2077** and **Phantom Liberty**, built in a dark Cyberpunk 2077 palette (`#0A0B0E` void obsidian, `#FCEE0A` yellow, `#00E5F2` netrunner cyan, `#FF3B5C` HUD crimson).

No cloud accounts, no telemetry — all data lives in plain editable JSON files alongside your own local screenshots.

---

## Download (Windows)

Grab the latest standalone Windows build from the [**Releases**](../../releases/latest) page:

- **`Night-City-Field-Catalogue-Portable.exe`** — 1-click portable app (no install required; creates its editable `data/` folder right beside the `.exe`)
- **`Night-City-Field-Catalogue-Setup-2.0.0.exe`** — Standard Windows installer

---

## Preview

> **v2.0.0 Showcase Video (1280×720):** [Watch `docs/preview.webm`](docs/preview.webm)

| Collectibles & Cutout Showcase | 100% Multi-Segment Stats |
| :---: | :---: |
| ![Catalogue](docs/screen-catalogue-dark.png) | ![100% Stats](docs/screen-stats.png) |

| Missions Journal (Lifepath Filtered) | Missable Quest Timeline |
| :---: | :---: |
| ![Missions Journal](docs/screen-missions.png) | ![Missable Timeline](docs/screen-missable.png) |

| NCPD Scanner Hustles (161) | Cyberware Ripperdoc Schematic |
| :---: | :---: |
| ![NCPD Scanner Hustles](docs/screen-ncpd.png) | ![Cyberware Schematic](docs/screen-cyberware.png) |

---

## What's New in v2.0.0

- **100% Completion Stats Dashboard:** Multi-segmented stacked pie charts built in Cyberpunk 2077's 3 signature colors (**Yellow** = Collectibles, **Cyan** = Missions, **Red** = NCPD Hustles), with each pillar broken into tonal shades and interactive slice hover.
- **True Single-Playthrough 100% Math:**
  - **Guns 100% Goal = 30** (V's Stash Wall); off-stash legendary weapons are tracked in their own **Legendary** sub-tab and marked as bonus (`⊘`) so they never block 100%.
  - **Lifepath Filtering:** Automatically cuts out the other two lifepaths' exclusive missions and vehicles (e.g. Nomad's *Galena "Rattler"* on Corpo/Streetkid runs) based on your startup playthrough.
  - **Mutually Exclusive Mission Branches:** Phantom Liberty's permanently exclusive splits (*Firestarter: Reed vs. Songbird* and *From Her to Eternity vs. The Tower*) only count 1 playable route toward 100% and auto-lock the opposite branch once chosen.
- **Weapons & Vehicles Sub-Nav Bars:** Dedicated sub-tabs inside **Weapons** (`All Weapons` / `V's Stash Wall` / `Legendary`) and **Vehicles** (`All Vehicles` / `Quest & Free` / `Autofixer`, with all 48 Autofixer purchasable vehicles and official images).
- **Transparent Cutouts & Night City Backdrop:** Background-removed transparent cutouts for all active weapons, vehicles, and shards over a Night City rain-slicked rooftop showcase backdrop with layered foreground hover zoom.
- **Redesigned Missions Journal & Missable Timeline:** Collapsible Act/District mission groups, `+` questline arc parent checkboxes (ticking `+ Evelyn Parker`, `+ Alt Cunningham`, etc. completes all missions in that arc), plain-English labels (`Choice Warning`, `Follow-up`, `Locked Out`), and missable item thumbnails with `Dogtown Vendor` vs `Permanent Miss` badges.
- **Custom Flat Geometric Relic Icon** (`build/icon.ico` & `electron/icon.png`), dark-only Cyberpunk 2077 UI, and GPU-composited transitions.

---

## Quick Start (Windows)

```bash
npm install
npm run build
npm start
```

Or double-click `Start Cyberpunk Tracker.vbs` / `launch.bat` after installing dependencies.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `/` | Focus search |
| `Arrow Keys` | Navigate grid, list, or missable rows |
| `Space` | Toggle collected on selected item |
| `Ctrl+1` – `Ctrl+6` | Switch between Catalogue, Missable, Missions, Cyberware, NCPD, and Stats |
| `Ctrl+V` | Paste a screenshot into the selected item |
| `Esc` | Close inspector panel or clear focus |

---

## Editable Offline Data Layout

All tracker data is stored separately from code under `data/`:

```text
data/
├── items.json          # Weapons, Vehicles (Quest/Free & Autofixer) & Capacity Shards
├── missions.json       # Main Jobs, Side Jobs, Minor Jobs, Gigs, Tarot & Cyberpsychos
├── ncpd-scans.json     # 161 NCPD Scanner Hustles & Dogtown ICA coordinates
├── cyberware.json      # 122 implants with exact baseid tiers & per-tier stats
├── map-pins.json       # Unmarked weapon & vehicle map coordinates
├── user-state.json     # Playthrough profiles, progress & notes
├── pictures/           # Offline transparent cutout item images
└── maps/               # Offline 4K Night City & NCPD maps
```
