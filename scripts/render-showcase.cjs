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

  // Minimal read-only IPC so the real UI renders cleanly with askProfileOnStartup=false for capture
  ipcMain.handle('tracker:load', () => {
    const state = readJson(path.join(DATA_DIR, 'user-state.json'), {});
    const entries = {};
    for (const [id, pic] of Object.entries(state.sharedPictures || {})) {
      entries[id] = { collected: false, note: '', picture: pic };
    }
    // Pre-mark a few realistic sample items for the showcase screenshot only (not written to disk!)
    for (const id of ['kongou', 'satori', 'nehan', 'guts', 'cw-militech-apogee', 'cw-axolotl', 'cw-reinforced-tendons', 'cw-biomonitor']) {
      entries[id] = { ...(entries[id] || { note: '', picture: '' }), collected: true };
    }
    entries['kongou'].note = 'Grab from Yorinobu nightstand before lockdown.';
    entries['cw-axolotl'].tier = 'T5++';

    return {
      catalogue: readJson(path.join(DATA_DIR, 'items.json'), { items: [], missableQuestOrder: [], missableNotes: [] }),
      missions: readJson(path.join(DATA_DIR, 'missions.json'), { missions: [] }),
      easterEggs: readJson(path.join(DATA_DIR, 'easter-eggs.json'), { items: [] }),
      mapData: readJson(path.join(DATA_DIR, 'map-pins.json'), { pins: [] }),
      cyberware: readJson(path.join(DATA_DIR, 'cyberware.json'), { items: [] }),
      userState: {
        schemaVersion: 2,
        preferences: { theme: 'dark', spoilersHidden: false, viewMode: 'grid' },
        askProfileOnStartup: false,
        activeProfileId: 'showcase',
        sharedPictures: state.sharedPictures || {},
        profiles: {
          showcase: { id: 'showcase', name: 'Streetkid V', lifepath: 'Streetkid', cyberwareCapacityMax: 280, perkAmbidextrous: true, entries: {} }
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
    backgroundColor: '#141413',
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

  // 1. Dark Catalogue + Kongou Inspector
  await win.webContents.executeJavaScript(`document.querySelector('[data-item-id="kongou"]')?.click();`);
  await sleep(450);
  const s1 = await shot('screen-catalogue-dark.png');

  // 2. Cyberware Ripperdoc Schematic + Axolotl per-tier table
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Cyberware')?.click();
  })()`);
  await sleep(450);
  await win.webContents.executeJavaScript(`(() => {
    const row = Array.from(document.querySelectorAll('.list-row')).find(r => r.textContent.includes('Axolotl'));
    row?.click();
  })()`);
  await sleep(400);
  const s2 = await shot('screen-cyberware.png');

  // 3. Night City 4K Map
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Map')?.click();
  })()`);
  await sleep(600);
  const s3 = await shot('screen-map.png');

  // 4. Missions 100% + Linked Loot
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Missions')?.click();
  })()`);
  await sleep(450);
  await win.webContents.executeJavaScript(`(() => {
    const row = Array.from(document.querySelectorAll('.missable-item-row')).find(r => r.textContent.includes('The Heist'));
    row?.click();
  })()`);
  await sleep(350);
  const s4 = await shot('screen-missions.png');

  // 5. Light Theme Catalogue
  await win.webContents.executeJavaScript(`(() => {
    Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.trim() === 'Catalogue')?.click();
    document.documentElement.setAttribute('data-theme', 'light');
  })()`);
  await sleep(400);
  const s5 = await shot('screen-catalogue-light.png');

  // Render a crisp, lightweight 12-second Motion Graphics showcase video (docs/preview.webm)
  const recorderWin = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: false }
  });

  const html = `<!doctype html><html><body style="margin:0;background:#141413;">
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
          videoBitsPerSecond: 1400000
        });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        const done = new Promise(res => { rec.onstop = res; });
        rec.start();

        const FPS = 30;
        const INTRO_FRAMES = 42;
        const SLIDE_FRAMES = 66;
        const FADE_FRAMES = 14;
        const OUTRO_FRAMES = 36;

        const waitFrame = () => new Promise(r => setTimeout(r, 1000 / FPS));

        // Clean editorial intro card
        for (let f = 0; f < INTRO_FRAMES; f++) {
          const t = f / INTRO_FRAMES;
          const ease = 1 - Math.pow(1 - Math.min(1, t * 1.8), 3);
          ctx.fillStyle = '#141413';
          ctx.fillRect(0, 0, 1280, 720);

          // Subtle ochre accent rule
          ctx.fillStyle = '#D4A72C';
          ctx.fillRect(100, 290, 64 * ease, 3);

          ctx.globalAlpha = ease;
          ctx.fillStyle = '#ECEBE6';
          ctx.font = '600 44px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('Night City Field Catalogue', 100, 355 - (1 - ease) * 12);

          ctx.fillStyle = '#9B9A93';
          ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('Offline Windows Desktop Tracker for Cyberpunk 2077', 100, 396 - (1 - ease) * 8);

          ctx.fillStyle = '#D4A72C';
          ctx.font = '500 14px Consolas, monospace';
          ctx.fillText('168 ITEMS  ·  240 MISSIONS  ·  122 CYBERWARE  ·  4K OFFLINE MAP', 100, 442);
          ctx.globalAlpha = 1;
          await waitFrame();
        }

        // Smooth Ken-Burns + crossfade across all 5 real app screens
        for (let idx = 0; idx < imgs.length; idx++) {
          const cur = imgs[idx];
          const prev = idx > 0 ? imgs[idx - 1] : null;
          for (let f = 0; f < SLIDE_FRAMES; f++) {
            const p = f / SLIDE_FRAMES;
            const scale = 1.0 + p * 0.032;
            const dx = (1280 - 1280 * scale) / 2;
            const dy = (720 - 720 * scale) / 2;

            ctx.fillStyle = '#141413';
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

            // Minimal lower-left caption pill
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = '#141413';
            ctx.fillRect(28, 650, cur.captionW, 42);
            ctx.strokeStyle = '#D4A72C';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(28, 650, cur.captionW, 42);
            ctx.fillStyle = '#D4A72C';
            ctx.fillRect(28, 650, 4, 42);

            ctx.globalAlpha = 1;
            ctx.fillStyle = '#ECEBE6';
            ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(cur.title, 44, 676);
            await waitFrame();
          }
        }

        // Outro card
        for (let f = 0; f < OUTRO_FRAMES; f++) {
          const a = Math.min(1, f / 12);
          ctx.fillStyle = '#141413';
          ctx.globalAlpha = a;
          ctx.fillRect(0, 0, 1280, 720);
          ctx.fillStyle = '#ECEBE6';
          ctx.font = '600 30px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('100% Offline  ·  Editable JSON  ·  Dark & Light Themes', 100, 358);
          ctx.fillStyle = '#D4A72C';
          ctx.font = '500 15px Consolas, monospace';
          ctx.fillText('Electron + React + TypeScript', 100, 396);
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
      { src: s1, title: 'Catalogue  ·  168 Collectibles, Rarity Borders & Guides', captionW: 410 },
      { src: s2, title: 'Cyberware  ·  Ripperdoc Schematic, Slot Limits & T1–T5++ Tiers', captionW: 465 },
      { src: s3, title: 'Offline Map  ·  4K Night City Districts & 44 Unmarked Pins', captionW: 430 },
      { src: s4, title: 'Missions  ·  240 Quests, Gigs, Tarot & Linked Loot', captionW: 385 },
      { src: s5, title: 'Archival Light & Dark Themes  ·  Multi-Playthrough Profiles', captionW: 435 }
    ])})`
  );

  const videoBuf = Buffer.from(b64, 'base64');
  const videoPath = path.join(DOCS_DIR, 'preview.webm');
  fs.writeFileSync(videoPath, videoBuf);
  console.log('Rendered motion-graphics video:', videoPath, 'bytes:', videoBuf.length);

  app.exit(0);
});
