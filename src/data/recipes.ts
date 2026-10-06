import { CraftingRecipe } from '../types/game';

export const RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_spear',
    name: '削尖的木製長矛',
    description: '使用小刀將樹枝一端削尖，製成具備遠程刺擊距離的簡易防身武器。',
    requiredTools: ['hunting_knife', 'kitchen_knife'],
    ingredients: [
      { itemId: 'tree_branch', amount: 1, consume: true }
    ],
    resultItemId: 'wooden_spear',
    resultAmount: 1,
    baseCraftTimeSec: 3.5,
    skillRequirement: {
      carpentry: 0,
    },
    noiseGenerated: 6.0,
  },
  {
    id: 'craft_nailed_bat',
    name: '釘刺棒球棍',
    description: '使用鐵鎚將一盒鐵釘重重敲入棒球棍中，大幅增加破壞力與穿刺傷害。',
    requiredTools: ['hammer'],
    ingredients: [
      { itemId: 'baseball_bat', amount: 1, consume: true },
      { itemId: 'nails_box', amount: 1, consume: true },
    ],
    resultItemId: 'nailed_bat',
    resultAmount: 1,
    baseCraftTimeSec: 5.0,
    skillRequirement: {
      carpentry: 1,
    },
    noiseGenerated: 18.0, // Loud hammering noise attracts nearby zombies!
  },
  {
    id: 'craft_ripped_sheets',
    name: '撕裂布條 (應急繃帶)',
    description: '徒手撕扯或用刀切割布料，製作簡易止血布條。',
    requiredTools: [],
    ingredients: [
      // Can be crafted from clothes or tree_branch surrogate in demo
      { itemId: 'dirty_rag', amount: 1, consume: false }
    ],
    resultItemId: 'ripped_sheets',
    resultAmount: 2,
    baseCraftTimeSec: 2.0,
    skillRequirement: {},
    noiseGenerated: 2.0,
  },
  {
    id: 'disinfect_rag',
    name: '消毒乾淨布條',
    description: '使用高純度消毒酒精或威士忌浸泡清洗布條，製成無菌醫療繃帶。',
    requiredTools: ['disinfectant_bottle'],
    ingredients: [
      { itemId: 'ripped_sheets', amount: 1, consume: true },
    ],
    resultItemId: 'bandage_sterile',
    resultAmount: 1,
    baseCraftTimeSec: 2.5,
    skillRequirement: {
      firstAid: 1,
    },
    noiseGenerated: 1.0,
  },
  {
    id: 'craft_molotov',
    name: '自製燃燒瓶 (莫洛托夫)',
    description: '將酒精倒入瓶中並塞入布條做成引信。投擲後引發猛烈大火。',
    requiredTools: [],
    ingredients: [
      { itemId: 'whiskey_bottle', amount: 1, consume: true },
      { itemId: 'ripped_sheets', amount: 1, consume: true },
    ],
    resultItemId: 'molotov_cocktail',
    resultAmount: 1,
    baseCraftTimeSec: 4.0,
    skillRequirement: {},
    noiseGenerated: 4.0,
  },
  {
    id: 'craft_planks_from_tree',
    name: '簡易削木加固木板',
    description: '削整粗樹枝以組裝出可用於窗戶路障加固的木條板。',
    requiredTools: ['hunting_knife', 'kitchen_knife'],
    ingredients: [
      { itemId: 'tree_branch', amount: 2, consume: true },
    ],
    resultItemId: 'wooden_plank',
    resultAmount: 1,
    baseCraftTimeSec: 4.5,
    skillRequirement: {
      carpentry: 1,
    },
    noiseGenerated: 8.0,
  }
];
