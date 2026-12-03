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
