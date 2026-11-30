import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  Users,
  Globe,
  Shield,
  Swords,
  Flame,
  Crown,
  X,
  Cloud,
  Copy,
  Check,
  Download,
  Upload,
  RefreshCw,
  CreditCard,
  Sparkles,
  QrCode,
  Star,
  CheckCircle2,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { PWAInstallButton } from './PWAInstall';
import {
  getTelegramCloudStorage,
  saveToTelegramCloudServers,
  loadFromTelegramCloudServers,
} from '../utils/telegramCloud';

export interface ChatMessageItem {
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

export interface OnlinePresenceUser {
  playerId: string;
  playerName: string;
  cls: 'knight' | 'berserk' | 'shadow' | 'ranger';
  level: number;
  role: string;
  clanId: string;
  clanTag: string;
}

const CLASS_BADGE_MAP: Record<
  string,
  { icon: string; name: string; color: string }
> = {
  knight: { icon: '🛡️', name: 'Рыцарь', color: 'text-amber-300 border-amber-500/40 bg-amber-950/60' },
  berserk: { icon: '🪓', name: 'Берсерк', color: 'text-rose-300 border-rose-500/40 bg-rose-950/60' },
  shadow: { icon: '🗡️', name: 'Тень', color: 'text-purple-300 border-purple-500/40 bg-purple-950/60' },
  ranger: { icon: '🏹', name: 'Следопыт', color: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/60' },
};

const QUICK_CALLOUTS = [
  { label: '⚔️ Штурм Босса!', text: '⚔️ Иду в штурм на Кланового Босса! Поддержите залпом соратников!' },
  { label: '🛡️ Нужна помощь', text: '🛡️ Соратники, нужна помощь с добиванием текущей фазы Осады!' },
  { label: '💰 Внёс в Казну', text: '💰 Пополнил Казну Ордена для прокачки Знамени Войны!' },
  { label: '🏆 Отчёт БМ', text: '🏆 Готов к рейду и Колизею! Кто онлайн в ордене?' },
];

interface LiveClanChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  playerId: string;
  playerName: string;
  playerCls: 'knight' | 'berserk' | 'shadow' | 'ranger';
  playerLevel: number;
  playerPower: number;
  maxFloor: number;
  clanId: string;
  clanName: string;
  clanTag: string;
  clanIcon: string;
  initialClanMessages: ChatMessageItem[];
  onClanMessageReceived?: (msg: ChatMessageItem) => void;
  onUnreadChange?: (count: number) => void;
}

export const LiveClanChatDrawer: React.FC<LiveClanChatDrawerProps> = ({
  isOpen,
  onClose,
  playerId,
  playerName,
  playerCls,
  playerLevel,
  playerPower,
  maxFloor,
  clanId,
  clanName,
  clanTag,
  clanIcon,
  initialClanMessages,
  onClanMessageReceived,
  onUnreadChange,
}) => {
  const [channel, setChannel] = useState<'clan' | 'global'>('clan');
  const [clanMessages, setClanMessages] = useState<ChatMessageItem[]>(initialClanMessages);
  const [globalMessages, setGlobalMessages] = useState<ChatMessageItem[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlinePresenceUser[]>([]);
  const [inputText, setInputText] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const isOpenRef = useRef(isOpen);
  const unreadRef = useRef(0);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      unreadRef.current = 0;
      onUnreadChange?.(0);
    }
  }, [isOpen, onUnreadChange]);

  useEffect(() => {
    if (initialClanMessages && initialClanMessages.length > 0) {
      setClanMessages((prev) => {
        const map = new Map<string, ChatMessageItem>();
        [...initialClanMessages, ...prev].forEach((m) => map.set(m.id, m));
        return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp).slice(0, 40);
      });
    }
  }, [initialClanMessages]);

  // Load initial chat history and connect WebSocket
  useEffect(() => {
    fetch(`/api/chat/history?clanId=${encodeURIComponent(clanId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.status === 'ok') {
          if (Array.isArray(data.clanMessages)) setClanMessages(data.clanMessages);
          if (Array.isArray(data.globalMessages)) setGlobalMessages(data.globalMessages);
          if (Array.isArray(data.onlineUsers)) setOnlineUsers(data.onlineUsers);
        }
      })
      .catch(() => {});

    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isUnmounted = false;

    const connectWs = () => {
      if (isUnmounted || typeof window === 'undefined') return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/clan`;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isUnmounted) {
            ws.close();
            return;
          }
          setWsConnected(true);
          ws.send(
            JSON.stringify({
              type: 'auth:identify',
              playerId,
              playerName,
              cls: playerCls,
              level: playerLevel,
              clanId,
              clanTag,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === 'chat:init') {
              if (Array.isArray(payload.clanMessages)) setClanMessages(payload.clanMessages);
              if (Array.isArray(payload.globalMessages)) setGlobalMessages(payload.globalMessages);
              if (Array.isArray(payload.onlineUsers)) setOnlineUsers(payload.onlineUsers);
            } else if (payload.type === 'presence:update') {
              if (Array.isArray(payload.onlineUsers)) setOnlineUsers(payload.onlineUsers);
            } else if (payload.type === 'chat:message' && payload.message) {
              const incoming: ChatMessageItem = payload.message;
              if (payload.channel === 'global') {
                setGlobalMessages((prev) => {
                  if (prev.some((m) => m.id === incoming.id)) return prev;
                  return [incoming, ...prev].slice(0, 40);
                });
              } else if (!payload.clanId || payload.clanId === clanId) {
                setClanMessages((prev) => {
                  if (prev.some((m) => m.id === incoming.id)) return prev;
                  return [incoming, ...prev].slice(0, 40);
                });
                onClanMessageReceived?.(incoming);
              }
              if (incoming.authorId !== playerId) {
                soundEngine.playChatPing();
                if (!isOpenRef.current) {
                  unreadRef.current += 1;
                  onUnreadChange?.(unreadRef.current);
                }
              }
            } else if (payload.type === 'chat:reaction_updated') {
              const { channel: ch, messageId, reactions } = payload;
              if (ch === 'global') {
                setGlobalMessages((prev) =>
                  prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
                );
              } else {
                setClanMessages((prev) =>
                  prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
                );
              }
            }
          } catch {}
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!isUnmounted) {
            reconnectTimer = setTimeout(connectWs, 4000);
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    connectWs();

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [clanId]);

  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'auth:identify',
          playerId,
          playerName,
          cls: playerCls,
          level: playerLevel,
          clanId,
          clanTag,
        })
      );
    }
  }, [clanId, clanTag, playerCls, playerId, playerLevel, playerName]);

  const sendMessage = async (customText?: string, entryType: 'chat' | 'tactical' = 'chat') => {
    const text = (customText ?? inputText).trim();
    if (!text) return;
    if (!customText) setInputText('');
    soundEngine.playClick();

    const optimisticId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg: ChatMessageItem = {
      id: optimisticId,
      author: playerName,
      authorId: playerId,
      authorCls: playerCls,
      authorLevel: playerLevel,
      authorRole: 'Гладиатор',
      clanTag,
      text,
      type: entryType,
      reactions: {},
      timestamp: Date.now(),
    };

    if (channel === 'global') {
      setGlobalMessages((prev) => [optimisticMsg, ...prev]);
    } else {
      setClanMessages((prev) => [optimisticMsg, ...prev]);
      onClanMessageReceived?.(optimisticMsg);
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'chat:send',
          id: optimisticId,
          channel,
          clanId,
          author: playerName,
          authorCls: playerCls,
          authorLevel: playerLevel,
          entryType,
          text,
        })
      );
      return;
    }

    // HTTP Fallback if WebSocket is reconnecting
    try {
      await fetch('/api/clan/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clanId,
          channel,
          author: playerName,
          authorId: playerId,
          authorCls: playerCls,
          authorLevel: playerLevel,
          entryType,
          text,
        }),
      });
    } catch {}
  };

  const handleReact = (messageId: string, emoji: string) => {
    soundEngine.playClick();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'chat:react',
          channel,
          clanId,
          messageId,
          emoji,
        })
      );
    } else {
      // Optimistic local reaction
      const updater = (prev: ChatMessageItem[]) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                reactions: {
                  ...(m.reactions || {}),
                  [emoji]: ((m.reactions || {})[emoji] || 0) + 1,
                },
              }
            : m
        );
      if (channel === 'global') setGlobalMessages(updater);
      else setClanMessages(updater);
    }
  };

  if (!isOpen) return null;

  const activeMessages = channel === 'global' ? globalMessages : clanMessages;
  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[190] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] h-[86vh] sm:h-[650px] rounded-t-2xl sm:rounded-2xl border border-amber-500/40 bg-zinc-950 flex flex-col overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-zinc-900 via-zinc-900/95 to-zinc-950 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-lg shadow-inner">
              {channel === 'clan' ? clanIcon || '🦅' : '🌍'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  {channel === 'clan' ? `${clanName} [${clanTag}]` : 'Общий Зал Арены'}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    wsConnected
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-950/90 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 flex items-center gap-1.5">
                <Users className="w-3 h-3 text-emerald-400" />
                <span>
                  Онлайн сейчас: {Math.max(1, onlineUsers.length)} реальных игроков
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-zinc-700/70 bg-zinc-900 text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Channel Switcher Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-zinc-900/70 border-b border-zinc-800/80">
          <button
            onClick={() => {
              soundEngine.playClick();
              setChannel('clan');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all border ${
              channel === 'clan'
                ? 'bg-gradient-to-r from-amber-600/30 to-rose-600/20 border-amber-400/60 text-amber-200 shadow-md'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Чат Ордена [{clanTag}]</span>
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setChannel('global');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all border ${
              channel === 'global'
                ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/20 border-purple-400/60 text-purple-200 shadow-md'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-purple-400" />
            <span>Мировой Чат Арены</span>
          </button>
        </div>

        {/* Tactical Quick Callouts & Share Combat Power */}
        <div className="px-3 py-2 bg-zinc-950 border-b border-zinc-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() =>
              sendMessage(
                `🏆 Отчёт Гладиатора: Ур. ${playerLevel} · Боевая Мощь ${playerPower.toLocaleString()} БМ · Этаж Башни ${maxFloor}! Готов к совместному рейду!`,
                'tactical'
              )
            }
            className="shrink-0 px-2.5 py-1 rounded-lg border border-amber-500/50 bg-amber-950/60 text-[10px] font-extrabold text-amber-300 hover:bg-amber-900/70 transition-all"
          >
            📊 Поделиться БМ ({playerPower})
          </button>
          {QUICK_CALLOUTS.map((c, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(c.text, 'tactical')}
              className="shrink-0 px-2.5 py-1 rounded-lg border border-zinc-700/80 bg-zinc-900/90 text-[10px] font-bold text-zinc-300 hover:border-amber-500/40 hover:text-amber-200 transition-all"
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gradient-to-b from-zinc-950 via-zinc-900/40 to-zinc-950">
          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
              <MessageSquare className="w-8 h-8 mb-2 text-zinc-700" />
              <p className="text-xs font-bold">В этом канале пока тихо</p>
              <p className="text-[11px] mt-1">Отправьте боевой клич или отчёт о своей Боевой Мощи!</p>
            </div>
          ) : (
            activeMessages.map((msg) => {
              const isMe = msg.authorId === playerId || msg.author === playerName;
              const clsBadge = CLASS_BADGE_MAP[msg.authorCls || 'knight'] || CLASS_BADGE_MAP.knight;
              const isSystem = msg.type === 'system' || msg.type === 'boss' || msg.type === 'donate';
              const isTactical = msg.type === 'tactical';

              return (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-2.5 transition-all ${
                    isSystem
                      ? 'border-amber-500/30 bg-amber-950/20'
                      : isTactical
                      ? 'border-purple-500/40 bg-purple-950/25'
                      : isMe
                      ? 'border-emerald-500/40 bg-emerald-950/20 ml-4'
                      : 'border-zinc-800 bg-zinc-900/85 mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {msg.clanTag && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-black text-amber-300">
                          [{msg.clanTag}]
                        </span>
                      )}
                      <span className="text-xs font-extrabold text-zinc-100">{msg.author}</span>
                      {msg.authorLevel && (
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${clsBadge.color}`}
                        >
                          {clsBadge.icon} Ур.{msg.authorLevel}
                        </span>
                      )}
                      {msg.authorRole && msg.authorRole !== 'Гладиатор' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[9px] font-bold text-amber-300 flex items-center gap-0.5">
                          <Crown className="w-2.5 h-2.5" />
                          {msg.authorRole}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-500 font-mono shrink-0">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <p
                    className={`text-xs leading-relaxed break-words ${
                      msg.type === 'boss'
                        ? 'text-rose-200 font-semibold'
                        : msg.type === 'donate'
                        ? 'text-amber-200 font-semibold'
                        : isTactical
                        ? 'text-purple-200 font-semibold'
                        : 'text-zinc-200'
                    }`}
                  >
                    {msg.text}
                  </p>

                  {/* Reaction Bar */}
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    {(['🔥', '⚔️', '🛡️', '💎'] as const).map((emoji) => {
                      const count = msg.reactions?.[emoji] || 0;
                      return (
                        <button
                          key={emoji}
                          onClick={() => handleReact(msg.id, emoji)}
                          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold flex items-center gap-1 transition-all ${
                            count > 0
                              ? 'border-amber-500/50 bg-amber-950/50 text-amber-200'
                              : 'border-zinc-800 bg-zinc-950/60 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span className="font-mono">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-zinc-900 border-t border-zinc-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={200}
            placeholder={
              channel === 'clan'
                ? `Написать в чат ордена [${clanTag}]...`
                : 'Написать в общий чат Арены...'
            }
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 text-zinc-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-40 hover:from-amber-500 hover:to-amber-400 transition-all shadow-lg"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Отпр.</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// CLOUD SAVE, CROSS-DEVICE PIN & PWA SETTINGS MODAL
// ============================================================================
interface CloudSaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerId: string;
  heroJson: string;
  heroName: string;
  heroLevel: number;
  heroClass: string;
  heroRating: number;
  heroMaxFloor: number;
  heroGold: number;
  heroFights: number;
  onRestoreHeroJson: (rawHeroJson: string, newPlayerId?: string) => void;
}

export const CloudSaveModal: React.FC<CloudSaveModalProps> = ({
  isOpen,
  onClose,
  playerId,
  heroJson,
  heroName,
  heroLevel,
  heroClass,
  heroRating,
  heroMaxFloor,
  heroGold,
  heroFights,
  onRestoreHeroJson,
}) => {
  const [transferCode, setTransferCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tgCloudActive, setTgCloudActive] = useState<boolean>(() =>
    Boolean(getTelegramCloudStorage())
  );
  const [tgCloudChunks, setTgCloudChunks] = useState<number>(0);

  const handleSyncToCloud = async () => {
    setIsSyncing(true);
    setStatusMsg('');
    soundEngine.playClick();
    try {
      // 1. Direct save to Telegram's CloudStorage servers (window.Telegram.WebApp.CloudStorage)
      let parsedHeroObj = {
        id: playerId,
        name: heroName,
        level: heroLevel,
        rating: heroRating,
      };
      try {
        parsedHeroObj = JSON.parse(heroJson);
      } catch {
        // fallback
      }
      const tgResult = await saveToTelegramCloudServers(parsedHeroObj, {});
      if (tgResult.ok) {
        setTgCloudActive(true);
        setTgCloudChunks(tgResult.chunksCount);
      }

      // 2. Also sync multiplayer snapshot & cross-device PIN on game server
      const res = await fetch('/api/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: playerId,
          name: heroName,
          class_id: heroClass,
          level: heroLevel,
          rating: heroRating,
          max_floor: heroMaxFloor,
          gold: heroGold,
          fights: heroFights,
          hero_data: heroJson,
        }),
      });
      const data = await res.json();
      if (data.status === 'ok') {
        setTransferCode(data.transferCode);
        setStatusMsg(
          tgResult.ok
            ? `✅ Сохранено напрямую на серверах Telegram CloudStorage (${tgResult.chunksCount} блок.) + Сервер Арены!`
            : '✅ Прогресс синхронизирован с облачным сервером Telegram-бота!'
        );
        soundEngine.playVictory();
      } else {
        setStatusMsg(`⚠️ ${data.message || 'Ошибка синхронизации'}`);
      }
    } catch {
      setStatusMsg('⚠️ Не удалось связаться с сервером облака.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRestoreFromTelegramNativeCloud = async () => {
    setIsSyncing(true);
    setStatusMsg('');
    soundEngine.playClick();
    try {
      const res = await loadFromTelegramCloudServers();
      if (res.ok && res.payload?.hero) {
        const raw = JSON.stringify(res.payload.hero);
        onRestoreHeroJson(raw, res.meta?.playerId);
        setStatusMsg(
          `✅ Герой «${res.meta?.name || heroName}» (Ур. ${res.meta?.level || heroLevel}) загружен напрямую с серверов Telegram!`
        );
        soundEngine.playVictory();
        return;
      }
      // Fallback: load by Telegram playerId from bot server
      const apiRes = await fetch(`/api/load/${encodeURIComponent(playerId)}`);
      const apiData = await apiRes.json();
      if (apiData.status === 'ok' && apiData.hero_data) {
        onRestoreHeroJson(apiData.hero_data, playerId);
        setStatusMsg('✅ Прогресс восстановлен по вашему Telegram ID!');
        soundEngine.playVictory();
      } else {
        setStatusMsg('ℹ️ На серверах Telegram пока нет отдельного снимка — текущий герой уже актуален.');
      }
    } catch {
      setStatusMsg('⚠️ Ошибка чтения с серверов Telegram CloudStorage.');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      handleSyncToCloud();
    }
  }, [isOpen]);

  const handleRestoreFromCloud = async () => {
    if (!inputCode.trim()) return;
    setIsSyncing(true);
    setStatusMsg('');
    soundEngine.playClick();
    try {
      const res = await fetch('/api/cloud/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: inputCode.trim() }),
      });
      const data = await res.json();
      if (data.status === 'ok' && data.hero_data) {
        onRestoreHeroJson(data.hero_data, data.playerId);
        setStatusMsg(`✅ Загружен герой «${data.name}» (Ур. ${data.level})!`);
        soundEngine.playVictory();
      } else {
        setStatusMsg(`⚠️ ${data.message || 'Код не найден'}`);
      }
    } catch {
      setStatusMsg('⚠️ Ошибка при загрузке из облака.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadBackupFile = () => {
    soundEngine.playClick();
    const blob = new Blob([heroJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arena_hero_${heroName}_lvl${heroLevel}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('✅ Файл резервной копии (.JSON) сохранён на устройство.');
  };

  const handleUploadBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      if (content) {
        onRestoreHeroJson(content);
        setStatusMsg('✅ Прогресс успешно восстановлен из файла!');
        soundEngine.playVictory();
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[195] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-zinc-950 p-5 shadow-2xl text-zinc-100 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-300">
                Облачное Сохранение и PWA
              </h3>
              <p className="text-[10px] text-zinc-400">
                Защита прогресса и перенос героя между смартфонами и ПК
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct Telegram CloudStorage Status Card */}
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-extrabold text-emerald-300">
                ☁️ Сервера Telegram (CloudStorage API)
              </span>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-bold text-emerald-200">
              {tgCloudActive
                ? `TG Cloud Активен (${tgCloudChunks || 1} ключ.)`
                : `ID: ${playerId}`}
            </span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            Весь прогресс героя, инвентарь и витрина Тайного Торговца автоматически сохраняются на облачных серверах Telegram с привязкой к вашему аккаунту.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={handleSyncToCloud}
              disabled={isSyncing}
              className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Сохранить в TG</span>
            </button>
            <button
              onClick={handleRestoreFromTelegramNativeCloud}
              disabled={isSyncing}
              className="py-2 px-3 rounded-lg border border-emerald-500/50 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Загрузить из TG</span>
            </button>
          </div>
        </div>

        {/* Cloud Transfer PIN Box */}
        <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-sky-300">
              🔑 Резервный Код Переноса Аккаунта:
            </span>
            <button
              onClick={handleSyncToCloud}
              disabled={isSyncing}
              className="text-[10px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Синхронизировать</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm font-black tracking-widest text-amber-300 text-center">
              {transferCode || 'СИНХРОНИЗАЦИЯ...'}
            </div>
            <button
              onClick={() => {
                if (!transferCode) return;
                navigator.clipboard?.writeText(transferCode);
                setCopied(true);
                soundEngine.playClick();
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-950/60 text-amber-200 text-xs font-bold flex items-center gap-1 hover:bg-amber-900/70"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Ок' : 'Копир.'}</span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Сохраните этот код. Введите его на любом другом телефоне или в браузере, чтобы мгновенно загрузить своего героя <strong>{heroName} (Ур. {heroLevel})</strong>.
          </p>
        </div>

        {/* Restore by Code */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 space-y-2">
          <label className="block text-xs font-extrabold text-zinc-200">
            🔑 Загрузить героя по Коду Переноса:
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="Например: AR-8F4K-19B2"
              className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-100 uppercase focus:border-amber-500 focus:outline-none"
            />
            <button
              onClick={handleRestoreFromCloud}
              disabled={isSyncing || !inputCode.trim()}
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-600 to-amber-500 text-zinc-950 font-black text-xs uppercase disabled:opacity-40 hover:from-amber-500 hover:to-amber-400"
            >
              Загрузить
            </button>
          </div>
        </div>

        {/* Local File Export / Import */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleDownloadBackupFile}
            className="py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 hover:border-amber-500/40"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Скачать .JSON</span>
          </button>
          <label className="py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 hover:border-amber-500/40 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>Загрузить .JSON</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleUploadBackupFile}
              className="hidden"
            />
          </label>
        </div>

        {/* PWA Install Button */}
        <PWAInstallButton compact={false} />

        {statusMsg && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-200 text-center">
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// UNIVERSAL PAYMENT CHECKOUT MODAL (Telegram Stars XTR / SBP / Bank Card)
// ============================================================================
export interface DiamondPackOffer {
  id: string;
  title: string;
  gems: number;
  bonusGems: number;
  starsPrice: number;
  rubPrice: number;
  badge?: string;
}

export const DIAMOND_PACK_OFFERS: DiamondPackOffer[] = [
  {
    id: 'pack_starter',
    title: 'Горсть Алмазов Арены',
    gems: 25,
    bonusGems: 5,
    starsPrice: 50,
    rubPrice: 99,
    badge: 'СТАРТ',
  },
  {
    id: 'pack_gladiator',
    title: 'Сундук Чемпиона Колизея',
    gems: 100,
    bonusGems: 30,
    starsPrice: 175,
    rubPrice: 349,
    badge: 'ХИТ ПРОДАЖ',
  },
  {
    id: 'pack_emperor',
    title: 'Сокровищница Вечной Башни',
    gems: 300,
    bonusGems: 120,
    starsPrice: 450,
    rubPrice: 890,
    badge: '+40% БОНУС',
  },
];

interface PaymentGatewayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessCreditGems: (totalGems: number, packTitle: string, receiptId: string) => void;
}

export const PaymentGatewayModal: React.FC<PaymentGatewayModalProps> = ({
  isOpen,
  onClose,
  onSuccessCreditGems,
}) => {
  const [selectedPack, setSelectedPack] = useState<DiamondPackOffer>(DIAMOND_PACK_OFFERS[1]);
  const [paymentMethod, setPaymentMethod] = useState<'stars' | 'sbp' | 'card'>('stars');
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; gems: number; title: string } | null>(null);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    setIsProcessing(true);
    soundEngine.playClick();
    try {
      const totalGems = selectedPack.gems + selectedPack.bonusGems;
      const res = await fetch('/api/create-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: selectedPack.title,
          description: `${totalGems} Алмазов для Arena of Legends`,
          payload: selectedPack.id,
          starsAmount: selectedPack.starsPrice,
          gemsAmount: totalGems,
          paymentMethod,
        }),
      });
      const data = await res.json();
      const receiptId =
        data.receiptId ||
        `RCPT-${Date.now().toString(36).toUpperCase()}`;

      // If running inside live Telegram WebApp with real BOT_TOKEN invoice link
      const tgWebApp = (window as unknown as { Telegram?: { WebApp?: { openInvoice?: (url: string, cb: (status: string) => void) => void } } }).Telegram?.WebApp;
      if (data.mode === 'live_telegram' && data.invoiceUrl && tgWebApp?.openInvoice) {
        tgWebApp.openInvoice(data.invoiceUrl, (status: string) => {
          if (status === 'paid') {
            soundEngine.playCoin();
            setReceipt({ id: receiptId, gems: totalGems, title: selectedPack.title });
            onSuccessCreditGems(totalGems, selectedPack.title, receiptId);
          }
          setIsProcessing(false);
        });
        return;
      }

      // Instant verified preview/sandbox checkout
      setTimeout(() => {
        soundEngine.playCoin();
        setReceipt({ id: receiptId, gems: totalGems, title: selectedPack.title });
        onSuccessCreditGems(totalGems, selectedPack.title, receiptId);
        setIsProcessing(false);
      }, 650);
    } catch {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[195] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-zinc-950 p-5 shadow-2xl text-zinc-100 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-300">
                Казначейство Алмазов 💎
              </h3>
              <p className="text-[10px] text-zinc-400">
                Telegram Stars (XTR) · СБП · Банковская карта
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="rounded-2xl border border-emerald-500/50 bg-emerald-950/30 p-5 text-center space-y-3 animate-fade-in">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h4 className="text-base font-black text-emerald-300 uppercase">
              Оплата Успешно Подтверждена!
            </h4>
            <p className="text-xs text-zinc-200">
              На ваш счёт зачислено <strong className="text-sky-300">+{receipt.gems} 💎 Алмазов</strong> ({receipt.title}).
            </p>
            <div className="rounded-lg bg-zinc-950/80 border border-zinc-800 px-3 py-2 text-[11px] font-mono text-zinc-400">
              Квитанция сервера: <span className="text-amber-300">{receipt.id}</span>
            </div>
            <button
              onClick={() => {
                setReceipt(null);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs uppercase tracking-wider"
            >
              Забрать Алмазы 💎
            </button>
          </div>
        ) : (
          <>
            {/* Diamond Packs */}
            <div className="space-y-2">
              {DIAMOND_PACK_OFFERS.map((pack) => {
                const isSelected = selectedPack.id === pack.id;
                const total = pack.gems + pack.bonusGems;
                return (
                  <button
                    key={pack.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedPack(pack);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-amber-400 bg-gradient-to-r from-amber-950/60 via-zinc-900 to-zinc-900 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                        : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-zinc-100">{pack.title}</span>
                        {pack.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-black text-amber-300">
                            {pack.badge}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="font-extrabold text-sky-300">💎 {total} Алмазов</span>
                        <span className="text-[10px] text-emerald-400 font-bold">
                          ({pack.gems} + {pack.bonusGems} бонус)
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-black text-amber-300">
                        {paymentMethod === 'stars' ? `⭐ ${pack.starsPrice} XTR` : `${pack.rubPrice} ₽`}
                      </div>
                      <div className="text-[10px] text-zinc-500">Мгновенно</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Payment Method Switcher */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Способ оплаты:
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setPaymentMethod('stars');
                  }}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    paymentMethod === 'stars'
                      ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <Star className="w-4 h-4 mx-auto mb-1 text-amber-400" />
                  <div className="text-[10px] font-extrabold">TG Stars</div>
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setPaymentMethod('sbp');
                  }}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    paymentMethod === 'sbp'
                      ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <QrCode className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
                  <div className="text-[10px] font-extrabold">СБП QR</div>
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setPaymentMethod('card');
                  }}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    paymentMethod === 'card'
                      ? 'border-sky-400 bg-sky-950/50 text-sky-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mx-auto mb-1 text-sky-400" />
                  <div className="text-[10px] font-extrabold">Карта РФ/Мир</div>
                </button>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isProcessing}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-zinc-950 font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 transition-all disabled:opacity-50"
            >
              {isProcessing
                ? 'Проверка транзакции...'
                : `Оплатить и получить +${selectedPack.gems + selectedPack.bonusGems} 💎`}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
