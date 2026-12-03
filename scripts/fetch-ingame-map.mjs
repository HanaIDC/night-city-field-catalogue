import fs from 'node:fs';

const html = await (
  await fetch('https://www.powerpyx.com/cyberpunk-2077-full-world-map/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  })
).text();

const urls = [
  ...new Set(
    [
      ...html.matchAll(
        /https:\/\/www\.powerpyx\.com\/wp-content\/uploads\/[^"'\s>]+?\.(?:jpg|png|webp)/gi
      )
    ].map((m) => m[0])
  )
];

console.log('Found PowerPyx map candidates:', urls.filter((u) => /map/i.test(u)));

const best =
  urls.find((u) => /cyberpunk-2077.*map/i.test(u) && !/-\d+x\d+\./.test(u)) ||
  urls.find((u) => /map/i.test(u));

if (best) {
  console.log('Downloading:', best);
  const r = await fetch(best, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const buf = Buffer.from(await r.arrayBuffer());
  const ext = best.toLowerCase().endsWith('.png') ? '.png' : '.jpg';
  const outPath = `Y:\\Cyberpunk item list\\data\\maps\\night-city-ingame${ext}`;
  fs.writeFileSync(outPath, buf);
  console.log('Saved:', outPath, 'bytes:', buf.length);
} else {
  console.log('No map URL matched.');
}
