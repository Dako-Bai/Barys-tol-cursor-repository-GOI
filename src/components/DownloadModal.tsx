import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  Image as ImageIcon,
  Laptop,
  ShieldAlert,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import {
  GITHUB_ACTIONS_URL,
  GITHUB_REPO_URL,
  IS_RELEASE_REPO_CONFIGURED,
  LIVE_WEB_APP_URL,
  MAC_INSTALLER_URL,
  WIN_INSTALLER_URL,
  buildLaunchGuideMarkdown,
} from '../config/release';
import { exportPetStickerPng, triggerBlobDownload } from '../engine/stickerExport';
import type { CharacterStyle, Language } from '../engine/types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  style: CharacterStyle;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onNotify: (msg: string) => void;
}

const COPY = {
  kk: {
    title: 'Жүктеп алу және орнату',
    subtitle: 'Қар барысы мен төлдерді компьютерге, телефонға немесе стикер ретінде сақтап ал.',
    close: 'Жабу',
    desktopTitle: 'Компьютерге арналған нұсқа (GitHub Releases)',
    winLabel: 'Windows орнатқыш',
    winMeta: '.exe (NSIS + Portable)',
    macLabel: 'macOS орнатқыш',
    macMeta: '.dmg (Apple Silicon & Intel)',
    openRelease: 'Жүктеу',
    notConfiguredHint:
      'Ескерту: GitHub сілтемесі әзірге үлгі күйінде (src/config/release.ts файлында YOUR_USERNAME ауыстырыңыз). Actions арқылы бір батырмамен .exe/.dmg жинауға болады.',
    openActions: 'GitHub Actions ашу',
    securityTitle: 'Қолтаңбасыз еркін жинақ туралы ескерту',
    securityWin: 'Windows SmartScreen: «More info» → «Run anyway».',
    securityMac: 'macOS Gatekeeper: «Privacy & Security» → «Open Anyway».',
    pwaTitle: 'Веб-қосымша ретінде орнату (PWA)',
    pwaInstallBtn: 'Құрылғыға орнату',
    pwaInstalled: 'Қосымша құрылғыға орнатылған',
    pwaIosHint: 'iPhone/iPad (Safari): «Бөлісу» (Share) батырмасын басып → «Басты экранға қосу» таңдаңыз.',
    pwaAndroidHint: 'Android/Chrome: мәзірден (⋮) → «Қосымшаны орнату» немесе «Басты экранға қосу» таңдаңыз.',
    exportsTitle: 'Жылдам сақтау (осы браузерде)',
    pngBtn: 'PNG стикер (512×512)',
    pngMeta: 'Мөлдір фон, ақ жиекпен',
    pngSuccess: 'PNG стикер сақталды!',
    pngError: 'PNG жасау мүмкін болмады.',
    jsonExportBtn: 'JSON стиль экспорты',
    jsonImportBtn: 'JSON импорт',
    readmeBtn: 'Нұсқаулық (README.md)',
    readmeSuccess: 'Нұсқаулық жүктелді!',
    copyLinkBtn: 'Сілтемені көшіру',
    copied: 'Көшірілді!',
    repoLabel: 'Репозиторий',
  },
  en: {
    title: 'Download & Install',
    subtitle: 'Run Barys & Tól on desktop, install as a mobile/web app, or export PNG stickers.',
    close: 'Close',
    desktopTitle: 'Desktop Installers (GitHub Releases)',
    winLabel: 'Windows Installer',
    winMeta: '.exe (NSIS + Portable)',
    macLabel: 'macOS Installer',
    macMeta: '.dmg (Apple Silicon & Intel)',
    openRelease: 'Download',
    notConfiguredHint:
      'Note: The GitHub URL is currently a placeholder (replace YOUR_USERNAME in src/config/release.ts). Run GitHub Actions to build .exe/.dmg installers in the cloud.',
    openActions: 'Open GitHub Actions',
    securityTitle: 'Unsigned community build notice',
    securityWin: 'Windows SmartScreen: "More info" → "Run anyway".',
    securityMac: 'macOS Gatekeeper: "Privacy & Security" → "Open Anyway".',
    pwaTitle: 'Web App Install (PWA)',
    pwaInstallBtn: 'Install App',
    pwaInstalled: 'Already installed on this device',
    pwaIosHint: 'iPhone/iPad (Safari): Tap Share → "Add to Home Screen".',
    pwaAndroidHint: 'Android/Chrome: Open menu (⋮) → "Install app" or "Add to Home screen".',
    exportsTitle: 'Instant Local Exports',
    pngBtn: 'PNG Sticker (512×512)',
    pngMeta: 'Transparent background, white border',
    pngSuccess: 'PNG sticker downloaded!',
    pngError: 'Could not export PNG sticker.',
    jsonExportBtn: 'Export Style JSON',
    jsonImportBtn: 'Import JSON',
    readmeBtn: 'Launch Guide (README.md)',
    readmeSuccess: 'Launch guide downloaded!',
    copyLinkBtn: 'Copy App Link',
    copied: 'Copied!',
    repoLabel: 'Repository',
  },
} as const;

export function DownloadModal({
  open,
  onClose,
  lang,
  style,
  onExportJson,
  onImportJson,
  onNotify,
}: DownloadModalProps) {
  const c = COPY[lang];
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [exportingPng, setExportingPng] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      const blob = await exportPetStickerPng(style, 'wave', 512);
      if (!blob) {
        onNotify(c.pngError);
        return;
      }
      triggerBlobDownload(blob, `${style.species}-barys-tol-sticker.png`);
      onNotify(c.pngSuccess);
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadReadme = () => {
    const md = buildLaunchGuideMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, 'BARYS-TOL-LAUNCH-GUIDE.md');
    onNotify(c.readmeSuccess);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(LIVE_WEB_APP_URL);
      setCopiedLink(true);
      onNotify(c.copied);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onNotify(LIVE_WEB_APP_URL);
    }
  };

  const handleInstallClick = async () => {
    const ok = await install();
    if (ok) {
      onNotify(c.pwaInstalled);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17181C]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
      data-testid="download-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[600px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#DFE1E6] shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="download-modal-title"
              className="text-lg font-bold tracking-tight text-[#17181C]"
            >
              {c.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#5B606A] mt-0.5 leading-relaxed">
              {c.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            data-testid="download-modal-close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Desktop Installers */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B606A]">
            <Laptop className="w-3.5 h-3.5 text-[#1C4E80]" />
            <span>{c.desktopTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={WIN_INSTALLER_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#DFE1E6] bg-[#FAFBFD] hover:bg-[#F2F7FF] hover:border-[#1D6FD6]/45 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#17181C]">{c.winLabel}</p>
                <p className="text-[11px] font-mono text-[#5B606A] mt-0.5">{c.winMeta}</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C4E80] text-white text-xs font-semibold shrink-0">
                <Download className="w-3.5 h-3.5" />
                {c.openRelease}
              </span>
            </a>

            <a
              href={MAC_INSTALLER_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#DFE1E6] bg-[#FAFBFD] hover:bg-[#F2F7FF] hover:border-[#1D6FD6]/45 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#17181C]">{c.macLabel}</p>
                <p className="text-[11px] font-mono text-[#5B606A] mt-0.5">{c.macMeta}</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#17181C] text-white text-xs font-semibold shrink-0">
                <Download className="w-3.5 h-3.5" />
                {c.openRelease}
              </span>
            </a>
          </div>

          {!IS_RELEASE_REPO_CONFIGURED && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#F7F8FA] border border-[#DFE1E6] text-[11px] text-[#5B606A]">
              <span className="leading-snug">{c.notConfiguredHint}</span>
              <a
                href={GITHUB_ACTIONS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#1C4E80] font-semibold hover:underline whitespace-nowrap shrink-0"
              >
                {c.openActions}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#F5E0A3] text-[11px] text-[#6B5416] leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B4810F]" />
            <div>
              <p className="font-semibold">{c.securityTitle}</p>
              <p>{c.securityWin}</p>
              <p>{c.securityMac}</p>
            </div>
          </div>
        </section>

        {/* 2. PWA Install */}
        <section className="space-y-2.5 pt-3 border-t border-[#ECEEF2]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B606A]">
            <Smartphone className="w-3.5 h-3.5 text-[#1C4E80]" />
            <span>{c.pwaTitle}</span>
          </div>

          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]">
              <Check className="w-4 h-4" />
              {c.pwaInstalled}
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              data-testid="pwa-install-btn"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#1C4E80] text-white text-xs font-semibold hover:bg-[#163E66] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {c.pwaInstallBtn}
            </button>
          ) : (
            <p className="text-xs text-[#5B606A] bg-[#FAFBFD] border border-[#E5E7EC] rounded-xl px-3.5 py-2.5 leading-relaxed">
              {isIOS ? c.pwaIosHint : c.pwaAndroidHint}
            </p>
          )}
        </section>

        {/* 3. Instant Local Exports */}
        <section className="space-y-2.5 pt-3 border-t border-[#ECEEF2]">
          <span className="block text-xs font-semibold text-[#5B606A]">{c.exportsTitle}</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportPng}
              disabled={exportingPng}
              data-testid="export-png-btn"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FAFBFD] border border-[#DFE1E6] hover:bg-[#F2F3F5] text-left transition-colors cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="w-4 h-4 text-[#1C4E80] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#17181C]">{c.pngBtn}</p>
                <p className="text-[10.5px] text-[#7C828D]">{c.pngMeta}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleDownloadReadme}
              data-testid="export-readme-btn"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FAFBFD] border border-[#DFE1E6] hover:bg-[#F2F3F5] text-left transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#1C4E80] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#17181C]">{c.readmeBtn}</p>
                <p className="text-[10.5px] text-[#7C828D]">GitHub Pages · Actions</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#DFE1E6] hover:bg-[#F2F3F5] text-xs font-medium text-[#17181C] transition-colors cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-[#5B606A] shrink-0" />
              {c.jsonExportBtn}
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#DFE1E6] hover:bg-[#F2F3F5] text-xs font-medium text-[#17181C] transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#5B606A] shrink-0" />
              {c.jsonImportBtn}
            </button>
          </div>

          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyLink}
              data-testid="copy-app-link-btn"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F2F3F5] hover:bg-[#E5E7EC] text-xs font-medium text-[#17181C] transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? c.copied : c.copyLinkBtn}
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5B606A] hover:text-[#17181C]"
            >
              {c.repoLabel}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
