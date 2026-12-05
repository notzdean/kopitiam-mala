import {
  ArchetypeId,
  BaseType,
  CustomerOrder,
  DrinkType,
  IngredientDef,
  LocationDef,
  SpiceLevel,
  UpgradeDef,
} from './types';

export const INGREDIENTS: IngredientDef[] = [
  // VEG & CARBS ($1.80 / 100g)
  {
    id: 'lotus_root',
    name: 'Lotus Root',
    zh: '莲藕片',
    tier: 'veg',
    gramsPerScoop: 60,
    pricePer100g: 1.8,
    color: '#f3e5ce',
    desc: 'Crunchy 7-hole slices',
  },
  {
    id: 'enoki',
    name: 'Enoki',
    zh: '金针菇',
    tier: 'veg',
    gramsPerScoop: 55,
    pricePer100g: 1.8,
    color: '#fff9e6',
    desc: 'See-you-tomorrow mushrooms',
  },
  {
    id: 'kangkong',
    name: 'Kang Kong',
    zh: '空心菜',
    tier: 'veg',
    gramsPerScoop: 50,
    pricePer100g: 1.8,
    color: '#4caf50',
    desc: 'Soaks up all the chili oil',
  },
  {
    id: 'potato',
    name: 'Potato',
    zh: '土豆片',
    tier: 'veg',
    gramsPerScoop: 65,
    pricePer100g: 1.8,
    color: '#f4c553',
    desc: 'Thin stir-fry slices',
  },
  {
    id: 'maggi',
    name: 'Maggi Mee',
    zh: '公仔面',
    tier: 'veg',
    gramsPerScoop: 75,
    pricePer100g: 1.8,
    color: '#f5b041',
    desc: 'Mandatory SG Mala carb!',
  },
  {
    id: 'beancurd',
    name: 'Fu Zhu Skin',
    zh: '炸腐竹',
    tier: 'veg',
    gramsPerScoop: 45,
    pricePer100g: 1.8,
    color: '#e59838',
    desc: 'Crispy fried beancurd roll',
  },
  {
    id: 'broccoli',
    name: 'Broccoli',
    zh: '西兰花',
    tier: 'veg',
    gramsPerScoop: 55,
    pricePer100g: 1.8,
    color: '#2e7d32',
    desc: 'Florets that trap chili oil',
  },
  {
    id: 'black_fungus',
    name: 'Black Fungus',
    zh: '黑木耳',
    tier: 'veg',
    gramsPerScoop: 50,
    pricePer100g: 1.8,
    color: '#3e2723',
    desc: 'Crunchy wood-ear mushrooms',
  },
  {
    id: 'tang_hoon',
    name: 'Tang Hoon',
    zh: '宽粉',
    tier: 'veg',
    gramsPerScoop: 70,
    pricePer100g: 1.8,
    color: '#e0e7ff',
    desc: 'Chewy wide glass noodles',
  },
  {
    id: 'sweet_corn',
    name: 'Sweet Corn',
    zh: '甜玉米',
    tier: 'veg',
    gramsPerScoop: 60,
    pricePer100g: 1.8,
    color: '#facc15',
    desc: 'Juicy golden corn cob',
  },

  // MEAT ($2.80 / 100g)
  {
    id: 'luncheon',
    name: 'Luncheon Meat',
    zh: '午餐肉',
    tier: 'meat',
    gramsPerScoop: 70,
    pricePer100g: 2.8,
    color: '#f08080',
    desc: 'Thick-cut salty SPAM',
  },
  {
    id: 'pork_belly',
    name: 'Pork Belly',
    zh: '五花肉',
    tier: 'meat',
    gramsPerScoop: 65,
    pricePer100g: 2.8,
    color: '#e55959',
    desc: 'Shabu rolls with Wok Hei',
  },
  {
    id: 'cheese_tofu',
    name: 'Cheese Tofu',
    zh: '芝士豆腐',
    tier: 'meat',
    gramsPerScoop: 60,
    pricePer100g: 2.8,
    color: '#ffd54f',
    desc: 'Molten cheese center!',
  },
  {
    id: 'tw_sausage',
    name: 'TW Sausage',
    zh: '台湾香肠',
    tier: 'meat',
    gramsPerScoop: 65,
    pricePer100g: 2.8,
    color: '#c0392b',
    desc: 'Sweet & smoky links',
  },
  {
    id: 'beef_slice',
    name: 'Beef Slices',
    zh: '肥牛卷',
    tier: 'meat',
    gramsPerScoop: 70,
    pricePer100g: 2.8,
    color: '#b91c1c',
    desc: 'Marbled shabu beef',
  },
  {
    id: 'quail_egg',
    name: 'Quail Eggs',
    zh: '鹌鹑蛋',
    tier: 'meat',
    gramsPerScoop: 55,
    pricePer100g: 2.8,
    color: '#fef3c7',
    desc: 'Bite-sized protein',
  },

  // SEAFOOD / PREMIUM ($3.80 / 100g)
  {
    id: 'fish_roe_ball',
    name: 'Fish Roe Ball',
    zh: '鱼籽丸',
    tier: 'seafood',
    gramsPerScoop: 65,
    pricePer100g: 3.8,
    color: '#ff8a50',
    desc: 'Striped bursting roe ball',
  },
  {
    id: 'prawn',
    name: 'Tiger Prawn',
    zh: '鲜大虾',
    tier: 'seafood',
    gramsPerScoop: 75,
    pricePer100g: 3.8,
    color: '#ff7043',
    desc: 'Big juicy kopitiam prawn',
  },
  {
    id: 'squid_ring',
    name: 'Squid Rings',
    zh: '鱿鱼圈',
    tier: 'seafood',
    gramsPerScoop: 65,
    pricePer100g: 3.8,
    color: '#fed7aa',
    desc: 'Bouncy sotong rings',
  },
  {
    id: 'crabstick',
    name: 'Crabstick',
    zh: '蟹柳',
    tier: 'seafood',
    gramsPerScoop: 60,
    pricePer100g: 3.8,
    color: '#ef4444',
    desc: 'Sweet surimi sticks',
  },
];

export const INGREDIENT_MAP: Record<string, IngredientDef> = Object.fromEntries(
  INGREDIENTS.map((ing) => [ing.id, ing])
);

export const BASE_INFO: Record<BaseType, { name: string; zh: string; surcharge: number; color: string }> = {
  dry: { name: 'Dry Stir-Fry', zh: '麻辣香锅 (干)', surcharge: 1.5, color: '#d84315' },
  mala_soup: { name: 'Mala Tang Soup', zh: '麻辣烫 (汤)', surcharge: 1.5, color: '#c62828' },
  tomato: { name: 'Tomato Soup', zh: '番茄浓汤', surcharge: 2.0, color: '#ef5350' },
  collagen: { name: 'Collagen Bone', zh: '胶原猪骨汤', surcharge: 2.5, color: '#fff3e0' },
};

export const SPICE_INFO: Record<SpiceLevel, { name: string; zh: string; chilies: string; color: string }> = {
  bula: { name: 'Bu La (0%)', zh: '不辣', chilies: '🥛', color: '#90caf9' },
  xiaola: { name: 'Xiao La', zh: '小辣', chilies: '🌶️', color: '#ffb74d' },
  zhongla: { name: 'Zhong La', zh: '中辣', chilies: '🌶️🌶️', color: '#ff7043' },
  dala: { name: 'Da La!!', zh: '大辣', chilies: '🌶️🌶️🌶️', color: '#e53935' },
};

export const DRINK_INFO: Record<DrinkType, { name: string; price: number }> = {
  none: { name: 'No Drink', price: 0 },
  teh_peng: { name: 'Teh Peng (Iced Milk Tea)', price: 2.2 },
  limau_peng: { name: 'Limau Peng (Iced Calamansi)', price: 2.0 },
};

export const LOCATIONS: LocationDef[] = [
  {
    id: 'bedok',
    name: 'Blk 85 Bedok Kopitiam',
    zh: '勿洛85咖啡店',
    unlockCost: 0,
    rentPerDay: 8,
    tipMultiplier: 1.0,
    desc: 'Heartland supper institution! NSFs, Aunties & late-night regulars.',
    skyColor: '#1a2340',
    signColor: '#d32f2f',
  },
  {
    id: 'chinatown',
    name: "People's Park Complex",
    zh: '牛车水珍珠坊',
    unlockCost: 65,
    rentPerDay: 16,
    tipMultiplier: 1.35,
    desc: 'Legendary Mala battleground! Pickier crowds, bigger tips & office rush.',
    skyColor: '#2d1832',
    signColor: '#e65100',
  },
  {
    id: 'laupasat',
    name: 'Lau Pa Sat CBD Rush',
    zh: '老巴刹夜市',
    unlockCost: 150,
    rentPerDay: 26,
    tipMultiplier: 1.75,
    desc: 'Finance bros on corporate cards, tourists & viral food critics!',
    skyColor: '#102530',
    signColor: '#f9a825',
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'turbo_wok',
    name: 'Jet Turbo Wok Burner',
    zh: '猛火喷射灶',
    cost: 28,
    icon: '🔥',
    desc: 'Wider golden WOK HEI sweet spot & 35% faster stir-frying!',
    maxLevel: 3,
  },
  {
    id: 'drink_kaki',
    name: "Uncle Muthu's Drink Deal",
    zh: '茶水摊联名',
    cost: 32,
    icon: '🧋',
    desc: '+$1.00 bonus profit on every Teh Peng & Limau Peng combo!',
    maxLevel: 2,
  },
  {
    id: 'tray_uncle',
    name: 'Kopitiam Table Cleaner',
    zh: '收碗盘阿叔',
    cost: 35,
    icon: '🧹',
    desc: 'Automatically clears dirty kopitiam tables every few seconds!',
    maxLevel: 2,
  },
  {
    id: 'bib_gourmand',
    name: 'SG Hawker Famous Sticker',
    zh: '狮城美食推荐贴纸',
    cost: 45,
    icon: '🏆',
    desc: 'Customers wait 30% longer & tip +25% more for your famous Mala!',
    maxLevel: 3,
  },
];

interface ArchetypeTemplate {
  archetype: ArchetypeId;
  names: string[];
  title: string;
  appearances: CustomerOrder['appearance'][];
  favIngredients: string[];
  bases: BaseType[];
  spices: SpiceLevel[];
  lessOilChance: number;
  noCorianderChance: number;
  extraPeanutChance: number;
  drinkChance: number;
  chopeChance: number;
  eagleEye: number;
  budgetPad: number;
  distractedText: string;
  greetings: string[];
}

const ARCHETYPES: ArchetypeTemplate[] = [
  {
    archetype: 'nsf',
    names: ['CPL Wei Jie', '2SG Hakim', 'LCP Ryan Tan', 'PTE Jun Hao'],
    title: 'Book-Out NSF (Tekong)',
    appearances: [
      { skin: '#f1c27d', hair: '#1c1c1c', hairStyle: 'buzz', shirt: '#3e5c38', accent: '#273c24', accessory: 'camo' },
      { skin: '#c68642', hair: '#151515', hairStyle: 'buzz', shirt: '#3e5c38', accent: '#273c24', accessory: 'camo' },
    ],
    favIngredients: ['maggi', 'luncheon', 'pork_belly', 'beef_slice', 'cheese_tofu', 'potato', 'enoki', 'quail_egg'],
    bases: ['dry', 'dry', 'mala_soup'],
    spices: ['zhongla', 'dala'],
    lessOilChance: 0,
    noCorianderChance: 0.2,
    extraPeanutChance: 0.55,
    drinkChance: 0.65,
    chopeChance: 0.35,
    eagleEye: 0.3,
    budgetPad: 3.5,
    distractedText: '📱 Texting platoon mates on WhatsApp (Low scale alertness)',
    greetings: [
      'Boss! Just book out from Tekong, starving sia! Keep allowance-friendly ah!',
      'Uncle steady lah! Cook fast hor, my camp buddy waiting!',
      'Wah miss civilian food! Give solid Wok Hei ah boss!',
    ],
  },
  {
    archetype: 'auntie',
    names: ['Auntie Helen', 'Mdm Tan', 'Auntie Pearly', 'Mdm Lim'],
    title: 'Heartland Eagle-Eye Auntie',
    appearances: [
      { skin: '#f3cf98', hair: '#3e2723', hairStyle: 'perm', shirt: '#d81b60', accent: '#f48fb1', accessory: 'jade' },
      { skin: '#ecc48e', hair: '#4a3228', hairStyle: 'perm', shirt: '#8e24aa', accent: '#ce93d8', accessory: 'jade' },
    ],
    favIngredients: ['kangkong', 'lotus_root', 'broccoli', 'black_fungus', 'beancurd', 'sweet_corn', 'potato', 'enoki'],
    bases: ['tomato', 'collagen', 'dry'],
    spices: ['bula', 'xiaola'],
    lessOilChance: 0.8,
    noCorianderChance: 0.15,
    extraPeanutChance: 0.25,
    drinkChance: 0.25,
    chopeChance: 0.4,
    eagleEye: 0.96,
    budgetPad: 1.2,
    distractedText: '👀 Staring LASER-SHARP at your weighing scale! (Drain water!)',
    greetings: [
      'Ah Boy ah, weigh properly hor! Shake the chiller water off first!',
      'Uncle why nowadays Mala so ex? Don’t bluff Auntie on the scale ah!',
      'Cook healthier lah, outside food always so oily!',
    ],
  },
  {
    archetype: 'cbd_ol',
    names: ['Cheryl (Raffles Pl)', 'Priya (MBFC)', 'Jia Yi (Tanjong Pagar)', 'Rachel (Shenton)'],
    title: 'CBD Office Lunch Crowd',
    appearances: [
      { skin: '#f5cfa0', hair: '#2c1d18', hairStyle: 'long', shirt: '#e3f2fd', accent: '#1e88e5', accessory: 'lanyard' },
      { skin: '#8d5524', hair: '#141414', hairStyle: 'bob', shirt: '#fce4ec', accent: '#00897b', accessory: 'lanyard' },
    ],
    favIngredients: ['enoki', 'broccoli', 'tang_hoon', 'lotus_root', 'fish_roe_ball', 'cheese_tofu', 'prawn', 'crabstick'],
    bases: ['collagen', 'tomato', 'mala_soup', 'dry'],
    spices: ['bula', 'xiaola', 'zhongla'],
    lessOilChance: 0.55,
    noCorianderChance: 0.45,
    extraPeanutChance: 0.15,
    drinkChance: 0.55,
    chopeChance: 0.55,
    eagleEye: 0.22,
    budgetPad: 5.5,
    distractedText: '💼 Replying Slack messages on phone (Distracted from scale!)',
    greetings: [
      'Hi uncle! Only 45 mins before my Zoom call—can help chope seat also?',
      'Craving Mala whole morning in office! Make it nice please!',
      'Quick lunch run! Put cleanly ah, don’t splash on my white blouse!',
    ],
  },
  {
    archetype: 'supper_kaki',
    names: ['Ah Beng Darren', 'Roy (Simpang Kaki)', 'Kelvin & Gang', 'Zack (NUS Hall)'],
    title: '11:45PM Supper Kaki',
    appearances: [
      { skin: '#eac086', hair: '#f4b400', hairStyle: 'spiky', shirt: '#212121', accent: '#fdd835', accessory: 'gold_chain' },
      { skin: '#dfa972', hair: '#ff7043', hairStyle: 'spiky', shirt: '#b71c1c', accent: '#ffd54f', accessory: 'gold_chain' },
    ],
    favIngredients: ['tw_sausage', 'pork_belly', 'beef_slice', 'maggi', 'tang_hoon', 'luncheon', 'prawn', 'squid_ring', 'fish_roe_ball'],
    bases: ['dry', 'dry'],
    spices: ['dala', 'zhongla'],
    lessOilChance: 0,
    noCorianderChance: 0.25,
    extraPeanutChance: 0.7,
    drinkChance: 0.85,
    chopeChance: 0.3,
    eagleEye: 0.18,
    budgetPad: 6.5,
    distractedText: '🍻 Talking cock loudly about Premier League (Very distracted!)',
    greetings: [
      'BOSS! Supper shiok one! Fry KAO KAO spicy, confirm sweat buckets!',
      'Steady pom pi pi! Faster fry leh, whole gang hungry!',
      'Da La no scared lah! Pair with Teh Peng confirm power!',
    ],
  },
  {
    archetype: 'gym_bro',
    names: ['Marcus (ActiveSG)', 'Bryan (Hyrox SG)', 'Amirul Gains'],
    title: 'Protein Mala Gym Bro',
    appearances: [
      { skin: '#d99b66', hair: '#1c1c1c', hairStyle: 'fade', shirt: '#00acc1', accent: '#ffeb3b', accessory: 'headband' },
    ],
    favIngredients: ['beef_slice', 'pork_belly', 'prawn', 'quail_egg', 'broccoli', 'squid_ring', 'luncheon'],
    bases: ['dry', 'collagen', 'tomato'],
    spices: ['xiaola', 'zhongla'],
    lessOilChance: 0.75,
    noCorianderChance: 0.1,
    extraPeanutChance: 0.3,
    drinkChance: 0.45,
    chopeChance: 0.2,
    eagleEye: 0.55,
    budgetPad: 5.0,
    distractedText: '💪 Logging macros in MyFitnessPal (Medium scale alertness)',
    greetings: [
      'Bro hitting protein target after deadlifts! High meat, clean oil ah!',
      'Prep for Hyrox Singapore bro—weigh my protein accurately!',
    ],
  },
  {
    archetype: 'food_critic',
    names: ['Seth (MakanKing SG)', 'Clarissa (小红书 Foodie)', 'Uncle Frankie Blog'],
    title: 'Viral Hawker Food Critic',
    appearances: [
      { skin: '#f0c490', hair: '#3e2723', hairStyle: 'bob', shirt: '#5d4037', accent: '#ffca28', accessory: 'camera' },
    ],
    favIngredients: ['prawn', 'squid_ring', 'beef_slice', 'fish_roe_ball', 'lotus_root', 'black_fungus', 'beancurd', 'maggi'],
    bases: ['dry', 'mala_soup', 'collagen'],
    spices: ['zhongla', 'dala', 'xiaola'],
    lessOilChance: 0.25,
    noCorianderChance: 0.25,
    extraPeanutChance: 0.5,
    drinkChance: 0.6,
    chopeChance: 0.35,
    eagleEye: 0.88,
    budgetPad: 4.5,
    distractedText: '📸 Filming TikTok close-up of your scale & wok! (Be honest & hit Wok Hei!)',
    greetings: [
      'Testing if your stall deserves 5 stars on SG Hawker Guide! Show me real Wok Hei!',
      'Shooting a reel for 80k followers—nail every detail & spice level!',
    ],
  },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let orderSeq = 1;

export function generateCustomerOrder(day: number, patienceBonusLevel: number): CustomerOrder {
  // Weight archetypes slightly by day
  const pool =
    day === 1
      ? ARCHETYPES.filter((a) => a.archetype !== 'food_critic')
      : ARCHETYPES;
  const tpl = pickRandom(pool);

  // Pick 3 to 5 distinct ingredients
  const numTypes = Math.min(5, 3 + Math.floor(Math.random() * (day >= 2 ? 3 : 2)));
  const shuffled = [...tpl.favIngredients].sort(() => Math.random() - 0.5);
  const chosenIds = shuffled.slice(0, numTypes);

  const wantedIngredients: Record<string, number> = {};
  let expectedFoodCost = 0;
  for (const id of chosenIds) {
    const scoops = Math.random() < 0.28 ? 2 : 1;
    wantedIngredients[id] = scoops;
    const ing = INGREDIENT_MAP[id];
    expectedFoodCost += (ing.gramsPerScoop * scoops * ing.pricePer100g) / 100;
  }

  let wantedBase = pickRandom(tpl.bases);
  let wantedSpice = pickRandom(tpl.spices);
  // Tomato and Collagen are non-spicy soups unless Xiao La requested, keep clean & intuitive:
  if (wantedBase === 'tomato' || wantedBase === 'collagen') {
    wantedSpice = 'bula';
  } else if (wantedSpice === 'bula') {
    wantedSpice = 'xiaola';
  }

  const lessOil = Math.random() < tpl.lessOilChance;
  const noCoriander = Math.random() < tpl.noCorianderChance;
  const extraPeanut = !noCoriander && Math.random() < tpl.extraPeanutChance;

  let wantedDrink: DrinkType = 'none';
  if (Math.random() < tpl.drinkChance) {
    wantedDrink = wantedSpice === 'dala' || Math.random() < 0.65 ? 'teh_peng' : 'limau_peng';
  }

  const needsChope = Math.random() < tpl.chopeChance;

  const baseCost = BASE_INFO[wantedBase].surcharge;
  const drinkCost = DRINK_INFO[wantedDrink].price;
  const rawExpected = expectedFoodCost + baseCost + drinkCost;
  const budgetCap = Math.ceil((rawExpected + tpl.budgetPad) * 2) / 2;

  // Build readable Singlish order summary line
  const greeting = pickRandom(tpl.greetings);
  const maxPatience = 100 + patienceBonusLevel * 25;

  return {
    id: `ord_${orderSeq++}`,
    archetype: tpl.archetype,
    name: pickRandom(tpl.names),
    title: tpl.title,
    appearance: pickRandom(tpl.appearances),
    dialogue: greeting,
    wantedIngredients,
    wantedBase,
    wantedSpice,
    modifiers: {
      lessOil,
      noCoriander,
      extraPeanut,
    },
    wantedDrink,
    needsChope,
    chopeFulfilled: false,
    budgetCap,
    eagleEye: tpl.eagleEye,
    patience: maxPatience,
    maxPatience,
    distractedText: tpl.distractedText,
  };
}
