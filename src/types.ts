export type Category = 'Weapons' | 'Vehicles' | 'Pets' | 'Clothes' | 'Capacity Shards';
export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export interface CatalogueItem {
  id: string;
  name: string;
  category: Category;
  subType: string;
  rarity?: Rarity;
  stashWall?: boolean;
  acquisitionType?: 'missable' | 'choice' | 'unlock-after' | 'standard';
  choiceNote?: string;
  dogtownVendor?: string;
  dogtownVendorAvailable?: boolean;
  howToGet: string;
  quest: string;
  requirement: string;
  missable: boolean;
  missableQuest?: string;
  missableNote?: string;
  phantomLiberty: boolean;
  order: number;
}

export interface MissableQuestGroup {
  quest: string;
  note: string;
  itemIds: string[];
}

export interface Catalogue {
  schemaVersion: number;
  title: string;
  sourceMeta: string;
  missableNotes: string[];
  missableQuestOrder: MissableQuestGroup[];
  items: CatalogueItem[];
}

export type MissionType =
  | 'Main Job'
  | 'Side Job'
  | 'Minor Job'
  | 'Gig'
  | 'Tarot'
  | 'Cyberpsycho';

export type SortMode = 'order' | 'az' | 'za';

export interface MissionUnlockDetails {
  prereqMissionIds?: string[];
  howToPrevent: string;
  gainedItemIds?: string[];
  lostItemIds?: string[];
  lostMissionIds?: string[];
}

export interface MissionItem {
  id: string;
  name: string;
  type: MissionType;
  group: string;
  location: string;
  objective?: string;
  choiceWarning?: string;
  choiceLocked?: boolean;
  unlockCondition?: string;
  unlockDetails?: MissionUnlockDetails;
  phantomLiberty: boolean;
  order: number;
}

export interface MissionsData {
  schemaVersion: number;
  title: string;
  missions: MissionItem[];
}

export interface EasterEggItem {
  id: string;
  name: string;
  reference: string;
  district: string;
  fastTravel?: string;
  reward: string;
  rewardItemIds?: string[];
  phantomLiberty: boolean;
  missable: boolean;
  howToDoIt: string;
}

export interface EasterEggsData {
  schemaVersion: number;
  title: string;
  items: EasterEggItem[];
}

export type CyberwareSlot =
  | 'Operating System'
  | 'Frontal Cortex'
  | 'Arms'
  | 'Skeleton'
  | 'Hands'
  | 'Nervous System'
  | 'Circulatory System'
  | 'Integumentary System'
  | 'Face'
  | 'Legs';

export interface CyberwareItem {
  id: string;
  name: string;
  slot: CyberwareSlot;
  subType: string;
  rarity: Rarity;
  iconic: boolean;
  phantomLiberty: boolean;
  capacity: number;
  ram: number;
  availableTiers?: CyberwareTier[];
  tierCapacity?: Partial<Record<CyberwareTier, number>>;
  tierRam?: Partial<Record<CyberwareTier, number>>;
  tierCapBonus?: Partial<Record<CyberwareTier, number>>;
  tierEffects?: Partial<Record<CyberwareTier, string>>;
  tierShortStat?: Partial<Record<CyberwareTier, string>>;
  effect: string;
  whereToGet: string;
}

export interface CyberwareData {
  schemaVersion: number;
  title: string;
  items: CyberwareItem[];
}

export type MapPinCategory =
  | 'Unmarked Weapon'
  | 'Unmarked Vehicle'
  | 'Pet / Clothes'
  | 'Balatro Joker'
  | 'Easter Egg';

export interface MapPin {
  id: string;
  targetId: string;
  targetType: 'item' | 'easter-egg';
  label: string;
  category: MapPinCategory;
  district: string;
  fastTravel: string;
  x: number;
  y: number;
  xInGame?: number;
  yInGame?: number;
  hint: string;
}

export interface MapLayer {
  id: 'ingame' | 'satellite';
  label: string;
  image: string;
  width: number;
  height: number;
}

export interface MapData {
  schemaVersion: number;
  mapImage: string;
  mapWidth: number;
  mapHeight: number;
  maps?: MapLayer[];
  pins: MapPin[];
}

export type CyberwareTier =
  | 'T1'
  | 'T1+'
  | 'T2'
  | 'T2+'
  | 'T3'
  | 'T3+'
  | 'T4'
  | 'T4+'
  | 'T5'
  | 'T5+'
  | 'T5++';

export interface UserEntry {
  collected: boolean;
  note: string;
  tier?: CyberwareTier | '';
  picture: string;
  updatedAt?: string;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  spoilersHidden: boolean;
  viewMode: 'grid' | 'list';
}

export type Lifepath = 'Streetkid' | 'Corpo' | 'Nomad';

export interface PlaythroughProfile {
  id: string;
  name: string;
  lifepath: Lifepath;
  cyberwareCapacityMax: number;
  perkAmbidextrous?: boolean;
  perkLicenseToChrome?: boolean;
  decisions?: Record<string, string>;
  entries: Record<string, { collected: boolean; note: string; tier?: CyberwareTier | ''; updatedAt?: string }>;
}

export interface UserState {
  schemaVersion: number;
  preferences: UserPreferences;
  askProfileOnStartup: boolean;
  activeProfileId: string;
  sharedPictures: Record<string, string>;
  profiles: Record<string, PlaythroughProfile>;
  entries: Record<string, UserEntry>;
}

export type NcpdScanType =
  | 'Organized Crime'
  | 'Increased Criminal Activity'
  | 'Reported Crime'
  | 'Assault in Progress';

export interface NcpdScanItem {
  id: string;
  name: string;
  type: NcpdScanType;
  inGameIcon?: string;
  district: string;
  subDistrict: string;
  fastTravel?: string;
  location: string;
  objective?: string;
  steps?: string[];
  trophy: string;
  phantomLiberty: boolean;
  reward: string;
  linkedItemId?: string;
  x: number;
  y: number;
  xSat?: number;
  ySat?: number;
}

export interface NcpdScansData {
  schemaVersion: number;
  title: string;
  mapImage: string;
  mapWidth: number;
  mapHeight: number;
  scans: NcpdScanItem[];
}

export interface TrackerAPI {
  load: () => Promise<{
    catalogue: Catalogue;
    missions: MissionsData;
    easterEggs: EasterEggsData;
    mapData: MapData;
    ncpdScans: NcpdScansData;
    cyberware: CyberwareData;
    userState: UserState;
    dataDir: string;
  }>;
  saveEntry: (
    itemId: string,
    patch: Partial<Pick<UserEntry, 'collected' | 'note' | 'tier'>>
  ) => Promise<UserEntry>;
  savePreferences: (
    patch: Partial<UserPreferences> & { askProfileOnStartup?: boolean }
  ) => Promise<UserPreferences>;
  switchProfile: (profileId: string, askProfileOnStartup?: boolean) => Promise<UserState>;
  createProfile: (name: string, lifepath: Lifepath) => Promise<UserState>;
  deleteProfile: (profileId: string) => Promise<UserState>;
  updateProfileMeta: (
    profileId: string,
    patch: Partial<
      Pick<
        PlaythroughProfile,
        | 'name'
        | 'lifepath'
        | 'cyberwareCapacityMax'
        | 'perkAmbidextrous'
        | 'perkLicenseToChrome'
        | 'decisions'
      >
    >
  ) => Promise<UserState>;
  pickPicture: (itemId: string) => Promise<{ filename: string; updatedAt: string } | null>;
  savePictureFromPath: (
    itemId: string,
    filePath: string
  ) => Promise<{ filename: string; updatedAt: string }>;
  savePictureFromBuffer: (
    itemId: string,
    bytes: Uint8Array,
    mimeType: string
  ) => Promise<{ filename: string; updatedAt: string }>;
  removePicture: (itemId: string) => Promise<{ ok: boolean }>;
  exportBackup: () => Promise<{ canceled: boolean; filePath?: string }>;
  importBackup: () => Promise<{
    canceled: boolean;
    catalogue?: Catalogue;
    missions?: MissionsData;
    easterEggs?: EasterEggsData;
    cyberware?: CyberwareData;
    mapData?: MapData;
    userState?: UserState;
  }>;
  openDataFolder: () => Promise<{ ok: boolean }>;
  updatePin: (
    pinId: string,
    patch: Partial<Pick<MapPin, 'x' | 'y' | 'xInGame' | 'yInGame'>>
  ) => Promise<MapPin>;
  updateNcpdScan: (
    scanId: string,
    patch: { x?: number; y?: number; xSat?: number; ySat?: number }
  ) => Promise<NcpdScanItem>;
  getPathForFile: (file: File) => string;
}

declare global {
  interface Window {
    trackerAPI: TrackerAPI;
  }
}
