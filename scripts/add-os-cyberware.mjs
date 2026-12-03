import fs from 'node:fs';

const p = 'Y:\\Cyberpunk item list\\data\\cyberware.json';
const doc = JSON.parse(fs.readFileSync(p, 'utf8'));

const extraOS = [
  {
    id: 'cw-arasaka-mk5',
    name: 'Arasaka Shadow Cyberdeck',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 16,
    ram: 16,
    effect:
      'Stealth netrunner deck: -2 RAM cost for Covert quickhacks, +40% duration on Covert quickhacks, and slows enemy trace progress when using Takedowns.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-militech-paraline',
    name: 'Militech Paraline',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 14,
    ram: 16,
    effect:
      'Balanced starter/combat deck: +10% Smart Weapon damage and +60% Monowire electrical damage while Overclock is active.',
    whereToGet: 'Starter Cyberdeck / any Ripperdoc.'
  },
  {
    id: 'cw-raven-microcyber',
    name: 'Raven Microcyber',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 20,
    ram: 16,
    effect:
      'Spreads Contagion and quickhacks immediately across enemies with +15% quickhack spread distance.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-biotech-sigma',
    name: 'Biotech Σ Cyberdeck',
    slot: 'Operating System',
    subType: 'Cyberdeck',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 16,
    ram: 16,
    effect:
      'Damage-over-time specialist deck: +30% Overheat/Contagion/Burn DoT damage and +25% Monowire damage against enemies affected by DoT.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-dynalar-sandevistan',
    name: 'Dynalar Sandevistan',
    slot: 'Operating System',
    subType: 'Sandevistan',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 16,
    ram: 0,
    effect:
      'Reliable mid-game Sandevistan: slows time by 50% for 8s, +15% Crit Chance and +15% Crit Damage while active.',
    whereToGet: 'Buy from any Ripperdoc starting at Level 10.'
  },
  {
    id: 'cw-zetatech-sandevistan',
    name: 'Zetatech Sandevistan',
    slot: 'Operating System',
    subType: 'Sandevistan',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 14,
    ram: 0,
    effect:
      'Airborne combat Sandevistan: slows time by 30% (60% in mid-air), reduces fall damage and boosts mid-air accuracy.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-qiant-warp-dancer',
    name: 'QianT "Warp Dancer" Sandevistan',
    slot: 'Operating System',
    subType: 'Sandevistan',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 24,
    ram: 0,
    effect:
      'Slows time by 20% for 9s with +15% Mitigation Chance and +44% Mitigation Strength while active.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-biodyne-berserk',
    name: 'Biodyne Berserk',
    slot: 'Operating System',
    subType: 'Berserk',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 16,
    ram: 0,
    effect:
      'Melee-only invulnerability (HP cannot drop below 25%), +20% melee attack speed, +25% Crit Chance, +100% Crit Damage.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-moore-tech-berserk',
    name: 'Moore Tech Berserk',
    slot: 'Operating System',
    subType: 'Berserk',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 12,
    ram: 0,
    effect:
      'Entry-level Berserk: prevents death during duration, reduces stamina cost of melee attacks, and heals on melee kills.',
    whereToGet: 'Buy from any Ripperdoc.'
  },
  {
    id: 'cw-zetatech-berserk',
    name: 'Zetatech Berserk',
    slot: 'Operating System',
    subType: 'Berserk',
    rarity: 'Legendary',
    iconic: false,
    phantomLiberty: false,
    capacity: 20,
    ram: 0,
    effect:
      'Low-cooldown Berserk granting melee invulnerability, +25% attack speed, and boosted Superhero Landing radius.',
    whereToGet: 'Buy from any Ripperdoc.'
  }
];

const have = new Set(doc.items.map((i) => i.id));
for (const os of extraOS) {
  if (!have.has(os.id)) doc.items.push(os);
}
doc.items.sort(
  (a, b) =>
    a.slot.localeCompare(b.slot) ||
    (b.iconic ? 1 : 0) - (a.iconic ? 1 : 0) ||
    a.name.localeCompare(b.name)
);
fs.writeFileSync(p, JSON.stringify(doc, null, 2), 'utf8');
console.log('Total Cyberware implants:', doc.items.length);
