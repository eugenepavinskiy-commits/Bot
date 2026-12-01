import express from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { WebSocketServer, WebSocket } from 'ws';

const app = express();
const httpServer = http.createServer(app);
app.use(express.json({ limit: '2mb' }));

// Baseline security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});

const PORT = Number(process.env.PORT) || 3000;
// On Amvera Cloud (amvera.ru), /data is the persistent volume across container rebuilds
const DATA_DIR = fs.existsSync('/data') ? '/data' : process.cwd();
const DB_PATH = path.resolve(DATA_DIR, 'arena_players_db.json');
const VAULT_PATH = path.resolve(DATA_DIR, 'arena_server_vault.json');

interface ServerAutoVault {
  transferPinSecret: string;
  adminSecret: string;
  botUsername: string;
  adminTelegramId: string;
}

function loadOrCreateServerVault(): ServerAutoVault {
  try {
    if (fs.existsSync(VAULT_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(VAULT_PATH, 'utf-8')) as Partial<ServerAutoVault>;
      if (parsed.transferPinSecret && parsed.adminSecret) {
        return {
          transferPinSecret: parsed.transferPinSecret,
          adminSecret: parsed.adminSecret,
          botUsername: parsed.botUsername || process.env.BOT_USERNAME || '',
          adminTelegramId: parsed.adminTelegramId || process.env.ADMIN_TELEGRAM_ID || '',
        };
      }
    }
  } catch {
    // Fallback to generating fresh vault
  }
  const fresh: ServerAutoVault = {
    transferPinSecret: crypto.randomBytes(32).toString('hex'),
    adminSecret: crypto.randomBytes(32).toString('hex'),
    botUsername: process.env.BOT_USERNAME || '',
    adminTelegramId: process.env.ADMIN_TELEGRAM_ID || '',
  };
  try {
    fs.writeFileSync(VAULT_PATH, JSON.stringify(fresh, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
  return fresh;
}

function saveServerVault(v: ServerAutoVault) {
  try {
    fs.writeFileSync(VAULT_PATH, JSON.stringify(v, null, 2), 'utf-8');
  } catch {
    // ignore
  }
}

const serverVault = loadOrCreateServerVault();

let detectedAmveraOrigin = '';
app.use((req, _res, next) => {
  const host = req.headers.host;
  if (
    host &&
    !detectedAmveraOrigin &&
    (host.includes('.amvera.') || host.includes('.onrender.') || host.includes('.koyeb.'))
  ) {
    detectedAmveraOrigin = `https://${host}`;
  }
  next();
});

// Amvera / Render / Railway Healthcheck Endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'arena-of-legends-tma',
    storageDir: DATA_DIR,
    uptime: Math.floor(process.uptime()),
    playersCount: Object.keys(playersDb || {}).length,
    botUsername: process.env.BOT_USERNAME || serverVault.botUsername || null,
    timestamp: Date.now(),
  });
});
const STATIC_DIR = path.resolve(process.cwd(), 'public/static');
if (!fs.existsSync(STATIC_DIR)) {
  fs.mkdirSync(STATIC_DIR, { recursive: true });
}
app.use('/static', express.static(STATIC_DIR));

export interface StoredPlayer {
  id: string;
  name: string;
  cls: 'knight' | 'berserk' | 'shadow' | 'ranger';
  level: number;
  rating: number;
  maxFloor: number;
  gold: number;
  fights: number;
  hero_data: string;
  updatedAt: number;
}

const LEGACY_BOT_IDS = new Set(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']);
const LEGACY_BOT_NAMES = new Set([
  'Nagibator99',
  'JohnWick',
  'Paladinus',
  'Sylvanas',
  'ArthasMenethil',
  'GutsBerserker',
  'ShadowFiend',
]);

function loadDb(): Record<string, StoredPlayer> {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, StoredPlayer>;
      const cleaned: Record<string, StoredPlayer> = {};
      let modified = false;
      for (const [k, v] of Object.entries(parsed)) {
        if (LEGACY_BOT_IDS.has(k) || (v && LEGACY_BOT_NAMES.has(v.name))) {
          modified = true;
          continue;
        }
        cleaned[k] = v;
      }
      if (modified) {
        try {
          fs.writeFileSync(DB_PATH, JSON.stringify(cleaned, null, 2), 'utf-8');
        } catch {
          // ignore
        }
      }
      return cleaned;
    }
  } catch {
    // Fallback to empty real-players DB
  }
  return {};
}

function saveDb(db: Record<string, StoredPlayer>) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Ignore read-only fs errors
  }
}

let playersDb = loadDb();

// Verify Telegram WebApp initData HMAC-SHA256 signature if BOT_TOKEN is set
function verifyTelegramInitData(initData: string, botToken: string): boolean {
  if (!initData || !botToken) return true;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return false;
    params.delete('hash');
    const keys = Array.from(params.keys()).sort();
    const dataCheckString = keys.map((k) => `${k}=${params.get(k)}`).join('\n');
    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');
    return calculatedHash === hash;
  } catch {
    return false;
  }
}

// POST /api/save
app.post('/api/save', (req, res) => {
  const data = req.body;
  if (!data || !data.id) {
    res.status(400).json({ status: 'error', message: 'Нет данных или ID' });
    return;
  }

  const botToken = process.env.BOT_TOKEN || '';
  const initDataHeader = req.headers['x-telegram-init-data'] as string | undefined;
  if (botToken && initDataHeader && !verifyTelegramInitData(initDataHeader, botToken)) {
    res.status(403).json({ status: 'error', message: 'Invalid Telegram signature' });
    return;
  }

  let parsedHero: Record<string, unknown> = {};
  if (typeof data.hero_data === 'string' && data.hero_data) {
    try {
      parsedHero = JSON.parse(data.hero_data);
    } catch {
      parsedHero = {};
    }
  }

  const id = String(data.id);
  const playerName = String(data.name || parsedHero.name || 'Гладиатор');
  const playerCls = (data.class_id || parsedHero.baseClass || 'knight') as StoredPlayer['cls'];
  const playerLevel = Number(data.level || parsedHero.level || 1);

  playersDb[id] = {
    id,
    name: playerName,
    cls: playerCls,
    level: playerLevel,
    rating: Number(data.rating || parsedHero.rating || 1000),
    maxFloor: Number(data.max_floor || parsedHero.maxFloor || 1),
    gold: Number(data.gold || parsedHero.gold || 5000),
    fights: Number(data.fights || parsedHero.pveFights || 0),
    hero_data: typeof data.hero_data === 'string' ? data.hero_data : JSON.stringify(data.hero_data || {}),
    updatedAt: Date.now(),
  };

  saveDb(playersDb);

  // Sync real player into their selected clan roster automatically
  const targetClanId = String(parsedHero.clanId || 'clan_crimson_dawn');
  const clan = clansDb[targetClanId];
  if (clan) {
    const existingMember = clan.members.find((m) => m.id === id);
    if (existingMember) {
      existingMember.name = playerName;
      existingMember.cls = playerCls;
      existingMember.level = playerLevel;
      existingMember.lastActive = Date.now();
    } else {
      clan.members.push({
        id,
        name: playerName,
        cls: playerCls,
        level: playerLevel,
        role: clan.members.length === 0 ? 'Глава Ордена' : 'Гладиатор',
        damageDealt: Number(parsedHero.clanDamageTotal || 0),
        donatedGold: 0,
        lastActive: Date.now(),
      });
    }
    saveClansDb(clansDb);
  }

  res.json({
    status: 'ok',
    message: 'Данные синхронизированы (Telegram Cloud + Сервер Арены)!',
    onlineCount: getOnlinePresenceList().length,
    totalPlayers: Object.keys(playersDb).length,
  });
});

// GET /api/load/:userId
app.get('/api/load/:userId', (req, res) => {
  const userId = String(req.params.userId);
  const player = playersDb[userId];
  if (player && player.hero_data) {
    res.json({ status: 'ok', hero_data: player.hero_data });
    return;
  }
  res.json({ status: 'not_found', message: 'Игрок не найден' });
});

// Sanitize hero_data for public Leaderboard / PvP phantom display (strip private inventory & currencies)
function sanitizePublicHeroData(rawHeroData: string): string {
  try {
    const parsed = JSON.parse(rawHeroData || '{}');
    return JSON.stringify({
      name: parsed.name,
      telegramTag: parsed.telegramTag,
      baseClass: parsed.baseClass,
      faction: parsed.faction,
      level: parsed.level,
      floor: parsed.floor,
      maxFloor: parsed.maxFloor,
      ascension: parsed.ascension,
      rating: parsed.rating,
      baseStats: parsed.baseStats,
      equipment: parsed.equipment,
      talents: parsed.talents,
    });
  } catch {
    return '{}';
  }
}

// GET /api/leaderboard
app.get('/api/leaderboard', (req, res) => {
  const sort = String(req.query.sort || 'pvp');
  const list = Object.values(playersDb).filter(
    (p) => !LEGACY_BOT_IDS.has(p.id) && !LEGACY_BOT_NAMES.has(p.name)
  );
  const onlineIds = new Set(getOnlinePresenceList().map((u) => u.playerId));

  list.sort((a, b) => {
    if (sort === 'pve') return b.maxFloor - a.maxFloor;
    if (sort === 'wealth') return b.gold - a.gold;
    return b.rating - a.rating;
  });

  res.json({
    status: 'ok',
    onlineCount: onlineIds.size,
    totalPlayers: list.length,
    leaderboard: list.slice(0, 50).map((p) => ({
      id: p.id,
      name: p.name,
      cls: p.cls,
      level: p.level,
      rating: p.rating,
      maxFloor: p.maxFloor,
      gold: p.gold,
      fights: p.fights,
      isOnline: onlineIds.has(p.id) || Date.now() - p.updatedAt < 120000,
      hero_data: sanitizePublicHeroData(p.hero_data),
    })),
  });
});

// GET /api/pvp_opponent/:level
app.get('/api/pvp_opponent/:level', (req, res) => {
  const targetLvl = Number(req.params.level) || 1;
  const excludeId = String(req.query.exclude_id || '');
  const targetOpponentId = String(req.query.target_id || '');
  const all = Object.values(playersDb).filter(
    (p) =>
      p.id !== excludeId &&
      !LEGACY_BOT_IDS.has(p.id) &&
      !LEGACY_BOT_NAMES.has(p.name)
  );

  if (targetOpponentId && playersDb[targetOpponentId]) {
    const exact = playersDb[targetOpponentId];
    res.json({
      status: 'ok',
      opponent: {
        id: exact.id,
        name: exact.name,
        cls: exact.cls,
        level: exact.level,
        rating: exact.rating,
        maxFloor: exact.maxFloor,
        hero_data: exact.hero_data,
      },
    });
    return;
  }

  const nearby = all.filter((p) => Math.abs(p.level - targetLvl) <= 8);
  const pool = nearby.length > 0 ? nearby : all;

  if (pool.length === 0) {
    res.json({ status: 'not_found', totalRealPlayers: Object.keys(playersDb).length });
    return;
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];
  res.json({
    status: 'ok',
    opponent: {
      id: picked.id,
      name: picked.name,
      cls: picked.cls,
      level: picked.level,
      rating: picked.rating,
      maxFloor: picked.maxFloor,
      hero_data: picked.hero_data,
    },
  });
});

// ============================================================================
// CO-OP CLAN & CLAN BOSS SIEGE ENGINE
// ============================================================================
const CLANS_DB_PATH = path.resolve(DATA_DIR, 'arena_clans_db.json');

export interface ClanMemberEntry {
  id: string;
  name: string;
  cls: 'knight' | 'berserk' | 'shadow' | 'ranger';
  level: number;
  role: 'Глава Ордена' | 'Маршал' | 'Ветеран' | 'Гладиатор';
  damageDealt: number;
  donatedGold: number;
  lastActive: number;
}

export interface ClanChronicleEntry {
  id: string;
  author: string;
  authorId?: string;
  authorCls?: 'knight' | 'berserk' | 'shadow' | 'ranger';
  authorLevel?: number;
  authorRole?: string;
  clanTag?: string;
  text: string;
  type: 'boss' | 'donate' | 'chat' | 'system' | 'tactical';
  reactions?: Record<string, number>;
  timestamp: number;
}

export interface ClanBossState {
  bossId: string;
  name: string;
  imgId: number;
  stageTier: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  defeatedCount: number;
}

export interface StoredClan {
  id: string;
  name: string;
  tag: string;
  icon: string;
  bannerColor: string;
  motto: string;
  faction?: 'alliance' | 'dark';
  doctrine?: 'vanguard' | 'bastion' | 'fortune';
  crestId?: string;
  warPoints?: number;
  level: number;
  exp: number;
  expNext: number;
  treasuryGold: number;
  activeBoss: ClanBossState;
  members: ClanMemberEntry[];
  chronicles: ClanChronicleEntry[];
}

const SEED_CLANS: StoredClan[] = [
  {
    id: 'clan_crimson_dawn',
    name: 'Орден Багрового Заката',
    tag: 'DAWN',
    icon: '🦅',
    bannerColor: '#e11d48',
    motto: 'Кровью и сталью мы расколем небеса Бездны!',
    faction: 'alliance',
    doctrine: 'vanguard',
    crestId: 'crest_crimson',
    warPoints: 2500,
    level: 1,
    exp: 0,
    expNext: 1500,
    treasuryGold: 0,
    activeBoss: {
      bossId: 'cb_1',
      name: 'Морг’Гул, Костяной Исполин Цитадели',
      imgId: 28,
      stageTier: 1,
      hp: 250000,
      maxHp: 250000,
      defeatedCount: 0,
    },
    members: [],
    chronicles: [],
  },
  {
    id: 'clan_ash_legion',
    name: 'Легион Пепельной Бездны',
    tag: 'VOID',
    icon: '🐉',
    bannerColor: '#9333ea',
    motto: 'Тень поглотит каждого, кто встанет на пути Легиона.',
    faction: 'dark',
    doctrine: 'vanguard',
    crestId: 'crest_void',
    warPoints: 2500,
    level: 1,
    exp: 0,
    expNext: 1500,
    treasuryGold: 0,
    activeBoss: {
      bossId: 'cb_2',
      name: 'Азгарот, Пожиратель Солнц',
      imgId: 29,
      stageTier: 2,
      hp: 850000,
      maxHp: 850000,
      defeatedCount: 0,
    },
    members: [],
    chronicles: [],
  },
  {
    id: 'clan_iron_oath',
    name: 'Цитадель Железной Клятвы',
    tag: 'IRON',
    icon: '🛡️',
    bannerColor: '#f59e0b',
    motto: 'Несокрушимый бастион старой гвардии.',
    faction: 'alliance',
    doctrine: 'bastion',
    crestId: 'crest_golden',
    warPoints: 2500,
    level: 1,
    exp: 0,
    expNext: 1500,
    treasuryGold: 0,
    activeBoss: {
      bossId: 'cb_1',
      name: 'Морг’Гул, Костяной Исполин Цитадели',
      imgId: 28,
      stageTier: 1,
      hp: 250000,
      maxHp: 250000,
      defeatedCount: 0,
    },
    members: [],
    chronicles: [],
  },
];

function loadClansDb(): Record<string, StoredClan> {
  try {
    if (fs.existsSync(CLANS_DB_PATH)) {
      const raw = fs.readFileSync(CLANS_DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, StoredClan>;
      let modified = false;
      Object.values(parsed).forEach((c) => {
        if (!c.faction) c.faction = c.id === 'clan_ash_legion' ? 'dark' : 'alliance';
        if (!c.doctrine) c.doctrine = c.id === 'clan_iron_oath' ? 'bastion' : 'vanguard';
        if (!c.crestId) {
          c.crestId =
            c.id === 'clan_ash_legion'
              ? 'crest_void'
              : c.id === 'clan_iron_oath'
              ? 'crest_golden'
              : 'crest_crimson';
        }
        const prevMembersLen = (c.members || []).length;
        c.members = (c.members || []).filter(
          (m) => !LEGACY_BOT_IDS.has(m.id) && !LEGACY_BOT_NAMES.has(m.name)
        );
        const prevChronLen = (c.chronicles || []).length;
        c.chronicles = (c.chronicles || []).filter(
          (ch) => !LEGACY_BOT_NAMES.has(ch.author) && (!ch.authorId || !LEGACY_BOT_IDS.has(ch.authorId))
        );
        if (c.members.length !== prevMembersLen || c.chronicles.length !== prevChronLen) {
          modified = true;
        }
      });
      if (modified) {
        try {
          fs.writeFileSync(CLANS_DB_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
        } catch {
          // ignore
        }
      }
      return parsed;
    }
  } catch {
    // Fallback to seed
  }
  const initial: Record<string, StoredClan> = {};
  SEED_CLANS.forEach((c) => {
    initial[c.id] = c;
  });
  return initial;
}

function saveClansDb(db: Record<string, StoredClan>) {
  try {
    fs.writeFileSync(CLANS_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Ignore read-only fs errors
  }
}

let clansDb = loadClansDb();

const CLAN_BOSS_TEMPLATES: Record<
  string,
  { bossId: string; name: string; imgId: number; stageTier: 1 | 2 | 3; maxHp: number }
> = {
  cb_1: {
    bossId: 'cb_1',
    name: 'Морг’Гул, Костяной Исполин Цитадели',
    imgId: 28,
    stageTier: 1,
    maxHp: 250000,
  },
  cb_2: {
    bossId: 'cb_2',
    name: 'Азгарот, Пожиратель Солнц',
    imgId: 29,
    stageTier: 2,
    maxHp: 850000,
  },
  cb_3: {
    bossId: 'cb_3',
    name: 'Кха’Зир Вечный, Архитектор Бездны',
    imgId: 30,
    stageTier: 3,
    maxHp: 2500000,
  },
};

// GET /api/clans
app.get('/api/clans', (_req, res) => {
  res.json({
    status: 'ok',
    clans: Object.values(clansDb),
  });
});

// POST /api/clan/join
app.post('/api/clan/join', (req, res) => {
  const { clanId, player } = req.body || {};
  const clan = clansDb[String(clanId)];
  if (!clan || !player || !player.id) {
    res.status(400).json({ status: 'error', message: 'Клан или игрок не найден' });
    return;
  }

  // Remove player from other clans first
  Object.values(clansDb).forEach((c) => {
    c.members = c.members.filter((m) => m.id !== String(player.id));
  });

  const existing = clan.members.find((m) => m.id === String(player.id));
  if (!existing) {
    clan.members.push({
      id: String(player.id),
      name: String(player.name || 'Гладиатор'),
      cls: player.cls || 'knight',
      level: Number(player.level || 1),
      role: 'Гладиатор',
      damageDealt: 0,
      donatedGold: 0,
      lastActive: Date.now(),
    });
  }

  clan.chronicles.unshift({
    id: `join_${Date.now()}`,
    author: String(player.name || 'Гладиатор'),
    text: `Вступил под знамена «${clan.name}» [${clan.tag}]!`,
    type: 'system',
    timestamp: Date.now(),
  });
  clan.chronicles = clan.chronicles.slice(0, 25);

  saveClansDb(clansDb);
  res.json({ status: 'ok', clan, clans: Object.values(clansDb) });
});

// POST /api/clan/create
app.post('/api/clan/create', (req, res) => {
  const {
    name,
    tag,
    icon,
    motto,
    faction,
    doctrine,
    crestId,
    bannerColor,
    initialBossId,
    player,
  } = req.body || {};
  if (!name || !tag || !player || !player.id) {
    res.status(400).json({ status: 'error', message: 'Укажите название и тег ордена' });
    return;
  }

  Object.values(clansDb).forEach((c) => {
    c.members = c.members.filter((m) => m.id !== String(player.id));
  });

  const id = `clan_${Date.now()}`;
  const cleanTag = String(tag).toUpperCase().slice(0, 4);
  const pickedFaction: 'alliance' | 'dark' = faction === 'dark' ? 'dark' : 'alliance';
  const pickedDoctrine: 'vanguard' | 'bastion' | 'fortune' =
    doctrine === 'bastion' || doctrine === 'fortune' ? doctrine : 'vanguard';
  const pickedBoss =
    CLAN_BOSS_TEMPLATES[String(initialBossId)] || CLAN_BOSS_TEMPLATES.cb_1;

  const newClan: StoredClan = {
    id,
    name: String(name).trim().slice(0, 28),
    tag: cleanTag,
    icon: String(icon || '🦅'),
    bannerColor: String(
      bannerColor || (pickedFaction === 'dark' ? '#e11d48' : '#fbbf24')
    ),
    motto: String(motto || 'Слава и победа в Вечной Башне!').slice(0, 80),
    faction: pickedFaction,
    doctrine: pickedDoctrine,
    crestId: String(
      crestId || (pickedFaction === 'dark' ? 'crest_void' : 'crest_golden')
    ),
    warPoints: 2500,
    level: 1,
    exp: 0,
    expNext: 1500,
    treasuryGold: 10000,
    activeBoss: {
      ...pickedBoss,
      hp: pickedBoss.maxHp,
      defeatedCount: 0,
    },
    members: [
      {
        id: String(player.id),
        name: String(player.name || 'Гладиатор'),
        cls: player.cls || 'knight',
        level: Number(player.level || 1),
        role: 'Глава Ордена',
        damageDealt: 0,
        donatedGold: 10000,
        lastActive: Date.now(),
      },
    ],
    chronicles: [
      {
        id: `create_${Date.now()}`,
        author: String(player.name || 'Гладиатор'),
        text: `Основал новый орден ${
          pickedFaction === 'dark' ? 'Тёмного Ковенанта' : 'Альянса Света'
        } «${String(name).trim()}» [${cleanTag}]!`,
        type: 'system',
        timestamp: Date.now(),
      },
    ],
  };

  clansDb[id] = newClan;
  saveClansDb(clansDb);
  res.json({ status: 'ok', clan: newClan, clans: Object.values(clansDb) });
});

// POST /api/clan/update-doctrine
app.post('/api/clan/update-doctrine', (req, res) => {
  const { clanId, faction, doctrine, crestId, bannerColor, motto, playerName } =
    req.body || {};
  const clan = clansDb[String(clanId)];
  if (!clan) {
    res.status(404).json({ status: 'error', message: 'Клан не найден' });
    return;
  }

  if (faction === 'alliance' || faction === 'dark') clan.faction = faction;
  if (doctrine === 'vanguard' || doctrine === 'bastion' || doctrine === 'fortune') {
    clan.doctrine = doctrine;
  }
  if (crestId) clan.crestId = String(crestId);
  if (bannerColor) clan.bannerColor = String(bannerColor);
  if (motto) clan.motto = String(motto).slice(0, 80);

  clan.chronicles.unshift({
    id: `doc_${Date.now()}`,
    author: String(playerName || 'Глава Ордена'),
    text: `Обновил Боевую Доктрину и Знамя Ордена [${clan.tag}]!`,
    type: 'system',
    timestamp: Date.now(),
  });
  clan.chronicles = clan.chronicles.slice(0, 25);

  saveClansDb(clansDb);
  res.json({ status: 'ok', clan, clans: Object.values(clansDb) });
});

// POST /api/clan/donate
app.post('/api/clan/donate', (req, res) => {
  const { clanId, playerId, playerName, goldAmount, expGain } = req.body || {};
  const clan = clansDb[String(clanId)];
  if (!clan) {
    res.status(404).json({ status: 'error', message: 'Клан не найден' });
    return;
  }

  const gold = Math.max(0, Number(goldAmount || 0));
  const exp = Math.max(100, Number(expGain || Math.floor(gold / 5)));

  clan.treasuryGold += gold;
  clan.exp += exp;
  while (clan.exp >= clan.expNext && clan.level < 10) {
    clan.exp -= clan.expNext;
    clan.level += 1;
    clan.expNext = clan.level * 1200;
  }

  const member = clan.members.find((m) => m.id === String(playerId));
  if (member) {
    member.donatedGold += gold;
    member.lastActive = Date.now();
  }

  clan.chronicles.unshift({
    id: `don_${Date.now()}`,
    author: String(playerName || 'Гладиатор'),
    text: `Внес в Казну Ордена +${gold.toLocaleString()} 💰 (+${exp} EXP Клана)!`,
    type: 'donate',
    timestamp: Date.now(),
  });
  clan.chronicles = clan.chronicles.slice(0, 25);

  saveClansDb(clansDb);
  res.json({ status: 'ok', clan, clans: Object.values(clansDb) });
});

// POST /api/clan/attack-boss
app.post('/api/clan/attack-boss', (req, res) => {
  const { clanId, playerId, playerName, playerCls, playerLevel, damage, allyAssistDamage } =
    req.body || {};
  const clan = clansDb[String(clanId)];
  if (!clan) {
    res.status(404).json({ status: 'error', message: 'Клан не найден' });
    return;
  }

  const heroDmg = Math.max(1, Number(damage || 0));
  const allyDmg = Math.max(0, Number(allyAssistDamage || 0));
  const totalDmg = heroDmg + allyDmg;

  let member = clan.members.find((m) => m.id === String(playerId));
  if (!member) {
    member = {
      id: String(playerId || 'local'),
      name: String(playerName || 'Гладиатор'),
      cls: playerCls || 'knight',
      level: Number(playerLevel || 1),
      role: 'Гладиатор',
      damageDealt: 0,
      donatedGold: 0,
      lastActive: Date.now(),
    };
    clan.members.push(member);
  }
  member.damageDealt += heroDmg;
  member.level = Number(playerLevel || member.level);
  member.lastActive = Date.now();

  // Also credit random clanmate with the co-op assist strike damage
  const allies = clan.members.filter((m) => m.id !== String(playerId));
  if (allies.length > 0 && allyDmg > 0) {
    const helper = allies[Math.floor(Math.random() * allies.length)];
    helper.damageDealt += allyDmg;
  }

  const prevHp = clan.activeBoss.hp;
  const nextHp = Math.max(0, prevHp - totalDmg);
  const bossDefeated = nextHp <= 0;

  if (bossDefeated) {
    clan.activeBoss.defeatedCount += 1;
    clan.exp += 1200;
    while (clan.exp >= clan.expNext && clan.level < 10) {
      clan.exp -= clan.expNext;
      clan.level += 1;
      clan.expNext = clan.level * 1200;
    }
    // Respawn or escalate boss
    clan.activeBoss.hp = clan.activeBoss.maxHp;
    clan.chronicles.unshift({
      id: `kill_${Date.now()}`,
      author: String(playerName || 'Гладиатор'),
      text: `🏆 СОКРУШИТЕЛЬНЫЙ ФИНАЛ! Совместным штурмом добил Кланового Босса «${clan.activeBoss.name}» (удар: ${totalDmg.toLocaleString()} урона)! Весь орден получает трофеи!`,
      type: 'boss',
      timestamp: Date.now(),
    });
  } else {
    clan.activeBoss.hp = nextHp;
    clan.chronicles.unshift({
      id: `hit_${Date.now()}`,
      author: String(playerName || 'Гладиатор'),
      text: `Штурм Осады: нанес ${heroDmg.toLocaleString()} урона (+${allyDmg.toLocaleString()} совместный залп соратников) по «${clan.activeBoss.name}»! Осталось HP: ${nextHp.toLocaleString()}`,
      type: 'boss',
      timestamp: Date.now(),
    });
  }

  clan.chronicles = clan.chronicles.slice(0, 25);
  clan.members.sort((a, b) => b.damageDealt - a.damageDealt);

  saveClansDb(clansDb);
  res.json({
    status: 'ok',
    bossDefeated,
    totalDmg,
    clan,
    clans: Object.values(clansDb),
  });
});

// POST /api/clan/select-boss
app.post('/api/clan/select-boss', (req, res) => {
  const { clanId, bossId, playerName } = req.body || {};
  const clan = clansDb[String(clanId)];
  const tpl = CLAN_BOSS_TEMPLATES[String(bossId)];
  if (!clan || !tpl) {
    res.status(400).json({ status: 'error', message: 'Некорректный босс или клан' });
    return;
  }

  clan.activeBoss = {
    ...tpl,
    hp: tpl.maxHp,
    defeatedCount: clan.activeBoss.defeatedCount,
  };
  clan.chronicles.unshift({
    id: `sel_${Date.now()}`,
    author: String(playerName || 'Глава Ордена'),
    text: `Объявил новую цель Клановой Осады: «${tpl.name}» (${tpl.maxHp.toLocaleString()} HP)!`,
    type: 'system',
    timestamp: Date.now(),
  });
  clan.chronicles = clan.chronicles.slice(0, 25);
  saveClansDb(clansDb);
  res.json({ status: 'ok', clan, clans: Object.values(clansDb) });
});

// ============================================================================
// REAL-TIME CLAN & GLOBAL CHAT ENGINE (WebSockets + Persistent History)
// ============================================================================
const GLOBAL_CHAT_DB_PATH = path.resolve(DATA_DIR, 'arena_global_chat_db.json');

function loadGlobalChatDb(): ClanChronicleEntry[] {
  try {
    if (fs.existsSync(GLOBAL_CHAT_DB_PATH)) {
      const raw = fs.readFileSync(GLOBAL_CHAT_DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (m: ClanChronicleEntry) =>
            !LEGACY_BOT_NAMES.has(m.author) &&
            (!m.authorId || !LEGACY_BOT_IDS.has(m.authorId)) &&
            !['g_init_1', 'g_init_2', 'g_init_3'].includes(m.id)
        );
        return cleaned;
      }
    }
  } catch {
    // fallback
  }
  return [];
}

function saveGlobalChatDb(list: ClanChronicleEntry[]) {
  try {
    fs.writeFileSync(GLOBAL_CHAT_DB_PATH, JSON.stringify(list.slice(0, 50), null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
}

let globalChatDb: ClanChronicleEntry[] = loadGlobalChatDb();

interface ConnectedChatClient {
  ws: WebSocket;
  playerId: string;
  playerName: string;
  cls: 'knight' | 'berserk' | 'shadow' | 'ranger';
  level: number;
  role: string;
  clanId: string;
  clanTag: string;
}

const chatClients = new Map<WebSocket, ConnectedChatClient>();

function getOnlinePresenceList() {
  const seen = new Map<string, Omit<ConnectedChatClient, 'ws'>>();
  for (const c of chatClients.values()) {
    seen.set(c.playerId, {
      playerId: c.playerId,
      playerName: c.playerName,
      cls: c.cls,
      level: c.level,
      role: c.role,
      clanId: c.clanId,
      clanTag: c.clanTag,
    });
  }
  return Array.from(seen.values());
}

function broadcastWs(payload: Record<string, unknown>, targetClanId?: string) {
  const raw = JSON.stringify(payload);
  for (const client of chatClients.values()) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;
    if (targetClanId && client.clanId !== targetClanId) continue;
    try {
      client.ws.send(raw);
    } catch {
      // ignore send errors
    }
  }
}

const wss = new WebSocketServer({ noServer: true });
const hmrFallbackWss = new WebSocketServer({
  noServer: true,
  handleProtocols: (protocols) =>
    protocols.has('vite-hmr') ? 'vite-hmr' : Array.from(protocols)[0] || false,
});

httpServer.on('upgrade', (req, socket, head) => {
  const url = req.url || '';
  if (url.startsWith('/ws/clan')) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
    return;
  }
  // If Vite HMR is disabled or @vite/client connects to root, accept the upgrade cleanly
  // so @vite/client never throws "Error: WebSocket closed without opened".
  const protocol = req.headers['sec-websocket-protocol'];
  if (protocol && String(protocol).includes('vite-hmr')) {
    hmrFallbackWss.handleUpgrade(req, socket, head, (ws) => {
      try {
        ws.send(JSON.stringify({ type: 'connected' }));
      } catch {
        // ignore
      }
    });
  }
});

wss.on('connection', (ws: WebSocket) => {
  chatClients.set(ws, {
    ws,
    playerId: `guest_${Date.now()}`,
    playerName: 'Гладиатор',
    cls: 'knight',
    level: 1,
    role: 'Гладиатор',
    clanId: 'clan_crimson_dawn',
    clanTag: 'DAWN',
  });

  ws.on('message', (rawBuf) => {
    try {
      const msg = JSON.parse(rawBuf.toString());
      const client = chatClients.get(ws);
      if (!client) return;

      if (msg.type === 'auth:identify') {
        client.playerId = String(msg.playerId || client.playerId);
        client.playerName = String(msg.playerName || 'Гладиатор').slice(0, 28);
        client.cls = msg.cls || 'knight';
        client.level = Number(msg.level || 1);
        client.clanId = String(msg.clanId || 'clan_crimson_dawn');
        const clan = clansDb[client.clanId];
        const member = clan?.members.find((m) => m.id === client.playerId);
        client.role = member?.role || String(msg.role || 'Гладиатор');
        client.clanTag = clan?.tag || String(msg.clanTag || 'ARENA');

        ws.send(
          JSON.stringify({
            type: 'chat:init',
            clanId: client.clanId,
            clanMessages: clan ? clan.chronicles : [],
            globalMessages: globalChatDb,
            onlineUsers: getOnlinePresenceList(),
          })
        );

        broadcastWs({
          type: 'presence:update',
          onlineUsers: getOnlinePresenceList(),
        });
        return;
      }

      if (msg.type === 'chat:send') {
        const channel = msg.channel === 'global' ? 'global' : 'clan';
        const text = String(msg.text || '').trim().slice(0, 200);
        if (!text) return;

        const targetClanId = String(msg.clanId || client.clanId);
        const clan = clansDb[targetClanId];
        const member = clan?.members.find((m) => m.id === client.playerId);

        const entry: ClanChronicleEntry = {
          id: String(msg.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
          author: String(msg.author || client.playerName || 'Гладиатор'),
          authorId: client.playerId,
          authorCls: msg.authorCls || client.cls,
          authorLevel: Number(msg.authorLevel || client.level || 1),
          authorRole: member?.role || client.role || 'Гладиатор',
          clanTag: clan?.tag || client.clanTag || 'ARENA',
          text,
          type: msg.entryType === 'tactical' ? 'tactical' : 'chat',
          reactions: {},
          timestamp: Date.now(),
        };

        if (channel === 'global') {
          if (!globalChatDb.some((e) => e.id === entry.id)) {
            globalChatDb.unshift(entry);
            globalChatDb = globalChatDb.slice(0, 40);
            saveGlobalChatDb(globalChatDb);
          }
          broadcastWs({
            type: 'chat:message',
            channel: 'global',
            message: entry,
          });
        } else if (clan) {
          if (!clan.chronicles.some((e) => e.id === entry.id)) {
            clan.chronicles.unshift(entry);
            clan.chronicles = clan.chronicles.slice(0, 35);
            saveClansDb(clansDb);
          }
          broadcastWs({
            type: 'chat:message',
            channel: 'clan',
            clanId: clan.id,
            message: entry,
            clan,
          });
        }
        return;
      }

      if (msg.type === 'chat:react') {
        const { channel, clanId, messageId, emoji } = msg;
        const allowedEmojis = ['🔥', '⚔️', '🛡️', '💎'];
        if (!allowedEmojis.includes(String(emoji))) return;

        if (channel === 'global') {
          const target = globalChatDb.find((m) => m.id === String(messageId));
          if (target) {
            if (!target.reactions) target.reactions = {};
            target.reactions[emoji] = (target.reactions[emoji] || 0) + 1;
            saveGlobalChatDb(globalChatDb);
            broadcastWs({
              type: 'chat:reaction_updated',
              channel: 'global',
              messageId: target.id,
              reactions: target.reactions,
            });
          }
        } else {
          const clan = clansDb[String(clanId || client.clanId)];
          const target = clan?.chronicles.find((m) => m.id === String(messageId));
          if (clan && target) {
            if (!target.reactions) target.reactions = {};
            target.reactions[emoji] = (target.reactions[emoji] || 0) + 1;
            saveClansDb(clansDb);
            broadcastWs({
              type: 'chat:reaction_updated',
              channel: 'clan',
              clanId: clan.id,
              messageId: target.id,
              reactions: target.reactions,
            });
          }
        }
      }
    } catch {
      // ignore malformed ws frame
    }
  });

  ws.on('close', () => {
    chatClients.delete(ws);
    broadcastWs({
      type: 'presence:update',
      onlineUsers: getOnlinePresenceList(),
    });
  });
});

// GET /api/chat/history
app.get('/api/chat/history', (req, res) => {
  const clanId = String(req.query.clanId || 'clan_crimson_dawn');
  const clan = clansDb[clanId];
  res.json({
    status: 'ok',
    clanMessages: clan ? clan.chronicles : [],
    globalMessages: globalChatDb,
    onlineUsers: getOnlinePresenceList(),
  });
});

// POST /api/clan/chat
app.post('/api/clan/chat', (req, res) => {
  const { clanId, author, authorId, authorCls, authorLevel, text, channel, entryType } = req.body || {};
  const cleanText = String(text || '').trim().slice(0, 200);
  if (!cleanText) {
    res.status(400).json({ status: 'error', message: 'Пустое сообщение' });
    return;
  }

  const clan = clansDb[String(clanId)];
  const member = clan?.members.find((m) => m.id === String(authorId));
  const entry: ClanChronicleEntry = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    author: String(author || 'Гладиатор'),
    authorId: String(authorId || 'local'),
    authorCls: authorCls || 'knight',
    authorLevel: Number(authorLevel || 1),
    authorRole: member?.role || 'Гладиатор',
    clanTag: clan?.tag || 'ARENA',
    text: cleanText,
    type: entryType === 'tactical' ? 'tactical' : 'chat',
    reactions: {},
    timestamp: Date.now(),
  };

  if (channel === 'global') {
    globalChatDb.unshift(entry);
    globalChatDb = globalChatDb.slice(0, 40);
    saveGlobalChatDb(globalChatDb);
    broadcastWs({
      type: 'chat:message',
      channel: 'global',
      message: entry,
    });
    res.json({ status: 'ok', globalMessages: globalChatDb, message: entry });
    return;
  }

  if (!clan) {
    res.status(400).json({ status: 'error', message: 'Клан не найден' });
    return;
  }

  clan.chronicles.unshift(entry);
  clan.chronicles = clan.chronicles.slice(0, 35);
  saveClansDb(clansDb);

  broadcastWs({
    type: 'chat:message',
    channel: 'clan',
    clanId: clan.id,
    message: entry,
    clan,
  });

  res.json({ status: 'ok', clan, clans: Object.values(clansDb), message: entry });
});

// ============================================================================
// CLOUD SAVE & CROSS-DEVICE TRANSFER CODE ENGINE
// ============================================================================
const TRANSFER_PIN_SALT =
  process.env.TRANSFER_PIN_SECRET ||
  process.env.BOT_TOKEN ||
  serverVault.transferPinSecret;

function generateTransferPin(playerId: string): string {
  const hash = crypto
    .createHmac('sha256', TRANSFER_PIN_SALT)
    .update(`arena_pin_${playerId}`)
    .digest('hex')
    .toUpperCase();
  return `AR-${hash.slice(0, 4)}-${hash.slice(4, 8)}`;
}

// POST /api/cloud/sync
app.post('/api/cloud/sync', (req, res) => {
  const { id, name, class_id, level, rating, max_floor, gold, fights, hero_data } = req.body || {};
  if (!id || !hero_data) {
    res.status(400).json({ status: 'error', message: 'Нет данных героя для облачного сохранения' });
    return;
  }
  const strId = String(id);
  playersDb[strId] = {
    id: strId,
    name: String(name || 'Гладиатор'),
    cls: (class_id || 'knight') as StoredPlayer['cls'],
    level: Number(level || 1),
    rating: Number(rating || 1000),
    maxFloor: Number(max_floor || 1),
    gold: Number(gold || 5000),
    fights: Number(fights || 0),
    hero_data: typeof hero_data === 'string' ? hero_data : JSON.stringify(hero_data),
    updatedAt: Date.now(),
  };
  saveDb(playersDb);
  const transferCode = generateTransferPin(strId);
  res.json({
    status: 'ok',
    transferCode,
    playerId: strId,
    syncedAt: playersDb[strId].updatedAt,
    message: 'Прогресс синхронизирован с облачным сервером Арены!',
  });
});

// POST /api/cloud/restore
app.post('/api/cloud/restore', (req, res) => {
  const rawCode = String(req.body?.code || '').trim().toUpperCase();
  if (!rawCode || rawCode.replace(/-/g, '').length < 8) {
    res.status(400).json({ status: 'error', message: 'Введите секретный Код Переноса (AR-XXXX-XXXX)' });
    return;
  }

  const found = Object.values(playersDb).find(
    (p) =>
      generateTransferPin(p.id) === rawCode ||
      generateTransferPin(p.id).replace(/-/g, '') === rawCode.replace(/-/g, '')
  );

  if (!found || !found.hero_data) {
    res.status(404).json({
      status: 'error',
      message: 'Сохранение с таким кодом не найдено на сервере. Проверьте код переноса.',
    });
    return;
  }

  res.json({
    status: 'ok',
    playerId: found.id,
    name: found.name,
    level: found.level,
    hero_data: found.hero_data,
    updatedAt: found.updatedAt,
  });
});

// ============================================================================
// REAL TELEGRAM PAYMENTS ENGINE (Telegram Stars XTR & Telegram Payments 2.0 RUB)
// Persistent Order Ledger + Webhook/Polling Verification (No Free-Gems Stubs!)
// ============================================================================
const PAYMENTS_DB_PATH = path.resolve(DATA_DIR, 'arena_payments_db.json');

export interface PaymentOrderRecord {
  orderId: string;
  playerId: string;
  playerName: string;
  packId: string;
  title: string;
  gemsAmount: number;
  starsAmount: number;
  rubAmount: number;
  paymentMethod: 'stars' | 'sbp' | 'card';
  status: 'pending' | 'paid';
  telegramChargeId?: string;
  providerChargeId?: string;
  invoiceUrl?: string;
  claimedByClient: boolean;
  createdAt: number;
  paidAt?: number;
}

function loadPaymentsDb(): Record<string, PaymentOrderRecord> {
  try {
    if (fs.existsSync(PAYMENTS_DB_PATH)) {
      const raw = fs.readFileSync(PAYMENTS_DB_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch {
    // ignore
  }
  return {};
}

function savePaymentsDb(db: Record<string, PaymentOrderRecord>) {
  try {
    fs.writeFileSync(PAYMENTS_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // ignore
  }
}

let paymentsDb: Record<string, PaymentOrderRecord> = loadPaymentsDb();

function creditGemsToPlayerInDb(playerId: string, gemsToAdd: number) {
  const player = playersDb[playerId];
  if (!player || !player.hero_data) return;
  try {
    const heroObj = JSON.parse(player.hero_data);
    heroObj.gems = Number(heroObj.gems || 0) + Number(gemsToAdd);
    player.hero_data = JSON.stringify(heroObj);
    player.updatedAt = Date.now();
    saveDb(playersDb);
  } catch {
    // ignore parse error
  }
}

// GET /api/payment/config-status
app.get('/api/payment/config-status', (_req, res) => {
  const hasBotToken = Boolean(process.env.BOT_TOKEN);
  const hasProviderToken = Boolean(process.env.PAYMENT_PROVIDER_TOKEN);
  const hasSbpLink = Boolean(process.env.SBP_PAYMENT_LINK);
  res.json({
    status: 'ok',
    starsEnabled: hasBotToken,
    rubProviderEnabled: hasBotToken && hasProviderToken,
    sbpDirectEnabled: hasSbpLink,
    botUsername: process.env.BOT_USERNAME || serverVault.botUsername || '',
  });
});

// POST /api/create-invoice (Real Telegram Stars XTR / Telegram RUB Provider / Direct SBP Order)
app.post('/api/create-invoice', async (req, res) => {
  const {
    playerId,
    playerName,
    packId,
    title,
    description,
    starsAmount,
    rubAmount,
    gemsAmount,
    paymentMethod,
  } = req.body || {};

  const botToken = process.env.BOT_TOKEN || '';
  const providerToken = process.env.PAYMENT_PROVIDER_TOKEN || '';
  const sbpDirectLink = process.env.SBP_PAYMENT_LINK || '';

  const orderId = `ORD-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const cleanMethod: 'stars' | 'sbp' | 'card' =
    paymentMethod === 'sbp' || paymentMethod === 'card' ? paymentMethod : 'stars';

  const order: PaymentOrderRecord = {
    orderId,
    playerId: String(playerId || 'guest'),
    playerName: String(playerName || 'Гладиатор'),
    packId: String(packId || 'pack_gladiator'),
    title: String(title || `${gemsAmount || 25} Алмазов Арены`),
    gemsAmount: Number(gemsAmount || 25),
    starsAmount: Number(starsAmount || 50),
    rubAmount: Number(rubAmount || 99),
    paymentMethod: cleanMethod,
    status: 'pending',
    claimedByClient: false,
    createdAt: Date.now(),
  };

  // 1. Official Telegram Stars (XTR) Invoice via Bot API
  if (cleanMethod === 'stars') {
    if (!botToken) {
      res.status(400).json({
        status: 'error',
        code: 'MISSING_BOT_TOKEN',
        error:
          'На сервере не задан BOT_TOKEN. Добавьте переменную окружения BOT_TOKEN в панели Amvera / Render, чтобы Telegram выставлял реальные счета в Telegram Stars (⭐️ XTR).',
      });
      return;
    }

    try {
      const payloadJson = JSON.stringify({
        orderId: order.orderId,
        playerId: order.playerId,
        gems: order.gemsAmount,
      });
      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: order.title,
          description:
            description || `Пополнение на +${order.gemsAmount} Алмазов в Кровь и Клятва: Арена Легенд`,
          payload: payloadJson,
          provider_token: '',
          currency: 'XTR',
          prices: [{ label: `${order.gemsAmount} Алмазов 💎`, amount: order.starsAmount }],
        }),
      });
      const tgData = (await tgRes.json()) as {
        ok?: boolean;
        result?: string;
        description?: string;
      };
      if (tgData.ok && tgData.result) {
        order.invoiceUrl = tgData.result;
        paymentsDb[orderId] = order;
        savePaymentsDb(paymentsDb);
        res.json({
          status: 'ok',
          mode: 'live_telegram',
          orderId,
          invoiceUrl: tgData.result,
        });
        return;
      }
      res.status(400).json({
        status: 'error',
        error: tgData.description || 'Ошибка создания счёта Telegram Stars API',
      });
      return;
    } catch (err) {
      res.status(500).json({ status: 'error', error: String(err) });
      return;
    }
  }

  // 2. Official Telegram Payments 2.0 RUB (СБП / Карта РФ via @BotFather PAYMENT_PROVIDER_TOKEN)
  if ((cleanMethod === 'sbp' || cleanMethod === 'card') && botToken && providerToken) {
    try {
      const payloadJson = JSON.stringify({
        orderId: order.orderId,
        playerId: order.playerId,
        gems: order.gemsAmount,
      });
      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: order.title,
          description:
            description || `Пополнение на +${order.gemsAmount} Алмазов (${order.rubAmount} ₽)`,
          payload: payloadJson,
          provider_token: providerToken,
          currency: 'RUB',
          prices: [
            {
              label: `${order.gemsAmount} Алмазов 💎`,
              amount: Math.round(order.rubAmount * 100), // in kopecks
            },
          ],
        }),
      });
      const tgData = (await tgRes.json()) as {
        ok?: boolean;
        result?: string;
        description?: string;
      };
      if (tgData.ok && tgData.result) {
        order.invoiceUrl = tgData.result;
        paymentsDb[orderId] = order;
        savePaymentsDb(paymentsDb);
        res.json({
          status: 'ok',
          mode: 'live_telegram',
          orderId,
          invoiceUrl: tgData.result,
        });
        return;
      }
      res.status(400).json({
        status: 'error',
        error: tgData.description || 'Ошибка платёжного провайдера Telegram RUB',
      });
      return;
    } catch (err) {
      res.status(500).json({ status: 'error', error: String(err) });
      return;
    }
  }

  // 3. Direct SBP / Bank Link with Mandatory Order Verification (No auto-grant without payment!)
  paymentsDb[orderId] = order;
  savePaymentsDb(paymentsDb);

  // Notify admin in Telegram if ADMIN_TELEGRAM_ID or auto-claimed adminTelegramId is configured
  const adminChatId = process.env.ADMIN_TELEGRAM_ID || serverVault.adminTelegramId;
  if (botToken && adminChatId) {
    fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: adminChatId,
        text:
          `💳 *Создан счёт на оплату #${orderId}*\n` +
          `Игрок: *${order.playerName}* (\`${order.playerId}\`)\n` +
          `Пакет: *${order.title}* (+${order.gemsAmount} 💎)\n` +
          `Сумма: *${order.rubAmount} ₽* (${cleanMethod.toUpperCase()})\n\n` +
          `Для подтверждения зачисления отправьте боту:\n` +
          `\`/pay_approve ${orderId}\``,
        parse_mode: 'Markdown',
      }),
    }).catch(() => {});
  }

  res.json({
    status: 'ok',
    mode: 'awaiting_verification',
    orderId,
    paymentUrl: sbpDirectLink || null,
    message: providerToken
      ? 'Ожидание подтверждения от платёжного шлюза...'
      : 'Для автоматической оплаты картой/СБП подключите PAYMENT_PROVIDER_TOKEN (ЮKassa/Т-Банк в @BotFather) или используйте Telegram Stars (⭐️ XTR). Заказ зарегистрирован и ожидает подтверждения оплаты.',
  });
});

// GET /api/payment-status/:orderId
app.get('/api/payment-status/:orderId', (req, res) => {
  const orderId = String(req.params.orderId || '').trim();
  const order = paymentsDb[orderId];
  if (!order) {
    res.status(404).json({ status: 'error', message: 'Заказ не найден' });
    return;
  }
  res.json({
    status: 'ok',
    orderId: order.orderId,
    paymentStatus: order.status,
    gemsAmount: order.gemsAmount,
    title: order.title,
    claimedByClient: order.claimedByClient,
    telegramChargeId: order.telegramChargeId || null,
  });
});

// POST /api/payment-claim (Claims diamonds ONLY for a verified 'paid' order)
app.post('/api/payment-claim', (req, res) => {
  const { orderId, telegramCallbackPaid } = req.body || {};
  const order = paymentsDb[String(orderId || '').trim()];
  if (!order) {
    res.status(404).json({ status: 'error', message: 'Заказ не найден в реестре платежей' });
    return;
  }

  // Only accept client-side openInvoice callback if signed with valid Telegram WebApp initData HMAC
  const botToken = process.env.BOT_TOKEN || '';
  const initDataHeader = String(req.headers['x-telegram-init-data'] || '').trim();
  const hasVerifiedTelegramSession =
    Boolean(botToken) &&
    Boolean(initDataHeader) &&
    verifyTelegramInitData(initDataHeader, botToken);

  if (
    telegramCallbackPaid === true &&
    hasVerifiedTelegramSession &&
    order.invoiceUrl &&
    order.status !== 'paid'
  ) {
    order.status = 'paid';
    order.paidAt = Date.now();
    creditGemsToPlayerInDb(order.playerId, order.gemsAmount);
  }

  if (order.status !== 'paid') {
    res.status(402).json({
      status: 'unpaid',
      message: 'Оплата ещё не поступила. Завершите платёж в Telegram, после чего алмазы зачислятся автоматически.',
    });
    return;
  }

  const alreadyClaimed = order.claimedByClient;
  order.claimedByClient = true;
  savePaymentsDb(paymentsDb);

  res.json({
    status: 'ok',
    alreadyClaimed,
    orderId: order.orderId,
    gemsAmount: order.gemsAmount,
    title: order.title,
    receiptId: order.telegramChargeId || order.orderId,
  });
});

// Helper to verify admin authorization for static asset management endpoints
function isAuthorizedStaticAdmin(req: express.Request): boolean {
  const adminSecret = String(process.env.ADMIN_SECRET || serverVault.adminSecret || '').trim();
  if (!adminSecret) return false;
  const provided = String(req.headers['x-admin-secret'] || '').trim();
  if (!provided || provided.length !== adminSecret.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(adminSecret));
}

// Helper to recursively list files in public/static
function listStaticFiles(dir: string, prefix = ''): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files: string[] = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files = files.concat(listStaticFiles(path.join(dir, entry.name), rel));
    } else {
      files.push(rel);
    }
  }
  return files;
}

// GET /api/static-assets
app.get('/api/static-assets', (_req, res) => {
  try {
    const files = listStaticFiles(STATIC_DIR);
    res.json({ status: 'ok', files });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});

// POST /api/upload-static-asset
app.post('/api/upload-static-asset', (req, res) => {
  if (!isAuthorizedStaticAdmin(req)) {
    res.status(403).json({ status: 'error', message: 'Forbidden: valid X-Admin-Secret required' });
    return;
  }
  try {
    const { relativePath, base64Data } = req.body || {};
    if (!relativePath || !base64Data) {
      res.status(400).json({ status: 'error', message: 'Missing relativePath or base64Data' });
      return;
    }
    const cleanRel = String(relativePath)
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .replace(/^static\//, '')
      .replace(/\.\./g, '');
    if (!/\.(png|jpg|jpeg|webp)$/i.test(cleanRel)) {
      res.status(400).json({ status: 'error', message: 'Only image extensions (.png, .jpg, .jpeg, .webp) are allowed' });
      return;
    }
    const targetPath = path.resolve(STATIC_DIR, cleanRel);
    if (!targetPath.startsWith(STATIC_DIR + path.sep)) {
      res.status(403).json({ status: 'error', message: 'Invalid path' });
      return;
    }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const rawBase64 = String(base64Data).replace(/^data:[^;]+;base64,/, '');
    fs.writeFileSync(targetPath, Buffer.from(rawBase64, 'base64'));
    res.json({ status: 'ok', path: `/static/${cleanRel}`, relativePath: cleanRel });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});

const SERVER_ITEM_FOLDER_MAP: Record<string, string> = {
  '90523': 'weapon1',
  '61669': 'weapon1',
  '23564': 'weapon1',
  '35056': 'weapon1',
  '47612': 'weapon1',
  '20152': 'weapon1',
  '33616': 'weapon1',
  '86389': 'weapon1',
  '48635': 'weapon1',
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
};

function normalizeZipEntryPath(entryName: string): string | null {
  const norm = entryName.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm || norm.endsWith('/') || norm.includes('__MACOSX') || !/\.(png|jpg|jpeg|webp)$/i.test(norm)) {
    return null;
  }
  const idxItems = norm.indexOf('items/');
  if (idxItems !== -1) return norm.slice(idxItems);
  const idxMobs = norm.indexOf('mobs/');
  if (idxMobs !== -1) return norm.slice(idxMobs);
  const idxBg = norm.indexOf('begraund/');
  if (idxBg !== -1) return norm.slice(idxBg);

  const fileName = path.posix.basename(norm);
  const baseNoExt = fileName.replace(/\.[^.]+$/, '');
  if (/^B_\d+_high_resolution$/i.test(baseNoExt)) {
    return `mobs/${fileName}`;
  }
  if (SERVER_ITEM_FOLDER_MAP[baseNoExt]) {
    return `items/${SERVER_ITEM_FOLDER_MAP[baseNoExt]}/${fileName}`;
  }
  if (fileName === 'grave.png' || fileName === 'throne.png') {
    return `begraund/${fileName}`;
  }
  return fileName;
}

function extractZipBufferToStatic(buf: Buffer): string[] {
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Некорректный ZIP-архив');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  let ptr = cdOffset;
  const extractedPaths: string[] = [];

  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > buf.length || buf.readUInt32LE(ptr) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(ptr + 10);
    const compressedSize = buf.readUInt32LE(ptr + 20);
    const fileNameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOffset = buf.readUInt32LE(ptr + 42);
    const entryName = buf.subarray(ptr + 46, ptr + 46 + fileNameLen).toString('utf-8');
    ptr += 46 + fileNameLen + extraLen + commentLen;

    const relTarget = normalizeZipEntryPath(entryName);
    if (!relTarget) continue;

    if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      continue;
    }
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedData = buf.subarray(dataStart, dataStart + compressedSize);

    let fileBuffer: Buffer | null = null;
    if (compressionMethod === 0) {
      fileBuffer = compressedData;
    } else if (compressionMethod === 8) {
      fileBuffer = zlib.inflateRawSync(compressedData);
    }

    if (fileBuffer) {
      const cleanRel = relTarget.replace(/\.\./g, '');
      const fullDest = path.resolve(STATIC_DIR, cleanRel);
      if (fullDest.startsWith(STATIC_DIR + path.sep)) {
        fs.mkdirSync(path.dirname(fullDest), { recursive: true });
        fs.writeFileSync(fullDest, fileBuffer);
        extractedPaths.push(cleanRel);
      }
    }
  }
  return extractedPaths;
}

// POST /api/upload-static-zip (unpacks a .zip archive of the static folder or GitHub repo zip)
app.post('/api/upload-static-zip', (req, res) => {
  if (!isAuthorizedStaticAdmin(req)) {
    res.status(403).json({ status: 'error', message: 'Forbidden: valid X-Admin-Secret required' });
    return;
  }
  try {
    const { base64Zip } = req.body || {};
    if (!base64Zip) {
      res.status(400).json({ status: 'error', message: 'Missing base64Zip' });
      return;
    }
    const rawBase64 = String(base64Zip).replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(rawBase64, 'base64');
    const extractedPaths = extractZipBufferToStatic(buf);
    res.json({ status: 'ok', extracted: extractedPaths, count: extractedPaths.length });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});

// POST /api/import-github-static (downloads repo zipball directly from GitHub and extracts static images)
app.post('/api/import-github-static', async (req, res) => {
  if (!isAuthorizedStaticAdmin(req)) {
    res.status(403).json({ status: 'error', message: 'Forbidden: valid X-Admin-Secret required' });
    return;
  }
  try {
    const { repoUrl, branch = 'main', githubToken = '' } = req.body || {};
    const rawInput = String(repoUrl || 'eugenepavinskiy-commits/arena-webapp').trim();
    const match = rawInput.match(/(?:github\.com\/)?([^/\s]+)\/([^/\s?#]+)/i);
    if (!match) {
      res.status(400).json({
        status: 'error',
        message: 'Укажите ссылку на репозиторий в формате https://github.com/owner/repo',
      });
      return;
    }
    const owner = match[1];
    const repo = match[2].replace(/\.git$/i, '');
    const cleanBranch = String(branch || 'main').trim() || 'main';

    const headers: Record<string, string> = {
      'User-Agent': 'Arena-RPG-Asset-Importer',
      Accept: 'application/vnd.github+json',
    };
    if (githubToken && String(githubToken).trim()) {
      headers['Authorization'] = `Bearer ${String(githubToken).trim()}`;
    }

    const zipUrl = `https://api.github.com/repos/${owner}/${repo}/zipball/${cleanBranch}`;
    const ghRes = await fetch(zipUrl, { headers });

    if (!ghRes.ok) {
      res.status(ghRes.status).json({
        status: 'error',
        message:
          ghRes.status === 404
            ? `Репозиторий ${owner}/${repo} не найден или является приватным. Если он приватный — укажите GitHub Token, либо скачайте ZIP на странице GitHub (Code -> Download ZIP) и загрузите его кнопкой «Загрузить архивом (.ZIP)».`
            : `Ошибка GitHub API (${ghRes.status})`,
      });
      return;
    }

    const arrayBuf = await ghRes.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    const extractedPaths = extractZipBufferToStatic(buf);
    res.json({
      status: 'ok',
      extracted: extractedPaths,
      count: extractedPaths.length,
      repo: `${owner}/${repo}`,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: String(err) });
  }
});

// ============================================================================
// TELEGRAM BOT WEBHOOK & LONG-POLLING AUTO-START HANDLER
// Works on Render.com, Koyeb, HuggingFace Spaces, Fly.io, Amvera & Railway
// ============================================================================
function resolvePublicWebAppUrl(): string {
  return (
    process.env.PUBLIC_WEBAPP_URL ||
    detectedAmveraOrigin ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.KOYEB_PUBLIC_DOMAIN ? `https://${process.env.KOYEB_PUBLIC_DOMAIN}` : '') ||
    (process.env.SPACE_HOST ? `https://${process.env.SPACE_HOST}` : '') ||
    (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : '') ||
    process.env.APP_URL ||
    'https://ais-pre-vxvce4ox6ffylkexkbusag-571430395877.europe-west2.run.app'
  );
}

async function handleTelegramBotUpdate(update: Record<string, any>) {
  const botToken = process.env.BOT_TOKEN;
  if (!botToken || !update) return;

  const publicUrl = resolvePublicWebAppUrl();

  try {
    // 1. Handle Telegram Stars / Payments 2.0 pre_checkout_query
    if (update.pre_checkout_query?.id) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerPreCheckoutQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pre_checkout_query_id: update.pre_checkout_query.id,
          ok: true,
        }),
      });
      return;
    }

    const msg = update.message;

    // 2. Handle verified Telegram successful_payment (Telegram Stars XTR & RUB Provider)
    if (msg?.successful_payment) {
      const sp = msg.successful_payment;
      const chargeId = String(sp.telegram_payment_charge_id || `TG_${Date.now()}`);
      let parsedPayload: { orderId?: string; playerId?: string; gems?: number } = {};
      try {
        parsedPayload = JSON.parse(sp.invoice_payload || '{}');
      } catch {
        // fallback
      }

      const orderId = parsedPayload.orderId;
      if (orderId && paymentsDb[orderId]) {
        const ord = paymentsDb[orderId];
        if (ord.status !== 'paid') {
          ord.status = 'paid';
          ord.paidAt = Date.now();
          ord.telegramChargeId = chargeId;
          ord.providerChargeId = String(sp.provider_payment_charge_id || '');
          savePaymentsDb(paymentsDb);
          creditGemsToPlayerInDb(ord.playerId, ord.gemsAmount);
        }
      } else if (msg.from?.id) {
        const fallbackPlayerId = parsedPayload.playerId || `tg_${msg.from.id}`;
        const fallbackGems = Number(parsedPayload.gems || 100);
        creditGemsToPlayerInDb(fallbackPlayerId, fallbackGems);
      }

      if (msg.chat?.id) {
        const creditedGems =
          (orderId && paymentsDb[orderId]?.gemsAmount) || parsedPayload.gems || 100;
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: msg.chat.id,
            text:
              `✅ *Оплата успешно подтверждена сервером Telegram!*\n\n` +
              `💎 Начислено: *+${creditedGems} Алмазов*\n` +
              `🧾 Квитанция Telegram: \`${chargeId}\`\n\n` +
              `Алмазы уже добавлены вашему герою!`,
            parse_mode: 'Markdown',
          }),
        });
      }
      return;
    }

    // 3. Handle Admin manual order approval command: /pay_approve ORD-XXXX (Strictly restricted to ADMIN_TELEGRAM_ID or auto-bound admin)
    if (msg?.chat?.id && typeof msg.text === 'string' && msg.text.startsWith('/pay_approve')) {
      const adminId = String(process.env.ADMIN_TELEGRAM_ID || serverVault.adminTelegramId || '').trim();
      const senderId = String(msg.from?.id || '');
      const chatId = String(msg.chat?.id || '');
      if (!adminId || (senderId !== adminId && chatId !== adminId)) {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: msg.chat.id,
            text: `⛔ Доступ запрещён. Команда \`/pay_approve\` доступна только администратору проекта.`,
            parse_mode: 'Markdown',
          }),
        });
        return;
      }
      const parts = msg.text.trim().split(/\s+/);
      const targetOrderId = (parts[1] || '').toUpperCase();
      const ord = paymentsDb[targetOrderId];
      if (!ord) {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: msg.chat.id,
            text: `⚠️ Заказ \`${targetOrderId}\` не найден.`,
            parse_mode: 'Markdown',
          }),
        });
        return;
      }
      if (ord.status !== 'paid') {
        ord.status = 'paid';
        ord.paidAt = Date.now();
        ord.telegramChargeId = `ADMIN_APPROVED_${Date.now()}`;
        savePaymentsDb(paymentsDb);
        creditGemsToPlayerInDb(ord.playerId, ord.gemsAmount);
      }
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: msg.chat.id,
          text: `✅ Заказ *#${ord.orderId}* подтверждён! Игроку *${ord.playerName}* начислено *+${ord.gemsAmount} 💎*.`,
          parse_mode: 'Markdown',
        }),
      });
      return;
    }

    // 4. Handle /start command with Mini App Launch Button & Auto-Admin Binding for First Owner
    if (msg?.chat?.id && typeof msg.text === 'string' && msg.text.startsWith('/start')) {
      if (!serverVault.adminTelegramId && !process.env.ADMIN_TELEGRAM_ID && msg.from?.id) {
        serverVault.adminTelegramId = String(msg.from.id);
        saveServerVault(serverVault);
      }
      const firstName = msg.from?.first_name || 'Гладиатор';
      const replyMarkup = publicUrl.startsWith('https://')
        ? {
            inline_keyboard: [
              [
                {
                  text: '⚔️ Играть в Кровь и Клятва: Арена',
                  web_app: { url: publicUrl },
                },
              ],
            ],
          }
        : undefined;

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: msg.chat.id,
          text:
            `⚔️ *Приветствуем в Колизее Вечности, ${firstName}!*\n\n` +
            `*Кровь и Клятва: Арена Легенд* — тёмно-фэнтезийная онлайн-RPG в Telegram:\n` +
            `• 🛡️ 4 Класса и 16 Подклассов (Рыцарь, Берсерк, Тень, Следопыт)\n` +
            `• 🕵️ Тайный Торговец Бездны с ежедневным обновлением реликвий\n` +
            `• 🏰 Клановые Осады, живой чат Ордена и PvP с реальными игроками\n` +
            `• ☁️ Прямое хранение прогресса на серверах Telegram Cloud\n\n` +
            `Нажми кнопку ниже, чтобы войти в Вечную Башню! 👇`,
          parse_mode: 'Markdown',
          reply_markup: replyMarkup,
        }),
      });
    }
  } catch {
    // Ignore telegram network errors
  }
}

// POST /api/telegram-webhook
app.post('/api/telegram-webhook', async (req, res) => {
  await handleTelegramBotUpdate(req.body);
  res.json({ ok: true });
});

let lastTelegramUpdateId = 0;

async function startTelegramBotService() {
  const botToken = process.env.BOT_TOKEN;
  if (!botToken) return;
  const publicUrl = resolvePublicWebAppUrl();

  try {
    // Automatically detect BOT_USERNAME from Telegram getMe API so user never has to configure it manually
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
    const meData = (await meRes.json()) as { ok?: boolean; result?: { username?: string } };
    if (meData.ok && meData.result?.username) {
      serverVault.botUsername = meData.result.username;
      saveServerVault(serverVault);
    }

    if (publicUrl && publicUrl.startsWith('https://')) {
      await fetch(`https://api.telegram.org/bot${botToken}/setChatMenuButton`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_button: {
            type: 'web_app',
            text: '⚔️ В Бой',
            web_app: { url: publicUrl },
          },
        }),
      });
    }

    // Delete any stale webhook and start reliable Long-Polling so /start works on any free host
    await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`, {
      method: 'POST',
    });

    const pollUpdates = async () => {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${botToken}/getUpdates?offset=${lastTelegramUpdateId + 1}&timeout=15`
        );
        const data = (await res.json()) as { ok?: boolean; result?: Array<Record<string, any>> };
        if (data.ok && Array.isArray(data.result)) {
          for (const upd of data.result) {
            if (typeof upd.update_id === 'number' && upd.update_id > lastTelegramUpdateId) {
              lastTelegramUpdateId = upd.update_id;
            }
            await handleTelegramBotUpdate(upd);
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        setTimeout(pollUpdates, 2500);
      }
    };

    pollUpdates();
    console.log(`[Telegram Bot] Active & bound to WebApp URL: ${publicUrl}`);
  } catch (err) {
    console.warn('[Telegram Bot] Startup warning:', err);
  }
}

async function startServer() {
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    process.env.AMVERA === '1' ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.RAILWAY_ENVIRONMENT);

  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Arena RPG Full-Stack Server + WebSockets running on http://0.0.0.0:${PORT}`);
    startTelegramBotService();
  });
}

startServer();
