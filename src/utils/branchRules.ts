import type { Lifepath } from '../types';

export interface BranchOption {
  value: string;
  label: string;
  blocksMissions?: string[]; // normalized mission names
  blocksItems?: string[]; // item IDs in items.json
  reason: string;
}

export interface MissionDecisionDef {
  key: string;
  missionNormName: string;
  prompt: string;
  options: BranchOption[];
}

export const MISSION_DECISIONS: MissionDecisionDef[] = [
  {
    key: 'pickup_royce',
    missionNormName: 'the pickup',
    prompt: 'What happened with Royce / Dum Dum?',
    options: [
      {
        value: 'killed_royce',
        label: 'Killed Royce (got Chaos)',
        blocksItems: ['doom-doom'],
        reason: 'Blocked: Royce died in The Pickup (locks out Doom Doom)'
      },
      {
        value: 'spared_dumdum',
        label: 'Kept Dum Dum alive (for Doom Doom)',
        blocksItems: ['chaos'],
        reason: 'Blocked: Sided with Maelstrom in The Pickup (locks out Chaos)'
      }
    ]
  },
  {
    key: 'pickup_meredith',
    missionNormName: 'the pickup',
    prompt: 'Did Meredith Stout survive & stay allied?',
    options: [
      {
        value: 'meredith_yes',
        label: 'Yes — Meredith survived',
        reason: ''
      },
      {
        value: 'meredith_no',
        label: 'No — Gilchrist replaced her',
        blocksMissions: ['venus in furs'],
        blocksItems: ['sir-john-phallustiff'],
        reason: 'Blocked: Meredith did not survive The Pickup'
      }
    ]
  },
  {
    key: 'heist_jackie',
    missionNormName: 'the heist',
    prompt: 'Where did you send Jackie\'s body?',
    options: [
      {
        value: 'family',
        label: 'Sent to his family',
        reason: ''
      },
      {
        value: 'viktor',
        label: 'Sent to Viktor',
        blocksItems: ['la-chingona-dorada'],
        reason: 'Blocked: Jackie was sent to Viktor instead of his family'
      }
    ]
  },
  {
    key: 'panam_saul',
    missionNormName: 'with a little help from my friends',
    prompt: 'Did you help Panam or tell Saul?',
    options: [
      {
        value: 'helped_panam',
        label: 'Helped Panam',
        blocksItems: ['shion-coyote'],
        reason: 'Blocked: Free red Shion "Coyote" requires betraying Panam to Saul'
      },
      {
        value: 'betrayed_panam',
        label: 'Told Saul about Panam\'s plan',
        blocksMissions: [
          'queen of the highway',
          'ill fly away',
          'we gotta live together',
          'forward to death',
          'belly of the beast'
        ],
        blocksItems: ['stinger', 'amnesty', 'aldecaldos-rally-bolero'],
        reason: 'Blocked: Betraying Panam to Saul permanently locks out her questline'
      }
    ]
  },
  {
    key: 'pisces_maiko',
    missionNormName: 'pisces',
    prompt: 'How did you resolve Pisces with Maiko?',
    options: [
      {
        value: 'refused_eddies',
        label: 'Refused Maiko\'s eddies',
        reason: ''
      },
      {
        value: 'took_eddies',
        label: 'Took Maiko\'s money',
        blocksMissions: ['pyramid song'],
        blocksItems: ['mox', 'maxtac-armor-set'],
        reason: 'Blocked: Accepting Maiko\'s payment in Pisces locks out Pyramid Song'
      }
    ]
  },
  {
    key: 'firestarter_route',
    missionNormName: 'firestarter',
    prompt: 'Phantom Liberty Route Choice:',
    options: [
      {
        value: 'songbird',
        label: 'Sided with Songbird',
        blocksMissions: ['black steel in the hour of chaos', 'somewhat damaged', 'leave in silence'],
        blocksItems: ['bald-eagle', 'fang', 'wild-dog', 'crowbar', 'erebus'],
        reason: 'Blocked: You sided with Songbird in Firestarter (Reed route locked)'
      },
      {
        value: 'reed',
        label: 'Sided with Solomon Reed',
        blocksMissions: ['the killing moon', 'from her to eternity'],
        blocksItems: ['pariah', 'murphys-law'],
        reason: 'Blocked: You sided with Reed in Firestarter (Songbird route locked)'
      }
    ]
  },
  {
    key: 'scraper_hasan',
    missionNormName: 'prototype in the scraper',
    prompt: 'What did you do with Hasan Demir?',
    options: [
      {
        value: 'let_go',
        label: 'Let Hasan go',
        reason: ''
      },
      {
        value: 'handed_over',
        label: 'Handed him to Zetatech',
        blocksMissions: ['go your own way'],
        blocksItems: ['ambition'],
        reason: 'Blocked: Handing Hasan to Zetatech locks out Go Your Own Way & Ambition'
      }
    ]
  },
  {
    key: 'angie_deal',
    missionNormName: 'no easy way out',
    prompt: 'How did you handle Angelica Whelan?',
    options: [
      {
        value: 'fought_angie',
        label: 'Refused deal & defeated Angie',
        reason: ''
      },
      {
        value: 'took_deal',
        label: 'Accepted Angie\'s deal',
        blocksItems: ['cheetah'],
        reason: 'Blocked: Accepting Angie\'s deal locks out Cheetah'
      }
    ]
  },
  {
    key: 'bree_dante',
    missionNormName: 'shot by both sides',
    prompt: 'Who did you side with in Shot by Both Sides?',
    options: [
      {
        value: 'bree',
        label: 'Sided with Bree (killed Dante)',
        reason: ''
      },
      {
        value: 'dante',
        label: 'Sided with Dante',
        blocksItems: ['ol-reliable'],
        reason: 'Blocked: Siding with Dante locks out Ol\' Reliable'
      }
    ]
  },
  {
    key: 'rinder_fate',
    missionNormName: 'the man who killed jason foreman',
    prompt: 'What did you do with Leon Rinder?',
    options: [
      {
        value: 'spared_rinder',
        label: 'Spared Rinder (got code 1975)',
        reason: ''
      },
      {
        value: 'killed_rinder',
        label: 'Killed Rinder',
        blocksMissions: ['addicted to chaos'],
        blocksItems: ['dezerter'],
        reason: 'Blocked: Killing Rinder locks out Addicted to Chaos & Dezerter'
      }
    ]
  }
];

const LIFEPATH_EXCLUSIVES: Record<
  Lifepath,
  { missions: string[]; items: string[] }
> = {
  Corpo: {
    missions: ['the corpo rat', 'war pigs'],
    items: []
  },
  Nomad: {
    missions: ['the nomad', 'these boots are made for walkin'],
    items: ['galena-rattler']
  },
  Streetkid: {
    missions: ['the streetkid', 'small man big mouth'],
    items: []
  }
};

export interface BlockedState {
  blockedMissionsByNorm: Record<string, string>;
  blockedItemsById: Record<string, string>;
}

/**
 * Returns normalized mission titles belonging exclusively to the OTHER lifepaths
 * (not the active playthrough's startup lifepath), so they can be cut out cleanly.
 */
export function getExcludedLifepathMissions(lifepath: Lifepath): Set<string> {
  const excluded = new Set<string>();
  const allPaths: Lifepath[] = ['Corpo', 'Nomad', 'Streetkid'];
  for (const lp of allPaths) {
    if (lp === lifepath) continue;
    for (const mNorm of LIFEPATH_EXCLUSIVES[lp].missions) {
      excluded.add(mNorm);
    }
  }
  return excluded;
}

/**
 * Returns item IDs belonging exclusively to the OTHER lifepaths
 * (e.g. Nomad's Galena "Rattler" when playing Corpo or Streetkid).
 */
export function getExcludedLifepathItems(lifepath: Lifepath): Set<string> {
  const excluded = new Set<string>();
  const allPaths: Lifepath[] = ['Corpo', 'Nomad', 'Streetkid'];
  for (const lp of allPaths) {
    if (lp === lifepath) continue;
    for (const itemId of LIFEPATH_EXCLUSIVES[lp].items) {
      excluded.add(itemId);
    }
  }
  return excluded;
}

export interface ExclusiveBranchGroup {
  id: string;
  label: string;
  branches: Array<{
    id: string;
    label: string;
    missions: string[]; // normalized mission names
  }>;
}

/**
 * Strictly mutually-exclusive mission routes (picking Route 1 opens X & permanently closes Y;
 * picking Route 2 opens Y & permanently closes X — impossible to do both in one playthrough).
 */
export const EXCLUSIVE_MISSION_BRANCH_GROUPS: ExclusiveBranchGroup[] = [
  {
    id: 'pl_firestarter',
    label: 'Phantom Liberty: Firestarter Route (Reed vs Songbird)',
    branches: [
      {
        id: 'reed',
        label: "Solomon Reed's Path",
        missions: ['black steel in the hour of chaos', 'somewhat damaged', 'leave in silence']
      },
      {
        id: 'songbird',
        label: "Songbird's Path",
        missions: ['the killing moon', 'from her to eternity']
      }
    ]
  },
  {
    id: 'pl_epilogue',
    label: 'Phantom Liberty: Epilogue (From Her to Eternity vs The Tower)',
    branches: [
      {
        id: 'moon',
        label: 'Sent Songbird to the Moon',
        missions: ['from her to eternity']
      },
      {
        id: 'tower',
        label: 'The Tower Ending',
        missions: ['who wants to live forever', 'things done changed']
      }
    ]
  }
];

/**
 * Given the active missions, blocked missions map, and completed mission norm names,
 * returns:
 * - autoBlockedByNorm: missions in the opposite branch of any mutually-exclusive group
 *   where the player already completed a mission in the chosen branch.
 * - undecidedOverflowByType: how many extra unplayable opposite-branch missions are still
 *   sitting in undecided mutually-exclusive groups (so 100% totals never double-count X + Y).
 */
export function computeExclusiveBranchAdjustment(
  missions: Array<{ id: string; name: string; type: string }>,
  normalizeName: (name: string) => string,
  blockedMissionsByNorm: Record<string, string>,
  completedIds: Set<string>
): {
  autoBlockedByNorm: Record<string, string>;
  undecidedOverflowTotal: number;
  undecidedOverflowByType: Record<string, number>;
} {
  const autoBlockedByNorm: Record<string, string> = {};
  const missionByNorm = new Map<string, { id: string; name: string; type: string }>();
  for (const m of missions) {
    missionByNorm.set(normalizeName(m.name), m);
  }

  // 1. If the player completed any mission in one branch of a mutually exclusive group,
  // automatically block the opposite branch(es) for 100% tracking.
  for (const group of EXCLUSIVE_MISSION_BRANCH_GROUPS) {
    const completedBranch = group.branches.find((b) =>
      b.missions.some((mNorm) => {
        const m = missionByNorm.get(mNorm);
        return m ? completedIds.has(m.id) : false;
      })
    );
    if (!completedBranch) continue;
    for (const other of group.branches) {
      if (other.id === completedBranch.id) continue;
      for (const mNorm of other.missions) {
        if (!blockedMissionsByNorm[mNorm] && !autoBlockedByNorm[mNorm]) {
          autoBlockedByNorm[mNorm] = `Locked out: You took ${completedBranch.label} (${group.label})`;
        }
      }
    }
  }

  // 2. For any mutually exclusive group where NO branch is blocked/chosen yet,
  // subtract the extra unplayable opposite-branch missions from the 100% denominator
  // so you never have to complete both X and Y to reach 100%.
  let undecidedOverflowTotal = 0;
  const undecidedOverflowByType: Record<string, number> = {};
  const alreadySubtractedNorms = new Set<string>();

  for (const group of EXCLUSIVE_MISSION_BRANCH_GROUPS) {
    const activeBranches = group.branches
      .map((b) => {
        const avail = b.missions.filter((mNorm) => {
          const m = missionByNorm.get(mNorm);
          if (!m) return false;
          if (blockedMissionsByNorm[mNorm] || autoBlockedByNorm[mNorm]) return false;
          if (alreadySubtractedNorms.has(mNorm)) return false;
          return true;
        });
        return { ...b, avail };
      })
      .filter((b) => b.avail.length > 0);

    // If more than 1 branch is still open in this exclusive group, only 1 branch can ever be played.
    if (activeBranches.length > 1) {
      // Keep the shortest open branch in the denominator (or first), subtract the rest as unplayable overflow
      const sorted = [...activeBranches].sort((a, b) => a.avail.length - b.avail.length);
      for (let i = 1; i < sorted.length; i++) {
        for (const mNorm of sorted[i].avail) {
          alreadySubtractedNorms.add(mNorm);
          undecidedOverflowTotal += 1;
          const m = missionByNorm.get(mNorm);
          if (m) {
            undecidedOverflowByType[m.type] = (undecidedOverflowByType[m.type] || 0) + 1;
          }
        }
      }
    }
  }

  return { autoBlockedByNorm, undecidedOverflowTotal, undecidedOverflowByType };
}

export function computeBlockedState(
  lifepath: Lifepath,
  decisions: Record<string, string> = {}
): BlockedState {
  const blockedMissionsByNorm: Record<string, string> = {};
  const blockedItemsById: Record<string, string> = {};

  // 1. Auto-block other lifepaths' exclusive missions & items
  const allPaths: Lifepath[] = ['Corpo', 'Nomad', 'Streetkid'];
  for (const lp of allPaths) {
    if (lp === lifepath) continue;
    const excl = LIFEPATH_EXCLUSIVES[lp];
    const reason = `Unavailable on ${lifepath} lifepath (${lp} exclusive)`;
    for (const mNorm of excl.missions) {
      blockedMissionsByNorm[mNorm] = reason;
    }
    for (const itemId of excl.items) {
      blockedItemsById[itemId] = reason;
    }
  }

  // 2. Apply recorded branching choices from the active playthrough profile
  for (const def of MISSION_DECISIONS) {
    const picked = decisions[def.key];
    if (!picked) continue;
    const opt = def.options.find((o) => o.value === picked);
    if (!opt) continue;
    for (const mNorm of opt.blocksMissions || []) {
      blockedMissionsByNorm[mNorm] = opt.reason;
    }
    for (const itemId of opt.blocksItems || []) {
      blockedItemsById[itemId] = opt.reason;
    }
  }

  return { blockedMissionsByNorm, blockedItemsById };
}
