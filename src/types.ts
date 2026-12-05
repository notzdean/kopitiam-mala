export type IngredientTier = 'veg' | 'meat' | 'seafood';

export interface IngredientDef {
  id: string;
  name: string;
  zh: string;
  tier: IngredientTier;
  gramsPerScoop: number;
  pricePer100g: number; // SGD
  color: string;
  desc: string;
}

export type BaseType = 'dry' | 'mala_soup' | 'tomato' | 'collagen';

export type SpiceLevel = 'bula' | 'xiaola' | 'zhongla' | 'dala';

export type DrinkType = 'none' | 'teh_peng' | 'limau_peng';

export type StationTab = 'chiller' | 'scale' | 'wok';

export type ArchetypeId =
  | 'nsf'
  | 'cbd_ol'
  | 'auntie'
  | 'supper_kaki'
  | 'gym_bro'
  | 'food_critic';

export interface CustomerAppearance {
  skin: string;
  hair: string;
  hairStyle: 'buzz' | 'long' | 'perm' | 'spiky' | 'fade' | 'bob';
  shirt: string;
  accent: string;
  accessory?: 'camo' | 'lanyard' | 'jade' | 'gold_chain' | 'camera' | 'headband';
}

export interface OrderModifiers {
  lessOil: boolean;
  noCoriander: boolean;
  extraPeanut: boolean;
}

export interface CustomerOrder {
  id: string;
  archetype: ArchetypeId;
  name: string;
  title: string;
  appearance: CustomerAppearance;
  dialogue: string;
  wantedIngredients: Record<string, number>; // ingredientId -> scoop count (1 or 2)
  wantedBase: BaseType;
  wantedSpice: SpiceLevel;
  modifiers: OrderModifiers;
  wantedDrink: DrinkType;
  needsChope: boolean;
  chopeFulfilled: boolean;
  budgetCap: number; // Customer gets upset if charged above this (unless fooled or generous)
  eagleEye: number; // 0.0 to 1.0 chance of catching heavy scale water trick!
  patience: number; // 0 to 100
  maxPatience: number;
  distractedText: string;
}

export interface BasketState {
  scoops: Record<string, number>; // ingredientId -> count
  weighed: boolean;
  waterTrickLevel: number; // 0 = honest, 1 = sneaky splash (+$2.20), -1 = drained excess water (-$0.60, Auntie loves!)
  trickCaught: boolean;
  selectedBase: BaseType;
  selectedSpice: SpiceLevel;
  modifiers: OrderModifiers;
  selectedDrink: DrinkType;
  wokCooked: boolean;
  wokQuality: 'raw' | 'ok' | 'shiok' | 'burnt';
  wokScore: number; // 0 - 100
}

export type TableStatus = 'empty' | 'need_chope' | 'choped' | 'eating' | 'dirty';

export interface KopitiamTable {
  id: number;
  status: TableStatus;
  timer: number;
  dinerAppearance?: CustomerAppearance;
  isSpicySweating?: boolean;
}

export interface UpgradeDef {
  id: string;
  name: string;
  zh: string;
  cost: number;
  icon: string;
  desc: string;
  maxLevel: number;
}

export interface LocationDef {
  id: string;
  name: string;
  zh: string;
  unlockCost: number;
  rentPerDay: number;
  tipMultiplier: number;
  desc: string;
  skyColor: string;
  signColor: string;
}

export interface ReceiptResult {
  customerName: string;
  customerTitle: string;
  subtotal: number;
  drinkPrice: number;
  trickBonus: number;
  tip: number;
  penalty: number;
  totalEarned: number;
  stars: number; // 1 to 5
  reaction: string;
  notes: string[];
}
