import fs from 'node:fs';
import path from 'node:path';

const EGGS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\easter-eggs.json');
const doc = JSON.parse(fs.readFileSync(EGGS_PATH, 'utf8'));

const FAST_TRAVEL_AND_REWARDS = {
  'ee-balatro-jokers': {
    fastTravel: 'Start anywhere (Patch 2.2+) → First stop: Columbarium (North Oak)',
    rewardItemIds: ['joker-of-night-city-shirt']
  },
  'ee-ff06b5': {
    fastTravel: 'Protein Farm (Biotechnica Flats, Badlands)',
    rewardItemIds: ['mackinaw-demiurge']
  },
  'ee-dev-room': {
    fastTravel: 'Kabuki Market (Watson)',
    rewardItemIds: []
  },
  'ee-edgerunners': {
    fastTravel: 'Megabuilding H4 (Arroyo, Santo Domingo)',
    rewardItemIds: ['davids-jacket', 'guts']
  },
  'ee-blade-runner': {
    fastTravel: 'Congress & MLK (Vista del Rey, Heywood)',
    rewardItemIds: []
  },
  'ee-hideo-kojima': {
    fastTravel: 'Konpeki Plaza Hotel Lobby (during The Heist)',
    rewardItemIds: []
  },
  'ee-death-stranding': {
    fastTravel: 'NCPD Forensics Lab (during The Hunt)',
    rewardItemIds: []
  },
  'ee-portal-glados': {
    fastTravel: 'Coastview / Pacifica (during Epistrophy: Coastview)',
    rewardItemIds: []
  },
  'ee-the-office': {
    fastTravel: 'Afterlife Bar (Watson) — speak to Dennis Cranmer',
    rewardItemIds: ['scalpel']
  },
  'ee-gta-san-andreas': {
    fastTravel: 'Solar Power Station (Eastern Badlands)',
    rewardItemIds: []
  },
  'ee-mad-max': {
    fastTravel: 'Protein Farm (Biotechnica Flats, Badlands)',
    rewardItemIds: []
  },
  'ee-terminator-2': {
    fastTravel: 'West Wind Apartments / Pacifica Drainage Canal',
    rewardItemIds: []
  },
  'ee-witcher-3': {
    fastTravel: 'Arasaka Tower (Corpo) / Any Roach Race Arcade Cabinet',
    rewardItemIds: ['gwynbleidd', 'wolf-school-jacket']
  },
  'ee-matrix': {
    fastTravel: 'Misty\'s Esoterica (Little China) / Badlands Movie Set',
    rewardItemIds: []
  },
  'ee-half-life-3': {
    fastTravel: 'Eastern Badlands Canyon / Trailer Outskirts',
    rewardItemIds: []
  },
  'ee-batman-murkman': {
    fastTravel: 'Sunset Motel (Badlands — Raffen Shiv Tunnel)',
    rewardItemIds: ['caliburn-murkmobile']
  },
  'ee-fallout-vault': {
    fastTravel: 'Southern Badlands (near Solar Arrays)',
    rewardItemIds: []
  },
  'ee-dark-souls-bonfire': {
    fastTravel: 'Terra Cognita (Dogtown, Phantom Liberty)',
    rewardItemIds: []
  },
  'ee-indiana-jones': {
    fastTravel: 'Medeski Fuel Station (Badlands Landfill)',
    rewardItemIds: []
  },
  'ee-john-wick': {
    fastTravel: 'EBM Petrochem Stadium Black Market (Dogtown, PL)',
    rewardItemIds: []
  }
};

for (const egg of doc.items) {
  const meta = FAST_TRAVEL_AND_REWARDS[egg.id] || { fastTravel: egg.district, rewardItemIds: [] };
  egg.fastTravel = meta.fastTravel;
  egg.rewardItemIds = meta.rewardItemIds;

  // Convert raw bullet lines into crisp numbered steps (01, 02, 03...) without losing any detail
  const lines = egg.howToDoIt.split('\n');
  const steps = [];
  const callouts = [];
  for (const raw of lines) {
    const t = raw.trim();
    if (!t || t === 'Detailed guide:' || t.startsWith('Quick summary:')) continue;
    if (/^(Missable|Requirement|Fallback):/.test(t)) {
      callouts.push(t);
      continue;
    }
    const clean = t
      .replace(/^-\s*/, '')
      .replace(/^Step\s+\d+:\s*/i, '')
      .replace(/^\d+\.\s*/, '')
      .trim();
    if (clean) {
      steps.push(`${steps.length + 1}. ${clean}`);
    }
  }

  egg.howToDoIt = [
    'Detailed guide:',
    ...steps,
    ...(callouts.length > 0 ? ['', ...callouts] : [])
  ].join('\n');
}

fs.writeFileSync(EGGS_PATH, JSON.stringify(doc, null, 2), 'utf8');
console.log(`Upgraded all ${doc.items.length} Easter Eggs with Fast Travel, numbered steps, and linked rewards.`);
