import React, { useState } from 'react';
import {
  AUDIT_FIXES,
  FIXED_BOT_PY,
  FIXED_RAILWAY_JSON,
} from '../data/telegramExportFiles';
import { FIXED_GAME_JS } from '../data/fixedGameJs';
import { ITEM_IMG_FOLDER_MAP, NORMAL_MOBS, BOSSES, RAID_BOSSES } from '../data/gameData';
import {
  useAssetStore,
  setCustomStaticBaseUrl,
  addUploadedStaticFile,
} from './GameArtwork';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Copy,
  Download,
  Check,
  FileCode,
  Rocket,
  Upload,
  FolderOpen,
  Image as ImageIcon,
  Globe,
  FileArchive,
} from 'lucide-react';

interface FileWithRelPath {
  file: File;
  customRelPath?: string;
}

/**
 * Automatically maps any uploaded filename (or relative folder path)
 * to the exact path expected by game.js:
 * - `items/<folder>/<imgId>.png`
 * - `mobs/B_<id>_high_resolution.png`
 * - `begraund/grave.png` or `begraund/throne.png`
 */
export function inferStaticRelativePath(file: File, explicitRelPath?: string): string {
  const rawRel =
    explicitRelPath ||
    (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
    '';
  const rel = rawRel.replace(/\\/g, '/');

  if (rel) {
    const idxItems = rel.indexOf('items/');
    if (idxItems !== -1) return rel.slice(idxItems);
    const idxMobs = rel.indexOf('mobs/');
    if (idxMobs !== -1) return rel.slice(idxMobs);
    const idxBg = rel.indexOf('begraund/');
    if (idxBg !== -1) return rel.slice(idxBg);
  }

  const name = file.name;
  const baseNoExt = name.replace(/\.[^.]+$/, '');

  if (/^B_\d+_high_resolution$/i.test(baseNoExt)) {
    return `mobs/${name}`;
  }

  if (ITEM_IMG_FOLDER_MAP[baseNoExt]) {
    return `items/${ITEM_IMG_FOLDER_MAP[baseNoExt]}/${name}`;
  }

  if (name === 'grave.png' || name === 'throne.png') {
    return `begraund/${name}`;
  }

  return name;
}

// Recursively traverse dropped folders via DataTransferItem.webkitGetAsEntry
async function readDroppedEntries(dataTransfer: DataTransfer): Promise<FileWithRelPath[]> {
  const results: FileWithRelPath[] = [];

  // Minimal FileSystemEntry interfaces for recursive directory reading
  interface FsEntry {
    isFile: boolean;
    isDirectory: boolean;
    name: string;
    fullPath: string;
    file?: (cb: (f: File) => void, err?: (e: unknown) => void) => void;
    createReader?: () => {
      readEntries: (cb: (entries: FsEntry[]) => void, err?: (e: unknown) => void) => void;
    };
  }

  const traverseEntry = async (entry: FsEntry, pathPrefix = ''): Promise<void> => {
    if (entry.isFile && entry.file) {
      const fileObj = await new Promise<File | null>((resolve) => {
        entry.file!((f) => resolve(f), () => resolve(null));
      });
      if (fileObj) {
        const rel = pathPrefix ? `${pathPrefix}/${fileObj.name}` : fileObj.name;
        results.push({ file: fileObj, customRelPath: rel });
      }
    } else if (entry.isDirectory && entry.createReader) {
      const reader = entry.createReader();
      const readAllBatch = async (): Promise<FsEntry[]> => {
        const all: FsEntry[] = [];
        while (true) {
          const batch = await new Promise<FsEntry[]>((resolve) => {
            reader.readEntries((entries) => resolve(entries || []), () => resolve([]));
          });
          if (batch.length === 0) break;
          all.push(...batch);
        }
        return all;
      };
      const children = await readAllBatch();
      const nextPrefix = pathPrefix ? `${pathPrefix}/${entry.name}` : entry.name;
      for (const child of children) {
        await traverseEntry(child, nextPrefix);
      }
    }
  };

  const items = dataTransfer.items;
  if (items && items.length > 0) {
    const entries: FsEntry[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i] as DataTransferItem & { webkitGetAsEntry?: () => FsEntry | null };
      const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
      if (entry) entries.push(entry);
    }
    if (entries.length > 0) {
      for (const entry of entries) {
        await traverseEntry(entry, '');
      }
      return results;
    }
  }

  // Fallback to standard dataTransfer.files
  for (let i = 0; i < dataTransfer.files.length; i++) {
    results.push({ file: dataTransfer.files[i] });
  }
  return results;
}

export const TelegramDeployCenter: React.FC<{
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({ onNotify }) => {
  const [selectedFile, setSelectedFile] = useState<'bot.py' | 'game.js' | 'railway.json'>('bot.py');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const { staticBaseUrl, useExternalUrl, uploadedFiles } = useAssetStore();
  const [urlInput, setUrlInput] = useState(staticBaseUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [githubRepoUrl, setGithubRepoUrl] = useState(
    'https://github.com/eugenepavinskiy-commits/arena-webapp'
  );
  const [githubToken, setGithubToken] = useState('');
  const [isImportingGithub, setIsImportingGithub] = useState(false);

  const fileContents: Record<'bot.py' | 'game.js' | 'railway.json', { code: string; desc: string }> = {
    'bot.py': {
      code: FIXED_BOT_PY,
      desc: 'Исправленный сервер Telegram-бота + Flask API: токен через переменные окружения, HMAC-SHA256 проверка подписи Telegram initData, авто-миграция SQLite (max_floor, gold, fights, referrals), обработчики платежей pre_checkout_query и successful_payment для Telegram Stars (XTR).',
    },
    'game.js': {
      code: FIXED_GAME_JS,
      desc: 'Исправленное клиентское ядро игры: устранен фатальный SyntaxError на строке 403 calcDmg(), разделена прочность брони героя и врага (таланты Берсерка больше не ломают собственную броню), добавлен рост комбо-множителя, реализованы функции fleeCombat(), switchRatingTab(), openPlayerProfile(), buyStarsPack() и вкладка «Друзья».',
    },
    'railway.json': {
      code: FIXED_RAILWAY_JSON,
      desc: 'Исправленный конфигурационный файл деплоя для Railway (Nixpacks Python билдер с командой запуска python bot.py вместо ошибочного node server.js).',
    },
  };

  const handleCopy = (name: 'bot.py' | 'game.js' | 'railway.json') => {
    navigator.clipboard?.writeText(fileContents[name].code);
    setCopiedFile(name);
    onNotify(`Код файла ${name} скопирован в буфер обмена!`, 'success');
    setTimeout(() => setCopiedFile(null), 2200);
  };

  const handleDownload = (name: 'bot.py' | 'game.js' | 'railway.json') => {
    const blob = new Blob([fileContents[name].code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`Файл ${name} скачан!`, 'success');
  };

  const processUploadItems = async (items: FileWithRelPath[]) => {
    if (items.length === 0) return;
    setIsUploading(true);
    let uploadedCount = 0;

    // Check if user selected/dropped a .zip archive
    const zipItems = items.filter((it) => /\.zip$/i.test(it.file.name));
    for (const zipIt of zipItems) {
      try {
        setUploadProgress({ current: 0, total: 1 });
        const base64Zip = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Zip read failed'));
          reader.readAsDataURL(zipIt.file);
        });
        const res = await fetch('/api/upload-static-zip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Zip }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.extracted)) {
          data.extracted.forEach((rel: string) => addUploadedStaticFile(rel));
          uploadedCount += data.extracted.length;
        }
      } catch {
        // Ignore zip error
      }
    }

    // Upload image files (from folder or multiple file selection)
    const imageItems = items.filter((it) => /\.(png|jpg|jpeg|webp)$/i.test(it.file.name));
    if (imageItems.length > 0) {
      setUploadProgress({ current: 0, total: imageItems.length });
      for (let i = 0; i < imageItems.length; i++) {
        const { file, customRelPath } = imageItems[i];
        const relativePath = inferStaticRelativePath(file, customRelPath);

        try {
          const base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Read failed'));
            reader.readAsDataURL(file);
          });

          const res = await fetch('/api/upload-static-asset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ relativePath, base64Data }),
          });
          if (res.ok) {
            addUploadedStaticFile(relativePath);
            uploadedCount += 1;
          }
        } catch {
          // Skip failed file
        }
        setUploadProgress({ current: i + 1, total: imageItems.length });
      }
    }

    setIsUploading(false);
    setUploadProgress(null);

    if (uploadedCount > 0) {
      onNotify(
        `Готово! Загружено ${uploadedCount} изображений в /static/. Все вещи и монстры обновлены!`,
        'success'
      );
    } else {
      onNotify('В выбранной папке не найдено PNG/JPG изображений или ZIP-архива.', 'error');
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const list: FileWithRelPath[] = [];
    for (let i = 0; i < fileList.length; i++) {
      list.push({ file: fileList[i] });
    }
    await processUploadItems(list);
  };

  const handleDropZone = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const droppedItems = await readDroppedEntries(e.dataTransfer);
    await processUploadItems(droppedItems);
  };

  const handleGithubImport = async () => {
    if (!githubRepoUrl.trim()) return;
    setIsImportingGithub(true);
    try {
      const res = await fetch('/api/import-github-static', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoUrl: githubRepoUrl.trim(),
          branch: 'main',
          githubToken: githubToken.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.extracted)) {
        data.extracted.forEach((rel: string) => addUploadedStaticFile(rel));
        onNotify(
          `Успешно импортировано ${data.extracted.length} файлов из GitHub (${data.repo})!`,
          'success'
        );
      } else {
        onNotify(data.message || 'Не удалось скачать репозиторий с GitHub', 'error');
      }
    } catch {
      onNotify('Ошибка соединения при импорте с GitHub', 'error');
    } finally {
      setIsImportingGithub(false);
    }
  };

  const allItemPaths = Object.entries(ITEM_IMG_FOLDER_MAP).map(
    ([imgId, folder]) => `items/${folder}/${imgId}.png`
  );
  const allMobIds = Array.from(
    new Set([
      ...NORMAL_MOBS.map((m) => m.id),
      ...Object.values(BOSSES).map((b) => b.id),
      ...RAID_BOSSES.map((r) => r.imgId),
    ])
  ).sort((a, b) => a - b);
  const allMobPaths = allMobIds.map((id) => `mobs/B_${id}_high_resolution.png`);

  return (
    <div className="space-y-8">
      {/* Section 0: Asset Integration & Upload Manager */}
      <div className="p-6 rounded-2xl border border-amber-500/40 bg-zinc-900/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" />
              Загрузка всей папки static/ целиком (поддержка папок, вложенных подпапок и .ZIP)
            </div>
            <h2 className="font-display text-xl font-bold text-zinc-100 mt-0.5">
              Менеджер Графических Ассетов (/static/items и /static/mobs)
            </h2>
          </div>
          <div className="text-xs text-zinc-400 font-mono-num">
            Загружено в /public/static:{' '}
            <span className="text-emerald-400 font-bold">{uploadedFiles.length} файлов</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Option A: Drag & Drop Entire Folder / Folder Picker / ZIP */}
          <div className="lg:col-span-7 space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={handleDropZone}
              className={`p-5 rounded-xl border-2 border-dashed transition-all ${
                isDraggingOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-zinc-700 bg-zinc-950/90 hover:border-zinc-600'
              } space-y-4`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
                  <FolderOpen className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-zinc-100">
                    Перетащите сюда всю папку <code className="text-amber-400">static</code> из
                    проводника (или нажмите кнопку ниже)
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Автоматически сканируются все вложенные подпапки (
                    <code className="text-zinc-300">items/weapon1</code>,{' '}
                    <code className="text-zinc-300">items/chest</code>,{' '}
                    <code className="text-zinc-300">mobs</code>,{' '}
                    <code className="text-zinc-300">begraund</code>). Также можно загрузить архив{' '}
                    <code className="text-amber-300">static.zip</code> — сервер сам распакует его!
                  </p>
                </div>
              </div>

              {uploadProgress && (
                <div className="p-3 rounded-lg bg-zinc-900 border border-amber-500/30 space-y-1.5">
                  <div className="flex justify-between text-xs font-mono-num text-amber-300">
                    <span>Загрузка файлов в /public/static...</span>
                    <span>
                      {uploadProgress.current} / {uploadProgress.total}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-150"
                      style={{
                        width: `${Math.round(
                          (uploadProgress.current / Math.max(1, uploadProgress.total)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-colors shadow-sm">
                  <FolderOpen className="w-4 h-4" />
                  {isUploading ? 'Загрузка папки...' : '1. Выбрать папку static/ целиком'}
                  <input
                    type="file"
                    multiple
                    webkitdirectory="true"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                </label>

                <label className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors">
                  <FileArchive className="w-4 h-4 text-emerald-400" />
                  2. Загрузить архивом (.ZIP)
                  <input
                    type="file"
                    accept=".zip,application/zip"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                </label>

                <label className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  Выбрать отдельные PNG
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Option B: Direct 1-Click GitHub Import + External STATIC_URL */}
          <div className="lg:col-span-5 p-4 rounded-xl border border-zinc-800 bg-zinc-950/90 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Импорт напрямую с GitHub (в 1 клик)
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Сервер сам скачает архив вашего репозитория с GitHub и распакует всю папку{' '}
                <code className="text-amber-300">static/</code> (предметы, мобов, боссов). Если
                репозиторий закрытый (Private) — либо укажите токен ниже, либо на странице GitHub
                нажмите <b className="text-zinc-200">Code → Download ZIP</b> и загрузите этот ZIP
                кнопкой слева.
              </p>

              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={githubRepoUrl}
                  onChange={(e) => setGithubRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-mono-num text-zinc-100 focus:outline-none focus:border-amber-400"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="GitHub Token (только если репо Private)"
                    className="flex-1 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono-num text-zinc-200 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    disabled={isImportingGithub}
                    onClick={handleGithubImport}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {isImportingGithub ? 'Скачиваем...' : 'Стянуть с GitHub'}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-zinc-800/80 space-y-2">
              <div className="text-[11px] font-semibold text-sky-400">
                Или указать прямую внешнюю ссылку STATIC_URL:
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Например: /static или https://.../main/static"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono-num text-zinc-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => {
                    const isExt = urlInput.trim() !== '/static' && urlInput.trim().length > 0;
                    setCustomStaticBaseUrl(urlInput, isExt || useExternalUrl);
                    onNotify(
                      `Базовый путь STATIC_URL установлен: ${urlInput.trim() || '/static'}`,
                      'success'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  URL
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Exact Paths Reference Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-200 mb-2">
              <span>Пути предметов из вашего imgPool ({allItemPaths.length} шт.)</span>
              <span className="text-[11px] font-mono-num text-amber-400">
                /static/items/&lt;type&gt;/&lt;imgId&gt;.png
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5">
              {allItemPaths.map((p) => {
                const isLoaded = uploadedFiles.includes(p);
                return (
                  <span
                    key={p}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-num border ${
                      isLoaded
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {isLoaded ? '✓ ' : ''}
                    {p}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-200 mb-2">
              <span>Пути монстров и боссов ({allMobPaths.length} шт.)</span>
              <span className="text-[11px] font-mono-num text-rose-400">
                /static/mobs/B_&lt;id&gt;_high_resolution.png
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5">
              {allMobPaths.map((p) => {
                const isLoaded = uploadedFiles.includes(p);
                return (
                  <span
                    key={p}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-num border ${
                      isLoaded
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {isLoaded ? '✓ ' : ''}
                    {p}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Bug Audit & Fixes Report */}
      <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-semibold text-emerald-400">
              Аудит кода и исправление логики завершены
            </div>
            <h2 className="font-display text-xl font-bold text-zinc-100 mt-0.5">
              Отчет по найденным и устраненным ошибкам (6 проблем)
            </h2>
          </div>
          <div className="text-xs text-zinc-400 font-mono-num">
            Статус Telegram Mini App: <span className="text-emerald-400 font-bold">ГОТОВ К ДЕПЛОЮ</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AUDIT_FIXES.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-zinc-800 bg-zinc-950/80 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-num text-amber-400 font-semibold">{item.file}</span>
                  <span
                    className={`flex items-center gap-1 font-semibold ${
                      item.severity === 'critical'
                        ? 'text-rose-400'
                        : item.severity === 'security'
                        ? 'text-amber-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {item.severity === 'critical' ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : item.severity === 'security' ? (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    {item.severity === 'critical'
                      ? 'Критическая ошибка'
                      : item.severity === 'security'
                      ? 'Безопасность / Деплой'
                      : 'Потерянная логика'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-zinc-100">{item.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  <b className="text-rose-300">Было:</b> {item.problem}
                </p>
              </div>
              <div className="pt-2.5 border-t border-zinc-800/80 text-xs text-zinc-300 leading-relaxed">
                <b className="text-emerald-400">Исправлено:</b> {item.solution}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Download / Copy Fixed Files for GitHub & Railway */}
      <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <Rocket className="w-3.5 h-3.5" />
              Готовые файлы для репозитория eugenepavinskiy-commits/arena-webapp
            </div>
            <h2 className="font-display text-lg font-bold text-zinc-100 mt-0.5">
              Экспорт исправленного кода для Telegram и Railway
            </h2>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-zinc-950 rounded-xl border border-zinc-800">
            {(['bot.py', 'game.js', 'railway.json'] as const).map((fName) => (
              <button
                key={fName}
                onClick={() => setSelectedFile(fName)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono-num font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  selectedFile === fName
                    ? 'bg-amber-400 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                {fName}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          {fileContents[selectedFile].desc}
        </p>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="text-xs text-zinc-400 font-mono-num">
            Файл: <b className="text-zinc-200">{selectedFile === 'game.js' ? 'static/game.js' : selectedFile}</b>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopy(selectedFile)}
              className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedFile === selectedFile ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Скопировано
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Копировать код
                </>
              )}
            </button>
            <button
              onClick={() => handleDownload(selectedFile)}
              className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать {selectedFile}
            </button>
          </div>
        </div>

        <pre className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono-num text-zinc-300 overflow-x-auto max-h-[420px] leading-relaxed">
          <code>{fileContents[selectedFile].code}</code>
        </pre>
      </div>
    </div>
  );
};
