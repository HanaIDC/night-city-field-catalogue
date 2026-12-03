import fs from 'node:fs';
import path from 'node:path';

const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

async function fetchJson(params) {
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params }).toString()}`, {
    headers: HEADERS
  });
  return res.json();
}

async function getAllCategoryMembers(catTitle) {
  const titles = [];
  let cmcontinue = '';
  do {
    const params = {
      action: 'query',
      list: 'categorymembers',
      cmtitle: catTitle,
      cmlimit: '200',
      cmtype: 'page'
    };
    if (cmcontinue) params.cmcontinue = cmcontinue;
    const data = await fetchJson(params);
    for (const m of data.query?.categorymembers || []) {
      titles.push(m.title);
    }
    cmcontinue = data.continue?.cmcontinue || '';
  } while (cmcontinue);
  return titles;
}

const CATEGORIES = [
  ['Main Job', 'Category:Cyberpunk 2077 Main Jobs'],
  ['Side Job', 'Category:Cyberpunk 2077 Side Jobs'],
  ['Minor Job', 'Category:Cyberpunk 2077 Minor Jobs'],
  ['Gig', 'Category:Cyberpunk 2077 Gigs'],
  ['Main Job', 'Category:Phantom Liberty Main Jobs'],
  ['Side Job', 'Category:Phantom Liberty Side Jobs'],
  ['Minor Job', 'Category:Phantom Liberty Minor Jobs'],
  ['Gig', 'Category:Phantom Liberty Gigs'],
  ['Minor Job', 'Category:Cyberpunk 2077 Secret Quests']
];

const byTitle = new Map(); // title -> type
for (const [type, cat] of CATEGORIES) {
  const members = await getAllCategoryMembers(cat);
  console.log(`${cat}: ${members.length}`);
  for (const t of members) {
    if (
      t.startsWith('Cyberpunk 2077 ') ||
      t.startsWith('Phantom Liberty ') ||
      /^(Main Jobs|Side Jobs|Minor Jobs|Gigs|Quests)$/i.test(t)
    ) {
      continue;
    }
    if (!byTitle.has(t)) {
      byTitle.set(t, type);
    }
  }
}

const allTitles = [...byTitle.keys()];
console.log(`Total unique mission pages discovered: ${allTitles.length}`);

// Batch fetch infoboxes (25 at a time)
const missionMeta = {};
for (let i = 0; i < allTitles.length; i += 25) {
  const batch = allTitles.slice(i, i + 25);
  const data = await fetchJson({
    action: 'query',
    titles: batch.join('|'),
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  });

  const normMap = {};
  for (const n of data.query?.normalized || []) normMap[n.from] = n.to;
  const redirMap = {};
  for (const r of data.query?.redirects || []) redirMap[r.from] = r.to;
  const pagesByTitle = {};
  for (const p of Object.values(data.query?.pages || {})) {
    pagesByTitle[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
  }

  for (const t of batch) {
    const t1 = normMap[t] || t;
    const t2 = redirMap[t1] || t1;
    const wt = pagesByTitle[t2] || pagesByTitle[t1] || pagesByTitle[t] || '';
    const getField = (k) => {
      const m = wt.match(new RegExp(`^\\s*\\|\\s*${k}\\s*=\\s*(.+)$`, 'im'));
      return m
        ? m[1]
            .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
            .replace(/<ref[^>]*\/>/gi, '')
            .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
            .replace(/\[\[([^\]]+)\]\]/g, '$1')
            .replace(/\{\{[^{}]*\}\}/g, '')
            .replace(/<[^>]+>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
        : '';
    };
    const isPL =
      /\{\{CP\|(?:2077)?PL\}\}|Phantom Liberty|Dogtown/i.test(wt.slice(0, 1200));

    missionMeta[t] = {
      type: byTitle.get(t),
      district: getField('district') || getField('location'),
      subDistrict: getField('sub_district'),
      giver: getField('giver') || getField('fixer'),
      objective: getField('objective'),
      previous: getField('previous'),
      act: getField('act'),
      lifepath: getField('lifepath'),
      phantomLiberty: isPL,
      hasInfobox: /Infobox Quest/i.test(wt)
    };
  }
}

fs.writeFileSync(
  path.resolve('Y:\\Cyberpunk item list\\data\\_all_missions_wiki.json'),
  JSON.stringify(missionMeta, null, 2),
  'utf8'
);
console.log('Saved _all_missions_wiki.json with metadata for', Object.keys(missionMeta).length, 'missions.');
