import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Catalogue,
  CatalogueItem,
  CyberwareData,
  EasterEggsData,
  Lifepath,
  MapData,
  MissionsData,
  NcpdScansData,
  PlaythroughProfile,
  SortMode,
  UserEntry,
  UserPreferences
} from './types';
import { Sidebar, type FilterState } from './components/Sidebar';
import { ItemGrid } from './components/ItemGrid';
import { ItemList } from './components/ItemList';
import { MissableView } from './components/MissableView';
import { MissionsView } from './components/MissionsView';
import { EasterEggsView } from './components/EasterEggsView';
import { CyberwareView } from './components/CyberwareView';
import { ProfilePicker } from './components/ProfilePicker';
import { MapView } from './components/MapView';
import { NcpdView } from './components/NcpdView';
import { Inspector } from './components/Inspector';
import { buildMissionLinkIndex } from './utils/missionLinks';
import { computeBlockedState } from './utils/branchRules';
import { usePersistedState } from './utils/usePersistedState';
import { matchesTriFilter } from './components/TriFilterButton';
import {
  ArchiveIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  GridIcon,
  ListIcon,
  MoonIcon,
  SearchIcon,
  SunIcon
} from './components/Icons';

const DEFAULT_FILTERS: FilterState = {
  category: 'All',
  subType: '',
  collectedStatus: 'all',
  missableOnly: 'off',
  choiceLockedOnly: 'off',
  phantomLibertyOnly: 'off',
  stashWallOnly: 'off',
  dogtownVendorOnly: 'off',
  blockedOnly: 'off',
  hasNoteOnly: 'off'
};

const RARITY_RANK: Record<string, number> = {
  Legendary: 5,
  Epic: 4,
  Rare: 3,
  Uncommon: 2,
  Common: 1
};

const EMPTY_ENTRY: UserEntry = { collected: false, note: '', picture: '' };

export const App: React.FC = () => {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [missionsData, setMissionsData] = useState<MissionsData>({
    schemaVersion: 1,
    title: 'Missions',
    missions: []
  });
  const [easterEggsData, setEasterEggsData] = useState<EasterEggsData>({
    schemaVersion: 1,
    title: 'Easter Eggs',
    items: []
  });
  const [cyberwareData, setCyberwareData] = useState<CyberwareData>({
    schemaVersion: 1,
    title: 'Chrome',
    items: []
  });
  const [profiles, setProfiles] = useState<Record<string, PlaythroughProfile>>({});
  const [activeProfileId, setActiveProfileId] = useState<string>('playthrough-1');
  const [askProfileOnStartup, setAskProfileOnStartup] = useState<boolean>(true);
  const [showProfilePicker, setShowProfilePicker] = useState<boolean>(false);
  const [pickerTriggeredManually, setPickerTriggeredManually] = useState<boolean>(false);
  const [mapData, setMapData] = useState<MapData>({
    schemaVersion: 1,
    mapImage: 'night-city-2077.jpg',
    mapWidth: 3157,
    mapHeight: 3010,
    pins: []
  });
  const [ncpdData, setNcpdData] = useState<NcpdScansData>({
    schemaVersion: 1,
    title: 'NCPD Scanner Hustles',
    mapImage: 'night-city-vector.jpg',
    mapWidth: 3944,
    mapHeight: 5175,
    scans: []
  });
  const [focusedPinId, setFocusedPinId] = useState<string | null>(null);
  const [focusedEggId, setFocusedEggId] = useState<string | null>(null);
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);
  const [scrollToItemId, setScrollToItemId] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<string, UserEntry>>({});
  const [prefs, setPrefs] = useState<UserPreferences>({
    theme: 'dark',
    spoilersHidden: false,
    viewMode: 'grid'
  });

  const [activeTab, setActiveTab] = useState<
    'catalogue' | 'missable' | 'missions' | 'easter-eggs' | 'chrome' | 'map' | 'ncpd'
  >('catalogue');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = usePersistedState<FilterState>('catalogue_filters', DEFAULT_FILTERS);
  const [catalogueSort, setCatalogueSort] = usePersistedState<SortMode>('catalogue_sort', 'order');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [picVersions, setPicVersions] = useState<Record<string, number>>({});
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [navIndicator, setNavIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false
  });

  useEffect(() => {
    const updateIndicator = () => {
      const nav = navRef.current;
      if (!nav) return;
      const activeBtn = nav.querySelector('.nav-tab.active') as HTMLElement | null;
      if (!activeBtn) return;
      setNavIndicator({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true
      });
    };
    updateIndicator();
    const ro = navRef.current ? new ResizeObserver(updateIndicator) : null;
    if (ro && navRef.current) ro.observe(navRef.current);
    window.addEventListener('resize', updateIndicator);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeTab, catalogue]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadAll = useCallback(async (isInitial = false) => {
    const data = await window.trackerAPI.load();
    setCatalogue(data.catalogue);
    if (data.missions) setMissionsData(data.missions);
    if (data.easterEggs) setEasterEggsData(data.easterEggs);
    if (data.cyberware) setCyberwareData(data.cyberware);
    if (data.mapData) setMapData(data.mapData);
    if (data.ncpdScans) setNcpdData(data.ncpdScans);
    setProfiles(data.userState.profiles || {});
    setActiveProfileId(data.userState.activeProfileId || 'playthrough-1');
    const ask = data.userState.askProfileOnStartup !== false;
    setAskProfileOnStartup(ask);
    if (isInitial && ask) {
      setShowProfilePicker(true);
      setPickerTriggeredManually(false);
    }
    setEntries(data.userState.entries || {});
    const loadedPrefs = data.userState.preferences || {
      theme: 'dark',
      spoilersHidden: false,
      viewMode: 'grid'
    };
    setPrefs(loadedPrefs);
    document.documentElement.setAttribute('data-theme', loadedPrefs.theme);
  }, []);

  useEffect(() => {
    loadAll(true);
  }, [loadAll]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
  }, [prefs.theme]);

  // Close backup dropdown on outside click
  useEffect(() => {
    if (!backupOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (backupRef.current && !backupRef.current.contains(e.target as Node)) {
        setBackupOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [backupOpen]);

  const updatePrefs = useCallback(async (patch: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    await window.trackerAPI.savePreferences(patch);
  }, []);

  const itemsById = useMemo(() => {
    const map: Record<string, CatalogueItem> = {};
    if (catalogue) {
      for (const it of catalogue.items) map[it.id] = it;
    }
    return map;
  }, [catalogue]);

  const missionLinks = useMemo(
    () => buildMissionLinkIndex(catalogue?.items || [], missionsData.missions),
    [catalogue, missionsData]
  );

  const activeProfile = profiles[activeProfileId];
  const blockedState = useMemo(
    () =>
      computeBlockedState(
        activeProfile?.lifepath || 'Streetkid',
        activeProfile?.decisions || {}
      ),
    [activeProfile?.decisions, activeProfile?.lifepath]
  );

  const jumpToCatalogueItem = useCallback((itemId: string) => {
    setFilters(DEFAULT_FILTERS);
    setSearchQuery('');
    setSelectedId(itemId);
    setScrollToItemId(itemId);
    setActiveTab('catalogue');
  }, []);

  // Automatically scroll to the jumped-to item in Catalogue grid/list and pulse highlight
  useEffect(() => {
    if (activeTab !== 'catalogue' || !scrollToItemId) return;
    const targetId = scrollToItemId;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-item-id="${CSS.escape(targetId)}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('jump-highlight');
        void el.offsetWidth;
        el.classList.add('jump-highlight');
        window.setTimeout(() => el.classList.remove('jump-highlight'), 1300);
      }
      setScrollToItemId(null);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTab, scrollToItemId, prefs.viewMode]);

  const filteredItems = useMemo(() => {
    if (!catalogue) return [];
    const q = searchQuery.trim().toLowerCase();

    return catalogue.items.filter((item) => {
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (filters.subType && item.subType !== filters.subType) return false;

      const entry = entries[item.id];
      const collected = Boolean(entry?.collected);
      const note = entry?.note || '';

      if (filters.collectedStatus === 'collected' && !collected) return false;
      if (filters.collectedStatus === 'uncollected' && collected) return false;
      if (!matchesTriFilter(filters.missableOnly, Boolean(item.missable))) return false;
      if (!matchesTriFilter(filters.choiceLockedOnly, item.acquisitionType === 'choice')) return false;
      if (!matchesTriFilter(filters.phantomLibertyOnly, Boolean(item.phantomLiberty))) return false;
      if (!matchesTriFilter(filters.stashWallOnly, Boolean(item.stashWall))) return false;
      if (!matchesTriFilter(filters.dogtownVendorOnly, Boolean(item.dogtownVendorAvailable))) return false;
      if (!matchesTriFilter(filters.blockedOnly, Boolean(blockedState.blockedItemsById[item.id]))) return false;
      if (!matchesTriFilter(filters.hasNoteOnly, note.trim().length > 0)) return false;

      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchQuest = item.quest.toLowerCase().includes(q);
        const matchNote = note.toLowerCase().includes(q);
        if (!matchName && !matchQuest && !matchNote) return false;
      }

      return true;
    });
  }, [blockedState.blockedItemsById, catalogue, entries, filters, searchQuery]);

  const sortedFilteredItems = useMemo(() => {
    const arr = [...filteredItems];
    if (catalogueSort === 'order') {
      arr.sort((a, b) => (RARITY_RANK[b.rarity || ''] || 0) - (RARITY_RANK[a.rarity || ''] || 0));
    } else if (catalogueSort === 'az') {
      arr.sort((a, b) => a.name.localeCompare(b.name));
    } else if (catalogueSort === 'za') {
      arr.sort((a, b) => b.name.localeCompare(a.name));
    }
    return arr;
  }, [catalogueSort, filteredItems]);

  // Visible ordered IDs for keyboard navigation
  const visibleIds = useMemo(() => {
    if (!catalogue) return [];
    if (activeTab === 'catalogue') {
      return sortedFilteredItems.map((i) => i.id);
    }
    const q = searchQuery.trim().toLowerCase();
    const ids: string[] = [];
    for (const group of catalogue.missableQuestOrder) {
      for (const id of group.itemIds) {
        const it = itemsById[id];
        if (!it) continue;
        if (q) {
          const note = (entries[id]?.note || '').toLowerCase();
          if (
            !it.name.toLowerCase().includes(q) &&
            !group.quest.toLowerCase().includes(q) &&
            !note.includes(q)
          ) {
            continue;
          }
        }
        ids.push(id);
      }
    }
    return ids;
  }, [activeTab, catalogue, entries, filteredItems, itemsById, searchQuery]);

  const handleToggleCollected = useCallback(
    async (id: string) => {
      const prev = entries[id] || EMPTY_ENTRY;
      const nextCollected = !prev.collected;
      setEntries((map) => ({
        ...map,
        [id]: { ...prev, collected: nextCollected }
      }));
      await window.trackerAPI.saveEntry(id, { collected: nextCollected });
    },
    [entries]
  );

  const handleSaveNote = useCallback(async (id: string, note: string) => {
    setEntries((map) => {
      const prev = map[id] || EMPTY_ENTRY;
      return { ...map, [id]: { ...prev, note } };
    });
    await window.trackerAPI.saveEntry(id, { note });
  }, []);

  const bumpPicVersion = useCallback((id: string, filename: string) => {
    setEntries((map) => {
      const prev = map[id] || EMPTY_ENTRY;
      return { ...map, [id]: { ...prev, picture: filename } };
    });
    setPicVersions((v) => ({ ...v, [id]: Date.now() }));
  }, []);

  const handlePickPicture = useCallback(
    async (id: string) => {
      try {
        const res = await window.trackerAPI.pickPicture(id);
        if (res) {
          bumpPicVersion(id, res.filename);
          showToast('Picture saved to data folder.');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not add picture.');
      }
    },
    [bumpPicVersion, showToast]
  );

  const handleDropPicture = useCallback(
    async (id: string, file: File) => {
      try {
        const filePath = window.trackerAPI.getPathForFile(file);
        if (filePath) {
          const res = await window.trackerAPI.savePictureFromPath(id, filePath);
          bumpPicVersion(id, res.filename);
          showToast('Picture saved to data folder.');
        } else {
          const buf = new Uint8Array(await file.arrayBuffer());
          const res = await window.trackerAPI.savePictureFromBuffer(
            id,
            buf,
            file.type || 'image/png'
          );
          bumpPicVersion(id, res.filename);
          showToast('Picture saved to data folder.');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unsupported image file.');
      }
    },
    [bumpPicVersion, showToast]
  );

  const handleRemovePicture = useCallback(
    async (id: string) => {
      await window.trackerAPI.removePicture(id);
      bumpPicVersion(id, '');
      showToast('Picture removed.');
    },
    [bumpPicVersion, showToast]
  );

  // Global clipboard image paste (Ctrl+V) into selected item
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (!selectedId) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (!blob) return;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          try {
            const res = await window.trackerAPI.savePictureFromBuffer(
              selectedId,
              bytes,
              item.type
            );
            bumpPicVersion(selectedId, res.filename);
            showToast('Screenshot pasted and saved.');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to paste image.');
          }
          return;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [bumpPicVersion, selectedId, showToast]);

  // Keyboard shortcuts: / to search, Arrows to move, Space to toggle collected, Esc to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (backupOpen) {
          setBackupOpen(false);
        } else if (isTyping && target) {
          target.blur();
        } else if (selectedId) {
          setSelectedId(null);
        }
        return;
      }

      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const tabByKey: Record<string, typeof activeTab> = {
          '1': 'catalogue',
          '2': 'missable',
          '3': 'missions',
          '4': 'easter-eggs',
          '5': 'chrome',
          '6': 'map',
          '7': 'ncpd'
        };
        if (tabByKey[e.key]) {
          e.preventDefault();
          setActiveTab(tabByKey[e.key]);
          return;
        }
      }

      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (e.key === ' ' && selectedId) {
        e.preventDefault();
        handleToggleCollected(selectedId);
        return;
      }

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp'
      ) {
        if (visibleIds.length === 0) return;
        e.preventDefault();

        const currentIdx = selectedId ? visibleIds.indexOf(selectedId) : -1;
        let nextIdx = currentIdx;

        let cols = 1;
        if (activeTab === 'catalogue' && prefs.viewMode === 'grid') {
          const gridEl = document.querySelector('.item-grid');
          if (gridEl) {
            const style = window.getComputedStyle(gridEl);
            const colCount = style.gridTemplateColumns.split(' ').filter(Boolean).length;
            if (colCount > 0) cols = colCount;
          }
        }

        if (currentIdx === -1) {
          nextIdx = 0;
        } else if (e.key === 'ArrowRight') {
          nextIdx = Math.min(visibleIds.length - 1, currentIdx + 1);
        } else if (e.key === 'ArrowLeft') {
          nextIdx = Math.max(0, currentIdx - 1);
        } else if (e.key === 'ArrowDown') {
          nextIdx = Math.min(visibleIds.length - 1, currentIdx + cols);
        } else if (e.key === 'ArrowUp') {
          nextIdx = Math.max(0, currentIdx - cols);
        }

        const nextId = visibleIds[nextIdx];
        if (nextId) {
          setSelectedId(nextId);
          const el = document.querySelector(`[data-item-id="${CSS.escape(nextId)}"]`);
          el?.scrollIntoView({ block: 'nearest' });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, backupOpen, handleToggleCollected, prefs.viewMode, selectedId, visibleIds]);

  const handleExportBackup = async () => {
    setBackupOpen(false);
    try {
      const res = await window.trackerAPI.exportBackup();
      if (!res.canceled) {
        showToast('Backup exported.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backup export failed.');
    }
  };

  const handleImportBackup = async () => {
    setBackupOpen(false);
    try {
      const res = await window.trackerAPI.importBackup();
      if (!res.canceled && res.catalogue && res.userState) {
        setCatalogue(res.catalogue);
        if (res.missions) setMissionsData(res.missions);
        if (res.easterEggs) setEasterEggsData(res.easterEggs);
        if (res.cyberware) setCyberwareData(res.cyberware);
        if (res.mapData) setMapData(res.mapData);
        setProfiles(res.userState.profiles || {});
        setActiveProfileId(res.userState.activeProfileId || 'playthrough-1');
        setEntries(res.userState.entries || {});
        if (res.userState.preferences) {
          setPrefs(res.userState.preferences);
        }
        // Bust image caches for all restored pictures
        const now = Date.now();
        const nextVers: Record<string, number> = {};
        for (const id of Object.keys(res.userState.entries || {})) {
          nextVers[id] = now;
        }
        setPicVersions(nextVers);
        showToast('Backup restored.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backup import failed.');
    }
  };

  const handleReloadData = async () => {
    setBackupOpen(false);
    await loadAll();
    showToast('Reloaded data from disk.');
  };

  const handleOpenDataFolder = async () => {
    setBackupOpen(false);
    await window.trackerAPI.openDataFolder();
  };

  const missableStats = useMemo(() => {
    if (!catalogue) return { done: 0, total: 0 };
    const missableItems = catalogue.items.filter((i) => i.missable);
    const done = missableItems.filter((i) => entries[i.id]?.collected).length;
    return { done, total: missableItems.length };
  }, [catalogue, entries]);

  const missionStats = useMemo(() => {
    const total = missionsData.missions.length;
    const done = missionsData.missions.filter((m) => entries[m.id]?.collected).length;
    return { done, total };
  }, [entries, missionsData]);

  const eggStats = useMemo(() => {
    const total = easterEggsData.items.length;
    const done = easterEggsData.items.filter((e) => entries[e.id]?.collected).length;
    return { done, total };
  }, [easterEggsData, entries]);

  const selectedItem = selectedId ? itemsById[selectedId] || null : null;

  if (!catalogue) {
    return <div className="empty-state">Loading catalogue...</div>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <nav ref={navRef} className="nav-tabs" aria-label="Primary views">
          {navIndicator.ready && (
            <span
              className="nav-slider"
              aria-hidden="true"
              style={{
                transform: `translateX(${navIndicator.left}px)`,
                width: `${navIndicator.width}px`
              }}
            />
          )}
          <button
            type="button"
            className={`nav-tab${activeTab === 'catalogue' ? ' active' : ''}`}
            onClick={() => setActiveTab('catalogue')}
          >
            Catalogue
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'missable' ? ' active' : ''}`}
            onClick={() => setActiveTab('missable')}
          >
            Missable
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'missions' ? ' active' : ''}`}
            onClick={() => setActiveTab('missions')}
          >
            Missions
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'easter-eggs' ? ' active' : ''}`}
            onClick={() => setActiveTab('easter-eggs')}
          >
            Easter Eggs
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'chrome' ? ' active' : ''}`}
            onClick={() => setActiveTab('chrome')}
          >
            Cyberware
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'map' ? ' active' : ''}`}
            onClick={() => setActiveTab('map')}
          >
            Map
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'ncpd' ? ' active' : ''}`}
            onClick={() => setActiveTab('ncpd')}
          >
            NCPD
          </button>
        </nav>

        <div className="search-wrap">
          <SearchIcon size={13} className="search-icon" />
          <input
            ref={searchRef}
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search..."
            aria-label="Search collectibles"
          />
          {searchQuery ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <CloseIcon size={12} />
            </button>
          ) : (
            <span className="search-kbd">/</span>
          )}
        </div>

        <div className="topbar-right">
          {activeTab === 'catalogue' && (
            <div className="segmented" role="group" aria-label="View layout">
              <button
                type="button"
                className={`seg-btn icon-only${prefs.viewMode === 'grid' ? ' active' : ''}`}
                onClick={() => updatePrefs({ viewMode: 'grid' })}
                title="Grid view"
                aria-label="Grid view"
              >
                <GridIcon size={14} />
              </button>
              <button
                type="button"
                className={`seg-btn icon-only${prefs.viewMode === 'list' ? ' active' : ''}`}
                onClick={() => updatePrefs({ viewMode: 'list' })}
                title="Compact list view"
                aria-label="Compact list view"
              >
                <ListIcon size={14} />
              </button>
            </div>
          )}

          <button
            type="button"
            className={`icon-btn${prefs.spoilersHidden ? ' active' : ''}`}
            onClick={() => updatePrefs({ spoilersHidden: !prefs.spoilersHidden })}
            title={prefs.spoilersHidden ? 'Spoilers hidden (click to show)' : 'Hide spoilers'}
            aria-label="Toggle spoilers"
          >
            {prefs.spoilersHidden ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() =>
              updatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })
            }
            title={`Switch to ${prefs.theme === 'dark' ? 'light' : 'dark'} theme`}
            aria-label="Toggle theme"
          >
            {prefs.theme === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
          </button>

          <div className="backup-wrap" ref={backupRef}>
            <button
              type="button"
              className="tool-btn profile-trigger"
              onClick={() => setBackupOpen((o) => !o)}
              title="Playthrough & Backup menu"
            >
              <span className="profile-trigger-name">
                {profiles[activeProfileId]?.name || 'Playthrough 1'}
              </span>
              <span className="profile-trigger-caret">▾</span>
            </button>

            {backupOpen && (
              <div className="backup-menu" role="menu">
                <button
                  type="button"
                  className="backup-menu-item"
                  onClick={() => {
                    setBackupOpen(false);
                    setPickerTriggeredManually(true);
                    setShowProfilePicker(true);
                  }}
                >
                  Switch playthrough...
                </button>
                <div className="backup-menu-sep" />
                <button
                  type="button"
                  className="backup-menu-item"
                  onClick={handleExportBackup}
                >
                  <ArchiveIcon size={13} />
                  Export backup (.zip)
                </button>
                <button
                  type="button"
                  className="backup-menu-item"
                  onClick={handleImportBackup}
                >
                  <ArchiveIcon size={13} />
                  Import backup (.zip)
                </button>
                <div className="backup-menu-sep" />
                <button
                  type="button"
                  className="backup-menu-item"
                  onClick={handleOpenDataFolder}
                >
                  <FolderIcon size={13} />
                  Open data folder
                </button>
                <button
                  type="button"
                  className="backup-menu-item"
                  onClick={handleReloadData}
                >
                  Reload data files
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div key={activeTab} className="view-stage">
      {activeTab === 'ncpd' ? (
        <NcpdView
          ncpdData={ncpdData}
          itemsById={itemsById}
          entries={entries}
          searchQuery={searchQuery}
          onToggleDone={handleToggleCollected}
          onSaveNote={handleSaveNote}
          onUpdateScan={async (scanId, patch) => {
            const updated = await window.trackerAPI.updateNcpdScan(scanId, patch);
            setNcpdData((prev) => ({
              ...prev,
              scans: prev.scans.map((s) => (s.id === scanId ? updated : s))
            }));
            showToast('NCPD pin position saved.');
          }}
          onOpenCatalogueItem={jumpToCatalogueItem}
        />
      ) : activeTab === 'map' ? (
        <MapView
          mapData={mapData}
          entries={entries}
          picVersions={picVersions}
          searchQuery={searchQuery}
          focusedPinId={focusedPinId}
          onClearFocusedPin={() => setFocusedPinId(null)}
          onToggleCollected={handleToggleCollected}
          onUpdatePin={async (pinId, patch) => {
            const updated = await window.trackerAPI.updatePin(pinId, patch);
            setMapData((prev) => ({
              ...prev,
              pins: prev.pins.map((p) => (p.id === pinId ? updated : p))
            }));
            showToast('Pin position saved.');
          }}
          onOpenTarget={(targetId, targetType) => {
            if (targetType === 'easter-egg') {
              setFocusedEggId(targetId);
              setActiveTab('easter-eggs');
            } else {
              jumpToCatalogueItem(targetId);
            }
          }}
        />
      ) : activeTab === 'missions' ? (
        <MissionsView
          missions={missionsData.missions}
          itemsById={itemsById}
          itemsByMissionId={missionLinks.itemsByMissionId}
          blockedMissionsByNorm={blockedState.blockedMissionsByNorm}
          blockedItemsById={blockedState.blockedItemsById}
          decisions={activeProfile?.decisions || {}}
          onSetDecision={async (key, value) => {
            const nextDecisions = { ...(activeProfile?.decisions || {}) };
            if (!value) delete nextDecisions[key];
            else nextDecisions[key] = value;
            const st = await window.trackerAPI.updateProfileMeta(activeProfileId, {
              decisions: nextDecisions
            });
            setProfiles(st.profiles || {});
            showToast(value ? 'Choice saved — blocked missions & items updated.' : 'Choice reset.');
          }}
          entries={entries}
          searchQuery={searchQuery}
          spoilersHidden={prefs.spoilersHidden}
          initialSelectedId={focusedMissionId}
          onClearInitialSelected={() => setFocusedMissionId(null)}
          onToggleDone={handleToggleCollected}
          onOpenCatalogueItem={jumpToCatalogueItem}
          onSaveNote={handleSaveNote}
        />
      ) : activeTab === 'chrome' ? (
        <CyberwareView
          items={cyberwareData.items}
          entries={entries}
          maxCapacity={profiles[activeProfileId]?.cyberwareCapacityMax || 280}
          perkAmbidextrous={Boolean(profiles[activeProfileId]?.perkAmbidextrous)}
          perkLicenseToChrome={Boolean(profiles[activeProfileId]?.perkLicenseToChrome)}
          searchQuery={searchQuery}
          onChangeMaxCapacity={async (next) => {
            const st = await window.trackerAPI.updateProfileMeta(activeProfileId, {
              cyberwareCapacityMax: next
            });
            setProfiles(st.profiles || {});
          }}
          onChangePerks={async (patch) => {
            const st = await window.trackerAPI.updateProfileMeta(activeProfileId, patch);
            setProfiles(st.profiles || {});
          }}
          onToggleEquipped={handleToggleCollected}
          onReplaceEquipped={async (unequipIds, equipId) => {
            setEntries((map) => {
              const nextMap = { ...map };
              for (const uid of unequipIds) {
                const prev = nextMap[uid] || EMPTY_ENTRY;
                nextMap[uid] = { ...prev, collected: false };
              }
              const prevEq = nextMap[equipId] || EMPTY_ENTRY;
              nextMap[equipId] = { ...prevEq, collected: true };
              return nextMap;
            });
            for (const uid of unequipIds) {
              await window.trackerAPI.saveEntry(uid, { collected: false });
            }
            await window.trackerAPI.saveEntry(equipId, { collected: true });
          }}
          onNotify={showToast}
          onChangeTier={async (id, tier) => {
            setEntries((map) => {
              const prev = map[id] || EMPTY_ENTRY;
              return { ...map, [id]: { ...prev, tier } };
            });
            await window.trackerAPI.saveEntry(id, { tier });
          }}
          onSaveNote={handleSaveNote}
        />
      ) : activeTab === 'easter-eggs' ? (
        <EasterEggsView
          items={easterEggsData.items}
          itemsById={itemsById}
          entries={entries}
          picVersions={picVersions}
          mapData={mapData}
          searchQuery={searchQuery}
          spoilersHidden={prefs.spoilersHidden}
          initialSelectedId={focusedEggId}
          onOpenFullMap={(pinId) => {
            setFocusedPinId(pinId);
            setActiveTab('map');
          }}
          onOpenCatalogueItem={jumpToCatalogueItem}
          onToggleFound={handleToggleCollected}
          onSaveNote={handleSaveNote}
          onPickPicture={handlePickPicture}
          onDropPicture={handleDropPicture}
          onRemovePicture={handleRemovePicture}
        />
      ) : (
        <div className="workspace">
          {activeTab === 'catalogue' && (
            <Sidebar
              items={catalogue.items}
              entries={entries}
              blockedItemsById={blockedState.blockedItemsById}
              filters={filters}
              onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            />
          )}

          <main className="main-area">
            <div className="main-header">
              <div className="main-title">
                {activeTab === 'catalogue' ? (
                  <>
                    <span>
                      {filters.category === 'All' ? 'All Collectibles' : filters.category}
                    </span>
                    {filters.subType && (
                      <span className="main-subtitle">/ {filters.subType}</span>
                    )}
                  </>
                ) : (
                  <span>Missable Items — Quest Order</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {activeTab === 'catalogue' && (
                  <div className="segmented" role="group" aria-label="Sort collectibles">
                    {(
                      [
                        ['order', 'In Order'],
                        ['az', 'A–Z'],
                        ['za', 'Z–A']
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        className={`seg-btn${catalogueSort === mode ? ' active' : ''}`}
                        onClick={() => setCatalogueSort(mode)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="main-meta">
                  {activeTab === 'catalogue'
                    ? `${sortedFilteredItems.length} shown`
                    : `${missableStats.done} / ${missableStats.total} collected`}
                </div>
              </div>
            </div>

            <div className="main-scroll">
              {activeTab === 'catalogue' ? (
                prefs.viewMode === 'grid' ? (
                  <ItemGrid
                    key={`grid-${filters.category}-${filters.subType}-${catalogueSort}`}
                    items={sortedFilteredItems}
                    entries={entries}
                    blockedItemsById={blockedState.blockedItemsById}
                    selectedId={selectedId}
                    picVersions={picVersions}
                    onSelect={setSelectedId}
                    onToggleCollected={handleToggleCollected}
                  />
                ) : (
                  <ItemList
                    key={`list-${filters.category}-${filters.subType}-${catalogueSort}`}
                    items={sortedFilteredItems}
                    entries={entries}
                    blockedItemsById={blockedState.blockedItemsById}
                    selectedId={selectedId}
                    spoilersHidden={prefs.spoilersHidden}
                    onSelect={setSelectedId}
                    onToggleCollected={handleToggleCollected}
                  />
                )
              ) : (
                <MissableView
                  questGroups={catalogue.missableQuestOrder}
                  missableNotes={catalogue.missableNotes}
                  itemsById={itemsById}
                  entries={entries}
                  selectedId={selectedId}
                  spoilersHidden={prefs.spoilersHidden}
                  searchQuery={searchQuery}
                  onSelect={setSelectedId}
                  onToggleCollected={handleToggleCollected}
                />
              )}
            </div>
          </main>

          {selectedItem && (
            <Inspector
              item={selectedItem}
              entry={entries[selectedItem.id] || EMPTY_ENTRY}
              entries={entries}
              blockReason={blockedState.blockedItemsById[selectedItem.id]}
              linkedMissions={missionLinks.missionsByItemId[selectedItem.id] || []}
              picVersion={picVersions[selectedItem.id] || 0}
              spoilersHidden={prefs.spoilersHidden}
              mapData={mapData}
              itemPins={mapData.pins.filter((p) => p.targetId === selectedItem.id)}
              onOpenFullMap={(pinId) => {
                setFocusedPinId(pinId);
                setActiveTab('map');
              }}
              onOpenMission={(missionId) => {
                setFocusedMissionId(missionId);
                setActiveTab('missions');
              }}
              onClose={() => setSelectedId(null)}
              onToggleCollected={handleToggleCollected}
              onSaveNote={handleSaveNote}
              onPickPicture={handlePickPicture}
              onDropPicture={handleDropPicture}
              onRemovePicture={handleRemovePicture}
            />
          )}
        </div>
      )}
      </div>

      {showProfilePicker && (
        <ProfilePicker
          profiles={Object.values(profiles)}
          activeProfileId={activeProfileId}
          catalogueItems={catalogue.items}
          askOnStartup={askProfileOnStartup}
          canClose={pickerTriggeredManually}
          onCancel={() => setShowProfilePicker(false)}
          onSelectProfile={async (profileId, askNextTime) => {
            const st = await window.trackerAPI.switchProfile(profileId, askNextTime);
            setProfiles(st.profiles || {});
            setActiveProfileId(st.activeProfileId);
            setAskProfileOnStartup(st.askProfileOnStartup);
            setEntries(st.entries || {});
            setSelectedId(null);
            setShowProfilePicker(false);
            showToast(`Loaded ${st.profiles[st.activeProfileId]?.name || 'playthrough'}.`);
          }}
          onCreateProfile={async (name, lifepath: Lifepath) => {
            const st = await window.trackerAPI.createProfile(name, lifepath);
            setProfiles(st.profiles || {});
            setActiveProfileId(st.activeProfileId);
            setEntries(st.entries || {});
            setSelectedId(null);
            setShowProfilePicker(false);
            showToast(`Created playthrough: ${name}`);
          }}
          onDeleteProfile={async (profileId) => {
            const st = await window.trackerAPI.deleteProfile(profileId);
            setProfiles(st.profiles || {});
            setActiveProfileId(st.activeProfileId);
            setEntries(st.entries || {});
            showToast('Playthrough removed.');
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};
