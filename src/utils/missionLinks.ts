import type { CatalogueItem, MissionItem } from '../types';

export function normalizeQuestTitle(title: string): string {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^gig:\s*/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export interface MissionLinkIndex {
  itemsByMissionId: Record<string, CatalogueItem[]>;
  missionsByItemId: Record<string, MissionItem[]>;
}

export function buildMissionLinkIndex(
  items: CatalogueItem[],
  missions: MissionItem[]
): MissionLinkIndex {
  const missionByNorm = new Map<string, MissionItem>();
  for (const m of missions) {
    missionByNorm.set(normalizeQuestTitle(m.name), m);
  }

  const itemsByMissionId: Record<string, CatalogueItem[]> = {};
  const missionsByItemId: Record<string, MissionItem[]> = {};

  for (const item of items) {
    if (!item.quest) continue;
    const parts = item.quest
      .split('/')
      .map((s) => normalizeQuestTitle(s))
      .filter(Boolean);

    const matchedMissions: MissionItem[] = [];
    for (const part of parts) {
      let m = missionByNorm.get(part);
      // Also handle sub-quests like "Beat on the Brat: Arroyo" -> "Beat on the Brat"
      if (!m && part.includes(' ')) {
        for (const [k, cand] of missionByNorm.entries()) {
          if (part.startsWith(k + ' ') && k.length >= 10) {
            m = cand;
            break;
          }
        }
      }
      if (m && !matchedMissions.some((x) => x.id === m!.id)) {
        matchedMissions.push(m);
        if (!itemsByMissionId[m.id]) itemsByMissionId[m.id] = [];
        itemsByMissionId[m.id].push(item);
      }
    }
    if (matchedMissions.length > 0) {
      missionsByItemId[item.id] = matchedMissions;
    }
  }

  return { itemsByMissionId, missionsByItemId };
}
