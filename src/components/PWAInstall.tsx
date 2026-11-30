import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X, Share, PlusSquare, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-2 rounded-lg border border-amber-500/50 bg-zinc-950/95 px-3.5 py-2 text-xs font-bold text-amber-300 shadow-2xl backdrop-blur-md">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
      <span>Офлайн-режим PWA — данные берутся из локального кэша</span>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = true }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        onClick={handleInstallClick}
        title="Установить игру на главный экран смартфона (PWA)"
        className={
          compact
            ? 'px-2 py-1 rounded-md border text-[10px] font-extrabold tracking-wide transition-all flex items-center gap-1 bg-emerald-950/80 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/80 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
            : 'w-full py-2.5 px-4 rounded-xl border border-emerald-500/50 bg-gradient-to-r from-emerald-900/80 to-teal-900/80 text-emerald-200 font-bold text-xs flex items-center justify-center gap-2 hover:from-emerald-800 hover:to-teal-800 transition-all shadow-lg'
        }
      >
        <Download className="w-3 h-3 shrink-0" />
        <span>{compact ? 'APP' : '📲 Установить приложение на смартфон (PWA)'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-amber-500/40 bg-zinc-950 p-5 shadow-2xl text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-black uppercase tracking-wider text-amber-300">
                  Установка на экран смартфона
                </h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-zinc-300 leading-relaxed">
              <p className="text-zinc-200 font-semibold">
                Игра поддерживает нативный полноэкранный режим <span className="text-amber-300 font-bold">PWA</span> без адресной строки браузера и работает даже при слабом интернете:
              </p>

              {isIOS ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3 space-y-2">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <span>🍎 Инструкция для iPhone / iPad (Safari):</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Share className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <span>1. Нажмите кнопку <strong>«Поделиться»</strong> в нижней панели Safari.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <PlusSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>2. Выберите пункт <strong>«На экран „Домой“» (Add to Home Screen)</strong>.</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3 space-y-2">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <span>🤖 Инструкция для Android / Chrome / Desktop:</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>1. Откройте игру в отдельной вкладке браузера (кнопка в правом верхнем углу).</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <PlusSquare className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>2. В меню браузера выберите <strong>«Установить приложение»</strong> или <strong>«Добавить на главный экран»</strong>.</span>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGuideModal(false)}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 py-2.5 text-xs font-black uppercase tracking-wider text-zinc-950 hover:from-amber-500 hover:to-amber-400 transition-all"
            >
              Понятно, в бой!
            </button>
          </div>
        </div>
      )}
    </>
  );
};
