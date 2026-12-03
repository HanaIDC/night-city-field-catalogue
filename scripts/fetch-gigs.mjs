import fs from 'node:fs';

const API = 'https://cyberpunk.fandom.com/api.php';
const fetchJson = async (p) =>
  (
    await fetch(`${API}?${new URLSearchParams({ format: 'json', ...p }).toString()}`, {
      headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
    })
  ).json();

function clean(s) {
  return String(s || '')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const cm = await fetchJson({
  action: 'query',
  list: 'categorymembers',
  cmtitle: 'Category:Cyberpunk 2077 Gigs',
  cmlimit: '200',
  cmtype: 'page'
});

const titles = (cm.query?.categorymembers || [])
  .map((x) => x.title)
  .filter((t) => t.startsWith('Gig:'));

console.log('Found gig pages:', titles.length);

const gigs = [];
for (let i = 0; i < titles.length; i += 20) {
  const batch = titles.slice(i, i + 20);
  const data = await fetchJson({
    action: 'query',
    titles: batch.join('|'),
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  });

  for (const p of Object.values(data.query?.pages || {})) {
    const wt = p.revisions?.[0]?.slots?.main?.['*'] || '';
    const getField = (k) => {
      const m = wt.match(new RegExp(`^\\|\\s*${k}\\s*=\\s*(.+)$`, 'im'));
      return m ? clean(m[1]) : '';
    };
    const district = getField('district') || 'Night City';
    const sub = getField('sub_district');
    const fixer = getField('giver') || getField('fixer') || '';
    const obj = getField('objective') || '';
    const isPL = /dogtown/i.test(district) || /phantom liberty/i.test(wt);
    let group = fixer ? `${district} — ${fixer}` : district;
    if (isPL && !group.includes('(PL)')) group += ' (PL)';

    const slug = p.title
      .toLowerCase()
      .replace(/^gig:\s*/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    gigs.push({
      id: `gig-${slug}`,
      name: p.title,
      type: 'Gig',
      group,
      location: sub && sub !== district ? `${sub}, ${district}` : district,
      objective: obj,
      phantomLiberty: isPL
    });
  }
}

gigs.sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));

const mPath = 'Y:\\Cyberpunk item list\\data\\missions.json';
const doc = JSON.parse(fs.readFileSync(mPath, 'utf8'));
const nonGigs = doc.missions.filter((m) => m.type !== 'Gig');
let order = nonGigs.length;
for (const g of gigs) {
  order += 1;
  nonGigs.push({ ...g, order });
}
doc.missions = nonGigs;
fs.writeFileSync(mPath, JSON.stringify(doc, null, 2), 'utf8');

console.log(`Updated missions.json! Total: ${doc.missions.length} (Gigs added: ${gigs.length})`);
