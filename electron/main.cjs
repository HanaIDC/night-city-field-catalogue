const { app, BrowserWindow, ipcMain, dialog, protocol, shell, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const AdmZip = require('adm-zip');

const APP_ROOT = path.resolve(__dirname, '..');
const BUNDLED_DATA_DIR = app.isPackaged
  ? path.join(process.resourcesPath, 'data')
  : path.join(APP_ROOT, 'data');
const DATA_DIR = app.isPackaged
  ? path.join(
      process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath('exe')),
      'data'
    )
  : path.join(APP_ROOT, 'data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const MISSIONS_PATH = path.join(DATA_DIR, 'missions.json');
const EASTER_EGGS_PATH = path.join(DATA_DIR, 'easter-eggs.json');
const CYBERWARE_PATH = path.join(DATA_DIR, 'cyberware.json');
const MAP_PINS_PATH = path.join(DATA_DIR, 'map-pins.json');
const NCPD_SCANS_PATH = path.join(DATA_DIR, 'ncpd-scans.json');
const MAPS_DIR = path.join(DATA_DIR, 'maps');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']);

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'cp-pic',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: false
    }
  },
  {
    scheme: 'cp-map',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: false
    }
  }
]);

function ensureDataDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PICTURES_DIR, { recursive: true });
  fs.mkdirSync(MAPS_DIR, { recursive: true });

  // When running as a packaged Windows .exe, seed or refresh bundled catalogue data on version upgrade
  // (never touches user-state.json or overwrites user screenshots)
  if (app.isPackaged && BUNDLED_DATA_DIR !== DATA_DIR && fs.existsSync(BUNDLED_DATA_DIR)) {
    const versionStampPath = path.join(DATA_DIR, '.catalogue-version');
    const currentVer = app.getVersion();
    let prevVer = '';
    try {
      if (fs.existsSync(versionStampPath)) prevVer = fs.readFileSync(versionStampPath, 'utf8').trim();
    } catch {
      // ignore
    }

    if (!fs.existsSync(ITEMS_PATH)) {
      fs.cpSync(BUNDLED_DATA_DIR, DATA_DIR, { recursive: true, force: false });
      try { fs.writeFileSync(versionStampPath, currentVer, 'utf8'); } catch {}
    } else if (prevVer !== currentVer) {
      // Refresh read-only catalogue JSON files on app upgrade while preserving user-state.json
      for (const file of ['items.json', 'missions.json', 'easter-eggs.json', 'cyberware.json', 'ncpd-scans.json']) {
        const src = path.join(BUNDLED_DATA_DIR, file);
        const dest = path.join(DATA_DIR, file);
        if (fs.existsSync(src)) {
          try { fs.copyFileSync(src, dest); } catch {}
        }
      }
      // Refresh bundled map assets (e.g. standalone ncpd-tactical.svg)
      const bundledMaps = path.join(BUNDLED_DATA_DIR, 'maps');
      if (fs.existsSync(bundledMaps)) {
        for (const file of fs.readdirSync(bundledMaps)) {
          const dest = path.join(MAPS_DIR, file);
          if (!fs.existsSync(dest) || file.endsWith('.svg')) {
            try { fs.copyFileSync(path.join(bundledMaps, file), dest); } catch {}
          }
        }
      }
      // Backfill any newly bundled pictures without overwriting user screenshots
      const bundledPics = path.join(BUNDLED_DATA_DIR, 'pictures');
      if (fs.existsSync(bundledPics)) {
        for (const file of fs.readdirSync(bundledPics)) {
          const dest = path.join(PICTURES_DIR, file);
          if (!fs.existsSync(dest)) {
            try { fs.copyFileSync(path.join(bundledPics, file), dest); } catch {}
          }
        }
      }
      try { fs.writeFileSync(versionStampPath, currentVer, 'utf8'); } catch {}
    }
  }
}

function defaultUserState() {
  return {
    schemaVersion: 2,
    preferences: {
      theme: 'dark',
      spoilersHidden: false,
      viewMode: 'grid'
    },
    askProfileOnStartup: true,
    activeProfileId: 'playthrough-1',
    sharedPictures: {},
    profiles: {
      'playthrough-1': {
        id: 'playthrough-1',
        name: 'Playthrough 1',
        lifepath: 'Streetkid',
        cyberwareCapacityMax: 280,
        entries: {}
      }
    }
  };
}

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err);
    return fallback;
  }
}

function writeJsonAtomic(filePath, data) {
  ensureDataDirs();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadCatalogue() {
  return readJsonSafe(ITEMS_PATH, {
    schemaVersion: 1,
    title: 'Cyberpunk 2077 Collectibles Checklist',
    sourceMeta: '',
    missableNotes: [],
    missableQuestOrder: [],
    items: []
  });
}

function loadMissions() {
  return readJsonSafe(MISSIONS_PATH, {
    schemaVersion: 1,
    title: 'Cyberpunk 2077 100% Mission & Gig Tracker',
    missions: []
  });
}

function loadEasterEggs() {
  return readJsonSafe(EASTER_EGGS_PATH, {
    schemaVersion: 1,
    title: 'Easter Eggs & Secrets',
    items: []
  });
}

function loadMapData() {
  return readJsonSafe(MAP_PINS_PATH, {
    schemaVersion: 1,
    mapImage: 'night-city-2077.jpg',
    mapWidth: 3157,
    mapHeight: 3010,
    pins: []
  });
}

function loadNcpdScans() {
  return readJsonSafe(NCPD_SCANS_PATH, {
    schemaVersion: 1,
    title: 'NCPD Scanner Hustles — Standalone Tactical Dispatch',
    mapImage: 'ncpd-tactical.svg',
    mapWidth: 1600,
    mapHeight: 1600,
    scans: []
  });
}

function loadCyberware() {
  return readJsonSafe(CYBERWARE_PATH, {
    schemaVersion: 1,
    title: 'Cyberpunk 2077 Chrome & Capacity Hub',
    items: []
  });
}

function loadUserState() {
  const raw = readJsonSafe(USER_STATE_PATH, defaultUserState());
  if (!raw.preferences) {
    raw.preferences = defaultUserState().preferences;
  }

  // Seamless migration from v1 (single flat entries) -> v2 (multi-profile + sharedPictures)
  if (!raw.profiles || typeof raw.profiles !== 'object' || Object.keys(raw.profiles).length === 0) {
    const sharedPictures = {};
    const migratedEntries = {};
    for (const [id, entry] of Object.entries(raw.entries || {})) {
      if (entry?.picture) sharedPictures[id] = entry.picture;
      if (entry?.collected || (entry?.note && entry.note.trim())) {
        migratedEntries[id] = {
          collected: Boolean(entry.collected),
          note: entry.note || '',
          updatedAt: entry.updatedAt
        };
      }
    }
    const migrated = {
      schemaVersion: 2,
      preferences: raw.preferences,
      askProfileOnStartup: true,
      activeProfileId: 'playthrough-1',
      sharedPictures,
      profiles: {
        'playthrough-1': {
          id: 'playthrough-1',
          name: 'Playthrough 1',
          lifepath: 'Streetkid',
          cyberwareCapacityMax: 280,
          entries: migratedEntries
        }
      }
    };
    writeJsonAtomic(USER_STATE_PATH, migrated);
    return migrated;
  }

  if (!raw.sharedPictures) raw.sharedPictures = {};
  if (!raw.activeProfileId || !raw.profiles[raw.activeProfileId]) {
    raw.activeProfileId = Object.keys(raw.profiles)[0];
  }
  if (typeof raw.askProfileOnStartup !== 'boolean') {
    raw.askProfileOnStartup = true;
  }
  return raw;
}

function buildEffectiveEntries(state) {
  const profile = state.profiles[state.activeProfileId];
  const merged = {};
  const diskPictures = {};
  if (fs.existsSync(PICTURES_DIR)) {
    for (const file of fs.readdirSync(PICTURES_DIR)) {
      const ext = path.extname(file).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const base = path.parse(file).name;
      if (base && !diskPictures[base]) {
        diskPictures[base] = file;
      }
    }
  }
  const allIds = new Set([
    ...Object.keys(diskPictures),
    ...Object.keys(state.sharedPictures || {}),
    ...Object.keys(profile?.entries || {})
  ]);
  for (const id of allIds) {
    const pe = profile?.entries?.[id];
    merged[id] = {
      collected: Boolean(pe?.collected),
      note: pe?.note || '',
      tier: pe?.tier || '',
      picture: state.sharedPictures?.[id] || diskPictures[id] || '',
      updatedAt: pe?.updatedAt
    };
  }
  return merged;
}

function sanitizeId(itemId) {
  return String(itemId).replace(/[^a-zA-Z0-9_-]/g, '');
}

function removeOldPicturesForItem(safeId) {
  if (!fs.existsSync(PICTURES_DIR)) return;
  const files = fs.readdirSync(PICTURES_DIR);
  for (const file of files) {
    const base = path.parse(file).name;
    if (base === safeId) {
      try {
        fs.unlinkSync(path.join(PICTURES_DIR, file));
      } catch {
        // ignore
      }
    }
  }
}

function extFromMime(mime) {
  const m = String(mime || '').toLowerCase();
  if (m.includes('png')) return '.png';
  if (m.includes('jpeg') || m.includes('jpg')) return '.jpg';
  if (m.includes('webp')) return '.webp';
  if (m.includes('gif')) return '.gif';
  if (m.includes('bmp')) return '.bmp';
  return '.png';
}

function createWindow() {
  const state = loadUserState();
  const isLight = state.preferences?.theme === 'light';
  const savedBounds = state.preferences?.windowBounds;

  const win = new BrowserWindow({
    width: savedBounds?.width || 1380,
    height: savedBounds?.height || 880,
    x: typeof savedBounds?.x === 'number' ? savedBounds.x : undefined,
    y: typeof savedBounds?.y === 'number' ? savedBounds.y : undefined,
    minWidth: 960,
    minHeight: 620,
    backgroundColor: isLight ? '#f4f3ef' : '#141413',
    title: 'Collectibles Catalogue — Cyberpunk 2077',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (savedBounds?.maximized) {
    win.maximize();
  }

  win.once('ready-to-show', () => {
    win.show();
  });

  let saveBoundsTimer = null;
  const persistBounds = () => {
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer);
    saveBoundsTimer = setTimeout(() => {
      try {
        if (win.isDestroyed()) return;
        const maximized = win.isMaximized();
        const b = maximized ? win.getNormalBounds() : win.getBounds();
        const cur = loadUserState();
        cur.preferences = {
          ...cur.preferences,
          windowBounds: { x: b.x, y: b.y, width: b.width, height: b.height, maximized }
        };
        writeJsonAtomic(USER_STATE_PATH, cur);
      } catch {
        // ignore
      }
    }, 300);
  };

  win.on('resize', persistBounds);
  win.on('move', persistBounds);
  win.on('maximize', persistBounds);
  win.on('unmaximize', persistBounds);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(APP_ROOT, 'dist', 'index.html'));
  }

  if (process.env.CP_TRACKER_VERIFY) {
    runVerificationPhase(win, process.env.CP_TRACKER_VERIFY);
  }

  return win;
}

function runVerificationPhase(win, phase) {
  win.webContents.once('did-finish-load', async () => {
    try {
      await new Promise((r) => setTimeout(r, 600));
      if (phase === 'phase1') {
        const res = await win.webContents.executeJavaScript(`(async () => {
          const cards = document.querySelectorAll('.item-card');
          if (cards.length !== 157) throw new Error('Expected 157 cards, got ' + cards.length);
          const kongou = document.querySelector('[data-item-id="kongou"]');
          if (!kongou) throw new Error('Kongou card not found');
          kongou.click();
          await new Promise(r => setTimeout(r, 150));

          const collectBtn = document.querySelector('.collected-toggle');
          collectBtn.click();
          await new Promise(r => setTimeout(r, 150));

          // Save note via API + verify textarea sync
          await window.trackerAPI.saveEntry('kongou', { note: 'Verified note across restart' });

          // Save a valid 1x1 PNG into data/pictures/kongou.png
          const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRX0AAAAASUVORK5CYII=';
          const bin = atob(pngBase64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          await window.trackerAPI.savePictureFromBuffer('kongou', bytes, 'image/png');

          // Switch theme to light
          await window.trackerAPI.savePreferences({ theme: 'light' });
          return { ok: true, count: cards.length };
        })()`);
        console.log('VERIFY_PHASE1_OK:', JSON.stringify(res));
        app.exit(0);
      } else if (phase === 'phase2') {
        const res = await win.webContents.executeJavaScript(`(async () => {
          const theme = document.documentElement.getAttribute('data-theme');
          if (theme !== 'light') throw new Error('Expected theme light after reopen, got ' + theme);

          const kongou = document.querySelector('[data-item-id="kongou"]');
          if (!kongou) throw new Error('Kongou card missing after reopen');
          if (!kongou.querySelector('.note-marker')) throw new Error('Note marker missing on card after reopen');

          kongou.click();
          await new Promise(r => setTimeout(r, 300));

          const collected = document.querySelector('.collected-toggle.checked');
          if (!collected) throw new Error('Collected state not persisted');

          const noteVal = document.querySelector('.note-textarea')?.value;
          if (noteVal !== 'Verified note across restart') throw new Error('Note not persisted: ' + noteVal);

          const img = document.querySelector('.inspector-pic-img');
          if (!img || !img.complete || img.naturalWidth === 0) {
            throw new Error('Picture failed to load after reopen');
          }

          // Check Missable tab order
          const missableTab = Array.from(document.querySelectorAll('.nav-tab')).find(b => b.textContent.includes('Missable'));
          missableTab.click();
          await new Promise(r => setTimeout(r, 200));
          const questNames = Array.from(document.querySelectorAll('.missable-quest-name')).map(el => el.textContent.trim());
          if (questNames.length !== 10 || questNames[0] !== 'The Heist' || questNames[9] !== 'Concrete Cage Trap') {
            throw new Error('Missable quest order mismatch: ' + JSON.stringify(questNames));
          }

          return { ok: true, theme, noteVal, imgWidth: img.naturalWidth, missableQuests: questNames.length };
        })()`);
        console.log('VERIFY_PHASE2_OK:', JSON.stringify(res));
        app.exit(0);
      }
    } catch (err) {
      console.error('VERIFY_FAILED:', err);
      app.exit(1);
    }
  });
}

app.whenReady().then(() => {
  ensureDataDirs();

  protocol.handle('cp-pic', (request) => {
    const url = new URL(request.url);
    const filename = path.basename(decodeURIComponent(url.hostname || url.pathname));
    const fullPath = path.join(PICTURES_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(fullPath).toString());
  });

  protocol.handle('cp-map', (request) => {
    const url = new URL(request.url);
    const filename = path.basename(decodeURIComponent(url.hostname || url.pathname));
    const fullPath = path.join(MAPS_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(fullPath).toString());
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('tracker:load', () => {
  ensureDataDirs();
  const userState = loadUserState();
  return {
    catalogue: loadCatalogue(),
    missions: loadMissions(),
    easterEggs: loadEasterEggs(),
    mapData: loadMapData(),
    ncpdScans: loadNcpdScans(),
    cyberware: loadCyberware(),
    userState: {
      ...userState,
      entries: buildEffectiveEntries(userState)
    },
    dataDir: DATA_DIR
  };
});

ipcMain.handle('tracker:saveEntry', (_event, { itemId, patch }) => {
  const state = loadUserState();
  const profile = state.profiles[state.activeProfileId];
  if (!profile.entries) profile.entries = {};
  const prev = profile.entries[itemId] || { collected: false, note: '' };
  const next = {
    ...prev,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  profile.entries[itemId] = next;
  writeJsonAtomic(USER_STATE_PATH, state);
  return {
    ...next,
    picture: state.sharedPictures?.[itemId] || ''
  };
});

ipcMain.handle('tracker:savePreferences', (_event, patch) => {
  const state = loadUserState();
  state.preferences = {
    ...state.preferences,
    ...patch
  };
  if (typeof patch.askProfileOnStartup === 'boolean') {
    state.askProfileOnStartup = patch.askProfileOnStartup;
  }
  writeJsonAtomic(USER_STATE_PATH, state);
  return state.preferences;
});

ipcMain.handle('tracker:switchProfile', (_event, { profileId, askProfileOnStartup }) => {
  const state = loadUserState();
  if (!state.profiles[profileId]) throw new Error('Profile not found');
  state.activeProfileId = profileId;
  if (typeof askProfileOnStartup === 'boolean') {
    state.askProfileOnStartup = askProfileOnStartup;
  }
  writeJsonAtomic(USER_STATE_PATH, state);
  return {
    ...state,
    entries: buildEffectiveEntries(state)
  };
});

ipcMain.handle('tracker:createProfile', (_event, { name, lifepath }) => {
  const state = loadUserState();
  const baseSlug = String(name || 'Playthrough')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'playthrough';
  let id = baseSlug;
  let n = 2;
  while (state.profiles[id]) {
    id = `${baseSlug}-${n++}`;
  }
  state.profiles[id] = {
    id,
    name: String(name || 'New Playthrough').trim(),
    lifepath: lifepath || 'Streetkid',
    cyberwareCapacityMax: 280,
    entries: {}
  };
  state.activeProfileId = id;
  writeJsonAtomic(USER_STATE_PATH, state);
  return {
    ...state,
    entries: buildEffectiveEntries(state)
  };
});

ipcMain.handle('tracker:deleteProfile', (_event, { profileId }) => {
  const state = loadUserState();
  const keys = Object.keys(state.profiles);
  if (keys.length <= 1) throw new Error('Cannot delete the last playthrough profile.');
  delete state.profiles[profileId];
  if (state.activeProfileId === profileId) {
    state.activeProfileId = Object.keys(state.profiles)[0];
  }
  writeJsonAtomic(USER_STATE_PATH, state);
  return {
    ...state,
    entries: buildEffectiveEntries(state)
  };
});

ipcMain.handle('tracker:updateProfileMeta', (_event, { profileId, patch }) => {
  const state = loadUserState();
  const profile = state.profiles[profileId || state.activeProfileId];
  if (!profile) throw new Error('Profile not found');
  Object.assign(profile, patch);
  writeJsonAtomic(USER_STATE_PATH, state);
  return {
    ...state,
    entries: buildEffectiveEntries(state)
  };
});

ipcMain.handle('tracker:pickPicture', async (_event, { itemId }) => {
  const result = await dialog.showOpenDialog({
    title: 'Choose Item Screenshot',
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }
    ]
  });
  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }
  const srcPath = result.filePaths[0];
  return copyPictureIntoData(itemId, srcPath);
});

function copyPictureIntoData(itemId, srcPath) {
  ensureDataDirs();
  const ext = path.extname(srcPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported image format: ${ext}`);
  }
  const safeId = sanitizeId(itemId);
  removeOldPicturesForItem(safeId);
  const filename = `${safeId}${ext}`;
  const destPath = path.join(PICTURES_DIR, filename);
  fs.copyFileSync(srcPath, destPath);

  const state = loadUserState();
  state.sharedPictures[itemId] = filename;
  writeJsonAtomic(USER_STATE_PATH, state);
  return { filename, updatedAt: new Date().toISOString() };
}

ipcMain.handle('tracker:savePictureFromPath', (_event, { itemId, filePath }) => {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error('Image file not found.');
  }
  return copyPictureIntoData(itemId, filePath);
});

ipcMain.handle('tracker:savePictureFromBuffer', (_event, { itemId, bytes, mimeType }) => {
  ensureDataDirs();
  const safeId = sanitizeId(itemId);
  const ext = extFromMime(mimeType);
  removeOldPicturesForItem(safeId);
  const filename = `${safeId}${ext}`;
  const destPath = path.join(PICTURES_DIR, filename);
  const buffer = Buffer.from(bytes);
  fs.writeFileSync(destPath, buffer);

  const state = loadUserState();
  state.sharedPictures[itemId] = filename;
  writeJsonAtomic(USER_STATE_PATH, state);
  return { filename, updatedAt: new Date().toISOString() };
});

ipcMain.handle('tracker:removePicture', (_event, { itemId }) => {
  const safeId = sanitizeId(itemId);
  removeOldPicturesForItem(safeId);
  const state = loadUserState();
  delete state.sharedPictures[itemId];
  writeJsonAtomic(USER_STATE_PATH, state);
  return { ok: true };
});

ipcMain.handle('tracker:exportBackup', async () => {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const result = await dialog.showSaveDialog({
    title: 'Export Backup Archive',
    defaultPath: `cyberpunk-tracker-backup-${dateStamp}.zip`,
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };

  const zip = new AdmZip();
  if (fs.existsSync(USER_STATE_PATH)) {
    zip.addLocalFile(USER_STATE_PATH, '');
  }
  if (fs.existsSync(ITEMS_PATH)) {
    zip.addLocalFile(ITEMS_PATH, '');
  }
  if (fs.existsSync(MISSIONS_PATH)) {
    zip.addLocalFile(MISSIONS_PATH, '');
  }
  if (fs.existsSync(EASTER_EGGS_PATH)) {
    zip.addLocalFile(EASTER_EGGS_PATH, '');
  }
  if (fs.existsSync(CYBERWARE_PATH)) {
    zip.addLocalFile(CYBERWARE_PATH, '');
  }
  if (fs.existsSync(MAP_PINS_PATH)) {
    zip.addLocalFile(MAP_PINS_PATH, '');
  }
  if (fs.existsSync(PICTURES_DIR)) {
    const picFiles = fs.readdirSync(PICTURES_DIR);
    for (const file of picFiles) {
      const full = path.join(PICTURES_DIR, file);
      if (fs.statSync(full).isFile()) {
        zip.addLocalFile(full, 'pictures');
      }
    }
  }
  zip.writeZip(result.filePath);
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle('tracker:importBackup', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Import Backup Archive',
    properties: ['openFile'],
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
  });
  if (result.canceled || result.filePaths.length === 0) return { canceled: true };

  const zipPath = result.filePaths[0];
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  const stateEntry = entries.find((e) => e.entryName === 'user-state.json');
  if (!stateEntry) {
    throw new Error('Invalid backup archive: missing user-state.json');
  }

  // Validate JSON before overwriting anything
  const parsedState = JSON.parse(stateEntry.getData().toString('utf8'));
  const itemsEntry = entries.find((e) => e.entryName === 'items.json');
  const parsedItems = itemsEntry ? JSON.parse(itemsEntry.getData().toString('utf8')) : null;
  const missionsEntry = entries.find((e) => e.entryName === 'missions.json');
  const parsedMissions = missionsEntry ? JSON.parse(missionsEntry.getData().toString('utf8')) : null;
  const eggsEntry = entries.find((e) => e.entryName === 'easter-eggs.json');
  const parsedEggs = eggsEntry ? JSON.parse(eggsEntry.getData().toString('utf8')) : null;
  const cwEntry = entries.find((e) => e.entryName === 'cyberware.json');
  const parsedCw = cwEntry ? JSON.parse(cwEntry.getData().toString('utf8')) : null;
  const mapEntry = entries.find((e) => e.entryName === 'map-pins.json');
  const parsedMap = mapEntry ? JSON.parse(mapEntry.getData().toString('utf8')) : null;

  ensureDataDirs();

  // Clear existing pictures and restore from backup
  for (const file of fs.readdirSync(PICTURES_DIR)) {
    const full = path.join(PICTURES_DIR, file);
    if (fs.statSync(full).isFile()) fs.unlinkSync(full);
  }

  for (const entry of entries) {
    if (!entry.isDirectory && entry.entryName.startsWith('pictures/')) {
      const base = path.basename(entry.entryName);
      if (base) {
        fs.writeFileSync(path.join(PICTURES_DIR, base), entry.getData());
      }
    }
  }

  writeJsonAtomic(USER_STATE_PATH, parsedState);
  if (parsedItems) writeJsonAtomic(ITEMS_PATH, parsedItems);
  if (parsedMissions) writeJsonAtomic(MISSIONS_PATH, parsedMissions);
  if (parsedEggs) writeJsonAtomic(EASTER_EGGS_PATH, parsedEggs);
  if (parsedCw) writeJsonAtomic(CYBERWARE_PATH, parsedCw);
  if (parsedMap) writeJsonAtomic(MAP_PINS_PATH, parsedMap);

  const restoredState = loadUserState();
  return {
    canceled: false,
    catalogue: loadCatalogue(),
    missions: loadMissions(),
    easterEggs: loadEasterEggs(),
    cyberware: loadCyberware(),
    mapData: loadMapData(),
    userState: {
      ...restoredState,
      entries: buildEffectiveEntries(restoredState)
    }
  };
});

ipcMain.handle('tracker:openDataFolder', async () => {
  ensureDataDirs();
  await shell.openPath(DATA_DIR);
  return { ok: true };
});

ipcMain.handle('tracker:updatePin', (_event, { pinId, patch }) => {
  const mapData = loadMapData();
  const idx = mapData.pins.findIndex((p) => p.id === pinId);
  if (idx === -1) throw new Error('Pin not found');
  mapData.pins[idx] = { ...mapData.pins[idx], ...patch };
  writeJsonAtomic(MAP_PINS_PATH, mapData);
  return mapData.pins[idx];
});

ipcMain.handle('tracker:updateNcpdScan', (_event, { scanId, patch }) => {
  const data = loadNcpdScans();
  const idx = data.scans.findIndex((s) => s.id === scanId);
  if (idx === -1) throw new Error('NCPD scan not found');
  data.scans[idx] = { ...data.scans[idx], ...patch };
  writeJsonAtomic(NCPD_SCANS_PATH, data);
  return data.scans[idx];
});
