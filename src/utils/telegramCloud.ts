// ============================================================================
// OFFICIAL TELEGRAM CLOUD STORAGE ENGINE (window.Telegram.WebApp.CloudStorage)
// Stores full player progress (Hero, Equipment, Custom Items, Secret Merchant)
// directly on Telegram's Cloud Servers using multi-key chunking (4096-byte limit safe).
// ============================================================================

export interface TelegramCloudStorageApi {
  setItem: (
    key: string,
    value: string,
    callback?: (error: string | null, stored?: boolean) => void
  ) => void;
  getItem: (
    key: string,
    callback: (error: string | null, value?: string) => void
  ) => void;
  getItems: (
    keys: string[],
    callback: (error: string | null, values?: Record<string, string>) => void
  ) => void;
  removeItem: (
    key: string,
    callback?: (error: string | null, removed?: boolean) => void
  ) => void;
  removeItems: (
    keys: string[],
    callback?: (error: string | null, removed?: boolean) => void
  ) => void;
  getKeys: (
    callback: (error: string | null, keys?: string[]) => void
  ) => void;
}

export interface TelegramCloudMeta {
  v: number;
  chunks: number;
  updatedAt: number;
  playerId: string;
  name: string;
  level: number;
  rating: number;
}

export interface FullGameCloudPayload<THero = unknown, TItems = unknown> {
  hero: THero;
  customItems: TItems;
  secretShopRaw?: string | null;
  updatedAt: number;
}

const META_KEY = 'ar_tg_meta_v2';
const CHUNK_PREFIX = 'ar_tg_c_';
// Telegram CloudStorage max value length per key is 4096 chars; 3400 is safe for UTF-8/escaped JSON
const CHUNK_SIZE = 3400;

export function getTelegramCloudStorage(): TelegramCloudStorageApi | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as unknown as {
    Telegram?: {
      WebApp?: {
        CloudStorage?: TelegramCloudStorageApi;
        isVersionAtLeast?: (ver: string) => boolean;
      };
    };
  }).Telegram?.WebApp;

  if (!tg || !tg.CloudStorage) return null;
  if (typeof tg.isVersionAtLeast === 'function' && !tg.isVersionAtLeast('6.9')) {
    return null;
  }
  return tg.CloudStorage;
}

export function isTelegramWebAppEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  return Boolean(tgUser?.id);
}

/**
 * Returns a real, unique player identity:
 * - Inside Telegram Mini App: uses the authenticated Telegram user ID (`tg_<id>`) and real Telegram name/username
 * - Outside Telegram (web browser test): generates a unique persistent player UUID in localStorage so no two players collide
 */
export function getRealPlayerIdentity(): {
  id: string;
  telegramId: number | null;
  name: string;
  username: string;
  telegramTag: string;
  isTelegramNative: boolean;
} {
  if (typeof window !== 'undefined') {
    const savedBoundTag = localStorage.getItem('arena_bound_tg_tag_v1') || '';
    const savedCustomName = localStorage.getItem('arena_real_player_name_v2') || '';
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;

    if (tgUser && tgUser.id) {
      const rawUsername = tgUser.username?.trim() || savedBoundTag.replace(/^@/, '').trim();
      const telegramTag = rawUsername ? `@${rawUsername}` : '';
      const firstName = tgUser.first_name?.trim() || '';
      // Automatically bind Telegram @username tag to character nickname
      const displayName =
        savedCustomName && !savedCustomName.startsWith('Гладиатор')
          ? savedCustomName
          : telegramTag && firstName
          ? `${firstName} (${telegramTag})`
          : telegramTag || firstName || `Гладиатор #${String(tgUser.id).slice(-4)}`;

      return {
        id: `tg_${tgUser.id}`,
        telegramId: tgUser.id,
        name: displayName,
        username: rawUsername,
        telegramTag,
        isTelegramNative: true,
      };
    }

    try {
      let webId = localStorage.getItem('arena_real_player_uid_v2');
      let webName = savedCustomName;
      const cleanTag = savedBoundTag.replace(/^@/, '').trim();
      const telegramTag = cleanTag ? `@${cleanTag}` : '';

      if (!webId || webId === 'local_gladiator_1') {
        const randSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
        webId = `player_${Date.now().toString(36)}_${randSuffix}`;
        localStorage.setItem('arena_real_player_uid_v2', webId);
      }
      if (!webName) {
        const shortTag = webId.slice(-4).toUpperCase();
        webName = telegramTag || `Гладиатор #${shortTag}`;
        localStorage.setItem('arena_real_player_name_v2', webName);
      }
      return {
        id: webId,
        telegramId: null,
        name: webName,
        username: cleanTag,
        telegramTag,
        isTelegramNative: false,
      };
    } catch {
      // ignore storage error
    }
  }

  return {
    id: `player_${Date.now().toString(36)}`,
    telegramId: null,
    name: 'Гладиатор',
    username: '',
    telegramTag: '',
    isTelegramNative: false,
  };
}

export function bindTelegramTagToHeroName(
  rawTagOrUsername: string,
  customDisplayMode: 'tag_only' | 'name_and_tag' = 'tag_only',
  baseName?: string
): { finalName: string; telegramTag: string } {
  const tgUser = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initDataUnsafe?.user : undefined;
  const cleaned = rawTagOrUsername.trim().replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').trim();
  const autoTgUsername = tgUser?.username?.trim() || '';
  const effectiveUsername = cleaned || autoTgUsername;
  const telegramTag = effectiveUsername ? `@${effectiveUsername}` : '';

  const firstName = baseName?.replace(/\s*\(@[^)]+\)\s*$/, '').trim() || tgUser?.first_name?.trim() || '';
  let finalName = telegramTag || firstName || 'Гладиатор';
  if (customDisplayMode === 'name_and_tag' && firstName && telegramTag && firstName !== telegramTag) {
    finalName = `${firstName} (${telegramTag})`;
  }

  try {
    if (telegramTag) {
      localStorage.setItem('arena_bound_tg_tag_v1', telegramTag);
    }
    localStorage.setItem('arena_real_player_name_v2', finalName);
  } catch {
    // ignore
  }

  return { finalName, telegramTag };
}

function setCloudItemAsync(
  cloud: TelegramCloudStorageApi,
  key: string,
  value: string
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      cloud.setItem(key, value, (err, stored) => {
        resolve(!err && Boolean(stored));
      });
    } catch {
      resolve(false);
    }
  });
}

function getCloudItemAsync(
  cloud: TelegramCloudStorageApi,
  key: string
): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      cloud.getItem(key, (err, val) => {
        if (err || !val) resolve(null);
        else resolve(val);
      });
    } catch {
      resolve(null);
    }
  });
}

function getCloudItemsAsync(
  cloud: TelegramCloudStorageApi,
  keys: string[]
): Promise<Record<string, string> | null> {
  return new Promise((resolve) => {
    try {
      cloud.getItems(keys, (err, vals) => {
        if (err || !vals) resolve(null);
        else resolve(vals);
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Saves full player state directly to Telegram's CloudStorage servers (chunked across keys).
 */
export async function saveToTelegramCloudServers<THero extends {
  id: string;
  name: string;
  level: number;
  rating: number;
}>(
  hero: THero,
  customItems: Record<string, unknown>,
  secretShopRaw?: string | null
): Promise<{ ok: boolean; chunksCount: number; via: 'telegram_cloud' | 'server_fallback' }> {
  const cloud = getTelegramCloudStorage();
  if (!cloud) {
    return { ok: false, chunksCount: 0, via: 'server_fallback' };
  }

  try {
    const payload: FullGameCloudPayload<THero, Record<string, unknown>> = {
      hero,
      customItems,
      secretShopRaw: secretShopRaw || null,
      updatedAt: Date.now(),
    };

    const serialized = JSON.stringify(payload);
    const chunks: string[] = [];
    for (let i = 0; i < serialized.length; i += CHUNK_SIZE) {
      chunks.push(serialized.slice(i, i + CHUNK_SIZE));
    }

    // Limit to 32 chunks max (~110 KB)
    if (chunks.length > 32) {
      return { ok: false, chunksCount: chunks.length, via: 'server_fallback' };
    }

    for (let idx = 0; idx < chunks.length; idx++) {
      const ok = await setCloudItemAsync(cloud, `${CHUNK_PREFIX}${idx}`, chunks[idx]);
      if (!ok) {
        return { ok: false, chunksCount: idx, via: 'server_fallback' };
      }
    }

    const meta: TelegramCloudMeta = {
      v: 2,
      chunks: chunks.length,
      updatedAt: payload.updatedAt,
      playerId: hero.id,
      name: hero.name,
      level: hero.level,
      rating: hero.rating,
    };

    const metaOk = await setCloudItemAsync(cloud, META_KEY, JSON.stringify(meta));
    return {
      ok: metaOk,
      chunksCount: chunks.length,
      via: metaOk ? 'telegram_cloud' : 'server_fallback',
    };
  } catch {
    return { ok: false, chunksCount: 0, via: 'server_fallback' };
  }
}

/**
 * Loads full player state directly from Telegram's CloudStorage servers.
 */
export async function loadFromTelegramCloudServers<
  THero = unknown,
  TItems = Record<string, unknown>
>(): Promise<{
  ok: boolean;
  meta?: TelegramCloudMeta;
  payload?: FullGameCloudPayload<THero, TItems>;
}> {
  const cloud = getTelegramCloudStorage();
  if (!cloud) return { ok: false };

  try {
    const rawMeta = await getCloudItemAsync(cloud, META_KEY);
    if (!rawMeta) return { ok: false };

    const meta = JSON.parse(rawMeta) as TelegramCloudMeta;
    if (!meta || !meta.chunks || meta.chunks <= 0) return { ok: false };

    const chunkKeys: string[] = [];
    for (let i = 0; i < meta.chunks; i++) {
      chunkKeys.push(`${CHUNK_PREFIX}${i}`);
    }

    const chunkMap = await getCloudItemsAsync(cloud, chunkKeys);
    if (!chunkMap) return { ok: false };

    let fullJson = '';
    for (let i = 0; i < meta.chunks; i++) {
      const part = chunkMap[`${CHUNK_PREFIX}${i}`];
      if (typeof part !== 'string') return { ok: false };
      fullJson += part;
    }

    const payload = JSON.parse(fullJson) as FullGameCloudPayload<THero, TItems>;
    if (!payload || !payload.hero) return { ok: false };

    return {
      ok: true,
      meta,
      payload,
    };
  } catch {
    return { ok: false };
  }
}
