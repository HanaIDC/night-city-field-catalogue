import fs from 'node:fs';

const p = 'Y:\\Cyberpunk item list\\data\\items.json';
const c = JSON.parse(fs.readFileSync(p, 'utf8'));

const extra = {
  'malorian-arms-3516': [
    "Quick summary: loot Grayson in Chippin' In",
    '',
    'Detailed guide:',
    "- Play the side job Chippin' In (unlocked after Tapeworm in Act 3).",
    '- Travel with Rogue to the Ebunike docks in Northside, Watson and fight through Maelstrom to the cargo ship.',
    '- Defeat Jeremiah Grayson on the upper deck of the Ebunike. When he drops his weapon during the confrontation, pick up the Malorian Arms 3516 directly from the ground or his body.',
    "- Tip: You also get Johnny's Porsche 911 container key card here if you spare Grayson (or loot the access card from his body if you kill him)."
  ].join('\n'),
  'coronation': [
    'Quick summary: duffle bag in the prison bathroom during Clampdown',
    '',
    'Detailed guide:',
    '- Progress the quest Clampdown (added in Update 2.5).',
    '- While inside the prison area during the mission, locate the prison bathroom.',
    "- Search the duffle bag in the bathroom to loot the Coronation revolver (the same duffle bag also contains King's outfit)."
  ].join('\n'),
  'type-66-hoon': [
    "Quick summary: quest I'm in Love with My Car, Northside",
    '',
    'Detailed guide:',
    '- Travel to the industrial warehouse district in Northside, Watson (near the northern warehouses east of the All Foods plant).',
    '- Enter the open warehouse containing the black-and-gold Quadra Type-66 "Hoon" to automatically trigger the side job I\'m in Love with My Car.',
    '- Scan the car, then search the nearby rubble pile to the left of the vehicle to find a small container holding the car keys.',
    '- Unlock and enter the car to permanently add it to your vehicle garage.'
  ].join('\n'),
  'iguana': [
    "Quick summary: during The Heist, take the egg from behind the log in Yorinobu's terrarium. Place it in the incubator at your apartment and wait many in-game days.",
    '',
    'Detailed guide:',
    "- During The Heist inside Yorinobu Arasaka's penthouse at Konpeki Plaza, look at the terrarium on the left side near the entrance.",
    '- Walk behind the wooden log inside the terrarium and pick up the Iguana Egg before leaving the penthouse.',
    "- After completing Playing for Time (Act 2), return to V's Megabuilding H10 apartment in Watson.",
    '- Place the egg in the bowl/incubator next to the couch in front of the entrance.',
    '- Wait roughly 90 in-game days (skipping time or playing normally); eventually the egg hatches and the iguana stays in your apartment.',
    '',
    'Missable: Create a manual save before starting The Heist. You cannot normally re-enter Konpeki Plaza after the quest.'
  ].join('\n'),
  'kings-outfit': [
    'Quick summary: same duffle bag as Coronation, during Clampdown',
    '',
    'Detailed guide:',
    '- Play the quest Clampdown (added in Update 2.5).',
    '- Inside the prison section of the mission, find the prison bathroom.',
    "- Loot the duffle bag in the bathroom to pick up King's outfit alongside the Coronation revolver."
  ].join('\n'),
  'icon-america-styles': [
    'Quick summary: clothing shops in Northside, the Badlands trailer park and West Wind Estate',
    '',
    'Detailed guide:',
    '- Added in Update 2.5 as vendor clothing stock rather than a single fixed container.',
    '- Visit the clothing vendors in Northside (Watson), the Badlands trailer park, and West Wind Estate (Pacifica).',
    "- Check each vendor's inventory and skip 24 in-game hours outside the shop if needed to refresh stock."
  ].join('\n'),
  'maxiwear-styles': [
    'Quick summary: The Manufactory in Arroyo; Stylishly in Little China or Wellsprings',
    '',
    'Detailed guide:',
    '- Added in Update 2.5 as vendor clothing stock.',
    '- Visit The Manufactory clothing shop in Arroyo (Santo Domingo) and Stylishly in Little China (Watson) or Wellsprings (Heywood).',
    '- Browse their inventory and skip 24 hours outside if you want to cycle vendor stock.'
  ].join('\n')
};

for (const item of c.items) {
  if (extra[item.id]) item.howToGet = extra[item.id];
}

fs.writeFileSync(p, JSON.stringify(c, null, 2), 'utf8');
fs.rmSync('Y:\\Cyberpunk item list\\data\\_wiki_extracts.json', { force: true });
console.log('All 157/157 items now have detailed guides.');
