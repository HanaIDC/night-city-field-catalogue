const { app, BrowserWindow, ipcMain, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const APP_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(APP_ROOT, 'data');
const DOCS_DIR = path.join(APP_ROOT, 'docs');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');
const MAPS_DIR = path.join(DATA_DIR, 'maps');

fs.mkdirSync(DOCS_DIR, { recursive: true });

protocol.registerSchemesAsPrivileged([
  { scheme: 'cp-pic', privileges: { standard: true, secure: true, supportFetchAPI: true } },
  { scheme: 'cp-map', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

app.whenReady().then(async () => {
  protocol.handle('cp-pic', (req) => {
    const u = new URL(req.url);
    const f = path.basename(decodeURIComponent(u.hostname || u.pathname));
    const full = path.join(PICTURES_DIR, f);
    return fs.existsSync(full) ? net.fetch(pathToFileURL(full).toString()) : new Response('404', { status: 404 });
  });
  protocol.handle('cp-map', (req) => {
    const u = new URL(req.url);
    const f = path.basename(decodeURIComponent(u.hostname || u.pathname));
    const full = path.join(MAPS_DIR, f);
    return fs.existsSync(full) ? net.fetch(pathToFileURL(full).toString()) : new Response('404', { status: 404 });
  });

  // Read-only mock IPC with realistic sample progress (never touches data/user-state.json)
  ipcMain.handle('tracker:load', () => {
    const entries = {};
    for (const f of fs.readdirSync(PICTURES_DIR)) {
      const ext = path.extname(f).toLowerCase();
      if (['.webp', '.png', '.jpg', '.jpeg'].includes(ext)) {
        const id = path.basename(f, ext);
        entries[id] = { collected: false, note: '', picture: f };
      }
    }

    const sampleCollected = [
      'kongou', 'satori', 'nehan', 'guts', 'bloody-maria', 'overwatch', 'malorian-arms-3516',
      'plan-b', 'skippy', 'archangel', 'crash', 'mox', 'la-chingona-dorada',
      'archer-hella-vs-car', 'caliburn-murkmobile', 'porsche-911', 'type-66-hoon', 'jackies-arch',
      'autofixer-rayfield-caliburn', 'autofixer-kusanagi-ct-3x', 'autofixer-type-66-javelina',
      'shard-dog-eat-dog-garage', 'shard-psycho-killer-cache',
      'main-job-the-corpo-rat', 'main-job-the-rescue', 'main-job-the-ripperdoc', 'main-job-the-ride',
      'main-job-the-information', 'main-job-the-pickup', 'main-job-the-heist', 'main-job-love-like-fire',
      'main-job-playing-for-time', 'main-job-automatic-love', 'main-job-the-space-in-between',
      'main-job-disasterpiece', 'main-job-double-life', 'main-job-ghost-town',
      'cw-militech-apogee', 'cw-axolotl', 'cw-reinforced-tendons', 'cw-biomonitor'
    ];
    for (const id of sampleCollected) {
      entries[id] = { ...(entries[id] || { note: '', picture: '' }), collected: true };
    }
    const ncpd = readJson(path.join(DATA_DIR, 'ncpd-scans.json'), { scans: [] });
    for (const s of (ncpd.scans || []).slice(0, 52)) {
      entries[s.id] = { ...(entries[s.id] || { note: '', picture: '' }), collected: true };
    }
    entries['nehan'].note = 'Looted from Saburo Arasaka during The Heist — pairs with Satori.';
    entries['cw-axolotl'].tier = 'T5++';

    return {
      catalogue: readJson(path.join(DATA_DIR, 'items.json'), { items: [], missableQuestOrder: [], missableNotes: [] }),
      missions: readJson(path.join(DATA_DIR, 'missions.json'), { missions: [] }),
      easterEggs: { schemaVersion: 1, title: 'Easter Eggs', items: [] },
      mapData: readJson(path.join(DATA_DIR, 'map-pins.json'), { pins: [] }),
      ncpdScans: ncpd,
      cyberware: readJson(path.join(DATA_DIR, 'cyberware.json'), { items: [] }),
      userState: {
        schemaVersion: 2,
        preferences: { theme: 'dark', spoilersHidden: false, viewMode: 'grid' },
        askProfileOnStartup: false,
        activeProfileId: 'showcase',
        sharedPictures: {},
        profiles: {
          showcase: {
            id: 'showcase',
            name: 'Corpo V',
            lifepath: 'Corpo',
            cyberwareCapacityMax: 280,
            perkAmbidextrous: true,
            entries: {}
          }
        },
        entries
      },
      dataDir: DATA_DIR
    };
  });
  ipcMain.handle('tracker:saveEntry', () => ({ ok: true }));
  ipcMain.handle('tracker:savePreferences', () => ({ ok: true }));
  ipcMain.handle('tracker:updateProfileMeta', () => ({ profiles: {} }));

  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    backgroundColor: '#0a0b0e',
    webPreferences: {
      preload: path.join(APP_ROOT, 'electron', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      offscreen: false
    }
  });

  await win.loadFile(path.join(APP_ROOT, 'dist', 'index.html'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(900);

  const shot = async (name) => {
    const img = await win.webContents.capturePage();
    const out = path.join(DOCS_DIR, name);
    fs.writeFileSync(out, img.toPNG());
    console.log('Captured:', name);
    return img.toDataURL();
  };

  // 1. Weapons Catalogue + Stash/Legendary sub-nav + Dossier Inspector
  await win.webContents.executeJavaScript(`(() => {
    const btn = Array.from(document.querySelectorAll('.cat-btn')).find(b => b.textContent.includes('Weapons'));
    btn?.click();
  })()`);
  await sleep(350);
  await win.webContents.executeJavaScript(`document.querySelector('[data-item-id="nehan"]')?.click();`);
  await sleep(450);
  const s1 = await shot('screen-catalogue-dark.png');

  // 2. Stats Dashboard (Multi-Segment Cyberpunk 2077 Pie Charts)
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Stats')?.click();
  })()`);
  await sleep(500);
  const s2 = await shot('screen-stats.png');

  // 3. Missions Journal (Collapsible Acts + Arc Toggles + Dossier)
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Missions')?.click();
  })()`);
  await sleep(450);
  await win.webContents.executeJavaScript(`(() => {
    const row = Array.from(document.querySelectorAll('.mj-row')).find(r => r.textContent.includes('The Heist'));
    row?.click();
  })()`);
  await sleep(350);
  const s3 = await shot('screen-missions.png');

  // 4. Missable Timeline (Thumbnails + Dogtown Vendor / Permanent Miss badges)
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Missable')?.click();
  })()`);
  await sleep(450);
  await win.webContents.executeJavaScript(`document.querySelector('[data-item-id="nehan"]')?.click();`);
  await sleep(350);
  const s4 = await shot('screen-missable.png');

  // 5. NCPD Scanner Hustles (161 Hustles + 4K In-Game Map)
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'NCPD')?.click();
  })()`);
  await sleep(650);
  const s5 = await shot('screen-ncpd.png');

  // 6. Cyberware Ripperdoc Schematic
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Cyberware')?.click();
  })()`);
  await sleep(450);
  await win.webContents.executeJavaScript(`(() => {
    const row = Array.from(document.querySelectorAll('.list-row')).find(r => r.textContent.includes('Axolotl'));
    row?.click();
  })()`);
  await sleep(350);
  const s6 = await shot('screen-cyberware.png');

  // Render crisp 1280x720 showcase video (docs/preview.webm) in Cyberpunk 2077 palette
  const recorderWin = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: false }
  });

  const html = `<!doctype html><html><body style="margin:0;background:#0a0b0e;">
    <canvas id="c" width="1280" height="720"></canvas>
    <script>
      window.renderMotionVideo = async (slides) => {
        const canvas = document.getElementById('c');
        const ctx = canvas.getContext('2d');
        const imgs = await Promise.all(slides.map(s => new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res({ ...s, im });
          im.onerror = rej;
          im.src = s.src;
        })));

        const stream = canvas.captureStream(30);
        const rec = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9',
          videoBitsPerSecond: 1600000
        });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        const done = new Promise(res => { rec.onstop = res; });
        rec.start();

        const FPS = 30;
        const INTRO_FRAMES = 42;
        const SLIDE_FRAMES = 64;
        const FADE_FRAMES = 14;
        const OUTRO_FRAMES = 36;
        const waitFrame = () => new Promise(r => setTimeout(r, 1000 / FPS));

        // Intro card
        for (let f = 0; f < INTRO_FRAMES; f++) {
          const t = f / INTRO_FRAMES;
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.8), 3);
          ctx.fillStyle = '#0a0b0e';
          ctx.fillRect(0, 0, 1280, 720);

          ctx.fillStyle = '#FCEE0A';
          ctx.fillRect(100, 286, 72 * ease, 3);
          ctx.fillStyle = '#00E5F2';
          ctx.fillRect(180, 286, 22 * ease, 3);

          ctx.globalAlpha = ease;
          ctx.fillStyle = '#ECEEF5';
          ctx.font = '700 44px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('Night City Field Catalogue  v2.0', 100, 352 - (1 - ease) * 12);

          ctx.fillStyle = '#9CA2B3';
          ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('Offline 100% Completion Hub for Cyberpunk 2077 + Phantom Liberty', 100, 394 - (1 - ease) * 8);

          ctx.fillStyle = '#00E5F2';
          ctx.font = '600 13.5px Consolas, monospace';
          ctx.fillText('30 STASH GUNS  ·  74 VEHICLES  ·  LIFEPATH MISSIONS  ·  161 NCPD  ·  STATS', 100, 440);
          ctx.globalAlpha = 1;
          await waitFrame();
        }

        // Smooth Ken-Burns + crossfade across all screens
        for (let idx = 0; idx < imgs.length; idx++) {
          const cur = imgs[idx];
          const prev = idx > 0 ? imgs[idx - 1] : null;
          for (let f = 0; f < SLIDE_FRAMES; f++) {
            const p = f / SLIDE_FRAMES;
            const scale = 1.0 + p * 0.028;
            const dx = (1280 - 1280 * scale) / 2;
            const dy = (720 - 720 * scale) / 2;

            ctx.fillStyle = '#0a0b0e';
            ctx.fillRect(0, 0, 1280, 720);

            if (prev && f < FADE_FRAMES) {
              ctx.globalAlpha = 1;
              ctx.drawImage(prev.im, 0, 0, 1280, 720);
              ctx.globalAlpha = f / FADE_FRAMES;
              ctx.drawImage(cur.im, dx, dy, 1280 * scale, 720 * scale);
            } else {
              ctx.globalAlpha = 1;
              ctx.drawImage(cur.im, dx, dy, 1280 * scale, 720 * scale);
            }

            ctx.globalAlpha = 0.94;
            ctx.fillStyle = '#0a0b0e';
            ctx.fillRect(28, 650, cur.captionW, 42);
            ctx.strokeStyle = '#222530';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(28, 650, cur.captionW, 42);
            ctx.fillStyle = '#FCEE0A';
            ctx.fillRect(28, 650, 4, 42);

            ctx.globalAlpha = 1;
            ctx.fillStyle = '#ECEEF5';
            ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(cur.title, 44, 676);
            await waitFrame();
          }
        }

        // Outro card
        for (let f = 0; f < OUTRO_FRAMES; f++) {
          const a = Math.min(1, f / 12);
          ctx.fillStyle = '#0a0b0e';
          ctx.globalAlpha = a;
          ctx.fillRect(0, 0, 1280, 720);
          ctx.fillStyle = '#ECEEF5';
          ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('100% Offline  ·  Single-Playthrough Math  ·  Editable JSON', 100, 356);
          ctx.fillStyle = '#FCEE0A';
          ctx.font = '600 15px Consolas, monospace';
          ctx.fillText('Night City Field Catalogue v2.0.0  ·  Electron + React + TypeScript', 100, 394);
          ctx.globalAlpha = 1;
          await waitFrame();
        }

        rec.stop();
        await done;
        const blob = new Blob(chunks, { type: 'video/webm' });
        const ab = await blob.arrayBuffer();
        const u8 = new Uint8Array(ab);
        let bin = '';
        for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        return btoa(bin);
      };
    </script></body></html>`;

  await recorderWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  const b64 = await recorderWin.webContents.executeJavaScript(
    `window.renderMotionVideo(${JSON.stringify([
      { src: s1, title: 'Catalogue  ·  Transparent Cutouts, Night City Backdrop & Sub-Navs', captionW: 485 },
      { src: s2, title: '100% Stats  ·  Multi-Segment Cyberpunk 2077 Pie Charts', captionW: 425 },
      { src: s3, title: 'Missions Journal  ·  Lifepath Filtered, Collapsible Acts & Arc Toggles', captionW: 500 },
      { src: s4, title: 'Missable Timeline  ·  Thumbnails & Dogtown Vendor Recovery Tags', captionW: 475 },
      { src: s5, title: 'NCPD Hustles  ·  161 Locations on 4K In-Game Map', captionW: 390 },
      { src: s6, title: 'Cyberware  ·  Ripperdoc Schematic & Per-Tier Scaling (T1–T5++)', captionW: 465 }
    ])})`
  );

  const videoBuf = Buffer.from(b64, 'base64');
  const videoPath = path.join(DOCS_DIR, 'preview.webm');
  fs.writeFileSync(videoPath, videoBuf);
  console.log('Rendered motion-graphics video:', videoPath, 'bytes:', videoBuf.length);

  app.exit(0);
});
