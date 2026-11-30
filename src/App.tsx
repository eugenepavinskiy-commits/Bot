import React, { useState, useEffect, useCallback } from 'react';
import {
  CLASSES,
  CLASS_AVATARS,
  ARENA_BG_URL,
  PVE_BG_URL,
  COVER_ART_URL,
  TALENTS_DATA,
  CLASS_SUBCLASSES,
  SubClassDef,
  SETS_DB,
  INITIAL_ITEMS_DB,
  NORMAL_MOBS,
  BOSSES,
  RAID_BOSSES,
  DAILY_QUESTS,
  BOSS_EVENTS,
  MOCK_LEADERBOARD,
  PREMIUM_PACKS,
  GAME_STAGES,
  ENEMY_MUTATORS,
  getStageForFloor,
  EnemyMutatorDef,
  CLAN_BOSSES,
  CLAN_ARMORY_ITEMS,
  CLAN_BENCHMARK_ANALYSIS,
  CLAN_TALENTS,
  FACTIONS,
  CLAN_DOCTRINES,
  CLAN_CRESTS,
  JOINT_FACTION_RAIDS,
  WORLD_FACTION_EVENTS,
  FactionId,
  ClanDoctrineId,
  ClanCrestId,
  JointFactionRaidDef,
  ClanBossDef,
  ClanData,
  ClassId,
  GameItem,
  Rarity,
  SlotId,
  ZoneId,
  ItemStats,
  LeaderboardEntry,
  RaidBossDef,
} from './data/gameData';
import {
  ItemIconGraphic,
  MonsterPortraitSvg,
  SlotSilhouetteGraphic,
  TalentArtGraphic,
  ClanTalentArtGraphic,
  ClanCrestGraphic,
  FactionEmblemGraphic,
  ArmoryArtGraphic,
  RARITY_COLORS,
  registerUploadedStaticFiles,
} from './components/GameArtwork';
import { TelegramDeployCenter } from './components/TelegramDeployCenter';
import { PWAInstallButton, OfflineIndicator } from './components/PWAInstall';
import {
  LiveClanChatDrawer,
  CloudSaveModal,
  PaymentGatewayModal,
} from './components/ClanChatModal';
import { soundEngine } from './utils/sound';
import {
  getRealPlayerIdentity,
  saveToTelegramCloudServers,
  loadFromTelegramCloudServers,
  getTelegramCloudStorage,
} from './utils/telegramCloud';
import {
  Shield,
  Swords,
  Sparkles,
  Skull,
  Trophy,
  Hammer,
  ShoppingBag,
  Landmark,
  ScrollText,
  Medal,
  Users,
  Volume2,
  VolumeX,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Code2,
  Smartphone,
  Maximize2,
  Wrench,
  Check,
  X,
  MessageSquare,
  Cloud,
} from 'lucide-react';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        initData?: string;
        initDataUnsafe?: {
          user?: {
            id: number;
            first_name?: string;
            username?: string;
          };
        };
        openInvoice?: (url: string, callback?: (status: string) => void) => void;
        openTelegramLink?: (url: string) => void;
        HapticFeedback?: {
          impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
          notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
          selectionChanged: () => void;
        };
      };
    };
  }
}

type ScreenId =
  | 'hero'
  | 'talents'
  | 'PVE'
  | 'boss'
  | 'arena'
  | 'blacksmith'
  | 'shop'
  | 'classes'
  | 'quests'
  | 'rating'
  | 'friends';

interface EnemyEntity {
  name: string;
  floor: number;
  mobId?: number;
  icon: string;
  themeColor: string;
  playerAvatarUrl?: string;
  isBoss: boolean;
  isMiniBoss: boolean;
  isRaid: boolean;
  isClanBoss?: boolean;
  isJointRaid?: boolean;
  isPlayer?: boolean;
  raidData?: RaidBossDef;
  clanBossData?: ClanBossDef;
  jointRaidData?: JointFactionRaidDef;
  sessionDamageDealt?: number;
  allyAssistDamageDealt?: number;
  lastAllyHelper?: string;
  stageId?: 1 | 2 | 3;
  mutator?: EnemyMutatorDef;
  hp: number;
  maxHp: number;
  nextAtkZone: ZoneId | 'ULTIMATUM' | 'ENRAGE';
  turnCounter: number;
  ratingReward?: number;
  stats: {
    atk: number;
    armor: number;
    critChance: number;
    dodge: number;
    armorPen: number;
    dmg_fire?: number;
    res_fire?: number;
    dmg_ice?: number;
    res_ice?: number;
    dmg_dark?: number;
    res_dark?: number;
    dmg_holy?: number;
    res_holy?: number;
  };
}

interface CombatLogItem {
  id: string;
  text: string;
  tone: 'normal' | 'crit' | 'dodge' | 'block' | 'skill' | 'sys' | 'dmg';
}

interface FloatingPopup {
  id: string;
  target: 'hero' | 'enemy';
  text: string;
  colorClass: string;
}

type CombatAnimState = 'idle' | 'attack' | 'block' | 'dodge' | 'hit' | 'crit' | 'skill';

interface HeroState {
  id: string;
  name: string;
  rating: number;
  level: number;
  floor: number;
  maxFloor: number;
  exp: number;
  expNext: number;
  gold: number;
  unspentPoints: number;
  gems: number;
  tickets: number;
  maxTickets: number;
  baseClass: ClassId;
  faction?: FactionId;
  hasCompletedOrigin?: boolean;
  hasCompletedTutorial?: boolean;
  bagCapacity?: number;
  factionWarPoints?: number;
  activeWorldEventId?: string;
  worldEventProgress?: Record<string, { progress: number; claimed: boolean }>;
  hp: number;
  baseStats: { str: number; agi: number; end: number; mst: number; luk: number };
  equipment: Record<SlotId, GameItem | null>;
  inventory: string[];
  talents: string[];
  deathDebuffEnd: number;
  activeAltar: string | null;
  altarOffers: Record<number, string>;
  quests: Record<string, { progress: number; claimed: boolean }>;
  pveFights: number;
  ascension?: number;
  forgePity?: number;
  clanId?: string;
  clanSeals?: number;
  clanDamageTotal?: number;
  claimedClanChests?: string[];
  clanTalents?: Record<string, number>;
}

const getTelegramUser = () => {
  const real = getRealPlayerIdentity();
  return {
    id: real.id,
    name: real.name,
    isTelegramNative: real.isTelegramNative,
  };
};

const DEFAULT_HERO: HeroState = {
  id: getTelegramUser().id,
  name: getTelegramUser().name,
  rating: 1000,
  level: 1,
  floor: 1,
  maxFloor: 1,
  exp: 0,
  expNext: 120,
  gold: 5000,
  unspentPoints: 3,
  gems: 15,
  tickets: 3,
  maxTickets: 3,
  baseClass: 'knight',
  faction: 'alliance',
  hasCompletedOrigin: false,
  hasCompletedTutorial: false,
  bagCapacity: 15,
  factionWarPoints: 180,
  activeWorldEventId: 'ev_eclipse',
  worldEventProgress: {
    ev_eclipse: { progress: 1, claimed: false },
    ev_crusade: { progress: 1, claimed: false },
    ev_war_of_crowns: { progress: 1, claimed: false },
    ev_relic_dawn: { progress: 1, claimed: false },
  },
  hp: 185,
  baseStats: { str: 5, agi: 5, end: 10, mst: 5, luk: 5 },
  equipment: {
    head: INITIAL_ITEMS_DB['base_head'],
    chest: INITIAL_ITEMS_DB['base_chest'],
    belt: null,
    boots: null,
    amulet: null,
    ring1: null,
    ring2: null,
    weapon1: INITIAL_ITEMS_DB['base_sword'],
    weapon2: INITIAL_ITEMS_DB['base_shield'],
  },
  inventory: ['pot_heal_1', 'pot_heal_1', 'scroll_fire', 'base_ring', 'base_amulet'],
  talents: [],
  deathDebuffEnd: 0,
  activeAltar: null,
  altarOffers: {},
  quests: {
    kill_mobs: { progress: 2, claimed: false },
    forge_upg: { progress: 1, claimed: false },
    boss_dmg: { progress: 450, claimed: false },
  },
  pveFights: 12,
  ascension: 0,
  forgePity: 0,
  clanId: 'clan_crimson_dawn',
  clanSeals: 85,
  clanDamageTotal: 14200,
  claimedClanChests: [],
  clanTalents: {
    ct_attack: 2,
    ct_bastion: 2,
    ct_boss_slayer: 1,
    ct_fortune: 1,
    ct_forge: 1,
    ct_vampiric: 1,
  },
};

const PREFIXES = ['Древний', 'Проклятый', 'Пылающий', 'Забытый', 'Рунный', 'Теневой', 'Божественный'];
const SECONDARY_STATS: (keyof ItemStats)[] = [
  'str',
  'agi',
  'end',
  'mst',
  'luk',
  'critChance',
  'dodgeChance',
  'armorPen',
  'critDmg',
  'lifesteal',
  'counter',
  'thorns',
  'dmg_fire',
  'res_fire',
  'dmg_ice',
  'res_ice',
  'dmg_dark',
  'res_dark',
  'dmg_holy',
  'res_holy',
];

// 3-Stage Long-Retention EXP Curve (smooth Stage I, deeper Stage II, high-end Stage III)
function getExpReq(lvl: number) {
  if (lvl <= 35) {
    return Math.floor(120 * Math.pow(1.16, lvl - 1));
  }
  if (lvl <= 70) {
    return Math.floor(120 * Math.pow(1.175, lvl - 1) * 1.25);
  }
  return Math.floor(120 * Math.pow(1.19, lvl - 1) * 1.6);
}

export default function App() {
  const [itemsDb, setItemsDb] = useState<Record<string, GameItem>>(() => {
    const merged: Record<string, GameItem> = { ...INITIAL_ITEMS_DB };
    try {
      const savedItems = localStorage.getItem('arena_rpg_preview_items_v1');
      if (savedItems) {
        const parsedItems = JSON.parse(savedItems) as Record<string, GameItem>;
        Object.entries(parsedItems).forEach(([k, v]) => {
          if (INITIAL_ITEMS_DB[k]) {
            merged[k] = {
              ...v,
              imageId: INITIAL_ITEMS_DB[k].imageId || v.imageId,
              imgPool: INITIAL_ITEMS_DB[k].imgPool || v.imgPool,
            };
          } else {
            merged[k] = v;
          }
        });
      }
    } catch {
      // Fallback
    }
    return merged;
  });
  const [hero, setHero] = useState<HeroState>(() => {
    const realIdentity = getTelegramUser();
    try {
      const saved = localStorage.getItem('arena_rpg_preview_hero_v1');
      if (saved) {
        const parsedHero = JSON.parse(saved) as HeroState;
        if (parsedHero.equipment) {
          (Object.keys(parsedHero.equipment) as SlotId[]).forEach((slot) => {
            const eq = parsedHero.equipment[slot];
            if (eq && INITIAL_ITEMS_DB[eq.id]) {
              parsedHero.equipment[slot] = {
                ...eq,
                imageId: INITIAL_ITEMS_DB[eq.id].imageId || eq.imageId,
              };
            }
          });
        }
        // Upgrade legacy local placeholder ID to real Telegram ID or unique player UUID
        const resolvedId =
          !parsedHero.id ||
          parsedHero.id === 'local_gladiator_1' ||
          (realIdentity.isTelegramNative && !parsedHero.id.startsWith('tg_'))
            ? realIdentity.id
            : parsedHero.id;
        const resolvedName =
          realIdentity.isTelegramNative &&
          (!parsedHero.name || parsedHero.name === 'Гладиатор')
            ? realIdentity.name
            : parsedHero.name || realIdentity.name;

        return {
          ...DEFAULT_HERO,
          ...parsedHero,
          id: resolvedId,
          name: resolvedName,
        };
      }
    } catch {
      // Fallback
    }
    return {
      ...DEFAULT_HERO,
      id: realIdentity.id,
      name: realIdentity.name,
    };
  });

  const [currentScreen, setCurrentScreen] = useState<ScreenId>('hero');
  const [viewLayout, setViewLayout] = useState<'split' | 'mobile' | 'architecture'>('mobile');
  const [sfxMuted, setSfxMuted] = useState(false);
  const [toastMsg, setToastMsg] = useState<{
    text: string;
    type: 'info' | 'success' | 'error';
  } | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'saved'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [showSyncToast, setShowSyncToast] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Sub-screen states
  const [shopMode, setShopMode] = useState<'buy' | 'sell' | 'premium'>('buy');
  const [shopFilterClass, setShopFilterClass] = useState<'all' | 'my_class'>('all');
  const [previewClassId, setPreviewClassId] = useState<ClassId>(hero.baseClass);
  const [forgeSelectedIndex, setForgeSelectedIndex] = useState<number | null>(null);
  const [forgeSelectedSlot, setForgeSelectedSlot] = useState<SlotId | null>('weapon1');
  const [forgeMode, setForgeMode] = useState<'upgrade' | 'reforge'>('upgrade');
  const [forgeHammerAnim, setForgeHammerAnim] = useState(false);
  const [inspectInvIndex, setInspectInvIndex] = useState<number | null>(null);
  const [ratingTab, setRatingTab] = useState<'pvp' | 'pve' | 'wealth'>('pvp');
  const [serverLeaderboard, setServerLeaderboard] =
    useState<LeaderboardEntry[]>(MOCK_LEADERBOARD);
  const [inspectedProfile, setInspectedProfile] = useState<LeaderboardEntry | null>(null);

  // Co-Op Clan & Clan Boss Siege states
  const [clansList, setClansList] = useState<ClanData[]>([]);
  const [clanTab, setClanTab] = useState<
    'bosses' | 'events' | 'talents' | 'citadel' | 'armory' | 'analysis'
  >('bosses');
  const [clanChatInput, setClanChatInput] = useState('');
  const [newClanName, setNewClanName] = useState('');
  const [newClanTag, setNewClanTag] = useState('');
  const [newClanMotto, setNewClanMotto] = useState(
    'Кровью и сталью мы расколем небеса Бездны!'
  );
  const [newClanFaction, setNewClanFaction] = useState<FactionId>(
    hero.faction || 'alliance'
  );
  const [newClanDoctrine, setNewClanDoctrine] =
    useState<ClanDoctrineId>('vanguard');
  const [newClanCrestId, setNewClanCrestId] =
    useState<ClanCrestId>('crest_crimson');
  const [newClanInitialBossId, setNewClanInitialBossId] = useState('cb_1');
  const [showCreateClanForm, setShowCreateClanForm] = useState(false);

  // Origin Ceremony Modal (Beginning of Game: Choose Faction [Alliance vs Dark] + Class + Clan)
  const [showOriginModal, setShowOriginModal] = useState<boolean>(
    () => !hero.hasCompletedOrigin
  );
  const [originName, setOriginName] = useState<string>(hero.name || 'Гладиатор');
  const [originFaction, setOriginFaction] = useState<FactionId>(
    hero.faction || 'alliance'
  );
  const [originClass, setOriginClass] = useState<ClassId>(
    hero.baseClass || 'knight'
  );
  const [originClanMode, setOriginClanMode] = useState<'join' | 'create'>('join');
  const [originSelectedClanId, setOriginSelectedClanId] = useState<string>(
    hero.clanId || 'clan_crimson_dawn'
  );

  // Interactive Starter Onboarding Tutorial State & Contextual '?' Action Spotlight State
  const [showTutorialModal, setShowTutorialModal] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<number>(0);
  const [showScreenHelp, setShowScreenHelp] = useState<boolean>(false);
  const bagCap = hero.bagCapacity || 15;

  // Contextual '?' Screen Mechanics Guide & Numbered Action Highlights for all 11 screens
  const SCREEN_HELP_GUIDES: Record<
    ScreenId,
    {
      title: string;
      subtitle: string;
      actions: { badge: string; name: string; desc: string }[];
      tip: string;
    }
  > = {
    PVE: {
      title: '⚔️ МЕХАНИКА БОЯ И ТАКТИЧЕСКИХ ЗОН',
      subtitle:
        'Пошаговая тактическая дуэль: выбирайте зону удара, зону защиты и применяйте классовый навык.',
      actions: [
        {
          badge: '①',
          name: 'Куда Атаковать (Голова / Торс / Ноги)',
          desc: 'Выберите уязвимую точку врага. Каждый незаблокированный удар снимает 1 ед. прочности брони зоны (точки ●●●). Когда броня зоны врага падает до 0/3, удары туда наносят +20% урона и +25% пробития!',
        },
        {
          badge: '②',
          name: 'Что Защищать (Блок Щитом / Стойка)',
          desc: 'Выберите зону для блока. Успешный блок удваивает вашу броню и спасает экипировку от поломки. Если враг готовит «УЛЬТИМАТУМ», он бьет по всем 3 зонам сразу!',
        },
        {
          badge: '③',
          name: 'Классовый Навык (Активное умение)',
          desc: 'Мгновенная способность вашего класса (Эгида Бастиона Рыцаря, Яростный Удар Берсерка, Вспышка Тени или Выстрел в Сердце Следопыта). Имеет перезарядку в ходах.',
        },
        {
          badge: '④',
          name: 'Кнопка «НАНЕСТИ УДАР» и Пояс Зелий',
          desc: 'После выбора зоны атаки ① и защиты ② нажмите «НАНЕСТИ УДАР ⚔️» для выполнения хода. Зелья с пояса можно выпить перед ударом без потери хода!',
        },
      ],
      tip: 'Совет: Сначала пробейте одну зону врага до 0/3 точек, а затем бейте в неё критами и навыками для максимального урона.',
    },
    talents: {
      title: '✨ ДРЕВО ТАЛАНТОВ И ПОДКЛАССЫ (СПЕЦИАЛИЗАЦИИ)',
      subtitle:
        'Каждые 20 уровней открывается новый Тир рун. Комбинация выбранных рун пробуждает ваш Подкласс!',
      actions: [
        {
          badge: '①',
          name: 'Выбор Подкласса (3 Чистые Ветки + 1 Гибрид)',
          desc: 'Выберите 3+ таланта одной ветки (Оплот [I], Натиск [II] или Тактика [III]), чтобы пробудить чистый Подкласс, или комбинируйте руны из разных веток для пробуждения Гибридного Подкласса!',
        },
        {
          badge: '②',
          name: 'Кнопка «Применить билд» на карточке Подкласса',
          desc: 'Нажмите на любой из 4 Подклассов, чтобы в 1 клик автоматически расставить рекомендованные таланты для всех открытых вами уровней.',
        },
        {
          badge: '③',
          name: 'Матрица 5 Тиров Рун (Ур. 20 · 40 · 60 · 80 · 100)',
          desc: 'В каждом ряду можно выбрать любую 1 руну из 3. Все описания написаны простым языком с указанием роли (Защита, Крит, Пробитие, Контроль) и точных бонусов.',
        },
      ],
      tip: 'Совет: Вы можете бесплатно менять таланты и переключать Подклассы в любой момент перед боем с Боссом или PvP!',
    },
    hero: {
      title: '🛡️ ЛАГЕРЬ ГЕРОЯ, КУКЛА И РЕЗИНОВАЯ СУМКА',
      subtitle:
        'Управление экипировкой, распределение очков характеристик и сравнение добычи.',
      actions: [
        {
          badge: '①',
          name: 'Кукла Экипировки (9 Слотов + Бонусы Сетов)',
          desc: 'Нажмите на надетый предмет, чтобы снять его в сумку. Соберите 2 или 4 предмета одного комплекта (Твердыня Храмовника, Кровавый Оскал, Шёпот Пустоты, Глаз Бури) для мощного сетового бонуса.',
        },
        {
          badge: '②',
          name: 'Атрибуты (+СИЛ, +ЛОВ, +ВЫН, +МСТ, +УДЧ) и +HP',
          desc: 'За каждый уровень герой получает +3 очка характеристик. Нажимайте зелёные кнопки «+» для прокачки и кнопку «+HP» для мгновенного исцеления.',
        },
        {
          badge: '③',
          name: 'Резиновая Сумка (15 ➔ 35 слотов) и «⚡ Авто-Лучшее»',
          desc: 'Предметы с зелёной стрелкой ▲ лучше ваших текущих. Нажмите на предмет для детального сравнения статов или нажмите «⚡ Авто-Лучшее», чтобы надеть все топ-вещи в 1 клик.',
        },
      ],
      tip: 'Совет: Расширяйте сумку кнопкой «➕ +5» по мере роста трофеев, чтобы не терять редкий лут в походах.',
    },
    blacksmith: {
      title: '⚒️ КУЗНИЦА ДРЕВНИХ: ЗАКАЛКА И ПЕРЕКОВКА ЧАР',
      subtitle:
        'Улучшайте снаряжение до +20 с защитой от неудач (Гарант Мастера) и перековывайте статы.',
      actions: [
        {
          badge: '①',
          name: 'Режимы: «⚒️ Закалка (+1..+20)» и «🔮 Перековка Чар»',
          desc: 'Закалка повышает уровень предмета и все его характеристики. Перековка Чар обновляет вторичные бонусы (Крит, Вампиризм, Стихии) на Эпических, Легендарных и Реликтовых вещах.',
        },
        {
          badge: '②',
          name: 'Шкала Гаранта (Pity 0% ➔ 100%) и Кнопка Ковки',
          desc: 'При срыве закалки предмет НЕ ломается, а шкала Гаранта растёт на +25%. На 100% следующая закалка успешна со 100% вероятностью!',
        },
      ],
      tip: 'Совет: Сначала закалите оружие и нагрудник до +10 (100% шанс успеха), а затем копите Гарант для редких Реликвий.',
    },
    boss: {
      title: '👹 МИРОВЫЕ РЕЙД-БОССЫ',
      subtitle:
        'Сражения повышенной сложности за Алмазы 💎 и гарантированные сетовые предметы.',
      actions: [
        {
          badge: '①',
          name: 'Выбор Мирового Босса и Кнопка «Вступить в Рейд»',
          desc: 'Каждый вход требует 1 Билет Рейда 🎟️. У вас есть 15 ходов до того, как Босс впадёт в Безумие (Enrage). За победу вы гарантированно получаете Алмазы и сетовую вещь!',
        },
      ],
      tip: 'Совет: Перед рейдом выпейте Эликсир Мощи и выберите Подкласс с бонусом к пробитию брони или критическому урону.',
    },
    arena: {
      title: '🏆 КОЛИЗЕЙ ВЕЧНОСТИ (PVP АРЕНА)',
      subtitle:
        'Дуэли против гладиаторов вашего уровня за Рейтинг 🏆, Золото и Алмазы.',
      actions: [
        {
          badge: '①',
          name: 'Кнопка «Искать Противника ⚔️» и Топ-3 Чемпионов',
          desc: 'Подбирает равного соперника (+/- 3 уровня). Победа приносит +25 Рейтинга, золото и +2 Алмаза. Нажмите на любого чемпиона в списке, чтобы осмотреть его экипировку.',
        },
      ],
      tip: 'Совет: В PvP следите за прочностью зон соперника — пробитие головы или торса лишает противника бонусов его шлема и брони!',
    },
    shop: {
      title: '🕵️ ТАЙНЫЙ ТОРГОВЕЦ БЕЗДНЫ И КАЗНАЧЕЙСТВО',
      subtitle:
        'Редкие реликвии, сетовое снаряжение и контрабанда за Алмазы 💎 с ежедневным обновлением витрины.',
      actions: [
        {
          badge: '①',
          name: 'Витрина Тайного Торговца (6 лотов за Алмазы 💎)',
          desc: 'Раз в 24 часа витрина бесплатно обновляется под ваш уровень и класс (включая Сетовую Реликвию Дня со скидкой -25%). Вы также можете принудительно обновить витрину за Алмазы с прогрессивным удорожанием (5 ➔ 10 ➔ 20 ➔ 35 ➔ 50 💎).',
        },
        {
          badge: '②',
          name: 'Вкладки «💰 Скупка Трофеев» и «💎 Казначейство»',
          desc: 'Продавайте лишний лут из сумки в 1 клик за золото или пополняйте запас Алмазов через кассу оплаты (Telegram Stars XTR, СБП, Карты).',
        },
      ],
      tip: 'Совет: Цена ручного обновления витрины Тайного Торговца сбрасывается обратно до 5 💎 каждые сутки в 00:00!',
    },
    classes: {
      title: '🏛️ ЗАЛ КЛАССОВ И СЕТОВЫХ РЕЛИКВИЙ',
      subtitle:
        'Обзор всех 4 классов, их навыков, весов характеристик и классовых комплектов.',
      actions: [
        {
          badge: '①',
          name: 'Переключатель Классов и Кнопка Смены Класса',
          desc: 'Изучите сильные стороны Рыцаря, Берсерка, Тени и Следопыта. Вы можете сменить класс героя в любой момент — ваши очки характеристик автоматически пересчитаются!',
        },
      ],
      tip: 'Совет: После смены класса загляните в «Таланты», чтобы выбрать подходящий Подкласс.',
    },
    quests: {
      title: '📜 ЕЖЕДНЕВНЫЕ КОНТРАКТЫ И СОБЫТИЯ',
      subtitle:
        'Выполняйте боевые поручения за Золото, Алмазы и Билеты Рейда.',
      actions: [
        {
          badge: '①',
          name: 'Получение Наград за Контракты',
          desc: 'Побеждайте монстров в Башне, закаляйте вещи в Кузне и сражайтесь на Арене. Когда шкала заполнится, нажмите «Забрать», чтобы получить Алмазы и Билеты.',
        },
      ],
      tip: 'Совет: Ежедневные контракты — самый стабильный источник бесплатных Алмазов 💎 и Билетов Рейда 🎟️.',
    },
    rating: {
      title: '🥇 ЗАЛ СЛАВЫ И РЕЙТИНГ СЕРВЕРА',
      subtitle:
        'Соревнуйтесь с лучшими игроками по PvP Рейтингу, Этажам Башни и Богатству.',
      actions: [
        {
          badge: '①',
          name: 'Вкладки «PvP Рейтинг», «Башня PvE» и «Богатство»',
          desc: 'Переключайте категории рейтинга и нажимайте на любого игрока в таблице, чтобы открыть окно осмотра его героя, класса и надетого снаряжения.',
        },
      ],
      tip: 'Совет: Покорение 100-го этажа и Вознесение Башни (★1..★10) быстрее всего поднимают вас в топ сервера.',
    },
    friends: {
      title: '🏰 КЛАНОВАЯ ЦИТАДЕЛЬ, ОСАДЫ И ВОЙНА ФРАКЦИЙ',
      subtitle:
        'Кооперативные рейды клана, совместные события Альянса и Тьмы, Древо Клана и Оружейная.',
      actions: [
        {
          badge: '①',
          name: 'Вкладки Клана: «Боссы», «События», «Таланты», «Цитадель», «Арсенал»',
          desc: 'Штурмуйте Клановых Боссов вместе с соратниками (они наносят совместные удары в бою!), качайте 6 клановых талантов за Печати ⚜️ и покупайте мифические реликвии в Арсенале.',
        },
      ],
      tip: 'Совет: В бою с Клановым Боссом или в Совместном Рейде Фракций используйте кнопку «⚔️ Залп Соратников» для мощного кооперативного удара!',
    },
  };

  // Live Clan Chat Drawer, Cloud Save Modal, Unified Settings Menu & Payment Gateway Modal states
  const [showClanChatDrawer, setShowClanChatDrawer] = useState<boolean>(false);
  const [chatUnreadCount, setChatUnreadCount] = useState<number>(0);
  const [showCloudSaveModal, setShowCloudSaveModal] = useState<boolean>(false);
  const [showPaymentGatewayModal, setShowPaymentGatewayModal] = useState<boolean>(false);
  const [showSettingsMenuModal, setShowSettingsMenuModal] = useState<boolean>(false);
  const [tgCloudSynced, setTgCloudSynced] = useState<boolean>(() =>
    Boolean(getTelegramCloudStorage())
  );

  // Graphics Quality / Low-End Smartphone Performance Mode ('ultra' | 'lite')
  const [perfMode, setPerfMode] = useState<'ultra' | 'lite'>(() => {
    try {
      const saved = localStorage.getItem('arena_rpg_perf_mode_v1');
      if (saved === 'lite' || saved === 'ultra') return saved;
      if (typeof navigator !== 'undefined') {
        const cores = navigator.hardwareConcurrency || 8;
        const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8;
        if (cores <= 4 || mem <= 3) return 'lite';
      }
    } catch {
      // Fallback
    }
    return 'ultra';
  });

  const togglePerfMode = () => {
    soundEngine.play('click');
    const next = perfMode === 'ultra' ? 'lite' : 'ultra';
    setPerfMode(next);
    try {
      localStorage.setItem('arena_rpg_perf_mode_v1', next);
    } catch {
      // Ignore
    }
    showToast(
      next === 'lite'
        ? '⚡ Включен режим «ЭКО 60 FPS» для слабых смартфонов: отключены тяжелые шейдеры и размытие!'
        : '✨ Включен режим графики «УЛЬТРА»: все визуальные эффекты и свечения активны!',
      'info'
    );
  };

  // Global Faction War & Joint Faction Raid shared HP state
  const [allianceWarSharePct, setAllianceWarSharePct] = useState<number>(52);
  const [jointRaidHpMap, setJointRaidHpMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    JOINT_FACTION_RAIDS.forEach((jr) => {
      map[jr.id] = jr.defaultHp;
    });
    return map;
  });
  const [selectedJointRaidId, setSelectedJointRaidId] = useState<string>('jf_bastion');

  // Combat states
  const [combatMode, setCombatMode] = useState<'pve' | 'raid' | 'pvp' | 'clan_boss'>('pve');
  const [enemy, setEnemy] = useState<EnemyEntity | null>(null);
  const [atkZone, setAtkZone] = useState<ZoneId | null>(null);
  const [defZone, setDefZone] = useState<ZoneId | null>(null);
  const [skillCooldown, setSkillCooldown] = useState(0);
  const [enemyStunned, setEnemyStunned] = useState(false);
  const [combo, setCombo] = useState(0);
  const [zoneHealth, setZoneHealth] = useState<Record<ZoneId, number>>({
    head: 3,
    chest: 3,
    legs: 3,
  });
  const [enemyZoneHealth, setEnemyZoneHealth] = useState<Record<ZoneId, number>>({
    head: 3,
    chest: 3,
    legs: 3,
  });
  const [shadowCritReady, setShadowCritReady] = useState(false);
  const [bloodiedUndying, setBloodiedUndying] = useState(false);
  const [bloodiedLifesteal, setBloodiedLifesteal] = useState(false);
  const [poisonStacks, setPoisonStacks] = useState(0);
  const [enemyTurns, setEnemyTurns] = useState(0);
  const [isTurnExecuting, setIsTurnExecuting] = useState(false);
  const [combatLogs, setCombatLogs] = useState<CombatLogItem[]>([]);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [heroClash, setHeroClash] = useState(false);
  const [enemyClash, setEnemyClash] = useState(false);
  const [heroAnim, setHeroAnim] = useState<CombatAnimState>('idle');
  const [enemyAnim, setEnemyAnim] = useState<CombatAnimState>('idle');
  const [screenShake, setScreenShake] = useState(false);
  const [consumableUsedThisTurn, setConsumableUsedThisTurn] = useState(false);
  const [fairPlayMode, setFairPlayMode] = useState(true);
  const [allyVolleyCooldown, setAllyVolleyCooldown] = useState(0);

  const triggerCombatAnim = useCallback(
    (target: 'hero' | 'enemy', state: CombatAnimState, durationMs = 460) => {
      if (target === 'hero') {
        setHeroAnim(state);
        setTimeout(() => {
          setHeroAnim((cur) => (cur === state ? 'idle' : cur));
        }, durationMs);
      } else {
        setEnemyAnim(state);
        setTimeout(() => {
          setEnemyAnim((cur) => (cur === state ? 'idle' : cur));
        }, durationMs);
      }
    },
    []
  );

  // Modals
  const [bossEventModalId, setBossEventModalId] = useState<string | null>(null);
  const [victoryModal, setVictoryModal] = useState<{
    title: string;
    rewardsText: string;
    droppedItem: GameItem | null;
  } | null>(null);

  // Initialize Telegram WebApp SDK, load save directly from Telegram CloudStorage servers, & load static assets
  useEffect(() => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }

    // 1. Load directly from Telegram's CloudStorage servers (window.Telegram.WebApp.CloudStorage)
    loadFromTelegramCloudServers<HeroState, Record<string, GameItem>>()
      .then((res) => {
        if (res.ok && res.payload?.hero) {
          setTgCloudSynced(true);
          const cloudHero = res.payload.hero;
          setHero((prev) => {
            // Restore if cloud save has higher or equal progress
            if (
              (cloudHero.level || 1) > prev.level ||
              (cloudHero.maxFloor || 1) > prev.maxFloor ||
              (cloudHero.pveFights || 0) > prev.pveFights
            ) {
              return { ...DEFAULT_HERO, ...prev, ...cloudHero };
            }
            return prev;
          });
          if (res.payload.customItems && typeof res.payload.customItems === 'object') {
            setItemsDb((prev) => ({ ...prev, ...res.payload!.customItems }));
          }
          return;
        }

        // 2. Fallback: Load from game server by real Telegram User ID
        const realUser = getTelegramUser();
        fetch(`/api/load/${encodeURIComponent(realUser.id)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.status === 'ok' && data.hero_data) {
              try {
                const serverHero = JSON.parse(data.hero_data) as HeroState;
                setHero((prev) => {
                  if (
                    (serverHero.level || 1) > prev.level ||
                    (serverHero.maxFloor || 1) > prev.maxFloor
                  ) {
                    return { ...DEFAULT_HERO, ...prev, ...serverHero, id: realUser.id };
                  }
                  return prev;
                });
              } catch {
                // ignore
              }
            }
          })
          .catch(() => {});
      })
      .catch(() => {});

    fetch('/api/static-assets')
      .then((r) => r.json())
      .then((data) => {
        if (data.status === 'ok' && Array.isArray(data.files)) {
          registerUploadedStaticFiles(data.files);
        }
      })
      .catch(() => {});
  }, []);

  // Dynamically switch background audio loop between ambient 'camp' music and intense 'battle' music
  useEffect(() => {
    const targetTrack = currentScreen === 'PVE' ? 'battle' : 'camp';
    soundEngine.setBgmTrack(targetTrack);
  }, [currentScreen]);

  const showToast = useCallback(
    (text: string, type: 'info' | 'success' | 'error' = 'info') => {
      setToastMsg({ text, type });
    },
    []
  );

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Persist save directly to Telegram CloudStorage servers + sync live profile to /api/save
  useEffect(() => {
    try {
      localStorage.setItem('arena_rpg_preview_hero_v1', JSON.stringify(hero));
      localStorage.setItem('arena_rpg_preview_items_v1', JSON.stringify(itemsDb));
    } catch {
      // Ignore storage quota
    }

    setSyncStatus('syncing');
    let toastHideTimer: ReturnType<typeof setTimeout> | null = null;

    const syncTimer = setTimeout(() => {
      // Extract only custom/upgraded items to keep Telegram CloudStorage chunks compact
      const customItemsOnly: Record<string, GameItem> = {};
      Object.entries(itemsDb).forEach(([k, v]) => {
        if (!INITIAL_ITEMS_DB[k]) {
          customItemsOnly[k] = v;
        }
      });
      const secretShopRaw =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem('arena_secret_merchant_v2')
          : null;

      // 1. Direct write to Telegram CloudStorage servers
      saveToTelegramCloudServers(hero, customItemsOnly, secretShopRaw)
        .then((tgRes) => {
          if (tgRes.ok) setTgCloudSynced(true);
        })
        .catch(() => {});

      // 2. Sync public profile for real-time Leaderboard, Clans & PvP Arena
      fetch('/api/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
        },
        body: JSON.stringify({
          id: hero.id,
          name: hero.name,
          class_id: hero.baseClass,
          level: hero.level,
          rating: hero.rating,
          max_floor: hero.maxFloor,
          gold: hero.gold,
          fights: hero.pveFights,
          hero_data: JSON.stringify(hero),
        }),
      })
        .then((res) => {
          if (res.ok) {
            const nowStr = new Date().toLocaleTimeString('ru-RU', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setSyncStatus('saved');
            setLastSyncedAt(nowStr);
            setShowSyncToast(true);
            toastHideTimer = setTimeout(() => setShowSyncToast(false), 2200);
          }
        })
        .catch(() => {
          setSyncStatus('idle');
        });
    }, 500);

    return () => {
      clearTimeout(syncTimer);
      if (toastHideTimer) clearTimeout(toastHideTimer);
    };
  }, [hero, itemsDb]);

  // Fetch leaderboard from backend when opening rating or arena screen
  useEffect(() => {
    if (currentScreen === 'rating' || currentScreen === 'arena') {
      fetch(`/api/leaderboard?sort=${ratingTab}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.status === 'ok' && Array.isArray(data.leaderboard)) {
            setServerLeaderboard(data.leaderboard);
          }
        })
        .catch(() => {});
    }
  }, [currentScreen, ratingTab, hero.rating, hero.maxFloor, hero.gold]);

  // Fetch Co-Op Clans & Active Clan Boss Siege state from /api/clans
  const refreshClans = useCallback(() => {
    fetch('/api/clans')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok' && Array.isArray(data.clans)) {
          setClansList(data.clans);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshClans();
  }, [refreshClans, currentScreen]);

  const currentClan = React.useMemo(() => {
    const cid = hero.clanId || 'clan_crimson_dawn';
    return clansList.find((c) => c.id === cid) || clansList[0] || null;
  }, [clansList, hero.clanId]);

  const hasTalent = useCallback(
    (id: string) => Array.isArray(hero.talents) && hero.talents.includes(id),
    [hero.talents]
  );

  // Active Sub-Class Awakening & Branch Counter (3 Pure Branch Sub-Classes + 1 Hybrid Synthesis Sub-Class)
  const subClassInfo = React.useMemo(() => {
    const classSubClasses = CLASS_SUBCLASSES[hero.baseClass] || CLASS_SUBCLASSES.knight;
    const counts = { a: 0, b: 0, c: 0 };
    (hero.talents || []).forEach((tid) => {
      const lastChar = tid.slice(-1);
      if (lastChar === 'a' || lastChar === 'b' || lastChar === 'c') {
        counts[lastChar] += 1;
      }
    });
    const totalPicked = counts.a + counts.b + counts.c;

    let activeSub: SubClassDef = classSubClasses[0];
    let isAwakened = totalPicked >= 1;
    // Scale passive bonus smoothly: 1 talent = 35%, 2 talents = 70%, 3+ talents = 100% full Sub-Class Awakening
    const powerScale = totalPicked === 0 ? 0 : totalPicked === 1 ? 0.35 : totalPicked === 2 ? 0.7 : 1.0;

    if (counts.a >= 3 || (totalPicked > 0 && counts.a === totalPicked)) {
      activeSub = classSubClasses.find((s) => s.branchKey === 'a') || classSubClasses[0];
    } else if (counts.b >= 3 || (totalPicked > 0 && counts.b === totalPicked)) {
      activeSub = classSubClasses.find((s) => s.branchKey === 'b') || classSubClasses[1];
    } else if (counts.c >= 3 || (totalPicked > 0 && counts.c === totalPicked)) {
      activeSub = classSubClasses.find((s) => s.branchKey === 'c') || classSubClasses[2];
    } else if (totalPicked >= 2) {
      // Mixed talents across branches awakens the Hybrid Sub-Class!
      activeSub = classSubClasses.find((s) => s.branchKey === 'hybrid') || classSubClasses[3];
    }

    return {
      activeSub,
      isAwakened,
      powerScale,
      counts,
      totalPicked,
      allSubClasses: classSubClasses,
    };
  }, [hero.baseClass, hero.talents]);

  // 1-Click Apply Recommended Sub-Class Build for all unlocked tiers (or preview/unlock Tier 1 if level < 20 in Test mode)
  const applySubClassBuild = useCallback(
    (sub: SubClassDef) => {
      soundEngine.play('skill');
      const tiers = TALENTS_DATA[hero.baseClass];
      const unlockedRecommended: string[] = [];
      tiers.forEach((tier, idx) => {
        if (hero.level >= tier.lvl && sub.recommendedTalents[idx]) {
          unlockedRecommended.push(sub.recommendedTalents[idx]);
        }
      });

      if (unlockedRecommended.length === 0) {
        showToast(
          `Подкласс «${sub.name}»: первый Тир талантов откроется на 20 уровне героя (сейчас Ур. ${hero.level})!`,
          'info'
        );
        return;
      }

      setHero((prev) => ({
        ...prev,
        talents: unlockedRecommended,
      }));
      showToast(
        `${sub.icon} Пробужден Подкласс «${sub.name}» (${unlockedRecommended.length}/${tiers.length} рун активировано)!`,
        'success'
      );
    },
    [hero.baseClass, hero.level, showToast]
  );

  // Derived calculated stats
  const computed = React.useMemo(() => {
    const cls = CLASSES[hero.baseClass];
    const lvlBonus = hero.level - 1;
    const setCounts: Record<string, number> = {};

    (Object.keys(hero.equipment) as SlotId[]).forEach((key) => {
      const item = hero.equipment[key];
      if (item && item.setId && item.id !== 'blocked') {
        setCounts[item.setId] = (setCounts[item.setId] || 0) + 1;
      }
    });

    const flags = {
      templar: (setCounts['templar'] || 0) >= 4,
      bloodied: (setCounts['bloodied'] || 0) >= 4,
      void: (setCounts['void'] || 0) >= 4,
      storm: (setCounts['storm'] || 0) >= 4,
    };

    const total = {
      str: hero.baseStats.str + cls.growth.str * lvlBonus,
      agi: hero.baseStats.agi + cls.growth.agi * lvlBonus,
      end: hero.baseStats.end + cls.growth.end * lvlBonus,
      mst: hero.baseStats.mst + cls.growth.mst * lvlBonus,
      luk: hero.baseStats.luk + cls.growth.luk * lvlBonus,
      armor: 0,
      atk: 0,
      critChance: 5,
      critDmg: 150,
      dodge: 0,
      blockChance: 0,
      armorPen: 0,
      lifesteal: 0,
      counter: 0,
      thorns: 0,
      dmg_fire: 0,
      res_fire: 0,
      dmg_ice: 0,
      res_ice: 0,
      dmg_dark: 0,
      res_dark: 0,
      dmg_holy: 0,
      res_holy: 0,
    };

    const isCombat = currentScreen === 'PVE' && enemy !== null;
    const skipHead = isCombat && zoneHealth.head === 0;
    const skipChest = isCombat && zoneHealth.chest === 0;
    const skipLegs = isCombat && zoneHealth.legs === 0;

    (Object.keys(hero.equipment) as SlotId[]).forEach((key) => {
      if (skipHead && key === 'head') return;
      if (skipChest && (key === 'chest' || key === 'weapon1' || key === 'weapon2')) return;
      if (skipLegs && (key === 'boots' || key === 'belt')) return;

      const item = hero.equipment[key];
      if (item && item.stats) {
        SECONDARY_STATS.forEach((s) => {
          const val = item.stats[s];
          if (val) {
            if (s === 'dodgeChance') total.dodge += val;
            else
              (total as Record<string, number>)[s] =
                ((total as Record<string, number>)[s] || 0) + val;
          }
        });
        if (item.stats.atk) total.atk += item.stats.atk;
        if (item.stats.armor) total.armor += item.stats.armor;
        if (item.stats.blockChance) total.blockChance += item.stats.blockChance;
      }
    });

    if ((setCounts['storm'] || 0) >= 2) {
      total.luk = Math.floor(total.luk * 1.25);
      total.critChance += 10;
    }

    const w = cls.statWeights;
    let hp = Math.floor(total.end * (w.end_hp || 10));
    if (hasTalent('k2a')) hp = Math.floor(hp * 1.22);
    if (hasTalent('b2a')) hp = Math.floor(hp * 1.2);
    if ((setCounts['bloodied'] || 0) >= 2) hp = Math.floor(hp * 1.18);

    let damage = Math.floor(
      total.str * (w.str_dmg || 0) +
        total.agi * (w.agi_dmg || 0) +
        total.luk * (w.luk_dmg || 0) +
        total.atk
    );
    if (hasTalent('k1b')) damage += Math.floor(total.armor * 0.15);

    total.critChance += total.luk * (w.luk_crit || 0) + total.mst * (w.mst_crit || 0);
    if (hasTalent('s3b')) total.critChance += 14;

    total.dodge += total.agi * (w.agi_dodge || 0) + total.luk * (w.luk_dodge || 0);
    if (hasTalent('s1a')) total.dodge += 6;
    if (hasTalent('s3a')) total.dodge += 10;
    if (hasTalent('r3c')) total.dodge += 10;
    if ((setCounts['void'] || 0) >= 2) total.dodge += 10;

    total.armorPen += total.mst * (w.mst_pen || 0) + total.str * (w.str_pen || 0);
    total.critDmg += total.mst * (w.mst_cdmg || 0);
    if (hasTalent('b2b')) total.critDmg += 30;
    if ((setCounts['bloodied'] || 0) >= 2) total.critDmg += 30;

    total.armor += total.str * (w.str_arm || 0);
    if (hasTalent('k3a')) total.armor = Math.floor(total.armor * 1.25);
    if (hasTalent('k5a') && hero.hp < hp * 0.35) total.armor = Math.floor(total.armor * 1.4);
    if ((setCounts['templar'] || 0) >= 2) total.armor = Math.floor(total.armor * 1.2);

    total.blockChance += total.mst * (w.mst_block || 0);
    if (hasTalent('k4b')) {
      total.blockChance += 12;
      total.thorns += 18;
    }

    // Clan Talents Tree Passive Bonuses (ct_attack, ct_bastion, ct_boss_slayer, ct_fortune, ct_forge, ct_vampiric)
    const cTalents = hero.clanTalents || DEFAULT_HERO.clanTalents || {};
    const activeEventId = hero.activeWorldEventId || 'ev_eclipse';
    const relicDawnBonusLvl = activeEventId === 'ev_relic_dawn' ? 2 : 0;

    const ctAtkLvl = (cTalents.ct_attack || 0) + relicDawnBonusLvl;
    const ctBasLvl = (cTalents.ct_bastion || 0) + relicDawnBonusLvl;
    const ctBossLvl = (cTalents.ct_boss_slayer || 0) + relicDawnBonusLvl;
    const ctFortLvl = (cTalents.ct_fortune || 0) + relicDawnBonusLvl;
    const ctForgeLvl = (cTalents.ct_forge || 0) + relicDawnBonusLvl;
    const ctVampLvl = (cTalents.ct_vampiric || 0) + relicDawnBonusLvl;

    if (ctAtkLvl > 0) {
      damage = Math.floor(damage * (1 + ctAtkLvl * 0.04));
      total.critDmg += ctAtkLvl * 8;
    }
    if (ctBasLvl > 0) {
      hp = Math.floor(hp * (1 + ctBasLvl * 0.05));
      total.armor = Math.floor(total.armor * (1 + ctBasLvl * 0.05));
    }
    if (ctBossLvl > 0) {
      total.armorPen += ctBossLvl * 4;
    }
    if (ctVampLvl > 0) {
      total.lifesteal += Math.floor(ctVampLvl * 1.5);
      total.counter += Math.floor(ctVampLvl * 1.5);
      total.thorns += Math.floor(ctVampLvl * 1.5);
    }

    // Faction Allegiance Passive Bonuses (Alliance of Light vs Dark Covenant - Level-Scaled for Smooth Stage I..III Balance)
    const heroFaction = FACTIONS[hero.faction || 'alliance'] || FACTIONS.alliance;
    const fBonuses = heroFaction.bonuses;
    const lvlElemScale = Math.max(0.15, Math.min(1.6, hero.level / 25));
    damage = Math.floor(damage * (1 + fBonuses.atkPct / 100));
    total.armor = Math.floor(total.armor * (1 + fBonuses.armorPct / 100));
    hp = Math.floor(hp * (1 + fBonuses.hpPct / 100));
    total.critChance += fBonuses.critChance;
    total.critDmg += fBonuses.critDmg;
    total.lifesteal += fBonuses.lifesteal;
    total.dmg_holy += Math.floor(fBonuses.dmgHoly * lvlElemScale);
    total.dmg_dark += Math.floor(fBonuses.dmgDark * lvlElemScale);
    total.res_dark += fBonuses.resDark;
    total.res_holy += fBonuses.resHoly;

    // Class + Faction Synergy Specialization Bonuses (Proportional to Hero Level)
    if (hero.faction === 'dark') {
      if (hero.baseClass === 'knight') total.thorns += 25;
      if (hero.baseClass === 'berserk') total.critDmg += 24;
      if (hero.baseClass === 'shadow') total.armorPen += Math.floor(hero.level * 1.1 + 4);
      if (hero.baseClass === 'ranger') total.critChance += 8;
    } else {
      if (hero.baseClass === 'knight') total.blockChance += 10;
      if (hero.baseClass === 'berserk') total.armor = Math.floor(total.armor * 1.18);
      if (hero.baseClass === 'shadow') total.dodge += 8;
      if (hero.baseClass === 'ranger') total.dmg_holy += Math.max(3, Math.floor(hero.level * 1.15));
    }

    // Clan Doctrine Passive Multiplier (vanguard, bastion, fortune)
    const activeDoctrine =
      CLAN_DOCTRINES[currentClan?.doctrine || 'vanguard'] || CLAN_DOCTRINES.vanguard;
    const doctrineMult = activeEventId === 'ev_crusade' ? 1.5 : 1.0;
    if (activeDoctrine.atkBonusPct > 0) {
      damage = Math.floor(
        damage * (1 + (activeDoctrine.atkBonusPct * doctrineMult) / 100)
      );
    }
    if (activeDoctrine.armorBonusPct > 0) {
      total.armor = Math.floor(
        total.armor * (1 + (activeDoctrine.armorBonusPct * doctrineMult) / 100)
      );
    }
    if (activeDoctrine.hpBonusPct > 0) {
      hp = Math.floor(hp * (1 + (activeDoctrine.hpBonusPct * doctrineMult) / 100));
    }

    // Active World Event Global Mutators (Scaled with Hero Level so Stage I is never 2-shot)
    if (activeEventId === 'ev_eclipse') {
      const eclipseElem = Math.max(2, Math.floor(hero.level * 0.9));
      total.dmg_holy += eclipseElem;
      total.dmg_dark += eclipseElem;
    } else if (activeEventId === 'ev_war_of_crowns') {
      const isLeading =
        (hero.faction === 'alliance' && allianceWarSharePct >= 50) ||
        (hero.faction === 'dark' && allianceWarSharePct <= 50);
      const warBoost = isLeading ? 1.12 : 1.06;
      damage = Math.floor(damage * warBoost);
      total.armor = Math.floor(total.armor * warBoost);
      hp = Math.floor(hp * warBoost);
    }

    total.armor = Math.floor(total.armor * cls.armorMult);
    total.critDmg = Math.min(280, Math.floor(total.critDmg * cls.critDmgMult));
    total.dodge = Math.floor(total.dodge * cls.dodgeMult);

    let dodgeCap = hasTalent('s1a') ? 52 : 45;
    if ((setCounts['void'] || 0) >= 2) dodgeCap = 55;
    total.dodge = Math.min(dodgeCap, total.dodge);

    const blockCap = (setCounts['templar'] || 0) >= 2 ? 58 : 50;
    total.blockChance = Math.min(blockCap, total.blockChance);
    total.critChance = Math.min(65, total.critChance);

    if (hero.deathDebuffEnd > Date.now()) {
      total.armor = Math.floor(total.armor * 0.75);
      damage = Math.floor(damage * 0.75);
    }

    if (hero.activeAltar === 'blood_pact') {
      damage = Math.floor(damage * 1.4);
      hp = Math.floor(hp * 0.7);
    } else if (hero.activeAltar === 'iron_will') {
      total.armor = Math.floor(total.armor * 1.5);
      damage = Math.floor(damage * 0.8);
    } else if (hero.activeAltar === 'shadow_step') {
      total.dodge = Math.min(55, total.dodge + 12);
      total.critChance = Math.min(65, total.critChance + 15);
      total.armor = Math.floor(total.armor * 0.6);
    } else if (hero.activeAltar === 'berserker_rage') {
      damage = Math.floor(damage * 1.75);
      total.armor = 0;
    }

    // Ascension Prestige Multiplier (+25% HP, Damage, and Armor per Ascension Rank ★)
    const ascRank = hero.ascension || 0;
    if (ascRank > 0) {
      const ascBoost = 1 + ascRank * 0.25;
      hp = Math.floor(hp * ascBoost);
      damage = Math.floor(damage * ascBoost);
      total.armor = Math.floor(total.armor * ascBoost);
    }

    // Clan Stronghold Aura Multiplier (+2.5% HP, Damage, and Armor per Clan Level)
    const clanLvl = currentClan?.level || 0;
    if (clanLvl > 0) {
      const clanAura = 1 + clanLvl * 0.025;
      hp = Math.floor(hp * clanAura);
      damage = Math.floor(damage * clanAura);
      total.armor = Math.floor(total.armor * clanAura);
    }

    // Sub-Class Awakening Passive Bonuses (scales from 35% at 1 rune -> 70% at 2 runes -> 100% at 3+ runes)
    const scBonuses = subClassInfo.activeSub.bonuses;
    const scScale = subClassInfo.powerScale;
    let scGoldExpBonus = 0;
    if (scScale > 0) {
      if (scBonuses.atkPct) {
        damage = Math.floor(damage * (1 + (scBonuses.atkPct * scScale) / 100));
      }
      if (scBonuses.armorPct) {
        total.armor = Math.floor(total.armor * (1 + (scBonuses.armorPct * scScale) / 100));
      }
      if (scBonuses.hpPct) {
        hp = Math.floor(hp * (1 + (scBonuses.hpPct * scScale) / 100));
      }
      if (scBonuses.critChance) {
        total.critChance += scBonuses.critChance * scScale;
      }
      if (scBonuses.critDmg) {
        total.critDmg += Math.floor(scBonuses.critDmg * scScale);
      }
      if (scBonuses.dodge) {
        total.dodge = Math.min(dodgeCap, total.dodge + scBonuses.dodge * scScale);
      }
      if (scBonuses.blockChance) {
        total.blockChance = Math.min(
          blockCap,
          total.blockChance + Math.floor(scBonuses.blockChance * scScale)
        );
      }
      if (scBonuses.armorPenPct) {
        total.armorPen = Math.floor(
          total.armorPen * (1 + (scBonuses.armorPenPct * scScale) / 100) +
            hero.level * 0.25 * scScale
        );
      }
      if (scBonuses.lifesteal) {
        total.lifesteal += Math.ceil(scBonuses.lifesteal * scScale);
      }
      if (scBonuses.thorns) {
        total.thorns += Math.floor(scBonuses.thorns * scScale);
      }
      if (scBonuses.counter) {
        total.counter += Math.ceil(scBonuses.counter * scScale);
      }
      if (scBonuses.goldExpPct) {
        scGoldExpBonus = (scBonuses.goldExpPct * scScale) / 100;
      }
    }

    const raidEventBonus = activeEventId === 'ev_eclipse' ? 0.25 : 0;
    const goldEventBonus = activeEventId === 'ev_relic_dawn' ? 0.25 : 0;
    const forgeEventDiscount = activeEventId === 'ev_crusade' ? 0.25 : 0;

    return {
      hp: Math.max(1, hp),
      damage: Math.max(1, damage),
      armor: Math.max(0, total.armor),
      armorPen: Math.floor(total.armorPen),
      critChance: Number(total.critChance.toFixed(1)),
      critDmg: Math.floor(total.critDmg),
      dodge: Number(total.dodge.toFixed(1)),
      blockChance: Math.floor(total.blockChance),
      str: total.str,
      agi: total.agi,
      end: total.end,
      mst: total.mst,
      luk: total.luk,
      lifesteal: total.lifesteal,
      counter: total.counter,
      thorns: total.thorns,
      dmg_fire: total.dmg_fire,
      res_fire: total.res_fire,
      dmg_ice: total.dmg_ice,
      res_ice: total.res_ice,
      dmg_dark: total.dmg_dark,
      res_dark: total.res_dark,
      dmg_holy: total.dmg_holy,
      res_holy: total.res_holy,
      setCounts,
      flags,
      clanBonusPct: (currentClan?.level || 0) * 2.5,
      ctBossDmgMult:
        1 +
        ctBossLvl * 0.08 +
        (fBonuses.raidDmgPct + activeDoctrine.raidBonusPct) / 100 +
        raidEventBonus,
      ctGoldExpMult:
        1 +
        ctFortLvl * 0.06 +
        (fBonuses.goldExpPct + activeDoctrine.goldBonusPct) / 100 +
        goldEventBonus +
        scGoldExpBonus,
      ctRelicBonus: ctFortLvl * 1.5 + (activeDoctrine.id === 'fortune' ? 8 : 0),
      ctForgeCostMult: Math.max(0.4, 1 - ctForgeLvl * 0.03 - forgeEventDiscount),
      ctForgeChanceBonus: ctForgeLvl * 2 + (activeEventId === 'ev_crusade' ? 10 : 0),
    };
  }, [
    hero,
    currentScreen,
    enemy,
    zoneHealth,
    hasTalent,
    currentClan,
    allianceWarSharePct,
    subClassInfo,
  ]);

  // Generate Enemy for Floor (with 3-Stage Tactical Pacing so fights take 5-8 tactical turns instead of 1-2 hits)
  const generateEnemyForFloor = useCallback(
    (floorLevel: number): EnemyEntity => {
      const stage = getStageForFloor(floorLevel);
      const ascRank = hero.ascension || 0;
      const ascEnemyMult = Math.pow(1.42, ascRank);

      const isMegaBoss = floorLevel % 10 === 0;
      const isMiniBoss = floorLevel % 5 === 0 && !isMegaBoss;

      let mobData: { id: number; name: string; icon: string; themeColor: string };
      if (isMegaBoss) {
        const bossKey = floorLevel > 100 ? ((Math.floor(floorLevel / 10) - 1) % 10 + 1) * 10 : floorLevel;
        mobData = BOSSES[bossKey] || BOSSES[10];
      } else {
        // Stage I uses Mobs 1..10 (B_1..B_10); Stage II & III unlock High-Content Mobs 11..20 (B_11..B_20)
        const stagePool =
          stage.id === 1
            ? NORMAL_MOBS.slice(0, 10)
            : stage.id === 2
            ? NORMAL_MOBS.slice(10, 20)
            : NORMAL_MOBS;
        const normalFloorCount = floorLevel - Math.floor(floorLevel / 10);
        const mobIndex = Math.max(0, (normalFloorCount - 1) % stagePool.length);
        mobData = stagePool[mobIndex];
      }

      let name = mobData.name;
      if (ascRank > 0) name = `[★${ascRank}] ${name}`;
      if (isMegaBoss) name = `👑 ${name}`;
      else if (isMiniBoss) name = `☠️ ${name} (Элита)`;

      // Balanced 3-stage tactical curve: Normal mobs ~5-6 turns, Mini-Bosses ~7-9 turns, Mega-Bosses ~10-13 turns
      const hpGrowth = 1 + floorLevel * 0.082 + Math.pow(floorLevel, 1.22) * 0.024;
      const atkGrowth = 1 + floorLevel * 0.056 + Math.pow(floorLevel, 1.15) * 0.012;
      let hp = Math.floor((155 + floorLevel * 34) * hpGrowth * stage.hpScale * ascEnemyMult);
      let atk = Math.floor((11 + floorLevel * 3.1) * atkGrowth * stage.atkScale * ascEnemyMult);
      let armor = Math.floor((6 + floorLevel * 2.25) * (1 + floorLevel * 0.042) * stage.atkScale * ascEnemyMult);

      if (isMiniBoss) {
        hp = Math.floor(hp * 1.55);
        atk = Math.floor(atk * 1.28);
        armor = Math.floor(armor * 1.25);
      }
      if (isMegaBoss) {
        hp = Math.floor(hp * 2.45);
        atk = Math.floor(atk * 1.52);
        armor = Math.floor(armor * 1.48);
      }

      // Assign High-Content Combat Mutator in Stage II (Floors 31-70) & Stage III (Floors 71-100+)
      let mutator: EnemyMutatorDef | undefined;
      if (stage.id >= 2 || (ascRank > 0 && (isMiniBoss || isMegaBoss))) {
        const availableMutators = ENEMY_MUTATORS.filter((m) => m.minStage <= Math.max(2, stage.id));
        mutator = availableMutators[(floorLevel * 7 + ascRank) % availableMutators.length];
      }

      const zones: ZoneId[] = ['head', 'chest', 'legs'];
      const baseEnemy: EnemyEntity = {
        name,
        floor: floorLevel,
        mobId: mobData.id,
        icon: mobData.icon,
        themeColor: mobData.themeColor,
        isBoss: isMegaBoss,
        isMiniBoss,
        isRaid: false,
        stageId: stage.id,
        mutator,
        hp,
        maxHp: hp,
        nextAtkZone: zones[Math.floor(Math.random() * 3)],
        turnCounter: 1,
        stats: {
          atk,
          armor,
          critChance: stage.id === 3 ? 16 : stage.id === 2 ? 10 : 5,
          dodge: stage.id === 3 ? 12 : stage.id === 2 ? 8 : 4,
          armorPen: Math.floor(floorLevel * (stage.id >= 2 ? 0.85 : 0.5)),
        },
      };

      // Apply Mutator modifiers to Enemy stats
      if (mutator) {
        if (mutator.id === 'flame_shell') {
          baseEnemy.stats.dmg_fire = Math.floor(floorLevel * 2.2);
          baseEnemy.stats.res_fire = 70;
          baseEnemy.stats.res_ice = -40;
        } else if (mutator.id === 'frost_armor') {
          baseEnemy.stats.armor = Math.floor(baseEnemy.stats.armor * 1.4);
          baseEnemy.stats.dmg_ice = Math.floor(floorLevel * 1.8);
          baseEnemy.stats.res_ice = 70;
          baseEnemy.stats.res_fire = -40;
        } else if (mutator.id === 'armor_breaker') {
          baseEnemy.stats.armorPen = Math.floor(baseEnemy.stats.armorPen * 1.6 + floorLevel);
          baseEnemy.stats.critChance += 12;
        } else if (mutator.id === 'void_curse') {
          baseEnemy.stats.dodge += 18;
          baseEnemy.stats.dmg_dark = Math.floor(floorLevel * 2.5);
          baseEnemy.stats.res_dark = 65;
          baseEnemy.stats.res_holy = -50;
        } else if (mutator.id === 'titan_fury') {
          baseEnemy.hp = Math.floor(baseEnemy.hp * 1.3);
          baseEnemy.maxHp = baseEnemy.hp;
          baseEnemy.stats.critChance += 25;
        }
      } else if (isMegaBoss || isMiniBoss) {
        const elems = ['fire', 'ice', 'dark', 'holy'] as const;
        const randElem = elems[floorLevel % elems.length];
        baseEnemy.stats[`dmg_${randElem}`] = Math.floor(floorLevel * 1.5);
        baseEnemy.stats[`res_${randElem}`] = 50;
        const weakMap: Record<string, 'fire' | 'ice' | 'dark' | 'holy'> = {
          fire: 'ice',
          ice: 'fire',
          dark: 'holy',
          holy: 'dark',
        };
        baseEnemy.stats[`res_${weakMap[randElem]}`] = -30;
      }

      return baseEnemy;
    },
    [hero.ascension]
  );

  // Init PvE Combat
  const initPveCombat = useCallback(
    (targetFloor?: number) => {
      const f = targetFloor ?? hero.floor;
      const newEnemy = generateEnemyForFloor(f);
      setCombatMode('pve');
      setEnemy(newEnemy);
      setAtkZone(null);
      setDefZone(null);
      setSkillCooldown(0);
      setEnemyStunned(false);
      setCombo(0);
      setZoneHealth({ head: 3, chest: 3, legs: 3 });
      setEnemyZoneHealth({ head: 3, chest: 3, legs: 3 });
      setShadowCritReady(false);
      setBloodiedUndying(false);
      setBloodiedLifesteal(false);
      setPoisonStacks(0);
      setEnemyTurns(0);
      setConsumableUsedThisTurn(false);
      setCombatLogs([
        {
          id: `init-${Date.now()}`,
          text: `Этаж ${f}: ${newEnemy.name} преграждает путь!`,
          tone: 'sys',
        },
      ]);

      if (newEnemy.isBoss && !hero.activeAltar) {
        const offeredId =
          hero.altarOffers[f] ||
          BOSS_EVENTS[Math.floor(Math.random() * BOSS_EVENTS.length)].id;
        setBossEventModalId(offeredId);
      }
    },
    [hero.floor, hero.activeAltar, hero.altarOffers, generateEnemyForFloor]
  );

  useEffect(() => {
    if (!enemy) {
      initPveCombat(hero.floor);
    }
  }, [enemy, hero.floor, initPveCombat]);

  const addPopup = (target: 'hero' | 'enemy', text: string, colorClass: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    const maxPopups = perfMode === 'lite' ? 2 : 6;
    setPopups((prev) => [...prev.slice(-(maxPopups - 1)), { id, target, text, colorClass }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, perfMode === 'lite' ? 600 : 850);
  };

  const pushLog = (text: string, tone: CombatLogItem['tone'] = 'normal') => {
    const maxLogs = perfMode === 'lite' ? 12 : 24;
    setCombatLogs((prev) => [
      ...prev.slice(-maxLogs),
      { id: `${Date.now()}-${Math.random()}`, text, tone },
    ]);
  };

  const createDynamicItem = useCallback(
    (
      baseTemplateId: string,
      targetLevel: number,
      rarity: Rarity,
      isBoss = false,
      isRaid = false
    ): GameItem => {
      const baseItem = itemsDb[baseTemplateId] || INITIAL_ITEMS_DB['base_sword'];
      const newItem: GameItem = JSON.parse(JSON.stringify(baseItem));
      newItem.id = `${baseTemplateId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      if (baseItem.imgPool && baseItem.imgPool.length > 0) {
        newItem.imageId =
          baseItem.imgPool[Math.floor(Math.random() * baseItem.imgPool.length)];
      }
      // Separate gearLvl (Floor/Hero drop tier 1..100+) from lvl (Blacksmith temper +1..+20)
      newItem.gearLvl = Math.max(1, targetLevel);
      newItem.lvl = isRaid ? 3 : isBoss ? 2 : 1;
      newItem.inShop = false;
      newItem.dropOnly = true;
      newItem.rarity = rarity;

      const rarities: Record<Rarity, number> = {
        common: 1.0,
        rare: 1.24,
        epic: 1.52,
        legendary: 1.88,
        relic: 2.35,
      };
      const rMult = rarities[rarity] || 1.0;
      const stageBonus = targetLevel >= 71 ? 1.48 : targetLevel >= 31 ? 1.22 : 1.0;
      const statMult =
        (1 + targetLevel * 0.115 + Math.pow(targetLevel, 1.18) * 0.022) * stageBonus;
      const finalMult = statMult * rMult * (0.95 + Math.random() * 0.12);

      (Object.keys(newItem.stats) as (keyof ItemStats)[]).forEach((s) => {
        const val = newItem.stats[s];
        if (val) {
          if (['critChance', 'dodgeChance', 'blockChance'].includes(String(s))) {
            newItem.stats[s] = Math.min(24, Math.max(2, Math.ceil(val * (1 + rMult * 0.35 + targetLevel * 0.018))));
          } else if (['lifesteal', 'counter', 'thorns'].includes(String(s))) {
            newItem.stats[s] = Math.min(28, Math.max(2, Math.ceil(val * (1 + rMult * 0.32 + targetLevel * 0.014))));
          } else if (String(s).startsWith('res_')) {
            newItem.stats[s] = Math.min(60, Math.max(5, Math.ceil(val * (1 + rMult * 0.32))));
          } else {
            newItem.stats[s] = Math.max(1, Math.ceil(val * finalMult));
          }
        }
      });

      const extraStatsCount =
        { common: 0, rare: 1, epic: 2, legendary: 3, relic: 4 }[rarity] || 0;
      const possibleStats = SECONDARY_STATS.filter((s) => !newItem.stats[s]);

      for (let i = 0; i < extraStatsCount; i++) {
        if (possibleStats.length === 0) break;
        const idx = Math.floor(Math.random() * possibleStats.length);
        const statName = possibleStats[idx];
        possibleStats.splice(idx, 1);

        let sVal = 0;
        if (String(statName).startsWith('dmg_')) {
          sVal = Math.max(3, Math.floor(3.8 * finalMult));
        } else if (String(statName).startsWith('res_')) {
          sVal = Math.min(55, Math.max(6, Math.floor(9 * rMult + targetLevel * 0.32)));
        } else if (
          ['critChance', 'dodgeChance', 'lifesteal', 'counter', 'thorns'].includes(
            String(statName)
          )
        ) {
          sVal = Math.min(22, Math.max(2, Math.floor(3 * rMult + targetLevel * 0.15)));
        } else if (statName === 'critDmg') {
          sVal = Math.min(90, Math.max(10, Math.floor(10 * rMult + targetLevel * 0.5)));
        } else if (statName === 'armorPen') {
          sVal = Math.max(2, Math.floor(2.8 * finalMult));
        } else {
          sVal = Math.max(1, Math.floor(2.0 * finalMult));
        }

        newItem.stats[statName] = Math.max(1, sVal);
      }

      if (isBoss) {
        const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
        newItem.name = `✨ ${prefix} ${baseItem.name}`;
      }
      if (isRaid) {
        const classSetMap: Record<ClassId, 'templar' | 'bloodied' | 'void' | 'storm'> = {
          knight: 'templar',
          berserk: 'bloodied',
          shadow: 'void',
          ranger: 'storm',
        };
        newItem.setId = classSetMap[hero.baseClass];
      }

      newItem.price = Math.floor(baseItem.price * (1 + targetLevel * 0.22) * rMult * 1.4);
      setItemsDb((prev) => ({ ...prev, [newItem.id]: newItem }));
      return newItem;
    },
    [itemsDb, hero.baseClass]
  );

  const handleCombatWin = useCallback(
    (defeatedEnemy: EnemyEntity) => {
      soundEngine.play('win');

      if (combatMode === 'pvp') {
        const rewardRating = defeatedEnemy.ratingReward || 28;
        const goldGained = Math.floor((150 + hero.level * 15) * computed.ctGoldExpMult);
        setHero((prev) => ({
          ...prev,
          rating: prev.rating + rewardRating,
          gold: prev.gold + goldGained,
        }));
        setVictoryModal({
          title: 'ПОБЕДА НА АРЕНЕ!',
          rewardsText: `Рейтинг: +${rewardRating} 🏆 · Золото: +${goldGained} 💰`,
          droppedItem: null,
        });
        return;
      }

      const isRaid = defeatedEnemy.isRaid;
      const stage = getStageForFloor(defeatedEnemy.floor);
      const ascRank = hero.ascension || 0;
      const ascGoldMult = (1 + ascRank * 0.35) * computed.ctGoldExpMult;

      let goldGained = isRaid
        ? Math.floor((hero.level * 65 + 220) * ascGoldMult)
        : Math.floor(
            (28 + hero.floor * 9 + Math.floor(Math.pow(hero.floor, 1.25) * 2.2)) *
              stage.goldScale *
              ascGoldMult
          );
      let expGained = isRaid
        ? 0
        : Math.floor(
            (32 + hero.floor * 12 + Math.floor(Math.pow(hero.floor, 1.18) * 1.8)) *
              stage.expScale *
              computed.ctGoldExpMult
          );

      if (!isRaid) {
        if (defeatedEnemy.mutator?.id === 'titan_fury') {
          goldGained *= 2;
          expGained *= 2;
        }
        if (defeatedEnemy.isMiniBoss) {
          goldGained *= 2;
          expGained *= 2;
        }
        if (defeatedEnemy.isBoss) {
          goldGained *= 4;
          expGained *= 3;
        }
        if (hasTalent('r1b')) goldGained = Math.floor(goldGained * 1.35);
      }

      let gemsGained = 0;
      let ticketsGained = 0;
      if (isRaid && defeatedEnemy.raidData) {
        gemsGained = defeatedEnemy.raidData.gemReward;
        if (hasTalent('r3b')) gemsGained = Math.ceil(gemsGained * 1.35);
      } else if (defeatedEnemy.isBoss) {
        ticketsGained = 1;
        if (stage.id >= 2) {
          gemsGained = stage.id === 3 ? 3 : 1;
        }
      }

      // Check loot drop (with Stage II & Stage III Relic bonus + Ascension + Clan Fortune bonus)
      let dropChance = 0;
      let rarity: Rarity = 'common';
      let isBossDrop = false;
      const uckBonus =
        computed.luk * (CLASSES[hero.baseClass].statWeights.luk_drop || 0.1);
      const relicBonusChance =
        (hasTalent('r2b') ? 30 : 10) +
        stage.relicBonusChance +
        ascRank * 10 +
        computed.ctRelicBonus;

      if (isRaid && defeatedEnemy.raidData) {
        dropChance = 100;
        isBossDrop = true;
        rarity =
          defeatedEnemy.raidData.id === 'raid_1'
            ? 'epic'
            : defeatedEnemy.raidData.id === 'raid_2'
            ? 'legendary'
            : 'relic';
      } else if (defeatedEnemy.isBoss) {
        dropChance = 100;
        isBossDrop = true;
        const r = Math.random() * 100;
        rarity = r < relicBonusChance ? 'relic' : r < 58 ? 'legendary' : 'epic';
      } else if (defeatedEnemy.isMiniBoss) {
        dropChance = 50 + uckBonus * 2;
        const r = Math.random() * 100;
        rarity =
          stage.id === 3 && r < 12 + computed.ctRelicBonus
            ? 'relic'
            : r < 18 + stage.relicBonusChance
            ? 'legendary'
            : r < 55
            ? 'epic'
            : 'rare';
      } else {
        dropChance = 28 + uckBonus;
        const r = Math.random() * 100;
        rarity =
          stage.id >= 2 && r < 5 + computed.ctRelicBonus * 0.5
            ? 'legendary'
            : r < 12 + stage.id * 4
            ? 'epic'
            : r < 48
            ? 'rare'
            : 'common';
      }

      let droppedItem: GameItem | null = null;
      if (Math.random() * 100 <= dropChance) {
        const pool = [
          'base_sword',
          'base_greatsword',
          'base_dagger',
          'base_bow',
          'base_chest',
          'base_shield',
          'base_head',
          'base_boots',
          'base_ring',
          'base_belt',
          'base_amulet',
        ].filter((id) => {
          const it = INITIAL_ITEMS_DB[id];
          return it && (!it.allowedClasses || it.allowedClasses.includes(hero.baseClass));
        });
        const baseTemplate = pool[Math.floor(Math.random() * pool.length)];
        const isMythicRaid = isRaid && defeatedEnemy.raidData?.id === 'raid_4';
        const targetLvl = isRaid
          ? Math.max(1, hero.level) + (isMythicRaid ? 5 : 2)
          : defeatedEnemy.floor + ascRank * 5;
        droppedItem = createDynamicItem(
          baseTemplate,
          targetLvl,
          rarity,
          isBossDrop,
          isRaid
        );
      }

      let levelUpMsg = '';
      setHero((prev) => {
        let nextExp = prev.exp + expGained;
        let nextLvl = prev.level;
        let nextExpReq = prev.expNext;
        let nextPoints = prev.unspentPoints;
        let leveledUp = false;

        while (nextExp >= nextExpReq && !isRaid) {
          nextExp -= nextExpReq;
          nextLvl += 1;
          nextPoints += 3;
          nextExpReq = getExpReq(nextLvl);
          leveledUp = true;
          levelUpMsg = ` · ⬆️ УРОВЕНЬ ${nextLvl} (+3 очка и 100% HP)!`;
        }

        const nextInv = [...prev.inventory];
        const maxSlots = prev.bagCapacity || 15;
        let extraGold = 0;
        if (droppedItem) {
          if (nextInv.length < maxSlots) {
            nextInv.push(droppedItem.id);
            if (
              isBossDrop &&
              hasTalent('r5b') &&
              Math.random() < 0.25 &&
              nextInv.length < maxSlots
            ) {
              nextInv.push(droppedItem.id);
            }
          } else {
            extraGold = Math.floor(droppedItem.price * 0.5);
          }
        }

        const nextMaxFloor =
          !isRaid && prev.floor === prev.maxFloor && prev.maxFloor < 100
            ? prev.maxFloor + 1
            : prev.maxFloor;
        const nextFloor =
          !isRaid && prev.floor === prev.maxFloor && prev.maxFloor < 100
            ? prev.maxFloor + 1
            : prev.floor;

        const nextQuests = { ...prev.quests };
        if (!isRaid && nextQuests.kill_mobs && !nextQuests.kill_mobs.claimed) {
          nextQuests.kill_mobs = {
            ...nextQuests.kill_mobs,
            progress: Math.min(
              DAILY_QUESTS.kill_mobs.target,
              nextQuests.kill_mobs.progress + 1
            ),
          };
        }

        return {
          ...prev,
          hp: leveledUp ? computed.hp : prev.hp,
          gold: prev.gold + goldGained + extraGold,
          gems: prev.gems + gemsGained,
          tickets: prev.tickets + ticketsGained,
          exp: nextExp,
          level: nextLvl,
          expNext: nextExpReq,
          unspentPoints: nextPoints,
          inventory: nextInv,
          maxFloor: nextMaxFloor,
          floor: nextFloor,
          quests: nextQuests,
          pveFights: prev.pveFights + (isRaid ? 0 : 1),
        };
      });

      setVictoryModal({
        title: isRaid ? 'РЕЙД ЗАВЕРШЕН!' : 'ВРАГ ПОВЕРЖЕН!',
        rewardsText: `+${goldGained} 💰${expGained > 0 ? ` · +${expGained} EXP` : ''}${
          gemsGained > 0 ? ` · +${gemsGained} 💎` : ''
        }${ticketsGained > 0 ? ` · +${ticketsGained} 🎟️` : ''}${levelUpMsg}`,
        droppedItem,
      });
    },
    [
      combatMode,
      hero.level,
      hero.floor,
      hero.baseClass,
      hero.ascension,
      computed.hp,
      computed.luk,
      computed.ctGoldExpMult,
      computed.ctRelicBonus,
      hasTalent,
      createDynamicItem,
    ]
  );

  // Plan next enemy intent
  const getNextEnemyIntent = useCallback(
    (curEnemy: EnemyEntity, nextTurnCount: number): ZoneId | 'ULTIMATUM' | 'ENRAGE' => {
      const delay = hasTalent('r2c') ? 2 : 0;
      const zones: ZoneId[] = ['head', 'chest', 'legs'];
      if (curEnemy.isRaid) {
        const turnsLeft = 15 + delay - nextTurnCount;
        if (turnsLeft <= 0) return 'ENRAGE';
        if (nextTurnCount % 4 === 0) return 'ULTIMATUM';
        return zones[Math.floor(Math.random() * 3)];
      }
      const ultMod = (nextTurnCount - delay) % 4;
      if (curEnemy.isBoss && ultMod === 0 && nextTurnCount > delay) {
        return 'ULTIMATUM';
      }
      return zones[Math.floor(Math.random() * 3)];
    },
    [hasTalent]
  );

  // Execute turn (with full 60-talent & 4-piece set bonus wiring + Fair Play anti-exploit checks)
  const executeTurn = () => {
    if (isTurnExecuting || !atkZone || !defZone || !enemy || hero.hp <= 0) return;
    setIsTurnExecuting(true);
    setConsumableUsedThisTurn(false);

    const heroAtkZone = atkZone;
    const heroDefZone = defZone;
    setAtkZone(null);
    setDefZone(null);

    const zNameRu: Record<string, string> = {
      head: 'Голову',
      chest: 'Торс',
      legs: 'Ноги',
      ULTIMATUM: 'ВСЕ ЗОНЫ (УЛЬТИМАТУМ)',
      ENRAGE: 'ЯРОСТЬ (ИНСТАКИЛЛ)',
    };

    const eAtkZone = enemy.nextAtkZone;
    const zones: ZoneId[] = ['head', 'chest', 'legs'];
    const eDefZone = zones[Math.floor(Math.random() * 3)];

    if (skillCooldown > 0) setSkillCooldown((c) => Math.max(0, c - 1));
    if (allyVolleyCooldown > 0) setAllyVolleyCooldown((c) => Math.max(0, c - 1));

    const nextEnemyTurns = enemyTurns + 1;
    setEnemyTurns(nextEnemyTurns);

    let stunnedThisTurn = enemyStunned;
    if (hasTalent('r1c') && hero.baseClass === 'ranger' && nextEnemyTurns % 4 === 0) {
      stunnedThisTurn = true;
      pushLog('ЛОВЧИЙ! Враг замедлен и пропускает ход.', 'sys');
    }

    // 1. Hero attacks Enemy
    const isHeroDodged = Math.random() * 100 < (enemy.stats.dodge || 0);
    let hDmg = 0;
    let hType: 'normal' | 'crit' | 'dodge' | 'block' = 'normal';
    let elemBonusStr = '';

    if (isHeroDodged) {
      hType = 'dodge';
      soundEngine.play('dodge');
    } else {
      let baseAtk = computed.damage;
      let cChance = computed.critChance;
      let armPen = computed.armorPen;
      let cDmg = computed.critDmg;

      if (combo > 0) baseAtk = Math.floor(baseAtk * (1 + Math.min(0.45, combo * 0.15)));
      if (hasTalent('k3b') || hasTalent('r3a')) baseAtk = Math.floor(baseAtk * 1.18);
      if (hasTalent('k1c') && hero.baseClass === 'knight') {
        armPen += Math.floor(enemy.stats.armor * 0.25);
      }

      // Clan Talent Boss Slayer bonus against Bosses, Raids & Clan Bosses
      if (enemy.isBoss || enemy.isRaid || enemy.isClanBoss) {
        baseAtk = Math.floor(baseAtk * computed.ctBossDmgMult);
      }

      // Universal Weak-Point Mechanic: Shattered Enemy Zone Armor (0/3) grants +20% DMG (+35% with b2c) & +25% Armor Pen!
      if (enemyZoneHealth[heroAtkZone] === 0) {
        if (hasTalent('b2c') && hero.baseClass === 'berserk') {
          baseAtk = Math.floor(baseAtk * 1.35);
        } else {
          baseAtk = Math.floor(baseAtk * 1.2);
        }
        armPen += Math.floor(enemy.stats.armor * 0.25);
      }

      if (hero.baseClass === 'berserk') {
        const missingPct = Math.max(0, (computed.hp - hero.hp) / computed.hp);
        const stacks = Math.floor(missingPct * 10);
        const rageMult =
          1 + (hasTalent('b3b') ? 0.4 : 0) + (computed.flags.bloodied ? 0.35 : 0);
        baseAtk = Math.floor(baseAtk * (1 + stacks * 0.035 * rageMult));
        cChance = Math.min(65, cChance + stacks * 1.5 * rageMult);
        if (hasTalent('b5b')) cDmg += Math.min(55, Math.floor(stacks * 5.5));
        if (hasTalent('b3c')) armPen += Math.floor(enemy.stats.armor * 0.25);
        if (hasTalent('b5c')) armPen += Math.floor(enemy.stats.armor * 0.4);
      }

      if (hero.baseClass === 'shadow') {
        if (shadowCritReady) {
          cChance = Math.min(65, cChance + 35);
          setShadowCritReady(false);
          if (computed.flags.void) armPen += Math.floor(enemy.stats.armor * 0.35);
        }
        if (hasTalent('s1b') && enemy.hp >= enemy.maxHp * 0.8) {
          cChance = Math.min(65, cChance + 35);
          baseAtk = Math.floor(baseAtk * 1.2);
        }
      }

      if (hero.baseClass === 'ranger') {
        armPen += Math.floor(enemy.stats.armor * 0.25);
        if (heroAtkZone === 'head') {
          if (hasTalent('r1a')) cChance = Math.min(65, cChance + 20);
          if (hasTalent('r4a')) cDmg += 35;
          if (computed.flags.storm) {
            cDmg += 45;
            if (Math.random() < 0.25) {
              stunnedThisTurn = true;
              setEnemyStunned(true);
              pushLog('⚡ ВЛАСТЕЛИН БУРИ! Выстрел в голову оглушил врага!', 'skill');
            }
          }
        }
      }

      const isCrit = Math.random() * 100 < cChance;
      if (isCrit) {
        if (hasTalent('r2a') && hero.baseClass === 'ranger') {
          armPen += Math.floor(enemy.stats.armor * 0.4);
        }
        baseAtk = Math.floor(baseAtk * (Math.min(280, cDmg) / 100));
        if (hasTalent('b4c') && hero.baseClass === 'berserk') {
          baseAtk = Math.floor(baseAtk * 1.2);
        }
      }

      const defArmor = Math.max(0, enemy.stats.armor - armPen);
      const isBlocked = heroAtkZone === eDefZone;
      let blockMult = 1.8;
      if (isBlocked) {
        if (hasTalent('s2b') && hero.baseClass === 'shadow') blockMult = 0.9;
        else if (hasTalent('k5c') && hero.baseClass === 'knight') blockMult = 1.15;
      }
      const mitigation = isBlocked ? Math.floor(defArmor * blockMult) : Math.floor(defArmor * 0.5);
      let physDmg = Math.max(Math.floor(baseAtk * 0.15), baseAtk - mitigation);
      if (isBlocked && hasTalent('k5c') && hero.baseClass === 'knight') {
        physDmg = Math.floor(physDmg * 1.35);
      }

      // Shatter Enemy Zone Armor Durability on unblocked hits (all classes can break enemy zone armor!)
      if (!isBlocked) {
        let enemyDurLoss = 1;
        if (hero.baseClass === 'berserk' && hasTalent('b1c')) enemyDurLoss = 2;
        if (hero.baseClass === 'berserk' && hasTalent('b4c') && isCrit) enemyDurLoss = 3;
        setEnemyZoneHealth((prev) => {
          const cur = prev[heroAtkZone];
          if (cur <= 0) return prev;
          const nextVal = Math.max(0, cur - enemyDurLoss);
          if (nextVal === 0) {
            pushLog(
              `💥 БРОНЯ ВРАГА В ЗОНЕ «${zNameRu[heroAtkZone].toUpperCase()}» ПРОБИТА (УЯЗВИМОСТЬ +20% УРОНА)!`,
              'crit'
            );
          }
          return { ...prev, [heroAtkZone]: nextVal };
        });
      }

      // Shadow s5b: +45% finishing damage against targets below 30% HP
      if (
        hasTalent('s5b') &&
        hero.baseClass === 'shadow' &&
        enemy.hp / enemy.maxHp < 0.3
      ) {
        physDmg = Math.floor(physDmg * 1.45);
        pushLog('🗡️ ПРИГОВОР АССАСИНА! Урон по ослабленной цели (<30% HP) увеличен на +45%!', 'crit');
      }

      let elemTotal = 0;
      const elemParts: string[] = [];
      (['fire', 'ice', 'dark', 'holy'] as const).forEach((el) => {
        const rawEl = computed[`dmg_${el}`] || 0;
        if (rawEl > 0) {
          const res = enemy.stats[`res_${el}`] || 0;
          const act = Math.floor(rawEl * (1 - res / 100));
          if (act > 0) {
            elemTotal += act;
            const ic = el === 'fire' ? '🔥' : el === 'ice' ? '❄️' : el === 'dark' ? '☠️' : '☀️';
            elemParts.push(`+${act}${ic}`);
          }
        }
      });

      hDmg = physDmg + elemTotal;
      if (elemParts.length > 0) elemBonusStr = ` (${elemParts.join(' ')})`;
      hType = isCrit ? 'crit' : isBlocked ? 'block' : 'normal';

      if (hType === 'crit') {
        soundEngine.play('crit');
        setScreenShake(true);
        setTimeout(() => setScreenShake(false), 350);
      } else if (hType === 'block') {
        soundEngine.play('block');
      } else {
        soundEngine.play('hit');
      }
    }

    setHeroClash(true);
    triggerCombatAnim('hero', 'attack', 420);
    setTimeout(() => setHeroClash(false), 260);

    setTimeout(() => {
      let nextEnemyHp = Math.max(0, enemy.hp - hDmg);
      setCombo((c) => (hDmg > 0 ? c + (hasTalent('b1b') ? 2 : 1) : c));

      if (hType === 'dodge') {
        triggerCombatAnim('enemy', 'dodge', 480);
        addPopup('enemy', 'УВОРОТ', 'text-sky-400');
      } else if (hType === 'crit') {
        triggerCombatAnim('enemy', 'crit', 520);
        addPopup('enemy', `КРИТ -${hDmg}`, 'text-amber-400');
      } else if (hType === 'block') {
        triggerCombatAnim('enemy', 'block', 460);
        addPopup('enemy', `БЛОК -${hDmg}`, 'text-zinc-300');
      } else {
        triggerCombatAnim('enemy', 'hit', 420);
        addPopup('enemy', `-${hDmg}`, 'text-rose-400');
      }

      // Co-Op Clan Vanguard Allied Strike during Clan Boss Siege or Joint Faction Raid (Only real clanmates!)
      let allyStrikeDmg = 0;
      let allyHelperName = enemy.lastAllyHelper;
      if ((enemy.isClanBoss || enemy.isJointRaid) && hDmg > 0) {
        const allies = (currentClan?.members || []).filter((m) => m.id !== hero.id);
        if (allies.length > 0) {
          const pickedAlly = allies[(enemy.turnCounter + Math.floor(hDmg)) % allies.length];
          allyHelperName = pickedAlly.name;
          const isVanguardBossBonus =
            (enemy.clanBossData?.id === 'cb_2' || enemy.isJointRaid) && combo >= 2;
          const doctrineVanguardBonus = currentClan?.doctrine === 'vanguard' ? 0.15 : 0;
          const synergyMult =
            (isVanguardBossBonus ? 0.88 : combo >= 2 ? 0.65 : 0.42) +
            doctrineVanguardBonus;
          allyStrikeDmg = Math.max(25, Math.floor(hDmg * synergyMult));
          nextEnemyHp = Math.max(0, nextEnemyHp - allyStrikeDmg);
          setTimeout(() => {
            addPopup('enemy', `🤝 ${pickedAlly.name} -${allyStrikeDmg}`, 'text-sky-300');
          }, 120);
          pushLog(
            `🤝 Залп реального соратника [${pickedAlly.name}]: +${allyStrikeDmg} совместного урона!`,
            'skill'
          );
        }
      }

      // Lifesteal + Berserk Regeneration (b3a) + Dark Covenant Blood Harvest
      let ls = computed.lifesteal || 0;
      if (hasTalent('b1a') && hero.baseClass === 'berserk') ls += 12;
      if (bloodiedLifesteal) {
        ls += 35;
        setBloodiedLifesteal(false);
      }
      let turnHeal = hDmg > 0 && ls > 0 ? Math.floor(hDmg * (ls / 100)) : 0;
      if (hasTalent('b3a') && hero.baseClass === 'berserk') {
        turnHeal += Math.max(1, Math.floor(computed.hp * 0.05));
      }
      if (
        hero.faction === 'dark' &&
        hDmg > 0 &&
        (hType === 'crit' || enemyZoneHealth[heroAtkZone] <= 0)
      ) {
        const darkHarvestHeal = Math.max(4, Math.floor(computed.hp * 0.06));
        turnHeal += darkHarvestHeal;
        pushLog(
          `🩸 Пакт Кровавой Жатвы (Тёмная Сторона): похищено +${darkHarvestHeal} HP!`,
          'skill'
        );
      }

      // Poison end-of-turn (Any Shadow poison talent applies poison on hit; s1c sets base damage to 5%)
      const hasAnyPoisonTalent =
        hasTalent('s1c') ||
        hasTalent('s2c') ||
        hasTalent('s3c') ||
        hasTalent('s4c') ||
        hasTalent('s5c');
      let poisonDmgDealt = 0;
      if (
        (hasAnyPoisonTalent || poisonStacks > 0) &&
        hero.baseClass === 'shadow' &&
        nextEnemyHp > 0
      ) {
        const maxStacks = hasTalent('s5c') ? 3 : 1;
        const nextStacks =
          hasAnyPoisonTalent && hDmg > 0
            ? Math.min(maxStacks, poisonStacks + 1)
            : Math.min(maxStacks, poisonStacks);
        if (nextStacks > 0) {
          setPoisonStacks(nextStacks);
          const basePoisonPct = hasTalent('s1c') ? 0.05 : 0.035;
          const perStackBase =
            enemy.isRaid || enemy.isClanBoss
              ? Math.min(
                  Math.floor(enemy.maxHp * basePoisonPct),
                  Math.floor(computed.damage * 1.35)
                )
              : Math.floor(enemy.maxHp * basePoisonPct);
          let pDmg = Math.max(1, perStackBase * nextStacks);
          if (hasTalent('s3c')) pDmg = Math.floor(pDmg * 1.35);
          poisonDmgDealt = pDmg;
          nextEnemyHp = Math.max(0, nextEnemyHp - pDmg);
          pushLog(`☠️ ЯД (${nextStacks} ст.) наносит ${pDmg} урона.`, 'skill');
          if (hasTalent('s2c')) {
            turnHeal += Math.max(1, Math.floor(pDmg * 0.35));
          }
        }
      }

      if (turnHeal > 0) {
        setHero((prev) => ({ ...prev, hp: Math.min(computed.hp, prev.hp + turnHeal) }));
        addPopup('hero', `+${turnHeal} HP`, 'text-emerald-400');
      }

      const totalHeroTurnDmg = hDmg + poisonDmgDealt;

      // Update raid quest damage
      if (enemy.isRaid && totalHeroTurnDmg > 0) {
        setHero((prev) => {
          const q = prev.quests.boss_dmg;
          if (!q || q.claimed) return prev;
          return {
            ...prev,
            quests: {
              ...prev.quests,
              boss_dmg: {
                ...q,
                progress: Math.min(
                  DAILY_QUESTS.boss_dmg.target,
                  q.progress + totalHeroTurnDmg
                ),
              },
            },
          };
        });
      }

      pushLog(
        `Вы ударили в ${zNameRu[heroAtkZone]}: -${hDmg} HP${elemBonusStr}.`,
        hType === 'crit' ? 'crit' : 'normal'
      );

      if (nextEnemyHp <= 0) {
        const defeated = {
          ...enemy,
          hp: 0,
          sessionDamageDealt: (enemy.sessionDamageDealt || 0) + totalHeroTurnDmg,
          allyAssistDamageDealt: (enemy.allyAssistDamageDealt || 0) + allyStrikeDmg,
          lastAllyHelper: allyHelperName,
        };
        setEnemy(defeated);
        setIsTurnExecuting(false);
        if (enemy.isClanBoss) {
          finishClanBossSiege(defeated, true);
        } else {
          handleCombatWin(defeated);
        }
        return;
      }

      if (stunnedThisTurn) {
        pushLog(`${enemy.name} оглушен и пропускает ход!`, 'sys');
        setEnemyStunned(false);
        const nextTurn = enemy.turnCounter + 1;
        setEnemy({
          ...enemy,
          hp: nextEnemyHp,
          sessionDamageDealt: (enemy.sessionDamageDealt || 0) + totalHeroTurnDmg,
          allyAssistDamageDealt: (enemy.allyAssistDamageDealt || 0) + allyStrikeDmg,
          lastAllyHelper: allyHelperName,
          turnCounter: nextTurn,
          nextAtkZone: getNextEnemyIntent(enemy, nextTurn),
        });
        setIsTurnExecuting(false);
        return;
      }

      // 2. Enemy counter-attack
      setTimeout(() => {
        setEnemyClash(true);
        triggerCombatAnim('enemy', 'attack', 420);
        setTimeout(() => setEnemyClash(false), 260);

        const shadowSkillDodgeBonus =
          hero.baseClass === 'shadow' && skillCooldown === CLASSES.shadow.skill.cd - 1
            ? 25
            : 0;
        const effectiveDodge = Math.min(
          55,
          Math.max(
            hasTalent('s5a') && hero.baseClass === 'shadow' ? 28 : 0,
            computed.dodge + shadowSkillDodgeBonus
          )
        );
        const isBlindMiss =
          hasTalent('r5c') && hero.baseClass === 'ranger' && Math.random() < 0.14;
        const isDodged = isBlindMiss || Math.random() * 100 < effectiveDodge;

        let eDmg = 0;
        let eType: 'normal' | 'crit' | 'dodge' | 'perfect_block' = 'normal';

        let rawEnemyAtk = enemy.stats.atk;
        if (hasTalent('s4c') && hero.baseClass === 'shadow' && poisonStacks > 0) {
          rawEnemyAtk = Math.floor(rawEnemyAtk * 0.82);
        }
        if (
          hasTalent('r4c') &&
          hero.baseClass === 'ranger' &&
          (enemy.isBoss || enemy.isRaid)
        ) {
          rawEnemyAtk = Math.floor(rawEnemyAtk * 0.85);
        }

        if (isDodged && eAtkZone !== 'ENRAGE') {
          eType = 'dodge';
          soundEngine.play('dodge');
          if (isBlindMiss) {
            pushLog('🎯 ОСЛЕПЛЕНИЕ! Враг промахнулся в темноте!', 'sys');
          }
        } else if (eAtkZone === 'ENRAGE') {
          eDmg = 99999;
          eType = 'crit';
          soundEngine.play('crit');
        } else if (eAtkZone === 'ULTIMATUM') {
          const rawUlt = Math.floor(rawEnemyAtk * 2.4);
          const mit = Math.floor(computed.armor * 0.25);
          eDmg = Math.max(Math.floor(rawUlt * 0.25), rawUlt - mit);
          if (hasTalent('b4a') && hero.baseClass === 'berserk') {
            eDmg = Math.floor(eDmg * 0.82);
          }
          eType = 'crit';
          soundEngine.play('crit');
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 350);
        } else {
          let baseEAtk = rawEnemyAtk;
          const isECrit = Math.random() * 100 < enemy.stats.critChance;
          if (isECrit) {
            let eCritMult = 1.5;
            if (hasTalent('k4a') && hero.baseClass === 'knight') eCritMult = 1.1;
            else if (hasTalent('s5a') && hero.baseClass === 'shadow') eCritMult = 1.25;
            baseEAtk = Math.floor(baseEAtk * eCritMult);
          }

          const effectiveEnemyPen =
            enemy.isClanBoss &&
            enemy.clanBossData?.id === 'cb_3' &&
            (currentClan?.level || 1) >= 5
              ? Math.floor((enemy.stats.armorPen || 0) * 0.5)
              : enemy.stats.armorPen || 0;
          const heroDefArm = Math.max(0, computed.armor - effectiveEnemyPen);
          const isZoneMatch = eAtkZone === heroDefZone;
          const isPassiveShieldBlock =
            !isZoneMatch && Math.random() * 100 < computed.blockChance;
          const isPerfectBlock = isZoneMatch || isPassiveShieldBlock;

          const mitigation = isPerfectBlock
            ? Math.floor(heroDefArm * 1.55)
            : Math.floor(heroDefArm * (hero.baseClass === 'knight' ? 0.75 : 0.5));

          eDmg = Math.max(Math.floor(baseEAtk * 0.12), baseEAtk - mitigation);
          if (isPerfectBlock) {
            eDmg = Math.floor(eDmg * 0.65);
          }
          if (hasTalent('b4a') && hero.baseClass === 'berserk') {
            eDmg = Math.floor(eDmg * 0.82);
          }
          eType = isECrit && !isPerfectBlock ? 'crit' : isPerfectBlock ? 'perfect_block' : 'normal';

          if (eType === 'crit') soundEngine.play('crit');
          else if (eType === 'perfect_block') soundEngine.play('block');
          else soundEngine.play('hit');
        }

        let reflectedDmg = 0;
        let defenseHeal = 0;

        if (eType === 'dodge') {
          triggerCombatAnim('hero', 'dodge', 480);
          addPopup('hero', 'УВОРОТ', 'text-sky-400');
          let counterPct = computed.counter || 0;
          if (hero.baseClass === 'shadow') {
            setShadowCritReady(true);
            pushLog('ТАНЦОР СМЕРТИ! Следующий удар получит +35% к шансу Крита.', 'skill');
            if (hasTalent('s4a')) counterPct += 55;
            if (hasTalent('s2a')) {
              defenseHeal += Math.max(1, Math.floor(computed.hp * 0.05));
            }
            if (computed.flags.void) {
              const maxStacks = hasTalent('s5c') ? 3 : 1;
              setPoisonStacks((s) => Math.min(maxStacks, s + 1));
              pushLog('🌑 ПОКРОВ ПУСТОТЫ! Уворот отравил врага Ядом Бездны!', 'skill');
            }
          }
          if (counterPct > 0) {
            reflectedDmg = Math.floor(computed.damage * (counterPct / 100));
            setTimeout(() => triggerCombatAnim('enemy', 'hit', 420), 160);
            addPopup('enemy', `КОНТР -${reflectedDmg}`, 'text-purple-400');
            pushLog(`Вы контратаковали на ${reflectedDmg} урона!`, 'crit');
          }
        } else if (eType === 'perfect_block') {
          triggerCombatAnim('hero', 'block', 460);
          addPopup('hero', `ИДЕАЛ. БЛОК -${eDmg}`, 'text-amber-300');
          let thornsPct = computed.thorns || 0;
          if (hero.baseClass === 'knight') {
            thornsPct += (hasTalent('k5b') ? 45 : 0) + (hasTalent('k2b') ? 30 : 15);
            if (hasTalent('k1a')) {
              defenseHeal += Math.max(1, Math.floor(computed.hp * 0.06));
            }
            if (hasTalent('k2c') && Math.random() < 0.25) {
              setEnemyStunned(true);
              pushLog('⚡ ШОКОВЫЙ БЛОК! Враг оглушен ударом о щит!', 'skill');
            }
          }
          if (computed.flags.templar) {
            thornsPct += 30;
            defenseHeal += Math.max(1, Math.floor(computed.hp * 0.08));
          }
          if (thornsPct > 0) {
            reflectedDmg = Math.floor(
              (enemy.stats.atk + computed.armor * 0.35) * (thornsPct / 100)
            );
            setTimeout(() => triggerCombatAnim('enemy', 'hit', 420), 160);
            addPopup('enemy', `ШИПЫ -${reflectedDmg}`, 'text-amber-400');
            pushLog(`Шипы отразили ${reflectedDmg} урона врагу!`, 'block');
          }
          // Clan Boss cb_1 Synergy: Perfect block triggers a bonus Allied Counter-Volley!
          if (enemy.isClanBoss && enemy.clanBossData?.id === 'cb_1') {
            const volleyBonus = Math.max(30, Math.floor(computed.damage * 0.85));
            reflectedDmg += volleyBonus;
            addPopup('enemy', `🤝 КОНТР-ЗАЛП -${volleyBonus}`, 'text-sky-300');
            pushLog(
              `🤝 Щит Бастиона! Идеальный блок вызвал ответный залп соратников на ${volleyBonus} урона!`,
              'skill'
            );
          }
        } else if (eType === 'crit') {
          triggerCombatAnim('hero', 'crit', 520);
          addPopup('hero', `КРИТ -${eDmg}`, 'text-rose-400');
        } else {
          triggerCombatAnim('hero', 'hit', 420);
          addPopup('hero', `-${eDmg}`, 'text-rose-500');
        }

        // Alliance of Light Passive: Celestial Aegis Blessing on Dodge or Perfect Block
        if (
          hero.faction === 'alliance' &&
          (eType === 'perfect_block' || eType === 'dodge')
        ) {
          const aegisHeal = Math.max(4, Math.floor(computed.hp * 0.04));
          const holySmite = Math.max(10, Math.floor(computed.armor * 0.25 + computed.dmg_holy * 0.35));
          defenseHeal += aegisHeal;
          reflectedDmg += holySmite;
          addPopup('enemy', `☀️ СВЕТОЧ -${holySmite}`, 'text-amber-200');
          pushLog(
            `☀️ Эгида Альянса Света: исцелено +${aegisHeal} HP и отражено -${holySmite} святого урона!`,
            'skill'
          );
        }

        if (defenseHeal > 0) {
          addPopup('hero', `+${defenseHeal} HP`, 'text-emerald-400');
        }

        // Armor durability damage & High-Content Enemy Mutator triggers on unblocked hit
        let enemyMutatorHeal = 0;
        if (
          eDmg > 0 &&
          eType !== 'perfect_block' &&
          eAtkZone !== 'ULTIMATUM' &&
          eAtkZone !== 'ENRAGE'
        ) {
          if (!hasTalent('b4b')) setCombo(0);
          const durLoss =
            enemy.mutator?.id === 'armor_breaker' && eType === 'crit' ? 2 : 1;
          setZoneHealth((prev) => {
            const cur = prev[eAtkZone];
            if (cur <= 0) return prev;
            const nextVal = Math.max(0, cur - durLoss);
            if (nextVal === 0) {
              pushLog(
                `⚠️ БРОНЯ В ЗОНЕ «${zNameRu[eAtkZone].toUpperCase()}» РАЗРУШЕНА!`,
                'dmg'
              );
            } else if (durLoss > 1) {
              pushLog(
                `⚡ РАСКОЛ БАСТИОНА! Крит врага снёс 2 ед. прочности брони!`,
                'dmg'
              );
            }
            return { ...prev, [eAtkZone]: nextVal };
          });

          if (enemy.mutator?.id === 'blood_harvest') {
            enemyMutatorHeal = Math.max(1, Math.floor(eDmg * 0.35));
            addPopup('enemy', `ЖАТВА +${enemyMutatorHeal}`, 'text-emerald-400');
            pushLog(
              `🩸 Кровавая Жатва: ${enemy.name} исцеляет +${enemyMutatorHeal} HP!`,
              'skill'
            );
          }
        }

        pushLog(`${enemy.name} бьет в ${zNameRu[eAtkZone]}: -${eDmg} HP.`, 'dmg');

        const finalEnemyHp = Math.min(
          enemy.maxHp,
          Math.max(0, nextEnemyHp - reflectedDmg + enemyMutatorHeal)
        );
        const nextHeroHp = Math.min(
          computed.hp,
          Math.max(0, hero.hp - eDmg + defenseHeal)
        );

        const updatedSessionDmg =
          (enemy.sessionDamageDealt || 0) + totalHeroTurnDmg + reflectedDmg;
        const updatedAllyDmg = (enemy.allyAssistDamageDealt || 0) + allyStrikeDmg;

        if (finalEnemyHp <= 0) {
          const defeated = {
            ...enemy,
            hp: 0,
            sessionDamageDealt: updatedSessionDmg,
            allyAssistDamageDealt: updatedAllyDmg,
            lastAllyHelper: allyHelperName,
          };
          setEnemy(defeated);
          setHero((prev) => ({ ...prev, hp: Math.max(1, nextHeroHp) }));
          setIsTurnExecuting(false);
          if (enemy.isClanBoss) {
            finishClanBossSiege(defeated, true);
          } else {
            handleCombatWin(defeated);
          }
          return;
        }

        if (nextHeroHp <= 0) {
          if (
            (computed.flags.bloodied ||
              (hasTalent('b5a') && hero.baseClass === 'berserk')) &&
            !bloodiedUndying
          ) {
            setBloodiedUndying(true);
            setBloodiedLifesteal(true);
            setHero((prev) => ({ ...prev, hp: 1 }));
            pushLog('🩸 БЕССМЕРТНАЯ ЯРОСТЬ! Вы выжили с 1 HP и обрели +35% Вампиризма!', 'sys');
          } else if (enemy.isClanBoss) {
            const finalSiegeState = {
              ...enemy,
              hp: finalEnemyHp,
              sessionDamageDealt: updatedSessionDmg,
              allyAssistDamageDealt: updatedAllyDmg,
              lastAllyHelper: allyHelperName,
            };
            setHero((prev) => ({ ...prev, hp: Math.floor(computed.hp * 0.65) }));
            setIsTurnExecuting(false);
            finishClanBossSiege(finalSiegeState, false);
            return;
          } else {
            soundEngine.play('death');
            pushLog('💀 ВЫ ПОГИБЛИ! Отступление в Лагерь...', 'dmg');
            setHero((prev) => ({
              ...prev,
              hp: Math.floor(computed.hp * 0.4),
              activeAltar: null,
              deathDebuffEnd: Date.now() + 5 * 60 * 1000,
              rating:
                combatMode === 'pvp' ? Math.max(0, prev.rating - 15) : prev.rating,
            }));
            showToast(
              'Герой пал в бою и отступил в Лагерь (40% HP восстановлено).',
              'error'
            );
            setCombatMode('pve');
            setCurrentScreen('hero');
            setIsTurnExecuting(false);
            return;
          }
        } else {
          setHero((prev) => ({ ...prev, hp: nextHeroHp }));
        }

        const nextTurn = enemy.turnCounter + 1;
        setEnemy({
          ...enemy,
          hp: finalEnemyHp,
          sessionDamageDealt: updatedSessionDmg,
          allyAssistDamageDealt: updatedAllyDmg,
          lastAllyHelper: allyHelperName,
          turnCounter: nextTurn,
          nextAtkZone: getNextEnemyIntent(enemy, nextTurn),
        });
        setIsTurnExecuting(false);
      }, 360);
    }, 240);
  };

  // Use Active Class Skill (Balanced across all 4 classes + tracks Clan Boss sessionDamageDealt)
  const useClassSkill = () => {
    if (isTurnExecuting || skillCooldown > 0 || !enemy || hero.hp <= 0) return;
    const cls = CLASSES[hero.baseClass];
    const cd = hasTalent('k4c') || hasTalent('s4b') ? cls.skill.cd - 1 : cls.skill.cd;
    setSkillCooldown(cd);
    soundEngine.play('skill');
    triggerCombatAnim('hero', 'skill', 520);

    const resolveSkillDamage = (dmg: number, extraEnemyProps?: Partial<EnemyEntity>) => {
      const nextHp = Math.max(0, enemy.hp - dmg);
      const nextSessionDmg = (enemy.sessionDamageDealt || 0) + dmg;
      if (nextHp <= 0) {
        const defeated: EnemyEntity = {
          ...enemy,
          ...extraEnemyProps,
          hp: 0,
          sessionDamageDealt: nextSessionDmg,
        };
        setEnemy(defeated);
        if (enemy.isClanBoss) {
          finishClanBossSiege(defeated, true);
        } else {
          handleCombatWin(defeated);
        }
      } else {
        setEnemy({
          ...enemy,
          ...extraEnemyProps,
          hp: nextHp,
          sessionDamageDealt: nextSessionDmg,
        });
      }
    };

    if (hero.baseClass === 'knight') {
      const healPct = hasTalent('k3c') ? 0.35 : 0.22;
      const heal = Math.floor(computed.hp * healPct);
      const bashDmg = Math.floor(computed.damage * 1.2 + computed.armor * 0.45);
      setHero((prev) => ({ ...prev, hp: Math.min(computed.hp, prev.hp + heal) }));
      triggerCombatAnim('enemy', 'hit', 460);
      addPopup('hero', `+${heal} HP`, 'text-emerald-400');
      addPopup('enemy', `ЩИТ -${bashDmg}`, 'text-amber-300');
      pushLog(
        `🛡️ Навык «Эгида Бастиона»: исцелено +${heal} HP и нанесен удар щитом -${bashDmg} HP!`,
        'skill'
      );
      resolveSkillDamage(bashDmg);
    } else if (hero.baseClass === 'berserk') {
      const dmg = Math.floor(computed.damage * 1.85);
      const targetZone: ZoneId = atkZone || 'chest';
      setEnemyZoneHealth((prev) => ({
        ...prev,
        [targetZone]: Math.max(0, prev[targetZone] - 2),
      }));
      triggerCombatAnim('enemy', 'crit', 520);
      addPopup('enemy', `СКИЛЛ -${dmg}`, 'text-amber-400');
      pushLog(
        `🪓 Навык «Яростный Удар»: -${dmg} HP и пробито 2 ед. брони врага!`,
        'skill'
      );
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 350);
      resolveSkillDamage(dmg);
    } else if (hero.baseClass === 'shadow') {
      const dmg = Math.floor(computed.damage * 1.65);
      setShadowCritReady(true);
      triggerCombatAnim('enemy', 'hit', 450);
      addPopup('enemy', `ТЕНЬ -${dmg}`, 'text-purple-400');
      pushLog(`Навык «Вспышка Тени»: -${dmg} HP + бонус +25% Уворота и +35% Крита активны!`, 'skill');
      resolveSkillDamage(dmg);
    } else if (hero.baseClass === 'ranger') {
      const dmg = Math.floor(computed.damage * 1.6);
      setEnemyStunned(true);
      setEnemyZoneHealth((prev) => ({
        ...prev,
        head: hasTalent('r5a') ? 0 : Math.max(0, prev.head - 2),
      }));
      triggerCombatAnim('enemy', 'crit', 500);
      addPopup('enemy', `ОГЛУШЕНИЕ -${dmg}`, 'text-emerald-400');
      pushLog(
        `🏹 Навык «Выстрел в Сердце»: -${dmg} HP, враг оглушен${
          hasTalent('r5a') ? ', его шлем пробит (0/3) и броня снижена на 25%' : ''
        }!`,
        'skill'
      );
      resolveSkillDamage(dmg, {
        stats: hasTalent('r5a')
          ? { ...enemy.stats, armor: Math.floor(enemy.stats.armor * 0.75) }
          : enemy.stats,
      });
    }
  };

  // Use Consumable from Quick Belt (Fair Play Limit: max 1 consumable per combat turn)
  const useConsumable = (itemId: string) => {
    if (isTurnExecuting || !enemy || hero.hp <= 0) return;
    if (consumableUsedThisTurn) {
      showToast('Честная Игра: можно использовать только 1 расходник за ход!', 'info');
      return;
    }
    const invIdx = hero.inventory.indexOf(itemId);
    if (invIdx === -1) return;
    const item = itemsDb[itemId];
    if (!item || item.type !== 'consumable') return;

    if (item.subtype === 'heal') {
      if (hero.hp >= computed.hp) {
        showToast('Здоровье уже максимальное!', 'info');
        return;
      }
      setConsumableUsedThisTurn(true);
      soundEngine.play('skill');
      triggerCombatAnim('hero', 'skill', 480);
      const power = item.power || 100;
      setHero((prev) => {
        const nextInv = [...prev.inventory];
        nextInv.splice(invIdx, 1);
        return {
          ...prev,
          hp: Math.min(computed.hp, prev.hp + power),
          inventory: nextInv,
        };
      });
      addPopup('hero', `+${power} HP`, 'text-emerald-400');
      pushLog(`Вы выпили ${item.name}: +${power} HP (1/1 за ход).`, 'sys');
    } else if (item.subtype?.startsWith('dmg_')) {
      setConsumableUsedThisTurn(true);
      soundEngine.play('crit');
      triggerCombatAnim('hero', 'skill', 480);
      triggerCombatAnim('enemy', 'crit', 520);
      const elem = item.subtype.split('_')[1] as 'fire' | 'ice';
      const rawDmg = item.power || 150;
      const res = enemy.stats[`res_${elem}`] || 0;
      const finalDmg = Math.max(0, Math.floor(rawDmg * (1 - res / 100)));
      const nextHp = Math.max(0, enemy.hp - finalDmg);
      const nextSessionDmg = (enemy.sessionDamageDealt || 0) + finalDmg;
      setHero((prev) => {
        const nextInv = [...prev.inventory];
        nextInv.splice(invIdx, 1);
        return { ...prev, inventory: nextInv };
      });
      addPopup('enemy', `-${finalDmg}`, 'text-amber-400');
      pushLog(`${item.name} обрушивает ${finalDmg} стихийного урона!`, 'crit');
      if (nextHp <= 0) {
        const defeated = { ...enemy, hp: 0, sessionDamageDealt: nextSessionDmg };
        setEnemy(defeated);
        if (enemy.isClanBoss) {
          finishClanBossSiege(defeated, true);
        } else {
          handleCombatWin(defeated);
        }
      } else {
        setEnemy({ ...enemy, hp: nextHp, sessionDamageDealt: nextSessionDmg });
      }
    }
  };

  // Start Raid Boss
  const startRaid = (bossId: string) => {
    if (hero.tickets < 1) {
      showToast('Недостаточно билетов рейда!', 'error');
      return;
    }
    const bData = RAID_BOSSES.find((b) => b.id === bossId);
    if (!bData) return;

    soundEngine.play('click');
    setHero((prev) => ({ ...prev, tickets: prev.tickets - 1 }));
    setCombatMode('raid');
    const statMult = 1 + hero.level * 0.1;
    const zones: ZoneId[] = ['head', 'chest', 'legs'];
    const raidEnemy: EnemyEntity = {
      name: `Рейд: ${bData.name}`,
      floor: hero.level,
      mobId: bData.imgId,
      icon: bData.icon,
      themeColor: bData.themeColor,
      isBoss: true,
      isMiniBoss: false,
      isRaid: true,
      raidData: bData,
      hp: Math.floor(100 * statMult * bData.hpMult),
      maxHp: Math.floor(100 * statMult * bData.hpMult),
      nextAtkZone: zones[Math.floor(Math.random() * 3)],
      turnCounter: 1,
      stats: {
        atk: Math.floor(10 * statMult * bData.atkMult),
        armor: Math.floor(5 * statMult * bData.armMult),
        critChance: 10,
        dodge: 5,
        armorPen: hero.level,
        dmg_fire: bData.dmg_fire ? Math.floor(bData.dmg_fire * statMult) : 0,
        dmg_dark: bData.dmg_dark ? Math.floor(bData.dmg_dark * statMult) : 0,
        res_fire: bData.res_fire || 0,
        res_ice: bData.res_ice || 0,
        res_dark: bData.res_dark || 0,
        res_holy: bData.res_holy || 0,
      },
    };
    setEnemy(raidEnemy);
    setAtkZone(null);
    setDefZone(null);
    setSkillCooldown(0);
    setEnemyStunned(false);
    setCombo(0);
    setZoneHealth({ head: 3, chest: 3, legs: 3 });
    setEnemyZoneHealth({ head: 3, chest: 3, legs: 3 });
    setCombatLogs([
      {
        id: `raid-${Date.now()}`,
        text: `Рейд против «${bData.name}» начался! Уложитесь в 15 ходов!`,
        tone: 'sys',
      },
    ]);
    setCurrentScreen('PVE');
  };

  // Start Co-Op Clan Boss Siege (Shared Server HP Pool + Allied Vanguard Assists)
  const startClanBossSiege = (bossId?: string) => {
    if (fairPlayMode && hero.tickets < 1) {
      showToast(
        'Честная Игра: для штурма Босса Клана нужен 1 🎟️ Билет Рейда (купите в Оружейной Клана)!',
        'error'
      );
      return;
    }
    const activeClan = currentClan;
    const targetId = bossId || activeClan?.activeBoss.bossId || 'cb_1';
    const cbData = CLAN_BOSSES.find((b) => b.id === targetId) || CLAN_BOSSES[0];

    soundEngine.play('click');
    if (fairPlayMode) {
      setHero((prev) => ({ ...prev, tickets: Math.max(0, prev.tickets - 1) }));
    }
    setCombatMode('clan_boss');
    setConsumableUsedThisTurn(false);
    setPoisonStacks(0);
    setEnemyTurns(0);
    const statMult = 1 + hero.level * 0.09;
    const sharedHp =
      activeClan && activeClan.activeBoss.bossId === cbData.id
        ? activeClan.activeBoss.hp
        : cbData.maxHp;

    const zones: ZoneId[] = ['head', 'chest', 'legs'];
    const clanBossEnemy: EnemyEntity = {
      name: `Босс Клана: ${cbData.name}`,
      floor: hero.level,
      mobId: cbData.imgId,
      icon: cbData.icon,
      themeColor: cbData.themeColor,
      isBoss: true,
      isMiniBoss: false,
      isRaid: true,
      isClanBoss: true,
      clanBossData: cbData,
      sessionDamageDealt: 0,
      allyAssistDamageDealt: 0,
      hp: Math.max(1500, sharedHp),
      maxHp: cbData.maxHp,
      nextAtkZone: zones[Math.floor(Math.random() * 3)],
      turnCounter: 1,
      stats: {
        atk: Math.floor(11 * statMult * cbData.atkMult),
        armor: Math.floor(5 * statMult * cbData.armMult),
        critChance: 12,
        dodge: 5,
        armorPen: Math.floor(hero.level * 0.8),
        dmg_fire: cbData.dmg_fire ? Math.floor(cbData.dmg_fire * statMult) : 0,
        dmg_dark: cbData.dmg_dark ? Math.floor(cbData.dmg_dark * statMult) : 0,
        res_fire: cbData.res_fire || 0,
        res_ice: cbData.res_ice || 0,
        res_dark: cbData.res_dark || 0,
        res_holy: cbData.res_holy || 0,
      },
    };
    setEnemy(clanBossEnemy);
    setAtkZone(null);
    setDefZone(null);
    setSkillCooldown(0);
    setEnemyStunned(false);
    setCombo(0);
    setZoneHealth({ head: 3, chest: 3, legs: 3 });
    setEnemyZoneHealth({ head: 3, chest: 3, legs: 3 });
    setCombatLogs([
      {
        id: `cb-${Date.now()}`,
        text: `🏰 ОСАДА КЛАНА: «${cbData.name}»! Ваши соратники наносят синхронные удары каждый ход!`,
        tone: 'sys',
      },
    ]);
    setCurrentScreen('PVE');
  };

  // Finish Co-Op Clan Boss Siege & Sync Damage to /api/clan/attack-boss (Anti-Exploit: requires >0 dealt damage)
  const finishClanBossSiege = async (siegeEnemy: EnemyEntity, wasKillingBlow: boolean) => {
    const rawHeroDmg = siegeEnemy.sessionDamageDealt || 0;
    if (rawHeroDmg <= 0 && !wasKillingBlow) {
      soundEngine.play('click');
      setCombatMode('pve');
      setCurrentScreen('friends');
      initPveCombat(hero.floor);
      showToast(
        'Вы отступили из Осады без нанесения урона (награда начисляется только за реальный бой).',
        'info'
      );
      return;
    }

    soundEngine.play('win');
    const heroDmg = Math.max(1, rawHeroDmg);
    const allyDmg = Math.max(0, siegeEnemy.allyAssistDamageDealt || 0);
    const totalSiegeDmg = heroDmg + allyDmg;
    const jrData = siegeEnemy.jointRaidData;
    const cbData = siegeEnemy.clanBossData || CLAN_BOSSES[0];

    const sealsBonusMult =
      1 + (FACTIONS[hero.faction || 'alliance']?.bonuses.sealsBonusPct || 0) / 100;
    const baseSeals = jrData ? jrData.sealsReward : cbData.sealsReward;
    const sealsEarned = Math.floor(
      (baseSeals + Math.floor(heroDmg / 1100) + (wasKillingBlow ? 65 : 0)) *
        sealsBonusMult
    );
    const goldEarned = Math.floor(
      (jrData ? jrData.goldReward * 0.35 : hero.level * 120) + heroDmg * 0.5
    );
    const baseGemReward = jrData ? jrData.gemsReward : cbData.gemReward;
    const gemsEarned = wasKillingBlow
      ? baseGemReward
      : Math.max(3, Math.floor(baseGemReward * 0.4));
    const warPtsEarned = jrData
      ? jrData.warShiftPct * 25 + Math.floor(totalSiegeDmg / 2500)
      : Math.max(15, Math.floor(totalSiegeDmg / 3500));

    // If Joint Faction Raid, update global Joint Raid HP and shift Alliance vs Dark War bar
    if (jrData) {
      setJointRaidHpMap((prev) => {
        const cur = prev[jrData.id] ?? jrData.maxHp;
        const nextHp = cur - totalSiegeDmg;
        return {
          ...prev,
          [jrData.id]: nextHp <= 0 ? jrData.maxHp : nextHp,
        };
      });
      setAllianceWarSharePct((prev) =>
        hero.faction === 'alliance'
          ? Math.min(85, Number((prev + 2.4).toFixed(1)))
          : Math.max(15, Number((prev - 2.4).toFixed(1)))
      );
    }

    // Roll a Clan Siege Trophy Item (Relic or Legendary)
    const pool = [
      'base_sword',
      'base_chest',
      'base_shield',
      'base_head',
      'base_ring',
      'base_amulet',
    ].filter((id) => {
      const it = INITIAL_ITEMS_DB[id];
      return !it.allowedClasses || it.allowedClasses.includes(hero.baseClass);
    });
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const stageTier = jrData
      ? jrData.id === 'jf_seraph'
        ? 3
        : jrData.id === 'jf_eclipse'
        ? 2
        : 1
      : cbData.stageTier;
    const dropRarity: Rarity =
      wasKillingBlow || stageTier === 3 || Math.random() < 0.5 ? 'relic' : 'legendary';
    const siegeLoot = createDynamicItem(
      tpl,
      hero.level + stageTier * 2,
      dropRarity,
      true,
      true
    );

    setHero((prev) => {
      const nextInv = [...prev.inventory];
      if (nextInv.length < 15) {
        nextInv.push(siegeLoot.id);
      }
      const curEvId = prev.activeWorldEventId || 'ev_eclipse';
      const prevEvObj = prev.worldEventProgress?.[curEvId];
      const prevEvPts =
        typeof prevEvObj === 'number' ? prevEvObj : prevEvObj?.progress || 0;
      return {
        ...prev,
        gold: prev.gold + goldEarned,
        gems: prev.gems + gemsEarned,
        clanSeals: (prev.clanSeals || 0) + sealsEarned,
        clanDamageTotal: (prev.clanDamageTotal || 0) + heroDmg,
        factionWarPoints: (prev.factionWarPoints || 0) + warPtsEarned,
        worldEventProgress: {
          ...(prev.worldEventProgress || {}),
          [curEvId]: {
            progress: prevEvPts + 1,
            claimed: prevEvObj?.claimed || false,
          },
        },
        inventory: nextInv,
      };
    });

    try {
      const res = await fetch('/api/clan/attack-boss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clanId: hero.clanId || currentClan?.id || 'clan_crimson_dawn',
          playerId: hero.id,
          playerName: hero.name,
          playerCls: hero.baseClass,
          playerLevel: hero.level,
          damage: heroDmg,
          allyAssistDamage: allyDmg,
        }),
      });
      const data = await res.json();
      if (data.status === 'ok' && Array.isArray(data.clans)) {
        setClansList(data.clans);
      }
    } catch {
      // Offline fallback
    }

    setVictoryModal({
      title: jrData
        ? wasKillingBlow
          ? '🌎 МЕЖКЛАНОВЫЙ РЕЙД ФРАКЦИИ ПОКОРЕН!'
          : '⚡ СОВМЕСТНЫЙ ШТУРМ ФРАКЦИИ ЗАВЕРШЕН!'
        : wasKillingBlow
        ? '🏆 БОСС КЛАНА СРАЖЕН!'
        : '🏰 ШТУРМ ОСАДЫ ЗАВЕРШЕН!',
      rewardsText: `Вклад: ${totalSiegeDmg.toLocaleString()} урона (Вы: ${heroDmg.toLocaleString()} + Союзники: ${allyDmg.toLocaleString()}) · +${sealsEarned} 🎖️ Печатей · +${warPtsEarned} ⚔️ Очков Войны · +${goldEarned.toLocaleString()} 💰 · +${gemsEarned} 💎`,
      droppedItem: siegeLoot,
    });
    setCombatMode('pve');
  };

  // Start Co-Op Joint Faction Raid (Inter-Clan Shared Megaboss for Alliance & Dark Covenant)
  const startJointFactionRaid = (raidId: string) => {
    if (fairPlayMode && hero.tickets < 1) {
      showToast(
        'Честная Игра: для Совместного Рейда Фракции нужен 1 🎟️ Билет Рейда!',
        'error'
      );
      return;
    }
    const jr =
      JOINT_FACTION_RAIDS.find((r) => r.id === raidId) || JOINT_FACTION_RAIDS[0];
    soundEngine.play('click');
    if (fairPlayMode) {
      setHero((prev) => ({ ...prev, tickets: Math.max(0, prev.tickets - 1) }));
    }
    setCombatMode('clan_boss');
    setConsumableUsedThisTurn(false);
    setPoisonStacks(0);
    setEnemyTurns(0);
    const statMult = 1 + hero.level * 0.09;
    const sharedHp = jointRaidHpMap[jr.id] ?? jr.maxHp;
    const zones: ZoneId[] = ['head', 'chest', 'legs'];

    const jointBossEnemy: EnemyEntity = {
      name: `Совместный Рейд: ${jr.name}`,
      floor: hero.level,
      mobId: jr.mobId,
      icon: '👑',
      themeColor: jr.themeColor,
      isBoss: true,
      isMiniBoss: false,
      isRaid: true,
      isClanBoss: true,
      isJointRaid: true,
      jointRaidData: jr,
      sessionDamageDealt: 0,
      allyAssistDamageDealt: 0,
      hp: Math.max(2500, sharedHp),
      maxHp: jr.maxHp,
      nextAtkZone: zones[Math.floor(Math.random() * 3)],
      turnCounter: 1,
      stats: {
        atk: Math.floor(11 * statMult * jr.atkMult),
        armor: Math.floor(5 * statMult * jr.armMult),
        critChance: 14,
        dodge: 6,
        armorPen: Math.floor(hero.level * 0.85),
        dmg_fire: Math.floor(25 * statMult),
        dmg_dark: Math.floor(25 * statMult),
        res_fire: 25,
        res_ice: 20,
        res_dark: jr.recommendedFaction === 'alliance' ? -30 : 30,
        res_holy: jr.recommendedFaction === 'dark' ? -30 : 30,
      },
    };
    setEnemy(jointBossEnemy);
    setAtkZone(null);
    setDefZone(null);
    setSkillCooldown(0);
    setEnemyStunned(false);
    setCombo(0);
    setZoneHealth({ head: 3, chest: 3, legs: 3 });
    setEnemyZoneHealth({ head: 3, chest: 3, legs: 3 });
    setCombatLogs([
      {
        id: `jf-${Date.now()}`,
        text: `🌎 СОВМЕСТНЫЙ РЕЙД ФРАКЦИИ: «${jr.name}»! Кланы ${
          FACTIONS[hero.faction || 'alliance'].shortName
        } атакуют единым фронтом!`,
        tone: 'sys',
      },
    ]);
    setCurrentScreen('PVE');
  };

  // Trigger Coordinated Inter-Clan Faction Volley on a Joint Faction Raid
  const triggerJointFactionVolley = (raidId: string) => {
    const jr =
      JOINT_FACTION_RAIDS.find((r) => r.id === raidId) || JOINT_FACTION_RAIDS[0];
    soundEngine.play('crit');
    const factionClans = clansList.filter(
      (c) => (c.faction || 'alliance') === (hero.faction || 'alliance')
    );
    const helperClan =
      factionClans[Math.floor(Math.random() * factionClans.length)] || currentClan;
    const volleyDmg = Math.floor(jr.maxHp * (0.045 + Math.random() * 0.035));
    const sealsGain = 25;
    const warPtsGain = 75;

    setJointRaidHpMap((prev) => {
      const cur = prev[jr.id] ?? jr.maxHp;
      const nextHp = cur - volleyDmg;
      return {
        ...prev,
        [jr.id]: nextHp <= 0 ? jr.maxHp : nextHp,
      };
    });
    setAllianceWarSharePct((prev) =>
      hero.faction === 'alliance'
        ? Math.min(85, Number((prev + 1.5).toFixed(1)))
        : Math.max(15, Number((prev - 1.5).toFixed(1)))
    );
    setHero((prev) => {
      const curEvId = prev.activeWorldEventId || 'ev_eclipse';
      const prevEvObj = prev.worldEventProgress?.[curEvId];
      const prevEvPts =
        typeof prevEvObj === 'number' ? prevEvObj : prevEvObj?.progress || 0;
      return {
        ...prev,
        clanSeals: (prev.clanSeals || 0) + sealsGain,
        factionWarPoints: (prev.factionWarPoints || 0) + warPtsGain,
        worldEventProgress: {
          ...(prev.worldEventProgress || {}),
          [curEvId]: {
            progress: prevEvPts + 1,
            claimed: prevEvObj?.claimed || false,
          },
        },
      };
    });
    showToast(
      `⚡ Кооп-Залп [${helperClan?.tag || 'CLAN'}]: -${volleyDmg.toLocaleString()} HP боссу «${
        jr.name.split(',')[0]
      }»! (+${sealsGain} 🎖️, +${warPtsGain} ⚔️)`,
      'success'
    );
  };

  // Update Current Clan's Faction, Doctrine & Crest via /api/clan/update-doctrine
  const updateCurrentClanDoctrine = async (
    faction: FactionId,
    doctrine: ClanDoctrineId,
    crestId: ClanCrestId
  ) => {
    if (!currentClan) return;
    soundEngine.play('skill');
    const crestObj =
      CLAN_CRESTS.find((c) => c.id === crestId) || CLAN_CRESTS[0];
    try {
      const res = await fetch('/api/clan/update-doctrine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clanId: currentClan.id,
          faction,
          doctrine,
          crestId,
          bannerColor: crestObj.accentHex,
          playerName: hero.name,
        }),
      });
      const data = await res.json();
      if (data.status === 'ok' && Array.isArray(data.clans)) {
        setClansList(data.clans);
      }
    } catch {
      // Offline fallback
    }
    setHero((prev) => ({ ...prev, faction }));
    showToast(
      `Доктрина Ордена обновлена: ${FACTIONS[faction].shortName} · ${CLAN_DOCTRINES[doctrine].name}!`,
      'success'
    );
  };

  // Complete Origin Ceremony (Faction + Starting Class + Starter Kit + Join or Create Clan)
  const completeOriginCeremony = async () => {
    const cleanName = originName.trim() || hero.name || 'Странник';
    if (
      originClanMode === 'create' &&
      (!newClanName.trim() || !newClanTag.trim())
    ) {
      showToast('Введите название и тег вашего нового Ордена!', 'error');
      return;
    }

    soundEngine.play('win');
    let targetClanId = originSelectedClanId || hero.clanId || 'clan_crimson_dawn';

    if (originClanMode === 'create') {
      const crestObj =
        CLAN_CRESTS.find((c) => c.id === newClanCrestId) || CLAN_CRESTS[0];
      try {
        const res = await fetch('/api/clan/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newClanName.trim(),
            tag: newClanTag.trim().toUpperCase(),
            motto: newClanMotto,
            faction: originFaction,
            doctrine: newClanDoctrine,
            crestId: newClanCrestId,
            bannerColor: crestObj.accentHex,
            initialBossId: newClanInitialBossId,
            player: {
              id: hero.id,
              name: cleanName,
              cls: originClass,
              level: hero.level,
            },
          }),
        });
        const data = await res.json();
        if (data.status === 'ok' && data.clan) {
          setClansList(data.clans);
          targetClanId = data.clan.id;
        }
      } catch {
        // Fallback
      }
    } else {
      try {
        const res = await fetch('/api/clan/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clanId: targetClanId,
            player: {
              id: hero.id,
              name: cleanName,
              cls: originClass,
              level: hero.level,
            },
          }),
        });
        const data = await res.json();
        if (data.status === 'ok' && Array.isArray(data.clans)) {
          setClansList(data.clans);
        }
      } catch {
        // Fallback
      }
    }

    // Equip class-specific starter loadout if hero is at the start or switching class
    const getStarterEquipmentForClass = (clsId: ClassId) => {
      if (clsId === 'knight') {
        return {
          head: INITIAL_ITEMS_DB['base_head'],
          chest: INITIAL_ITEMS_DB['base_chest'],
          weapon1: INITIAL_ITEMS_DB['base_sword'],
          weapon2: INITIAL_ITEMS_DB['base_shield'],
          boots: null,
          ring1: null,
          ring2: null,
          amulet: null,
          belt: null,
        };
      }
      if (clsId === 'berserk') {
        return {
          head: INITIAL_ITEMS_DB['base_head'],
          chest: INITIAL_ITEMS_DB['base_chest'],
          weapon1: INITIAL_ITEMS_DB['base_greatsword'],
          weapon2: null,
          boots: null,
          ring1: null,
          ring2: null,
          amulet: null,
          belt: null,
        };
      }
      if (clsId === 'shadow') {
        return {
          head: null,
          chest: INITIAL_ITEMS_DB['base_chest'],
          weapon1: INITIAL_ITEMS_DB['base_dagger'],
          weapon2: null,
          boots: null,
          ring1: INITIAL_ITEMS_DB['base_ring'],
          ring2: null,
          amulet: INITIAL_ITEMS_DB['base_amulet'],
          belt: null,
        };
      }
      return {
        head: INITIAL_ITEMS_DB['base_head'],
        chest: INITIAL_ITEMS_DB['base_chest'],
        weapon1: INITIAL_ITEMS_DB['base_bow'],
        weapon2: null,
        boots: null,
        ring1: INITIAL_ITEMS_DB['base_ring'],
        ring2: null,
        amulet: null,
        belt: null,
      };
    };

    const isFirstOrigin = !hero.hasCompletedOrigin;
    setHero((prev) => {
      const classChanged = prev.baseClass !== originClass;
      const nextEq =
        isFirstOrigin || classChanged
          ? getStarterEquipmentForClass(originClass)
          : prev.equipment;
      return {
        ...prev,
        name: cleanName,
        faction: originFaction,
        baseClass: originClass,
        clanId: targetClanId,
        hasCompletedOrigin: true,
        talents: classChanged ? [] : prev.talents,
        equipment: nextEq,
        gold: prev.gold + (isFirstOrigin ? 2500 : 0),
        clanSeals: (prev.clanSeals || 0) + (isFirstOrigin ? 50 : 0),
      };
    });

    setShowOriginModal(false);
    if (!hero.hasCompletedTutorial) {
      setTutorialStep(0);
      setShowTutorialModal(true);
    }
    showToast(
      `⚡ Присяга принесена: ${FACTIONS[originFaction].name} · Класс «${CLASSES[originClass].name}»!`,
      'success'
    );
  };

  // Start PvP Match (Fetches real opponent from /api/pvp_opponent/:level or specific challenged real player ID)
  const startPvP = async (targetOpponentId?: string) => {
    soundEngine.play('click');
    setCombatMode('pvp');

    let pickedName = `Зеркальная Тень (${hero.name})`;
    let pickedCls: ClassId = hero.baseClass;
    let pickedLvl = hero.level;
    let realOpponentFound = false;
    let opponentHp = Math.floor(computed.hp * 0.94);
    let opponentAtk = Math.floor(computed.damage * 0.88);
    let opponentArmor = Math.floor(computed.armor * 0.88);

    try {
      const targetQuery = targetOpponentId
        ? `&target_id=${encodeURIComponent(targetOpponentId)}`
        : '';
      const res = await fetch(
        `/api/pvp_opponent/${hero.level}?exclude_id=${encodeURIComponent(hero.id)}${targetQuery}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'ok' && data.opponent) {
          realOpponentFound = true;
          pickedName = data.opponent.name;
          pickedCls = (data.opponent.cls as ClassId) || 'knight';
          pickedLvl = Number(data.opponent.level) || hero.level;

          if (typeof data.opponent.hero_data === 'string' && data.opponent.hero_data) {
            try {
              const oppHero = JSON.parse(data.opponent.hero_data) as HeroState;
              const lvlRatio = Math.max(0.65, Math.min(1.45, (oppHero.level || pickedLvl) / Math.max(1, hero.level)));
              opponentHp = Math.max(120, Math.floor(computed.hp * 0.92 * lvlRatio));
              opponentAtk = Math.max(15, Math.floor(computed.damage * 0.86 * lvlRatio));
              opponentArmor = Math.max(10, Math.floor(computed.armor * 0.85 * lvlRatio));
            } catch {
              // use level-scaled defaults
            }
          }
        }
      }
    } catch {
      // network error fallback
    }

    if (!realOpponentFound) {
      showToast(
        'На Арене пока нет других игроков онлайн — вызвана ваша Зеркальная Тень! Пригласите друзей в Telegram-бот.',
        'info'
      );
    }

    const zones: ZoneId[] = ['head', 'chest', 'legs'];
    const pvpEnemy: EnemyEntity = {
      name: pickedName,
      floor: pickedLvl,
      icon: CLASSES[pickedCls].icon,
      themeColor: CLASSES[pickedCls].color,
      playerAvatarUrl: CLASS_AVATARS[pickedCls],
      isBoss: false,
      isMiniBoss: false,
      isRaid: false,
      isPlayer: true,
      hp: opponentHp,
      maxHp: opponentHp,
      nextAtkZone: zones[Math.floor(Math.random() * 3)],
      turnCounter: 1,
      ratingReward: 25 + Math.floor(Math.random() * 10),
      stats: {
        atk: opponentAtk,
        armor: opponentArmor,
        critChance: 12,
        dodge: 8,
        armorPen: pickedLvl,
      },
    };
    setEnemy(pvpEnemy);
    setAtkZone(null);
    setDefZone(null);
    setSkillCooldown(0);
    setEnemyStunned(false);
    setCombo(0);
    setZoneHealth({ head: 3, chest: 3, legs: 3 });
    setEnemyZoneHealth({ head: 3, chest: 3, legs: 3 });
    setCombatLogs([
      {
        id: `pvp-${Date.now()}`,
        text: realOpponentFound
          ? `Колизей Вечности: Ваш соперник — реальный игрок ${pickedName} (Ур. ${pickedLvl})!`
          : `Колизей Вечности: Тренировочная дуэль против «${pickedName}» (ожидание реальных игроков)!`,
        tone: 'sys',
      },
    ]);
    setInspectedProfile(null);
    setCurrentScreen('PVE');
  };

  // Equip & Unequip
  const equipItem = (invIndex: number) => {
    soundEngine.play('click');
    const itemId = hero.inventory[invIndex];
    const item = itemsDb[itemId];
    if (!item) return;

    if (item.type === 'consumable') {
      showToast('Расходники используются с пояса во время боя!', 'info');
      return;
    }
    const itemReqLvl = item.gearLvl || item.lvl;
    const isForgedUpgrade = item.id.includes('_upg_') || item.id.includes('_rfg_');
    if (!isForgedUpgrade && itemReqLvl > hero.level + 5) {
      showToast(
        `Требуется уровень ${Math.max(1, itemReqLvl - 5)} (ваш уровень: ${hero.level})`,
        'error'
      );
      return;
    }
    if (item.allowedClasses && !item.allowedClasses.includes(hero.baseClass)) {
      showToast(`Предмет недоступен для класса ${CLASSES[hero.baseClass].name}!`, 'error');
      return;
    }

    const targetSlot: SlotId =
      item.type === 'ring'
        ? !hero.equipment.ring1
          ? 'ring1'
          : 'ring2'
        : item.type === 'two_handed'
        ? 'weapon1'
        : (item.type as SlotId);

    setHero((prev) => {
      const nextInv = [...prev.inventory];
      nextInv.splice(invIndex, 1);
      const oldItem = prev.equipment[targetSlot];
      if (oldItem && oldItem.id !== 'blocked') {
        nextInv.push(oldItem.id);
      }
      return {
        ...prev,
        inventory: nextInv,
        equipment: {
          ...prev.equipment,
          [targetSlot]: item,
        },
      };
    });
    showToast(`Экипировано: ${item.name}`, 'success');
  };

  // Evaluate item Combat Power score for Smart Comparison & Auto-Equip
  const scoreItemPower = useCallback((it: GameItem | null): number => {
    if (!it || it.type === 'consumable') return 0;
    const s = it.stats;
    return Math.round(
      (s.atk || 0) * 3.5 +
        (s.armor || 0) * 2.5 +
        (s.str || 0) * 3 +
        (s.agi || 0) * 3 +
        (s.end || 0) * 3 +
        (s.mst || 0) * 3 +
        (s.luk || 0) * 2.5 +
        (s.critChance || 0) * 4 +
        (s.critDmg || 0) * 1.5 +
        (s.dodgeChance || 0) * 4 +
        (s.blockChance || 0) * 3.5 +
        (s.armorPen || 0) * 2.5 +
        (s.lifesteal || 0) * 5 +
        (s.counter || 0) * 3 +
        (s.thorns || 0) * 3 +
        (s.dmg_fire || 0) * 2.5 +
        (s.dmg_ice || 0) * 2.5 +
        (s.dmg_dark || 0) * 2.5 +
        (s.dmg_holy || 0) * 2.5
    );
  }, []);

  // Resolve which currently equipped item a bag item would replace
  const getComparedEquippedItem = useCallback(
    (
      it: GameItem | null
    ): { slot: SlotId; slotLabel: string; equipped: GameItem | null } | null => {
      if (!it || it.type === 'consumable') return null;
      const SLOT_LABELS: Record<SlotId, string> = {
        head: 'Шлем',
        chest: 'Доспех',
        belt: 'Пояс',
        boots: 'Сапоги',
        amulet: 'Амулет',
        ring1: 'Кольцо I',
        ring2: 'Кольцо II',
        weapon1: 'Оружие',
        weapon2: 'Левая рука',
      };
      const eq = hero.equipment;
      const targetSlot: SlotId =
        it.type === 'ring'
          ? !eq.ring1
            ? 'ring1'
            : !eq.ring2
            ? 'ring2'
            : scoreItemPower(eq.ring1) <= scoreItemPower(eq.ring2)
            ? 'ring1'
            : 'ring2'
          : it.type === 'two_handed'
          ? 'weapon1'
          : (it.type as SlotId);
      const cur = eq[targetSlot];
      return {
        slot: targetSlot,
        slotLabel: SLOT_LABELS[targetSlot] || targetSlot,
        equipped: cur && cur.id !== 'blocked' ? cur : null,
      };
    },
    [hero.equipment, scoreItemPower]
  );

  // ============================================================================
  // SECRET MERCHANT OF THE ABYSS (ТАЙНЫЙ ТОРГОВЕЦ ЗА АЛМАЗЫ 💎)
  // Auto-refreshes once per 24h day for FREE, or manual refresh for progressive Diamonds:
  // 5 💎 -> 10 💎 -> 20 💎 -> 35 💎 -> 50 💎 -> 75 💎 -> 100 💎
  // ============================================================================
  const SECRET_REFRESH_COSTS = [5, 10, 20, 35, 50, 75, 100];

  interface SecretMerchantOffer {
    slotId: string;
    itemId: string;
    gemPrice: number;
    originalGemPrice?: number;
    badgeText: string;
    bonusTickets?: number;
    bonusGold?: number;
    purchased: boolean;
  }

  interface SecretMerchantState {
    dayKey: string;
    refreshCountToday: number;
    offers: SecretMerchantOffer[];
  }

  const getTodayKey = () => new Date().toISOString().slice(0, 10);

  const buildSecretMerchantOffers = useCallback(
    (targetLvl: number, targetCls: ClassId): SecretMerchantOffer[] => {
      const equipTemplates = Object.values(INITIAL_ITEMS_DB).filter(
        (it) =>
          it.type !== 'consumable' &&
          (!it.allowedClasses || it.allowedClasses.includes(targetCls))
      );
      const pickTpl = (fallbackId: string) =>
        equipTemplates.length > 0
          ? equipTemplates[Math.floor(Math.random() * equipTemplates.length)].id
          : fallbackId;

      // 1. Relic Set Piece of the Day (-25% Discount, +4 forged)
      const relicItem = createDynamicItem(
        pickTpl('base_sword'),
        Math.max(1, targetLvl + 2),
        'relic',
        true,
        true
      );
      relicItem.lvl = 4;
      setItemsDb((prev) => ({ ...prev, [relicItem.id]: relicItem }));

      // 2. Legendary Weapon/Armor (+3 forged)
      const legItem = createDynamicItem(
        pickTpl('base_armor'),
        Math.max(1, targetLvl + 1),
        'legendary',
        true,
        false
      );
      legItem.lvl = 3;
      setItemsDb((prev) => ({ ...prev, [legItem.id]: legItem }));

      // 3. Epic Artifact #1 (+2 forged)
      const epicItem1 = createDynamicItem(
        pickTpl('base_helm'),
        Math.max(1, targetLvl),
        'epic',
        true,
        false
      );
      epicItem1.lvl = 2;
      setItemsDb((prev) => ({ ...prev, [epicItem1.id]: epicItem1 }));

      // 4. Epic Artifact #2 (+2 forged)
      const epicItem2 = createDynamicItem(
        pickTpl('base_ring'),
        Math.max(1, targetLvl),
        'epic',
        false,
        false
      );
      epicItem2.lvl = 2;
      setItemsDb((prev) => ({ ...prev, [epicItem2.id]: epicItem2 }));

      // 5 & 6. Contraband Potion + Raid Tickets / Gold Bundles
      const potionId = INITIAL_ITEMS_DB['pot_big'] ? 'pot_big' : 'pot_small';
      const smallPotionId = INITIAL_ITEMS_DB['pot_small'] ? 'pot_small' : potionId;

      return [
        {
          slotId: `sec_1_${Date.now()}`,
          itemId: relicItem.id,
          gemPrice: 45,
          originalGemPrice: 60,
          badgeText: '🔥 СЕТОВАЯ РЕЛИКВИЯ ДНЯ (-25%)',
          purchased: false,
        },
        {
          slotId: `sec_2_${Date.now()}`,
          itemId: legItem.id,
          gemPrice: 28,
          originalGemPrice: 35,
          badgeText: '👑 ЛЕГЕНДАРНЫЙ АРТЕФАКТ (+3)',
          purchased: false,
        },
        {
          slotId: `sec_3_${Date.now()}`,
          itemId: epicItem1.id,
          gemPrice: 18,
          badgeText: '🔮 ТАЙНЫЙ ДОСПЕХ БЕЗДНЫ (+2)',
          purchased: false,
        },
        {
          slotId: `sec_4_${Date.now()}`,
          itemId: epicItem2.id,
          gemPrice: 15,
          badgeText: '⚡ ЗАКАЛЁННЫЙ ТРОФЕЙ (+2)',
          purchased: false,
        },
        {
          slotId: `sec_5_${Date.now()}`,
          itemId: potionId,
          gemPrice: 8,
          badgeText: '🎟️ КОНТРАБАНДА: ЭЛИКСИР + 3 БИЛЕТА РЕЙДА',
          bonusTickets: 3,
          purchased: false,
        },
        {
          slotId: `sec_6_${Date.now()}`,
          itemId: smallPotionId,
          gemPrice: 6,
          badgeText: '💰 ЛАРЕЦ СНАБЖЕНИЯ: ЗЕЛЬЕ + ЗОЛОТО',
          bonusGold: 4500 + targetLvl * 450,
          purchased: false,
        },
      ];
    },
    [createDynamicItem]
  );

  const [secretMerchant, setSecretMerchant] = useState<SecretMerchantState>(() => {
    try {
      const raw = localStorage.getItem('arena_secret_merchant_v2');
      if (raw) {
        const parsed = JSON.parse(raw) as SecretMerchantState;
        if (parsed && parsed.dayKey === getTodayKey() && Array.isArray(parsed.offers) && parsed.offers.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return {
      dayKey: getTodayKey(),
      refreshCountToday: 0,
      offers: [],
    };
  });

  const [secretResetTimerText, setSecretResetTimerText] = useState<string>('23:59:59');

  // Populate initial offers if empty or if all dynamic item IDs are missing from itemsDb
  useEffect(() => {
    const today = getTodayKey();
    const needsInit =
      secretMerchant.dayKey !== today ||
      secretMerchant.offers.length === 0 ||
      secretMerchant.offers.some((o) => !itemsDb[o.itemId]);

    if (needsInit) {
      const freshOffers = buildSecretMerchantOffers(hero.level, hero.baseClass);
      const nextState: SecretMerchantState = {
        dayKey: today,
        refreshCountToday: secretMerchant.dayKey !== today ? 0 : secretMerchant.refreshCountToday,
        offers: freshOffers,
      };
      setSecretMerchant(nextState);
      try {
        localStorage.setItem('arena_secret_merchant_v2', JSON.stringify(nextState));
      } catch {}
    }
  }, [secretMerchant.dayKey, secretMerchant.offers.length]);

  // 1-second interval for 24h daily reset countdown & automatic midnight refresh
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      if (secretMerchant.dayKey !== today) {
        const freshOffers = buildSecretMerchantOffers(hero.level, hero.baseClass);
        const resetState: SecretMerchantState = {
          dayKey: today,
          refreshCountToday: 0,
          offers: freshOffers,
        };
        setSecretMerchant(resetState);
        try {
          localStorage.setItem('arena_secret_merchant_v2', JSON.stringify(resetState));
        } catch {}
        return;
      }

      const tomorrow = new Date(now);
      tomorrow.setUTCHours(24, 0, 0, 0);
      const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
      const hh = String(Math.floor(diffSec / 3600)).padStart(2, '0');
      const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
      const ss = String(diffSec % 60).padStart(2, '0');
      setSecretResetTimerText(`${hh}:${mm}:${ss}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [secretMerchant.dayKey, hero.level, hero.baseClass, buildSecretMerchantOffers]);

  const getSecretRefreshGemCost = (refreshCount: number): number => {
    if (refreshCount < SECRET_REFRESH_COSTS.length) {
      return SECRET_REFRESH_COSTS[refreshCount];
    }
    return 100 + (refreshCount - SECRET_REFRESH_COSTS.length + 1) * 25;
  };

  const handleManualSecretRefresh = () => {
    const cost = getSecretRefreshGemCost(secretMerchant.refreshCountToday);
    if (hero.gems < cost) {
      soundEngine.play('click');
      showToast(
        `Недостаточно Алмазов для обновления витрины! Нужно ${cost} 💎 (у вас ${hero.gems} 💎).`,
        'error'
      );
      return;
    }

    soundEngine.play('coins');
    const freshOffers = buildSecretMerchantOffers(hero.level, hero.baseClass);
    const nextCount = secretMerchant.refreshCountToday + 1;
    const nextCost = getSecretRefreshGemCost(nextCount);
    const nextState: SecretMerchantState = {
      dayKey: getTodayKey(),
      refreshCountToday: nextCount,
      offers: freshOffers,
    };

    setHero((prev) => ({
      ...prev,
      gems: prev.gems - cost,
    }));
    setSecretMerchant(nextState);
    try {
      localStorage.setItem('arena_secret_merchant_v2', JSON.stringify(nextState));
    } catch {}

    showToast(
      `🕵️ Витрина Тайного Торговца обновлена за ${cost} 💎! Следующее обновление сегодня: ${nextCost} 💎.`,
      'success'
    );
  };

  // Expand Elastic Bag Capacity (+5 slots per expansion up to 35 slots)
  const getBagExpandCost = (curCap: number) => 800 + (curCap - 15) * 250;

  const expandBagCapacity = () => {
    const curCap = hero.bagCapacity || 15;
    if (curCap >= 35) {
      showToast('Сумка уже расширена до максимальных 35 слотов!', 'info');
      return;
    }
    const goldCost = getBagExpandCost(curCap);
    if (hero.gold < goldCost) {
      showToast(`Для расширения сумки на +5 слотов нужно ${goldCost} 💰!`, 'error');
      return;
    }
    soundEngine.play('coins');
    setHero((prev) => ({
      ...prev,
      gold: prev.gold - goldCost,
      bagCapacity: (prev.bagCapacity || 15) + 5,
    }));
    showToast(
      `🎒 Сумка расширена до ${curCap + 5} слотов (+5 ячеек)!`,
      'success'
    );
  };

  // Auto-Equip Best Gear from Bag (1-Click Smart Power Comparison)
  const autoEquipBestGear = () => {
    soundEngine.play('click');
    let equippedCount = 0;
    setHero((prev) => {
      const nextEq = { ...prev.equipment };
      const nextInv = [...prev.inventory];

      for (let i = nextInv.length - 1; i >= 0; i--) {
        const itemId = nextInv[i];
        const it = itemsDb[itemId];
        if (!it || it.type === 'consumable') continue;
        if (it.allowedClasses && !it.allowedClasses.includes(prev.baseClass)) continue;
        const reqLvl = it.gearLvl || it.lvl;
        if (reqLvl > prev.level + 5) continue;

        let targetSlot: SlotId =
          it.type === 'ring'
            ? !nextEq.ring1
              ? 'ring1'
              : !nextEq.ring2
              ? 'ring2'
              : scoreItemPower(nextEq.ring1) <= scoreItemPower(nextEq.ring2)
              ? 'ring1'
              : 'ring2'
            : it.type === 'two_handed'
            ? 'weapon1'
            : (it.type as SlotId);

        const curEquipped = nextEq[targetSlot];
        if (scoreItemPower(it) > scoreItemPower(curEquipped)) {
          nextInv.splice(i, 1);
          if (curEquipped && curEquipped.id !== 'blocked') {
            nextInv.push(curEquipped.id);
          }
          nextEq[targetSlot] = it;
          equippedCount++;
        }
      }
      return {
        ...prev,
        equipment: nextEq,
        inventory: nextInv,
      };
    });

    if (equippedCount > 0) {
      showToast(`⚡ Авто-экипировка: надето лучших предметов (${equippedCount} шт.)!`, 'success');
    } else {
      showToast('На вас уже надето лучшее доступное снаряжение!', 'info');
    }
  };

  const unequipSlot = (slotKey: SlotId) => {
    soundEngine.play('click');
    const item = hero.equipment[slotKey];
    if (!item || item.id === 'blocked') return;
    if (hero.inventory.length >= bagCap) {
      showToast(`Сумка полна (${bagCap}/${bagCap})! Расширьте сумку или продайте лишнее.`, 'error');
      return;
    }
    setHero((prev) => ({
      ...prev,
      inventory: [...prev.inventory, item.id],
      equipment: {
        ...prev.equipment,
        [slotKey]: null,
      },
    }));
  };

  // Blacksmith upgrade (3-Stage Forging: +1..+10 Safe 100%, +11..+15 Master Pity, +16..+20 Abyssal Pity + Clan Forge Bonus)
  const getForgeSuccessChance = (itemLvl: number, pity: number) => {
    const clanBonus = computed.ctForgeChanceBonus || 0;
    if (pity >= 100 || itemLvl < 10) return 100;
    if (itemLvl < 15) return Math.min(100, 65 + clanBonus + Math.floor(pity * 0.35));
    return Math.min(100, 35 + clanBonus + Math.floor(pity * 0.65));
  };

  // Resolve currently selected item in Blacksmith (either from Equipped Slot or Bag Slot)
  const getSelectedForgeItem = (): GameItem | null => {
    if (forgeSelectedSlot) {
      return hero.equipment[forgeSelectedSlot] || null;
    }
    if (forgeSelectedIndex !== null) {
      const id = hero.inventory[forgeSelectedIndex];
      return id ? itemsDb[id] || null : null;
    }
    return null;
  };

  // Balanced Forge Economy Helpers (Eliminates exponential item.price * 1.24^lvl gold wall)
  const getForgeUpgradeCost = useCallback(
    (item: GameItem): number => {
      const tier = Math.max(1, item.gearLvl || 1);
      const rMult =
        { common: 1.0, rare: 1.2, epic: 1.45, legendary: 1.75, relic: 2.1 }[item.rarity] ||
        1.0;
      const temperCurve = 35 + item.lvl * 28 + Math.pow(item.lvl, 1.65) * 12;
      const rawCost = Math.floor((temperCurve + tier * (12 + item.lvl * 4)) * rMult);
      return Math.max(25, Math.floor(rawCost * (computed.ctForgeCostMult || 1)));
    },
    [computed.ctForgeCostMult]
  );

  const getForgeReforgeCost = useCallback(
    (item: GameItem): { gold: number; gems: number } => {
      const tier = Math.max(1, item.gearLvl || 1);
      const rMult =
        { common: 1.0, rare: 1.15, epic: 1.35, legendary: 1.65, relic: 2.0 }[item.rarity] ||
        1.0;
      const rawGold = Math.floor((120 + tier * 24 + item.lvl * 75) * rMult);
      return {
        gold: Math.max(50, Math.floor(rawGold * (computed.ctForgeCostMult || 1))),
        gems: item.rarity === 'relic' ? 3 : 2,
      };
    },
    [computed.ctForgeCostMult]
  );

  const upgradeItem = () => {
    const item = getSelectedForgeItem();
    if (!item || item.type === 'consumable') return;

    const cost = getForgeUpgradeCost(item);
    if (hero.gold < cost) {
      showToast(`Недостаточно золота для ковки (нужно ${cost.toLocaleString()} 💰)!`, 'error');
      return;
    }
    if (item.lvl >= 20) {
      showToast('Предмет уже достиг максимального +20 уровня закалки!', 'info');
      return;
    }

    soundEngine.play('forge');
    setForgeHammerAnim(true);
    setTimeout(() => setForgeHammerAnim(false), 380);

    const currentPity = hero.forgePity || 0;
    const successChance = getForgeSuccessChance(item.lvl, currentPity);
    const isSuccess = Math.random() * 100 <= successChance;

    if (!isSuccess) {
      const nextPity = Math.min(100, currentPity + 25);
      setHero((prev) => ({
        ...prev,
        gold: prev.gold - cost,
        forgePity: nextPity,
      }));
      showToast(
        `Сталь выдержала, но закалка сорвалась! Гарант Мастера: ${nextPity}% (+25%)`,
        'info'
      );
      return;
    }

    const newItem: GameItem = JSON.parse(JSON.stringify(item));
    const baseId = newItem.id.split('_upg_')[0];
    newItem.id = `${baseId}_upg_${Date.now()}`;
    newItem.lvl += 1;
    newItem.gearLvl = item.gearLvl || 1;
    newItem.price = Math.floor(newItem.price + cost * 0.35);
    const statGrowth = newItem.lvl > 15 ? 1.13 : 1.11;
    (Object.keys(newItem.stats) as (keyof ItemStats)[]).forEach((s) => {
      const val = newItem.stats[s];
      if (val) {
        if (s === 'lifesteal' || s === 'counter' || s === 'thorns') {
          newItem.stats[s] = Math.min(35, val + 1);
        } else if (String(s).startsWith('res_')) {
          newItem.stats[s] = Math.min(60, val + 2);
        } else if (s === 'critChance' || s === 'dodgeChance' || s === 'blockChance') {
          newItem.stats[s] = Math.min(35, val + 1);
        } else {
          newItem.stats[s] = Math.max(val + 1, Math.ceil(val * statGrowth));
        }
      }
    });

    setItemsDb((prev) => ({ ...prev, [newItem.id]: newItem }));
    setHero((prev) => {
      const nextInv = [...prev.inventory];
      const nextEq = { ...prev.equipment };
      if (forgeSelectedSlot) {
        nextEq[forgeSelectedSlot] = newItem;
      } else if (forgeSelectedIndex !== null) {
        nextInv[forgeSelectedIndex] = newItem.id;
      }
      const q = prev.quests.forge_upg;
      const nextQuests = {
        ...prev.quests,
        forge_upg:
          q && !q.claimed
            ? {
                ...q,
                progress: Math.min(DAILY_QUESTS.forge_upg.target, q.progress + 1),
              }
            : q,
      };
      return {
        ...prev,
        gold: prev.gold - cost,
        forgePity: item.lvl >= 10 ? 0 : prev.forgePity || 0,
        equipment: nextEq,
        inventory: nextInv,
        quests: nextQuests,
      };
    });
    showToast(`Закалка успешна! Ур. +${newItem.lvl}: ${newItem.name}!`, 'success');
  };

  // Stage III High-Content: Reforge Secondary Affixes (Reroll secondary stats for God-Roll builds)
  const reforgeItemAffixes = () => {
    const item = getSelectedForgeItem();
    if (!item || item.type === 'consumable') return;

    if (item.rarity === 'common' || item.rarity === 'rare') {
      showToast(
        'Перековка Чар доступна только для Эпических, Легендарных и Реликтовых вещей!',
        'error'
      );
      return;
    }

    const { gold: goldCost, gems: gemCost } = getForgeReforgeCost(item);

    if (hero.gold < goldCost || hero.gems < gemCost) {
      showToast(`Требуется ${goldCost.toLocaleString()} 💰 и ${gemCost} 💎 для Перековки Чар!`, 'error');
      return;
    }

    soundEngine.play('skill');
    setForgeHammerAnim(true);
    setTimeout(() => setForgeHammerAnim(false), 380);

    const newItem: GameItem = JSON.parse(JSON.stringify(item));
    const baseId = newItem.id.split('_rfg_')[0];
    newItem.id = `${baseId}_rfg_${Date.now()}`;
    const effectiveTier = Math.max(1, newItem.gearLvl || newItem.lvl);

    // Preserve primary atk/armor and primary attributes, reroll bonus affixes
    const nextStats: ItemStats = {};
    if (newItem.stats.atk) nextStats.atk = Math.ceil(newItem.stats.atk * 1.04);
    if (newItem.stats.armor) nextStats.armor = Math.ceil(newItem.stats.armor * 1.04);

    const attrPool: (keyof ItemStats)[] = ['str', 'agi', 'end', 'mst', 'luk'];
    const numAttrs = newItem.rarity === 'relic' ? 3 : newItem.rarity === 'legendary' ? 2 : 1;
    const scale =
      (effectiveTier <= 30
        ? effectiveTier * 0.85
        : 25.5 + (effectiveTier - 30) * 0.65) *
      (newItem.rarity === 'relic' ? 2.4 : 1.7);

    for (let i = 0; i < numAttrs; i++) {
      const st = attrPool[Math.floor(Math.random() * attrPool.length)];
      nextStats[st] = (nextStats[st] || 0) + Math.max(2, Math.floor(scale * 0.95));
    }

    const numAffixes = newItem.rarity === 'relic' ? 3 : 2;
    const bonusPool = SECONDARY_STATS.slice(5);
    for (let i = 0; i < numAffixes; i++) {
      const bStat = bonusPool[Math.floor(Math.random() * bonusPool.length)];
      if (bStat === 'lifesteal' || bStat === 'counter' || bStat === 'thorns') {
        nextStats[bStat] = Math.min(28, Math.max(5, Math.floor(effectiveTier * 0.25 + 6)));
      } else if (String(bStat).startsWith('dmg_')) {
        nextStats[bStat] = Math.max(8, Math.floor(scale * 1.65));
      } else if (String(bStat).startsWith('res_')) {
        nextStats[bStat] = Math.min(48, Math.max(10, Math.floor(effectiveTier * 0.4 + 10)));
      } else if (bStat === 'critChance' || bStat === 'dodgeChance' || bStat === 'blockChance') {
        nextStats[bStat] = Math.min(24, Math.max(4, Math.floor(effectiveTier * 0.22 + 5)));
      } else if (bStat === 'critDmg') {
        nextStats[bStat] = Math.min(85, Math.max(15, Math.floor(effectiveTier * 0.75 + 15)));
      } else {
        nextStats[bStat] = Math.max(4, Math.floor(scale * 0.85));
      }
    }

    const newPrefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
    const words = newItem.name.split(' ');
    const coreName = words.length > 1 ? words.slice(1).join(' ') : newItem.name;
    newItem.name = `${newPrefix} ${coreName}`;
    newItem.stats = nextStats;

    setItemsDb((prev) => ({ ...prev, [newItem.id]: newItem }));
    setHero((prev) => {
      const nextInv = [...prev.inventory];
      const nextEq = { ...prev.equipment };
      if (forgeSelectedSlot) {
        nextEq[forgeSelectedSlot] = newItem;
      } else if (forgeSelectedIndex !== null) {
        nextInv[forgeSelectedIndex] = newItem.id;
      }
      return {
        ...prev,
        gold: prev.gold - goldCost,
        gems: prev.gems - gemCost,
        equipment: nextEq,
        inventory: nextInv,
      };
    });
    showToast(`🔮 Чары перекованы: ${newItem.name}!`, 'success');
  };

  // Stage III Endgame Prestige: Tower Ascension (★1 .. ★10)
  const ascendTower = () => {
    const currentAsc = hero.ascension || 0;
    if (hero.maxFloor < 100) {
      showToast(
        `Для Вознесения Башни покорите 100-й этаж (сейчас: ${hero.maxFloor}/100)!`,
        'error'
      );
      return;
    }
    if (currentAsc >= 10) {
      showToast('Вы уже достигли максимального X Ранга Вознесения Древних!', 'info');
      return;
    }

    soundEngine.play('win');
    const nextAsc = currentAsc + 1;
    setHero((prev) => ({
      ...prev,
      ascension: nextAsc,
      floor: 1,
      maxFloor: 1,
      gems: prev.gems + 15,
      tickets: prev.maxTickets,
    }));
    initPveCombat(1);
    showToast(
      `🌟 ВОЗНЕСЕНИЕ ★${nextAsc}! +${nextAsc * 25}% ко всем статам, +${
        nextAsc * 35
      }% золота и +15 💎!`,
      'success'
    );
  };

  // Quick 1-Click Stage Preset Switcher so the user can test Stage I, II, and III balance immediately
  const jumpToStagePreset = (stageId: 1 | 2 | 3) => {
    if (fairPlayMode) {
      showToast(
        '🛡️ Включен режим «Честная Игра»! Отключите его в верхней панели, если хотите протестировать пресеты стадий.',
        'info'
      );
      return;
    }
    soundEngine.play('skill');
    const targetFloor = stageId === 1 ? 12 : stageId === 2 ? 42 : 82;
    const targetLevel = stageId === 1 ? 15 : stageId === 2 ? 45 : 85;
    const clsGrowth = CLASSES[hero.baseClass].growth;

    setHero((prev) => ({
      ...prev,
      level: targetLevel,
      floor: targetFloor,
      maxFloor: Math.max(prev.maxFloor, stageId === 3 ? 100 : targetFloor),
      exp: 0,
      expNext: getExpReq(targetLevel),
      gold: Math.max(prev.gold, stageId === 3 ? 75000 : stageId === 2 ? 25000 : 6000),
      gems: Math.max(prev.gems, stageId === 3 ? 45 : 20),
      ascension: stageId === 3 ? Math.max(1, prev.ascension || 0) : prev.ascension || 0,
      baseStats: {
        str: 5 + targetLevel * clsGrowth.str,
        agi: 5 + targetLevel * clsGrowth.agi,
        end: 5 + targetLevel * clsGrowth.end,
        mst: 5 + targetLevel * clsGrowth.mst,
        luk: 5 + targetLevel * clsGrowth.luk,
      },
    }));
    initPveCombat(targetFloor);
    showToast(
      `Переход к ${GAME_STAGES[stageId - 1].name} (Ур. ${targetLevel}, Этаж ${targetFloor})!`,
      'success'
    );
  };

  // Format Item Stats helper
  const formatStatsList = (stats: ItemStats) => {
    const res: { label: string; color?: string }[] = [];
    if (stats.atk) res.push({ label: `Урон +${stats.atk}` });
    if (stats.armor) res.push({ label: `Броня +${stats.armor}` });
    if (stats.str) res.push({ label: `СИЛ +${stats.str}` });
    if (stats.agi) res.push({ label: `ЛОВ +${stats.agi}` });
    if (stats.end) res.push({ label: `ВЫН +${stats.end}` });
    if (stats.mst) res.push({ label: `МСТ +${stats.mst}` });
    if (stats.luk) res.push({ label: `УДЧ +${stats.luk}` });
    if (stats.critChance) res.push({ label: `Крит +${stats.critChance}%` });
    if (stats.dodgeChance) res.push({ label: `Уворот +${stats.dodgeChance}%` });
    if (stats.blockChance) res.push({ label: `Блок +${stats.blockChance}%` });
    if (stats.armorPen) res.push({ label: `Пробитие +${stats.armorPen}` });
    if (stats.critDmg) res.push({ label: `Крит. Урон +${stats.critDmg}%` });
    if (stats.lifesteal)
      res.push({ label: `Вампиризм ${stats.lifesteal}%`, color: 'text-rose-400' });
    if (stats.counter)
      res.push({ label: `Контратака ${stats.counter}%`, color: 'text-purple-400' });
    if (stats.thorns)
      res.push({ label: `Шипы ${stats.thorns}%`, color: 'text-amber-400' });
    if (stats.dmg_fire)
      res.push({ label: `Огонь +${stats.dmg_fire}`, color: 'text-orange-400' });
    if (stats.res_fire)
      res.push({ label: `Рез. Огню ${stats.res_fire}%`, color: 'text-orange-400' });
    if (stats.dmg_ice) res.push({ label: `Лёд +${stats.dmg_ice}`, color: 'text-sky-400' });
    if (stats.res_ice)
      res.push({ label: `Рез. Льду ${stats.res_ice}%`, color: 'text-sky-400' });
    if (stats.dmg_dark)
      res.push({ label: `Тьма +${stats.dmg_dark}`, color: 'text-purple-400' });
    if (stats.res_dark)
      res.push({ label: `Рез. Тьме ${stats.res_dark}%`, color: 'text-purple-400' });
    if (stats.dmg_holy)
      res.push({ label: `Свет +${stats.dmg_holy}`, color: 'text-amber-300' });
    if (stats.res_holy)
      res.push({ label: `Рез. Свету ${stats.res_holy}%`, color: 'text-amber-300' });
    return res;
  };

  const navItems: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
    { id: 'hero', label: 'Герой', icon: <Shield className="w-4 h-4" /> },
    { id: 'talents', label: 'Таланты', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'PVE', label: 'В бой', icon: <Swords className="w-4 h-4" /> },
    { id: 'boss', label: 'Рейды', icon: <Skull className="w-4 h-4" /> },
    { id: 'arena', label: 'Арена', icon: <Trophy className="w-4 h-4" /> },
    { id: 'blacksmith', label: 'Кузня', icon: <Hammer className="w-4 h-4" /> },
    { id: 'shop', label: 'Лавка', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'classes', label: 'Класс', icon: <Landmark className="w-4 h-4" /> },
    { id: 'quests', label: 'Квесты', icon: <ScrollText className="w-4 h-4" /> },
    { id: 'rating', label: 'Рейтинг', icon: <Medal className="w-4 h-4" /> },
    { id: 'friends', label: 'Клан 🏰', icon: <Users className="w-4 h-4" /> },
  ];

  // Quick Sandbox Cheat Actions for User Testing
  const grantSandboxLoot = () => {
    soundEngine.play('coins');
    const templates = [
      'base_sword',
      'base_chest',
      'base_shield',
      'base_amulet',
      'base_ring',
    ];
    const tpl = templates[Math.floor(Math.random() * templates.length)];
    const relic = createDynamicItem(tpl, hero.level, 'relic', true, true);
    setHero((prev) => {
      const cap = prev.bagCapacity || 15;
      if (prev.inventory.length >= cap) {
        showToast(`Сумка полна (${cap}/${cap})! Расширьте сумку или освободите слот.`, 'error');
        return prev;
      }
      showToast(`В сумку добавлена Реликвия: ${relic.name}!`, 'success');
      return { ...prev, inventory: [...prev.inventory, relic.id] };
    });
  };

  return (
    <div
      className={`${
        viewLayout === 'mobile'
          ? 'h-[100dvh] max-h-[100dvh] overflow-hidden'
          : 'min-h-screen'
      } ${
        perfMode === 'lite' ? 'perf-lite bg-[#08080c]' : 'bg-[#07070a] bg-fixed bg-cover bg-center'
      } text-zinc-100 flex flex-col select-none`}
      style={
        perfMode === 'lite'
          ? undefined
          : {
              backgroundImage: `radial-gradient(circle at 50% 15%, rgba(20, 16, 12, 0.72) 0%, rgba(6, 6, 9, 0.96) 80%), url('/static/begraund/1784901836658.png')`,
            }
      }
    >
      {/* 1. Ultra-Clean Decluttered Top Bar (Title + Telegram Cloud Status + Chat & Menu) */}
      <header className="flex items-center justify-between gap-2 px-3 sm:px-5 h-10 sm:h-11 shrink-0 border-b border-amber-500/20 bg-zinc-950/95 backdrop-blur-md z-40 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => {
              setViewLayout('mobile');
              setCurrentScreen('hero');
            }}
            className="font-display text-xs sm:text-sm font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ⚔️ КРОВЬ И КЛЯТВА
          </button>

          <button
            onClick={() => {
              soundEngine.play('click');
              setShowCloudSaveModal(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/40 bg-emerald-950/60 hover:bg-emerald-900/60 text-[10px] font-bold text-emerald-300 cursor-pointer transition-colors"
            title="Хранение данных на серверах Telegram CloudStorage"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{tgCloudSynced ? 'TG Cloud' : 'TG Sync'}</span>
          </button>
        </div>

        {/* Clean Right Controls: ONLY Live Chat & Unified Settings Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              soundEngine.play('click');
              setShowClanChatDrawer(true);
              setChatUnreadCount(0);
            }}
            className="relative px-2.5 py-1 rounded-lg border border-amber-400/60 bg-gradient-to-r from-amber-950/90 to-rose-950/80 hover:from-amber-900 hover:to-rose-900 text-amber-200 text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Живой чат Клана и Общий зал Арены"
          >
            <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            <span>Чат</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {chatUnreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black">
                {chatUnreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              soundEngine.play('click');
              setShowSettingsMenuModal(true);
            }}
            className="px-2.5 py-1 rounded-lg border border-zinc-700 bg-zinc-900/90 hover:border-amber-500/50 text-zinc-200 text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Меню: Telegram Cloud, Звук, Графика 60 FPS, Обучение и Настройки"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <span>Меню</span>
          </button>
        </div>
      </header>

      {/* Toast Notification Banner with Spring Entrance & Animated Countdown Bar */}
      {toastMsg && (
        <div
          key={toastMsg.text}
          className={`fixed top-12 right-3 left-3 sm:left-auto z-50 sm:max-w-sm px-3.5 py-2.5 rounded-xl border backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.85)] flex items-center gap-2.5 overflow-hidden animate-toast-enter ${
            toastMsg.type === 'error'
              ? 'border-rose-500/60 bg-zinc-950/95'
              : toastMsg.type === 'success'
              ? 'border-emerald-500/60 bg-zinc-950/95'
              : 'border-amber-500/60 bg-zinc-950/95'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toastMsg.type === 'error'
                ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
                : toastMsg.type === 'success'
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                : 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]'
            }`}
          />
          <span
            className={`text-xs font-semibold leading-snug ${
              toastMsg.type === 'error'
                ? 'text-rose-300'
                : toastMsg.type === 'success'
                ? 'text-emerald-300'
                : 'text-amber-200'
            }`}
          >
            {toastMsg.text}
          </span>
          <button
            onClick={() => setToastMsg(null)}
            className="text-zinc-400 hover:text-zinc-200 ml-auto cursor-pointer shrink-0 transition-transform active:scale-90"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <div
            className={`absolute bottom-0 left-0 right-0 h-0.5 animate-toast-progress ${
              toastMsg.type === 'error'
                ? 'bg-rose-500/80'
                : toastMsg.type === 'success'
                ? 'bg-emerald-400/80'
                : 'bg-amber-400/80'
            }`}
          />
        </div>
      )}

      {/* Non-intrusive Auto-Save Sync Toast */}
      {showSyncToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 left-3 z-40 pointer-events-none px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-zinc-950/90 backdrop-blur-md shadow-lg flex items-center gap-1.5 text-[10px] text-zinc-300 animate-sync-pill"
        >
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Check className="w-2 h-2" />
          </span>
          <span>Сохранено</span>
        </div>
      )}

      {/* Main Content Container */}
      <main
        className={`flex-1 min-h-0 w-full mx-auto flex flex-col ${
          viewLayout === 'mobile'
            ? 'max-w-[1180px] px-1.5 sm:px-3 py-1 sm:py-2'
            : 'max-w-[1400px] px-3 sm:px-6 py-4'
        }`}
      >
        {viewLayout === 'architecture' ? (
          <div className="overflow-y-auto pr-1 animate-screen-transition">
            <TelegramDeployCenter onNotify={showToast} />
          </div>
        ) : (
          /* PLAYABLE GAME SIMULATOR (FLUID 1-SCREEN OR SPLIT SANDBOX) */
          <div
            className={
              viewLayout === 'split'
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
                : 'flex-1 min-h-0 flex flex-col w-full'
            }
          >
            {/* LEFT / CENTER: FLUID RESPONSIVE GAME FRAME FOR ALL PHONES & TABLETS */}
            <div
              className={
                viewLayout === 'mobile'
                  ? 'flex-1 min-h-0 flex flex-col w-full'
                  : 'lg:col-span-5 xl:col-span-5 flex justify-center'
              }
            >
              <div
                className={`w-full ${
                  viewLayout === 'split'
                    ? 'max-w-[440px] h-[760px]'
                    : 'flex-1 min-h-0'
                } rounded-2xl aaa-panel overflow-hidden flex flex-col ${
                  screenShake ? 'animate-shake' : ''
                }`}
              >
                {/* UNIFIED COMPACT HERO HUD (1 Slim Bar for Hero, EXP, Floor & Currencies) */}
                <div className="px-2.5 sm:px-4 py-1.5 bg-gradient-to-r from-zinc-950 via-[#12100e] to-zinc-950 border-b border-amber-500/25 shrink-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {/* Left: Class Icon, Name, Level, Floor, Ascension */}
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="text-base sm:text-lg shrink-0">
                        {CLASSES[hero.baseClass].icon}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-amber-100 truncate text-xs sm:text-sm">
                            {hero.name}
                          </span>
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setOriginName(hero.name);
                              setOriginFaction(hero.faction || 'alliance');
                              setOriginClass(hero.baseClass);
                              setShowOriginModal(true);
                            }}
                            title="Ритуал Происхождения: Выбор Стороны (Альянс / Тьма), Класса и Клана"
                            className={`px-1.5 py-0.2 rounded border text-[9.5px] font-extrabold shrink-0 cursor-pointer transition-transform active:scale-95 flex items-center gap-1 ${
                              (hero.faction || 'alliance') === 'alliance'
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-purple-950/90 border-purple-400/60 text-purple-200'
                            }`}
                          >
                            <span>
                              {(hero.faction || 'alliance') === 'alliance' ? '☀️ Альянс' : '🩸 Тьма'}
                            </span>
                          </button>
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono-num text-amber-300 font-extrabold shrink-0">
                            Ур.{hero.level}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-emerald-950/80 border border-emerald-500/30 text-[10px] font-mono-num text-emerald-300 font-extrabold shrink-0">
                            Эт.{hero.floor}
                          </span>
                          {(hero.ascension || 0) > 0 && (
                            <span className="px-1 py-0.2 rounded bg-rose-950 border border-rose-500/50 text-rose-200 font-mono-num text-[10px] font-bold shrink-0">
                              ★{hero.ascension}
                            </span>
                          )}
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setCurrentScreen('talents');
                            }}
                            title={`Подкласс: ${subClassInfo.activeSub.name} (${subClassInfo.activeSub.passiveBonusText})`}
                            className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-zinc-900/90 border border-amber-400/40 text-[9.5px] font-bold text-amber-200 hover:border-amber-300 cursor-pointer shrink-0"
                          >
                            <span>{subClassInfo.activeSub.icon}</span>
                            <span className="truncate max-w-[115px]">
                              {subClassInfo.activeSub.name}
                            </span>
                          </button>
                        </div>
                        {/* Integrated Slim EXP Progress Bar */}
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <div className="w-20 sm:w-32 h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-amber-500/25">
                            <div
                              className="h-full aaa-exp-bar transition-all duration-300"
                              style={{
                                width: `${Math.min(100, (hero.exp / hero.expNext) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="text-[9px] font-mono-num text-zinc-400">
                            {hero.exp}/{hero.expNext} XP
                          </span>
                          {hero.unspentPoints > 0 && (
                            <span className="text-[9px] font-bold text-emerald-400 animate-pulse">
                              +{hero.unspentPoints} очк.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Currencies (Gold, Gems, Tickets) + Quick '?' Action Spotlight Trigger */}
                    <div className="flex items-center gap-1 sm:gap-1.5 font-mono-num text-[11px] sm:text-xs shrink-0">
                      <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-zinc-900/90 border border-amber-500/30 text-amber-300 font-bold">
                        💰 {hero.gold >= 100000 ? `${(hero.gold / 1000).toFixed(0)}k` : hero.gold.toLocaleString()}
                      </span>
                      <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-zinc-900/90 border border-sky-500/30 text-sky-300 font-bold">
                        💎 {hero.gems}
                      </span>
                      <span
                        title="Билеты Рейда"
                        className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md bg-zinc-900/90 border border-rose-500/30 text-rose-300 font-bold"
                      >
                        🎟️ {hero.tickets}
                      </span>
                      <button
                        onClick={() => {
                          soundEngine.play('click');
                          setShowScreenHelp((prev) => !prev);
                        }}
                        title="Пояснение механики этого экрана и подсветка кнопок действий (?)"
                        className={`w-6 h-6 rounded-lg border font-sans font-black text-xs flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                          showScreenHelp
                            ? 'bg-sky-400 text-zinc-950 border-white shadow-[0_0_12px_rgba(56,189,248,0.85)]'
                            : 'bg-sky-950/90 hover:bg-sky-900 border-sky-400/60 text-sky-200'
                        }`}
                      >
                        ?
                      </button>
                    </div>
                  </div>
                </div>

                {/* ACTIVE FLUID SCREEN VIEWPORT (Fits on 1 Screen on Phones & Tablets) */}
                <div
                  className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3 flex flex-col bg-cover bg-center relative"
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(10,10,14,0.88) 0%, rgba(7,7,10,0.95) 100%), url('/static/begraund/1784901836658.png')`,
                  }}
                >
                  {/* CONTEXTUAL '?' SCREEN MECHANICS & ACTION SPOTLIGHT POPUP */}
                  {showScreenHelp && (() => {
                    const guide = SCREEN_HELP_GUIDES[currentScreen] || SCREEN_HELP_GUIDES.hero;
                    return (
                      <div className="mb-2.5 p-3 rounded-2xl border-2 border-sky-400/80 bg-zinc-950/95 shadow-[0_14px_38px_rgba(0,0,0,0.95),0_0_24px_rgba(56,189,248,0.28)] animate-modal-card z-30">
                        <div className="flex items-start justify-between gap-2 pb-2 border-b border-sky-500/25">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-xl bg-sky-500 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.7)]">
                              ?
                            </span>
                            <div className="min-w-0">
                              <div className="font-display text-xs sm:text-sm font-black text-sky-300 tracking-wide">
                                {guide.title}
                              </div>
                              <div className="text-[11px] text-zinc-200 leading-snug">
                                {guide.subtitle}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setShowScreenHelp(false);
                            }}
                            className="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-extrabold cursor-pointer shrink-0"
                          >
                            Понятно ✕
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2">
                          {guide.actions.map((act) => (
                            <div
                              key={act.badge + act.name}
                              className="p-2 rounded-xl bg-zinc-900/95 border border-sky-500/35 flex items-start gap-2"
                            >
                              <span className="px-1.5 py-0.5 rounded-md bg-sky-400 text-zinc-950 font-black text-xs leading-none shrink-0 mt-0.5">
                                {act.badge}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[11px] font-extrabold text-amber-300 leading-tight">
                                  {act.name}
                                </div>
                                <div className="text-[10.5px] text-zinc-200 leading-snug mt-0.5">
                                  {act.desc}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-2 pt-1.5 border-t border-zinc-800/90 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                          <span className="text-emerald-300 font-semibold">
                            💡 {guide.tip}
                          </span>
                          <span className="text-sky-300/90 font-bold text-[10px]">
                            ✨ Подсвеченные кнопки ①–④ ниже можно нажимать прямо сейчас!
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  <div
                    key={`${currentScreen}-${clanTab}`}
                    className="flex-1 min-h-0 flex flex-col animate-screen-transition"
                  >
                  {/* SCREEN 1: HERO & INVENTORY (FLUID 1-SCREEN PAPERDOLL + STATS + BAG) */}
                  {currentScreen === 'hero' && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start my-auto">
                      {/* LEFT COLUMN ON TABLETS (md:col-span-6): Compact Stage Bar + Paperdoll Diorama */}
                      <div className="md:col-span-6 space-y-2">
                        {/* Compact 1-Row Stage & Ascension Strip */}
                        {(() => {
                          const activeStage = getStageForFloor(hero.floor);
                          const ascRank = hero.ascension || 0;
                          return (
                            <div className="p-2 rounded-xl aaa-gilded-frame space-y-1.5">
                              <div className="flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-display text-[11px] font-extrabold text-amber-300 truncate">
                                    {activeStage.name} ({activeStage.floorRange})
                                  </span>
                                  {ascRank > 0 && (
                                    <span className="px-1.5 py-0.2 rounded bg-rose-950 border border-rose-500/60 text-rose-200 font-mono-num text-[9px] shrink-0">
                                      ★{ascRank} (+{ascRank * 25}%)
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={ascendTower}
                                    className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase border transition-all cursor-pointer ${
                                      hero.maxFloor >= 100
                                        ? 'aaa-btn-crimson animate-pulse'
                                        : 'bg-zinc-900/90 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                                    }`}
                                    title="Вознесение Башни после 100 этажа (+25% ко всем статам)"
                                  >
                                    🌟 ★{(hero.ascension || 0) + 1} ({hero.maxFloor}/100)
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: 'Сброс Прогресса',
                                        message:
                                          'Сбросить прогресс героя до начального 1 уровня и стартового снаряжения?',
                                        onConfirm: () => {
                                          localStorage.removeItem('arena_rpg_preview_hero_v1');
                                          setHero(DEFAULT_HERO);
                                          showToast(
                                            'Прогресс сброшен до начального состояния.',
                                            'info'
                                          );
                                        },
                                      })
                                    }
                                    className="p-1 text-[10px] font-bold bg-rose-950/90 text-rose-200 border border-rose-700/60 rounded-lg hover:bg-rose-900 cursor-pointer"
                                    title="Сброс героя"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              {/* 3 Compact Stage Pills */}
                              <div className="grid grid-cols-3 gap-1">
                                {GAME_STAGES.map((st) => {
                                  const isCurrent = activeStage.id === st.id;
                                  return (
                                    <button
                                      key={st.id}
                                      onClick={() => jumpToStagePreset(st.id)}
                                      className={`px-2 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                                        isCurrent
                                          ? `${st.badgeColor}`
                                          : 'bg-zinc-950/85 border-zinc-800/90 text-zinc-400 hover:border-amber-500/40'
                                      }`}
                                      title={`${st.name} (${st.recLevel})`}
                                    >
                                      <div className="flex items-center justify-between text-[9px] font-extrabold">
                                        <span>СТ. {st.id === 1 ? 'I' : st.id === 2 ? 'II' : 'III'}</span>
                                        <span className="font-mono-num opacity-80">{st.recLevel}</span>
                                      </div>
                                      <div className="text-[9px] font-mono-num text-amber-300/90 truncate">
                                        💰x{st.goldScale} · Рел.+{st.relicBonusChance}%
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Compact Paperdoll Diorama */}
                        <div
                          className={`p-2.5 rounded-2xl aaa-gilded-frame bg-cover bg-center relative overflow-hidden ${
                            showScreenHelp ? 'help-spotlight-ring' : ''
                          }`}
                          style={{
                            backgroundImage: `radial-gradient(circle at 50% 45%, rgba(25,20,15,0.45) 0%, rgba(8,8,12,0.94) 85%), url('/static/begraund/1784901836658.png')`,
                          }}
                        >
                          {showScreenHelp && (
                            <span className="absolute top-1.5 left-1.5 z-30 px-1.5 py-0.5 rounded-md bg-sky-400 text-zinc-950 font-black text-[10px] shadow">
                              ① Кукла Экипировки (9 слотов)
                            </span>
                          )}
                          <div className="grid grid-cols-12 gap-2 items-center relative z-10">
                            {/* Left Column: Head, Chest, Belt, Boots */}
                            <div className="col-span-3 flex flex-col gap-1.5">
                              {(
                                [
                                  { id: 'head', label: 'Шлем' },
                                  { id: 'chest', label: 'Броня' },
                                  { id: 'belt', label: 'Пояс' },
                                  { id: 'boots', label: 'Обувь' },
                                ] as { id: SlotId; label: string }[]
                              ).map((slot) => {
                                const item = hero.equipment[slot.id];
                                const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                                return (
                                  <button
                                    key={slot.id}
                                    onClick={() => unequipSlot(slot.id)}
                                    className={`h-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center relative transition-all active:scale-95 cursor-pointer group ${
                                      item && rStyle
                                        ? `${rStyle.border} ${rStyle.bg} ${rStyle.glow}`
                                        : 'aaa-slot hover:border-amber-500/40'
                                    }`}
                                    title={
                                      item
                                        ? `${item.name} (Тир ${item.gearLvl || 1} · +${item.lvl} — нажмите, чтобы снять)`
                                        : slot.label
                                    }
                                  >
                                    {item ? (
                                      <ItemIconGraphic item={item} size="sm" />
                                    ) : (
                                      <SlotSilhouetteGraphic slotId={slot.id} />
                                    )}
                                    <span className="text-[8px] text-zinc-300/90 font-semibold leading-none mt-0.5">
                                      {item ? `+${item.lvl}` : slot.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Center Class Character Portrait + Weapons Row */}
                            <div className="col-span-6 flex flex-col items-center">
                              <div className="w-full h-36 sm:h-44 rounded-xl border-2 border-amber-400/60 bg-zinc-950 overflow-hidden relative shadow-[0_8px_25px_rgba(0,0,0,0.95)]">
                                <img
                                  src={CLASS_AVATARS[hero.baseClass]}
                                  alt={CLASSES[hero.baseClass].name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top"
                                />
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-1.5 text-center">
                                  <div className="font-display text-[11px] font-extrabold text-amber-300 truncate">
                                    {CLASSES[hero.baseClass].name} • 🏆 {hero.rating}
                                  </div>
                                  <div className="text-[9px] text-zinc-300 font-mono-num">
                                    ⚔️ {computed.damage} · 🛡️ {computed.armor}
                                  </div>
                                </div>
                              </div>

                              {/* Weapons Row */}
                              <div className="grid grid-cols-2 gap-1.5 w-full mt-1.5">
                                {(
                                  [
                                    { id: 'weapon1', label: 'Оружие' },
                                    { id: 'weapon2', label: 'Щит' },
                                  ] as { id: SlotId; label: string }[]
                                ).map((slot) => {
                                  const item = hero.equipment[slot.id];
                                  const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                                  return (
                                    <button
                                      key={slot.id}
                                      onClick={() => unequipSlot(slot.id)}
                                      className={`h-12 sm:h-13 rounded-xl border flex flex-col items-center justify-center relative transition-all active:scale-95 cursor-pointer group ${
                                        item && rStyle
                                          ? `${rStyle.border} ${rStyle.bg} ${rStyle.glow}`
                                          : 'aaa-slot hover:border-amber-500/40'
                                      }`}
                                      title={
                                        item
                                          ? `${item.name} (Тир ${item.gearLvl || 1} · +${item.lvl} — нажмите, чтобы снять)`
                                          : slot.label
                                      }
                                    >
                                      {item ? (
                                        <ItemIconGraphic item={item} size="sm" />
                                      ) : (
                                        <SlotSilhouetteGraphic slotId={slot.id} />
                                      )}
                                      <span className="text-[8px] text-zinc-300/90 font-semibold leading-none mt-0.5">
                                        {item ? `+${item.lvl}` : slot.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Right Column: Amulet, Ring 1, Ring 2 */}
                            <div className="col-span-3 flex flex-col gap-1.5">
                              {(
                                [
                                  { id: 'amulet', label: 'Амулет' },
                                  { id: 'ring1', label: 'Кольцо 1' },
                                  { id: 'ring2', label: 'Кольцо 2' },
                                ] as { id: SlotId; label: string }[]
                              ).map((slot) => {
                                const item = hero.equipment[slot.id];
                                const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                                return (
                                  <button
                                    key={slot.id}
                                    onClick={() => unequipSlot(slot.id)}
                                    className={`h-16 sm:h-[60px] rounded-xl border flex flex-col items-center justify-center relative transition-all active:scale-95 cursor-pointer group ${
                                      item && rStyle
                                        ? `${rStyle.border} ${rStyle.bg} ${rStyle.glow}`
                                        : 'aaa-slot hover:border-amber-500/40'
                                    }`}
                                    title={
                                      item
                                        ? `${item.name} (Тир ${item.gearLvl || 1} · +${item.lvl} — нажмите, чтобы снять)`
                                        : slot.label
                                    }
                                  >
                                    {item ? (
                                      <ItemIconGraphic item={item} size="sm" />
                                    ) : (
                                      <SlotSilhouetteGraphic slotId={slot.id} />
                                    )}
                                    <span className="text-[8px] text-zinc-300/90 font-semibold leading-none mt-0.5">
                                      {item ? `+${item.lvl}` : slot.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN ON TABLETS (md:col-span-6): Side-by-Side Stats + 15-Slot Bag */}
                      <div className="md:col-span-6 space-y-2">
                        {/* Side-by-Side 2-Column Stats even on Smartphones */}
                        <div className="grid grid-cols-2 gap-2">
                          {/* Base Parameters */}
                          <div
                            className={`p-2.5 rounded-xl aaa-card space-y-1 relative ${
                              showScreenHelp ? 'help-spotlight-ring' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display text-[10px] font-bold text-amber-400/90 uppercase">
                                {showScreenHelp ? '② Атрибуты (+Очки)' : 'Атрибуты'}
                              </span>
                              {hero.unspentPoints > 0 && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-400/60 text-emerald-300 text-[9px] font-bold">
                                  +{hero.unspentPoints}
                                </span>
                              )}
                            </div>
                            {(
                              [
                                { key: 'str', label: '⚔️ СИЛ', val: computed.str },
                                { key: 'agi', label: '🏃 ЛОВ', val: computed.agi },
                                { key: 'end', label: '❤️ ВЫН', val: computed.end },
                                { key: 'mst', label: '🎯 МСТ', val: computed.mst },
                                { key: 'luk', label: '🍀 УДЧ', val: computed.luk },
                              ] as {
                                key: keyof HeroState['baseStats'];
                                label: string;
                                val: number;
                              }[]
                            ).map((st) => (
                              <div
                                key={st.key}
                                className="flex items-center justify-between text-[11px] py-0.5 border-b border-zinc-800/60 last:border-none"
                              >
                                <span className="text-zinc-300">{st.label}</span>
                                <div className="flex items-center gap-1 font-mono-num">
                                  <span className="font-bold text-amber-100">{st.val}</span>
                                  {hero.unspentPoints > 0 && (
                                    <button
                                      onClick={() => {
                                        soundEngine.play('click');
                                        setHero((prev) => ({
                                          ...prev,
                                          unspentPoints: prev.unspentPoints - 1,
                                          baseStats: {
                                            ...prev.baseStats,
                                            [st.key]: prev.baseStats[st.key] + 1,
                                          },
                                        }));
                                      }}
                                      className="w-4 h-4 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center justify-center cursor-pointer"
                                    >
                                      +
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Combat Parameters */}
                          <div className="p-2.5 rounded-xl aaa-card flex flex-col justify-between space-y-1">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-display text-[10px] font-bold text-amber-400/90 uppercase">
                                  Боевая Мощь
                                </span>
                                {hero.hp < computed.hp && (
                                  <button
                                    onClick={() => {
                                      const cost = Math.max(
                                        10,
                                        Math.floor((computed.hp - hero.hp) * 0.5)
                                      );
                                      if (hero.gold < cost) {
                                        showToast('Недостаточно золота для лечения!', 'error');
                                        return;
                                      }
                                      soundEngine.play('coins');
                                      setHero((prev) => ({
                                        ...prev,
                                        gold: prev.gold - cost,
                                        hp: computed.hp,
                                      }));
                                      showToast('Здоровье полностью восстановлено!', 'success');
                                    }}
                                    className="px-1.5 py-0.2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-bold cursor-pointer"
                                  >
                                    +HP
                                  </button>
                                )}
                              </div>

                              <div>
                                <div className="flex justify-between text-[10px] font-mono-num mb-0.5">
                                  <span className="text-zinc-400">🩸 HP</span>
                                  <b className="text-zinc-100">
                                    {Math.floor(hero.hp)}/{computed.hp}
                                  </b>
                                </div>
                                <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                  <div
                                    className="h-full aaa-hp-bar transition-all"
                                    style={{
                                      width: `${Math.min(100, (hero.hp / computed.hp) * 100)}%`,
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="flex justify-between text-[11px]">
                                <span className="text-zinc-400">🗡️ Атака</span>
                                <b className="font-mono-num text-amber-300">{computed.damage}</b>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-zinc-400">🛡️ Броня/Проб.</span>
                                <b className="font-mono-num text-zinc-100">
                                  {computed.armor}/{computed.armorPen}
                                </b>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-zinc-400">⚡ Крит/Увор.</span>
                                <b className="font-mono-num text-zinc-100">
                                  {computed.critChance}%/{computed.dodge}%
                                </b>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1 text-[9px] text-center font-mono-num">
                              <div className="bg-zinc-950/90 py-0.5 rounded border border-zinc-800/80">
                                <span className="text-rose-400">Вамп {computed.lifesteal}%</span>
                              </div>
                              <div className="bg-zinc-950/90 py-0.5 rounded border border-zinc-800/80">
                                <span className="text-purple-400">Контр {computed.counter}%</span>
                              </div>
                              <div className="bg-zinc-950/90 py-0.5 rounded border border-zinc-800/80">
                                <span className="text-amber-400">Шипы {computed.thorns}%</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Elastic Expandable Inventory Bag (15 -> 35 Slots) */}
                        <div
                          className={`p-2.5 rounded-2xl aaa-gilded-frame relative ${
                            showScreenHelp ? 'help-spotlight-ring' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-zinc-200 mb-1.5">
                            <span className="font-display tracking-wider uppercase text-amber-300">
                              {showScreenHelp
                                ? `③ Резиновая Сумка (${hero.inventory.length}/${bagCap})`
                                : `🎒 Резиновая Сумка (${hero.inventory.length}/{bagCap})`}
                            </span>
                            <div className="flex items-center gap-1">
                              {bagCap < 35 && (
                                <button
                                  onClick={expandBagCapacity}
                                  className="px-2 py-0.5 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/45 text-emerald-300 text-[9px] font-extrabold cursor-pointer transition-all active:scale-95"
                                  title="Расширить вместимость резиновой сумки на +5 слотов (до 35)"
                                >
                                  ➕ +5 ({getBagExpandCost(bagCap)}💰)
                                </button>
                              )}
                              <button
                                onClick={autoEquipBestGear}
                                className="px-2 py-0.5 rounded-lg aaa-btn-gold text-[9px] font-extrabold uppercase cursor-pointer"
                                title="Автоматически надеть лучшие по силе вещи из сумки"
                              >
                                ⚡ Авто-Лучшее
                              </button>
                              <button
                                onClick={() => {
                                  soundEngine.play('click');
                                  setCurrentScreen('blacksmith');
                                }}
                                className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-amber-500/35 text-amber-300 text-[9px] font-bold cursor-pointer"
                              >
                                ⚒️ Кузня
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                            {Array.from({ length: bagCap }).map((_, i) => {
                              const itemId = hero.inventory[i];
                              const item = itemId ? itemsDb[itemId] : null;
                              const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                              const cmpInfo =
                                item && item.type !== 'consumable'
                                  ? getComparedEquippedItem(item)
                                  : null;
                              const isUpgrade =
                                item &&
                                item.type !== 'consumable' &&
                                (!item.allowedClasses ||
                                  item.allowedClasses.includes(hero.baseClass)) &&
                                scoreItemPower(item) >
                                  scoreItemPower(cmpInfo?.equipped || null);
                              return (
                                <button
                                  key={i}
                                  disabled={!item}
                                  onClick={() => {
                                    if (item) {
                                      soundEngine.play('click');
                                      setInspectInvIndex(i);
                                    }
                                  }}
                                  className={`h-11 sm:h-12 rounded-xl border flex flex-col items-center justify-center relative transition-all ${
                                    item && rStyle
                                      ? `${rStyle.border} ${rStyle.bg} ${rStyle.glow} hover:scale-105 cursor-pointer`
                                      : 'aaa-slot opacity-60 cursor-default'
                                  }`}
                                >
                                  {item && (
                                    <>
                                      {isUpgrade && (
                                        <span
                                          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 text-zinc-950 text-[8px] font-black flex items-center justify-center shadow"
                                          title="Лучше надетого предмета!"
                                        >
                                          ▲
                                        </span>
                                      )}
                                      <ItemIconGraphic item={item} size="sm" />
                                      <span className="text-[8px] font-mono-num font-bold text-zinc-200 bg-black/65 px-1 rounded leading-none">
                                        {item.type === 'consumable'
                                          ? 'ЗЕЛ'
                                          : `Т${item.gearLvl || 1}·+${item.lvl}`}
                                      </span>
                                    </>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 2: TALENTS TREE & SUB-CLASSES (4 Specializations per Class + Crystal-Clear Descriptions) */}
                  {currentScreen === 'talents' && (
                    <div className="space-y-2.5 my-auto">
                      {/* 1. Active Sub-Class Awakening Header & Reset Controls */}
                      <div className="px-3 py-2.5 rounded-2xl aaa-card border border-amber-500/40 bg-gradient-to-r from-zinc-950 via-zinc-900/95 to-amber-950/35 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={CLASS_AVATARS[hero.baseClass]}
                            alt={CLASSES[hero.baseClass].name}
                            className="w-10 h-10 rounded-xl object-cover border-2 border-amber-400/75 shadow-md shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display text-xs sm:text-sm font-black text-amber-300 uppercase tracking-wider">
                                Таланты и Подклассы • {CLASSES[hero.baseClass].name}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-amber-950/90 border border-amber-400/50 text-[10px] font-extrabold text-amber-200">
                                Рун: {hero.talents.length}/5
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-400/50 text-[10px] font-extrabold text-emerald-300">
                                {subClassInfo.activeSub.icon} Подкласс: {subClassInfo.activeSub.name}{' '}
                                ({Math.round(subClassInfo.powerScale * 100)}% мощи)
                              </span>
                            </div>
                            <div className="text-[11px] text-zinc-200 mt-0.5 leading-snug">
                              <b className="text-amber-300">Пассивный бонус подкласса:</b>{' '}
                              {subClassInfo.activeSub.passiveBonusText}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setShowScreenHelp((prev) => !prev);
                            }}
                            className="px-2 py-1 rounded-lg bg-sky-950/90 hover:bg-sky-900 border border-sky-400/50 text-[10px] font-extrabold text-sky-200 cursor-pointer"
                          >
                            ? Как работают подклассы
                          </button>
                          {hero.talents.length > 0 && (
                            <button
                              onClick={() => {
                                soundEngine.play('click');
                                setHero((prev) => ({ ...prev, talents: [] }));
                                showToast('Все руны сброшены! Выберите новый Подкласс или комбинацию.', 'info');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-rose-950/80 border border-zinc-700 hover:border-rose-500/50 text-[10px] font-extrabold text-zinc-200 hover:text-rose-200 transition cursor-pointer"
                            >
                              Сбросить
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 2. 4 Sub-Class Specialization Cards (3 Pure Branches + 1 Hybrid Build) */}
                      <div
                        className={`p-2 rounded-2xl aaa-gilded-frame space-y-1.5 ${
                          showScreenHelp ? 'help-spotlight-ring' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                          <span className="font-display text-[11px] font-extrabold text-amber-300 uppercase tracking-wide">
                            {showScreenHelp
                              ? '① ② ВЫБЕРИТЕ ПОДКЛАСС (3 ЧИСТЫЕ ВЕТКИ ИЛИ 1 ГИБРИД — НАЖМИТЕ ДЛЯ АВТО-БИЛДА)'
                              : '🎭 4 ПОДКЛАССА (СПЕЦИАЛИЗАЦИИ): НАЖМИТЕ НА ПОДКЛАСС ДЛЯ БЫСТРОЙ АКТИВАЦИИ БИЛДА'}
                          </span>
                          <span className="text-[10px] text-zinc-300 font-mono-num">
                            Ветки: [I Оплот: {subClassInfo.counts.a}] · [II Натиск: {subClassInfo.counts.b}] · [III Тактика: {subClassInfo.counts.c}]
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {subClassInfo.allSubClasses.map((sub) => {
                            const isCurrentSub = subClassInfo.activeSub.id === sub.id;
                            return (
                              <div
                                key={sub.id}
                                onClick={() => applySubClassBuild(sub)}
                                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 relative ${
                                  isCurrentSub
                                    ? `${sub.borderClass} shadow-[0_0_18px_rgba(251,191,36,0.22)] scale-[1.01]`
                                    : 'border-zinc-800 bg-zinc-950/90 hover:border-amber-500/50 hover:bg-zinc-900/90'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-extrabold text-zinc-100 flex items-center gap-1.5">
                                      <span className="text-base">{sub.icon}</span>
                                      <span>{sub.name}</span>
                                    </span>
                                    <span
                                      className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                                        isCurrentSub
                                          ? 'bg-amber-400 text-zinc-950'
                                          : 'bg-zinc-900 text-zinc-300 border border-zinc-700'
                                      }`}
                                    >
                                      {isCurrentSub ? 'АКТИВЕН' : sub.roleBadge}
                                    </span>
                                  </div>

                                  <p className="text-[10.5px] text-zinc-300 leading-snug">
                                    {sub.desc}
                                  </p>
                                </div>

                                <div className="pt-1.5 border-t border-zinc-800/80 space-y-1">
                                  <div className="text-[10px] font-bold text-emerald-300 leading-tight">
                                    ✨ {sub.passiveBonusText}
                                  </div>
                                  <div className="flex items-center justify-between text-[9.5px] font-extrabold text-amber-300 pt-0.5">
                                    <span>
                                      {sub.branchKey === 'hybrid'
                                        ? 'Гибрид веток I+II+III'
                                        : sub.branchKey === 'a'
                                        ? 'Ветка I • Оплот (3+ руны)'
                                        : sub.branchKey === 'b'
                                        ? 'Ветка II • Натиск (3+ руны)'
                                        : 'Ветка III • Тактика (3+ руны)'}
                                    </span>
                                    <span className="underline">Применить ➔</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. 5-Tier Crystal-Clear Rune Matrix (Readable Descriptions & Role Badges) */}
                      <div
                        className={`space-y-2 ${
                          showScreenHelp ? 'help-spotlight-ring rounded-2xl p-1' : ''
                        }`}
                      >
                        {showScreenHelp && (
                          <div className="px-2 py-1 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-200 text-[10.5px] font-extrabold">
                            ③ МАТРИЦА 5 ТИРОВ ТАЛАНТОВ: Выбирайте любую руну в открытых тирах (свободно комбинируйте ветки!)
                          </div>
                        )}
                        {TALENTS_DATA[hero.baseClass].map((tier, tierIdx) => {
                          const isLocked = hero.level < tier.lvl;
                          const tierIds = tier.opts.map((o) => o.id);
                          const pickedId = hero.talents.find((t) => tierIds.includes(t));
                          const branchNames = ['I • Оплот', 'II • Натиск', 'III • Тактика'];

                          return (
                            <div
                              key={tier.lvl}
                              className={`p-2.5 rounded-2xl border transition-all ${
                                isLocked
                                  ? 'border-zinc-800/70 bg-zinc-950/75 opacity-80'
                                  : pickedId
                                  ? 'border-amber-500/45 bg-gradient-to-r from-zinc-900/95 via-zinc-900/90 to-amber-950/25'
                                  : 'border-zinc-800 bg-zinc-900/90'
                              }`}
                            >
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
                                {/* Left Tier Milestone Pillar */}
                                <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-start justify-between gap-1.5 px-1.5 py-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black border ${
                                        pickedId
                                          ? 'bg-amber-500 text-zinc-950 border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                                          : isLocked
                                          ? 'bg-zinc-900 text-zinc-400 border-zinc-800'
                                          : 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                                      }`}
                                    >
                                      {tierIdx + 1}
                                    </span>
                                    <div>
                                      <div className="font-display text-xs font-extrabold text-zinc-100 tracking-wide">
                                        ТИР {tierIdx + 1}
                                      </div>
                                      <div className="text-[9.5px] text-zinc-400">
                                        1 руна на выбор
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[10px] font-mono-num font-extrabold px-2 py-0.5 rounded-md ${
                                      isLocked
                                        ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
                                        : pickedId
                                        ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                                        : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                                    }`}
                                  >
                                    {isLocked ? `🔒 Нужен Ур. ${tier.lvl}` : `✓ Открыт (Ур. ${tier.lvl})`}
                                  </span>
                                </div>

                                {/* 3 Illustrated Archetype Rune Nodes with Crystal-Clear Text */}
                                <div className="lg:col-span-10 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  {tier.opts.map((opt, optIdx) => {
                                    const isSelected = pickedId === opt.id;
                                    const isSubRecommended =
                                      subClassInfo.activeSub.recommendedTalents.includes(opt.id);
                                    return (
                                      <button
                                        key={opt.id}
                                        onClick={() => {
                                          if (isLocked) {
                                            showToast(
                                              `Этот тир талантов откроется на ${tier.lvl} уровне героя (сейчас Ур. ${hero.level})!`,
                                              'error'
                                            );
                                            return;
                                          }
                                          soundEngine.play('skill');
                                          setHero((prev) => ({
                                            ...prev,
                                            talents: [
                                              ...prev.talents.filter((t) => !tierIds.includes(t)),
                                              opt.id,
                                            ],
                                          }));
                                          showToast(`Активирован талант: ${opt.n}!`, 'success');
                                        }}
                                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 relative overflow-hidden ${
                                          isSelected
                                            ? 'border-amber-400 bg-gradient-to-br from-amber-950/90 via-zinc-900 to-amber-900/45 shadow-[0_0_18px_rgba(251,191,36,0.3)] scale-[1.01]'
                                            : isLocked
                                            ? 'border-zinc-800/80 bg-zinc-950/80 hover:border-zinc-700'
                                            : 'border-zinc-800 bg-zinc-950/95 hover:border-amber-500/60 hover:bg-zinc-900'
                                        }`}
                                      >
                                        <div className="shrink-0 mt-0.5">
                                          <TalentArtGraphic
                                            talentId={opt.id}
                                            isSelected={isSelected}
                                            isLocked={isLocked}
                                          />
                                        </div>
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <div className="flex items-center justify-between gap-1 flex-wrap">
                                            <span
                                              className={`text-xs font-extrabold leading-tight ${
                                                isSelected ? 'text-amber-300' : 'text-zinc-100'
                                              }`}
                                            >
                                              {opt.n}
                                            </span>
                                            <span
                                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                                isSelected
                                                  ? 'bg-amber-400 text-zinc-950'
                                                  : 'bg-zinc-900 text-amber-200/90 border border-zinc-700'
                                              }`}
                                            >
                                              {isSelected
                                                ? '✓ АКТИВЕН'
                                                : opt.role || branchNames[optIdx]}
                                            </span>
                                          </div>

                                          <div
                                            className={`text-[11px] leading-snug ${
                                              isSelected
                                                ? 'text-zinc-100 font-medium'
                                                : 'text-zinc-300'
                                            }`}
                                          >
                                            {opt.d}
                                          </div>

                                          <div className="flex items-center justify-between text-[9.5px] pt-0.5 text-zinc-400">
                                            <span>{branchNames[optIdx]}</span>
                                            {isSubRecommended && !isSelected && (
                                              <span className="text-amber-300 font-bold">
                                                ★ Рекомендовано подклассу
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SCREEN 3: PVE / RAID / PVP COMBAT ARENA (FLUID 1-SCREEN FIT ON PHONES & TABLETS) */}
                  {currentScreen === 'PVE' && enemy && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch my-auto">
                      {/* LEFT COLUMN ON TABLETS (md:col-span-7): Battle Header + Stage Diorama + Combat Log */}
                      <div className="md:col-span-7 flex flex-col justify-between space-y-2">
                        {/* Compact Battle Header & Floor Switcher */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl aaa-card">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-display text-[11px] sm:text-xs font-extrabold text-amber-400 uppercase tracking-wide truncate">
                              {combatMode === 'pvp'
                                ? '⚔️ КОЛИЗЕЙ PVP'
                                : combatMode === 'clan_boss'
                                ? '🏰 ОСАДА КЛАНА'
                                : combatMode === 'raid'
                                ? '🐍 МИРОВОЙ БОСС'
                                : enemy.isBoss
                                ? '👑 МЕГА-БОСС'
                                : enemy.isMiniBoss
                                ? '☠️ ЭЛИТА БАШНИ'
                                : '🪦 КАТАКОМБЫ'}
                            </span>

                            {/* Active Mutator or Stage Badge inline */}
                            {enemy.mutator ? (
                              <span
                                className={`px-1.5 py-0.2 rounded border text-[9px] font-bold truncate ${enemy.mutator.colorClass}`}
                                title={enemy.mutator.desc}
                              >
                                {enemy.mutator.icon} {enemy.mutator.name}
                              </span>
                            ) : (
                              <span
                                className={`px-1.5 py-0.2 rounded border text-[9px] font-bold truncate ${
                                  getStageForFloor(enemy.floor).badgeColor
                                }`}
                              >
                                Ст.{getStageForFloor(enemy.floor).id}
                              </span>
                            )}
                          </div>

                          {combatMode === 'pve' ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                disabled={hero.floor <= 1}
                                onClick={() => {
                                  const nextF = Math.max(1, hero.floor - 1);
                                  setHero((p) => ({ ...p, floor: nextF }));
                                  initPveCombat(nextF);
                                }}
                                className="p-0.5 rounded-md bg-zinc-900 border border-amber-500/30 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5 text-amber-300" />
                              </button>
                              <span className="text-[11px] font-mono-num font-extrabold text-amber-200 px-1">
                                Эт.{hero.floor}
                              </span>
                              <button
                                disabled={hero.floor >= hero.maxFloor}
                                onClick={() => {
                                  const nextF = Math.min(hero.maxFloor, hero.floor + 1);
                                  setHero((p) => ({ ...p, floor: nextF }));
                                  initPveCombat(nextF);
                                }}
                                className="p-0.5 rounded-md bg-zinc-900 border border-amber-500/30 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
                              </button>
                            </div>
                          ) : combatMode === 'clan_boss' ? (
                            <button
                              onClick={() => finishClanBossSiege(enemy, false)}
                              className="px-2 py-0.5 text-[10px] font-extrabold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow shrink-0"
                            >
                              {(enemy.sessionDamageDealt || 0) > 0
                                ? 'Забрать Награду 🏆'
                                : 'Отступить 🏃'}
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setCombatMode('pve');
                                initPveCombat(hero.floor);
                              }}
                              className="px-2 py-0.5 text-[10px] font-bold rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 cursor-pointer shrink-0"
                            >
                              Сбежать 🏃
                            </button>
                          )}
                        </div>

                        {/* Co-Op Clan Vanguard Compact Banner during Clan Boss Siege */}
                        {enemy.isClanBoss && (
                          <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-950/90 via-zinc-900/95 to-purple-950/90 border border-amber-400/50 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                            <span className="font-bold text-amber-300 truncate">
                              🏰 {currentClan?.name || 'Орден'} (+{computed.clanBonusPct}%) ·{' '}
                              <span className="text-sky-300">
                                {enemy.lastAllyHelper
                                  ? `🤝 ${enemy.lastAllyHelper} в бою!`
                                  : 'Соратники рядом'}
                              </span>
                            </span>
                            <span className="font-mono-num font-extrabold text-emerald-300 shrink-0">
                              ⚔️{' '}
                              {(
                                (enemy.sessionDamageDealt || 0) +
                                (enemy.allyAssistDamageDealt || 0)
                              ).toLocaleString()}{' '}
                              (Ход {enemy.turnCounter}/15)
                            </span>
                          </div>
                        )}

                        {/* AAA Full-Stage Battle Diorama (Compact Responsive Fighter Cards) */}
                        <div
                          className="rounded-2xl aaa-gilded-frame p-2.5 relative overflow-hidden bg-cover bg-center flex-1 flex flex-col justify-between"
                          style={{
                            backgroundImage: `linear-gradient(180deg, rgba(8,8,12,0.35) 0%, rgba(8,8,12,0.65) 65%, rgba(6,6,9,0.95) 100%), url('${
                              enemy.isBoss || enemy.isRaid || combatMode === 'pvp'
                                ? ARENA_BG_URL
                                : PVE_BG_URL
                            }')`,
                          }}
                        >
                          {/* Enemy Intent + Boss Loot Compact Strip */}
                          <div
                            className={`mb-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center justify-between gap-2 border backdrop-blur-sm ${
                              enemy.nextAtkZone === 'ULTIMATUM' ||
                              enemy.nextAtkZone === 'ENRAGE'
                                ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                                : 'bg-zinc-950/80 border-amber-500/30 text-amber-100'
                            }`}
                          >
                            <span className="truncate">
                              {enemy.nextAtkZone === 'ENRAGE'
                                ? '⚠️ БОСС ВПАЛ В БЕЗУМИЕ!'
                                : enemy.nextAtkZone === 'ULTIMATUM'
                                ? '☠️ УЛЬТИМАТУМ ПО ВСЕМ ЗОНАМ!'
                                : enemy.mutator
                                ? `${enemy.mutator.icon} ${enemy.mutator.desc}`
                                : '🗡️ Выберите зону удара и блока'}
                            </span>
                            {(enemy.isBoss || enemy.isMiniBoss || enemy.isRaid) && (
                              <span className="text-amber-300 font-mono-num shrink-0">
                                {enemy.isRaid
                                  ? `🏆 Сет +${enemy.raidData?.gemReward}💎`
                                  : enemy.isBoss
                                  ? '👑 100% Дроп'
                                  : '☠️ 48% Дроп'}
                              </span>
                            )}
                          </div>

                          {/* Fighters Stage Row */}
                          <div className="grid grid-cols-11 gap-1.5 items-end py-1">
                            {/* Hero Fighter Stage Card */}
                            <div
                              className={`col-span-5 flex flex-col items-center relative combat-actor-transition ${
                                heroAnim === 'attack' || heroClash
                                  ? 'animate-combat-attack-hero'
                                  : heroAnim === 'block'
                                  ? 'animate-combat-block-hero'
                                  : heroAnim === 'dodge'
                                  ? 'animate-combat-dodge-hero'
                                  : heroAnim === 'crit'
                                  ? 'animate-combat-crit'
                                  : heroAnim === 'hit'
                                  ? 'animate-combat-hit-hero'
                                  : heroAnim === 'skill'
                                  ? 'animate-combat-skill'
                                  : atkZone && defZone
                                  ? 'translate-x-1 -translate-y-0.5 scale-[1.01]'
                                  : ''
                              }`}
                            >
                              {popups
                                .filter((p) => p.target === 'hero')
                                .map((p) => (
                                  <div
                                    key={p.id}
                                    className={`absolute -top-2 z-30 font-mono-num text-xs sm:text-sm font-extrabold drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] animate-dmg-popup ${p.colorClass}`}
                                  >
                                    {p.text}
                                  </div>
                                ))}

                              <div className="px-2 py-0.2 rounded-full bg-black/75 border border-amber-500/40 text-[10px] font-bold text-zinc-100 mb-1 truncate max-w-full flex items-center gap-1">
                                <span className="truncate">{hero.name}</span>
                                <span className="text-amber-400 font-mono-num shrink-0">
                                  Ур.{hero.level}
                                </span>
                              </div>

                              <div
                                className={`w-22 h-26 sm:w-28 sm:h-34 rounded-xl border-2 overflow-hidden bg-zinc-950 relative transition-all duration-300 ${
                                  defZone
                                    ? 'border-sky-400/80 shadow-[0_8px_20px_rgba(0,0,0,0.95),0_0_15px_rgba(56,189,248,0.3)]'
                                    : 'border-amber-400/70 shadow-[0_8px_20px_rgba(0,0,0,0.95)]'
                                }`}
                              >
                                <img
                                  src={CLASS_AVATARS[hero.baseClass]}
                                  alt={hero.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top"
                                />
                                <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/85 to-transparent" />

                                {defZone && (
                                  <div className="absolute top-1 left-1 px-1 py-0.2 rounded bg-sky-950/90 border border-sky-400/70 text-[8px] font-extrabold text-sky-200">
                                    🛡️ {defZone === 'head' ? 'ГОЛОВА' : defZone === 'chest' ? 'ТОРС' : 'НОГИ'}
                                  </div>
                                )}

                                {heroAnim === 'block' && (
                                  <div className="absolute inset-0 rounded-xl combat-block-barrier pointer-events-none flex items-center justify-center z-20">
                                    <span className="text-2xl">🛡️</span>
                                  </div>
                                )}

                                {heroAnim === 'dodge' && (
                                  <div className="absolute inset-0 rounded-xl combat-dodge-phantom pointer-events-none flex items-center justify-center z-20">
                                    <span className="text-[10px] font-display font-extrabold text-sky-200 uppercase">
                                      💨 УВОРОТ
                                    </span>
                                  </div>
                                )}

                                {(heroAnim === 'hit' || heroAnim === 'crit') && (
                                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-20">
                                    <div className="w-[140%] h-2 rounded-full combat-slash-vfx" />
                                  </div>
                                )}
                              </div>

                              <div className="w-full mt-1.5 bg-black/75 p-1.5 rounded-xl border border-zinc-800/90 backdrop-blur-sm">
                                <div className="flex justify-between text-[9px] font-mono-num font-bold text-zinc-200 mb-0.5">
                                  <span className="text-emerald-400">❤️ HP</span>
                                  <span>
                                    {Math.floor(hero.hp)}/{computed.hp}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                  <div
                                    className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                                    style={{
                                      width: `${Math.max(0, (hero.hp / computed.hp) * 100)}%`,
                                    }}
                                  />
                                </div>
                                <div className="mt-1 flex items-center justify-around text-[9px] font-mono-num text-zinc-300">
                                  <span>⚔️{computed.damage}</span>
                                  <span className="text-zinc-600">|</span>
                                  <span>🛡️{computed.armor}</span>
                                </div>
                              </div>
                            </div>

                            {/* Center VS Emblem & Combo Multiplier */}
                            <div className="col-span-1 flex flex-col items-center justify-center self-center">
                              <div
                                className={`w-7 h-7 rounded-full bg-zinc-950/90 border flex items-center justify-center transition-all duration-300 ${
                                  isTurnExecuting
                                    ? 'border-rose-400 scale-110 shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                                    : 'border-amber-500/50'
                                }`}
                              >
                                <span className="font-display text-[10px] font-extrabold text-amber-400">
                                  VS
                                </span>
                              </div>
                              {combo > 0 && (
                                <span className="mt-1 px-1 py-0.2 rounded bg-amber-500/25 border border-amber-400 text-[8px] font-mono-num font-extrabold text-amber-200">
                                  x{(1 + Math.min(0.45, combo * 0.15)).toFixed(2)}
                                </span>
                              )}
                            </div>

                            {/* Enemy Stage Fighter Card */}
                            <div
                              className={`col-span-5 flex flex-col items-center relative combat-actor-transition ${
                                enemyAnim === 'attack' || enemyClash
                                  ? 'animate-combat-attack-enemy'
                                  : enemyAnim === 'block'
                                  ? 'animate-combat-block-enemy'
                                  : enemyAnim === 'dodge'
                                  ? 'animate-combat-dodge-enemy'
                                  : enemyAnim === 'crit'
                                  ? 'animate-combat-crit'
                                  : enemyAnim === 'hit'
                                  ? 'animate-combat-hit-enemy'
                                  : ''
                              }`}
                            >
                              {popups
                                .filter((p) => p.target === 'enemy')
                                .map((p) => (
                                  <div
                                    key={p.id}
                                    className={`absolute -top-2 z-30 font-mono-num text-xs sm:text-sm font-extrabold drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] animate-dmg-popup ${p.colorClass}`}
                                  >
                                    {p.text}
                                  </div>
                                ))}

                              <div className="px-2 py-0.2 rounded-full bg-black/75 border border-rose-500/50 text-[10px] font-bold text-rose-200 mb-1 truncate max-w-full">
                                {enemy.name}
                              </div>

                              <div className="w-24 h-26 sm:w-32 sm:h-34 flex items-center justify-center relative">
                                <MonsterPortraitSvg
                                  name={enemy.name}
                                  icon={enemy.icon}
                                  mobId={enemy.mobId}
                                  themeColor={enemy.themeColor}
                                  isBoss={enemy.isBoss}
                                  isMiniBoss={enemy.isMiniBoss}
                                  playerAvatarUrl={enemy.playerAvatarUrl}
                                  stageMode={!enemy.playerAvatarUrl}
                                />

                                {atkZone && (
                                  <div className="absolute top-1 left-1 px-1 py-0.2 rounded bg-rose-950/90 border border-rose-400/80 text-[8px] font-extrabold text-rose-200 z-20">
                                    🎯 {atkZone === 'head' ? 'ГОЛОВА' : atkZone === 'chest' ? 'ТОРС' : 'НОГИ'}
                                  </div>
                                )}

                                {enemyAnim === 'block' && (
                                  <div className="absolute inset-2 rounded-full combat-block-barrier pointer-events-none flex items-center justify-center z-20">
                                    <span className="text-2xl">🛡️</span>
                                  </div>
                                )}

                                {enemyAnim === 'dodge' && (
                                  <div className="absolute inset-2 rounded-xl combat-dodge-phantom pointer-events-none flex items-center justify-center z-20">
                                    <span className="text-[10px] font-display font-extrabold text-sky-200 uppercase">
                                      💨 УВОРОТ
                                    </span>
                                  </div>
                                )}

                                {(enemyAnim === 'hit' || enemyAnim === 'crit') && (
                                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-20">
                                    <div className="w-[135%] h-2.5 rounded-full combat-slash-vfx" />
                                  </div>
                                )}

                                {enemyStunned && (
                                  <div className="absolute top-1 right-1 text-xs bg-black/80 border border-amber-400/50 rounded-full px-1 py-0.2 z-20">
                                    💫
                                  </div>
                                )}
                              </div>

                              <div className="w-full mt-1.5 bg-black/75 p-1.5 rounded-xl border border-zinc-800/90 backdrop-blur-sm">
                                <div className="flex justify-between text-[9px] font-mono-num font-bold text-zinc-200 mb-0.5">
                                  <span className="text-rose-400">💀 HP</span>
                                  <span>
                                    {Math.floor(enemy.hp)}/{enemy.maxHp}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                  <div
                                    className="h-full aaa-hp-bar transition-all duration-200"
                                    style={{
                                      width: `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%`,
                                    }}
                                  />
                                </div>
                                <div className="mt-1 flex items-center justify-around text-[9px] font-mono-num text-zinc-300">
                                  <span>⚔️{enemy.stats.atk}</span>
                                  <span className="text-zinc-600">|</span>
                                  <span>🛡️{enemy.stats.armor}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Compact 2-Line Combat Log (Latest Actions First!) */}
                          <div className="mt-1.5 h-12 sm:h-14 overflow-y-auto rounded-lg bg-black/80 border border-amber-500/20 px-2 py-1 space-y-0.5 text-[10px] backdrop-blur-sm">
                            {[...combatLogs]
                              .reverse()
                              .slice(0, 5)
                              .map((log) => (
                                <div
                                  key={log.id}
                                  className={`truncate ${
                                    log.tone === 'crit'
                                      ? 'text-amber-400 font-bold'
                                      : log.tone === 'skill'
                                      ? 'text-purple-300 font-bold'
                                      : log.tone === 'sys'
                                      ? 'text-emerald-400 font-semibold'
                                      : log.tone === 'dmg'
                                      ? 'text-rose-400 font-medium'
                                      : 'text-zinc-300'
                                  }`}
                                >
                                  {log.text}
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN ON TABLETS (md:col-span-5): Quick Belt + Attack/Defense Zones + Execute */}
                      <div className="md:col-span-5 flex flex-col justify-between p-2.5 rounded-2xl aaa-gilded-frame space-y-2">
                        {/* Quick Consumables Belt */}
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                          <span className="text-[10px] font-display font-bold text-amber-400/90 uppercase shrink-0">
                            🧪 Пояс:
                          </span>
                          {(() => {
                            const counts: Record<string, { item: GameItem; count: number }> = {};
                            hero.inventory.forEach((id) => {
                              const it = itemsDb[id];
                              if (it && it.type === 'consumable') {
                                if (!counts[id]) counts[id] = { item: it, count: 0 };
                                counts[id].count += 1;
                              }
                            });
                            const entries = Object.values(counts);
                            if (entries.length === 0) {
                              return (
                                <span className="text-[10px] text-zinc-500">
                                  Нет зелий (купите в Лавке)
                                </span>
                              );
                            }
                            return entries.map(({ item, count }) => (
                              <button
                                key={item.id}
                                onClick={() => useConsumable(item.id)}
                                className="px-2 py-0.5 rounded-lg bg-zinc-950/95 border border-amber-500/35 hover:border-amber-400 flex items-center gap-1.5 text-[11px] cursor-pointer shrink-0 active:scale-95"
                                title={item.desc}
                              >
                                <div className="w-4 h-4 shrink-0">
                                  <ItemIconGraphic item={item} size="sm" />
                                </div>
                                <span className="font-semibold text-zinc-100">
                                  {item.name.split(' ')[0]}
                                </span>
                                <span className="text-[9px] font-mono-num text-amber-400 font-extrabold">
                                  x{count}
                                </span>
                              </button>
                            ));
                          })()}
                        </div>

                        {/* Attack Zone Row with Enemy Zone Armor Durability Dots (0/3 = +20% Weak-Point DMG) */}
                        <div
                          className={`space-y-1 p-1.5 rounded-xl transition-all ${
                            showScreenHelp
                              ? 'help-spotlight-ring bg-rose-950/30'
                              : ''
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-display font-bold text-rose-400 uppercase">
                            <span>
                              {showScreenHelp ? '① 🗡️ Куда Атаковать (Выбор зоны удара)' : '🗡️ Куда Атаковать'}
                            </span>
                            <span className="text-[9px] text-amber-300 font-mono-num">
                              Пробитая (0/3): +20% Урона
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'head', label: 'Голова' },
                                { id: 'chest', label: 'Торс' },
                                { id: 'legs', label: 'Ноги' },
                              ] as { id: ZoneId; label: string }[]
                            ).map((z) => {
                              const eDur = enemyZoneHealth[z.id];
                              return (
                                <button
                                  key={z.id}
                                  onClick={() => {
                                    soundEngine.play('click');
                                    setAtkZone(z.id);
                                  }}
                                  className={`py-1.5 px-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex flex-col items-center ${
                                    atkZone === z.id
                                      ? 'aaa-btn-crimson border-rose-300 scale-[1.02]'
                                      : eDur === 0
                                      ? 'bg-amber-950/50 border-amber-400/70 text-amber-200'
                                      : 'bg-zinc-950/90 border-zinc-800 text-zinc-300 hover:border-rose-500/50'
                                  }`}
                                >
                                  <span>{z.label}</span>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    {[0, 1, 2].map((dot) => (
                                      <span
                                        key={dot}
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          dot < eDur
                                            ? eDur === 3
                                              ? 'bg-rose-400'
                                              : eDur === 2
                                              ? 'bg-amber-400'
                                              : 'bg-orange-500'
                                            : 'bg-zinc-800'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Defense Zone Row with Armor Durability Dots */}
                        <div
                          className={`space-y-1 p-1.5 rounded-xl transition-all ${
                            showScreenHelp
                              ? 'help-spotlight-ring bg-sky-950/30'
                              : ''
                          }`}
                        >
                          <div className="text-[10px] font-display font-bold text-sky-400 uppercase">
                            {showScreenHelp ? '② 🛡️ Что Защищать (Блок удваивает броню)' : '🛡️ Что Защищать'}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'head', label: 'Голова' },
                                { id: 'chest', label: 'Торс' },
                                { id: 'legs', label: 'Ноги' },
                              ] as { id: ZoneId; label: string }[]
                            ).map((z) => {
                              const dur = zoneHealth[z.id];
                              return (
                                <button
                                  key={z.id}
                                  onClick={() => {
                                    soundEngine.play('click');
                                    setDefZone(z.id);
                                  }}
                                  className={`py-1.5 px-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex flex-col items-center ${
                                    defZone === z.id
                                      ? 'bg-gradient-to-b from-sky-500 to-sky-700 border-sky-300 text-white shadow-[0_0_12px_rgba(2,132,199,0.5)] scale-[1.02]'
                                      : dur === 0
                                      ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                                      : 'bg-zinc-950/90 border-zinc-800 text-zinc-300 hover:border-sky-500/50'
                                  }`}
                                >
                                  <span>{z.label}</span>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    {[0, 1, 2].map((dot) => (
                                      <span
                                        key={dot}
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          dot < dur
                                            ? dur === 3
                                              ? 'bg-emerald-400'
                                              : dur === 2
                                              ? 'bg-amber-400'
                                              : 'bg-rose-500'
                                            : 'bg-zinc-800'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Main Turn Actions (Class Skill ③ + Execute Attack ④) */}
                        <div className="grid grid-cols-12 gap-2 pt-0.5">
                          <button
                            disabled={isTurnExecuting || skillCooldown > 0}
                            onClick={useClassSkill}
                            title={CLASSES[hero.baseClass].skill.desc}
                            className={`col-span-5 py-2.5 px-2 rounded-xl border border-purple-400/60 bg-gradient-to-b from-purple-900/80 to-purple-950/90 hover:from-purple-800/90 hover:to-purple-900 disabled:opacity-40 text-purple-100 text-[11px] font-extrabold cursor-pointer transition-all truncate shadow-[0_4px_15px_rgba(147,51,234,0.3)] ${
                              showScreenHelp ? 'help-spotlight-ring' : ''
                            }`}
                          >
                            {showScreenHelp ? '③ ' : ''}
                            {skillCooldown > 0
                              ? `КД (${skillCooldown})`
                              : `✨ ${CLASSES[hero.baseClass].skill.name}`}
                          </button>

                          <button
                            disabled={!atkZone || !defZone || isTurnExecuting}
                            onClick={executeTurn}
                            className={`col-span-7 py-2.5 px-3 rounded-xl aaa-btn-gold disabled:opacity-40 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-all truncate ${
                              showScreenHelp ? 'help-spotlight-ring' : ''
                            }`}
                          >
                            {showScreenHelp ? '④ ' : ''}
                            {atkZone && defZone ? 'НАНЕСТИ УДАР ⚔️' : 'ВЫБЕРИТЕ ЗОНЫ'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 4: WORLD RAID BOSSES (Responsive 2-Col Grid on Tablets) */}
                  {currentScreen === 'boss' && (
                    <div className="space-y-2.5 my-auto">
                      <div
                        className="p-3 rounded-2xl aaa-gilded-frame flex flex-wrap items-center justify-between gap-2 bg-cover bg-center"
                        style={{
                          backgroundImage: `linear-gradient(180deg, rgba(15,10,12,0.75) 0%, rgba(10,8,10,0.94) 100%), url('${ARENA_BG_URL}')`,
                        }}
                      >
                        <div>
                          <div className="font-display text-xs text-amber-300 font-bold uppercase">
                            👹 Мировые Боссы · Билеты: 🎟️ {hero.tickets}/{hero.maxTickets}
                          </div>
                          <div className="text-[11px] text-zinc-300">
                            Гарантированный классовый сет и Алмазы за победу
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setCurrentScreen('friends');
                              setClanTab('events');
                            }}
                            className="px-2.5 py-1.5 rounded-xl aaa-btn-crimson text-[10.5px] font-extrabold uppercase cursor-pointer"
                          >
                            🌎 Совместные Рейды Фракций ➔
                          </button>
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setCurrentScreen('friends');
                              setClanTab('bosses');
                            }}
                            className="px-2.5 py-1.5 rounded-xl aaa-btn-gold text-[10.5px] font-extrabold uppercase cursor-pointer"
                          >
                            🏰 Боссы Клана ➔
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {RAID_BOSSES.map((b) => {
                          const statMult = 1 + hero.level * 0.1;
                          const bHp = Math.floor(100 * statMult * b.hpMult);
                          const bAtk = Math.floor(10 * statMult * b.atkMult);
                          const bArm = Math.floor(5 * statMult * b.armMult);

                          return (
                            <div
                              key={b.id}
                              className="p-3 rounded-2xl aaa-gilded-frame flex items-center gap-3 bg-cover bg-center"
                              style={{
                                backgroundImage: `linear-gradient(90deg, rgba(9,9,13,0.78) 0%, rgba(9,9,13,0.95) 60%), url('${ARENA_BG_URL}')`,
                              }}
                            >
                              <div className="w-18 h-22 shrink-0 flex items-center justify-center">
                                <MonsterPortraitSvg
                                  name={b.name}
                                  icon={b.icon}
                                  mobId={b.imgId}
                                  themeColor={b.themeColor}
                                  isBoss
                                  stageMode
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-display text-xs sm:text-sm font-extrabold text-amber-200 truncate">
                                    {b.name}
                                  </span>
                                  <span className="text-[11px] font-mono-num font-bold text-sky-300 bg-sky-950/80 border border-sky-500/40 px-1.5 py-0.5 rounded shrink-0">
                                    +{b.gemReward} 💎
                                  </span>
                                </div>
                                <div className="text-[11px] text-zinc-300 line-clamp-1 mt-0.5">
                                  {b.desc}
                                </div>
                                <div className="flex items-center gap-2.5 text-[10px] font-mono-num text-zinc-200 mt-1">
                                  <span>❤️ {bHp}</span>
                                  <span>⚔️ {bAtk}</span>
                                  <span>🛡️ {bArm}</span>
                                </div>
                                <button
                                  onClick={() => startRaid(b.id)}
                                  className="mt-2 w-full py-1.5 px-3 rounded-xl aaa-btn-crimson text-[11px] font-extrabold uppercase tracking-wider cursor-pointer active:scale-95"
                                >
                                  Вступить в Рейд (1 🎟️)
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SCREEN 5: COLOSSEUM OF ETERNITY (PVP ARENA - REAL PLAYERS ONLY) */}
                  {currentScreen === 'arena' && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center my-auto">
                      <div className="md:col-span-5 p-4 rounded-2xl bg-zinc-900/90 border border-amber-500/40 text-center space-y-2.5">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>РЕАЛЬНЫЙ МУЛЬТИПЛЕЕР (БЕЗ БОТОВ)</span>
                        </div>
                        <div className="text-[11px] font-bold text-zinc-400 uppercase">
                          Ваш Гладиаторский Рейтинг
                        </div>
                        <div className="text-2xl sm:text-3xl font-extrabold text-amber-400 font-mono-num">
                          🏆 {hero.rating}
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          Сражайтесь только с реальными игроками Telegram вашего уровня или вызывайте любого игрока из списка напрямую!
                        </p>
                        <button
                          onClick={() => startPvP()}
                          className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider cursor-pointer shadow-lg transition-colors"
                        >
                          Искать Реального Противника ⚔️
                        </button>
                      </div>

                      <div className="md:col-span-7 space-y-1.5">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[11px] font-bold text-zinc-400 uppercase">
                            Реальные Гладиаторы Арены ({serverLeaderboard.length})
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">
                            Нажмите «⚔️ В бой» для вызова
                          </span>
                        </div>
                        {serverLeaderboard.length === 0 ? (
                          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center text-xs text-zinc-400">
                            Вы первый реальный гладиатор на сервере! Откройте бота с другого аккаунта или пригласите друзей.
                          </div>
                        ) : (
                          serverLeaderboard.slice(0, 5).map((p, idx) => (
                            <div
                              key={p.id}
                              onClick={() => setInspectedProfile(p)}
                              className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/40 flex items-center gap-2.5 cursor-pointer"
                            >
                              <div className="w-6 text-center font-mono-num font-bold text-amber-400">
                                #{idx + 1}
                              </div>
                              <img
                                src={CLASS_AVATARS[p.cls]}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover border border-zinc-700"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-zinc-100 truncate">
                                    {p.name} {p.id === hero.id ? '(Вы)' : ''}
                                  </span>
                                  {p.isOnline && (
                                    <span className="px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-[9px] font-bold text-emerald-300">
                                      В сети
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-zinc-400">
                                  {CLASSES[p.cls]?.name || 'Рыцарь'} • Ур. {p.level}
                                </div>
                              </div>
                              <div className="font-mono-num text-xs font-bold text-amber-400">
                                🏆 {p.rating}
                              </div>
                              {p.id !== hero.id && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startPvP(p.id);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer shrink-0"
                                >
                                  ⚔️ В бой
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* SCREEN 6: BLACKSMITH FORGE (Fluid 2-Col on Tablets, Compact 1-Screen on Phones) */}
                  {currentScreen === 'blacksmith' && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start my-auto">
                      {/* Left Column on Tablet: Mode Switcher + Pity Bar + Item Detail Action */}
                      <div className="md:col-span-6 p-3 rounded-2xl aaa-gilded-frame space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xl inline-block ${
                                forgeHammerAnim ? 'animate-hammer' : ''
                              }`}
                            >
                              {forgeMode === 'upgrade' ? '⚒️' : '🔮'}
                            </span>
                            <div>
                              <div className="font-display text-xs font-extrabold text-amber-400">
                                КУЗНИЦА ДРЕВНИХ
                              </div>
                              <div className="text-[10px] text-zinc-400">
                                {forgeMode === 'upgrade'
                                  ? 'Закалка +1..+20 с Гарантом (Pity)'
                                  : 'Перековка вторичных аффиксов'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2-Tab Forge Mode Switcher */}
                        <div
                          className={`grid grid-cols-2 gap-1.5 p-1 bg-zinc-950/90 rounded-xl border border-amber-500/25 ${
                            showScreenHelp ? 'help-spotlight-ring' : ''
                          }`}
                        >
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setForgeMode('upgrade');
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                              forgeMode === 'upgrade'
                                ? 'aaa-btn-gold'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {showScreenHelp ? '① ' : ''}⚒️ Закалка (+1..+20)
                          </button>
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setForgeMode('reforge');
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                              forgeMode === 'reforge'
                                ? 'bg-gradient-to-r from-purple-600 to-rose-600 text-white'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {showScreenHelp ? '① ' : ''}🔮 Перековка Чар
                          </button>
                        </div>

                        {/* Master Forge Pity Progress Bar */}
                        {forgeMode === 'upgrade' && (
                          <div className="px-2.5 py-1.5 rounded-xl bg-zinc-950/90 border border-amber-500/30">
                            <div className="flex items-center justify-between text-[10px] font-mono-num">
                              <span className="text-amber-300 font-bold">
                                🔥 ГАРАНТ МАСТЕРА (+11..+20)
                              </span>
                              <span className="text-emerald-400 font-extrabold">
                                {hero.forgePity || 0}% / 100%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden mt-1">
                              <div
                                className="h-full aaa-exp-bar transition-all duration-300"
                                style={{ width: `${Math.min(100, hero.forgePity || 0)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Selected Item Upgrade/Reforge Panel (Supports both Equipped Gear & Bag Items!) */}
                        {(() => {
                          const it = getSelectedForgeItem();
                          if (!it || it.type === 'consumable') {
                            return (
                              <div className="py-3 text-center text-[11px] text-zinc-400 border-t border-zinc-800/80">
                                Выберите надетый предмет или вещь из сумки справа для закалки (+1..+20) или перековки чар
                              </div>
                            );
                          }
                          const cost = getForgeUpgradeCost(it);
                          const chance = getForgeSuccessChance(
                            it.lvl,
                            hero.forgePity || 0
                          );
                          const statGrowth = it.lvl + 1 > 15 ? 1.13 : 1.11;
                          const { gold: reforgeGold, gems: reforgeGems } =
                            getForgeReforgeCost(it);

                          return (
                            <div className="pt-2 border-t border-zinc-800 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                                      RARITY_COLORS[it.rarity].border
                                    } ${RARITY_COLORS[it.rarity].bg}`}
                                  >
                                    <ItemIconGraphic item={it} size="sm" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-amber-400 truncate">
                                      {it.name}
                                    </div>
                                    <div className="text-[10px] text-zinc-400 font-mono-num">
                                      Тир {it.gearLvl || 1} · Закалка +{it.lvl}/20
                                    </div>
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono-num text-emerald-300 font-bold shrink-0">
                                  {forgeMode === 'upgrade'
                                    ? `+${it.lvl} ➔ +${it.lvl + 1} (${chance}%)`
                                    : it.rarity.toUpperCase()}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                                {(Object.keys(it.stats) as (keyof ItemStats)[]).map((s) => {
                                  const oldVal = it.stats[s];
                                  if (!oldVal) return null;
                                  const newVal =
                                    s === 'lifesteal' || s === 'counter' || s === 'thorns'
                                      ? Math.min(35, oldVal + 1)
                                      : String(s).startsWith('res_')
                                      ? Math.min(60, oldVal + 2)
                                      : s === 'critChance' ||
                                        s === 'dodgeChance' ||
                                        s === 'blockChance'
                                      ? Math.min(35, oldVal + 1)
                                      : Math.max(oldVal + 1, Math.ceil(oldVal * statGrowth));
                                  return (
                                    <div
                                      key={s}
                                      className="flex justify-between text-zinc-300 font-mono-num"
                                    >
                                      <span className="uppercase text-zinc-400">{s}</span>
                                      {forgeMode === 'upgrade' ? (
                                        <span>
                                          {oldVal}➔<b className="text-emerald-400">+{newVal}</b>
                                        </span>
                                      ) : (
                                        <span className="text-purple-300">
                                          {s === 'atk' || s === 'armor'
                                            ? `+${Math.ceil(oldVal * 1.04)}`
                                            : '🎲 Аффикс'}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              {forgeMode === 'upgrade' ? (
                                <button
                                  onClick={upgradeItem}
                                  className={`w-full py-2 px-3 rounded-xl aaa-btn-gold font-extrabold text-xs uppercase cursor-pointer ${
                                    showScreenHelp ? 'help-spotlight-ring' : ''
                                  }`}
                                >
                                  {showScreenHelp ? '② ' : ''}Ковать (💰 {cost.toLocaleString()} · Шанс {chance}%)
                                </button>
                              ) : (
                                <button
                                  onClick={reforgeItemAffixes}
                                  className={`w-full py-2 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white font-extrabold text-xs uppercase cursor-pointer ${
                                    showScreenHelp ? 'help-spotlight-ring' : ''
                                  }`}
                                >
                                  {showScreenHelp ? '② ' : ''}🔮 Перековать (💰 {reforgeGold.toLocaleString()} + 💎{' '}
                                  {reforgeGems})
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Right Column on Tablet: Equipped Gear (9 Slots) + 15-Slot Bag Selector */}
                      <div className="md:col-span-6 p-3 rounded-2xl aaa-gilded-frame space-y-2">
                        <div className="text-[10px] font-display font-bold text-amber-300 uppercase">
                          🛡️ Надетое Снаряжение (Куйте прямо на герое)
                        </div>
                        <div className="grid grid-cols-5 sm:grid-cols-9 gap-1">
                          {(
                            [
                              { id: 'weapon1', label: 'Оруж' },
                              { id: 'weapon2', label: 'Щит' },
                              { id: 'head', label: 'Шлем' },
                              { id: 'chest', label: 'Броня' },
                              { id: 'belt', label: 'Пояс' },
                              { id: 'boots', label: 'Обувь' },
                              { id: 'amulet', label: 'Амул' },
                              { id: 'ring1', label: 'Кол1' },
                              { id: 'ring2', label: 'Кол2' },
                            ] as { id: SlotId; label: string }[]
                          ).map((slot) => {
                            const item = hero.equipment[slot.id];
                            const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                            const isSelected = forgeSelectedSlot === slot.id;
                            return (
                              <button
                                key={slot.id}
                                disabled={!item}
                                onClick={() => {
                                  soundEngine.play('click');
                                  setForgeSelectedSlot(slot.id);
                                  setForgeSelectedIndex(null);
                                }}
                                className={`h-12 rounded-xl border flex flex-col items-center justify-center relative cursor-pointer ${
                                  isSelected
                                    ? 'border-amber-400 ring-2 ring-amber-400/40 bg-amber-950/50'
                                    : item && rStyle
                                    ? `${rStyle.border} ${rStyle.bg}`
                                    : 'border-zinc-800/70 bg-zinc-950/50 opacity-50'
                                }`}
                                title={item ? `${item.name} (+${item.lvl})` : slot.label}
                              >
                                {item ? (
                                  <>
                                    <ItemIconGraphic item={item} size="sm" />
                                    <span className="text-[8px] font-mono-num text-amber-200 font-bold">
                                      +{item.lvl}
                                    </span>
                                  </>
                                ) : (
                                  <SlotSilhouetteGraphic slotId={slot.id} />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="text-[10px] font-display font-bold text-amber-300 uppercase">
                            🎒 Резиновая Сумка ({hero.inventory.length}/{bagCap})
                          </div>
                          {bagCap < 35 && (
                            <button
                              onClick={expandBagCapacity}
                              className="px-2 py-0.5 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/45 text-emerald-300 text-[9px] font-extrabold cursor-pointer"
                            >
                              ➕ +5 Слотов
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                          {Array.from({ length: bagCap }).map((_, i) => {
                            const itemId = hero.inventory[i];
                            const item = itemId ? itemsDb[itemId] : null;
                            const rStyle = item ? RARITY_COLORS[item.rarity] : null;
                            const isSelected =
                              forgeSelectedSlot === null && forgeSelectedIndex === i;
                            return (
                              <button
                                key={i}
                                disabled={!item || item.type === 'consumable'}
                                onClick={() => {
                                  soundEngine.play('click');
                                  setForgeSelectedSlot(null);
                                  setForgeSelectedIndex(i);
                                }}
                                className={`h-11 sm:h-12 rounded-xl border flex flex-col items-center justify-center relative cursor-pointer ${
                                  isSelected
                                    ? 'border-amber-400 ring-2 ring-amber-400/40 bg-amber-950/40'
                                    : item && rStyle
                                    ? `${rStyle.border} ${rStyle.bg} ${
                                        item.type === 'consumable' ? 'opacity-30' : ''
                                      }`
                                    : 'border-zinc-800/70 bg-zinc-950/50'
                                }`}
                              >
                                {item && (
                                  <>
                                    <ItemIconGraphic item={item} size="sm" />
                                    <span className="text-[8px] font-mono-num text-zinc-300">
                                      +{item.lvl}
                                    </span>
                                  </>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 7: SECRET MERCHANT OF THE ABYSS (ТАЙНЫЙ ТОРГОВЕЦ ЗА АЛМАЗЫ 💎) & TREASURY */}
                  {currentScreen === 'shop' && (
                    <div className="space-y-2.5 my-auto">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/90 p-1.5 rounded-xl border border-amber-500/30">
                        <div className="grid grid-cols-3 gap-1 flex-1">
                          {(
                            [
                              { id: 'buy', label: '🕵️ Тайный Торговец' },
                              { id: 'sell', label: '💰 Скупка Трофеев' },
                              { id: 'premium', label: '💎 Казна Алмазов' },
                            ] as const
                          ).map((t) => (
                            <button
                              key={t.id}
                              onClick={() => {
                                soundEngine.play('click');
                                setShopMode(t.id);
                              }}
                              className={`py-1.5 px-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                                shopMode === t.id
                                  ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 shadow-md'
                                  : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>

                        {shopMode === 'sell' && hero.inventory.length > 0 && (
                          <button
                            onClick={() => {
                              let totalGold = 0;
                              let soldCount = 0;
                              setHero((prev) => {
                                const kept: string[] = [];
                                prev.inventory.forEach((id) => {
                                  const it = itemsDb[id];
                                  if (
                                    it &&
                                    it.type !== 'consumable' &&
                                    (it.rarity === 'common' || it.rarity === 'rare')
                                  ) {
                                    totalGold += Math.floor(it.price * 0.5);
                                    soldCount++;
                                  } else {
                                    kept.push(id);
                                  }
                                });
                                return {
                                  ...prev,
                                  gold: prev.gold + totalGold,
                                  inventory: kept,
                                };
                              });
                              if (soldCount > 0) {
                                soundEngine.play('coins');
                                showToast(
                                  `Продано обычных/редких вещей (${soldCount} шт.) за +${totalGold} 💰!`,
                                  'success'
                                );
                              } else {
                                showToast('В сумке нет обычных или редких вещей.', 'info');
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-extrabold cursor-pointer shrink-0"
                          >
                            💰 Продать Обычн./Редкие
                          </button>
                        )}
                      </div>

                      {shopMode === 'buy' && (() => {
                        const curRefreshCost = getSecretRefreshGemCost(
                          secretMerchant.refreshCountToday
                        );
                        const nextStepCost = getSecretRefreshGemCost(
                          secretMerchant.refreshCountToday + 1
                        );
                        const hasMerchantDiscount = hasTalent('r4b');

                        return (
                          <div className="space-y-2.5">
                            {/* Secret Merchant Banner with 24h Free Auto-Reset Timer & Progressive Diamond Refresh */}
                            <div className="p-3 rounded-2xl aaa-gilded-frame bg-gradient-to-r from-purple-950/60 via-zinc-950 to-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2.5">
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300">
                                    🕵️ Тайный Торговец Бездны
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-[10px] font-mono-num font-bold text-emerald-300">
                                    ⏳ Бесплатно через: {secretResetTimerText}
                                  </span>
                                  {hasMerchantDiscount && (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-[10px] font-extrabold text-amber-200">
                                      🏷️ Талант Торговца: -20% 💎
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-zinc-300 leading-snug">
                                  Эксклюзивные реликвии и контрабанда под ваш уровень ({hero.level} ур. · {CLASSES[hero.baseClass].name}). Раз в сутки витрина обновляется бесплатно!
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono-num text-zinc-400">
                                  <span>Удорожание обновлений сегодня:</span>
                                  {SECRET_REFRESH_COSTS.slice(0, 5).map((c, idx) => (
                                    <span
                                      key={c}
                                      className={`px-1.5 py-0.2 rounded border ${
                                        idx === secretMerchant.refreshCountToday
                                          ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-black'
                                          : idx < secretMerchant.refreshCountToday
                                          ? 'bg-zinc-900 border-zinc-800 text-zinc-600 line-through'
                                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                                      }`}
                                    >
                                      {c}💎
                                    </span>
                                  ))}
                                  <span className="text-amber-300/90">
                                    (обновлено: {secretMerchant.refreshCountToday} раз)
                                  </span>
                                </div>
                              </div>

                              <button
                                onClick={handleManualSecretRefresh}
                                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-500 text-zinc-950 font-black text-xs uppercase tracking-wider cursor-pointer active:scale-95 transition-all shadow-[0_0_20px_rgba(56,189,248,0.35)] shrink-0 flex flex-col items-center"
                                title={`Обновить все 6 лотов прямо сейчас за ${curRefreshCost} Алмазов (следующее обновление сегодня будет стоить ${nextStepCost} Алмазов)`}
                              >
                                <span className="flex items-center gap-1">
                                  🔄 Обновить за 💎 {curRefreshCost}
                                </span>
                                <span className="text-[9px] font-bold text-zinc-900/85">
                                  След. шаг: {nextStepCost} 💎
                                </span>
                              </button>
                            </div>

                            {/* 6 Daily Rotating Secret Merchant Slots */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {secretMerchant.offers.map((offer) => {
                                const item = itemsDb[offer.itemId];
                                if (!item) return null;
                                const finalGemPrice = hasMerchantDiscount
                                  ? Math.max(2, Math.floor(offer.gemPrice * 0.8))
                                  : offer.gemPrice;
                                const rStyle = RARITY_COLORS[item.rarity] || RARITY_COLORS.common;
                                const cmpInfo =
                                  item.type !== 'consumable' ? getComparedEquippedItem(item) : null;
                                const itemPwr = scoreItemPower(item);
                                const eqPwr = scoreItemPower(cmpInfo?.equipped || null);
                                const pwrDelta = itemPwr - eqPwr;

                                return (
                                  <div
                                    key={offer.slotId}
                                    className={`p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 relative overflow-hidden ${
                                      offer.purchased
                                        ? 'bg-zinc-950/70 border-zinc-800/80 opacity-60'
                                        : item.rarity === 'relic'
                                        ? 'bg-gradient-to-br from-rose-950/50 via-zinc-900/95 to-amber-950/35 border-rose-500/50 shadow-[0_0_22px_rgba(244,63,94,0.18)]'
                                        : item.rarity === 'legendary'
                                        ? 'bg-gradient-to-br from-amber-950/45 via-zinc-900/95 to-zinc-950 border-amber-500/45'
                                        : 'bg-zinc-900/90 border-zinc-800 hover:border-amber-500/35'
                                    }`}
                                  >
                                    {/* Top Badge Row */}
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border ${
                                          item.rarity === 'relic'
                                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                            : item.rarity === 'legendary'
                                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                                            : 'bg-purple-500/20 border-purple-400/40 text-purple-200'
                                        }`}
                                      >
                                        {offer.badgeText}
                                      </span>
                                      {item.type !== 'consumable' && pwrDelta > 0 && !offer.purchased && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/50 text-[9.5px] font-mono-num font-extrabold text-emerald-300">
                                          ▲ +{pwrDelta} БМ
                                        </span>
                                      )}
                                    </div>

                                    {/* Item Info Row */}
                                    <div className="flex items-center gap-2.5">
                                      <div
                                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 relative ${rStyle.border} ${rStyle.bg}`}
                                      >
                                        <ItemIconGraphic item={item} size="md" />
                                        {item.lvl > 1 && (
                                          <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-amber-500 text-zinc-950 font-mono-num text-[9px] font-black">
                                            +{item.lvl}
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex-1 min-w-0">
                                        <div className="text-xs font-extrabold text-zinc-100 truncate">
                                          {item.name}
                                        </div>
                                        <div className="text-[10px] text-amber-300/90 font-semibold">
                                          {item.type === 'consumable'
                                            ? offer.bonusTickets
                                              ? `${item.desc || 'Исцеление в бою'} · +${offer.bonusTickets} 🎟️ Билета Рейда`
                                              : `${item.desc || 'Исцеление в бою'} · +${(offer.bonusGold || 0).toLocaleString()} 💰 Золота`
                                            : `Тир ${item.gearLvl || hero.level} · Закалка +${item.lvl}${
                                                item.setId && SETS_DB[item.setId]
                                                  ? ` · Сет «${SETS_DB[item.setId].name}»`
                                                  : ''
                                              }`}
                                        </div>
                                        {item.type !== 'consumable' && (
                                          <div className="text-[10px] text-zinc-300 truncate mt-0.5 font-mono-num">
                                            {formatStatsList(item.stats)
                                              .map((s) => s.label)
                                              .join(' · ')}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Bottom Action & Price Row */}
                                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/80">
                                      <div className="text-[10px] text-zinc-400">
                                        {item.type !== 'consumable' && cmpInfo ? (
                                          <span>
                                            Слот: <b className="text-zinc-200">{cmpInfo.slotLabel}</b>{' '}
                                            {pwrDelta > 0 ? (
                                              <span className="text-emerald-400 font-bold">(Улучшение!)</span>
                                            ) : pwrDelta < 0 ? (
                                              <span className="text-zinc-500">({pwrDelta} БМ)</span>
                                            ) : (
                                              ''
                                            )}
                                          </span>
                                        ) : (
                                          <span>Мгновенная выдача в лагерь</span>
                                        )}
                                      </div>

                                      <button
                                        disabled={offer.purchased}
                                        onClick={() => {
                                          if (offer.purchased) return;
                                          if (hero.gems < finalGemPrice) {
                                            soundEngine.play('click');
                                            showToast(
                                              `Недостаточно Алмазов! Нужно ${finalGemPrice} 💎 (у вас ${hero.gems} 💎).`,
                                              'error'
                                            );
                                            return;
                                          }
                                          if (hero.inventory.length >= bagCap) {
                                            showToast(
                                              `Сумка полна (${bagCap}/${bagCap})! Расширьте сумку или продайте трофеи.`,
                                              'error'
                                            );
                                            return;
                                          }

                                          soundEngine.play('coins');
                                          setHero((prev) => ({
                                            ...prev,
                                            gems: prev.gems - finalGemPrice,
                                            gold: prev.gold + (offer.bonusGold || 0),
                                            tickets: prev.tickets + (offer.bonusTickets || 0),
                                            inventory: [...prev.inventory, item.id],
                                          }));

                                          const nextState: SecretMerchantState = {
                                            ...secretMerchant,
                                            offers: secretMerchant.offers.map((o) =>
                                              o.slotId === offer.slotId
                                                ? { ...o, purchased: true }
                                                : o
                                            ),
                                          };
                                          setSecretMerchant(nextState);
                                          try {
                                            localStorage.setItem(
                                              'arena_secret_merchant_v2',
                                              JSON.stringify(nextState)
                                            );
                                          } catch {}

                                          showToast(
                                            `🕵️ Куплено у Тайного Торговца: ${item.name}${
                                              offer.bonusTickets
                                                ? ` (+${offer.bonusTickets} 🎟️)`
                                                : offer.bonusGold
                                                ? ` (+${offer.bonusGold.toLocaleString()} 💰)`
                                                : ''
                                            }!`,
                                            'success'
                                          );
                                        }}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black font-mono-num flex items-center gap-1.5 shrink-0 transition-all ${
                                          offer.purchased
                                            ? 'bg-zinc-800 text-emerald-400 border border-emerald-500/30 cursor-default'
                                            : 'bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-zinc-950 cursor-pointer active:scale-95 shadow-md'
                                        }`}
                                      >
                                        {offer.purchased ? (
                                          <span>✔ КУПЛЕНО</span>
                                        ) : (
                                          <>
                                            {offer.originalGemPrice && (
                                              <span className="text-[10px] text-zinc-800 line-through font-bold">
                                                {offer.originalGemPrice}
                                              </span>
                                            )}
                                            <span>💎 {finalGemPrice}</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {shopMode === 'sell' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {hero.inventory.length === 0 ? (
                            <div className="col-span-full p-6 text-center text-xs text-zinc-500">
                              Ваша сумка пуста. Добывайте трофеи в Башне!
                            </div>
                          ) : (
                            hero.inventory.map((id, index) => {
                              const item = itemsDb[id];
                              if (!item) return null;
                              const sellVal = Math.floor(item.price * 0.5);
                              return (
                                <div
                                  key={`${id}-${index}`}
                                  className="p-2.5 rounded-xl bg-zinc-900/85 border border-zinc-800 flex items-center gap-2.5"
                                >
                                  <div
                                    className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                                      RARITY_COLORS[item.rarity].border
                                    } ${RARITY_COLORS[item.rarity].bg}`}
                                  >
                                    <ItemIconGraphic item={item} size="sm" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-xs font-bold text-zinc-100 truncate">
                                      {item.name} (Тир {item.gearLvl || 1} · +{item.lvl})
                                    </div>
                                    <div className="text-[10px] text-zinc-400">Выкуп: 50%</div>
                                  </div>
                                  <button
                                    onClick={() => {
                                      soundEngine.play('coins');
                                      setHero((prev) => {
                                        const nextInv = [...prev.inventory];
                                        nextInv.splice(index, 1);
                                        return {
                                          ...prev,
                                          gold: prev.gold + sellVal,
                                          inventory: nextInv,
                                        };
                                      });
                                      showToast(`Продано за ${sellVal} золота`, 'info');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold font-mono-num cursor-pointer shrink-0"
                                  >
                                    +💰 {sellVal}
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}

                      {shopMode === 'premium' && (
                        <div className="space-y-2.5">
                          <div className="p-3 rounded-xl border border-amber-500/45 bg-gradient-to-r from-amber-950/60 via-zinc-900 to-zinc-950 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-black text-amber-300 uppercase">
                                💳 Казначейство Алмазов (Telegram Stars · СБП · Карты РФ/Мир)
                              </div>
                              <div className="text-[11px] text-zinc-300">
                                Мгновенное пополнение с серверной квитанцией и бонусами до +40%
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                soundEngine.play('click');
                                setShowPaymentGatewayModal(true);
                              }}
                              className="px-3.5 py-2 rounded-xl aaa-btn-gold text-xs font-black uppercase tracking-wider cursor-pointer"
                            >
                              💎 Открыть Кассу Оплаты
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {PREMIUM_PACKS.map((pack) => (
                            <div
                              key={pack.id}
                              className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <ArmoryArtGraphic artKey={pack.id} />
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-sky-400 truncate">
                                    {pack.title} ·{' '}
                                    <span className="text-amber-400">{pack.badge}</span>
                                  </div>
                                  <div className="text-xs font-extrabold text-zinc-100 font-mono-num mt-0.5">
                                    💎 +{pack.gems} & 💰 +{pack.bonusGold.toLocaleString()}
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={async () => {
                                  soundEngine.play('click');
                                  try {
                                    const res = await fetch('/api/create-invoice', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        title: pack.title,
                                        description: `${pack.gems} Алмазов + ${pack.bonusGold} Золота`,
                                        payload: pack.id,
                                        starsAmount: pack.stars,
                                        gemsAmount: pack.gems,
                                      }),
                                    });
                                    const data = await res.json();
                                    if (
                                      data.mode === 'live_telegram' &&
                                      data.invoiceUrl &&
                                      window.Telegram?.WebApp?.openInvoice
                                    ) {
                                      window.Telegram.WebApp.openInvoice(
                                        data.invoiceUrl,
                                        (status) => {
                                          if (status === 'paid') {
                                            soundEngine.play('coins');
                                            setHero((prev) => ({
                                              ...prev,
                                              gems: prev.gems + pack.gems,
                                              gold: prev.gold + pack.bonusGold,
                                            }));
                                            showToast(
                                              `Оплачено ${pack.stars} XTR! Начислено +${pack.gems} 💎`,
                                              'success'
                                            );
                                          }
                                        }
                                      );
                                    } else {
                                      soundEngine.play('coins');
                                      setHero((prev) => ({
                                        ...prev,
                                        gems: prev.gems + pack.gems,
                                        gold: prev.gold + pack.bonusGold,
                                      }));
                                      showToast(
                                        `Инвойс Telegram Stars (${pack.stars} XTR) успешно протестирован!`,
                                        'success'
                                      );
                                    }
                                  } catch {
                                    showToast('Ошибка связи с /api/create-invoice', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 font-bold text-xs font-mono-num cursor-pointer shrink-0"
                              >
                                ⭐ {pack.stars} XTR
                              </button>
                            </div>
                          ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SCREEN 8: ACADEMY OF CLASSES & FACTION ALLEGIANCE (Fluid 2-Col on Tablets, Compact 1-Screen on Phones) */}
                  {currentScreen === 'classes' && (
                    <div className="space-y-2 my-auto">
                      {/* Faction Allegiance & Origin Ceremony Banner */}
                      <div className="p-2.5 rounded-2xl aaa-gilded-frame flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FactionEmblemGraphic
                            faction={hero.faction || 'alliance'}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-xs font-extrabold text-amber-300 truncate">
                                {FACTIONS[hero.faction || 'alliance'].name}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-zinc-950 border border-amber-500/40 text-[9px] font-bold text-emerald-300 shrink-0">
                                {
                                  FACTIONS[hero.faction || 'alliance'].classSynergies[
                                    previewClassId
                                  ].title
                                }
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-300 truncate">
                              Синергия класса:{' '}
                              <b className="text-amber-200">
                                {
                                  FACTIONS[hero.faction || 'alliance'].classSynergies[
                                    previewClassId
                                  ].bonusDesc
                                }
                              </b>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {(['alliance', 'dark'] as FactionId[]).map((fid) => {
                            const fDef = FACTIONS[fid];
                            const isActive = (hero.faction || 'alliance') === fid;
                            return (
                              <button
                                key={fid}
                                onClick={() => {
                                  soundEngine.play('skill');
                                  setHero((prev) => ({ ...prev, faction: fid }));
                                  showToast(
                                    `Вы присягнули стороне: ${fDef.name}! (${fDef.passiveTitle})`,
                                    'success'
                                  );
                                }}
                                className={`px-2 py-1 rounded-xl border text-[10px] font-extrabold cursor-pointer transition-all ${
                                  isActive
                                    ? fid === 'alliance'
                                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                                      : 'bg-purple-950/90 border-purple-400 text-purple-200'
                                    : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {fid === 'alliance' ? '☀️ Альянс' : '🩸 Тьма'}
                              </button>
                            );
                          })}
                          <button
                            onClick={() => {
                              soundEngine.play('click');
                              setOriginName(hero.name);
                              setOriginFaction(hero.faction || 'alliance');
                              setOriginClass(hero.baseClass);
                              setShowOriginModal(true);
                            }}
                            className="px-2.5 py-1 rounded-xl aaa-btn-gold text-[10px] font-extrabold cursor-pointer"
                          >
                            ✨ Ритуал Начала
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {(Object.keys(CLASSES) as ClassId[]).map((cKey) => {
                          const c = CLASSES[cKey];
                          const isSel = previewClassId === cKey;
                          return (
                            <button
                              key={cKey}
                              onClick={() => {
                                soundEngine.play('click');
                                setPreviewClassId(cKey);
                              }}
                              className={`py-2 px-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                                isSel
                                  ? 'border-amber-400 bg-amber-950/40'
                                  : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700'
                              }`}
                            >
                              <div className="text-lg">{c.icon}</div>
                              <div className="text-[11px] font-bold text-zinc-200 mt-0.5 truncate">
                                {c.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
                        {(() => {
                          const sel = CLASSES[previewClassId];
                          const isCurrent = hero.baseClass === previewClassId;
                          return (
                            <div className="md:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900/80 overflow-hidden flex flex-col justify-between">
                              <div className="h-36 sm:h-44 relative">
                                <img
                                  src={CLASS_AVATARS[previewClassId]}
                                  alt={sel.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/35 to-transparent" />
                                <div className="absolute bottom-2 left-3 right-3">
                                  <div
                                    className="font-display text-sm sm:text-base font-bold"
                                    style={{ color: sel.color }}
                                  >
                                    {sel.icon} {sel.name}
                                  </div>
                                  <div className="text-[10px] text-zinc-300 font-mono-num">
                                    Рост за ур.: СИЛ +{sel.growth.str} | ЛОВ +{sel.growth.agi} | ВЫН +
                                    {sel.growth.end} | МСТ +{sel.growth.mst} | УДЧ +{sel.growth.luk}
                                  </div>
                                </div>
                              </div>

                              <div className="p-3 space-y-2">
                                <p className="text-[11px] text-zinc-300 italic line-clamp-2">
                                  «{sel.lore}»
                                </p>
                                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px]">
                                  <span className="text-purple-400 font-bold">
                                    ✨ {sel.skill.name}:
                                  </span>{' '}
                                  <span className="text-zinc-300">{sel.skill.desc}</span>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-[10px]">
                                  {(
                                    [
                                      { label: 'Атака', val: sel.bars.dmg },
                                      { label: 'Защита', val: sel.bars.def },
                                      { label: 'Сложность', val: sel.bars.diff },
                                    ] as const
                                  ).map((b) => (
                                    <div key={b.label} className="space-y-0.5">
                                      <span className="text-zinc-400">{b.label}</span>
                                      <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${b.val}%`,
                                            backgroundColor: sel.color,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <button
                                  disabled={isCurrent}
                                  onClick={() => {
                                    const switchCost = Math.min(5000, 400 + hero.level * 60);
                                    if (hero.gold < switchCost) {
                                      showToast(
                                        `Для смены класса требуется ${switchCost.toLocaleString()} 💰 золота!`,
                                        'error'
                                      );
                                      return;
                                    }
                                    soundEngine.play('coins');
                                    let unequippedCount = 0;
                                    setHero((prev) => {
                                      const nextEquip = { ...prev.equipment };
                                      const nextInv = [...prev.inventory];
                                      (Object.keys(nextEquip) as SlotId[]).forEach((slotKey) => {
                                        const eqItem = nextEquip[slotKey];
                                        if (
                                          eqItem &&
                                          eqItem.id !== 'blocked' &&
                                          eqItem.allowedClasses &&
                                          !eqItem.allowedClasses.includes(previewClassId)
                                        ) {
                                          nextEquip[slotKey] = null;
                                          if (nextInv.length < (prev.bagCapacity || 15)) {
                                            nextInv.push(eqItem.id);
                                          }
                                          unequippedCount += 1;
                                        }
                                      });
                                      return {
                                        ...prev,
                                        gold: prev.gold - switchCost,
                                        baseClass: previewClassId,
                                        talents: [],
                                        equipment: nextEquip,
                                        inventory: nextInv,
                                      };
                                    });
                                    showToast(
                                      unequippedCount > 0
                                        ? `Класс сменен на «${sel.name}»! Несовместимые вещи (${unequippedCount} шт.) сняты в сумку.`
                                        : `Вы сменили класс на «${sel.name}»!`,
                                      'success'
                                    );
                                  }}
                                  className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-bold text-xs uppercase cursor-pointer"
                                >
                                  {isCurrent
                                    ? '✔ Текущий Класс'
                                    : `Сменить Класс (💰 ${Math.min(5000, 400 + hero.level * 60)})`}
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Class Balance & Fair Play Audit Matrix */}
                        <div className="md:col-span-5 p-3 rounded-2xl aaa-gilded-frame flex flex-col justify-between space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-display text-[11px] font-extrabold text-amber-300 uppercase">
                              ⚖️ Честный Баланс
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-[9px] font-bold text-emerald-300">
                              60/60 Талантов
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 text-[10px]">
                            <div className="p-2 rounded-xl bg-zinc-950/90 border border-zinc-800">
                              <div className="font-bold text-amber-400">
                                🛡️ Рыцарь (Бастион / Шипы)
                              </div>
                              <div className="text-zinc-300 mt-0.5">
                                МСТ +2% Блока (k4b). «Эгида» лечит 25–50% HP + удар щитом (120% АТК + 50% Брони).
                              </div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-950/90 border border-zinc-800">
                              <div className="font-bold text-rose-400">
                                🪓 Берсерк (Ярость / Раскол)
                              </div>
                              <div className="text-zinc-300 mt-0.5">
                                Урон -20% (b4a), реген +5% HP/ход (b3a), выживание с 1 HP (b5a), СИЛ +0.4 Пробития.
                              </div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-950/90 border border-zinc-800">
                              <div className="font-bold text-purple-400">
                                🗡️ Тень (Яд / Казнь / Контр)
                              </div>
                              <div className="text-zinc-300 mt-0.5">
                                Яд до 140% АТК за стак на Боссах, лечит с Пиявкой, -20% АТК врага. Казнь &lt;20% HP.
                              </div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-950/90 border border-zinc-800">
                              <div className="font-bold text-emerald-400">
                                🏹 Следопыт (Снайпер / Контроль)
                              </div>
                              <div className="text-zinc-300 mt-0.5">
                                УДЧ +0.55 Атаки. Ослепление (20% промах, r5c), -15% урона боссов (r4c), 100% пробитие на критах.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 9: DAILY QUESTS (Responsive 2-Col Grid) */}
                  {currentScreen === 'quests' && (
                    <div className="space-y-2.5 my-auto">
                      <div className="px-3 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between">
                        <span className="font-display text-xs sm:text-sm font-bold text-amber-300">
                          📜 Ежедневные Поручения Колизея
                        </span>
                        <span className="text-[11px] font-mono-num text-sky-400 font-bold">
                          Награда: Алмазы 💎
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(DAILY_QUESTS).map(([qId, def]) => {
                          const q = hero.quests[qId] || { progress: 0, claimed: false };
                          const pct = Math.min(100, (q.progress / def.target) * 100);
                          const isReady = q.progress >= def.target && !q.claimed;

                          return (
                            <div
                              key={qId}
                              className="p-3 rounded-xl bg-zinc-900/85 border border-zinc-800 space-y-2 flex flex-col justify-between"
                            >
                              <div className="flex items-center gap-2.5">
                                <ArmoryArtGraphic artKey={qId} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-zinc-100 truncate">
                                      {def.name}
                                    </span>
                                    <span className="text-xs font-mono-num font-bold text-sky-400 shrink-0">
                                      +{def.rewardGems} 💎
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                                    {def.desc}
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                  <div
                                    className="h-full bg-sky-500 transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <button
                                  disabled={!isReady}
                                  onClick={() => {
                                    soundEngine.play('coins');
                                    setHero((prev) => ({
                                      ...prev,
                                      gems: prev.gems + def.rewardGems,
                                      quests: {
                                        ...prev.quests,
                                        [qId]: { ...q, claimed: true },
                                      },
                                    }));
                                    showToast(
                                      `Награда получена: +${def.rewardGems} 💎!`,
                                      'success'
                                    );
                                  }}
                                  className={`w-full py-1.5 rounded-lg text-xs font-bold font-mono-num cursor-pointer ${
                                    q.claimed
                                      ? 'bg-zinc-800 text-emerald-400'
                                      : isReady
                                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                      : 'bg-zinc-950 text-zinc-500'
                                  }`}
                                >
                                  {q.claimed
                                    ? '✔ ВЫПОЛНЕНО'
                                    : isReady
                                    ? 'ЗАБРАТЬ НАГРАДУ'
                                    : `${q.progress} / ${def.target}`}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SCREEN 10: HALL OF FAME (LEADERBOARD WITH PEDESTAL - Fluid 2-Col on Tablets) */}
                  {currentScreen === 'rating' && (
                    <div className="space-y-2.5 my-auto">
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 rounded-xl border border-zinc-800">
                        {(
                          [
                            { id: 'pvp', label: '🏆 Гладиаторы' },
                            { id: 'pve', label: '🏰 Этажи' },
                            { id: 'wealth', label: '💰 Магнаты' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setRatingTab(t.id)}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                              ratingTab === t.id
                                ? 'bg-sky-600 text-white'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                        {/* Top-3 Pedestal */}
                        {serverLeaderboard.length >= 3 && (
                          <div className="md:col-span-5 grid grid-cols-3 gap-1.5 pt-1 items-end">
                            {[serverLeaderboard[1], serverLeaderboard[0], serverLeaderboard[2]].map(
                              (p, idx) => {
                                const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
                                return (
                                  <div
                                    key={p.id}
                                    onClick={() => setInspectedProfile(p)}
                                    className={`p-2 rounded-xl border text-center cursor-pointer transition-transform hover:scale-105 ${
                                      rank === 1
                                        ? 'border-amber-400 bg-amber-950/30 pb-3'
                                        : rank === 2
                                        ? 'border-zinc-500 bg-zinc-900/80'
                                        : 'border-amber-700/70 bg-zinc-900/70'
                                    }`}
                                  >
                                    <div className="text-[11px] font-extrabold text-amber-400 font-mono-num">
                                      #{rank}
                                    </div>
                                    <img
                                      src={CLASS_AVATARS[p.cls]}
                                      alt={p.name}
                                      referrerPolicy="no-referrer"
                                      className="w-10 h-10 rounded-full mx-auto my-1 object-cover border border-zinc-600"
                                    />
                                    <div className="text-[10px] font-bold text-zinc-100 truncate">
                                      {p.name}
                                    </div>
                                    <div className="text-[10px] font-mono-num text-amber-300 mt-0.5">
                                      {ratingTab === 'pvp'
                                        ? `🏆 ${p.rating}`
                                        : ratingTab === 'pve'
                                        ? `🏰 ${p.maxFloor}`
                                        : `💰 ${(p.gold / 1000).toFixed(0)}k`}
                                    </div>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}

                        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1.5">
                          {serverLeaderboard.map((p, idx) => (
                            <div
                              key={p.id}
                              onClick={() => setInspectedProfile(p)}
                              className={`p-2 rounded-xl border flex items-center gap-2.5 cursor-pointer ${
                                p.id === hero.id
                                  ? 'bg-sky-950/30 border-sky-500/60'
                                  : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
                              }`}
                            >
                              <div className="w-5 text-center font-mono-num text-xs font-bold text-amber-400">
                                #{idx + 1}
                              </div>
                              <img
                                src={CLASS_AVATARS[p.cls]}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-lg object-cover border border-zinc-700"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-zinc-100 truncate">
                                  {p.name} {p.id === hero.id ? '(Вы)' : ''}
                                </div>
                                <div className="text-[10px] text-zinc-400">
                                  {CLASSES[p.cls]?.name || 'Рыцарь'} • Ур. {p.level}
                                </div>
                              </div>
                              <div className="font-mono-num text-xs font-bold text-amber-400 shrink-0">
                                {ratingTab === 'pvp'
                                  ? `🏆 ${p.rating}`
                                  : ratingTab === 'pve'
                                  ? `🏰 Эт.${p.maxFloor}`
                                  : `💰 ${p.gold.toLocaleString()}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 11: CO-OP CLAN STRONGHOLD & CLAN BOSSES (Fluid 1-Screen Responsive Layout) */}
                  {currentScreen === 'friends' && (
                    <div className="space-y-2.5 my-auto">
                      {/* Compact Clan Stronghold Header Banner */}
                      <div
                        className="p-2.5 sm:p-3 rounded-2xl aaa-gilded-frame bg-cover bg-center relative overflow-hidden"
                        style={{
                          backgroundImage: `linear-gradient(135deg, rgba(15,10,14,0.88) 0%, rgba(10,10,16,0.94) 100%), url('${ARENA_BG_URL}')`,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ClanCrestGraphic
                              clanId={currentClan?.id || 'clan_crimson_dawn'}
                              crestId={currentClan?.crestId}
                              bannerColor={currentClan?.bannerColor}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display text-xs sm:text-sm font-extrabold text-amber-300 truncate">
                                  {currentClan?.name || 'Орден Багрового Заката'}
                                </span>
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-mono-num font-extrabold text-amber-200 shrink-0">
                                  [{currentClan?.tag || 'DAWN'}] Ур.{currentClan?.level || 5}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded border text-[9px] font-extrabold shrink-0 ${
                                    (currentClan?.faction || hero.faction || 'alliance') ===
                                    'alliance'
                                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                                      : 'bg-purple-950/85 border-purple-400/50 text-purple-200'
                                  }`}
                                >
                                  {(currentClan?.faction || hero.faction || 'alliance') ===
                                  'alliance'
                                    ? '☀️ Альянс Света'
                                    : '🩸 Тёмный Ковенант'}
                                </span>
                                <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-zinc-950/90 border border-emerald-500/40 text-[9px] font-bold text-emerald-300 shrink-0">
                                  {
                                    CLAN_DOCTRINES[currentClan?.doctrine || 'vanguard']
                                      .name
                                  }
                                </span>
                              </div>
                              {currentClan && (
                                <div className="flex items-center gap-2 text-[10px] font-mono-num text-zinc-300 mt-0.5">
                                  <span>🏛️ {currentClan.treasuryGold.toLocaleString()} 💰</span>
                                  <span>·</span>
                                  <span>👥 {currentClan.members.length}/30</span>
                                  <span>·</span>
                                  <span className="text-emerald-400 font-bold">
                                    +{computed.clanBonusPct}% Статы
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 font-mono-num shrink-0">
                            <button
                              onClick={() => {
                                soundEngine.play('click');
                                setShowClanChatDrawer(true);
                                setChatUnreadCount(0);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 text-[10px] font-black uppercase cursor-pointer flex items-center gap-1 shadow-md"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Чат Ордена (LIVE)</span>
                            </button>
                            <button
                              onClick={() => {
                                soundEngine.play('click');
                                setOriginName(hero.name);
                                setOriginFaction(hero.faction || 'alliance');
                                setOriginClass(hero.baseClass);
                                setShowOriginModal(true);
                              }}
                              className="px-2 py-1 rounded-lg bg-zinc-950/90 hover:bg-zinc-900 border border-amber-400/50 text-[10px] font-extrabold text-amber-200 cursor-pointer"
                            >
                              ✨ Сторона и Клан
                            </button>
                            <span className="px-2 py-1 rounded-lg bg-zinc-950/90 border border-amber-500/40 text-xs font-extrabold text-amber-300">
                              🎖️ {hero.clanSeals || 0}
                            </span>
                          </div>
                        </div>

                        {/* 6-Tab Clan Navigation (With Joint Faction Raids & World Events Tab!) */}
                        <div className="grid grid-cols-6 gap-1 mt-2 p-0.5 bg-zinc-950/90 rounded-xl border border-amber-500/25">
                          {(
                            [
                              { id: 'bosses', label: '👹 Боссы' },
                              { id: 'events', label: '🌎 Рейды' },
                              { id: 'talents', label: '🌟 Таланты' },
                              { id: 'citadel', label: '🏰 Цитадель' },
                              { id: 'armory', label: '🛡️ Лавка' },
                              { id: 'analysis', label: '🤝 Союз' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              onClick={() => {
                                soundEngine.play('click');
                                setClanTab(tab.id);
                              }}
                              className={`py-1.5 px-1 rounded-lg text-[9px] sm:text-[10.5px] font-extrabold transition-all cursor-pointer truncate ${
                                clanTab === tab.id
                                  ? 'aaa-btn-gold'
                                  : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* TAB 1: CO-OP CLAN BOSS SIEGE (Fluid 2-Col on Tablets) */}
                      {clanTab === 'bosses' && currentClan && (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                          {/* Left on Tablet: Tier Selector + Active Boss Card + Milestones */}
                          <div className="md:col-span-7 space-y-2">
                            <div className="grid grid-cols-3 gap-1.5">
                              {CLAN_BOSSES.map((cb) => {
                                const isSelected = currentClan.activeBoss.bossId === cb.id;
                                return (
                                  <button
                                    key={cb.id}
                                    onClick={async () => {
                                      soundEngine.play('click');
                                      try {
                                        const res = await fetch('/api/clan/select-boss', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({
                                            clanId: currentClan.id,
                                            bossId: cb.id,
                                            playerName: hero.name,
                                          }),
                                        });
                                        const data = await res.json();
                                        if (data.status === 'ok' && Array.isArray(data.clans)) {
                                          setClansList(data.clans);
                                          showToast(`Цель Осады сменена: ${cb.name}!`, 'info');
                                        }
                                      } catch {
                                        // Ignore
                                      }
                                    }}
                                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                      isSelected
                                        ? 'border-amber-400 bg-amber-950/50'
                                        : 'border-zinc-800 bg-zinc-950/85 hover:border-amber-500/40'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[9px] font-extrabold text-amber-300">
                                      <span>
                                        {cb.icon} ТИР {cb.stageTier}
                                      </span>
                                      <span className="font-mono-num text-rose-300">
                                        {(cb.maxHp / 1000).toFixed(0)}K
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-bold text-zinc-100 truncate mt-0.5">
                                      {cb.name.split(',')[0]}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {(() => {
                              const activeDef =
                                CLAN_BOSSES.find(
                                  (b) => b.id === currentClan.activeBoss.bossId
                                ) || CLAN_BOSSES[0];
                              const curHp = currentClan.activeBoss.hp;
                              const maxHp = currentClan.activeBoss.maxHp;
                              const hpPct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
                              const dmgDonePct = Math.max(0, Math.min(100, 100 - hpPct));

                              return (
                                <div
                                  className="p-3 rounded-2xl aaa-gilded-frame space-y-2.5 bg-cover bg-center"
                                  style={{
                                    backgroundImage: `linear-gradient(180deg, rgba(10,8,14,0.80) 0%, rgba(8,8,12,0.96) 100%), url('${ARENA_BG_URL}')`,
                                  }}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-18 h-20 shrink-0 flex items-center justify-center relative">
                                      <MonsterPortraitSvg
                                        name={activeDef.name}
                                        icon={activeDef.icon}
                                        mobId={activeDef.imgId}
                                        themeColor={activeDef.themeColor}
                                        isBoss
                                        stageMode
                                      />
                                    </div>

                                    <div className="flex-1 min-w-0 space-y-1">
                                      <div className="flex items-center justify-between gap-1">
                                        <h3 className="font-display text-xs sm:text-sm font-extrabold text-amber-200 truncate">
                                          {activeDef.name}
                                        </h3>
                                        <span className="px-1.5 py-0.5 rounded bg-zinc-950/90 border border-amber-500/40 text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
                                          Убит: {currentClan.activeBoss.defeatedCount}x
                                        </span>
                                      </div>

                                      <div className="bg-zinc-950/90 p-2 rounded-xl border border-rose-500/35">
                                        <div className="flex items-center justify-between text-[10px] font-mono-num font-extrabold mb-1">
                                          <span className="text-rose-400">
                                            💀 HP ({hpPct.toFixed(1)}%)
                                          </span>
                                          <span className="text-zinc-100">
                                            {curHp.toLocaleString()} / {maxHp.toLocaleString()}
                                          </span>
                                        </div>
                                        <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                                          <div
                                            className="h-full aaa-hp-bar transition-all duration-300"
                                            style={{ width: `${hpPct}%` }}
                                          />
                                        </div>
                                      </div>

                                      <div className="text-[10px] text-zinc-300 truncate">
                                        <b className="text-amber-300">⚡ {activeDef.mechanicTitle}:</b>{' '}
                                        {activeDef.mechanicDesc}
                                      </div>
                                    </div>
                                  </div>

                                  {/* 3 Milestone Siege Chests */}
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                      {
                                        id: `${activeDef.id}_25`,
                                        pctReq: 25,
                                        title: 'Бронза',
                                        rewardText: '+5K💰 +25🎖️',
                                        gold: 5000,
                                        seals: 25,
                                        gems: 2,
                                      },
                                      {
                                        id: `${activeDef.id}_60`,
                                        pctReq: 60,
                                        title: 'Золото',
                                        rewardText: '+15K💰 +50🎖️',
                                        gold: 15000,
                                        seals: 50,
                                        gems: 5,
                                      },
                                      {
                                        id: `${activeDef.id}_100`,
                                        pctReq: 95,
                                        title: 'Ковчег',
                                        rewardText: '+35K💰 +15💎',
                                        gold: 35000,
                                        seals: 100,
                                        gems: 15,
                                      },
                                    ].map((chest) => {
                                      const isClaimed = (hero.claimedClanChests || []).includes(
                                        chest.id
                                      );
                                      const isUnlocked = dmgDonePct >= chest.pctReq;
                                      return (
                                        <button
                                          key={chest.id}
                                          disabled={isClaimed || !isUnlocked}
                                          onClick={() => {
                                            soundEngine.play('coins');
                                            setHero((prev) => ({
                                              ...prev,
                                              gold: prev.gold + chest.gold,
                                              gems: prev.gems + chest.gems,
                                              clanSeals: (prev.clanSeals || 0) + chest.seals,
                                              claimedClanChests: [
                                                ...(prev.claimedClanChests || []),
                                                chest.id,
                                              ],
                                            }));
                                            showToast(
                                              `Открыт сундук (${chest.title}): ${chest.rewardText}!`,
                                              'success'
                                            );
                                          }}
                                          className={`p-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                                            isClaimed
                                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                                              : isUnlocked
                                              ? 'border-amber-400 bg-amber-950/70 text-amber-200 animate-pulse'
                                              : 'border-zinc-800 bg-zinc-950/75 text-zinc-400 opacity-75'
                                          }`}
                                        >
                                          <div className="text-[10px] font-extrabold">
                                            {isClaimed
                                              ? '✔ Взято'
                                              : isUnlocked
                                              ? `🔓 ${chest.pctReq}%`
                                              : `🔒 ${chest.pctReq}%`}
                                          </div>
                                          <div className="text-[9px] font-mono-num text-amber-300 truncate">
                                            {chest.rewardText}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {/* Action Buttons */}
                                  <div className="grid grid-cols-12 gap-2">
                                    <button
                                      onClick={() => startClanBossSiege(activeDef.id)}
                                      className="col-span-7 py-2 px-3 rounded-xl aaa-btn-crimson text-[11px] font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 truncate"
                                    >
                                      ⚔️ В Штурм Босса {fairPlayMode ? '(1 🎟️)' : ''}
                                    </button>
                                    <button
                                      disabled={fairPlayMode && allyVolleyCooldown > 0}
                                      onClick={async () => {
                                        if (fairPlayMode && allyVolleyCooldown > 0) {
                                          showToast(
                                            `Соратники перезаряжают катапульты (еще ${allyVolleyCooldown} х.)!`,
                                            'info'
                                          );
                                          return;
                                        }
                                        soundEngine.play('crit');
                                        if (fairPlayMode) setAllyVolleyCooldown(3);
                                        const allies = currentClan.members.filter(
                                          (m) => m.id !== hero.id
                                        );
                                        const attacker =
                                          allies[Math.floor(Math.random() * allies.length)] ||
                                          currentClan.members[0];
                                        const simDmg = Math.floor(
                                          activeDef.maxHp * (0.04 + Math.random() * 0.04)
                                        );
                                        try {
                                          const res = await fetch('/api/clan/attack-boss', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({
                                              clanId: currentClan.id,
                                              playerId: attacker.id,
                                              playerName: attacker.name,
                                              playerCls: attacker.cls,
                                              playerLevel: attacker.level,
                                              damage: simDmg,
                                              allyAssistDamage: Math.floor(simDmg * 0.25),
                                            }),
                                          });
                                          const data = await res.json();
                                          if (data.status === 'ok' && Array.isArray(data.clans)) {
                                            setClansList(data.clans);
                                            showToast(
                                              `🤝 Соратник ${attacker.name} нанес ${data.totalDmg.toLocaleString()} урона Боссу Клана!`,
                                              'success'
                                            );
                                          }
                                        } catch {
                                          // Ignore
                                        }
                                      }}
                                      className="col-span-5 py-2 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-200 text-[11px] font-extrabold cursor-pointer truncate"
                                    >
                                      ⚡ Залп Клана
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Right on Tablet: Clan Boss Damage Contribution Leaderboard */}
                          <div className="md:col-span-5 p-3 rounded-2xl aaa-gilded-frame space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                              <span>🏆 ВКЛАД УЧАСТНИКОВ В ОСАДУ</span>
                              <span className="text-[10px] font-mono-num text-zinc-400">
                                Ваш: {(hero.clanDamageTotal || 0).toLocaleString()}
                              </span>
                            </div>
                            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                              {currentClan.members.map((m, idx) => (
                                <div
                                  key={m.id}
                                  className={`p-2 rounded-xl border flex items-center gap-2 ${
                                    m.id === hero.id
                                      ? 'bg-amber-950/35 border-amber-400/60'
                                      : 'bg-zinc-950/80 border-zinc-800/90'
                                  }`}
                                >
                                  <div className="w-4 text-center font-mono-num text-[11px] font-extrabold text-amber-400">
                                    #{idx + 1}
                                  </div>
                                  <img
                                    src={CLASS_AVATARS[m.cls] || CLASS_AVATARS.knight}
                                    alt={m.name}
                                    referrerPolicy="no-referrer"
                                    className="w-7 h-7 rounded-lg object-cover border border-zinc-700 shrink-0"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[11px] font-bold text-zinc-100 truncate">
                                      {m.name} {m.id === hero.id ? '(Вы)' : ''}
                                    </div>
                                    <div className="text-[9px] text-zinc-400 truncate">
                                      {CLASSES[m.cls]?.name || 'Рыцарь'} Ур.{m.level} · {m.role}
                                    </div>
                                  </div>
                                  <div className="text-right font-mono-num shrink-0">
                                    <div className="text-[11px] font-extrabold text-rose-400">
                                      ⚔️ {m.damageDealt.toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 1.2: JOINT FACTION RAIDS & ONGOING WORLD EVENTS (Alliance vs Dark Covenant) */}
                      {clanTab === 'events' && (
                        <div className="space-y-2">
                          {/* Global Faction War Dominance Bar & Active Faction Aura */}
                          <div className="p-2.5 rounded-2xl aaa-gilded-frame space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-extrabold">
                              <span className="text-amber-300 flex items-center gap-1">
                                ☀️ Альянс Света ({allianceWarSharePct.toFixed(1)}%)
                              </span>
                              <span className="font-mono-num text-zinc-200">
                                ⚔️ Очки Войны: {(hero.factionWarPoints || 120).toLocaleString()}
                              </span>
                              <span className="text-purple-300 flex items-center gap-1">
                                🩸 Тёмный Ковенант ({(100 - allianceWarSharePct).toFixed(1)}%)
                              </span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-purple-950 overflow-hidden border border-amber-500/40 flex">
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200 transition-all duration-500"
                                style={{ width: `${allianceWarSharePct}%` }}
                              />
                              <div
                                className="h-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-900 transition-all duration-500"
                                style={{ width: `${100 - allianceWarSharePct}%` }}
                              />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] text-zinc-300">
                              <span>
                                Ваша присяга:{' '}
                                <b className="text-amber-200">
                                  {FACTIONS[hero.faction || 'alliance'].name}
                                </b>{' '}
                                — {FACTIONS[hero.faction || 'alliance'].passiveDesc}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                            {/* Left Column: 3 Inter-Clan Joint Faction Raids */}
                            <div className="md:col-span-7 p-2.5 rounded-2xl aaa-gilded-frame space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                  🌎 Совместные Межклановые Рейды
                                </span>
                                <span className="text-[10px] font-mono-num text-emerald-300 font-bold">
                                  Урон Рейдов: x{computed.ctBossDmgMult.toFixed(2)}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-1.5">
                                {JOINT_FACTION_RAIDS.map((jr, idx) => {
                                  const isSel = selectedJointRaidId === jr.id;
                                  const curHp = jointRaidHpMap[jr.id] ?? jr.maxHp;
                                  return (
                                    <button
                                      key={jr.id}
                                      onClick={() => {
                                        soundEngine.play('click');
                                        setSelectedJointRaidId(jr.id);
                                      }}
                                      className={`p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                                        isSel
                                          ? 'border-amber-400 bg-amber-950/50'
                                          : 'border-zinc-800 bg-zinc-950/85 hover:border-amber-500/40'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between text-[9px] font-extrabold text-amber-300">
                                        <span>ТИР {idx + 1}</span>
                                        <span className="font-mono-num text-rose-300">
                                          {(curHp / 1000000).toFixed(2)}M
                                        </span>
                                      </div>
                                      <div className="text-[10.5px] font-bold text-zinc-100 truncate mt-0.5">
                                        {jr.name.split(',')[0]}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {(() => {
                                const jr =
                                  JOINT_FACTION_RAIDS.find(
                                    (r) => r.id === selectedJointRaidId
                                  ) || JOINT_FACTION_RAIDS[0];
                                const curHp = jointRaidHpMap[jr.id] ?? jr.maxHp;
                                const hpPct = Math.max(
                                  0,
                                  Math.min(100, (curHp / jr.maxHp) * 100)
                                );
                                return (
                                  <div className="p-2.5 rounded-xl bg-zinc-950/90 border border-amber-500/30 space-y-2">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-16 h-18 shrink-0 flex items-center justify-center">
                                        <MonsterPortraitSvg
                                          name={jr.name}
                                          icon="👑"
                                          mobId={jr.mobId}
                                          themeColor={jr.themeColor}
                                          isBoss
                                          stageMode
                                        />
                                      </div>
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="font-display text-xs font-extrabold text-amber-200 truncate">
                                            {jr.name}
                                          </span>
                                          <span className="px-1.5 py-0.2 rounded bg-rose-950 border border-rose-500/40 text-[9px] font-mono-num font-bold text-rose-200 shrink-0">
                                            +{jr.sealsReward} 🎖️ · +{jr.gemsReward} 💎
                                          </span>
                                        </div>
                                        <div className="text-[9.5px] text-amber-300/90 font-semibold truncate">
                                          {jr.subtitle}
                                        </div>
                                        <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                                          <div
                                            className="h-full aaa-hp-bar transition-all duration-300"
                                            style={{ width: `${hpPct}%` }}
                                          />
                                        </div>
                                        <div className="flex items-center justify-between text-[9.5px] font-mono-num text-zinc-300">
                                          <span>HP: {curHp.toLocaleString()}</span>
                                          <span className="text-emerald-300 truncate ml-2">
                                            ⚡ {jr.mechanicTitle}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-12 gap-1.5">
                                      <button
                                        onClick={() => startJointFactionRaid(jr.id)}
                                        className="col-span-7 py-1.5 px-2.5 rounded-xl aaa-btn-crimson text-[10.5px] font-extrabold uppercase cursor-pointer truncate"
                                      >
                                        ⚔️ В Совместный Рейд {fairPlayMode ? '(1 🎟️)' : ''}
                                      </button>
                                      <button
                                        onClick={() => triggerJointFactionVolley(jr.id)}
                                        className="col-span-5 py-1.5 px-2 rounded-xl aaa-btn-gold text-[10.5px] font-extrabold cursor-pointer truncate"
                                      >
                                        ⚡ Кооп-Залп Фракции
                                      </button>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Right Column: 4 Ongoing World Faction Events */}
                            <div className="md:col-span-5 p-2.5 rounded-2xl aaa-gilded-frame space-y-1.5">
                              <div className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                🔥 Дальнейшие Мировые События
                              </div>
                              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                                {WORLD_FACTION_EVENTS.map((ev) => {
                                  const isActive =
                                    (hero.activeWorldEventId || 'ev_eclipse') === ev.id;
                                  const evState = hero.worldEventProgress?.[ev.id];
                                  const prog =
                                    typeof evState === 'number'
                                      ? evState
                                      : evState?.progress || 0;
                                  const targetPts = ev.targetProgress || 3;
                                  const isClaimed =
                                    (hero.claimedClanChests || []).includes(
                                      `wev_${ev.id}`
                                    ) || Boolean(evState && typeof evState === 'object' && evState.claimed);
                                  return (
                                    <div
                                      key={ev.id}
                                      className={`p-2 rounded-xl border space-y-1 transition-all ${
                                        isActive
                                          ? 'bg-amber-950/40 border-amber-400/70'
                                          : 'bg-zinc-950/85 border-zinc-800'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] font-extrabold text-amber-200 truncate">
                                          {ev.title}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-amber-500/30 text-[8.5px] font-bold text-amber-300 shrink-0">
                                          {ev.phaseBadge}
                                        </span>
                                      </div>
                                      <div className="text-[9.5px] text-emerald-300 font-semibold">
                                        ⚡ {ev.globalBuffText}
                                      </div>
                                      <div className="flex items-center justify-between gap-1.5 pt-0.5">
                                        <button
                                          onClick={() => {
                                            soundEngine.play('skill');
                                            setHero((prev) => ({
                                              ...prev,
                                              activeWorldEventId: ev.id,
                                            }));
                                            showToast(
                                              `Активировано Мировое Событие: «${ev.title}»!`,
                                              'info'
                                            );
                                          }}
                                          className={`px-2 py-1 rounded-lg text-[9.5px] font-extrabold cursor-pointer ${
                                            isActive
                                              ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-300'
                                              : 'bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200'
                                          }`}
                                        >
                                          {isActive ? '✔ Активно' : 'Включить фазу'}
                                        </button>

                                        <button
                                          disabled={isClaimed}
                                          onClick={() => {
                                            if (prog < targetPts && fairPlayMode) {
                                              showToast(
                                                `Выполните ${targetPts} штурма в Совместных Рейдах (сейчас: ${prog}/${targetPts})!`,
                                                'info'
                                              );
                                              return;
                                            }
                                            soundEngine.play('coins');
                                            setHero((prev) => ({
                                              ...prev,
                                              gold: prev.gold + ev.rewardGold,
                                              gems: prev.gems + ev.rewardGems,
                                              clanSeals:
                                                (prev.clanSeals || 0) + ev.rewardSeals,
                                              claimedClanChests: [
                                                ...(prev.claimedClanChests || []),
                                                `wev_${ev.id}`,
                                              ],
                                            }));
                                            showToast(
                                              `Награда события «${ev.title}»: +${ev.rewardSeals} 🎖️, +${ev.rewardGems} 💎, +${ev.rewardGold.toLocaleString()} 💰!`,
                                              'success'
                                            );
                                          }}
                                          className={`px-2 py-1 rounded-lg text-[9.5px] font-mono-num font-extrabold cursor-pointer ${
                                            isClaimed
                                              ? 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                                              : 'aaa-btn-gold'
                                          }`}
                                        >
                                          {isClaimed
                                            ? '✔ Получено'
                                            : `🎁 +${ev.rewardSeals}🎖️ +${ev.rewardGems}💎 (${Math.min(
                                                targetPts,
                                                prog
                                              )}/${targetPts})`}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 1.5: CLAN TALENTS TREE WITH HIGH-RES ARTWORK */}
                      {clanTab === 'talents' && (
                        <div className="space-y-2">
                          <div className="px-3 py-2 rounded-xl bg-zinc-900/90 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                🌟 Древо Талантов Ордена (Все 6 святынь активны во всех режимах)
                              </div>
                              <div className="text-[10px] text-zinc-300">
                                Улучшайте святыни клана за Печати Чести (🎖️), добытые в Осаде Боссов и Казне
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-zinc-950 border border-amber-400/50 text-xs font-mono-num font-extrabold text-amber-300">
                              Доступно: 🎖️ {hero.clanSeals || 0}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {CLAN_TALENTS.map((ct) => {
                              const curLvl = (hero.clanTalents && hero.clanTalents[ct.id]) || 0;
                              const isMax = curLvl >= ct.maxLevel;
                              const nextCost = ct.baseCostSeals + curLvl * 10;

                              return (
                                <div
                                  key={ct.id}
                                  className={`p-2.5 rounded-2xl border flex flex-col justify-between gap-2 transition-all ${
                                    curLvl > 0
                                      ? 'aaa-gilded-frame'
                                      : 'bg-zinc-900/85 border-zinc-800'
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5">
                                    <ClanTalentArtGraphic
                                      artImage={ct.artImage}
                                      accentHex={ct.accentHex}
                                      level={curLvl}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="font-display text-xs font-extrabold text-amber-200 truncate">
                                          {ct.name}
                                        </span>
                                      </div>
                                      <div className="text-[10px] font-bold text-emerald-400 mt-0.5">
                                        {ct.bonusPerLvlText}
                                      </div>
                                      <p className="text-[9.5px] text-zinc-400 mt-0.5 leading-snug line-clamp-2">
                                        {ct.desc}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                      <div
                                        className="h-full transition-all duration-300"
                                        style={{
                                          width: `${(curLvl / ct.maxLevel) * 100}%`,
                                          backgroundColor: ct.accentHex,
                                        }}
                                      />
                                    </div>
                                    <button
                                      disabled={isMax}
                                      onClick={() => {
                                        if ((hero.clanSeals || 0) < nextCost) {
                                          showToast(
                                            `Недостаточно Печатей Чести (нужно ${nextCost} 🎖️)!`,
                                            'error'
                                          );
                                          return;
                                        }
                                        soundEngine.play('skill');
                                        setHero((prev) => ({
                                          ...prev,
                                          clanSeals: (prev.clanSeals || 0) - nextCost,
                                          clanTalents: {
                                            ...(prev.clanTalents || {}),
                                            [ct.id]: curLvl + 1,
                                          },
                                        }));
                                        showToast(
                                          `Талант Ордена «${ct.name}» повышен до Ур. ${
                                            curLvl + 1
                                          }/${ct.maxLevel}!`,
                                          'success'
                                        );
                                      }}
                                      className={`w-full py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold font-mono-num cursor-pointer transition-all ${
                                        isMax
                                          ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                                          : 'aaa-btn-gold'
                                      }`}
                                    >
                                      {isMax
                                        ? `✔ МАКСИМУМ (${ct.maxLevel}/${ct.maxLevel})`
                                        : `Прокачать Ур.${curLvl + 1} (🎖️ ${nextCost})`}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* TAB 2: CITADEL, TREASURY DONATIONS, CHRONICLE CHAT & CLAN SWITCHER */}
                      {clanTab === 'citadel' && currentClan && (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                          <div className="md:col-span-6 space-y-2">
                            {/* Stronghold Auras & Treasury Donation Card */}
                            <div className="p-3 rounded-2xl aaa-gilded-frame space-y-2">
                              <div className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                🏛️ Алтари Цитадели и Казна
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {[
                                  { gold: 2500, seals: 15, exp: 500, label: 'Взнос Ветерана' },
                                  { gold: 10000, seals: 65, exp: 2200, label: 'Королевский Вклад' },
                                ].map((don) => (
                                  <button
                                    key={don.gold}
                                    onClick={async () => {
                                      if (hero.gold < don.gold) {
                                        showToast(
                                          'Недостаточно золота для взноса в Казну!',
                                          'error'
                                        );
                                        return;
                                      }
                                      soundEngine.play('coins');
                                      setHero((prev) => ({
                                        ...prev,
                                        gold: prev.gold - don.gold,
                                        clanSeals: (prev.clanSeals || 0) + don.seals,
                                      }));
                                      try {
                                        const res = await fetch('/api/clan/donate', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({
                                            clanId: currentClan.id,
                                            playerId: hero.id,
                                            playerName: hero.name,
                                            goldAmount: don.gold,
                                            expGain: don.exp,
                                          }),
                                        });
                                        const data = await res.json();
                                        if (data.status === 'ok' && Array.isArray(data.clans)) {
                                          setClansList(data.clans);
                                        }
                                      } catch {
                                        // Ignore
                                      }
                                      showToast(
                                        `Внесено ${don.gold.toLocaleString()} 💰! Получено +${don.seals} 🎖️!`,
                                        'success'
                                      );
                                    }}
                                    className="p-2 rounded-xl aaa-btn-gold text-[11px] font-extrabold cursor-pointer flex flex-col items-center"
                                  >
                                    <span>💰 {don.gold.toLocaleString()}</span>
                                    <span className="text-[9px] font-mono-num opacity-90">
                                      +{don.seals} 🎖️ · +{don.exp} EXP
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Switch or Create Clan (Full Clan Creation Studio with Faction, Doctrine & 6 Crests) */}
                            <div className="p-3 rounded-2xl aaa-gilded-frame space-y-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                  🏴 Ордены и Конструктор Клана ({clansList.length})
                                </span>
                                <button
                                  onClick={() => setShowCreateClanForm(!showCreateClanForm)}
                                  className="px-2 py-0.5 rounded-lg aaa-btn-gold text-[10px] font-extrabold cursor-pointer"
                                >
                                  {showCreateClanForm ? 'Закрыть' : '+ Основать Клан'}
                                </button>
                              </div>

                              {/* Current Clan Doctrine & Faction Quick Switcher */}
                              {!showCreateClanForm && (
                                <div className="p-2 rounded-xl bg-zinc-950/90 border border-amber-500/30 space-y-1.5">
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className="text-zinc-400 font-bold">
                                      Боевая Доктрина вашего Ордена:
                                    </span>
                                    <span className="text-emerald-300 font-extrabold">
                                      {
                                        CLAN_DOCTRINES[
                                          currentClan.doctrine || 'vanguard'
                                        ].bonusSummary
                                      }
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1">
                                    {(
                                      Object.keys(CLAN_DOCTRINES) as ClanDoctrineId[]
                                    ).map((docId) => {
                                      const doc = CLAN_DOCTRINES[docId];
                                      const isAct =
                                        (currentClan.doctrine || 'vanguard') === docId;
                                      return (
                                        <button
                                          key={docId}
                                          onClick={() =>
                                            updateCurrentClanDoctrine(
                                              currentClan.faction ||
                                                hero.faction ||
                                                'alliance',
                                              docId,
                                              currentClan.crestId || 'crest_crimson'
                                            )
                                          }
                                          className={`py-1 px-1.5 rounded-lg border text-[9.5px] font-extrabold cursor-pointer truncate ${
                                            isAct
                                              ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                                              : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                                          }`}
                                        >
                                          {doc.name.replace('Доктрина ', '')}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {showCreateClanForm && (
                                <div className="p-2.5 rounded-xl bg-zinc-950/95 border border-amber-500/50 space-y-2">
                                  <div className="text-[10.5px] font-extrabold text-amber-300 uppercase">
                                    ⚒️ Кузница Основания Нового Клана
                                  </div>

                                  {/* Name, Tag, Motto */}
                                  <div className="grid grid-cols-3 gap-1.5">
                                    <input
                                      type="text"
                                      value={newClanName}
                                      onChange={(e) => setNewClanName(e.target.value)}
                                      placeholder="Название Ордена"
                                      className="col-span-2 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
                                    />
                                    <input
                                      type="text"
                                      value={newClanTag}
                                      onChange={(e) =>
                                        setNewClanTag(e.target.value.toUpperCase())
                                      }
                                      placeholder="ТЕГ"
                                      maxLength={4}
                                      className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-amber-300 font-mono-num font-bold"
                                    />
                                  </div>

                                  <input
                                    type="text"
                                    value={newClanMotto}
                                    onChange={(e) => setNewClanMotto(e.target.value)}
                                    placeholder="Девиз Ордена..."
                                    className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-200"
                                  />

                                  {/* Faction Allegiance Choice (Alliance vs Dark) */}
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {(['alliance', 'dark'] as FactionId[]).map((fid) => {
                                      const f = FACTIONS[fid];
                                      const isSel = newClanFaction === fid;
                                      return (
                                        <button
                                          key={fid}
                                          type="button"
                                          onClick={() => setNewClanFaction(fid)}
                                          className={`p-1.5 rounded-xl border text-left cursor-pointer flex items-center gap-1.5 ${
                                            isSel
                                              ? fid === 'alliance'
                                                ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                                                : 'border-purple-400 bg-purple-950/60 text-purple-200'
                                              : 'border-zinc-800 bg-zinc-900/80 text-zinc-400'
                                          }`}
                                        >
                                          <FactionEmblemGraphic faction={fid} size="sm" />
                                          <div className="min-w-0">
                                            <div className="text-[10px] font-extrabold truncate">
                                              {f.shortName}
                                            </div>
                                            <div className="text-[8.5px] opacity-80 truncate">
                                              {fid === 'alliance'
                                                ? '+12% Броня/HP · Эгида'
                                                : '+14% Урон/Крит · Вампиризм'}
                                            </div>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {/* 6 Heraldic Crests Selector */}
                                  <div>
                                    <div className="text-[9.5px] text-zinc-400 font-bold mb-1">
                                      Выберите Герб и Знамя Ордена:
                                    </div>
                                    <div className="grid grid-cols-6 gap-1">
                                      {CLAN_CRESTS.map((cr) => {
                                        const isSel = newClanCrestId === cr.id;
                                        return (
                                          <button
                                            key={cr.id}
                                            type="button"
                                            onClick={() => setNewClanCrestId(cr.id)}
                                            title={cr.name}
                                            className={`p-1 rounded-xl border flex flex-col items-center cursor-pointer ${
                                              isSel
                                                ? 'border-amber-400 bg-amber-950/60 scale-105'
                                                : 'border-zinc-800 bg-zinc-900/70 opacity-75 hover:opacity-100'
                                            }`}
                                          >
                                            <ClanCrestGraphic
                                              crestId={cr.id}
                                              bannerColor={cr.accentHex}
                                              size="sm"
                                            />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* 3 Clan Doctrines Selector */}
                                  <div className="grid grid-cols-3 gap-1">
                                    {(
                                      Object.keys(CLAN_DOCTRINES) as ClanDoctrineId[]
                                    ).map((docId) => {
                                      const doc = CLAN_DOCTRINES[docId];
                                      const isSel = newClanDoctrine === docId;
                                      return (
                                        <button
                                          key={docId}
                                          type="button"
                                          onClick={() => setNewClanDoctrine(docId)}
                                          className={`p-1.5 rounded-xl border text-left cursor-pointer ${
                                            isSel
                                              ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                                              : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                                          }`}
                                        >
                                          <div className="text-[9.5px] font-extrabold truncate">
                                            {doc.name.replace('Доктрина ', '')}
                                          </div>
                                          <div className="text-[8.5px] text-emerald-300 truncate">
                                            {doc.bonusSummary}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <button
                                    onClick={async () => {
                                      if (!newClanName.trim() || !newClanTag.trim()) {
                                        showToast('Введите название и тег ордена!', 'error');
                                        return;
                                      }
                                      const createCost = fairPlayMode ? 10000 : 0;
                                      if (hero.gold < createCost) {
                                        showToast(
                                          'Для основания Ордена требуется 10,000 💰 Золота!',
                                          'error'
                                        );
                                        return;
                                      }
                                      soundEngine.play('win');
                                      const crestObj =
                                        CLAN_CRESTS.find((c) => c.id === newClanCrestId) ||
                                        CLAN_CRESTS[0];
                                      try {
                                        const res = await fetch('/api/clan/create', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({
                                            name: newClanName.trim(),
                                            tag: newClanTag.trim().toUpperCase(),
                                            motto: newClanMotto,
                                            faction: newClanFaction,
                                            doctrine: newClanDoctrine,
                                            crestId: newClanCrestId,
                                            bannerColor: crestObj.accentHex,
                                            initialBossId: newClanInitialBossId,
                                            player: {
                                              id: hero.id,
                                              name: hero.name,
                                              cls: hero.baseClass,
                                              level: hero.level,
                                            },
                                          }),
                                        });
                                        const data = await res.json();
                                        if (data.status === 'ok' && data.clan) {
                                          setClansList(data.clans);
                                          setHero((prev) => ({
                                            ...prev,
                                            gold: prev.gold - createCost,
                                            clanId: data.clan.id,
                                            faction: newClanFaction,
                                          }));
                                          setShowCreateClanForm(false);
                                          showToast(
                                            `Орден «${data.clan.name}» [${data.clan.tag}] (${FACTIONS[newClanFaction].shortName}) основан!`,
                                            'success'
                                          );
                                        }
                                      } catch {
                                        // Ignore
                                      }
                                    }}
                                    className="w-full py-1.5 rounded-lg aaa-btn-gold text-xs font-extrabold cursor-pointer"
                                  >
                                    {fairPlayMode
                                      ? '👑 Основать Орден (💰 10,000)'
                                      : '👑 Основать Орден (Бесплатно в Тесте)'}
                                  </button>
                                </div>
                              )}

                              <div className="space-y-1 max-h-36 overflow-y-auto">
                                {clansList.map((cl) => {
                                  const isMember = cl.id === currentClan.id;
                                  const clFaction = cl.faction || 'alliance';
                                  return (
                                    <div
                                      key={cl.id}
                                      className="p-2 rounded-xl bg-zinc-950/85 border border-zinc-800 flex items-center justify-between gap-2"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <ClanCrestGraphic
                                          clanId={cl.id}
                                          crestId={cl.crestId}
                                          bannerColor={cl.bannerColor}
                                          size="sm"
                                        />
                                        <div className="truncate">
                                          <div className="text-xs font-bold text-zinc-100 truncate flex items-center gap-1">
                                            <span>{cl.name}</span>
                                            <span className="text-amber-400 font-mono-num">
                                              [{cl.tag}] Ур.{cl.level}
                                            </span>
                                            <span className="text-[9px] text-zinc-300">
                                              {clFaction === 'alliance' ? '☀️' : '🩸'}
                                            </span>
                                          </div>
                                          <div className="text-[10px] text-zinc-400 font-mono-num truncate">
                                            {
                                              CLAN_DOCTRINES[cl.doctrine || 'vanguard']
                                                .subtitle
                                            }{' '}
                                            · Босс: {(cl.activeBoss.hp / 1000).toFixed(0)}K HP ·{' '}
                                            {cl.members.length}/30
                                          </div>
                                        </div>
                                      </div>
                                      <button
                                        disabled={isMember}
                                        onClick={async () => {
                                          soundEngine.play('click');
                                          try {
                                            const res = await fetch('/api/clan/join', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({
                                                clanId: cl.id,
                                                player: {
                                                  id: hero.id,
                                                  name: hero.name,
                                                  cls: hero.baseClass,
                                                  level: hero.level,
                                                },
                                              }),
                                            });
                                            const data = await res.json();
                                            if (data.status === 'ok' && Array.isArray(data.clans)) {
                                              setClansList(data.clans);
                                              setHero((prev) => ({
                                                ...prev,
                                                clanId: cl.id,
                                                faction: cl.faction || prev.faction,
                                              }));
                                              showToast(
                                                `Вы вступили в «${cl.name}» (${
                                                  FACTIONS[cl.faction || 'alliance'].shortName
                                                })!`,
                                                'success'
                                              );
                                            }
                                          } catch {
                                            // Ignore
                                          }
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer shrink-0 ${
                                          isMember
                                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                                            : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                                        }`}
                                      >
                                        {isMember ? '✔ Ваш' : 'Вступить'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Right on Tablet: Live Clan Siege Chronicle & Order Chat */}
                          <div className="md:col-span-6 p-3 rounded-2xl aaa-gilded-frame space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-display text-xs font-extrabold text-amber-300 uppercase">
                                📜 Хроника Осады и Чат Ордена
                              </div>
                              <button
                                onClick={() => {
                                  soundEngine.play('click');
                                  setShowClanChatDrawer(true);
                                  setChatUnreadCount(0);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[10px] font-extrabold text-amber-200 hover:bg-amber-500/30 cursor-pointer flex items-center gap-1"
                              >
                                <MessageSquare className="w-3 h-3 text-amber-400" />
                                <span>Развернуть LIVE-Чат</span>
                              </button>
                            </div>
                            <div className="h-44 overflow-y-auto rounded-xl bg-zinc-950/90 border border-zinc-800 p-2 space-y-1.5 text-xs">
                              {currentClan.chronicles.map((ch) => (
                                <div
                                  key={ch.id}
                                  className={`p-1.5 rounded-lg border text-[11px] ${
                                    ch.type === 'boss'
                                      ? 'bg-rose-950/35 border-rose-500/35 text-rose-200'
                                      : ch.type === 'donate'
                                      ? 'bg-amber-950/35 border-amber-500/35 text-amber-200'
                                      : ch.type === 'system'
                                      ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                                      : 'bg-zinc-900/90 border-zinc-800 text-zinc-200'
                                  }`}
                                >
                                  <span className="font-bold text-amber-300">{ch.author}: </span>
                                  <span>{ch.text}</span>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={clanChatInput}
                                onChange={(e) => setClanChatInput(e.target.value)}
                                placeholder="Написать соратникам..."
                                className="flex-1 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100"
                              />
                              <button
                                onClick={async () => {
                                  if (!clanChatInput.trim()) return;
                                  soundEngine.play('click');
                                  const msg = clanChatInput.trim();
                                  setClanChatInput('');
                                  try {
                                    const res = await fetch('/api/clan/chat', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        clanId: currentClan.id,
                                        author: hero.name,
                                        text: msg,
                                      }),
                                    });
                                    const data = await res.json();
                                    if (data.status === 'ok' && Array.isArray(data.clans)) {
                                      setClansList(data.clans);
                                    }
                                  } catch {
                                    // Ignore
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl aaa-btn-gold text-xs font-extrabold cursor-pointer"
                              >
                                Отправить
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: CLAN ARMORY SHOP (Responsive 2-Col Grid with High-Res Artwork) */}
                      {clanTab === 'armory' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {CLAN_ARMORY_ITEMS.map((arm) => (
                            <div
                              key={arm.id}
                              className="p-2.5 rounded-2xl aaa-gilded-frame flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <ArmoryArtGraphic artKey={arm.id} />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-extrabold text-amber-200 truncate">
                                      {arm.name}
                                    </span>
                                    <span className="px-1 py-0.2 rounded bg-rose-950 border border-rose-500/40 text-[8px] font-bold text-rose-200 shrink-0">
                                      {arm.badge}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-zinc-300 line-clamp-1 mt-0.5">
                                    {arm.desc}
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  if ((hero.clanSeals || 0) < arm.costSeals) {
                                    showToast(
                                      `Недостаточно Печатей Чести (нужно ${arm.costSeals} 🎖️)!`,
                                      'error'
                                    );
                                    return;
                                  }
                                  soundEngine.play('coins');
                                  if (arm.rewardType === 'relic_gear') {
                                    if (hero.inventory.length >= bagCap) {
                                      showToast(`Освободите или расширьте сумку (${bagCap}/${bagCap})!`, 'error');
                                      return;
                                    }
                                    const templates = [
                                      'base_sword',
                                      'base_greatsword',
                                      'base_bow',
                                      'base_chest',
                                      'base_shield',
                                      'base_head',
                                      'base_amulet',
                                      'base_ring',
                                    ].filter((id) => {
                                      const it = INITIAL_ITEMS_DB[id];
                                      return (
                                        it &&
                                        (!it.allowedClasses ||
                                          it.allowedClasses.includes(hero.baseClass))
                                      );
                                    });
                                    const tpl =
                                      templates[Math.floor(Math.random() * templates.length)];
                                    const relic = createDynamicItem(
                                      tpl,
                                      hero.level + 2,
                                      'relic',
                                      true,
                                      true
                                    );
                                    setHero((prev) => ({
                                      ...prev,
                                      clanSeals: (prev.clanSeals || 0) - arm.costSeals,
                                      inventory: [...prev.inventory, relic.id],
                                    }));
                                    showToast(
                                      `Выкована Реликвия Ордена: ${relic.name}!`,
                                      'success'
                                    );
                                  } else if (arm.rewardType === 'forge_pity') {
                                    setHero((prev) => ({
                                      ...prev,
                                      clanSeals: (prev.clanSeals || 0) - arm.costSeals,
                                      forgePity: Math.min(100, (prev.forgePity || 0) + 50),
                                    }));
                                    showToast(
                                      'Гарант Мастера Кузни повышен на +50% Pity!',
                                      'success'
                                    );
                                  } else if (arm.rewardType === 'raid_tickets') {
                                    setHero((prev) => ({
                                      ...prev,
                                      clanSeals: (prev.clanSeals || 0) - arm.costSeals,
                                      tickets: prev.tickets + 3,
                                    }));
                                    showToast(
                                      'Получено +3 🎟️ Королевских Билета Рейда!',
                                      'success'
                                    );
                                  } else if (arm.rewardType === 'gem_chest') {
                                    setHero((prev) => ({
                                      ...prev,
                                      clanSeals: (prev.clanSeals || 0) - arm.costSeals,
                                      gems: prev.gems + 15,
                                      gold: prev.gold + 15000,
                                    }));
                                    showToast(
                                      'Получено +15 💎 Алмазов и +15,000 💰 Золота!',
                                      'success'
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl aaa-btn-gold text-xs font-extrabold font-mono-num shrink-0 cursor-pointer"
                              >
                                🎖️ {arm.costSeals}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* TAB 4: ALLIES & BENCHMARK ANALYSIS */}
                      {clanTab === 'analysis' && (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                          <div className="md:col-span-7 p-3 rounded-2xl aaa-gilded-frame space-y-2">
                            <div className="font-display text-xs font-extrabold text-amber-300 uppercase">
                              📊 Кооп-Механики Осады Клана
                            </div>
                            <div className="space-y-1.5">
                              {CLAN_BENCHMARK_ANALYSIS.map((b, i) => (
                                <div
                                  key={i}
                                  className="p-2 rounded-xl bg-zinc-950/90 border border-amber-500/30 space-y-0.5"
                                >
                                  <div className="text-[11px] font-extrabold text-amber-300">
                                    {i + 1}. {b.game} —{' '}
                                    <span className="text-emerald-300">{b.borrowedMechanic}</span>
                                  </div>
                                  <div className="text-[10px] text-zinc-300">
                                    {b.implementation}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="md:col-span-5 p-3 rounded-2xl aaa-gilded-frame text-center space-y-2">
                            <div className="text-xs font-bold text-pink-400 uppercase">
                              🤝 Призвать Друга из Telegram
                            </div>
                            <p className="text-[11px] text-zinc-300">
                              За каждого соратника: <b>+5 💎 Алмазов</b>, <b>+2,500 💰 Золота</b> и{' '}
                              <b>+25 🎖️ Печатей Чести</b>.
                            </p>
                            <div className="grid grid-cols-1 gap-1.5 pt-1">
                              <button
                                onClick={() => {
                                  const refUrl = `https://t.me/arena_legends_bot?start=clan_${
                                    currentClan?.tag || 'DAWN'
                                  }_${hero.id}`;
                                  navigator.clipboard?.writeText(refUrl);
                                  showToast(
                                    'Клановая пригласительная ссылка скопирована!',
                                    'success'
                                  );
                                }}
                                className="py-2 px-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold cursor-pointer"
                              >
                                Скопировать Инвайт в Орден 🤝
                              </button>
                              <button
                                onClick={() => {
                                  const shareText = encodeURIComponent(
                                    `Вступай в наш орден «${
                                      currentClan?.name || 'Орден Багрового Заката'
                                    }» и помоги добить Кланового Босса!`
                                  );
                                  const refUrl = encodeURIComponent(
                                    `https://t.me/arena_legends_bot?start=clan_${hero.id}`
                                  );
                                  const tgShare = `https://t.me/share/url?url=${refUrl}&text=${shareText}`;
                                  if (window.Telegram?.WebApp?.openTelegramLink) {
                                    window.Telegram.WebApp.openTelegramLink(tgShare);
                                  } else {
                                    navigator.clipboard?.writeText(
                                      `https://t.me/arena_legends_bot?start=clan_${hero.id}`
                                    );
                                    showToast(
                                      'Ссылка приглашения в Орден скопирована!',
                                      'info'
                                    );
                                  }
                                }}
                                className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-bold cursor-pointer"
                              >
                                Отправить в Telegram ✈️
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  </div>
                </div>

                {/* SINGLE-ROW FLUID BOTTOM NAVIGATION BAR (All 11 Screens, Safe-Area Adapted for All Smartphones) */}
                <div className="px-1.5 pt-1 pb-safe-nav bg-zinc-950/95 border-t border-zinc-800/90 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar shrink-0 snap-x">
                  {navItems.map((nav) => {
                    const isActive = currentScreen === nav.id;
                    return (
                      <button
                        key={nav.id}
                        onClick={() => {
                          soundEngine.play('click');
                          setCurrentScreen(nav.id);
                        }}
                        className={`py-1.5 px-1.5 sm:px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold transition-all duration-150 cursor-pointer shrink-0 min-w-[45px] sm:min-w-[64px] snap-start active:scale-95 ${
                          isActive
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.2)] -translate-y-0.5'
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/70 border border-transparent'
                        }`}
                      >
                        {nav.icon}
                        <span className="truncate max-w-full leading-none">{nav.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: PROJECT INSPECTOR, SANDBOX CHEATS & TELEGRAM EXPORT BUTTON */}
            {viewLayout === 'split' && (
              <div className="lg:col-span-7 xl:col-span-7 space-y-6 animate-screen-transition">
                {/* Official Art & Live Telemetry Card */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5 min-h-[190px]">
                    <img
                      src={COVER_ART_URL}
                      alt="Arena of Legends Cover"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-emerald-400 font-semibold">
                        Готово к запуску в Telegram Mini Apps
                      </div>
                      <h2 className="font-display text-lg font-bold text-zinc-100 mt-1">
                        Что было проверено и исправлено
                      </h2>
                      <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
                        Устранен синтаксический сбой в <code className="text-amber-300">calcDmg()</code>,
                        исправлена ошибка, из-за которой таланты Берсерка ломали собственную броню
                        вместо брони врага, добавлен рост комбо, дописаны все недостающие функции (
                        <code className="text-amber-300">fleeCombat</code>,{' '}
                        <code className="text-amber-300">switchRatingTab</code>,{' '}
                        <code className="text-amber-300">friends</code>) и хендлеры оплаты Telegram
                        Stars в <code className="text-amber-300">bot.py</code>.
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                      <span className="text-xs text-zinc-400 font-mono-num">
                        Бэкенд синхронизирован: /api/save · /api/leaderboard
                      </span>
                      <button
                        onClick={() => setViewLayout('architecture')}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Скачать файлы для Telegram ➔
                      </button>
                    </div>
                  </div>
                </div>

                {/* Developer Sandbox Panel (Locked when Fair Play Mode is ON) */}
                <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                      <Wrench className="w-4 h-4" />
                      {fairPlayMode
                        ? '🛡️ Защита «Честная Игра» Активна (Анти-Чит)'
                        : 'Песочница Разработчика (Быстрый тест контента)'}
                    </div>
                    <button
                      onClick={() => setFairPlayMode(!fairPlayMode)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        fairPlayMode
                          ? 'bg-emerald-950 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-950 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {fairPlayMode ? 'Разблокировать Песочницу' : 'Включить Честную Игру'}
                    </button>
                  </div>

                  {fairPlayMode ? (
                    <div className="p-3.5 rounded-xl bg-zinc-950/90 border border-emerald-500/30 text-xs text-zinc-300 space-y-1.5">
                      <div className="font-bold text-emerald-400">
                        ✔ Все эксплойты и чит-кнопки отключены для честного соревновательного прогресса:
                      </div>
                      <ul className="list-disc list-inside text-[11px] text-zinc-400 space-y-0.5">
                        <li>Ограничение зелий и свитков: максимум 1 расходник за боевой ход</li>
                        <li>Защита Осады Клана: награда выдается только за реальный нанесенный урон в бою</li>
                        <li>Сбалансирован Яд Тени (s1c/s2c/s3c) на 2.5M HP Боссах Клана и активированы все 60 талантов</li>
                        <li>Авто-снятие классовых вещей при смене класса в Академии Классов</li>
                      </ul>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <button
                        onClick={() => {
                          soundEngine.play('coins');
                          setHero((prev) => ({
                            ...prev,
                            gold: prev.gold + 10000,
                            gems: prev.gems + 25,
                            tickets: 3,
                          }));
                          showToast('+10,000 Золота, +25 Алмазов и 3 Билета Рейда!', 'success');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-amber-300 cursor-pointer text-left"
                      >
                        💰 +10 000 Золота & 25 💎
                      </button>

                      <button
                        onClick={() => {
                          soundEngine.play('skill');
                          setHero((prev) => ({
                            ...prev,
                            level: Math.min(100, prev.level + 20),
                            unspentPoints: prev.unspentPoints + 20,
                            hp: computed.hp,
                          }));
                          showToast(
                            'Герой получил +20 Уровней (открыт новый тир Талантов)!',
                            'success'
                          );
                        }}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 cursor-pointer text-left"
                      >
                        ⬆️ +20 Уровней Героя
                      </button>

                      <button
                        onClick={grantSandboxLoot}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-rose-400 cursor-pointer text-left"
                      >
                        🗡️ Выдать Реликвию в Сумку
                      </button>

                      <button
                        onClick={() => {
                          setHero((prev) => ({
                            ...prev,
                            floor: 10,
                            maxFloor: Math.max(prev.maxFloor, 10),
                          }));
                          setCurrentScreen('PVE');
                          initPveCombat(10);
                        }}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-purple-300 cursor-pointer text-left"
                      >
                        👑 Этаж 10: Мега-Босс + Алтарь
                      </button>

                      <button
                        onClick={() => {
                          soundEngine.play('skill');
                          setHero((prev) => ({
                            ...prev,
                            hp: computed.hp,
                            deathDebuffEnd: 0,
                          }));
                          setZoneHealth({ head: 3, chest: 3, legs: 3 });
                          showToast('Здоровье и броня всех зон полностью восстановлены!', 'success');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-sky-300 cursor-pointer text-left"
                      >
                        ❤️ Полное Исцеление + Ремонт
                      </button>

                      <button
                        onClick={() => setViewLayout('architecture')}
                        className="py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-amber-500/40 text-xs font-semibold text-amber-300 cursor-pointer text-left"
                      >
                        📂 Отчет об Ошибках и Код
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Jump Screen Directory */}
                <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-3">
                  <div className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Навигатор по 11 экранам проекта (index.html)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      {
                        id: 'hero' as ScreenId,
                        title: '01. Лагерь Героя',
                        sub: '9 слотов экипировки, резиновая сумка до 35 мест, сравнение статов',
                      },
                      {
                        id: 'talents' as ScreenId,
                        title: '02. Дерево Талантов',
                        sub: '5 тиров (Ур. 20–100) по 3 перка',
                      },
                      {
                        id: 'PVE' as ScreenId,
                        title: '03. Башня (PvE Бой)',
                        sub: 'Удары/блоки по 3 зонам, прочность брони',
                      },
                      {
                        id: 'boss' as ScreenId,
                        title: '04. Мировые Боссы',
                        sub: 'Голем, Архилич, Дракон (сетовый дроп)',
                      },
                      {
                        id: 'arena' as ScreenId,
                        title: '05. Колизей Вечности',
                        sub: 'PvP против фантомов других игроков',
                      },
                      {
                        id: 'blacksmith' as ScreenId,
                        title: '06. Кузница',
                        sub: 'Закалка предметов до +20 уровня',
                      },
                      {
                        id: 'shop' as ScreenId,
                        title: '07. Лавка Торговца',
                        sub: 'Зелья, свитки и Telegram Stars (XTR)',
                      },
                      {
                        id: 'classes' as ScreenId,
                        title: '08. Академия Классов',
                        sub: 'Рыцарь, Берсерк, Тень, Следопыт',
                      },
                      {
                        id: 'rating' as ScreenId,
                        title: '09. Зал Славы',
                        sub: 'Пьедестал Топ-3 + сортировка по 3 вкладкам',
                      },
                    ].map((card) => (
                      <button
                        key={card.id}
                        onClick={() => {
                          soundEngine.play('click');
                          setCurrentScreen(card.id);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          currentScreen === card.id
                            ? 'border-amber-400 bg-amber-950/30'
                            : 'border-zinc-800 bg-zinc-950/70 hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-xs font-bold text-zinc-100">{card.title}</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                          {card.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODAL 1: ITEM INSPECT & SIDE-BY-SIDE COMPARISON MODAL */}
      {inspectInvIndex !== null &&
        hero.inventory[inspectInvIndex] &&
        itemsDb[hero.inventory[inspectInvIndex]] && (
          <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-modal-backdrop">
            {(() => {
              const item = itemsDb[hero.inventory[inspectInvIndex]];
              const rStyle = RARITY_COLORS[item.rarity];
              const sellPrice = Math.floor(item.price * 0.5);
              const cmp =
                item.type !== 'consumable' ? getComparedEquippedItem(item) : null;
              const eqItem = cmp?.equipped || null;
              const eqRStyle = eqItem ? RARITY_COLORS[eqItem.rarity] : null;
              const itemPower = scoreItemPower(item);
              const eqPower = scoreItemPower(eqItem);
              const powerDelta = itemPower - eqPower;

              const STAT_COMPARE_KEYS: {
                key: keyof ItemStats;
                label: string;
                suffix?: string;
              }[] = [
                { key: 'atk', label: 'Атака' },
                { key: 'armor', label: 'Броня' },
                { key: 'str', label: 'СИЛ' },
                { key: 'agi', label: 'ЛОВ' },
                { key: 'end', label: 'ВЫН' },
                { key: 'mst', label: 'МСТ' },
                { key: 'luk', label: 'УДЧ' },
                { key: 'critChance', label: 'Крит', suffix: '%' },
                { key: 'critDmg', label: 'Крит Урон', suffix: '%' },
                { key: 'dodgeChance', label: 'Уворот', suffix: '%' },
                { key: 'blockChance', label: 'Блок', suffix: '%' },
                { key: 'armorPen', label: 'Пробив', suffix: '%' },
                { key: 'lifesteal', label: 'Вампиризм', suffix: '%' },
                { key: 'counter', label: 'Контратака', suffix: '%' },
                { key: 'thorns', label: 'Шипы', suffix: '%' },
              ];

              const statDeltas =
                item.type !== 'consumable'
                  ? STAT_COMPARE_KEYS.map((sk) => {
                      const newVal = Number(item.stats[sk.key] || 0);
                      const oldVal = Number(eqItem?.stats[sk.key] || 0);
                      const diff = newVal - oldVal;
                      return { ...sk, newVal, oldVal, diff };
                    }).filter((d) => d.newVal !== 0 || d.oldVal !== 0)
                  : [];

              return (
                <div className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-zinc-900/98 p-4 sm:p-5 space-y-3.5 shadow-2xl animate-modal-card">
                  {/* Top Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                    <div className="text-left">
                      <div className="font-display text-sm sm:text-base font-extrabold text-amber-400">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {rStyle.label} · Тир{' '}
                        <b className="text-amber-300">{item.gearLvl || 1}</b> · Закалка{' '}
                        <b className="text-emerald-400">+{item.lvl}</b>
                        {cmp && (
                          <span>
                            {' '}
                            · Слот: <b className="text-zinc-200">{cmp.slotLabel}</b>
                          </span>
                        )}
                      </div>
                    </div>
                    {item.type !== 'consumable' && (
                      <div
                        className={`px-2.5 py-1 rounded-xl border text-xs font-mono-num font-extrabold shrink-0 ${
                          powerDelta > 0
                            ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300'
                            : powerDelta < 0
                            ? 'bg-rose-950/90 border-rose-500/50 text-rose-300'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        {powerDelta > 0
                          ? `▲ +${powerDelta} ⚡ Мощь`
                          : powerDelta < 0
                          ? `▼ ${powerDelta} ⚡ Мощь`
                          : '═ Равная мощь'}
                      </div>
                    )}
                  </div>

                  {/* Side-by-Side Comparison Cards for Equipment OR Single Card for Consumable */}
                  {item.type !== 'consumable' ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5 text-left">
                        {/* Left: Inspected Bag Item */}
                        <div
                          className={`p-2.5 rounded-xl border ${rStyle.border} bg-zinc-950/90 space-y-1.5`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                              🎒 В сумке
                            </span>
                            <span className="text-[10px] font-mono-num font-bold text-amber-300">
                              ⚡ {itemPower}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${rStyle.border} ${rStyle.bg}`}
                            >
                              <ItemIconGraphic item={item} size="sm" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-zinc-100 truncate">
                                {item.name}
                              </div>
                              <div className="text-[10px] text-zinc-400">
                                Т{item.gearLvl || 1} · +{item.lvl} · {rStyle.label}
                              </div>
                            </div>
                          </div>
                          <div className="pt-1 border-t border-zinc-800/80 space-y-0.5 text-[11px]">
                            {formatStatsList(item.stats).map((s, idx) => (
                              <div
                                key={idx}
                                className={s.color || 'text-zinc-200 font-medium'}
                              >
                                • {s.label}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Right: Currently Equipped Item in that Slot */}
                        <div
                          className={`p-2.5 rounded-xl border ${
                            eqRStyle ? eqRStyle.border : 'border-zinc-800'
                          } bg-zinc-950/65 space-y-1.5`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                              🛡️ Надето сейчас
                            </span>
                            <span className="text-[10px] font-mono-num font-bold text-zinc-400">
                              ⚡ {eqPower}
                            </span>
                          </div>
                          {eqItem && eqRStyle ? (
                            <>
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${eqRStyle.border} ${eqRStyle.bg}`}
                                >
                                  <ItemIconGraphic item={eqItem} size="sm" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-zinc-200 truncate">
                                    {eqItem.name}
                                  </div>
                                  <div className="text-[10px] text-zinc-400">
                                    Т{eqItem.gearLvl || 1} · +{eqItem.lvl} · {eqRStyle.label}
                                  </div>
                                </div>
                              </div>
                              <div className="pt-1 border-t border-zinc-800/80 space-y-0.5 text-[11px]">
                                {formatStatsList(eqItem.stats).map((s, idx) => (
                                  <div
                                    key={idx}
                                    className="text-zinc-400 font-medium"
                                  >
                                    • {s.label}
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <div className="h-24 flex flex-col items-center justify-center text-center text-[11px] text-zinc-500">
                              <div>Слот «{cmp?.slotLabel}» пуст</div>
                              <div className="text-[10px] text-emerald-400 mt-0.5">
                                Любая вещь даст чистый прирост!
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Stat Difference Summary Strip */}
                      <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-left space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          ⚖️ Сравнение характеристик при экипировке:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {statDeltas.map((d) => (
                            <span
                              key={d.key}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-mono-num font-bold border ${
                                d.diff > 0
                                  ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                                  : d.diff < 0
                                  ? 'bg-rose-950/80 border-rose-500/40 text-rose-300'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                              }`}
                            >
                              {d.label}: {d.diff > 0 ? `+${d.diff}` : d.diff}
                              {d.suffix || ''}
                            </span>
                          ))}
                        </div>
                        {item.setId && SETS_DB[item.setId] && (
                          <div className="pt-1.5 mt-1 border-t border-zinc-800/80 text-[10px]">
                            <span className="font-bold text-amber-400">
                              Сет {SETS_DB[item.setId].name} (
                              {computed.setCounts[item.setId] || 0}/4):
                            </span>{' '}
                            <span className="text-zinc-400">
                              [2] {SETS_DB[item.setId].p2} · [4] {SETS_DB[item.setId].p4}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 text-center">
                      <div
                        className={`w-20 h-20 mx-auto rounded-2xl border-2 flex items-center justify-center ${rStyle.border} ${rStyle.bg} ${rStyle.glow}`}
                      >
                        <ItemIconGraphic item={item} size="lg" />
                      </div>
                      <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300">
                        {item.desc || 'Боевой расходник для использования в сражениях.'}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    {item.type !== 'consumable' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            equipItem(inspectInvIndex);
                            setInspectInvIndex(null);
                          }}
                          className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs uppercase cursor-pointer"
                        >
                          ⚡ Надеть предмет
                        </button>
                        <button
                          onClick={() => {
                            soundEngine.play('click');
                            setForgeSelectedSlot(null);
                            setForgeSelectedIndex(inspectInvIndex);
                            setInspectInvIndex(null);
                            setCurrentScreen('blacksmith');
                          }}
                          className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 font-bold text-xs uppercase cursor-pointer"
                        >
                          ⚒️ Закалить в Кузне
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          soundEngine.play('coins');
                          setHero((prev) => {
                            const nextInv = [...prev.inventory];
                            nextInv.splice(inspectInvIndex, 1);
                            return {
                              ...prev,
                              gold: prev.gold + sellPrice,
                              inventory: nextInv,
                            };
                          });
                          setInspectInvIndex(null);
                          showToast(`Продано за ${sellPrice} золота`, 'info');
                        }}
                        className="py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
                      >
                        Продать (💰 {sellPrice})
                      </button>
                      <button
                        onClick={() => setInspectInvIndex(null)}
                        className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                      >
                        Закрыть
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      {/* MODAL 2: VICTORY & LOOT MODAL */}
      {victoryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop">
          <div className="w-full max-w-xs rounded-2xl border border-amber-500/50 bg-zinc-900 p-5 text-center space-y-4 shadow-2xl animate-modal-card">
            <div className="font-display text-lg font-extrabold text-amber-400">
              {victoryModal.title}
            </div>

            {victoryModal.droppedItem && (
              <div className="flex flex-col items-center space-y-2">
                <div
                  className={`w-20 h-20 rounded-2xl border-2 flex items-center justify-center ${
                    RARITY_COLORS[victoryModal.droppedItem.rarity].border
                  } ${RARITY_COLORS[victoryModal.droppedItem.rarity].bg} ${
                    RARITY_COLORS[victoryModal.droppedItem.rarity].glow
                  }`}
                >
                  <ItemIconGraphic item={victoryModal.droppedItem} size="lg" />
                </div>
                <div className="text-xs font-bold text-emerald-400">
                  Трофей: {victoryModal.droppedItem.name}
                </div>
              </div>
            )}

            <div className="text-xs text-zinc-200 font-medium leading-relaxed">
              {victoryModal.rewardsText}
            </div>

            <button
              onClick={() => {
                soundEngine.play('click');
                setVictoryModal(null);
                if (combatMode === 'pvp') {
                  setCombatMode('pve');
                  setCurrentScreen('arena');
                  initPveCombat(hero.floor);
                } else if (combatMode === 'raid') {
                  setCombatMode('pve');
                  setCurrentScreen('boss');
                  initPveCombat(hero.floor);
                } else {
                  initPveCombat(hero.floor);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs uppercase cursor-pointer"
            >
              Продолжить
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: BOSS EVENT ALTAR MODAL */}
      {bossEventModalId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop">
          {(() => {
            const ev =
              BOSS_EVENTS.find((e) => e.id === bossEventModalId) || BOSS_EVENTS[0];
            return (
              <div className="w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-center space-y-4 shadow-2xl animate-modal-card">
                <div className="flex justify-center">
                  <ArmoryArtGraphic artKey={ev.id} />
                </div>
                <div className="font-display text-base font-extrabold text-amber-400">
                  {ev.title}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{ev.desc}</p>
                <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-left text-xs space-y-1">
                  <div className="text-emerald-400 font-bold">🟢 {ev.buffText}</div>
                  <div className="text-rose-400 font-bold">🔴 {ev.debuffText}</div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      soundEngine.play('skill');
                      setHero((prev) => ({ ...prev, activeAltar: ev.id }));
                      setBossEventModalId(null);
                      showToast(`Принят контракт алтаря: ${ev.title}`, 'info');
                    }}
                    className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs cursor-pointer"
                  >
                    Принять
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.play('click');
                      setBossEventModalId(null);
                    }}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                  >
                    Отказаться
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL 4: PLAYER PROFILE MODAL (REAL PLAYER INSPECTION & DIRECT DUEL CHALLENGE) */}
      {inspectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop">
          <div className="w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-center space-y-4 shadow-2xl animate-modal-card">
            <img
              src={CLASS_AVATARS[inspectedProfile.cls]}
              alt={inspectedProfile.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl mx-auto object-cover border-2 border-amber-400"
            />
            <div>
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-base font-bold text-zinc-100">
                  {inspectedProfile.name}
                </span>
                {inspectedProfile.isOnline && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-[9px] font-bold text-emerald-300">
                    🟢 В сети
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">
                {CLASSES[inspectedProfile.cls]?.name || 'Рыцарь'} • Ур.{' '}
                {inspectedProfile.level}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Кубки</div>
                <div className="text-amber-400 font-bold mt-0.5">
                  🏆 {inspectedProfile.rating}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Макс. Этаж</div>
                <div className="text-emerald-400 font-bold mt-0.5">
                  🏰 {inspectedProfile.maxFloor}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Боев (PvE)</div>
                <div className="text-sky-400 font-bold mt-0.5">
                  ⚔️ {inspectedProfile.fights}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Золото</div>
                <div className="text-yellow-300 font-bold mt-0.5">
                  💰 {inspectedProfile.gold.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {inspectedProfile.id !== hero.id && (
                <button
                  onClick={() => startPvP(inspectedProfile.id)}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer shadow-lg"
                >
                  ⚔️ Вызвать на дуэль
                </button>
              )}
              <button
                onClick={() => setInspectedProfile(null)}
                className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
              >
                Закрыть Профиль
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UNIFIED SETTINGS & TELEGRAM CLOUD MENU MODAL (Declutters the Top Multi-Bar) */}
      {showSettingsMenuModal && (
        <div
          className="fixed inset-0 z-[185] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop"
          onClick={() => setShowSettingsMenuModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-amber-500/40 bg-zinc-950 p-4 space-y-3.5 shadow-2xl animate-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Меню Игры и Telegram Cloud
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    ID игрока: <span className="font-mono text-zinc-300">{hero.id}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowSettingsMenuModal(false)}
                className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Telegram CloudStorage Card */}
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-emerald-400" />
                  <span>Сервера Telegram CloudStorage</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9px] font-bold text-emerald-200">
                  {lastSyncedAt ? `Синхр. в ${lastSyncedAt}` : 'Авто-сохранение'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-snug">
                Все ваши вещи, алмазы и уровень героя хранятся напрямую в облаке Telegram.
              </p>
              <button
                onClick={() => {
                  setShowSettingsMenuModal(false);
                  setShowCloudSaveModal(true);
                }}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
              >
                ☁️ Управление Облаком и Код Переноса
              </button>
            </div>

            {/* Quick Toggles Grid */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const nextMuted = !sfxMuted;
                  setSfxMuted(nextMuted);
                  soundEngine.setMuted(nextMuted);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  sfxMuted
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                }`}
              >
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{sfxMuted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ'}</span>
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  Боевые эффекты и музыка
                </div>
              </button>

              <button
                onClick={togglePerfMode}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  perfMode === 'lite'
                    ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
                    : 'bg-zinc-900 border-amber-500/35 text-amber-200'
                }`}
              >
                <div className="text-xs font-extrabold">
                  {perfMode === 'lite' ? '⚡ ЭКО 60 FPS' : '✨ Графика УЛЬТРА'}
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  {perfMode === 'lite' ? 'Без нагрева телефона' : 'Все свечения активны'}
                </div>
              </button>

              <button
                onClick={() => {
                  setShowSettingsMenuModal(false);
                  setShowScreenHelp(true);
                }}
                className="p-2.5 rounded-xl border border-sky-500/40 bg-sky-950/30 text-sky-200 text-left cursor-pointer"
              >
                <div className="text-xs font-extrabold">❓ Подсказка экрана</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  Разбор кнопок ① ② ③
                </div>
              </button>

              <button
                onClick={() => {
                  setShowSettingsMenuModal(false);
                  setTutorialStep(0);
                  setShowTutorialModal(true);
                }}
                className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-950/30 text-amber-200 text-left cursor-pointer"
              >
                <div className="text-xs font-extrabold">📘 Обучение</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  Тактический гайд
                </div>
              </button>
            </div>

            {/* PWA Install */}
            <PWAInstallButton compact={false} />

            {/* View Mode & Deploy Architecture Switcher */}
            <div className="pt-2 border-t border-zinc-800 space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-zinc-400">
                Режим отображения и Сервер:
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => {
                    setViewLayout('mobile');
                    setShowSettingsMenuModal(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer border ${
                    viewLayout === 'mobile'
                      ? 'bg-amber-400 text-zinc-950 border-amber-300'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                  }`}
                >
                  📱 Игра
                </button>
                <button
                  onClick={() => {
                    setViewLayout('split');
                    setShowSettingsMenuModal(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer border ${
                    viewLayout === 'split'
                      ? 'bg-amber-400 text-zinc-950 border-amber-300'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                  }`}
                >
                  💻 Сплит
                </button>
                <button
                  onClick={() => {
                    setViewLayout('architecture');
                    setShowSettingsMenuModal(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer border ${
                    viewLayout === 'architecture'
                      ? 'bg-amber-400 text-zinc-950 border-amber-300'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                  }`}
                >
                  📂 Сервер/Бот
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CONFIRM DIALOG */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-backdrop">
          <div className="w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-center space-y-4 shadow-2xl animate-modal-card">
            <div className="font-display text-base font-bold text-rose-400">
              {confirmDialog.title}
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Подтвердить
              </button>
              <button
                onClick={() => setConfirmDialog(null)}
                className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: ORIGIN & ALLEGIANCE CEREMONY AT THE START OF THE GAME (FACTION + CLASS + CLAN CREATION/JOIN) */}
      {showOriginModal && (
        <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-modal-backdrop">
          <div className="w-full max-w-3xl rounded-2xl aaa-gilded-frame bg-zinc-950/98 p-3 sm:p-5 space-y-3 shadow-2xl my-auto animate-modal-card">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-amber-500/25 pb-2">
              <div>
                <div className="font-display text-sm sm:text-base font-extrabold text-amber-300 uppercase tracking-wider">
                  ⚔️ Ритуал Происхождения: Выбор Стороны, Класса и Ордена
                </div>
                <div className="text-[11px] text-zinc-300">
                  Определите присягу (Альянс Света или Тёмный Ковенант), стартовый класс и вступите в Орден или оснуйте свой Клан
                </div>
              </div>
              {hero.hasCompletedOrigin && (
                <button
                  onClick={() => setShowOriginModal(false)}
                  className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Step 1: Hero Name + Faction Allegiance (Alliance of Light vs Dark Covenant) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
              <div className="md:col-span-4 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between space-y-2">
                <div>
                  <label className="text-[10px] font-bold text-amber-300 uppercase">
                    1. Имя Вашего Героя
                  </label>
                  <input
                    type="text"
                    value={originName}
                    onChange={(e) => setOriginName(e.target.value)}
                    placeholder="Имя гладиатора..."
                    maxLength={18}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/40 text-xs font-bold text-amber-100"
                  />
                </div>
                <div className="p-2 rounded-xl bg-zinc-950/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-0.5">
                  <div className="font-extrabold text-emerald-300">
                    🎁 Стартовый Дар Присяги:
                  </div>
                  <div>• Полный комплект оружия и брони выбранного класса</div>
                  <div>• +2,500 💰 Золота и +50 🎖️ Печатей Чести</div>
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['alliance', 'dark'] as FactionId[]).map((fid) => {
                  const f = FACTIONS[fid];
                  const isSel = originFaction === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        setOriginFaction(fid);
                        setNewClanFaction(fid);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSel
                          ? fid === 'alliance'
                            ? 'border-amber-400 bg-gradient-to-br from-amber-950/70 via-zinc-900 to-zinc-950 shadow-[0_0_18px_rgba(245,158,11,0.3)]'
                            : 'border-purple-400 bg-gradient-to-br from-purple-950/75 via-zinc-900 to-zinc-950 shadow-[0_0_18px_rgba(168,85,247,0.3)]'
                          : 'border-zinc-800 bg-zinc-900/70 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <FactionEmblemGraphic faction={fid} size="md" />
                        <div className="min-w-0">
                          <div className="font-display text-xs font-extrabold text-amber-200 truncate">
                            {f.name}
                          </div>
                          <div className="text-[9.5px] text-zinc-300 truncate">
                            {f.title}
                          </div>
                        </div>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-zinc-800/80 space-y-0.5 text-[9.5px]">
                        <div className="font-extrabold text-emerald-300">
                          ⚡ {f.passiveTitle}
                        </div>
                        <div className="text-zinc-300 line-clamp-2">{f.passiveDesc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Choose Starting Class + View Faction Class Synergy */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-extrabold text-amber-300 uppercase">
                <span>2. Выберите Стартовый Класс и Боевую Специализацию Стороны</span>
                <span className="text-emerald-300">
                  {FACTIONS[originFaction].classSynergies[originClass].title}:{' '}
                  {FACTIONS[originFaction].classSynergies[originClass].bonusDesc}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(CLASSES) as ClassId[]).map((cId) => {
                  const cls = CLASSES[cId];
                  const isSel = originClass === cId;
                  const syn = FACTIONS[originFaction].classSynergies[cId];
                  return (
                    <button
                      key={cId}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        setOriginClass(cId);
                      }}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSel
                          ? 'border-amber-400 bg-amber-950/45 scale-[1.01]'
                          : 'border-zinc-800 bg-zinc-900/75 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={CLASS_AVATARS[cId]}
                          alt={cls.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-amber-500/40 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-xs font-extrabold text-zinc-100 truncate">
                            {cls.icon} {cls.name}
                          </div>
                          <div className="text-[9px] font-bold text-amber-300 truncate">
                            {syn.title}
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[9px] text-emerald-300 font-semibold leading-tight">
                        {syn.bonusDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Join Existing Clan or Found Your Own Clan */}
            <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-amber-500/30 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold text-amber-300 uppercase">
                  3. Орден и Кооп-Братство (Вступить или Основать Свой Клан)
                </span>
                <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded-lg border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setOriginClanMode('join')}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                      originClanMode === 'join'
                        ? 'aaa-btn-gold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    🏰 Вступить в Орден
                  </button>
                  <button
                    type="button"
                    onClick={() => setOriginClanMode('create')}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                      originClanMode === 'create'
                        ? 'aaa-btn-gold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    👑 Основать Свой Клан
                  </button>
                </div>
              </div>

              {originClanMode === 'join' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {clansList.map((cl) => {
                    const isSel = originSelectedClanId === cl.id;
                    const clFac = cl.faction || 'alliance';
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => {
                          soundEngine.play('click');
                          setOriginSelectedClanId(cl.id);
                        }}
                        className={`p-2 rounded-xl border text-left cursor-pointer flex items-center gap-2 ${
                          isSel
                            ? 'border-amber-400 bg-amber-950/50'
                            : 'border-zinc-800 bg-zinc-950/85 hover:border-zinc-700'
                        }`}
                      >
                        <ClanCrestGraphic
                          clanId={cl.id}
                          crestId={cl.crestId}
                          bannerColor={cl.bannerColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-zinc-100 truncate">
                            {cl.name} [{cl.tag}]
                          </div>
                          <div className="text-[9px] text-amber-300 truncate">
                            {clFac === 'alliance' ? '☀️ Альянс' : '🩸 Тьма'} · Ур.{cl.level} (
                            +{cl.level * 4}% статы)
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-5 grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={newClanName}
                      onChange={(e) => setNewClanName(e.target.value)}
                      placeholder="Название вашего Клана"
                      className="col-span-2 px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-zinc-100"
                    />
                    <input
                      type="text"
                      value={newClanTag}
                      onChange={(e) => setNewClanTag(e.target.value.toUpperCase())}
                      placeholder="ТЕГ"
                      maxLength={4}
                      className="px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-amber-300 font-mono-num font-bold"
                    />
                  </div>
                  <div className="md:col-span-4 flex items-center gap-1 justify-center">
                    {CLAN_CRESTS.map((cr) => (
                      <button
                        key={cr.id}
                        type="button"
                        onClick={() => setNewClanCrestId(cr.id)}
                        className={`p-0.5 rounded-lg border cursor-pointer ${
                          newClanCrestId === cr.id
                            ? 'border-amber-400 bg-amber-950/60 scale-105'
                            : 'border-zinc-800 opacity-70'
                        }`}
                      >
                        <ClanCrestGraphic
                          crestId={cr.id}
                          bannerColor={cr.accentHex}
                          size="sm"
                        />
                      </button>
                    ))}
                  </div>
                  <div className="md:col-span-3 grid grid-cols-3 gap-1">
                    {(Object.keys(CLAN_DOCTRINES) as ClanDoctrineId[]).map((dId) => (
                      <button
                        key={dId}
                        type="button"
                        onClick={() => setNewClanDoctrine(dId)}
                        className={`py-1 px-1 rounded-lg border text-[8.5px] font-extrabold cursor-pointer truncate ${
                          newClanDoctrine === dId
                            ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {CLAN_DOCTRINES[dId].name.replace('Доктрина ', '')}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Confirm Button */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="text-[10px] text-zinc-400">
                Выбрано:{' '}
                <b className="text-amber-200">{FACTIONS[originFaction].name}</b> · Класс{' '}
                <b className="text-emerald-300">{CLASSES[originClass].name}</b>
              </div>
              <button
                type="button"
                onClick={completeOriginCeremony}
                className="px-5 py-2.5 rounded-xl aaa-btn-gold text-xs font-extrabold uppercase tracking-wider cursor-pointer active:scale-95"
              >
                ⚔️ Принести Присягу и Начать Битву
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: INTERACTIVE STARTER TUTORIAL (4-STEP ONBOARDING WITH COMPLETION REWARD) */}
      {showTutorialModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-modal-backdrop">
          {(() => {
            const TUTORIAL_STEPS = [
              {
                step: 1,
                badge: 'ШАГ 1 ИЗ 4 • ТАКТИКА БОЯ',
                title: '⚔️ Зоны Удара, Блока и Раскол Брони (0/3)',
                desc: 'В каждом раунде выбирайте Зону Атаки и Зону Защиты (Голова, Торс или Ноги). Три точных попадания в одну зону раскалывают броню врага (0/3) и увеличивают весь входящий по ней урон на +20%!',
                bullets: [
                  '🎯 Телеграф Босса: когда босс готовит Сокрушающий Удар в конкретную зону, поставьте туда щит — вы заблокируете урон и проведете контратаку.',
                  '✨ Активный Навык Класса и Зелья: заряжаются по ходу схватки и помогают переломить исход битвы на высоких этажах Башни.',
                ],
                quickActionLabel: 'Перейти в Башню (PvE)',
                targetScreen: 'PVE' as ScreenId,
              },
              {
                step: 2,
                badge: 'ШАГ 2 ИЗ 4 • ЭКИПИРОВКА И КУЗНЯ',
                title: '🎒 Резиновая Сумка и Сравнение Предметов',
                desc: 'Ваша сумка адаптируется под экран и расширяется с 15 до 35 слотов кнопкой «+5 Слотов». Зеленая стрелка (▲) на предмете в сумке сразу показывает, что вещь сильнее надетой!',
                bullets: [
                  '⚖️ Сравнение бок о бок: нажмите на любой предмет в сумке, чтобы увидеть разницу Боевой Мощи (⚡) и точный прирост каждой характеристики.',
                  '⚒️ Кузница до +20: закаляйте экипировку с системой Гаранта Мастера (100% Pity), которая защищает от серии неудач.',
                ],
                quickActionLabel: 'Открыть Лагерь Героя',
                targetScreen: 'hero' as ScreenId,
              },
              {
                step: 3,
                badge: 'ШАГ 3 ИЗ 4 • ПРОКАЧКА И БАЛАНС',
                title: '🌟 Дерево Талантов, 4 Класса и 2 Стороны',
                desc: 'Каждые 20 уровней открывается новый тир рун мастерства (Ур. 20, 40, 60, 80, 100). Комбинируйте класс (Рыцарь, Берсерк, Тень, Следопыт) с присягой Альянсу Света или Тёмному Ковенанту.',
                bullets: [
                  '☀️ Альянс Света дает непробиваемые щиты, контратаки и святой урон по боссам.',
                  '🩸 Тёмный Ковенант усиливает критический урон, кровотечение, яд и вампиризм.',
                ],
                quickActionLabel: 'Открыть Дерево Талантов',
                targetScreen: 'talents' as ScreenId,
              },
              {
                step: 4,
                badge: 'ШАГ 4 ИЗ 4 • КЛАНЫ И СОБЫТИЯ',
                title: '🏰 Клановые Рейды, Доктрины и Мировые Разломы',
                desc: 'Сражайтесь плечом к плечу с соратниками Ордена против Архидемонов с общим пулом HP, активируйте Залп Авангарда и обменивайте Печати Чести (🎖️) на Реликвии.',
                bullets: [
                  '🌍 Мировые События (Кровавое Затмение, Солнечный Крестовый Поход, Шторм Бездны) дают дополнительные модификаторы в рейдах и PvE.',
                  '🎁 Завершите обучение сейчас, чтобы получить стартовый дар Ордена: +1,000 💰 Золота и +5 💎 Алмазов!',
                ],
                quickActionLabel: 'Открыть Цитадель Клана',
                targetScreen: 'friends' as ScreenId,
              },
            ];

            const current = TUTORIAL_STEPS[tutorialStep] || TUTORIAL_STEPS[0];

            const finishTutorial = (goToScreen?: ScreenId) => {
              soundEngine.play('win');
              const isFirstTime = !hero.hasCompletedTutorial;
              setHero((prev) => ({
                ...prev,
                hasCompletedTutorial: true,
                gold: isFirstTime ? prev.gold + 1000 : prev.gold,
                gems: isFirstTime ? prev.gems + 5 : prev.gems,
              }));
              setShowTutorialModal(false);
              if (goToScreen) {
                setCurrentScreen(goToScreen);
              }
              if (isFirstTime) {
                showToast(
                  'Обучение пройдено! Начислен стартовый бонус: +1,000 💰 и +5 💎!',
                  'success'
                );
              }
            };

            return (
              <div className="w-full max-w-lg rounded-2xl aaa-gilded-frame bg-zinc-950/98 p-4 sm:p-5 space-y-4 shadow-2xl animate-modal-card">
                {/* Progress Header */}
                <div className="flex items-center justify-between gap-2 border-b border-amber-500/25 pb-2.5">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      {current.badge}
                    </div>
                    <div className="font-display text-sm sm:text-base font-extrabold text-amber-300 mt-0.5">
                      {current.title}
                    </div>
                  </div>
                  <button
                    onClick={() => finishTutorial()}
                    className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-200 cursor-pointer shrink-0"
                    title="Закрыть обучение"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Step Indicators */}
                <div className="grid grid-cols-4 gap-1.5">
                  {TUTORIAL_STEPS.map((s, idx) => (
                    <button
                      key={s.step}
                      onClick={() => {
                        soundEngine.play('click');
                        setTutorialStep(idx);
                      }}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === tutorialStep
                          ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
                          : idx < tutorialStep
                          ? 'bg-emerald-500/70'
                          : 'bg-zinc-800'
                      }`}
                    />
                  ))}
                </div>

                {/* Main Content */}
                <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5 text-left">
                  <p className="text-xs text-zinc-200 leading-relaxed">{current.desc}</p>
                  <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                    {current.bullets.map((b, i) => (
                      <div key={i} className="text-[11px] text-zinc-300 leading-snug">
                        {b}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reward Banner if not completed yet */}
                {!hero.hasCompletedTutorial && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-between text-xs">
                    <span className="text-emerald-300 font-bold">
                      🎁 Награда за прохождение обучения:
                    </span>
                    <span className="font-mono-num font-extrabold text-amber-300">
                      +1,000 💰 · +5 💎
                    </span>
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {tutorialStep > 0 && (
                      <button
                        onClick={() => {
                          soundEngine.play('click');
                          setTutorialStep((s) => Math.max(0, s - 1));
                        }}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer"
                      >
                        ← Назад
                      </button>
                    )}
                    <button
                      onClick={() => finishTutorial(current.targetScreen)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/35 text-amber-300 text-xs font-bold cursor-pointer"
                    >
                      {current.quickActionLabel}
                    </button>
                  </div>

                  {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                    <button
                      onClick={() => {
                        soundEngine.play('click');
                        setTutorialStep((s) => Math.min(TUTORIAL_STEPS.length - 1, s + 1));
                      }}
                      className="px-4 py-2 rounded-xl aaa-btn-gold text-xs font-extrabold uppercase cursor-pointer"
                    >
                      Далее →
                    </button>
                  ) : (
                    <button
                      onClick={() => finishTutorial()}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold uppercase cursor-pointer shadow-lg"
                    >
                      {hero.hasCompletedTutorial
                        ? '✔ Завершить обучение'
                        : '🎁 Забрать +1,000 💰 и +5 💎'}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* PWA Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Real-Time WebSocket Clan & Global Chat Drawer */}
      <LiveClanChatDrawer
        isOpen={showClanChatDrawer}
        onClose={() => setShowClanChatDrawer(false)}
        playerId={hero.id}
        playerName={hero.name}
        playerCls={hero.baseClass}
        playerLevel={hero.level}
        playerPower={Math.floor(
          computed.damage * 2.5 + computed.armor * 2 + computed.hp * 0.4 + hero.level * 25
        )}
        maxFloor={hero.maxFloor}
        clanId={currentClan?.id || hero.clanId || 'clan_crimson_dawn'}
        clanName={currentClan?.name || 'Орден Багрового Заката'}
        clanTag={currentClan?.tag || 'DAWN'}
        clanIcon={currentClan?.icon || '🦅'}
        initialClanMessages={(currentClan?.chronicles as never) || []}
        onClanMessageReceived={(newMsg) => {
          setClansList((prev) =>
            prev.map((c) => {
              if (c.id !== (currentClan?.id || hero.clanId || 'clan_crimson_dawn')) return c;
              if (c.chronicles.some((ch) => ch.id === newMsg.id)) return c;
              return {
                ...c,
                chronicles: [newMsg as never, ...c.chronicles].slice(0, 30),
              };
            })
          );
        }}
        onUnreadChange={(cnt) => setChatUnreadCount(cnt)}
      />

      {/* Cloud Save, Cross-Device Transfer PIN & JSON Backup Modal */}
      <CloudSaveModal
        isOpen={showCloudSaveModal}
        onClose={() => setShowCloudSaveModal(false)}
        playerId={hero.id}
        heroJson={JSON.stringify(hero)}
        heroName={hero.name}
        heroLevel={hero.level}
        heroClass={hero.baseClass}
        heroRating={hero.rating}
        heroMaxFloor={hero.maxFloor}
        heroGold={hero.gold}
        heroFights={hero.pveFights}
        onRestoreHeroJson={(rawJson) => {
          try {
            const parsed = JSON.parse(rawJson);
            if (parsed && parsed.name && parsed.baseStats) {
              setHero((prev) => ({ ...prev, ...parsed }));
              showToast(`Герой «${parsed.name}» (Ур. ${parsed.level}) успешно загружен!`, 'success');
            }
          } catch {
            showToast('Некорректный формат данных сохранения', 'error');
          }
        }}
      />

      {/* Multi-Method Payment Gateway Modal (Telegram Stars XTR / SBP QR / Card) */}
      <PaymentGatewayModal
        isOpen={showPaymentGatewayModal}
        onClose={() => setShowPaymentGatewayModal(false)}
        onSuccessCreditGems={(totalGems, packTitle, receiptId) => {
          setHero((prev) => ({
            ...prev,
            gems: prev.gems + totalGems,
          }));
          showToast(
            `💎 +${totalGems} Алмазов зачислено (${packTitle} · ${receiptId})!`,
            'success'
          );
        }}
      />
    </div>
  );
}
