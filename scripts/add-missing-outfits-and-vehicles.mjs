import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const state = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
if (!state.sharedPictures) state.sharedPictures = {};

const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

const EXTRA_ITEMS = [
  // Missing Iconic / Special Clothes & Outfits
  {
    id: 'davids-jacket',
    name: "David's Jacket",
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Legendary',
    quest: 'Over the Edge',
    requirement: '',
    missable: false,
    phantomLiberty: false,
    wikiTitle: "David's Jacket",
    howToGet: [
      'Detailed guide:',
      '1. Fast travel to Megabuilding H4 in Arroyo (Santo Domingo) and walk into the alley to the left of the entrance.',
      '2. Look for the green Edgerunners graffiti tag and pick up the glowing BD wreath from the trash can to start the side job "Over the Edge".',
      '3. Text Muamar "El Capitan" Reyes, wait 24 in-game hours for Falco\'s message, then pick up David\'s Jacket from El Capitan\'s drop-off box at the Dam.'
    ].join('\n')
  },
  {
    id: 'aldecaldos-rally-bolero',
    name: 'Aldecaldos Rally Bolero Jacket',
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Legendary',
    quest: 'We Gotta Live Together',
    requirement: '',
    missable: false,
    acquisitionType: 'choice',
    choiceNote: 'Requires choosing the Aldecaldos / Panam ending route (do NOT betray Panam to Saul).',
    phantomLiberty: false,
    wikiTitle: 'Aldecaldos rally bolero jacket',
    howToGet: [
      'Detailed guide:',
      '1. Complete Panam\'s questline without betraying her to Saul.',
      '2. On Misty\'s rooftop during Nocturne Op55N1, call Panam to start "We Gotta Live Together".',
      '3. During the ceremony at the Aldecaldos camp, Panam gifts you the Iconic Aldecaldos Rally Bolero Jacket.'
    ].join('\n')
  },
  {
    id: 'maxtac-armor-set',
    name: 'MaxTac Armor Set (3 pieces)',
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Legendary',
    quest: 'Pyramid Song',
    requirement: '',
    missable: false,
    acquisitionType: 'choice',
    choiceNote: 'Requires romancing Judy Álvarez (female V body + voice) and completing Pyramid Song.',
    phantomLiberty: false,
    wikiTitle: 'MaxTac helmet',
    howToGet: [
      'Detailed guide:',
      '1. Complete Judy\'s romance in "Pyramid Song" (without taking Maiko\'s payment in Pisces).',
      '2. Wait for Judy to text you about leaving a surprise in her apartment (Kabuki, Watson).',
      '3. Open the chest in Judy\'s bedroom to claim all 3 Iconic MaxTac pieces (Helmet, Vest, Pants).'
    ].join('\n')
  },
  {
    id: 'yorinobus-outfit',
    name: "Yorinobu's Formal Outfit (Coat, Slacks, Boots)",
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Epic',
    quest: 'The Heist',
    requirement: '',
    missable: true,
    missableQuest: 'The Heist',
    missableNote: 'Loot the suitcase in Yorinobu\'s penthouse before leaving Konpeki Plaza.',
    phantomLiberty: false,
    wikiTitle: "Yorinobu's formal slacks",
    howToGet: [
      'Detailed guide:',
      '1. During Act 1 main job "The Heist", once inside Yorinobu Arasaka\'s penthouse in Konpeki Plaza, look near the wardrobe/living area for an open suitcase.',
      '2. Loot Yorinobu\'s Coat, Formal Slacks, and Steel-Toed Boots before the lockdown.',
      '',
      'Missable: Konpeki Plaza cannot normally be re-entered after The Heist.'
    ].join('\n')
  },
  {
    id: 'wolf-school-jacket',
    name: 'Wolf School Jacket & Wild Hunt Vest',
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Legendary',
    quest: '',
    requirement: 'Linked GOG Account',
    missable: false,
    phantomLiberty: false,
    wikiTitle: 'Wolf School jacket',
    howToGet: [
      'Detailed guide:',
      '1. Link Cyberpunk 2077 to your GOG account via the REDlauncher / My Rewards menu.',
      '2. Open V\'s Stash in any apartment to claim the Wolf School Jacket, Wild Hunt Vest, and Galaxy T-Shirt.'
    ].join('\n')
  },
  {
    id: 'joker-of-night-city-shirt',
    name: 'Joker of Night City T-Shirt (Balatro)',
    category: 'Clothes',
    subType: 'Iconic & Special Outfits',
    rarity: 'Epic',
    quest: '',
    requirement: 'Update 2.2+',
    missable: false,
    phantomLiberty: false,
    wikiTitle: 'The Fool',
    howToGet: [
      'Detailed guide:',
      '1. Complete Jim B.\'s sequential 10-Joker Balatro hunt (see Easter Eggs -> Balatro for all 10 locations and map pins).',
      '2. At Joker #10 (Ramen shop backroom near Rainbow Cadenza in Japantown), loot the Joker of Night City T-Shirt alongside the final Joker card.'
    ].join('\n')
  },
  {
    id: 'legendary-role-sets-fixer-netrunner',
    name: 'Hidden Role Armor Sets (Fixer, Netrunner, Solo, Techie, Media, Rockerboy, Cop, Corpo)',
    category: 'Clothes',
    subType: 'Hidden Free-Roam Sets',
    rarity: 'Legendary',
    quest: '',
    requirement: '',
    missable: false,
    phantomLiberty: false,
    wikiTitle: 'Legendary Netrunner Set',
    howToGet: [
      'Detailed guide:',
      '1. Eight classic Tabletop RPG role outfits (3–5 pieces each) are hidden on unmarked corpses and containers across every district of Night City and the Badlands.',
      '2. Sets to hunt: Fixer (Badlands/Santo Domingo), Netrunner (Watson/Pacifica/Badlands), Solo (Watson/Heywood/Santo Domingo), Techie (Badlands/Santo Domingo), Media (Watson/Westbrook/Heywood), Rockerboy (Westbrook/Heywood), Cop (Watson/Westbrook/Badlands), and Corpo (Watson/City Center/Westbrook).',
      '3. These never expire and can be looted in free-roam at any time.'
    ].join('\n')
  },
  // Missing Special / Quest Vehicles
  {
    id: 'porsche-911-cabriolet',
    name: 'Porsche 911 Turbo Cabriolet (930)',
    category: 'Vehicles',
    subType: 'Cars and trucks',
    rarity: 'Legendary',
    quest: 'Shape of a Pony',
    requirement: 'Update 2.1+ (73,000 Eddies)',
    missable: false,
    phantomLiberty: false,
    wikiTitle: 'Porsche 911 Turbo Cabriolet (930)',
    howToGet: [
      'Detailed guide:',
      '1. Added in Patch 2.1. Open any Autofixer terminal (or V\'s apartment PC) and purchase the Porsche 911 Turbo Cabriolet listing for 73,000 eddies.',
      '2. El Capitan texts you that the car was stolen, triggering the side job "Shape of a Pony".',
      '3. Track the car to the warehouse/garage in Northside (Watson), clear the enemies, and drive the convertible Porsche out to permanently keep it.'
    ].join('\n')
  }
];

const existingIds = new Set(catalogue.items.map((i) => i.id));
let added = 0;

for (const rawItem of EXTRA_ITEMS) {
  if (existingIds.has(rawItem.id)) continue;
  const { wikiTitle, ...item } = rawItem;
  item.order = catalogue.items.length + 1;
  catalogue.items.push(item);
  existingIds.add(item.id);
  added++;

  // Download offline wiki image for each newly added item
  try {
    const q = await (
      await fetch(
        `${API}?${new URLSearchParams({
          action: 'query',
          format: 'json',
          titles: wikiTitle,
          redirects: '1',
          prop: 'pageimages',
          piprop: 'thumbnail|original',
          pithumbsize: '640'
        })}`,
        { headers: HEADERS }
      )
    ).json();
    const page = Object.values(q.query?.pages || {})[0];
    const imgUrl = page?.thumbnail?.source || page?.original?.source;
    if (imgUrl) {
      const r = await fetch(imgUrl, { headers: HEADERS });
      if (r.ok) {
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        const ext = ct.includes('webp') ? '.webp' : ct.includes('jpeg') || ct.includes('jpg') ? '.jpg' : '.png';
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 500) {
          const filename = `${item.id}${ext}`;
          fs.writeFileSync(path.join(PICTURES_DIR, filename), buf);
          state.sharedPictures[item.id] = filename;
        }
      }
    }
  } catch {
    // ignore optional image failure
  }
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
fs.writeFileSync(USER_STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
fs.rmSync(path.resolve('Y:\\Cyberpunk item list\\scripts\\audit-missing-catalogue.mjs'), { force: true });

console.log(`Added ${added} missing Iconic Outfits & Vehicles. Total Catalogue items: ${catalogue.items.length}`);
