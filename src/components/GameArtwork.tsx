import React, { useState, useEffect } from 'react';
import { GameItem, Rarity, ITEM_IMG_FOLDER_MAP } from '../data/gameData';

// Reactive asset configuration store so all ItemIconGraphic & MonsterPortraitSvg instances update immediately
interface AssetConfigState {
  staticBaseUrl: string;
  useExternalUrl: boolean;
  uploadedFiles: Set<string>;
  version: number;
}

const assetStore: AssetConfigState = {
  staticBaseUrl: localStorage.getItem('arena_custom_static_url') || '/static',
  useExternalUrl: Boolean(localStorage.getItem('arena_use_external_static_url') === 'true'),
  uploadedFiles: new Set<string>(),
  version: 0,
};

const listeners = new Set<() => void>();

export function notifyAssetStoreUpdate() {
  assetStore.version += 1;
  listeners.forEach((fn) => fn());
}

export function setCustomStaticBaseUrl(url: string, useExternal: boolean) {
  const cleaned = url.trim().replace(/\/+$/, '') || '/static';
  assetStore.staticBaseUrl = cleaned;
  assetStore.useExternalUrl = useExternal;
  try {
    localStorage.setItem('arena_custom_static_url', cleaned);
    localStorage.setItem('arena_use_external_static_url', String(useExternal));
  } catch {
    // Ignore storage error
  }
  notifyAssetStoreUpdate();
}

export function registerUploadedStaticFiles(files: string[]) {
  assetStore.uploadedFiles = new Set(files.map((f) => f.replace(/^\/+/, '').replace(/^static\//, '')));
  notifyAssetStoreUpdate();
}

export function addUploadedStaticFile(relPath: string) {
  assetStore.uploadedFiles.add(relPath.replace(/^\/+/, '').replace(/^static\//, ''));
  notifyAssetStoreUpdate();
}

export function getAssetStoreSnapshot() {
  return {
    staticBaseUrl: assetStore.staticBaseUrl,
    useExternalUrl: assetStore.useExternalUrl,
    uploadedFiles: Array.from(assetStore.uploadedFiles),
    version: assetStore.version,
  };
}

export function useAssetStore() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);
  return getAssetStoreSnapshot();
}

/**
 * Resolves the exact item relative path from original game.js:
 * `items/${folder}/${imgId}.png`
 */
export function resolveItemRelativePath(item: GameItem): string | null {
  if (!item || item.id === 'blocked') return null;

  let imgId = item.imageId || '';
  if (!imgId) {
    if (item.imgPool && item.imgPool.length > 0) {
      imgId = item.imgPool[0];
    } else if (item.id.startsWith('pot_') || item.id.startsWith('scroll_')) {
      imgId = item.id;
    } else if (item.id.includes('shields_v2_')) {
      const parts = item.id.split('_');
      imgId = `${parts[0]}_${parts[1]}_${parts[2]}`;
    } else {
      const basePrefix = item.id.split('_upg_')[0].split('_rfg_')[0];
      if (basePrefix.startsWith('base_greatsword')) imgId = 'two_handed_1';
      else if (basePrefix.startsWith('base_bow')) imgId = '33616';
      else if (basePrefix.startsWith('base_sword')) imgId = 'sword_1';
      else if (basePrefix.startsWith('base_dagger')) imgId = '86389';
      else if (basePrefix.startsWith('base_chest')) imgId = 'chest_1';
      else if (basePrefix.startsWith('base_shield')) imgId = 'shield_1';
      else if (basePrefix.startsWith('base_head')) imgId = 'head_1';
      else if (basePrefix.startsWith('base_boots')) imgId = 'boots_1';
      else if (basePrefix.startsWith('base_ring')) imgId = 'ring_1';
      else if (basePrefix.startsWith('base_belt')) imgId = 'belt_1';
      else if (basePrefix.startsWith('base_amulet')) imgId = 'amulet_1';
      else imgId = item.id.split('_')[0];
    }
  }

  if (!imgId || imgId === 'base') return null;
  const folder = ITEM_IMG_FOLDER_MAP[imgId] || item.type;
  return `items/${folder}/${imgId}.png`;
}

/**
 * Resolves the exact monster relative path from original game.js:
 * `mobs/B_${mobId}_high_resolution.png`
 */
export function resolveMonsterRelativePath(mobId?: number): string | null {
  if (!mobId) return null;
  return `mobs/B_${mobId}_high_resolution.png`;
}

export const RARITY_COLORS: Record<
  Rarity,
  { border: string; bg: string; text: string; glow: string; label: string; hex: string }
> = {
  common: {
    border: 'border-zinc-500/80',
    bg: 'bg-[radial-gradient(circle_at_50%_50%,rgba(113,113,122,0.25)_0%,rgba(14,13,18,0.96)_78%)]',
    text: 'text-zinc-300',
    glow: 'shadow-[inset_0_0_12px_rgba(161,161,170,0.18)]',
    label: 'Обычный',
    hex: '#a1a1aa',
  },
  rare: {
    border: 'border-sky-400/90',
    bg: 'bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.32)_0%,rgba(10,18,32,0.96)_78%)]',
    text: 'text-sky-400',
    glow: 'shadow-[0_0_14px_rgba(56,189,248,0.28),inset_0_0_14px_rgba(56,189,248,0.22)]',
    label: 'Редкий',
    hex: '#38bdf8',
  },
  epic: {
    border: 'border-purple-400/90',
    bg: 'bg-[radial-gradient(circle_at_50%_50%,rgba(192,132,252,0.36)_0%,rgba(22,11,36,0.96)_78%)]',
    text: 'text-purple-300',
    glow: 'shadow-[0_0_16px_rgba(168,85,247,0.35),inset_0_0_16px_rgba(168,85,247,0.25)]',
    label: 'Эпический',
    hex: '#c084fc',
  },
  legendary: {
    border: 'border-amber-400',
    bg: 'bg-[radial-gradient(circle_at_50%_50%,rgba(251,191,36,0.42)_0%,rgba(34,20,8,0.96)_78%)]',
    text: 'text-amber-300',
    glow: 'shadow-[0_0_18px_rgba(251,191,36,0.45),inset_0_0_18px_rgba(251,191,36,0.28)]',
    label: 'Легендарный',
    hex: '#fbbf24',
  },
  relic: {
    border: 'border-rose-500',
    bg: 'bg-[radial-gradient(circle_at_50%_50%,rgba(244,63,94,0.48)_0%,rgba(38,10,18,0.96)_78%)]',
    text: 'text-rose-400',
    glow: 'shadow-[0_0_22px_rgba(244,63,94,0.55),inset_0_0_18px_rgba(244,63,94,0.32)]',
    label: 'Реликвия',
    hex: '#f43f5e',
  },
};

export const ItemIconGraphic: React.FC<{ item: GameItem; size?: 'sm' | 'md' | 'lg' }> = ({
  item,
  size = 'md',
}) => {
  const { staticBaseUrl, version } = useAssetStore();
  const [imgFailed, setImgFailed] = useState(false);

  const relPath = resolveItemRelativePath(item);

  useEffect(() => {
    setImgFailed(false);
  }, [relPath, staticBaseUrl, version]);

  const rInfo = RARITY_COLORS[item.rarity] || RARITY_COLORS.common;
  const strokeColor = rInfo.hex;
  const dim =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';

  if (relPath && !imgFailed) {
    const fullSrc = `${staticBaseUrl}/${relPath}`;
    return (
      <div className="relative flex items-center justify-center select-none w-full h-full">
        {/* Subtle rarity aura glow behind transparent item PNG */}
        <div
          className="absolute inset-1 rounded-full blur-[6px] opacity-60 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${strokeColor}55 0%, transparent 72%)`,
          }}
        />
        <img
          src={fullSrc}
          alt={item.name}
          onError={() => setImgFailed(true)}
          className={`${dim} relative z-10 object-contain transition-transform duration-200 group-hover:scale-110 drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]`}
        />
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center select-none">
      <svg
        viewBox="0 0 64 64"
        className={`${dim} drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]`}
        fill="none"
      >
        <defs>
          <radialGradient id={`grad-${item.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="28" fill={`url(#grad-${item.id})`} />
        {item.type === 'weapon1' || item.type === 'two_handed' ? (
          <g stroke={strokeColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 50L24 40M12 52L18 46" />
            <path d="M19 35L29 45" />
            <path d="M23 39L49 13L53 11L51 15L25 41" fill={strokeColor} fillOpacity="0.25" />
          </g>
        ) : item.type === 'weapon2' ? (
          <g stroke={strokeColor} strokeWidth="2.6" strokeLinejoin="round">
            <path
              d="M32 10L50 17V31C50 43 42 51 32 55C22 51 14 43 14 31V17L32 10Z"
              fill={strokeColor}
              fillOpacity="0.22"
            />
            <path d="M32 16V48M20 27H44" strokeOpacity="0.7" />
          </g>
        ) : item.type === 'chest' ? (
          <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
            <path
              d="M20 14L26 19H38L44 14L52 22L46 30V50H18V30L12 22L20 14Z"
              fill={strokeColor}
              fillOpacity="0.22"
            />
            <path d="M32 19V50M23 31H41" strokeOpacity="0.6" />
          </g>
        ) : item.type === 'head' ? (
          <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
            <path
              d="M16 36V26C16 17 23 11 32 11C41 11 48 17 48 26V36L43 48H21L16 36Z"
              fill={strokeColor}
              fillOpacity="0.22"
            />
            <path d="M22 31H42M32 22V44" />
          </g>
        ) : item.type === 'boots' ? (
          <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
            <path
              d="M22 14H36V36L48 42V50H18V40L22 34V14Z"
              fill={strokeColor}
              fillOpacity="0.22"
            />
          </g>
        ) : item.type === 'ring' ? (
          <g stroke={strokeColor} strokeWidth="3">
            <circle cx="32" cy="35" r="14" fill={strokeColor} fillOpacity="0.15" />
            <polygon points="32,12 39,19 32,24 25,19" fill={strokeColor} />
          </g>
        ) : item.type === 'amulet' ? (
          <g stroke={strokeColor} strokeWidth="2.4">
            <path d="M20 14C20 24 26 28 32 30C38 28 44 24 44 14" />
            <polygon
              points="32,28 42,40 32,52 22,40"
              fill={strokeColor}
              fillOpacity="0.32"
            />
          </g>
        ) : item.type === 'belt' ? (
          <g stroke={strokeColor} strokeWidth="2.6" strokeLinejoin="round">
            <rect x="12" y="25" width="40" height="14" rx="4" fill={strokeColor} fillOpacity="0.2" />
            <rect x="26" y="22" width="12" height="20" rx="2" fill="#18181b" />
          </g>
        ) : (
          <g stroke={strokeColor} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M26 12H38M29 12V22L17 38C15 41 17 50 23 50H41C47 50 49 41 47 38L35 22V12" fill={strokeColor} fillOpacity="0.25" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const MonsterPortraitSvg: React.FC<{
  name: string;
  icon: string;
  mobId?: number;
  themeColor?: string;
  isBoss?: boolean;
  isMiniBoss?: boolean;
  playerAvatarUrl?: string;
  stageMode?: boolean;
}> = ({
  name,
  mobId,
  themeColor = '#ef4444',
  isBoss,
  isMiniBoss,
  playerAvatarUrl,
  stageMode = false,
}) => {
  const { staticBaseUrl, version } = useAssetStore();
  const [imgFailed, setImgFailed] = useState(false);

  const relPath = resolveMonsterRelativePath(mobId);

  useEffect(() => {
    setImgFailed(false);
  }, [relPath, staticBaseUrl, version]);

  if (playerAvatarUrl) {
    return (
      <img
        src={playerAvatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    );
  }

  const fallbackPath = `${staticBaseUrl}/mobs/B_${((mobId || 1) % 30) + 1}_high_resolution.png`;

  if ((relPath && !imgFailed) || fallbackPath) {
    const srcToUse = relPath && !imgFailed ? `${staticBaseUrl}/${relPath}` : fallbackPath;
    if (stageMode) {
      return (
        <div className="relative w-full h-full flex items-center justify-center select-none">
          <div
            className="absolute bottom-1 w-3/4 h-4 rounded-full blur-md pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse, rgba(0,0,0,0.92) 0%, transparent 75%)',
            }}
          />
          <div
            className="absolute inset-2 rounded-full blur-xl opacity-45 pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${themeColor}66 0%, transparent 70%)`,
            }}
          />
          <img
            src={srcToUse}
            alt={name}
            onError={() => setImgFailed(true)}
            className="relative z-10 w-full h-full object-contain animate-boss-breathe drop-shadow-[0_10px_20px_rgba(0,0,0,0.95)]"
          />
        </div>
      );
    }

    return (
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${themeColor}38 0%, #09090b 85%)`,
        }}
      >
        <img
          src={srcToUse}
          alt={name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-1 drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-zinc-950 overflow-hidden select-none">
      <svg viewBox="0 0 160 160" className="w-full h-full" fill="none">
        <circle cx="80" cy="78" r="44" stroke={themeColor} strokeOpacity="0.5" strokeWidth="2" />
        {(isBoss || isMiniBoss) && (
          <g stroke={themeColor} strokeWidth="3" strokeLinecap="round">
            <path d="M58 50C42 38 38 22 46 14" />
            <path d="M102 50C118 38 122 22 114 14" />
          </g>
        )}
      </svg>
    </div>
  );
};

// ============================================================================
// AAA PAPERDOLL EMPTY SLOT SILHOUETTE ARTWORK (Replaces emoji placeholders)
// ============================================================================
const SLOT_SILHOUETTE_IMG_MAP: Record<string, string> = {
  head: 'items/head/head_1.png',
  chest: 'items/chest/chest_1.png',
  belt: 'items/belt/belt_1.png',
  boots: 'items/boots/boots_1.png',
  weapon1: 'items/weapon1/sword_1.png',
  weapon2: 'items/weapon2/shield_1.png',
  amulet: 'items/amulet/amulet_1.png',
  ring1: 'items/ring/ring_1.png',
  ring2: 'items/ring/ring_2.png',
};

export const SlotSilhouetteGraphic: React.FC<{ slotId: string }> = ({ slotId }) => {
  const { staticBaseUrl } = useAssetStore();
  const rel = SLOT_SILHOUETTE_IMG_MAP[slotId] || 'items/weapon1/sword_1.png';
  return (
    <div className="relative w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center select-none pointer-events-none">
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full opacity-35 group-hover:opacity-60 transition-opacity"
        fill="none"
      >
        <circle
          cx="20"
          cy="20"
          r="17"
          stroke="#d97706"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <polygon
          points="20,2 22,6 18,6"
          fill="#fbbf24"
          fillOpacity="0.5"
        />
      </svg>
      <img
        src={`${staticBaseUrl}/${rel}`}
        alt={slotId}
        className="w-6 h-6 sm:w-7 sm:h-7 object-contain opacity-25 brightness-75 sepia contrast-125 group-hover:opacity-45 transition-all"
      />
    </div>
  );
};

// ============================================================================
// AAA HERO TALENT ARTWORK MEDALLIONS (All 60 Talents across 4 Classes)
// ============================================================================
const TALENT_ART_MAP: Record<string, { img: string; badge: string; color: string }> = {
  // Knight (15 talents)
  k1a: { img: 'items/weapon2/shield_1.png', badge: '+6% ХИЛ', color: '#fbbf24' },
  k1b: { img: 'items/weapon2/shields_v2_33.png', badge: '+15% АТК', color: '#f59e0b' },
  k1c: { img: 'items/two_handed/two_handed_1.png', badge: '25% ПРОБ', color: '#eab308' },
  k2a: { img: 'items/chest/chest_4.png', badge: '+22% HP', color: '#10b981' },
  k2b: { img: 'items/weapon2/shields_v2_37.png', badge: '+30% ШИП', color: '#fbbf24' },
  k2c: { img: 'items/weapon2/shields_v2_39.png', badge: '25% СТАН', color: '#38bdf8' },
  k3a: { img: 'items/chest/64755.png', badge: '+25% БРОН', color: '#94a3b8' },
  k3b: { img: 'items/weapon1/90523.png', badge: '+18% УРОН', color: '#f43f5e' },
  k3c: { img: 'items/consumable/pot_heal_2.png', badge: '35% ХИЛ', color: '#34d399' },
  k4a: { img: 'items/head/54873.png', badge: '-40% КРИТ', color: '#fbbf24' },
  k4b: { img: 'items/weapon2/42540.png', badge: '+12% БЛОК', color: '#60a5fa' },
  k4c: { img: 'items/amulet/amulet_1.png', badge: '-1 ХОД КД', color: '#c084fc' },
  k5a: { img: 'items/chest/50560.png', badge: '+40% БРОН', color: '#f59e0b' },
  k5b: { img: 'items/weapon2/shields_v2_40.png', badge: '+45% ШИП', color: '#fbbf24' },
  k5c: { img: 'items/weapon1/61669.png', badge: '+35% ПРОБ', color: '#ef4444' },

  // Berserk (15 talents)
  b1a: { img: 'items/amulet/amulet_1.png', badge: '+12% ВАМП', color: '#f43f5e' },
  b1b: { img: 'items/weapon1/23564.png', badge: 'x2 КОМБО', color: '#fb923c' },
  b1c: { img: 'items/two_handed/two_handed_2.png', badge: '-2 БРОНИ', color: '#ef4444' },
  b2a: { img: 'items/chest/24119.png', badge: '+20% HP', color: '#10b981' },
  b2b: { img: 'items/weapon1/35056.png', badge: '+30% КРИТ', color: '#f43f5e' },
  b2c: { img: 'items/weapon1/47612.png', badge: '+35% УРОН', color: '#dc2626' },
  b3a: { img: 'items/consumable/41490.png', badge: '+5% РЕГЕН', color: '#34d399' },
  b3b: { img: 'mobs/B_7_high_resolution.png', badge: '+40% ГНЕВ', color: '#f43f5e' },
  b3c: { img: 'items/weapon1/sword_7.png', badge: '25% ПРОБ', color: '#fbbf24' },
  b4a: { img: 'items/head/61409.png', badge: '-18% УРОН', color: '#94a3b8' },
  b4b: { img: 'mobs/B_15_high_resolution.png', badge: 'ТРАНС', color: '#f97316' },
  b4c: { img: 'items/two_handed/two_handed_1.png', badge: '+20% КРИТ', color: '#e11d48' },
  b5a: { img: 'mobs/B_20_high_resolution.png', badge: '1 HP ЖИЗНЬ', color: '#f43f5e' },
  b5b: { img: 'mobs/B_11_high_resolution.png', badge: '+55% КРИТ', color: '#fbbf24' },
  b5c: { img: 'items/weapon1/90523.png', badge: '40% ПРОБ', color: '#ef4444' },

  // Shadow (15 talents)
  s1a: { img: 'items/boots/51613.png', badge: '+6% УВОР', color: '#38bdf8' },
  s1b: { img: 'items/weapon1/86389.png', badge: '+35% КРИТ', color: '#c084fc' },
  s1c: { img: 'items/consumable/39595.png', badge: 'ЯД 5% HP', color: '#22c55e' },
  s2a: { img: 'items/consumable/40824.png', badge: '+5% ХИЛ', color: '#34d399' },
  s2b: { img: 'mobs/B_12_high_resolution.png', badge: '50% БЛОК', color: '#a855f7' },
  s2c: { img: 'items/ring/18824.png', badge: '35% ХИЛ', color: '#10b981' },
  s3a: { img: 'items/boots/boots_1.png', badge: '+10% УВОР', color: '#38bdf8' },
  s3b: { img: 'items/weapon1/48635.png', badge: '+14% КРИТ', color: '#e879f9' },
  s3c: { img: 'mobs/B_19_high_resolution.png', badge: '+35% ЯД', color: '#4ade80' },
  s4a: { img: 'items/weapon1/20152.png', badge: '+55% КОНТР', color: '#c084fc' },
  s4b: { img: 'items/ring/25186.png', badge: '-1 ХОД КД', color: '#38bdf8' },
  s4c: { img: 'mobs/B_21_high_resolution.png', badge: '-18% АТК', color: '#a855f7' },
  s5a: { img: 'mobs/B_16_high_resolution.png', badge: 'МИН. 28%', color: '#60a5fa' },
  s5b: { img: 'mobs/B_13_high_resolution.png', badge: '+45% ДОБИВ', color: '#f43f5e' },
  s5c: { img: 'mobs/B_28_high_resolution.png', badge: 'x3 ЯД', color: '#22c55e' },

  // Ranger (15 talents)
  r1a: { img: 'items/head/60697.png', badge: '+20% КРИТ', color: '#10b981' },
  r1b: { img: 'items/ring/ring_3.png', badge: '+35% ЗОЛ.', color: '#fbbf24' },
  r1c: { img: 'items/boots/51613.png', badge: '4-Й ХОД', color: '#38bdf8' },
  r2a: { img: 'items/weapon1/33616.png', badge: '40% ПРОБ', color: '#34d399' },
  r2b: { img: 'items/amulet/amulet_1.png', badge: '+20% РЕЛ', color: '#f43f5e' },
  r2c: { img: 'items/belt/17271.png', badge: '+2 ХОДА', color: '#fbbf24' },
  r3a: { img: 'items/weapon1/sword_5.png', badge: '+18% УРОН', color: '#10b981' },
  r3b: { img: 'items/ring/25186.png', badge: '+35% 💎', color: '#38bdf8' },
  r3c: { img: 'items/boots/boots_1.png', badge: '+10% УВОР', color: '#60a5fa' },
  r4a: { img: 'items/head/41139.png', badge: '+35% КРИТ', color: '#f43f5e' },
  r4b: { img: 'items/chest/34215.png', badge: '-20% ЦЕНЫ', color: '#fbbf24' },
  r4c: { img: 'items/weapon2/65822.png', badge: '-15% БОСС', color: '#34d399' },
  r5a: { img: 'items/weapon1/20152.png', badge: '-25% БРОН', color: '#10b981' },
  r5b: { img: 'mobs/B_23_high_resolution.png', badge: '+25% ДРОП', color: '#fbbf24' },
  r5c: { img: 'mobs/B_22_high_resolution.png', badge: '14% ПРОМАХ', color: '#38bdf8' },
};

export const TalentArtGraphic: React.FC<{
  talentId: string;
  isSelected?: boolean;
  isLocked?: boolean;
}> = ({ talentId, isSelected, isLocked }) => {
  const { staticBaseUrl } = useAssetStore();
  const art = TALENT_ART_MAP[talentId] || {
    img: 'items/weapon1/sword_1.png',
    badge: 'РУНА',
    color: '#fbbf24',
  };

  return (
    <div className="flex items-center gap-2 mb-1 select-none">
      <div
        className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 transition-all ${
          isSelected
            ? 'border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.55)] scale-105'
            : isLocked
            ? 'border-zinc-800 grayscale opacity-60'
            : 'border-amber-500/40'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 45%, ${art.color}45 0%, #09090b 85%)`,
        }}
      >
        <svg
          viewBox="0 0 40 40"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          fill="none"
        >
          <circle
            cx="20"
            cy="20"
            r="17"
            stroke={art.color}
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        </svg>
        <img
          src={`${staticBaseUrl}/${art.img}`}
          alt={talentId}
          className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
        />
      </div>
      <span
        className="px-1.5 py-0.5 rounded text-[8px] font-mono-num font-extrabold uppercase tracking-wider border shrink-0"
        style={{
          borderColor: `${art.color}66`,
          backgroundColor: `${art.color}1a`,
          color: art.color,
        }}
      >
        {art.badge}
      </span>
    </div>
  );
};

// ============================================================================
// AAA CLAN TALENT ARTWORK MEDALLIONS ("Картинки талантов кланов")
// ============================================================================
export const ClanTalentArtGraphic: React.FC<{
  artImage: string;
  accentHex: string;
  level: number;
}> = ({ artImage, accentHex, level }) => {
  return (
    <div
      className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center overflow-hidden shrink-0 select-none shadow-[0_4px_15px_rgba(0,0,0,0.9)]"
      style={{
        borderColor: level > 0 ? accentHex : '#3f3f46',
        background: `radial-gradient(circle at 50% 45%, ${accentHex}55 0%, #09090b 85%)`,
        boxShadow: level > 0 ? `0 0 16px ${accentHex}40` : undefined,
      }}
    >
      {/* Ornate Runic Crest SVG Backdrop */}
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
        fill="none"
      >
        <polygon
          points="32,4 56,16 56,46 32,60 8,46 8,16"
          stroke={accentHex}
          strokeWidth="1.5"
          strokeOpacity="0.65"
          fill={accentHex}
          fillOpacity="0.08"
        />
        <circle
          cx="32"
          cy="32"
          r="21"
          stroke={accentHex}
          strokeWidth="1"
          strokeDasharray="4 2"
        />
      </svg>
      <img
        src={artImage}
        alt="Clan Talent Art"
        className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] transition-transform duration-300 group-hover:scale-110"
      />
      <span
        className="absolute bottom-0 right-0 px-1 py-0.2 rounded-tl-md text-[8px] font-mono-num font-extrabold text-zinc-950 z-20"
        style={{ backgroundColor: accentHex }}
      >
        Ур.{level}
      </span>
    </div>
  );
};

// ============================================================================
// AAA CLAN HERALDIC CREST ARTWORK & FACTION EMBLEMS
// ============================================================================
export const ClanCrestGraphic: React.FC<{
  clanId?: string;
  crestId?: string;
  bannerColor?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ clanId = 'clan_crimson_dawn', crestId, bannerColor, size = 'md' }) => {
  const { staticBaseUrl } = useAssetStore();
  const crestMap: Record<string, { img: string; color: string }> = {
    clan_crimson_dawn: {
      img: `${staticBaseUrl}/items/weapon2/shields_v2_40.png`,
      color: '#f43f5e',
    },
    clan_ash_legion: {
      img: `${staticBaseUrl}/mobs/B_21_high_resolution.png`,
      color: '#a855f7',
    },
    clan_iron_oath: {
      img: `${staticBaseUrl}/items/head/54873.png`,
      color: '#fbbf24',
    },
    clan_iron_bastion: {
      img: `${staticBaseUrl}/items/head/54873.png`,
      color: '#fbbf24',
    },
    clan_void_stalkers: {
      img: `${staticBaseUrl}/mobs/B_21_high_resolution.png`,
      color: '#a855f7',
    },
    crest_crimson: {
      img: `${staticBaseUrl}/items/weapon2/shields_v2_40.png`,
      color: '#f43f5e',
    },
    crest_golden: {
      img: `${staticBaseUrl}/items/head/54873.png`,
      color: '#fbbf24',
    },
    crest_void: {
      img: `${staticBaseUrl}/mobs/B_21_high_resolution.png`,
      color: '#a855f7',
    },
    crest_dragon: {
      img: `${staticBaseUrl}/mobs/B_29_high_resolution.png`,
      color: '#f97316',
    },
    crest_executioner: {
      img: `${staticBaseUrl}/items/two_handed/two_handed_2.png`,
      color: '#e11d48',
    },
    crest_phoenix: {
      img: `${staticBaseUrl}/items/weapon1/33616.png`,
      color: '#10b981',
    },
  };
  const key = crestId && crestMap[crestId] ? crestId : clanId;
  const cfg = crestMap[key] || {
    img: `${staticBaseUrl}/items/weapon2/42540.png`,
    color: '#fbbf24',
  };
  const finalColor = bannerColor || cfg.color;
  const dim =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const imgDim =
    size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';

  return (
    <div
      className={`relative ${dim} rounded-xl border-2 flex items-center justify-center overflow-hidden shrink-0 select-none`}
      style={{
        borderColor: finalColor,
        background: `radial-gradient(circle at 50% 45%, ${finalColor}48 0%, #09090b 88%)`,
        boxShadow: `0 0 14px ${finalColor}35`,
      }}
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full opacity-50 pointer-events-none"
        fill="none"
      >
        <path
          d="M24 4L42 11V24C42 35 34 41 24 45C14 41 6 35 6 24V11L24 4Z"
          stroke={finalColor}
          strokeWidth="1.5"
        />
      </svg>
      <img
        src={cfg.img}
        alt="Clan Crest"
        className={`relative z-10 ${imgDim} object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]`}
      />
    </div>
  );
};

export const FactionEmblemGraphic: React.FC<{
  faction: 'alliance' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}> = ({ faction, size = 'md' }) => {
  const { staticBaseUrl } = useAssetStore();
  const isAlliance = faction === 'alliance';
  const color = isAlliance ? '#fbbf24' : '#e11d48';
  const imgSrc = isAlliance
    ? `${staticBaseUrl}/items/weapon2/shields_v2_40.png`
    : `${staticBaseUrl}/items/two_handed/two_handed_2.png`;
  const dim =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
  const imgDim =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-10 h-10' : 'w-7 h-7';

  return (
    <div
      className={`relative ${dim} rounded-xl border-2 flex items-center justify-center overflow-hidden shrink-0 select-none`}
      style={{
        borderColor: color,
        background: `radial-gradient(circle at 50% 45%, ${color}50 0%, #09090b 88%)`,
        boxShadow: `0 0 16px ${color}40`,
      }}
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
        fill="none"
      >
        {isAlliance ? (
          <path
            d="M24 3L41 11V24C41 35 33 42 24 45C15 42 7 35 7 24V11L24 3Z"
            stroke={color}
            strokeWidth="1.6"
          />
        ) : (
          <polygon
            points="24,3 43,14 39,36 24,45 9,36 5,14"
            stroke={color}
            strokeWidth="1.6"
          />
        )}
      </svg>
      <img
        src={imgSrc}
        alt={isAlliance ? 'Альянс Света' : 'Тёмный Ковенант'}
        className={`relative z-10 ${imgDim} object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]`}
      />
    </div>
  );
};


// ============================================================================
// AAA ARMORY / ALTAR / QUEST / PACK ARTWORK (Replaces all remaining placeholders)
// ============================================================================
export const ArmoryArtGraphic: React.FC<{ artKey: string; size?: 'sm' | 'md' | 'lg' }> = ({
  artKey,
  size = 'md',
}) => {
  const { staticBaseUrl } = useAssetStore();
  const map: Record<string, { img: string; color: string }> = {
    armory_relic: { img: 'items/chest/64755.png', color: '#f43f5e' },
    armory_pity: { img: 'items/two_handed/two_handed_2.png', color: '#fbbf24' },
    armory_tickets: { img: 'items/consumable/48186.png', color: '#38bdf8' },
    armory_gems: { img: 'items/ring/25186.png', color: '#c084fc' },
    blood_pact: { img: 'items/amulet/amulet_1.png', color: '#f43f5e' },
    iron_will: { img: 'items/weapon2/shields_v2_40.png', color: '#fbbf24' },
    shadow_step: { img: 'items/weapon1/86389.png', color: '#a855f7' },
    berserker_rage: { img: 'items/two_handed/two_handed_1.png', color: '#ef4444' },
    kill_mobs: { img: 'mobs/B_11_high_resolution.png', color: '#f43f5e' },
    forge_upg: { img: 'items/chest/50560.png', color: '#fbbf24' },
    boss_dmg: { img: 'mobs/B_30_high_resolution.png', color: '#c084fc' },
    pack_1: { img: 'items/ring/18824.png', color: '#38bdf8' },
    pack_2: { img: 'items/amulet/amulet_1.png', color: '#c084fc' },
    pack_3: { img: 'items/chest/64755.png', color: '#fbbf24' },
  };
  const cfg = map[artKey] || { img: 'items/chest/64755.png', color: '#fbbf24' };
  const boxDim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';
  const imgDim =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';

  return (
    <div
      className={`relative ${boxDim} rounded-xl border flex items-center justify-center overflow-hidden shrink-0 select-none`}
      style={{
        borderColor: `${cfg.color}88`,
        background: `radial-gradient(circle at 50% 45%, ${cfg.color}42 0%, #09090b 85%)`,
        boxShadow: `0 0 12px ${cfg.color}30`,
      }}
    >
      <img
        src={`${staticBaseUrl}/${cfg.img}`}
        alt={artKey}
        className={`relative z-10 ${imgDim} object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]`}
      />
    </div>
  );
};

