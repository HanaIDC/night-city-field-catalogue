# Night City Field Catalogue

An offline Windows desktop companion & 100% completion hub for **Cyberpunk 2077** and **Phantom Liberty**, designed like a calm archival field catalogue.

No cloud accounts, no telemetry, no neon clutter — all data lives in plain editable JSON files alongside your own local screenshots.

---

## Download (Windows)

Grab the latest standalone Windows build from the [**Releases**](../../releases/latest) page:

- **`Night-City-Field-Catalogue-Portable.exe`** — 1-click portable app (no install required; creates its editable `data/` folder right beside the `.exe`)
- **`Night-City-Field-Catalogue-Setup-1.4.0.exe`** — Standard Windows installer

---

## Preview

> **Motion Graphics Demo (1.8 MB, 1280×720):** [Watch `docs/preview.webm`](docs/preview.webm)

| Catalogue (Dark) | Cyberware Schematic (T1–T5++) |
| :---: | :---: |
| ![Catalogue Dark](docs/screen-catalogue-dark.png) | ![Cyberware Schematic](docs/screen-cyberware.png) |

| Offline Night City Map | Catalogue (Light Theme) |
| :---: | :---: |
| ![Night City Map](docs/screen-map.png) | ![Catalogue Light](docs/screen-catalogue-light.png) |

---

## Features

- **Collectibles Catalogue (176 items):** All 116 Iconic Weapons (10 sub-types), 28 Free/Quest Vehicles (incl. *Porsche 911 Turbo Cabriolet*), 2 Pets, 19 Iconic & Special Outfits (incl. *David's Jacket*, *MaxTac Set*, *Aldecaldos Bolero*, *Yorinobu's Outfit*, *Balatro T-Shirt*, *8 Hidden Role Sets*), and 11 **Cyberware Capacity Shards**.
  - Rarity-coded flat borders (`Common` → `Legendary`), **V's Apartment Stash Wall (30)**, **Dogtown Black Market (Herold Lowe)**, and **Choice-locked** filters, `In Order` / `A–Z` / `Z–A` sorting, Grid & Compact List views, and click-to-copy door codes (`2906`, `941229`, `0214`, `1975`, `605185`).
  - Drag-and-drop, file picker, or `Ctrl+V` screenshot paste into `data/pictures/`.
- **Missable Tracker:** Dedicated quest-ordered checklist (`The Heist` through `Concrete Cage Trap`) with manual-save reminders and Herold Lowe black market fallback notes.
- **100% Missions Hub (336 entries):** Main Jobs (72 incl. secret ending *(Don't Fear) The Reaper*), Side Jobs (51), **Minor & Hidden Jobs (91 — *Imagine*, *I Can See Clearly Now*, *Beat on the Brat*, *The Highwayman*, *Love Rollercoaster*, *Over the Edge*, etc.)**, Fixer Gigs (81), **Tarot Cards (24)**, and **Cyberpsycho Sightings (17)** — with **46 Choice-Gated / 2nd Mission** unlock rules, **Choice-Locked Loot Warnings**, `In Order` / `A–Z` / `Z–A` sorting, and two-way links with the Catalogue.
- **Easter Eggs & Secrets (20 walkthroughs):** Step-by-step offline guides including the **Update 2.2 Balatro 10-Joker Hunt** (in sequential order), **FF:06:B5**, **CDPR Dev Room (`605185`)**, **Edgerunners**, **Blade Runner**, **Death Stranding**, and more.
- **Cyberware Ripperdoc Schematic (122 implants):** Interactive 10-slot body diagram with exact per-slot limits (`Arms 1`, `Frontal Cortex 3`, `Hands 1→2` via **Ambidextrous**, `Skeleton 2→3` via **License to Chrome**), live Capacity & Net RAM meters, and per-tier effect scaling across all 11 in-game tiers (`T1`–`T5++`).
- **Offline Interactive Map:** Switchable **4K Road & Districts** and **Satellite** maps with 44 unmarked free-roam & Balatro Joker pins, zoom/pan, Inspector mini-map previews, and a persistent **Move pin** editor.
- **Multi-Playthrough Profiles:** Steam-style startup playthrough switcher (`Streetkid` / `Corpo` / `Nomad`) with separate progress, notes, and cyberware builds while sharing pictures.
- **Dark & Light Themes + Spoiler Toggle + `.zip` Backups:** Full backup export/import of your progress, notes, pictures, and data files.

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
| `Ctrl+1` – `Ctrl+6` | Switch between Catalogue, Missable, Missions, Easter Eggs, Cyberware, and Map |
| `Ctrl+V` | Paste a screenshot into the selected item |
| `Esc` | Close inspector panel or clear focus |

---

## Editable Offline Data Layout

All tracker data is stored separately from code under `data/`:

```text
data/
├── items.json          # Collectibles & Capacity Shards catalogue
├── missions.json       # Main Jobs, Side Jobs, Gigs, Tarot & Cyberpsychos
├── easter-eggs.json    # Easter Eggs & secret walkthroughs
├── cyberware.json      # 122 implants with exact baseid tiers & per-tier stats
├── map-pins.json       # Unmarked & Easter Egg map coordinates
├── user-state.json     # Playthrough profiles, progress, notes & preferences
├── pictures/           # Offline item & Easter Egg images
└── maps/               # Offline 4K Night City maps
```
