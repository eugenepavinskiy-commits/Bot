export type ClassId = 'knight' | 'berserk' | 'shadow' | 'ranger';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'relic';
export type SlotId =
  | 'head'
  | 'chest'
  | 'belt'
  | 'boots'
  | 'amulet'
  | 'ring1'
  | 'ring2'
  | 'weapon1'
  | 'weapon2';

export type ZoneId = 'head' | 'chest' | 'legs';

export interface ItemStats {
  atk?: number;
  armor?: number;
  str?: number;
  agi?: number;
  end?: number;
  mst?: number;
  luk?: number;
  critChance?: number;
  dodgeChance?: number;
  blockChance?: number;
  armorPen?: number;
  critDmg?: number;
  lifesteal?: number;
  counter?: number;
  thorns?: number;
  dmg_fire?: number;
  res_fire?: number;
  dmg_ice?: number;
  res_ice?: number;
  dmg_dark?: number;
  res_dark?: number;
  dmg_holy?: number;
  res_holy?: number;
}

export interface GameItem {
  id: string;
  name: string;
  type:
    | 'consumable'
    | 'head'
    | 'chest'
    | 'belt'
    | 'boots'
    | 'amulet'
    | 'ring'
    | 'weapon1'
    | 'weapon2'
    | 'two_handed';
  subtype?: 'heal' | 'dmg_fire' | 'dmg_ice';
  power?: number;
  icon: string;
  rarity: Rarity;
  lvl: number;
  gearLvl?: number;
  price: number;
  inShop: boolean;
  dropOnly?: boolean;
  allowedClasses?: ClassId[];
  desc?: string;
  stats: ItemStats;
  setId?: 'templar' | 'bloodied' | 'void' | 'storm';
  imgPool?: string[];
  imageId?: string;
}

export const ITEM_IMG_FOLDER_MAP: Record<string, string> = {
  '90523': 'weapon1',
  '61669': 'weapon1',
  '23564': 'weapon1',
  '35056': 'weapon1',
  '47612': 'weapon1',
  '20152': 'weapon1',
  '33616': 'weapon1',
  '86389': 'weapon1',
  '48635': 'weapon1',
  '19204': 'weapon1',
  '24393': 'weapon1',
  '38388': 'weapon1',
  '40613': 'weapon1',
  '64755': 'chest',
  '60684': 'chest',
  '52995': 'chest',
  '42069': 'chest',
  '24119': 'chest',
  '34215': 'chest',
  '17556': 'chest',
  '50560': 'chest',
  '50113': 'chest',
  '23579': 'chest',
  '65822': 'weapon2',
  shields_v2_33: 'weapon2',
  shields_v2_34: 'weapon2',
  '42540': 'weapon2',
  shields_v2_37: 'weapon2',
  shields_v2_38: 'weapon2',
  shields_v2_39: 'weapon2',
  shields_v2_40: 'weapon2',
  '54873': 'head',
  '61409': 'head',
  '52433': 'head',
  '60697': 'head',
  '41139': 'head',
  '51613': 'boots',
  '25186': 'ring',
  '18824': 'ring',
  '17271': 'belt',
  sword_1: 'weapon1',
  sword_2: 'weapon1',
  sword_3: 'weapon1',
  sword_4: 'weapon1',
  sword_5: 'weapon1',
  sword_6: 'weapon1',
  sword_7: 'weapon1',
  shield_1: 'weapon2',
  shield_2: 'weapon2',
  shield_3: 'weapon2',
  shield_4: 'weapon2',
  shield_5: 'weapon2',
  shield_6: 'weapon2',
  shield_7: 'weapon2',
  chest_1: 'chest',
  chest_2: 'chest',
  chest_3: 'chest',
  chest_4: 'chest',
  chest_5: 'chest',
  chest_6: 'chest',
  chest_7: 'chest',
  chest_8: 'chest',
  chest_9: 'chest',
  head_1: 'head',
  head_2: 'head',
  head_3: 'head',
  head_4: 'head',
  head_5: 'head',
  head_6: 'head',
  head_7: 'head',
  boots_1: 'boots',
  ring_1: 'ring',
  ring_2: 'ring',
  ring_3: 'ring',
  belt_1: 'belt',
  belt_2: 'belt',
  amulet_1: 'amulet',
  two_handed_1: 'two_handed',
  two_handed_2: 'two_handed',
  pot_heal_1: 'consumable',
  pot_heal_2: 'consumable',
  scroll_fire: 'consumable',
  scroll_ice: 'consumable',
};

export const CLASS_AVATARS: Record<ClassId, string> = {
  knight: '/static/knight.png',
  berserk: '/static/berserk.png',
  shadow: '/static/shadow.png',
  ranger: '/static/ranger.png',
};

export const ARENA_BG_URL = '/static/begraund/throne.png';
export const PVE_BG_URL = '/static/begraund/grave.png';
export const COVER_ART_URL = '/static/1784659131417.png';

export interface ClassDefinition {
  id: ClassId;
  name: string;
  icon: string;
  color: string;
  lore: string;
  growth: { str: number; agi: number; end: number; mst: number; luk: number };
  statWeights: Record<string, number>;
  skill: { name: string; desc: string; cd: number };
  bars: { dmg: number; def: number; diff: number };
  armorMult: number;
  critDmgMult: number;
  dodgeMult: number;
}

export const CLASSES: Record<ClassId, ClassDefinition> = {
  knight: {
    id: 'knight',
    name: 'Рыцарь',
    icon: '🛡️',
    color: '#fbbf24',
    lore: 'Танк-Рефлект. Выносливость и Броня усиливают удар Щитом, Шипы и непробиваемость бастиона.',
    growth: { str: 1, agi: 0, end: 1, mst: 1, luk: 0 },
    statWeights: {
      str_dmg: 1.55,
      str_arm: 1.45,
      agi_dodge: 0.25,
      end_hp: 15.5,
      mst_block: 1.2,
      mst_pen: 0.75,
      luk_crit: 0.3,
      luk_drop: 0.12,
    },
    skill: {
      name: 'Эгида Бастиона',
      desc: 'Удар щитом (120% Атаки + 45% Брони) и исцеление 22% от макс. HP.',
      cd: 3,
    },
    bars: { dmg: 68, def: 95, diff: 30 },
    armorMult: 1.24,
    critDmgMult: 1.0,
    dodgeMult: 0.9,
  },
  berserk: {
    id: 'berserk',
    name: 'Берсерк',
    icon: '🪓',
    color: '#ef4444',
    lore: 'Мастер Ярости. Сила дает дополнительное Пробитие Брони (40% от СИЛ), а потерянное здоровье усиливает натиск.',
    growth: { str: 2, agi: 0, end: 1, mst: 0, luk: 0 },
    statWeights: {
      str_dmg: 2.1,
      str_pen: 0.4,
      agi_dodge: 0.4,
      end_hp: 11.8,
      mst_pen: 1.5,
      mst_cdmg: 1.0,
      luk_crit: 0.45,
      luk_drop: 0.12,
    },
    skill: {
      name: 'Яростный Удар',
      desc: 'Сокрушительный удар на 185% урона с гарантированным расколом 2 ед. брони зоны.',
      cd: 3,
    },
    bars: { dmg: 96, def: 55, diff: 50 },
    armorMult: 0.95,
    critDmgMult: 1.12,
    dodgeMult: 1.0,
  },
  shadow: {
    id: 'shadow',
    name: 'Тень',
    icon: '🗡️',
    color: '#a855f7',
    lore: 'Мастер Контратаки и Ядов. Уклонение активирует стремительный ответный выпад и повышает шанс критического удара.',
    growth: { str: 0, agi: 2, end: 0, mst: 1, luk: 0 },
    statWeights: {
      str_dmg: 0.55,
      agi_dmg: 1.85,
      agi_dodge: 0.85,
      end_hp: 10.8,
      mst_cdmg: 1.45,
      mst_pen: 1.1,
      luk_crit: 0.6,
      luk_dodge: 0.35,
      luk_drop: 0.12,
    },
    skill: {
      name: 'Вспышка Тени',
      desc: 'Стремительный удар на 165% урона + покров тени (+25% Уворота и +35% Крита на след. ход).',
      cd: 3,
    },
    bars: { dmg: 92, def: 48, diff: 75 },
    armorMult: 1.0,
    critDmgMult: 1.16,
    dodgeMult: 1.15,
  },
  ranger: {
    id: 'ranger',
    name: 'Следопыт',
    icon: '🏹',
    color: '#10b981',
    lore: 'Снайпер-Охотник. Удача дает высокий шанс Крита в Голову, тактическое уклонение и повышенный шанс редкой добычи.',
    growth: { str: 0, agi: 1, end: 1, mst: 0, luk: 1 },
    statWeights: {
      str_dmg: 0.95,
      agi_dmg: 1.6,
      agi_dodge: 0.55,
      end_hp: 11.4,
      mst_pen: 1.5,
      mst_crit: 0.5,
      luk_crit: 0.55,
      luk_dmg: 0.7,
      luk_drop: 1.6,
    },
    skill: {
      name: 'Выстрел в Сердце',
      desc: 'Снайперский выстрел на 160% урона, раскалывающий шлем врага (-2 ед.) и оглушающий на 1 ход.',
      cd: 3,
    },
    bars: { dmg: 88, def: 58, diff: 60 },
    armorMult: 1.05,
    critDmgMult: 1.12,
    dodgeMult: 1.1,
  },
};

export interface TalentOption {
  id: string;
  n: string;
  d: string;
  role: string;
}

export interface TalentTier {
  lvl: number;
  opts: TalentOption[];
}

export interface SubClassDef {
  id: string;
  branchKey: 'a' | 'b' | 'c' | 'hybrid';
  name: string;
  roleBadge: string;
  icon: string;
  accentColor: string;
  borderClass: string;
  desc: string;
  passiveBonusText: string;
  bonuses: {
    atkPct?: number;
    armorPct?: number;
    hpPct?: number;
    critChance?: number;
    critDmg?: number;
    dodge?: number;
    blockChance?: number;
    armorPenPct?: number;
    lifesteal?: number;
    thorns?: number;
    counter?: number;
    goldExpPct?: number;
  };
  recommendedTalents: string[];
}

export const CLASS_SUBCLASSES: Record<ClassId, SubClassDef[]> = {
  knight: [
    {
      id: 'sub_knight_a',
      branchKey: 'a',
      name: 'Храмовник Эгиды',
      roleBadge: '🛡️ Несокрушимый Танк',
      icon: '🛡️',
      accentColor: '#38bdf8',
      borderClass: 'border-sky-500/50 bg-sky-950/35 text-sky-200',
      desc: 'Живая крепость: каждый успешный блок щитом исцеляет героя, снижает критический урон врагов и укрепляет броню в опасный момент.',
      passiveBonusText: '+16% Брони · +14% Макс. HP · +8% Шанс Блока',
      bonuses: { armorPct: 16, hpPct: 14, blockChance: 8 },
      recommendedTalents: ['k1a', 'k2a', 'k3a', 'k4a', 'k5a'],
    },
    {
      id: 'sub_knight_b',
      branchKey: 'b',
      name: 'Инквизитор Возмездия',
      roleBadge: '⚔️ Боевой Джаггернаут',
      icon: '⚔️',
      accentColor: '#fbbf24',
      borderClass: 'border-amber-500/50 bg-amber-950/35 text-amber-200',
      desc: 'Превращает тяжёлую броню в дополнительную силу удара, а каждый идеальный блок возвращает врагу мощный ответный урон шипами.',
      passiveBonusText: '+15% Атаки · +16% Шипов · +10% Брони',
      bonuses: { atkPct: 15, thorns: 16, armorPct: 10 },
      recommendedTalents: ['k1b', 'k2b', 'k3b', 'k4b', 'k5b'],
    },
    {
      id: 'sub_knight_c',
      branchKey: 'c',
      name: 'Паладин Света',
      roleBadge: '✨ Каратель Боссов',
      icon: '✨',
      accentColor: '#c084fc',
      borderClass: 'border-purple-500/50 bg-purple-950/35 text-purple-200',
      desc: 'Пробивает защиту и блок любого босса, оглушает врагов святым щитом и усиливает исцеление от активного навыка.',
      passiveBonusText: '+18% Пробития Брони · +12% Атаки · +6% Крита',
      bonuses: { armorPenPct: 18, atkPct: 12, critChance: 6 },
      recommendedTalents: ['k1c', 'k2c', 'k3c', 'k4c', 'k5c'],
    },
    {
      id: 'sub_knight_hybrid',
      branchKey: 'hybrid',
      name: 'Страж Короны (Гибрид)',
      roleBadge: '⚖️ Синтез Стали и Света',
      icon: '👑',
      accentColor: '#34d399',
      borderClass: 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200',
      desc: 'Активируется при комбинации талантов из разных веток. Гармонично сочетает крепкую защиту с высоким уроном по боссам.',
      passiveBonusText: '+12% Атаки · +12% Брони · +10% Макс. HP · +6% Блока',
      bonuses: { atkPct: 12, armorPct: 12, hpPct: 10, blockChance: 6 },
      recommendedTalents: ['k1b', 'k2a', 'k3c', 'k4c', 'k5b'],
    },
  ],
  berserk: [
    {
      id: 'sub_berserk_a',
      branchKey: 'a',
      name: 'Жнец Крови',
      roleBadge: '🩸 Бессмертный Вампир',
      icon: '🩸',
      accentColor: '#fb7185',
      borderClass: 'border-rose-500/50 bg-rose-950/35 text-rose-200',
      desc: 'Вытягивает здоровье с каждым ударом, регенерирует силы каждый ход и один раз за бой переживает смертельную атаку.',
      passiveBonusText: '+10% Вампиризма · +16% Макс. HP · +10% Брони',
      bonuses: { lifesteal: 10, hpPct: 16, armorPct: 10 },
      recommendedTalents: ['b1a', 'b2a', 'b3a', 'b4a', 'b5a'],
    },
    {
      id: 'sub_berserk_b',
      branchKey: 'b',
      name: 'Аватар Ярости',
      roleBadge: '🔥 Критический Шторм',
      icon: '🔥',
      accentColor: '#fbbf24',
      borderClass: 'border-amber-500/50 bg-amber-950/35 text-amber-200',
      desc: 'Быстрее набирает боевое Комбо, не теряет серию ударов при ранении и значительно повышает критический урон на низком здоровье.',
      passiveBonusText: '+16% Атаки · +25% Крит. Урона · +6% Крита',
      bonuses: { atkPct: 16, critDmg: 25, critChance: 6 },
      recommendedTalents: ['b1b', 'b2b', 'b3b', 'b4b', 'b5b'],
    },
    {
      id: 'sub_berserk_c',
      branchKey: 'c',
      name: 'Сокрушитель Титанов',
      roleBadge: '🪓 Ломатель Брони',
      icon: '🪓',
      accentColor: '#c084fc',
      borderClass: 'border-purple-500/50 bg-purple-950/35 text-purple-200',
      desc: 'Вдвое быстрее раскалывает броню зон противника и наносит сокрушительный урон по пробитым точкам (0/3).',
      passiveBonusText: '+22% Пробития Брони · +14% Атаки · +15% Крит. Урона',
      bonuses: { armorPenPct: 22, atkPct: 14, critDmg: 15 },
      recommendedTalents: ['b1c', 'b2c', 'b3c', 'b4c', 'b5c'],
    },
    {
      id: 'sub_berserk_hybrid',
      branchKey: 'hybrid',
      name: 'Кровавый Воевода (Гибрид)',
      roleBadge: '⚖️ Ярость и Живучесть',
      icon: '👑',
      accentColor: '#34d399',
      borderClass: 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200',
      desc: 'Активируется при смешении веток. Объединяет стабильный вампиризм, раскол брони и сохранение комбо в затяжных боях.',
      passiveBonusText: '+12% Атаки · +8% Вампиризма · +18% Крит. Урона · +12% Пробития',
      bonuses: { atkPct: 12, lifesteal: 8, critDmg: 18, armorPenPct: 12 },
      recommendedTalents: ['b1a', 'b2b', 'b3c', 'b4b', 'b5a'],
    },
  ],
  shadow: [
    {
      id: 'sub_shadow_a',
      branchKey: 'a',
      name: 'Призрачный Дуэлянт',
      roleBadge: '💨 Мастер Уклонения',
      icon: '💨',
      accentColor: '#38bdf8',
      borderClass: 'border-sky-500/50 bg-sky-950/35 text-sky-200',
      desc: 'Повышает предельный порог уворота до 52%, восстанавливает здоровье при уклонении и мгновенно отвечает острым выпадом.',
      passiveBonusText: '+8% Уворота · +16% Контратаки · +12% Атаки',
      bonuses: { dodge: 8, counter: 16, atkPct: 12 },
      recommendedTalents: ['s1a', 's2a', 's3a', 's4a', 's5a'],
    },
    {
      id: 'sub_shadow_b',
      branchKey: 'b',
      name: 'Ночной Ассасин',
      roleBadge: '🗡️ Смертельный Крит',
      icon: '🗡️',
      accentColor: '#fbbf24',
      borderClass: 'border-amber-500/50 bg-amber-950/35 text-amber-200',
      desc: 'Наносит мощные критические удары с первого хода, обходит блок щитом и добивает ослабленных противников (<30% HP).',
      passiveBonusText: '+10% Крит. Шанса · +25% Крит. Урона · +15% Пробития',
      bonuses: { critChance: 10, critDmg: 25, armorPenPct: 15 },
      recommendedTalents: ['s1b', 's2b', 's3b', 's4b', 's5b'],
    },
    {
      id: 'sub_shadow_c',
      branchKey: 'c',
      name: 'Мастер Чумы',
      roleBadge: '🧪 Алхимик Бездны',
      icon: '🧪',
      accentColor: '#c084fc',
      borderClass: 'border-purple-500/50 bg-purple-950/35 text-purple-200',
      desc: 'Заражает врага до 3 зарядов токсина, который каждый ход истощает здоровье босса, ослабляет его атаку и исцеляет героя.',
      passiveBonusText: '+14% Атаки · +8% Вампиризма · +14% Макс. HP',
      bonuses: { atkPct: 14, lifesteal: 8, hpPct: 14 },
      recommendedTalents: ['s1c', 's2c', 's3c', 's4c', 's5c'],
    },
    {
      id: 'sub_shadow_hybrid',
      branchKey: 'hybrid',
      name: 'Клинок Затмения (Гибрид)',
      roleBadge: '⚖️ Яд, Уворот и Крит',
      icon: '👑',
      accentColor: '#34d399',
      borderClass: 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200',
      desc: 'Активируется при смешении веток. Комбинирует ядовитое истощение боссов с надёжным уклонением и критическими атаками.',
      passiveBonusText: '+12% Атаки · +7% Уворота · +8% Крита · +16% Крит. Урона',
      bonuses: { atkPct: 12, dodge: 7, critChance: 8, critDmg: 16 },
      recommendedTalents: ['s1c', 's2a', 's3b', 's4a', 's5b'],
    },
  ],
  ranger: [
    {
      id: 'sub_ranger_a',
      branchKey: 'a',
      name: 'Снайпер Бездны',
      roleBadge: '🎯 Мастер Хедшотов',
      icon: '🎯',
      accentColor: '#fb7185',
      borderClass: 'border-rose-500/50 bg-rose-950/35 text-rose-200',
      desc: 'Прицельно бьёт в Голову с повышенным шансом крита, пробивает броню критическими стрелами и раскалывает шлем врага навыком.',
      passiveBonusText: '+15% Атаки · +10% Крит. Шанса · +24% Крит. Урона',
      bonuses: { atkPct: 15, critChance: 10, critDmg: 24 },
      recommendedTalents: ['r1a', 'r2a', 'r3a', 'r4a', 'r5a'],
    },
    {
      id: 'sub_ranger_b',
      branchKey: 'b',
      name: 'Охотник за Реликвиями',
      roleBadge: '💎 Магнат Трофеев',
      icon: '💎',
      accentColor: '#fbbf24',
      borderClass: 'border-amber-500/50 bg-amber-950/35 text-amber-200',
      desc: 'Повышает добычу золота в Башне, увеличивает шанс выпадения Реликвий и Алмазов в рейдах, а также даёт шанс двойного трофея.',
      passiveBonusText: '+18% Золота и Опыта · +12% Атаки · +8% Крита',
      bonuses: { goldExpPct: 18, atkPct: 12, critChance: 8 },
      recommendedTalents: ['r1b', 'r2b', 'r3b', 'r4b', 'r5b'],
    },
    {
      id: 'sub_ranger_c',
      branchKey: 'c',
      name: 'Повелитель Вихря',
      roleBadge: '🌪️ Тактический Ловчий',
      icon: '🌪️',
      accentColor: '#38bdf8',
      borderClass: 'border-sky-500/50 bg-sky-950/35 text-sky-200',
      desc: 'Контролирует ход сражения: сковывает врага капканами, откладывает Ультиматум босса на 2 хода и снижает меткость цели.',
      passiveBonusText: '+8% Уворота · +14% Брони · +14% Атаки',
      bonuses: { dodge: 8, armorPct: 14, atkPct: 14 },
      recommendedTalents: ['r1c', 'r2c', 'r3c', 'r4c', 'r5c'],
    },
    {
      id: 'sub_ranger_hybrid',
      branchKey: 'hybrid',
      name: 'Егерь Королевства (Гибрид)',
      roleBadge: '⚖️ Снайпер и Ловчий',
      icon: '👑',
      accentColor: '#34d399',
      borderClass: 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200',
      desc: 'Активируется при смешении веток. Сбалансированное сочетание снайперского урона в голову, контроля боссов и поиска Реликвий.',
      passiveBonusText: '+13% Атаки · +8% Крита · +7% Уворота · +12% Золота',
      bonuses: { atkPct: 13, critChance: 8, dodge: 7, goldExpPct: 12 },
      recommendedTalents: ['r1a', 'r2c', 'r3a', 'r4c', 'r5b'],
    },
  ],
};

export const TALENTS_DATA: Record<ClassId, TalentTier[]> = {
  knight: [
    {
      lvl: 20,
      opts: [
        {
          id: 'k1a',
          n: 'Святой Бастион',
          role: 'Защита',
          d: 'Каждый успешный блок щитом мгновенно восстанавливает 6% от вашего макс. здоровья.',
        },
        {
          id: 'k1b',
          n: 'Шипастый Доспех',
          role: 'Натиск',
          d: 'Добавляет +15% от вашей общей Брони напрямую к силе вашей Атаки.',
        },
        {
          id: 'k1c',
          n: 'Молот Света',
          role: 'Пробитие',
          d: 'Ваши удары пробивают и игнорируют 25% Брони противника.',
        },
      ],
    },
    {
      lvl: 40,
      opts: [
        {
          id: 'k2a',
          n: 'Несокрушимая Крепость',
          role: 'Защита',
          d: 'Увеличивает максимальный запас здоровья героя на +22%.',
        },
        {
          id: 'k2b',
          n: 'Щит Возмездия',
          role: 'Натиск',
          d: 'При успешном блоке щитом возвращает атакующему врагу 30% урона.',
        },
        {
          id: 'k2c',
          n: 'Оглушающий Отпор',
          role: 'Контроль',
          d: 'Успешный блок с шансом 25% оглушает врага на следующий ход.',
        },
      ],
    },
    {
      lvl: 60,
      opts: [
        {
          id: 'k3a',
          n: 'Закалённая Сталь',
          role: 'Защита',
          d: 'Увеличивает итоговую Броню героя от всех источников на +25%.',
        },
        {
          id: 'k3b',
          n: 'Праведный Гнев',
          role: 'Натиск',
          d: 'Постоянно увеличивает весь наносимый вами физический урон на +18%.',
        },
        {
          id: 'k3c',
          n: 'Благословение Света',
          role: 'Исцеление',
          d: 'Навык «Эгида Бастиона» восстанавливает 35% от макс. HP вместо базовых 22%.',
        },
      ],
    },
    {
      lvl: 80,
      opts: [
        {
          id: 'k4a',
          n: 'Адамантовый Шлем',
          role: 'Защита',
          d: 'Снижает входящий урон от всех критических ударов врагов и боссов на 40%.',
        },
        {
          id: 'k4b',
          n: 'Башенный Щит',
          role: 'Натиск',
          d: 'Повышает шанс пассивного Блока на +12% и даёт +18% отражения урона (Шипы).',
        },
        {
          id: 'k4c',
          n: 'Боевое Рвение',
          role: 'Тактика',
          d: 'Сокращает перезарядку активного навыка «Эгида Бастиона» на 1 ход.',
        },
      ],
    },
    {
      lvl: 100,
      opts: [
        {
          id: 'k5a',
          n: 'Второе Дыхание',
          role: 'Защита',
          d: 'Когда здоровье падает ниже 35%, ваша Броня автоматически увеличивается на +40%.',
        },
        {
          id: 'k5b',
          n: 'Зеркало Возмездия',
          role: 'Натиск',
          d: 'Идеальный блок дополнительно отражает во врага +45% урона Шипами.',
        },
        {
          id: 'k5c',
          n: 'Небесная Кара',
          role: 'Пробитие',
          d: 'Ваши атаки пробивают защиту: вражеский блок снижает ваш урон на 35% слабее.',
        },
      ],
    },
  ],
  berserk: [
    {
      lvl: 20,
      opts: [
        {
          id: 'b1a',
          n: 'Жажда Крови',
          role: 'Выживание',
          d: 'Исцеляет героя на 12% от всего нанесённого врагу физического урона.',
        },
        {
          id: 'b1b',
          n: 'Неудержимый Гнев',
          role: 'Крит/Комбо',
          d: 'Каждая успешная атака даёт +2 заряда Комбо вместо 1 (бонус серии до +45% урона).',
        },
        {
          id: 'b1c',
          n: 'Крушитель Доспехов',
          role: 'Раскол',
          d: 'Каждый ваш удар сносит сразу 2 ед. прочности брони атакуемой зоны врага.',
        },
      ],
    },
    {
      lvl: 40,
      opts: [
        {
          id: 'b2a',
          n: 'Шкура Зверя',
          role: 'Выживание',
          d: 'Повышает максимальный запас здоровья Берсерка на +20%.',
        },
        {
          id: 'b2b',
          n: 'Дикая Жестокость',
          role: 'Крит/Комбо',
          d: 'Постоянно увеличивает ваш Критический Урон на +30%.',
        },
        {
          id: 'b2c',
          n: 'Безжалостный Палач',
          role: 'Раскол',
          d: 'Удары по пробитой зоне врага (0/3) наносят на +35% больше урона.',
        },
      ],
    },
    {
      lvl: 60,
      opts: [
        {
          id: 'b3a',
          n: 'Кровь Тролля',
          role: 'Выживание',
          d: 'Автоматически регенерирует +5% от макс. HP в конце каждого боевого хода.',
        },
        {
          id: 'b3b',
          n: 'Боевая Агония',
          role: 'Крит/Комбо',
          d: 'Усиливает бонус урона и крита Берсерка за потерянное здоровье на +40%.',
        },
        {
          id: 'b3c',
          n: 'Тяжёлый Топор',
          role: 'Раскол',
          d: 'Все ваши атаки пробивают и игнорируют 25% Брони противника.',
        },
      ],
    },
    {
      lvl: 80,
      opts: [
        {
          id: 'b4a',
          n: 'Каменная Стойкость',
          role: 'Выживание',
          d: 'Снижает весь входящий по герою урон от атак и Ультиматумов на 18%.',
        },
        {
          id: 'b4b',
          n: 'Боевой Транс',
          role: 'Крит/Комбо',
          d: 'Накопленное Комбо больше не сбрасывается при получении удара от врага.',
        },
        {
          id: 'b4c',
          n: 'Рваные Раны',
          role: 'Раскол',
          d: 'Критический удар мгновенно ломает броню зоны врага (0/3) и даёт +20% урона.',
        },
      ],
    },
    {
      lvl: 100,
      opts: [
        {
          id: 'b5a',
          n: 'Бессмертная Ярость',
          role: 'Выживание',
          d: 'Один раз за бой спасает от гибели (1 HP) и даёт +35% Вампиризма на след. удар.',
        },
        {
          id: 'b5b',
          n: 'Аватар Разрушения',
          role: 'Крит/Комбо',
          d: 'По мере потери здоровья ваш Критический Урон вырастает вплоть до +55%.',
        },
        {
          id: 'b5c',
          n: 'Кровавая Резня',
          role: 'Раскол',
          d: 'Ваши атаки дополнительно пробивают и игнорируют 40% Брони противника.',
        },
      ],
    },
  ],
  shadow: [
    {
      lvl: 20,
      opts: [
        {
          id: 's1a',
          n: 'Шаг Ветра',
          role: 'Уворот',
          d: 'Даёт +6% Уворота и повышает максимальный порог Уворота героя с 45% до 52%.',
        },
        {
          id: 's1b',
          n: 'Удар из Тени',
          role: 'Крит',
          d: 'Атаки по врагу с запасом HP выше 80% получают +35% к шансу Крита и +20% урона.',
        },
        {
          id: 's1c',
          n: 'Яд Бездны',
          role: 'Яд',
          d: 'Атаки отравляют цель, отнимая 5% от здоровья противника каждый ход.',
        },
      ],
    },
    {
      lvl: 40,
      opts: [
        {
          id: 's2a',
          n: 'Покров Ночи',
          role: 'Уворот',
          d: 'Каждое успешное уклонение от удара врага восстанавливает 5% вашего здоровья.',
        },
        {
          id: 's2b',
          n: 'Призрачный Клинок',
          role: 'Крит',
          d: 'Ваши удары обходят защиту, снижая эффективность вражеского блока на 50%.',
        },
        {
          id: 's2c',
          n: 'Кровавая Пиявка',
          role: 'Яд',
          d: 'Обычные удары накладывают яд, а урон от яда исцеляет героя на 35%.',
        },
      ],
    },
    {
      lvl: 60,
      opts: [
        {
          id: 's3a',
          n: 'Молниеносный Рефлекс',
          role: 'Уворот',
          d: 'Постоянно увеличивает шанс Уворота героя на +10%.',
        },
        {
          id: 's3b',
          n: 'Смертельная Точность',
          role: 'Крит',
          d: 'Постоянно увеличивает шанс Критического удара на +14%.',
        },
        {
          id: 's3c',
          n: 'Концентрированный Токсин',
          role: 'Яд',
          d: 'Усиливает ежеходный урон от Яда Бездны по врагам и боссам на +35%.',
        },
      ],
    },
    {
      lvl: 80,
      opts: [
        {
          id: 's4a',
          n: 'Ответный Выпад',
          role: 'Уворот',
          d: 'При каждом уклонении Тень мгновенно контратакует на 55% от своей Атаки.',
        },
        {
          id: 's4b',
          n: 'Мастер Ассасин',
          role: 'Крит',
          d: 'Сокращает перезарядку активного навыка «Вспышка Тени» на 1 ход.',
        },
        {
          id: 's4c',
          n: 'Нейротоксин',
          role: 'Яд',
          d: 'Отравленный враг ослабевает и наносит на 18% меньше урона.',
        },
      ],
    },
    {
      lvl: 100,
      opts: [
        {
          id: 's5a',
          n: 'Призрачный Мираж',
          role: 'Уворот',
          d: 'Шанс Уворота не опускается ниже 28%, а урон от критов врага снижен на 25%.',
        },
        {
          id: 's5b',
          n: 'Приговор Ассасина',
          role: 'Крит',
          d: 'Наносит +45% дополнительного урона по раненым врагам и боссам (<30% HP).',
        },
        {
          id: 's5c',
          n: 'Чумная Эпидемия',
          role: 'Яд',
          d: 'Смертельный яд на враге складывается до 3 зарядов одновременно.',
        },
      ],
    },
  ],
  ranger: [
    {
      lvl: 20,
      opts: [
        {
          id: 'r1a',
          n: 'Глаз Снайпера',
          role: 'Охота',
          d: 'Прицельная атака в Голову получает +20% к шансу Критического удара.',
        },
        {
          id: 'r1b',
          n: 'Золотой Мародёр',
          role: 'Трофеи',
          d: 'Увеличивает количество золота за победы в Башне на +35%.',
        },
        {
          id: 'r1c',
          n: 'Капкан Ловчего',
          role: 'Контроль',
          d: 'Опутывает врага: каждый 4-й ход противник пропускает свою атаку.',
        },
      ],
    },
    {
      lvl: 40,
      opts: [
        {
          id: 'r2a',
          n: 'Пронзающая Стрела',
          role: 'Охота',
          d: 'Ваши критические выстрелы дополнительно игнорируют 40% Брони врага.',
        },
        {
          id: 'r2b',
          n: 'Искатель Древностей',
          role: 'Трофеи',
          d: 'Повышает шанс выпадения редких Реликвий с боссов на +20%.',
        },
        {
          id: 'r2c',
          n: 'Сдерживающая Сеть',
          role: 'Контроль',
          d: 'Откладывает смертельный Ультиматум боссов на 2 хода позже.',
        },
      ],
    },
    {
      lvl: 60,
      opts: [
        {
          id: 'r3a',
          n: 'Тугой Лук',
          role: 'Охота',
          d: 'Постоянно увеличивает весь наносимый урон Следопыта на +18%.',
        },
        {
          id: 'r3b',
          n: 'Охотник за Алмазами',
          role: 'Трофеи',
          d: 'Увеличивает добычу Алмазов (💎) за победы над Мировыми Боссами на +35%.',
        },
        {
          id: 'r3c',
          n: 'Лесное Проворство',
          role: 'Контроль',
          d: 'Постоянно повышает шанс Уворота героя на +10%.',
        },
      ],
    },
    {
      lvl: 80,
      opts: [
        {
          id: 'r4a',
          n: 'Смертельный Хедшот',
          role: 'Охота',
          d: 'Выстрелы в Голову наносят на +35% больше Критического Урона.',
        },
        {
          id: 'r4b',
          n: 'Гильдия Купцов',
          role: 'Трофеи',
          d: 'Снижает цены на все товары, снаряжение и зелья в Лавке Торговца на 20%.',
        },
        {
          id: 'r4c',
          n: 'Подавляющий Огонь',
          role: 'Контроль',
          d: 'Ослабляет всех Боссов и Элиту: их атаки наносят вам на 15% меньше урона.',
        },
      ],
    },
    {
      lvl: 100,
      opts: [
        {
          id: 'r5a',
          n: 'Соколиная Меткость',
          role: 'Охота',
          d: 'Навык «Выстрел в Сердце» срезает 25% брони врага и сразу ломает его шлем (0/3).',
        },
        {
          id: 'r5b',
          n: 'Королевский Клад',
          role: 'Трофеи',
          d: 'При победе над боссом даёт 25% шанс получить дополнительный предмет экипировки.',
        },
        {
          id: 'r5c',
          n: 'Ослепляющая Вспышка',
          role: 'Контроль',
          d: 'Слепящие стрелы снижают меткость врага: +14% шанс промаха противника.',
        },
      ],
    },
  ],
};

export const SETS_DB = {
  templar: {
    name: 'Твердыня Храмовника',
    p2: '+20% Брони, лимит Блока повышен до 58%',
    p4: 'Идеальный блок лечит 8% макс. HP и возвращает врагу +30% урона Шипами.',
  },
  bloodied: {
    name: 'Кровавый Оскал',
    p2: '+30% Крит. Урона, +18% Макс. HP',
    p4: 'Жажда Крови: бонус урона от ранений +35%. 1 раз за бой спасает от гибели (1 HP) и даёт +35% Вампиризма.',
  },
  void: {
    name: 'Шёпот Пустоты',
    p2: '+10% Уворота, лимит Уворота повышен до 55%',
    p4: 'Фантом: уворот отравляет врага Ядом Бездны, а следующий удар получает +35% Пробития Брони.',
  },
  storm: {
    name: 'Глаз Бури',
    p2: '+25% к Удаче (УДЧ) и +10% Шанса Крита',
    p4: 'Снайпер: выстрел в Голову даёт +45% Крит. Урона и 25% шанс оглушить врага на 1 ход.',
  },
};

export const INITIAL_ITEMS_DB: Record<string, GameItem> = {
  pot_heal_1: {
    id: 'pot_heal_1',
    name: 'Малое Зелье Здоровья',
    type: 'consumable',
    subtype: 'heal',
    power: 100,
    icon: '🧪',
    rarity: 'rare',
    lvl: 1,
    price: 80,
    inShop: true,
    desc: 'Восстанавливает 100 HP прямо во время боя.',
    stats: {},
    imageId: 'pot_heal_1',
    imgPool: ['pot_heal_1', '39595', '40824'],
  },
  pot_heal_2: {
    id: 'pot_heal_2',
    name: 'Великое Зелье',
    type: 'consumable',
    subtype: 'heal',
    power: 250,
    icon: '🏺',
    rarity: 'epic',
    lvl: 1,
    price: 250,
    inShop: true,
    desc: 'Восстанавливает 250 HP в критический момент.',
    stats: {},
    imageId: 'pot_heal_2',
    imgPool: ['pot_heal_2', '41490', '44778'],
  },
  scroll_fire: {
    id: 'scroll_fire',
    name: 'Свиток Метеорита',
    type: 'consumable',
    subtype: 'dmg_fire',
    power: 150,
    icon: '📜',
    rarity: 'epic',
    lvl: 1,
    price: 150,
    inShop: true,
    desc: 'Наносит 150 огненного урона с учетом резистов врага.',
    stats: {},
    imageId: 'scroll_fire',
    imgPool: ['scroll_fire', '48186', '49271'],
  },
  scroll_ice: {
    id: 'scroll_ice',
    name: 'Свиток Бурана',
    type: 'consumable',
    subtype: 'dmg_ice',
    power: 150,
    icon: '❄️',
    rarity: 'epic',
    lvl: 1,
    price: 150,
    inShop: true,
    desc: 'Наносит 150 ледяного урона с учетом резистов врага.',
    stats: {},
    imageId: 'scroll_ice',
    imgPool: ['scroll_ice', '55316', '61738'],
  },
  base_sword: {
    id: 'base_sword',
    name: 'Клинок Бастиона',
    type: 'weapon1',
    icon: '⚔️',
    rarity: 'common',
    lvl: 1,
    price: 90,
    inShop: true,
    allowedClasses: ['knight', 'berserk'],
    desc: 'Тяжелый стальной меч для ближнего боя.',
    stats: { atk: 8, str: 2 },
    imageId: 'sword_1',
    imgPool: [
      'sword_1',
      'sword_2',
      'sword_3',
      'sword_4',
      'sword_5',
      'sword_6',
      'sword_7',
      '90523',
      '61669',
      '23564',
      '35056',
      '47612',
      '20152',
      '33616',
    ],
  },
  base_dagger: {
    id: 'base_dagger',
    name: 'Теневой Кинжал',
    type: 'weapon1',
    icon: '🗡️',
    rarity: 'common',
    lvl: 1,
    price: 85,
    inShop: true,
    allowedClasses: ['shadow', 'ranger'],
    desc: 'Острый клинок для быстрых критических выпадов.',
    stats: { atk: 7, agi: 2, critChance: 4 },
    imageId: '86389',
    imgPool: ['86389', '48635', 'sword_5', 'sword_6'],
  },
  base_chest: {
    id: 'base_chest',
    name: 'Кираса Гладиатора',
    type: 'chest',
    icon: '👕',
    rarity: 'common',
    lvl: 1,
    price: 110,
    inShop: true,
    desc: 'Кованый нагрудник арены.',
    stats: { armor: 12, end: 2 },
    imageId: 'chest_1',
    imgPool: [
      'chest_1',
      'chest_2',
      'chest_3',
      'chest_4',
      'chest_5',
      'chest_6',
      'chest_7',
      'chest_8',
      'chest_9',
      '64755',
      '60684',
      '52995',
      '42069',
      '24119',
      '34215',
      '17556',
      '50560',
      '50113',
      '23579',
    ],
  },
  base_shield: {
    id: 'base_shield',
    name: 'Щит Львиного Сердца',
    type: 'weapon2',
    icon: '🛡️',
    rarity: 'rare',
    lvl: 1,
    price: 140,
    inShop: true,
    allowedClasses: ['knight'],
    desc: 'Повышает броню и шанс идеального блока.',
    stats: { armor: 14, blockChance: 8, thorns: 5 },
    imageId: 'shield_1',
    imgPool: [
      'shield_1',
      'shield_2',
      'shield_3',
      'shield_4',
      'shield_5',
      'shield_6',
      'shield_7',
      '65822',
      'shields_v2_33',
      'shields_v2_34',
      '42540',
      'shields_v2_37',
      'shields_v2_38',
      'shields_v2_39',
      'shields_v2_40',
    ],
  },
  base_head: {
    id: 'base_head',
    name: 'Шлем Центуриона',
    type: 'head',
    icon: '🪖',
    rarity: 'common',
    lvl: 1,
    price: 95,
    inShop: true,
    desc: 'Защищает голову от критических попаданий.',
    stats: { armor: 8, end: 1 },
    imageId: 'head_1',
    imgPool: [
      'head_1',
      'head_2',
      'head_3',
      'head_4',
      'head_5',
      'head_6',
      'head_7',
      '54873',
      '61409',
      '52433',
      '60697',
      '41139',
    ],
  },
  base_boots: {
    id: 'base_boots',
    name: 'Поножи Странника',
    type: 'boots',
    icon: '👢',
    rarity: 'common',
    lvl: 1,
    price: 75,
    inShop: true,
    desc: 'Укрепленные сапоги с бонусом к увороту.',
    stats: { armor: 6, dodgeChance: 3 },
    imageId: 'boots_1',
    imgPool: ['boots_1', '51613'],
  },
  base_ring: {
    id: 'base_ring',
    name: 'Перстень Фортуны',
    type: 'ring',
    icon: '💍',
    rarity: 'rare',
    lvl: 1,
    price: 160,
    inShop: true,
    desc: 'Древнее кольцо с рунами удачи.',
    stats: { luk: 4, critChance: 5 },
    imageId: 'ring_1',
    imgPool: ['ring_1', 'ring_2', 'ring_3', '25186', '18824'],
  },
  base_belt: {
    id: 'base_belt',
    name: 'Воинский Пояс',
    type: 'belt',
    icon: '➰',
    rarity: 'common',
    lvl: 1,
    price: 85,
    inShop: true,
    desc: 'Широкий кожаный пояс с металлическими пластинами.',
    stats: { end: 3, armor: 4 },
    imageId: 'belt_1',
    imgPool: ['belt_1', 'belt_2', '17271'],
  },
  base_amulet: {
    id: 'base_amulet',
    name: 'Амулет Крови',
    type: 'amulet',
    icon: '📿',
    rarity: 'epic',
    lvl: 1,
    gearLvl: 1,
    price: 290,
    inShop: true,
    desc: 'Дарует вампиризм и сопротивление тьме.',
    stats: { lifesteal: 8, str: 3, res_dark: 15 },
    imageId: 'amulet_1',
    imgPool: ['amulet_1'],
  },
  base_greatsword: {
    id: 'base_greatsword',
    name: 'Двуручный Клеймор Титана',
    type: 'two_handed',
    icon: '🗡️',
    rarity: 'epic',
    lvl: 1,
    gearLvl: 1,
    price: 320,
    inShop: true,
    allowedClasses: ['berserk', 'knight'],
    desc: 'Колоссальный двуручный клинок с высоким пробитием брони и критическим уроном.',
    stats: { atk: 16, str: 5, armorPen: 8, critDmg: 25 },
    imageId: 'two_handed_1',
    imgPool: ['two_handed_1', 'two_handed_2', '90523', '35056'],
  },
  base_bow: {
    id: 'base_bow',
    name: 'Клинок-Лук Буревестника',
    type: 'weapon1',
    icon: '🏹',
    rarity: 'rare',
    lvl: 1,
    gearLvl: 1,
    price: 210,
    inShop: true,
    allowedClasses: ['ranger', 'shadow'],
    desc: 'Легкое оружие снайпера с повышенным шансом критического удара.',
    stats: { atk: 11, agi: 4, luk: 3, critChance: 7 },
    imageId: '33616',
    imgPool: ['33616', '20152', '47612', '86389'],
  },
};

export interface GameStageDef {
  id: 1 | 2 | 3;
  name: string;
  subtitle: string;
  floorRange: string;
  minFloor: number;
  maxFloor: number;
  recLevel: string;
  badgeColor: string;
  borderColor: string;
  hpScale: number;
  atkScale: number;
  goldScale: number;
  expScale: number;
  relicBonusChance: number;
  maxForgeSafe: number;
  features: string[];
}

export const GAME_STAGES: GameStageDef[] = [
  {
    id: 1,
    name: 'Стадия I: Смертные Катакомбы',
    subtitle: 'Формирование билда и базовой экипировки',
    floorRange: 'Этажи 1–30',
    minFloor: 1,
    maxFloor: 30,
    recLevel: 'Ур. 1–35',
    badgeColor: 'text-emerald-300 bg-emerald-950/90 border-emerald-500/40',
    borderColor: 'border-emerald-500/40',
    hpScale: 1.0,
    atkScale: 1.0,
    goldScale: 1.0,
    expScale: 1.0,
    relicBonusChance: 0,
    maxForgeSafe: 10,
    features: [
      'Классический тактический бой по 3 зонам (прочность брони 3 ед.)',
      'Безопасная закалка снаряжения в Кузнице до +10 (100% шанс)',
      'Открытие первых 2 тиров Талантов и базовых Эпических предметов',
    ],
  },
  {
    id: 2,
    name: 'Стадия II: Пекло Титанов',
    subtitle: 'Стихийные мутации врагов и охота за Сетами',
    floorRange: 'Этажи 31–70',
    minFloor: 31,
    maxFloor: 70,
    recLevel: 'Ур. 36–75',
    badgeColor: 'text-amber-300 bg-amber-950/90 border-amber-500/50',
    borderColor: 'border-amber-500/50',
    hpScale: 1.85,
    atkScale: 1.55,
    goldScale: 2.2,
    expScale: 1.9,
    relicBonusChance: 8,
    maxForgeSafe: 15,
    features: [
      'Новые монстры Пекла (B_11–B_20) со случайными Боевыми Мутациями',
      'Враги получают стихийные щиты, вампиризм или раскол брони',
      'Мастер-Закалка +11..+15 с системой накопления Гаранта (Pity)',
    ],
  },
  {
    id: 3,
    name: 'Стадия III: Бездна Древних',
    subtitle: 'Хай-энд контент: Перековка Чар, Мифический Рейд и Вознесение ★',
    floorRange: 'Этажи 71–100+ (Вознесение ★)',
    minFloor: 71,
    maxFloor: 999,
    recLevel: 'Ур. 76–100+',
    badgeColor: 'text-rose-300 bg-rose-950/90 border-rose-500/60',
    borderColor: 'border-rose-500/60',
    hpScale: 3.2,
    atkScale: 2.4,
    goldScale: 4.5,
    expScale: 3.5,
    relicBonusChance: 22,
    maxForgeSafe: 20,
    features: [
      'Двойные Мутации Бездны и повышенный шанс дропа Древних Реликвий (+22%)',
      'Перековка Аффиксов (Reroll статов) в Кузнице для сборки God-Roll билдов',
      'Система Вознесения Башни (★1–★10): вечный прогресс с +25% статов за ранг',
    ],
  },
];

export interface EnemyMutatorDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  colorClass: string;
  minStage: 2 | 3;
}

export const ENEMY_MUTATORS: EnemyMutatorDef[] = [
  {
    id: 'flame_shell',
    name: 'Пламенный Панцирь',
    icon: '🔥',
    desc: 'Атакует Огнём и имеет 70% рез. к Огню, но уязвим ко Льду (-40% рез.)',
    colorClass: 'text-orange-300 border-orange-500/50 bg-orange-950/80',
    minStage: 2,
  },
  {
    id: 'frost_armor',
    name: 'Вечная Мерзлота',
    icon: '❄️',
    desc: '+40% Брони и 70% рез. ко Льду, но уязвим к Огню (-40% рез.)',
    colorClass: 'text-sky-300 border-sky-500/50 bg-sky-950/80',
    minStage: 2,
  },
  {
    id: 'blood_harvest',
    name: 'Кровавая Жатва',
    icon: '🩸',
    desc: 'Исцеляется на 35% от нанесённого урона, если вы не угадали зону блока',
    colorClass: 'text-rose-300 border-rose-500/50 bg-rose-950/80',
    minStage: 2,
  },
  {
    id: 'armor_breaker',
    name: 'Раскол Бастиона',
    icon: '⚡',
    desc: 'Игнорирует 35% вашей брони и разрушает 2 ед. прочности зоны при крите',
    colorClass: 'text-amber-300 border-amber-500/50 bg-amber-950/80',
    minStage: 2,
  },
  {
    id: 'void_curse',
    name: 'Покров Бездны',
    icon: '🌑',
    desc: '+18% Уворота и урон Тьмой, но уязвим к Свету (-50% рез.)',
    colorClass: 'text-purple-300 border-purple-500/50 bg-purple-950/80',
    minStage: 3,
  },
  {
    id: 'titan_fury',
    name: 'Гнев Древних',
    icon: '👑',
    desc: '+30% HP и +25% Крит. шанса. Двойная награда золотом и опытом',
    colorClass: 'text-yellow-200 border-yellow-400/60 bg-yellow-950/80',
    minStage: 3,
  },
];

export function getStageForFloor(floor: number): GameStageDef {
  if (floor >= 71) return GAME_STAGES[2];
  if (floor >= 31) return GAME_STAGES[1];
  return GAME_STAGES[0];
}

export const NORMAL_MOBS = [
  // Stage I Mobs (Floors 1-30: B_1 .. B_10)
  { id: 1, name: 'Падший Гвардеец', icon: '⚔️', themeColor: '#94a3b8' },
  { id: 2, name: 'Пепельный Змей', icon: '🐍', themeColor: '#10b981' },
  { id: 3, name: 'Болотный Исполин', icon: '🐸', themeColor: '#84cc16' },
  { id: 4, name: 'Кентавр Разлома', icon: '🐎', themeColor: '#d97706' },
  { id: 5, name: 'Чёрный Воин', icon: '🛡️', themeColor: '#64748b' },
  { id: 6, name: 'Призрачный Единорог', icon: '🦄', themeColor: '#a855f7' },
  { id: 7, name: 'Кровавый Палач', icon: '🪓', themeColor: '#ef4444' },
  { id: 8, name: 'Огненный Ифрит', icon: '🔥', themeColor: '#f97316' },
  { id: 9, name: 'Минотавр Лабиринта', icon: '🐂', themeColor: '#b45309' },
  { id: 10, name: 'Глубинный Червь', icon: '🪱', themeColor: '#ec4899' },
  // Stage II & III High-Content Mobs (Floors 31-100+: B_11 .. B_20)
  { id: 11, name: 'Инквизитор Пекла', icon: '🩸', themeColor: '#f43f5e' },
  { id: 12, name: 'Пожиратель Душ', icon: '👻', themeColor: '#a855f7' },
  { id: 13, name: 'Костяной Жнец', icon: '☠️', themeColor: '#cbd5e1' },
  { id: 14, name: 'Химера Бездны', icon: '🦁', themeColor: '#f59e0b' },
  { id: 15, name: 'Лавовый Колосс', icon: '🌋', themeColor: '#ea580c' },
  { id: 16, name: 'Тёмный Серафим', icon: '🪽', themeColor: '#c084fc' },
  { id: 17, name: 'Пепельная Виверна', icon: '🐉', themeColor: '#ef4444' },
  { id: 18, name: 'Страж Монолита', icon: '🗿', themeColor: '#38bdf8' },
  { id: 19, name: 'Кровавый Арахнид', icon: '🕷️', themeColor: '#e11d48' },
  { id: 20, name: 'Вестник Апокалипсиса', icon: '⚔️', themeColor: '#fbbf24' },
];

export const BOSSES: Record<number, { id: number; name: string; icon: string; themeColor: string }> = {
  10: { id: 21, name: 'Владыка Теней', icon: '🌑', themeColor: '#a855f7' },
  20: { id: 22, name: 'Всевидящее Око', icon: '👁️', themeColor: '#38bdf8' },
  30: { id: 23, name: 'Проклятый Мимик (Страж Стадии I)', icon: '🧰', themeColor: '#f59e0b' },
  40: { id: 24, name: 'Буревестник Смерч', icon: '🌪️', themeColor: '#60a5fa' },
  50: { id: 25, name: 'Древний Терраск', icon: '🦖', themeColor: '#10b981' },
  60: { id: 26, name: 'Ледяной Вендиго', icon: '🦌', themeColor: '#38bdf8' },
  70: { id: 27, name: 'Монолитный Голем (Страж Стадии II)', icon: '🗿', themeColor: '#94a3b8' },
  80: { id: 28, name: 'Тысячеглавая Гидра', icon: '🐉', themeColor: '#22c55e' },
  90: { id: 29, name: 'Архонт-Механоид', icon: '⚙️', themeColor: '#eab308' },
  100: { id: 30, name: 'Владычица Бездны (Финал Витка)', icon: '👑', themeColor: '#ec4899' },
};

export interface RaidBossDef {
  id: string;
  name: string;
  imgId: number;
  icon: string;
  themeColor: string;
  diff: string;
  minStage?: number;
  desc: string;
  hpMult: number;
  atkMult: number;
  armMult: number;
  gemReward: number;
  dmg_fire?: number;
  dmg_dark?: number;
  res_fire?: number;
  res_ice?: number;
  res_dark?: number;
  res_holy?: number;
}

export const RAID_BOSSES: RaidBossDef[] = [
  {
    id: 'raid_1',
    name: 'Костяной Голем',
    imgId: 27,
    icon: '💀',
    themeColor: '#94a3b8',
    diff: 'Стадия I • Легкий',
    minStage: 1,
    desc: 'Гарант: Эпический сет. Уязвим к магии Льда (-20% рез.).',
    hpMult: 3.2,
    atkMult: 1.25,
    armMult: 1.1,
    gemReward: 2,
    res_fire: 50,
    res_ice: -20,
  },
  {
    id: 'raid_2',
    name: 'Архилич Тьмы',
    imgId: 21,
    icon: '🔮',
    themeColor: '#a855f7',
    diff: 'Стадия II • Средний',
    minStage: 2,
    desc: 'Гарант: Легендарный сет. Бьёт Тьмой, уязвим к Свету (-50% рез.).',
    hpMult: 5.5,
    atkMult: 1.9,
    armMult: 1.6,
    gemReward: 5,
    dmg_dark: 35,
    res_dark: 80,
    res_holy: -50,
  },
  {
    id: 'raid_3',
    name: 'Древний Дракон',
    imgId: 17,
    icon: '🐉',
    themeColor: '#ef4444',
    diff: 'Стадия II • Хардкор',
    minStage: 2,
    desc: 'Гарант: Реликтовый сет. Испепеляет Огнём, уязвим ко Льду (-50% рез.).',
    hpMult: 8.5,
    atkMult: 2.6,
    armMult: 2.2,
    gemReward: 10,
    dmg_fire: 55,
    res_fire: 80,
    res_ice: -50,
  },
  {
    id: 'raid_4',
    name: 'Титан Бездны Кха’Зир',
    imgId: 30,
    icon: '👑',
    themeColor: '#f43f5e',
    diff: 'Стадия III • Мифический',
    minStage: 3,
    desc: 'Хай-Контент (Ур. 50+): Гарантирован Древний Реликтовый Сет (+5 ур. предмета) и +25 💎.',
    hpMult: 13.5,
    atkMult: 3.4,
    armMult: 2.8,
    gemReward: 25,
    dmg_fire: 45,
    dmg_dark: 45,
    res_fire: 60,
    res_dark: 60,
    res_holy: -40,
  },
];

export const DAILY_QUESTS: Record<
  string,
  { name: string; desc: string; target: number; rewardGems: number }
> = {
  kill_mobs: {
    name: 'Охотник на монстров',
    desc: 'Победите 10 обычных или элитных врагов в Башне.',
    target: 10,
    rewardGems: 2,
  },
  forge_upg: {
    name: 'Мастер-кузнец',
    desc: 'Улучшите любой предмет экипировки в кузнице 3 раза.',
    target: 3,
    rewardGems: 2,
  },
  boss_dmg: {
    name: 'Убийца гигантов',
    desc: 'Нанесите 2000 урона Мировым Боссам в Рейдах.',
    target: 2000,
    rewardGems: 3,
  },
};

export interface BossEventDef {
  id: string;
  title: string;
  desc: string;
  buffText: string;
  debuffText: string;
}

export const BOSS_EVENTS: BossEventDef[] = [
  {
    id: 'blood_pact',
    title: 'Кровавый Контракт',
    desc: 'Усиление атаки ценой запаса здоровья. Действует на всех этажах до поражения.',
    buffText: '+25% Урона',
    debuffText: '-20% Макс. Здоровья',
  },
  {
    id: 'iron_will',
    title: 'Железная Воля',
    desc: 'Тяжёлые зачарованные латы укрепляют защиту, но замедляют замах оружия.',
    buffText: '+30% Брони',
    debuffText: '-15% Урона',
  },
  {
    id: 'shadow_step',
    title: 'Шёпот Тени',
    desc: 'Повышенная манёвренность и точность ударов в обмен на ослабление доспехов.',
    buffText: '+12% Уворота и +15% Крита',
    debuffText: '-25% Брони',
  },
  {
    id: 'berserker_rage',
    title: 'Ярость Гладиатора',
    desc: 'Агрессивная боевая стойка: мощный прирост урона за счёт раскрытия защиты.',
    buffText: '+40% Урона',
    debuffText: '-45% Брони',
  },
];

export interface LeaderboardEntry {
  id: string;
  name: string;
  cls: ClassId;
  level: number;
  rating: number;
  maxFloor: number;
  gold: number;
  fights: number;
}

export const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'p1', name: 'Nagibator99', cls: 'berserk', level: 84, rating: 4520, maxFloor: 92, gold: 485000, fights: 612 },
  { id: 'p2', name: 'JohnWick', cls: 'shadow', level: 79, rating: 3810, maxFloor: 85, gold: 312000, fights: 504 },
  { id: 'p3', name: 'Paladinus', cls: 'knight', level: 75, rating: 3100, maxFloor: 80, gold: 294000, fights: 438 },
  { id: 'p4', name: 'Sylvanas', cls: 'ranger', level: 68, rating: 2790, maxFloor: 74, gold: 520000, fights: 389 },
  { id: 'p5', name: 'ArthasMenethil', cls: 'knight', level: 61, rating: 2450, maxFloor: 66, gold: 185000, fights: 310 },
  { id: 'p6', name: 'GutsBerserker', cls: 'berserk', level: 55, rating: 2120, maxFloor: 59, gold: 142000, fights: 265 },
  { id: 'p7', name: 'ShadowFiend', cls: 'shadow', level: 48, rating: 1890, maxFloor: 51, gold: 118000, fights: 214 },
];

export const PREMIUM_PACKS = [
  { id: 'pack_1', gems: 25, stars: 50, bonusGold: 5000, title: 'Горсть Алмазов', badge: 'Старт' },
  { id: 'pack_2', gems: 80, stars: 150, bonusGold: 20000, title: 'Сундук Гладиатора', badge: '+15% Бонус' },
  { id: 'pack_3', gems: 250, stars: 400, bonusGold: 75000, title: 'Сокровищница Колизея', badge: 'Хит Арены' },
];

export const REPO_ARCHITECTURE_FILES = [
  {
    name: 'bot.py',
    tech: 'Python • pyTelegramBotAPI • Flask • SQLite',
    lines: 181,
    summary:
      'Точка входа Telegram-бота (@start с баннером Арены и WebApp-кнопкой) + встроенный Flask-сервер с SQLite таблицей users и эндпоинтом /api/create-invoice для оплаты в Telegram Stars (XTR).',
    endpoints: ['GET /', 'POST /api/save', 'GET /api/load/<user_id>', 'GET /api/leaderboard', 'GET /api/pvp_opponent/<level>', 'POST /api/create-invoice'],
  },
  {
    name: 'main.py',
    tech: 'Python • FastAPI • Uvicorn • Pydantic',
    lines: 162,
    summary:
      'Альтернативный асинхронный FastAPI-бэкенд с CORS, раздачей статики /static, валидацией сохранения героя через Pydantic UserData и интеграцией Telegram Stars.',
    endpoints: ['POST /api/save', 'GET /api/load/{user_id}', 'GET /api/leaderboard', 'GET /api/pvp_opponent/{level}', 'POST /api/create-invoice'],
  },
  {
    name: 'index.html',
    tech: 'HTML5 • Telegram WebApp SDK • Lottie',
    lines: 277,
    summary:
      'Разметка 11 игровых экранов (Герой, Таланты, PvE Бой, Мировые Боссы, Колизей PvP, Кузница, Лавка, Академия Классов, Квесты, Зал Славы, Братство) и 3 модальных окон.',
    endpoints: ['11 экранов навигации', 'Модалка Победы и Лута', 'Инспектор Предмета', 'Профиль Игрока'],
  },
  {
    name: 'static/game.js',
    tech: 'Vanilla JS • Web Audio API • CloudStorage',
    lines: 944,
    summary:
      'Ядро RPG-механики: 4 класса, 60 талантов (5 тиров), 4 рейдовых сета, процедурная генерация предметов с 20 вторичными/стихийными статами, пошаговый бой по 3 зонам (Голова/Торс/Ноги) с прочностью брони и алтарями проклятий.',
    endpoints: ['calcDmg()', 'executeTurn()', 'createDynamicItem()', 'upgradeItem()', 'useClassSkill()'],
  },
];

// ============================================================================
// CO-OP CLAN & CLAN BOSS SIEGE DATA (BENCHMARKED AGAINST RAID / AFK ARENA / BK)
// ============================================================================

export interface ClanMemberEntry {
  id: string;
  name: string;
  cls: ClassId;
  level: number;
  role: 'Глава Ордена' | 'Маршал' | 'Ветеран' | 'Гладиатор';
  damageDealt: number;
  donatedGold: number;
  lastActive: number;
}

export interface ClanChronicleEntry {
  id: string;
  author: string;
  text: string;
  type: 'boss' | 'donate' | 'chat' | 'system';
  timestamp: number;
}

export interface ClanBossDef {
  id: 'cb_1' | 'cb_2' | 'cb_3';
  name: string;
  subtitle: string;
  imgId: number;
  icon: string;
  themeColor: string;
  stageTier: 1 | 2 | 3;
  maxHp: number;
  atkMult: number;
  armMult: number;
  sealsReward: number;
  gemReward: number;
  mechanicTitle: string;
  mechanicDesc: string;
  synergyTip: string;
  dmg_fire?: number;
  dmg_dark?: number;
  res_fire?: number;
  res_ice?: number;
  res_dark?: number;
  res_holy?: number;
}

export type FactionId = 'alliance' | 'dark';
export type ClanDoctrineId = 'vanguard' | 'bastion' | 'fortune';
export type ClanCrestId =
  | 'crest_crimson'
  | 'crest_golden'
  | 'crest_void'
  | 'crest_dragon'
  | 'crest_executioner'
  | 'crest_phoenix';

export interface FactionDef {
  id: FactionId;
  name: string;
  shortName: string;
  title: string;
  motto: string;
  lore: string;
  accentHex: string;
  badgeClass: string;
  bannerGradient: string;
  artImage: string;
  passiveTitle: string;
  passiveDesc: string;
  raidSynergyDesc: string;
  bonuses: {
    atkPct: number;
    armorPct: number;
    hpPct: number;
    critChance: number;
    critDmg: number;
    lifesteal: number;
    dmgHoly: number;
    dmgDark: number;
    resDark: number;
    resHoly: number;
    raidDmgPct: number;
    goldExpPct: number;
    sealsBonusPct: number;
  };
  classSynergies: Record<ClassId, { title: string; bonusDesc: string }>;
}

export const FACTIONS: Record<FactionId, FactionDef> = {
  alliance: {
    id: 'alliance',
    name: 'Альянс Вечного Света',
    shortName: 'Альянс Света',
    title: 'Хранители Золотой Цитадели',
    motto: 'Священный щит не дрогнет перед тьмой Бездны!',
    lore: 'Объединённые ордены паладинов, снайперов Рассвета и стражей Башни. Делают ставку на несокрушимую защиту, святое возмездие, исцеление в бою и командные барьеры в совместных рейдах.',
    accentHex: '#fbbf24',
    badgeClass: 'bg-amber-950/85 border-amber-400/70 text-amber-200',
    bannerGradient: 'from-amber-950/90 via-zinc-950 to-sky-950/75',
    artImage: '/static/items/weapon2/shields_v2_40.png',
    passiveTitle: 'Благословение Небесной Эгиды',
    passiveDesc:
      '+12% Брони, +10% Макс. HP, +20 Святого Урона, +25% Сопр. Тьме. Каждый Блок или Контратака лечит +4% HP и бьёт врага Святым светом.',
    raidSynergyDesc:
      '+20% урона по Боссам Бездны в Совместных Рейдах и +15% Печатей Чести (🎖️) за каждый штурм.',
    bonuses: {
      atkPct: 6,
      armorPct: 12,
      hpPct: 10,
      critChance: 4,
      critDmg: 10,
      lifesteal: 3,
      dmgHoly: 20,
      dmgDark: 0,
      resDark: 25,
      resHoly: 15,
      raidDmgPct: 20,
      goldExpPct: 10,
      sealsBonusPct: 15,
    },
    classSynergies: {
      knight: {
        title: 'Верховный Паладин Света',
        bonusDesc: 'Шипы и Эгида Бастиона наносят +30% Святого урона и дополнительно лечат в блоке.',
      },
      berserk: {
        title: 'Инквизитор Солнечного Гнева',
        bonusDesc: 'Повышенный запас HP (+10%) и Брони позволяет безопасно держать максимальную Ярость.',
      },
      shadow: {
        title: 'Клинок Священного Суда',
        bonusDesc: 'Контратаки после уворота обжигают врага Святым светом и восстанавливают здоровье.',
      },
      ranger: {
        title: 'Снайпер Золотой Зари',
        bonusDesc: 'Выстрелы в Голову получают +20 Святого урона и повышенный шанс трофеев Альянса.',
      },
    },
  },
  dark: {
    id: 'dark',
    name: 'Тёмный Ковенант Бездны',
    shortName: 'Тёмная Сторона',
    title: 'Владыки Пепельного Разлома',
    motto: 'Кровь врагов напишет нашу хронику на руинах Света!',
    lore: 'Братство жнецов, берсерков Крови и ассасинов Пустоты. Отвергли защиту ради сокрушительного критического урона, проклятий Тьмы, вампиризма и раскола брони боссов.',
    accentHex: '#e11d48',
    badgeClass: 'bg-rose-950/85 border-rose-500/70 text-rose-200',
    bannerGradient: 'from-rose-950/90 via-zinc-950 to-purple-950/80',
    artImage: '/static/items/two_handed/two_handed_2.png',
    passiveTitle: 'Пакт Кровавой Жатвы',
    passiveDesc:
      '+14% Атаки, +8% Шанс Крита, +22% Крит. Урона, +8% Вампиризма и +24 Урона Тьмой. Криты и удары по пробитой зоне (0/3) похищают +6% HP.',
    raidSynergyDesc:
      '+20% урона по Титанам в Совместных Рейдах и +18% Золота и Опыта за все кровопролитные бои.',
    bonuses: {
      atkPct: 14,
      armorPct: 4,
      hpPct: 5,
      critChance: 8,
      critDmg: 22,
      lifesteal: 8,
      dmgHoly: 0,
      dmgDark: 24,
      resDark: 20,
      resHoly: 10,
      raidDmgPct: 20,
      goldExpPct: 18,
      sealsBonusPct: 10,
    },
    classSynergies: {
      knight: {
        title: 'Рыцарь Смерти Бездны',
        bonusDesc: 'Превращает непробиваемого танка в вампирического Джаггернаута с +14% Атаки и Тьмой.',
      },
      berserk: {
        title: 'Кровавый Жнец Разлома',
        bonusDesc: 'Максимальная синергия: +8% Вампиризма и +22% Крит. Урона делают каждый удар смертельным.',
      },
      shadow: {
        title: 'Владыка Ночного Ковенанта',
        bonusDesc: 'Криты из тени и Яд Бездны усиливаются магией Тьмы и исцеляют при каждом выпаде.',
      },
      ranger: {
        title: 'Охотник Проклятых Душ',
        bonusDesc: 'Снайперские криты игнорируют броню, наносят +24 урона Тьмой и вытягивают жизнь.',
      },
    },
  },
};

export interface ClanDoctrineDef {
  id: ClanDoctrineId;
  name: string;
  subtitle: string;
  desc: string;
  bonusSummary: string;
  artImage: string;
  accentHex: string;
  atkBonusPct: number;
  armorBonusPct: number;
  hpBonusPct: number;
  goldBonusPct: number;
  raidBonusPct: number;
}

export const CLAN_DOCTRINES: Record<ClanDoctrineId, ClanDoctrineDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Доктрина Кровавого Штурма',
    subtitle: 'Агрессивный натиск и криты',
    desc: 'Орден фокусируется на молниеносном уничтожении боссов и проломе вражеских зон в первые раунды.',
    bonusSummary: '+10% Атаки · +15% Урона в Рейдах',
    artImage: '/static/items/two_handed/two_handed_1.png',
    accentHex: '#f43f5e',
    atkBonusPct: 10,
    armorBonusPct: 2,
    hpBonusPct: 4,
    goldBonusPct: 5,
    raidBonusPct: 15,
  },
  bastion: {
    id: 'bastion',
    name: 'Доктрина Железного Бастиона',
    subtitle: 'Фортификация и выживаемость',
    desc: 'Стены Цитадели защищают каждого бойца ордена, снижая урон от Ультиматумов боссов и укрепляя броню.',
    bonusSummary: '+12% Брони · +12% Макс. HP',
    artImage: '/static/items/weapon2/shields_v2_39.png',
    accentHex: '#38bdf8',
    atkBonusPct: 4,
    armorBonusPct: 12,
    hpBonusPct: 12,
    goldBonusPct: 5,
    raidBonusPct: 8,
  },
  fortune: {
    id: 'fortune',
    name: 'Доктрина Золотого Ковчега',
    subtitle: 'Богатство, Реликвии и Печати',
    desc: 'Торговые пути и древние архивы ордена приносят больше золота, Печатей Чести и редких реликвий.',
    bonusSummary: '+18% Золота · +15% Печатей 🎖️',
    artImage: '/static/items/ring/25186.png',
    accentHex: '#fbbf24',
    atkBonusPct: 5,
    armorBonusPct: 5,
    hpBonusPct: 5,
    goldBonusPct: 18,
    raidBonusPct: 10,
  },
};

export interface ClanCrestDef {
  id: ClanCrestId;
  name: string;
  artImage: string;
  accentHex: string;
}

export const CLAN_CRESTS: ClanCrestDef[] = [
  {
    id: 'crest_crimson',
    name: 'Эгида Багрового Заката',
    artImage: '/static/items/weapon2/shields_v2_40.png',
    accentHex: '#f43f5e',
  },
  {
    id: 'crest_golden',
    name: 'Корона Вечного Света',
    artImage: '/static/items/head/54873.png',
    accentHex: '#fbbf24',
  },
  {
    id: 'crest_void',
    name: 'Венец Пепельной Бездны',
    artImage: '/static/mobs/B_21_high_resolution.png',
    accentHex: '#a855f7',
  },
  {
    id: 'crest_dragon',
    name: 'Дракон Древнего Пламени',
    artImage: '/static/mobs/B_29_high_resolution.png',
    accentHex: '#f97316',
  },
  {
    id: 'crest_executioner',
    name: 'Двуручник Кровавой Клятвы',
    artImage: '/static/items/two_handed/two_handed_2.png',
    accentHex: '#e11d48',
  },
  {
    id: 'crest_phoenix',
    name: 'Изумрудный Охотник Рассвета',
    artImage: '/static/items/weapon1/33616.png',
    accentHex: '#10b981',
  },
];

export interface JointFactionRaidDef {
  id: string;
  name: string;
  subtitle: string;
  mobId: number;
  themeColor: string;
  recommendedFaction: FactionId | 'both';
  maxHp: number;
  defaultHp: number;
  atkMult: number;
  armMult: number;
  mechanicTitle: string;
  mechanicDesc: string;
  sealsReward: number;
  gemsReward: number;
  goldReward: number;
  warShiftPct: number;
  dropRelicChance: number;
}

export const JOINT_FACTION_RAIDS: JointFactionRaidDef[] = [
  {
    id: 'jf_bastion',
    name: 'Валькор, Серафим Расколотого Света',
    subtitle: 'Совместный Рейд I • Межклановый Штурм Сторон',
    mobId: 25,
    themeColor: '#fbbf24',
    recommendedFaction: 'dark',
    maxHp: 1200000,
    defaultHp: 740000,
    atkMult: 1.9,
    armMult: 1.5,
    mechanicTitle: 'Небесный Купол и Прорыв Ковенанта',
    mechanicDesc:
      'Отражает 20% лобовых атак, но получает +35% урона от бойцов Тёмного Ковенанта и ударов по пробитым зонам (0/3).',
    sealsReward: 55,
    gemsReward: 8,
    goldReward: 12000,
    warShiftPct: 2,
    dropRelicChance: 0.35,
  },
  {
    id: 'jf_eclipse',
    name: 'Мал’Кор, Титан Кровавого Затмения',
    subtitle: 'Совместный Рейд II • Кооп Альянса и Тьмы',
    mobId: 29,
    themeColor: '#c084fc',
    recommendedFaction: 'both',
    maxHp: 3500000,
    defaultHp: 2180000,
    atkMult: 2.6,
    armMult: 2.0,
    mechanicTitle: 'Резонанс Света и Тьмы (Каждые 3 хода)',
    mechanicDesc:
      'Объединённые кланы Альянса и Тьмы бьются плечом к плечу: каждый ход союзный клан противоположной стороны наносит комбинированный залп +40% урона!',
    sealsReward: 110,
    gemsReward: 18,
    goldReward: 28000,
    warShiftPct: 3,
    dropRelicChance: 0.65,
  },
  {
    id: 'jf_seraph',
    name: 'Архонт Зефирон, Владыка Вечного Разлома',
    subtitle: 'Совместный Рейд III • Финальная Битва Фракций',
    mobId: 30,
    themeColor: '#f43f5e',
    recommendedFaction: 'alliance',
    maxHp: 6000000,
    defaultHp: 4150000,
    atkMult: 3.4,
    armMult: 2.5,
    mechanicTitle: 'Приговор Бездны и Эгида Союзников',
    mechanicDesc:
      'Мифический рейд для всех орденов сервера. Бойцы Альянса Света получают +35% к Святому возмездию, а победа гарантирует Фракционную Реликвию!',
    sealsReward: 190,
    gemsReward: 35,
    goldReward: 55000,
    warShiftPct: 5,
    dropRelicChance: 1.0,
  },
];

export interface WorldFactionEventDef {
  id: string;
  title: string;
  phaseBadge: string;
  desc: string;
  globalBuffText: string;
  factionBonusText: string;
  artKey: string;
  accentHex: string;
  targetProgress: number;
  rewardGold: number;
  rewardGems: number;
  rewardSeals: number;
  effectType: 'eclipse_raid' | 'golden_forge' | 'faction_colosseum' | 'relic_awakening';
}

export const WORLD_FACTION_EVENTS: WorldFactionEventDef[] = [
  {
    id: 'ev_eclipse',
    title: 'Кровавое Затмение Бездны',
    phaseBadge: 'Фаза I • Активный Катаклизм',
    desc: 'Чёрное солнце встало над Вечной Башней. Все кланы Альянса и Тьмы ведут совместную охоту на Титанов Разлома.',
    globalBuffText: '+25% Урона в Совместных Рейдах и x1.5 Печатей Чести (🎖️)',
    factionBonusText: 'Альянс: +25 Святого Урона · Тьма: +25 Урона Тьмой',
    artKey: 'boss_dmg',
    accentHex: '#f43f5e',
    targetProgress: 3,
    rewardGold: 15000,
    rewardGems: 12,
    rewardSeals: 60,
    effectType: 'eclipse_raid',
  },
  {
    id: 'ev_crusade',
    title: 'Крестовый Поход Древней Кузни',
    phaseBadge: 'Фаза II • Эпоха Вооружения',
    desc: 'Мастера Альянса и кузнецы Ковенанта открыли рунные горны для подготовки к великой осаде.',
    globalBuffText: '-25% Стоимость закалки и перековки в Кузнице · x1.5 Гарант Pity',
    factionBonusText: 'Доктрины всех кланов усилены на +50%',
    artKey: 'forge_upg',
    accentHex: '#fbbf24',
    targetProgress: 3,
    rewardGold: 18000,
    rewardGems: 15,
    rewardSeals: 50,
    effectType: 'golden_forge',
  },
  {
    id: 'ev_war_of_crowns',
    title: 'Война Двух Корон (Альянс vs Тьма)',
    phaseBadge: 'Фаза III • Битва Сторон в Колизее',
    desc: 'Прямое столкновение чемпионов Альянса Света и Тёмного Ковенанта на арене Колизея и в Катакомбах.',
    globalBuffText: 'x2 Рейтинга и +20 🎖️ Печатей за победы в PvP и на этажах Башни',
    factionBonusText: 'Лидирующая фракция получает +15% ко всем характеристикам',
    artKey: 'iron_will',
    accentHex: '#38bdf8',
    targetProgress: 3,
    rewardGold: 22000,
    rewardGems: 18,
    rewardSeals: 75,
    effectType: 'faction_colosseum',
  },
  {
    id: 'ev_relic_dawn',
    title: 'Пробуждение Первородных Реликвий',
    phaseBadge: 'Фаза IV • Штурм Сокровищниц',
    desc: 'Печати древних усыпальниц сорваны. Боссы Башни и Рейдов роняют реликтовое снаряжение высшего тира.',
    globalBuffText: '+40% Шанс выпадения Легендарок и Реликвий · +25% Золота и EXP',
    factionBonusText: 'Все 6 Талантов Ордена получают +2 бонусных уровня',
    artKey: 'armory_relic',
    accentHex: '#c084fc',
    targetProgress: 3,
    rewardGold: 30000,
    rewardGems: 25,
    rewardSeals: 100,
    effectType: 'relic_awakening',
  },
];

export interface ClanData {
  id: string;
  name: string;
  tag: string;
  icon: string;
  bannerColor: string;
  motto: string;
  faction?: FactionId;
  doctrine?: ClanDoctrineId;
  crestId?: ClanCrestId;
  warPoints?: number;
  level: number;
  exp: number;
  expNext: number;
  treasuryGold: number;
  activeBoss: {
    bossId: string;
    name: string;
    imgId: number;
    stageTier: 1 | 2 | 3;
    hp: number;
    maxHp: number;
    defeatedCount: number;
  };
  members: ClanMemberEntry[];
  chronicles: ClanChronicleEntry[];
}

export const CLAN_BOSSES: ClanBossDef[] = [
  {
    id: 'cb_1',
    name: 'Морг’Гул, Костяной Исполин Цитадели',
    subtitle: 'Осада I Стадии • 250,000 Общего HP Ордена',
    imgId: 28,
    icon: '🦴',
    themeColor: '#22c55e',
    stageTier: 1,
    maxHp: 250000,
    atkMult: 1.5,
    armMult: 1.3,
    sealsReward: 35,
    gemReward: 5,
    mechanicTitle: 'Костяной Частокол и Залп Авангарда',
    mechanicDesc:
      'Имеет общий пул 250,000 HP для всех участников клана. Каждые 3 хода вызывает ядовитое облако, но уязвим к синхронным атакам соратников.',
    synergyTip: 'Идеальный блок призывает соратника из вашего клана для двойного контрудара!',
    res_dark: 50,
    res_holy: -35,
  },
  {
    id: 'cb_2',
    name: 'Азгарот, Пожиратель Солнц',
    subtitle: 'Осада II Стадии • 850,000 Общего HP Ордена',
    imgId: 29,
    icon: '☀️',
    themeColor: '#f59e0b',
    stageTier: 2,
    maxHp: 850000,
    atkMult: 2.3,
    armMult: 1.9,
    sealsReward: 75,
    gemReward: 12,
    mechanicTitle: 'Солнечный Протуберанец (Фаза Ярости <50% HP)',
    mechanicDesc:
      'Общий пул 850,000 HP. Испепеляет броню Огнём, но получает +45% урона от магии Льда и совместных комбо-залпов клана.',
    synergyTip: 'При комбо от 2 ударов активируется Клич Ордена (+35% урона от залпа соратника).',
    dmg_fire: 45,
    res_fire: 75,
    res_ice: -45,
  },
  {
    id: 'cb_3',
    name: 'Кха’Зир Вечный, Архитектор Бездны',
    subtitle: 'Осада III Стадии • 2,500,000 Общего HP Ордена',
    imgId: 30,
    icon: '👑',
    themeColor: '#f43f5e',
    stageTier: 3,
    maxHp: 2500000,
    atkMult: 3.5,
    armMult: 2.7,
    sealsReward: 160,
    gemReward: 30,
    mechanicTitle: 'Разлом Реальности и Печать Древних',
    mechanicDesc:
      'Мифический Клановый Босс на 2,500,000 HP. Атакует Огнём и Тьмой одновременно. За каждый штурм выдаёт Печати Чести и шанс Древней Реликвии Ордена.',
    synergyTip: 'Знамя Ордена Ур. 5+ снижает его пробитие брони вдвое.',
    dmg_fire: 60,
    dmg_dark: 60,
    res_fire: 60,
    res_dark: 60,
    res_holy: -50,
  },
];

export interface ClanArmoryItemDef {
  id: string;
  name: string;
  desc: string;
  costSeals: number;
  icon: string;
  badge: string;
  rewardType: 'relic_gear' | 'forge_pity' | 'raid_tickets' | 'gem_chest';
}

export const CLAN_ARMORY_ITEMS: ClanArmoryItemDef[] = [
  {
    id: 'armory_relic',
    name: 'Ковчег Реликвии Ордена',
    desc: 'Мгновенно выковывает случайную Древнюю Реликвию (Красный тир) под ваш текущий уровень и класс.',
    costSeals: 90,
    icon: '👑',
    badge: 'Хит Ордена',
    rewardType: 'relic_gear',
  },
  {
    id: 'armory_pity',
    name: 'Рунный Молот Гаранта (+50% Pity)',
    desc: 'Повышает шкалу Гаранта Мастера Кузни на +50% для безопасной заточки снаряжения на +11..+20.',
    costSeals: 45,
    icon: '⚒️',
    badge: 'Для Кузни +15..+20',
    rewardType: 'forge_pity',
  },
  {
    id: 'armory_tickets',
    name: 'Королевский Пакет Осады (+3 🎟️)',
    desc: 'Восстанавливает +3 Королевских Билета для штурма Клановых и Мировых Боссов.',
    costSeals: 30,
    icon: '🎟️',
    badge: 'Расходник',
    rewardType: 'raid_tickets',
  },
  {
    id: 'armory_gems',
    name: 'Ларец Казны Соратников (+15 💎 и 15,000 💰)',
    desc: 'Награда за вклад в Осаду: +15 Алмазов для Перековки Чар и +15,000 Золота.',
    costSeals: 60,
    icon: '💎',
    badge: 'Валюта Чар',
    rewardType: 'gem_chest',
  },
];

export const CLAN_BENCHMARK_ANALYSIS = [
  {
    game: 'Устав I • Межсерверная Осада Титанов (250K–6.0M HP)',
    borrowedMechanic: 'Единый пул здоровья Босса Ордена и 3 Ковчега Вклада (Бронза / Золото / Реликт)',
    implementation:
      'Каждый участник Ордена вносит свой урон за 15 раундов штурма в общий серверный пул босса, открывая сокровищницы для всего братства.',
  },
  {
    game: 'Устав II • Печати Чести (🎖️) и Арсенал Цитадели',
    borrowedMechanic: 'Гарантированные трофеи за каждый боевой вылет и ковка Древних Реликвий',
    implementation:
      'Даже если Титан ещё не повержен, каждый бой мгновенно приносит Золото, Печати Чести (🎖️), Очки Войны Фракций и прогресс к Реликвии Ордена.',
  },
  {
    game: 'Устав III • Синхронный Залп Авангарда и Доктрины',
    borrowedMechanic: 'Живая поддержка соратников прямо в бою и пассивная аура Цитадели',
    implementation:
      'Во время штурма Кланового Босса и Совместных Рейдов ваши соратники наносят комбинированные залпы каждый раунд, а уровень Цитадели усиливает все характеристики героя.',
  },
];

export interface ClanTalentDef {
  id: 'ct_attack' | 'ct_bastion' | 'ct_boss_slayer' | 'ct_fortune' | 'ct_forge' | 'ct_vampiric';
  name: string;
  subtitle: string;
  desc: string;
  maxLevel: number;
  baseCostSeals: number;
  bonusPerLvlText: string;
  artImage: string;
  themeColor: string;
  accentHex: string;
}

export const CLAN_TALENTS: ClanTalentDef[] = [
  {
    id: 'ct_attack',
    name: 'Знамя Кровавого Натиска',
    subtitle: 'Боевая мощь Ордена',
    desc: 'Увеличивает базовую Атаку и Критический Урон во всех режимах (Башня, Рейды, PvP и Осада).',
    maxLevel: 10,
    baseCostSeals: 15,
    bonusPerLvlText: '+4% Атаки и +8% Крит. Урона за ур.',
    artImage: '/static/items/two_handed/two_handed_2.png',
    themeColor: 'from-rose-950/90 via-zinc-950 to-amber-950/60',
    accentHex: '#f43f5e',
  },
  {
    id: 'ct_bastion',
    name: 'Эгида Несокрушимой Цитадели',
    subtitle: 'Фортификация и живучесть',
    desc: 'Укрепляет Броню, Максимальное Здоровье и дает шанс сохранить прочность зоны при ударе врага.',
    maxLevel: 10,
    baseCostSeals: 15,
    bonusPerLvlText: '+5% Макс. HP и +5% Брони за ур.',
    artImage: '/static/items/weapon2/shields_v2_40.png',
    themeColor: 'from-amber-950/90 via-zinc-950 to-sky-950/60',
    accentHex: '#fbbf24',
  },
  {
    id: 'ct_boss_slayer',
    name: 'Гнев Авангарда Соратников',
    subtitle: 'Синергия Осады Боссов',
    desc: 'Усиливает совместные залпы соратников по Боссам Клана и повышает Пробитие Брони героя.',
    maxLevel: 10,
    baseCostSeals: 20,
    bonusPerLvlText: '+8% урона по Боссам и +4 Пробития за ур.',
    artImage: '/static/mobs/B_30_high_resolution.png',
    themeColor: 'from-purple-950/90 via-zinc-950 to-rose-950/60',
    accentHex: '#c084fc',
  },
  {
    id: 'ct_fortune',
    name: 'Золотая Казна Магнатов',
    subtitle: 'Экономика и трофеи',
    desc: 'Увеличивает добычу Золота, Опыта и повышает шанс выпадения Древних Реликвий с боссов.',
    maxLevel: 10,
    baseCostSeals: 15,
    bonusPerLvlText: '+6% Золота/EXP и +1.5% шанс Реликвии за ур.',
    artImage: '/static/items/ring/25186.png',
    themeColor: 'from-emerald-950/90 via-zinc-950 to-amber-950/60',
    accentHex: '#10b981',
  },
  {
    id: 'ct_forge',
    name: 'Рунное Пламя Древней Кузни',
    subtitle: 'Мастерство закалки',
    desc: 'Снижает стоимость закалки снаряжения в Кузнице и повышает базовый шанс успешной ковки +11..+20.',
    maxLevel: 10,
    baseCostSeals: 15,
    bonusPerLvlText: '-3% цены Кузни и +2% шанса закалки за ур.',
    artImage: '/static/items/chest/64755.png',
    themeColor: 'from-orange-950/90 via-zinc-950 to-amber-950/60',
    accentHex: '#f97316',
  },
  {
    id: 'ct_vampiric',
    name: 'Печать Вечной Крови',
    subtitle: 'Выживание в Бездне',
    desc: 'Дарует пассивный Вампиризм, Контратаку и Шипы всем бойцам Ордена в затяжных боях.',
    maxLevel: 10,
    baseCostSeals: 20,
    bonusPerLvlText: '+1.5% Вампиризма, Контратаки и Шипов за ур.',
    artImage: '/static/items/amulet/amulet_1.png',
    themeColor: 'from-rose-950/90 via-zinc-950 to-purple-950/60',
    accentHex: '#e11d48',
  },
];



