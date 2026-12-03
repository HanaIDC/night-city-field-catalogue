import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');
const EXTRACTS_PATH = path.join(DATA_DIR, '_wiki_extracts.json');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const userState = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
const extracts = JSON.parse(fs.readFileSync(EXTRACTS_PATH, 'utf8'));

const API_BASE = 'https://cyberpunk.fandom.com/api.php';

async function fetchJson(params) {
  const url = `${API_BASE}?${new URLSearchParams({ format: 'json', ...params }).toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// 1. Fix Colby "Grand Butte" image to Thorton Colby CX410 Butte
try {
  const q = await fetchJson({
    action: 'query',
    titles: 'Thorton Colby CX410 Butte',
    redirects: '1',
    prop: 'pageimages',
    piprop: 'thumbnail|original',
    pithumbsize: '640'
  });
  const p = Object.values(q.query?.pages || {})[0];
  const imgUrl = p?.thumbnail?.source || p?.original?.source;
  if (imgUrl) {
    const imgRes = await fetch(imgUrl, {
      headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
    });
    if (imgRes.ok) {
      const buf = Buffer.from(await imgRes.arrayBuffer());
      fs.writeFileSync(path.join(PICTURES_DIR, 'colby-grand-butte.png'), buf);
      userState.entries['colby-grand-butte'] = {
        ...(userState.entries['colby-grand-butte'] || { collected: false, note: '' }),
        picture: 'colby-grand-butte.png'
      };
      extracts['colby-grand-butte'].wikiTitle = p.title;
      console.log('Fixed colby-grand-butte image ->', p.title);
    }
  }
} catch (err) {
  console.warn('Could not update colby-grand-butte image:', err.message);
}

// 2. Batch-fetch wikitext for all 157 wiki titles (20 per batch)
const titleById = {};
for (const item of catalogue.items) {
  titleById[item.id] = extracts[item.id]?.wikiTitle || item.name;
}

const uniqueTitles = [...new Set(Object.values(titleById))];
const wikitextByTitle = {};

for (let i = 0; i < uniqueTitles.length; i += 20) {
  const batch = uniqueTitles.slice(i, i + 20);
  const data = await fetchJson({
    action: 'query',
    titles: batch.join('|'),
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  });
  const redirects = {};
  for (const r of data.query?.redirects || []) {
    redirects[r.from] = r.to;
  }
  const normalized = {};
  for (const n of data.query?.normalized || []) {
    normalized[n.from] = n.to;
  }
  const pages = Object.values(data.query?.pages || {});
  const pageByTitle = {};
  for (const p of pages) {
    const wt = p.revisions?.[0]?.slots?.main?.['*'] || '';
    pageByTitle[p.title] = wt;
  }
  for (const t of batch) {
    const t1 = normalized[t] || t;
    const t2 = redirects[t1] || t1;
    wikitextByTitle[t] = pageByTitle[t2] || pageByTitle[t1] || pageByTitle[t] || '';
  }
}

function cleanWikitext(raw) {
  if (!raw) return '';
  let s = raw;
  // Remove comments & refs
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  s = s.replace(/<ref[^>]*\/>/gi, '');
  // Remove gallery/file/image blocks
  s = s.replace(/<gallery[\s\S]*?<\/gallery>/gi, '');
  s = s.replace(/\[\[(?:File|Image):[^\]]+\]\]/gi, '');
  // Replace common templates
  s = s.replace(/\{\{efn\|([^}]+)\}\}/gi, ' ($1)');
  s = s.replace(/\{\{Icon\|[^}]+\}\}/gi, '');
  // Strip remaining templates iteratively (up to 3 passes for nested templates)
  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\{\{[^{}]*\}\}/g, '');
  }
  // Convert wiki links [[Target|Label]] -> Label, [[Target]] -> Target
  s = s.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  // Convert external links [url label] -> label
  s = s.replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1');
  s = s.replace(/\[https?:\/\/\S+\]/g, '');
  // Strip bold/italic quotes & HTML tags
  s = s.replace(/'''?/g, '');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/?[^>]+>/g, '');
  // Convert bullet stars into clean dashes
  s = s.replace(/^\*+\s*/gm, '- ');
  s = s.replace(/^#+\s*/gm, '- ');
  // Clean sub-headings inside the section
  s = s.replace(/^={3,4}\s*([^=]+?)\s*={3,4}$/gm, '$1:');
  // Collapse whitespace
  s = s.replace(/[ \t]+/g, ' ');
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

function extractSection(wt, headingRegex) {
  if (!wt) return '';
  const lines = wt.split(/\r?\n/);
  let capturing = false;
  let capLevel = 2;
  const out = [];

  for (const line of lines) {
    const h = line.match(/^(={2,4})\s*([^=]+?)\s*\1\s*$/);
    if (h) {
      const level = h[1].length;
      const title = h[2].trim();
      if (!capturing) {
        if (headingRegex.test(title)) {
          capturing = true;
          capLevel = level;
        }
      } else {
        if (level <= capLevel) {
          break;
        }
        out.push(line);
      }
      continue;
    }
    if (capturing) {
      out.push(line);
    }
  }
  return cleanWikitext(out.join('\n'));
}

function extractInfoboxField(wt, fieldNames) {
  if (!wt) return '';
  for (const field of fieldNames) {
    const re = new RegExp(`^\\|\\s*${field}\\s*=\\s*(.+)$`, 'im');
    const m = wt.match(re);
    if (m && m[1].trim()) {
      return cleanWikitext(m[1].trim());
    }
  }
  return '';
}

let enrichedCount = 0;
const stillShort = [];

for (const item of catalogue.items) {
  const wt = wikitextByTitle[titleById[item.id]] || '';
  const acq = extractSection(
    wt,
    /^(Acquisition|How to (obtain|get|acquire)|Location|Locations|Obtaining|Availability)$/i
  );
  const locationField = extractInfoboxField(wt, ['location', 'locations', 'obtained', 'source']);

  // Keep the user's original concise checklist instruction intact
  const original = item.howToGet.split('\n\nDetails:\n')[0].trim();

  const detailBlocks = [];
  if (acq && acq.length > 25) {
    detailBlocks.push(acq);
  } else if (locationField && locationField.length > 10 && locationField.toLowerCase() !== original.toLowerCase()) {
    detailBlocks.push(`Location: ${locationField}`);
  }

  // Add helpful missable / black market context if applicable
  const notes = [];
  if (item.missable) {
    const extra = item.missableNote ? ` (${item.missableNote})` : '';
    notes.push(
      `Missable: Create a manual save before starting ${item.missableQuest || item.quest || 'this quest'}${extra}.`
    );
    if (item.category === 'Weapons') {
      notes.push(
        `Fallback: If missed, check Herold Lowe's black market vendor at the EBM Petrochem Stadium in Dogtown (Phantom Liberty required; ending-only weapons cannot be bought back).`
      );
    }
  }
  if (item.requirement) {
    notes.push(`Requirement: ${item.requirement}.`);
  }

  if (detailBlocks.length > 0) {
    enrichedCount++;
    const combined = [
      `Quick summary: ${original}`,
      '',
      'Detailed guide:',
      detailBlocks.join('\n\n'),
      ...(notes.length > 0 ? ['', ...notes] : [])
    ].join('\n');
    item.howToGet = combined;
  } else {
    stillShort.push({ id: item.id, name: item.name, original });
    if (notes.length > 0) {
      item.howToGet = [`Quick summary: ${original}`, '', ...notes].join('\n');
    }
  }
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
fs.writeFileSync(USER_STATE_PATH, JSON.stringify(userState, null, 2), 'utf8');

console.log(`Enriched ${enrichedCount}/${catalogue.items.length} items with detailed wiki walkthroughs.`);
console.log(`Remaining items without wiki Acquisition section (${stillShort.length}):`);
for (const s of stillShort) {
  console.log(`  - ${s.id}: ${s.name}`);
}
