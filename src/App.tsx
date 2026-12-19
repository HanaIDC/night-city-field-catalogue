import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Catalogue,
  CatalogueItem,
  CyberwareData,
  Lifepath,
  MapData,
  MissionsData,
  NcpdScansData,
  PlaythroughProfile,
  SortMode,
  UserEntry,
  UserPreferences
} from './types';
import { Sidebar, type FilterState, type VehicleSubView, type WeaponSubView } from './components/Sidebar';
import { ItemGrid } from './components/ItemGrid';
import { ItemList } from './components/ItemList';
import { MissableView } from './components/MissableView';
import { MissionsView } from './components/MissionsView';
import { CyberwareView } from './components/CyberwareView';
import { ProfilePicker } from './components/ProfilePicker';
import { MapView } from './components/MapView';
import { NcpdView } from './components/NcpdView';
import { StatsView } from './components/StatsView';
import { Inspector } from './components/Inspector';
import { buildMissionLinkIndex, normalizeQuestTitle } from './utils/missionLinks';
import {
  computeBlockedState,
  computeExclusiveBranchAdjustment,
  getExcludedLifepathItems,
  getExcludedLifepathMissions
} from './utils/branchRules';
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
  MapIcon,
  SearchIcon
} from './components/Icons';

const DEFAULT_FILTERS: FilterState = {
  category: 'All',
  subType: '',
  weaponView: 'all',
  vehicleView: 'all',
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
    mapImage: 'ncpd-ingame-4k.webp',
    mapWidth: 3072,
    mapHeight: 3584,
    scans: []
  });
  const [focusedPinId, setFocusedPinId] = useState<string | null>(null);
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);
  const [scrollToItemId, setScrollToItemId] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<string, UserEntry>>({});
  const [prefs, setPrefs] = useState<UserPreferences>({
    theme: 'dark',
    spoilersHidden: false,
    viewMode: 'grid'
  });

  const [activeTab, setActiveTab] = useState<
    'catalogue' | 'missable' | 'missions' | 'chrome' | 'map' | 'ncpd' | 'stats'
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
      if (!activeBtn) {
        setNavIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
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
    setPrefs({ ...loadedPrefs, theme: 'dark' });
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  useEffect(() => {
    loadAll(true);
  }, [loadAll]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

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

  // Sanitize persisted filters if an older saved state referenced removed categories (Clothes/Pets) or lacked weaponView/vehicleView
  useEffect(() => {
    const cat = filters.category as string;
    if (cat === 'Clothes' || cat === 'Pets' || !filters.weaponView || !filters.vehicleView) {
      setFilters((prev) => ({
        ...DEFAULT_FILTERS,
        ...prev,
        category:
          (prev.category as string) === 'Clothes' || (prev.category as string) === 'Pets'
            ? 'All'
            : prev.category,
        weaponView: prev.weaponView || 'all',
        vehicleView: prev.vehicleView || 'all'
      }));
    }
  }, [filters.category, filters.vehicleView, filters.weaponView, setFilters]);

  const activeProfile = profiles[activeProfileId];
  const activeLifepath: Lifepath = activeProfile?.lifepath || 'Streetkid';

  const visibleItems = useMemo(() => {
    if (!catalogue) return [];
    const excludedLpItems = getExcludedLifepathItems(activeLifepath);
    return catalogue.items.filter(
      (it) =>
        (it.category as string) !== 'Clothes' &&
        (it.category as string) !== 'Pets' &&
        !excludedLpItems.has(it.id)
    );
  }, [activeLifepath, catalogue]);

  const itemsById = useMemo(() => {
    const map: Record<string, CatalogueItem> = {};
    for (const it of visibleItems) map[it.id] = it;
    return map;
  }, [visibleItems]);

  // Cut out other playthroughs' lifepath-exclusive missions based on startup lifepath
  const activeMissions = useMemo(() => {
    const excluded = getExcludedLifepathMissions(activeLifepath);
    return missionsData.missions.filter((m) => !excluded.has(normalizeQuestTitle(m.name)));
  }, [activeLifepath, missionsData.missions]);

  const missionLinks = useMemo(
    () => buildMissionLinkIndex(visibleItems, activeMissions),
    [visibleItems, activeMissions]
  );

  const blockedState = useMemo(
    () => computeBlockedState(activeLifepath, activeProfile?.decisions || {}),
    [activeLifepath, activeProfile?.decisions]
  );

  const missionBranchAdjustment = useMemo(() => {
    const completedIds = new Set<string>();
    for (const [id, entry] of Object.entries(entries)) {
      if (entry?.collected) completedIds.add(id);
    }
    return computeExclusiveBranchAdjustment(
      activeMissions,
      normalizeQuestTitle,
      blockedState.blockedMissionsByNorm,
      completedIds
    );
  }, [activeMissions, blockedState.blockedMissionsByNorm, entries]);

  const effectiveBlockedMissionsByNorm = useMemo(
    () => ({
      ...blockedState.blockedMissionsByNorm,
      ...missionBranchAdjustment.autoBlockedByNorm
    }),
    [blockedState.blockedMissionsByNorm, missionBranchAdjustment.autoBlockedByNorm]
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

  const weaponSubnavStats = useMemo(() => {
    const allWeapons = visibleItems.filter(
      (it) => it.category === 'Weapons' && !blockedState.blockedItemsById[it.id]
    );
    const stash = allWeapons.filter((it) => Boolean(it.stashWall));
    const nonStashLegendary = allWeapons.filter(
      (it) => it.rarity === 'Legendary' && !it.stashWall
    );
    return {
      all: {
        done: allWeapons.filter((it) => entries[it.id]?.collected).length,
        total: allWeapons.length
      },
      stash: {
        done: stash.filter((it) => entries[it.id]?.collected).length,
        total: stash.length
      },
      nonStashLegendary: {
        done: nonStashLegendary.filter((it) => entries[it.id]?.collected).length,
        total: nonStashLegendary.length
      }
    };
  }, [blockedState.blockedItemsById, entries, visibleItems]);

  const vehicleSubnavStats = useMemo(() => {
    const allVehicles = visibleItems.filter(
      (it) => it.category === 'Vehicles' && !blockedState.blockedItemsById[it.id]
    );
    const questFree = allVehicles.filter((it) => !it.autofixer);
    const autofixer = allVehicles.filter((it) => Boolean(it.autofixer));
    return {
      all: {
        done: allVehicles.filter((it) => entries[it.id]?.collected).length,
        total: allVehicles.length
      },
      questFree: {
        done: questFree.filter((it) => entries[it.id]?.collected).length,
        total: questFree.length
      },
      autofixer: {
        done: autofixer.filter((it) => entries[it.id]?.collected).length,
        total: autofixer.length
      }
    };
  }, [blockedState.blockedItemsById, entries, visibleItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const weaponView: WeaponSubView = filters.weaponView || 'all';
    const vehicleView: VehicleSubView = filters.vehicleView || 'all';

    return visibleItems.filter((item) => {
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (filters.subType && item.subType !== filters.subType) return false;
      if (filters.category === 'Weapons') {
        if (weaponView === 'stash' && !item.stashWall) return false;
        if (weaponView === 'non-stash-legendary' && (item.rarity !== 'Legendary' || item.stashWall)) {
          return false;
        }
      }
      if (filters.category === 'Vehicles') {
        if (vehicleView === 'quest-free' && item.autofixer) return false;
        if (vehicleView === 'autofixer' && !item.autofixer) return false;
      }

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
  }, [blockedState.blockedItemsById, entries, filters, searchQuery, visibleItems]);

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

  const handleSetManyCollected = useCallback(
    async (ids: string[], collected: boolean) => {
      if (ids.length === 0) return;
      setEntries((map) => {
        const nextMap = { ...map };
        for (const id of ids) {
          const prev = nextMap[id] || EMPTY_ENTRY;
          nextMap[id] = { ...prev, collected };
        }
        return nextMap;
      });
      for (const id of ids) {
        await window.trackerAPI.saveEntry(id, { collected });
      }
    },
    []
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
          '4': 'chrome',
          '5': 'ncpd',
          '6': 'stats'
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
    const missableItems = visibleItems.filter((i) => i.missable);
    const done = missableItems.filter((i) => entries[i.id]?.collected).length;
    return { done, total: missableItems.length };
  }, [entries, visibleItems]);

  const selectedItem = selectedId ? itemsById[selectedId] || null : null;

  if (!catalogue) {
    return <div className="empty-state">Loading catalogue...</div>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">
          <span className="brand-dot" />
          <span className="brand-code">NC</span>
          <span className="brand-year">2077</span>
        </div>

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
            className={`nav-tab${activeTab === 'chrome' ? ' active' : ''}`}
            onClick={() => setActiveTab('chrome')}
          >
            Cyberware
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'ncpd' ? ' active' : ''}`}
            onClick={() => setActiveTab('ncpd')}
          >
            NCPD
          </button>
          <button
            type="button"
            className={`nav-tab${activeTab === 'stats' ? ' active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            Stats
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
            className={`icon-btn${activeTab === 'map' ? ' active' : ''}`}
            onClick={() => setActiveTab((t) => (t === 'map' ? 'catalogue' : 'map'))}
            title="Unmarked Locations Map"
            aria-label="Unmarked Locations Map"
          >
            <MapIcon size={14} />
          </button>

          <button
            type="button"
            className={`icon-btn${prefs.spoilersHidden ? ' active' : ''}`}
            onClick={() => updatePrefs({ spoilersHidden: !prefs.spoilersHidden })}
            title={prefs.spoilersHidden ? 'Spoilers hidden (click to show)' : 'Hide spoilers'}
            aria-label="Toggle spoilers"
          >
            {prefs.spoilersHidden ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
          </button>

          <div className="backup-wrap" ref={backupRef}>
            <button
              type="button"
              className="tool-btn profile-trigger"
              onClick={() => setBackupOpen((o) => !o)}
              title="Playthrough & Backup menu"
            >
              <span className="profile-lifepath-pip">{activeLifepath}</span>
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
          onOpenTarget={(targetId) => {
            jumpToCatalogueItem(targetId);
          }}
        />
      ) : activeTab === 'missions' ? (
        <MissionsView
          missions={activeMissions}
          itemsById={itemsById}
          itemsByMissionId={missionLinks.itemsByMissionId}
          blockedMissionsByNorm={effectiveBlockedMissionsByNorm}
          undecidedOverflowTotal={missionBranchAdjustment.undecidedOverflowTotal}
          undecidedOverflowByType={missionBranchAdjustment.undecidedOverflowByType}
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
          onSetManyDone={handleSetManyCollected}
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
      ) : activeTab === 'stats' ? (
        <StatsView
          profileName={activeProfile?.name || 'Playthrough 1'}
          lifepath={activeLifepath}
          items={visibleItems}
          missions={activeMissions}
          ncpdScans={ncpdData.scans}
          entries={entries}
          blockedItemsById={blockedState.blockedItemsById}
          blockedMissionsByNorm={effectiveBlockedMissionsByNorm}
          undecidedOverflowTotal={missionBranchAdjustment.undecidedOverflowTotal}
          undecidedOverflowByType={missionBranchAdjustment.undecidedOverflowByType}
          onOpenCatalogue={({ category, weaponView, vehicleView }) => {
            setFilters({
              ...DEFAULT_FILTERS,
              category: category || 'All',
              weaponView: weaponView || 'all',
              vehicleView: vehicleView || 'all'
            });
            setActiveTab('catalogue');
          }}
          onOpenMissable={() => setActiveTab('missable')}
          onOpenMissions={() => setActiveTab('missions')}
          onOpenNcpd={() => setActiveTab('ncpd')}
        />
      ) : (
        <div className="workspace">
          {activeTab === 'catalogue' && (
            <Sidebar
              items={visibleItems}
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

            {activeTab === 'catalogue' && filters.category === 'Weapons' && (
              <div className="weapons-subnav" role="tablist" aria-label="Weapon collection views">
                {(
                  [
                    {
                      id: 'all' as WeaponSubView,
                      label: 'All Weapons',
                      done: weaponSubnavStats.all.done,
                      total: weaponSubnavStats.all.total
                    },
                    {
                      id: 'stash' as WeaponSubView,
                      label: "V's Stash Wall",
                      done: weaponSubnavStats.stash.done,
                      total: weaponSubnavStats.stash.total
                    },
                    {
                      id: 'non-stash-legendary' as WeaponSubView,
                      label: 'Legendary',
                      done: weaponSubnavStats.nonStashLegendary.done,
                      total: weaponSubnavStats.nonStashLegendary.total
                    }
                  ] as const
                ).map((tab) => {
                  const isActive = (filters.weaponView || 'all') === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`weapons-subnav-tab${isActive ? ' active' : ''}`}
                      onClick={() => setFilters((prev) => ({ ...prev, weaponView: tab.id }))}
                    >
                      <span>{tab.label}</span>
                      <span className="weapons-subnav-count mono">
                        {tab.done}/{tab.total}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'catalogue' && filters.category === 'Vehicles' && (
              <div className="weapons-subnav" role="tablist" aria-label="Vehicle collection views">
                {(
                  [
                    {
                      id: 'all' as VehicleSubView,
                      label: 'All Vehicles',
                      done: vehicleSubnavStats.all.done,
                      total: vehicleSubnavStats.all.total
                    },
                    {
                      id: 'quest-free' as VehicleSubView,
                      label: 'Quest & Free',
                      done: vehicleSubnavStats.questFree.done,
                      total: vehicleSubnavStats.questFree.total
                    },
                    {
                      id: 'autofixer' as VehicleSubView,
                      label: 'Autofixer',
                      done: vehicleSubnavStats.autofixer.done,
                      total: vehicleSubnavStats.autofixer.total
                    }
                  ] as const
                ).map((tab) => {
                  const isActive = (filters.vehicleView || 'all') === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`weapons-subnav-tab${isActive ? ' active' : ''}`}
                      onClick={() => setFilters((prev) => ({ ...prev, vehicleView: tab.id }))}
                    >
                      <span>{tab.label}</span>
                      <span className="weapons-subnav-count mono">
                        {tab.done}/{tab.total}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="main-scroll">
              {activeTab === 'catalogue' ? (
                prefs.viewMode === 'grid' ? (
                  <ItemGrid
                    key={`grid-${filters.category}-${filters.subType}-${filters.weaponView}-${filters.vehicleView}-${catalogueSort}`}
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
                    key={`list-${filters.category}-${filters.subType}-${filters.weaponView}-${filters.vehicleView}-${catalogueSort}`}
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
                  picVersions={picVersions}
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
          catalogueItems={visibleItems}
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
