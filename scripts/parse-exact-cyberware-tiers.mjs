import fs from 'node:fs';
import path from 'node:path';

const CW_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\cyberware.json');
const doc = JSON.parse(fs.readFileSync(CW_PATH, 'utf8'));

const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

const FULL_TIERS = ['T1', 'T1+', 'T2', 'T2+', 'T3', 'T3+', 'T4', 'T4+', 'T5', 'T5+', 'T5++'];

function cleanInline(s) {
  return String(s || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/&minus;/gi, '-')
    .replace(/&plus;/gi, '+')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[^>]+>/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function parseTiersFromBaseId(baseid) {
  if (!baseid) return null;
  const found = [];
  const checks = [
    ['T1', /Common(?!Plus)/i],
    ['T1+', /CommonPlus/i],
    ['T2', /Uncommon(?!Plus)/i],
    ['T2+', /UncommonPlus/i],
    ['T3', /Rare(?!Plus)/i],
    ['T3+', /RarePlus/i],
    ['T4', /Epic(?!Plus)/i],
    ['T4+', /EpicPlus/i],
    ['T5', /Legendary(?!Plus)/i],
    ['T5+', /LegendaryPlus(?!Plus)/i],
    ['T5++', /LegendaryPlusPlus/i]
  ];
  for (const [tier, re] of checks) {
    if (re.test(baseid)) found.push(tier);
  }
  return found.length > 0 ? found : null;
}

// Parse range templates like {{Q|T4|5.0}}-{{Q|T5++|7.5}} into exact per-tier values
function renderTemplateForTier(rawText, tier, availableTiers) {
  if (!rawText) return '';
  let text = cleanInline(rawText);

  // Match {{Q|Tstart|v1}} - {{Q|Tend|v2}} (dash, en-dash, or slash)
  text = text.replace(
    /\{\{Q\|(T\d\+?|\w+)\|([^}]+)\}\}\s*[-–—/]\s*\{\{Q\|(T\d\+{0,2}|\w+)\|([^}]+)\}\}/gi,
    (_m, tStartRaw, v1Str, tEndRaw, v2Str) => {
      const tStart = tStartRaw.toUpperCase();
      const tEnd = tEndRaw.toUpperCase();
      const n1 = parseFloat(v1Str);
      const n2 = parseFloat(v2Str);
      if (Number.isNaN(n1) || Number.isNaN(n2)) return v2Str;

      const iStart = FULL_TIERS.indexOf(tStart);
      const iEnd = FULL_TIERS.indexOf(tEnd);
      const iCur = FULL_TIERS.indexOf(tier);
      if (iStart === -1 || iEnd === -1 || iCur === -1 || iEnd <= iStart) return v2Str;

      const ratio = Math.max(0, Math.min(1, (iCur - iStart) / (iEnd - iStart)));
      const rawVal = n1 + (n2 - n1) * ratio;
      // Preserve decimal precision if either endpoint had decimals
      const hasDec = v1Str.includes('.') || v2Str.includes('.');
      const formatted = hasDec
        ? Number(rawVal.toFixed(1)).toString()
        : Math.round(rawVal).toString();
      return formatted;
    }
  );

  // Clean any remaining single {{Q|T5|val}} -> val
  text = text.replace(/\{\{Q\|[^|}]+\|([^}]+)\}\}/gi, '$1');
  text = text.replace(/\{\{[^{}]*\}\}/g, '');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

// Extract the full multiline value of a Wiki infobox field up to the next `|field =` or `}}`
function extractInfoboxMultiline(wt, fieldName) {
  const re = new RegExp(`^\\s*\\|\\s*${fieldName}\\s*=\\s*([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_]+\\s*=|\\n\\s*\\}\\})`, 'im');
  const m = wt.match(re);
  return m ? m[1].trim() : '';
}

// Batch fetch wikitext for all 122 implants
const titles = doc.items.map((i) => i.name);
const wtByTitle = {};

for (let i = 0; i < titles.length; i += 25) {
  const batch = titles.slice(i, i + 25);
  const res = await fetch(
    `${API}?${new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: batch.join('|'),
      redirects: '1',
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main'
    }).toString()}`,
    { headers: HEADERS }
  );
  const data = await res.json();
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
    wtByTitle[t] = pagesByTitle[t2] || pagesByTitle[t1] || pagesByTitle[t] || '';
  }
}

// Exact hand-verified override for Axolotl matching the exact in-game table
const HAND_EXACT = {
  'cw-axolotl': {
    availableTiers: ['T4', 'T4+', 'T5', 'T5+', 'T5++'],
    capacity: 48,
    tierEffects: {
      T4: '-5% Cooldown instantly for all cyberware after neutralizing an enemy.',
      'T4+': '-5.5% Cooldown instantly for all cyberware after neutralizing an enemy.',
      T5: '-6.5% Cooldown instantly for all cyberware after neutralizing an enemy.',
      'T5+': '-7% Cooldown instantly for all cyberware after neutralizing an enemy.',
      'T5++': '-7.5% Cooldown instantly for all cyberware after neutralizing an enemy.'
    },
    tierShortStat: {
      T4: '-5% CD/kill',
      'T4+': '-5.5% CD/kill',
      T5: '-6.5% CD/kill',
      'T5+': '-7% CD/kill',
      'T5++': '-7.5% CD/kill'
    }
  }
};

let exactBaseIdCount = 0;
let scaledEffectCount = 0;

for (const cw of doc.items) {
  if (HAND_EXACT[cw.id]) {
    Object.assign(cw, HAND_EXACT[cw.id]);
    exactBaseIdCount++;
    scaledEffectCount++;
    continue;
  }

  const wt = wtByTitle[cw.name] || '';
  const baseid = extractInfoboxMultiline(wt, 'baseid');
  const parsedTiers = parseTiersFromBaseId(baseid);
  if (parsedTiers) {
    cw.availableTiers = parsedTiers;
    exactBaseIdCount++;
  } else if (!cw.availableTiers || cw.availableTiers.length === 0) {
    cw.availableTiers = cw.iconic ? ['T5', 'T5+', 'T5++'] : FULL_TIERS;
  }

  // Parse exact per-tier effects if wiki has {{Q|...}}-{{Q|...}} ranges
  const rawEffects = extractInfoboxMultiline(wt, 'effects');
  const rawArmor = extractInfoboxMultiline(wt, 'armor');
  const rawRam = extractInfoboxMultiline(wt, 'cd_ram');

  if (rawEffects && /\{\{Q\|/i.test(rawEffects)) {
    const tierEffects = {};
    const tierShortStat = {};
    for (const tier of cw.availableTiers) {
      const rendered = renderTemplateForTier(rawEffects, tier, cw.availableTiers);
      const armorVal = rawArmor ? renderTemplateForTier(rawArmor, tier, cw.availableTiers) : '';
      tierEffects[tier] = armorVal ? `${rendered}\nArmor: ${armorVal}` : rendered;

      // Extract first numeric stat snippet for compact row display
      const statMatch = rendered.match(/[+-]?\d+(?:\.\d+)?%?(?:\s*(?:sec|s|m|RAM|Armor|HP|Health|Cooldown|Crit|Damage|Mitigation|Stamina))?/i);
      if (statMatch) {
        tierShortStat[tier] = statMatch[0].trim();
      }
    }
    cw.tierEffects = tierEffects;
    if (Object.keys(tierShortStat).length > 0) cw.tierShortStat = tierShortStat;
    scaledEffectCount++;
  }

  // Parse per-tier RAM from cd_ram if present
  if (rawRam && /\{\{Q\|/i.test(rawRam)) {
    const tierRam = {};
    for (const tier of cw.availableTiers) {
      const val = parseInt(renderTemplateForTier(rawRam, tier, cw.availableTiers), 10);
      if (!Number.isNaN(val)) tierRam[tier] = val;
    }
    if (Object.keys(tierRam).length > 0) cw.tierRam = tierRam;
  }

  // Fill in plus-tier RAM/CapBonus for curated decks/compressor if missing
  if (cw.tierRam) {
    const filled = {};
    let last = cw.ram;
    for (const t of cw.availableTiers) {
      if (cw.tierRam[t] !== undefined) {
        last = cw.tierRam[t];
      } else {
        const baseT = t.replace(/\+$/, '');
        if (cw.tierRam[baseT] !== undefined) last = cw.tierRam[baseT];
      }
      filled[t] = last;
    }
    cw.tierRam = filled;
  }

  if (cw.tierCapBonus) {
    const filled = {};
    let last = 30;
    for (const t of cw.availableTiers) {
      if (cw.tierCapBonus[t] !== undefined) last = cw.tierCapBonus[t];
      filled[t] = last;
    }
    cw.tierCapBonus = filled;
  }
}

fs.writeFileSync(CW_PATH, JSON.stringify(doc, null, 2), 'utf8');
console.log(
  `Parsed exact baseid tiers for ${exactBaseIdCount}/${doc.items.length} implants; per-tier scaling effects for ${scaledEffectCount} implants.`
);
const ax = doc.items.find((i) => i.id === 'cw-axolotl');
console.log('Axolotl check:', ax.availableTiers, ax.tierShortStat);
