/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { DesktopOverlayMode } from './components/DesktopOverlayMode';
import { DownloadModal } from './components/DownloadModal';
import { GlobalCursorOverlay } from './components/GlobalCursorOverlay';
import { Stage } from './components/Stage';
import { Studio } from './components/Studio';
import {
  BUILTIN_CHARACTERS,
  DEFAULT_SOUND_PREFS,
  STORAGE_KEYS,
  cloneStyle,
  createSurpriseStyle,
  parseStyleJson,
  serializeStyle,
  validateStyleObject,
} from './engine/characters';
import { I18N } from './engine/i18n';
import {
  getInspirationText,
  loadInspirationSettings,
  pickNextInspiration,
  saveInspirationSettings,
  type InspirationItem,
  type InspirationSettings,
} from './engine/inspiration';
import { soundEngine } from './engine/sound';
import type {
  CharacterStyle,
  Language,
  SoundReactionPrefs,
  SpeciesId,
  ToyKind,
} from './engine/types';

function loadSavedStyles(): CharacterStyle[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedStyles);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => validateStyleObject(item))
      .filter((item): item is CharacterStyle => item !== null);
  } catch {
    return [];
  }
}

function loadInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.language);
    return stored === 'en' ? 'en' : 'kk';
  } catch {
    return 'kk';
  }
}

function loadSoundPrefs(): SoundReactionPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.soundPrefs);
    if (!raw) return { ...DEFAULT_SOUND_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SOUND_PREFS };
    const merged = { ...DEFAULT_SOUND_PREFS };
    for (const key of Object.keys(DEFAULT_SOUND_PREFS) as Array<keyof SoundReactionPrefs>) {
      if (typeof (parsed as Record<string, unknown>)[key] === 'boolean') {
        merged[key] = Boolean((parsed as Record<string, unknown>)[key]);
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_SOUND_PREFS };
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(loadInitialLanguage);
  const [savedStyles, setSavedStyles] = useState<CharacterStyle[]>(loadSavedStyles);
  const [draftStyle, setDraftStyle] = useState<CharacterStyle>(() => {
    try {
      const activeId = localStorage.getItem(STORAGE_KEYS.activeStyleId);
      const saved = loadSavedStyles();
      const found = [...BUILTIN_CHARACTERS, ...saved].find((s) => s.id === activeId);
      return found ? { ...found, name: { ...found.name } } : BUILTIN_CHARACTERS[0];
    } catch {
      return BUILTIN_CHARACTERS[0];
    }
  });

  const [globalActive, setGlobalActive] = useState(false);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.soundMuted) === 'true';
    } catch {
      return false;
    }
  });
  const [soundPrefs, setSoundPrefs] = useState<SoundReactionPrefs>(loadSoundPrefs);
  const [volume, setVolume] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.volume);
      if (raw === null) return 0.45;
      const v = parseFloat(raw);
      return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.45;
    } catch {
      return 0.45;
    }
  });
  const [sleepAfterSec, setSleepAfterSec] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.sleepAfterSec);
      if (raw === null) return 10;
      const v = parseInt(raw, 10);
      return [4, 6, 10, 20].includes(v) ? v : 10;
    } catch {
      return 10;
    }
  });
  const [preferredToy, setPreferredToy] = useState<ToyKind>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.preferredToy) === 'asyk' ? 'asyk' : 'yarn';
    } catch {
      return 'yarn';
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [inspirationSettings, setInspirationSettings] = useState<InspirationSettings>(
    loadInspirationSettings,
  );
  const [activeWhisper, setActiveWhisper] = useState<InspirationItem | null>(null);
  const [whisperKey, setWhisperKey] = useState(0);
  const [routeHash, setRouteHash] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash : '',
  );

  const t = I18N[lang];
  const allStyles = [...BUILTIN_CHARACTERS, ...savedStyles];

  useEffect(() => {
    const onHashChange = () => setRouteHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    window.barysDesktop?.syncStyle?.(draftStyle);
  }, [draftStyle]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEYS.language, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    soundEngine.setMuted(soundMuted);
    soundEngine.setVolume(volume);
    soundEngine.setPrefs(soundPrefs);
    try {
      localStorage.setItem(STORAGE_KEYS.soundMuted, String(soundMuted));
      localStorage.setItem(STORAGE_KEYS.volume, String(volume));
      localStorage.setItem(STORAGE_KEYS.soundPrefs, JSON.stringify(soundPrefs));
      localStorage.setItem(STORAGE_KEYS.sleepAfterSec, String(sleepAfterSec));
      localStorage.setItem(STORAGE_KEYS.preferredToy, preferredToy);
    } catch {
      // ignore
    }
  }, [soundMuted, volume, soundPrefs, sleepAfterSec, preferredToy]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedStyles, JSON.stringify(savedStyles));
    } catch {
      // ignore
    }
  }, [savedStyles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeStyleId, draftStyle.id);
    } catch {
      // ignore
    }
  }, [draftStyle.id]);

  useEffect(() => {
    saveInspirationSettings(inspirationSettings);
  }, [inspirationSettings]);

  const showWhisper = (explicitItem?: InspirationItem) => {
    const next =
      explicitItem ?? pickNextInspiration(inspirationSettings, activeWhisper?.id ?? null);
    if (!next) return;
    setActiveWhisper(next);
    setWhisperKey((k) => k + 1);
  };

  // Periodic gentle whisper scheduler
  useEffect(() => {
    if (!inspirationSettings.enabled || !inspirationSettings.showInStage) {
      return;
    }
    const ms = Math.max(15000, inspirationSettings.intervalSec * 1000);
    const id = window.setInterval(() => {
      const next = pickNextInspiration(inspirationSettings, null);
      if (next) {
        setActiveWhisper(next);
        setWhisperKey((k) => k + 1);
      }
    }, ms);
    return () => window.clearInterval(id);
  }, [inspirationSettings]);

  // Auto-fade active whisper gently after 6.5s
  useEffect(() => {
    if (!activeWhisper) return;
    const id = window.setTimeout(() => {
      setActiveWhisper(null);
    }, 6500);
    return () => window.clearTimeout(id);
  }, [activeWhisper, whisperKey]);

  // Global hotkey: Alt+Shift+C toggles global pet cursor overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setGlobalActive((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectStyle = (style: CharacterStyle) => {
    soundEngine.unlock();
    soundEngine.playSwitch();
    setDraftStyle({ ...style, name: { ...style.name } });
  };

  const handleDraftChange = (patch: Partial<CharacterStyle>) => {
    setDraftStyle((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const handleNameChange = (name: string) => {
    setDraftStyle((prev) => ({
      ...prev,
      name: {
        ...prev.name,
        [lang]: name,
      },
    }));
  };

  const handleSelectSpecies = (species: SpeciesId) => {
    const base = BUILTIN_CHARACTERS.find((c) => c.species === species);
    if (!base) return;
    soundEngine.unlock();
    soundEngine.playSwitch();
    setDraftStyle((prev) => ({
      ...base,
      id: prev.builtIn ? base.id : prev.id,
      builtIn: prev.builtIn,
      name: prev.builtIn ? { ...base.name } : { ...prev.name },
      scale: prev.scale,
      smoothness: prev.smoothness,
      anchorDotSize: prev.anchorDotSize,
      showOutline: prev.showOutline,
      showShadow: prev.showShadow,
      showNose: prev.showNose,
      accessory: prev.accessory,
    }));
  };

  const handleSurprise = () => {
    soundEngine.unlock();
    soundEngine.playSwitch();
    setDraftStyle(createSurpriseStyle(draftStyle));
  };

  const handleCopy = () => {
    const copied = cloneStyle(draftStyle, {
      id: `custom-${Date.now()}`,
      name: {
        kk: `${draftStyle.name.kk} (көшірме)`,
        en: `${draftStyle.name.en} (copy)`,
      },
    });
    setDraftStyle(copied);
    setSavedStyles((prev) => [copied, ...prev]);
    showToast(t.toastCopied);
  };

  const handleSave = () => {
    const isBuiltIn = draftStyle.builtIn === true;
    const toSave: CharacterStyle = isBuiltIn
      ? cloneStyle(draftStyle, {
          id: `custom-${Date.now()}`,
          name: {
            kk: draftStyle.name.kk.trim() || t.speciesNames[draftStyle.species],
            en: draftStyle.name.en.trim() || t.speciesNames[draftStyle.species],
          },
        })
      : {
          ...draftStyle,
          builtIn: false,
          name: {
            kk: draftStyle.name.kk.trim() || t.speciesNames[draftStyle.species],
            en: draftStyle.name.en.trim() || t.speciesNames[draftStyle.species],
          },
        };

    setSavedStyles((prev) => {
      const idx = prev.findIndex((s) => s.id === toSave.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = toSave;
        return next;
      }
      return [toSave, ...prev];
    });
    setDraftStyle(toSave);
    soundEngine.unlock();
    soundEngine.playSwitch();
    showToast(t.toastSaved);
  };

  const handleDelete = () => {
    if (draftStyle.builtIn) {
      showToast(t.toastCannotDeleteBuiltIn);
      return;
    }
    setSavedStyles((prev) => prev.filter((s) => s.id !== draftStyle.id));
    setDraftStyle(BUILTIN_CHARACTERS[0]);
    showToast(t.toastDeleted);
  };

  const handleExport = () => {
    const json = serializeStyle(draftStyle);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draftStyle.species}-cursor.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toastExported);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseStyleJson(text);
      if (!imported) {
        showToast(t.toastImportError);
        return;
      }
      setSavedStyles((prev) => [imported, ...prev]);
      setDraftStyle(imported);
      showToast(t.toastImported);
    } catch {
      showToast(t.toastImportError);
    }
  };

  const handleReset = () => {
    setVolume(0.45);
    setSoundMuted(false);
    setSoundPrefs({ ...DEFAULT_SOUND_PREFS });
    setSleepAfterSec(10);
    setPreferredToy('yarn');
    setDraftStyle(BUILTIN_CHARACTERS[0]);
    showToast(t.toastReset);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (routeHash === '#overlay') {
    return (
      <DesktopOverlayMode
        style={draftStyle}
        sleepAfterSec={sleepAfterSec}
        whisperText={
          inspirationSettings.enabled && !inspirationSettings.quietMode && activeWhisper
            ? getInspirationText(activeWhisper, lang)
            : null
        }
      />
    );
  }

  return (
    <div
      className="min-h-screen bg-[#F2F2F4] text-[#17181C]"
      data-global-cursor={globalActive ? 'on' : 'off'}
      data-lang={lang}
    >
      {/* Clean single-row 3-zone header */}
      <header className="sticky top-0 z-40 bg-[#F2F2F4]/92 backdrop-blur-md border-b border-[#DFE1E6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-6">
          <a
            href="#stage"
            className="font-display text-lg font-extrabold tracking-tight text-[#17181C] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5B606A]">
            <button
              type="button"
              onClick={() => scrollToSection('stage')}
              className="hover:text-[#17181C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navStage}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('studio')}
              className="hover:text-[#17181C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navGallery}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('studio')}
              className="hover:text-[#17181C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navStudio}
            </button>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'kk' ? 'en' : 'kk'))}
              className="font-mono text-xs hover:text-[#17181C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Switch language"
            >
              {lang === 'kk' ? 'KK / EN' : 'EN / KK'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'kk' ? 'en' : 'kk'))}
              className="md:hidden px-2.5 py-2 text-xs font-mono font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] whitespace-nowrap shrink-0"
              aria-label="Switch language"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              data-testid="header-download-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#1C4E80] shrink-0" />
              <span className="hidden sm:inline">{lang === 'kk' ? 'Жүктеп алу' : 'Download'}</span>
            </button>
            <button
              type="button"
              onClick={() => setGlobalActive((prev) => !prev)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                globalActive
                  ? 'bg-[#17181C] text-white hover:bg-[#2C2E36]'
                  : 'bg-[#1C4E80] text-white hover:bg-[#163E66]'
              }`}
            >
              {globalActive ? t.globalOn : t.globalOff}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-10">
        {/* Interactive Stage */}
        <div id="stage" className="scroll-mt-20">
          <Stage
            style={draftStyle}
            lang={lang}
            t={t}
            globalActive={globalActive}
            soundMuted={soundMuted}
            onToggleSound={() => setSoundMuted((m) => !m)}
            volume={volume}
            onVolumeChange={(v) => {
              setVolume(v);
              if (soundMuted && v > 0) setSoundMuted(false);
            }}
            sleepAfterSec={sleepAfterSec}
            onSleepAfterChange={setSleepAfterSec}
            preferredToy={preferredToy}
            onPreferredToyChange={setPreferredToy}
            activeWhisper={inspirationSettings.showInStage ? activeWhisper : null}
            whisperKey={whisperKey}
            whisperQuietMode={inspirationSettings.quietMode}
            onDismissWhisper={() => setActiveWhisper(null)}
            onNextWhisper={() => showWhisper()}
          />
        </div>

        {/* Integrated Styles Gallery + Two-column Studio Customizer */}
        <div id="studio" className="scroll-mt-20 pt-6 border-t border-[#DFE1E6]">
          <Studio
            style={draftStyle}
            allStyles={allStyles}
            lang={lang}
            t={t}
            globalActive={globalActive}
            onToggleGlobal={() => setGlobalActive((prev) => !prev)}
            volume={volume}
            onVolumeChange={(v) => {
              setVolume(v);
              if (soundMuted && v > 0) setSoundMuted(false);
            }}
            soundMuted={soundMuted}
            onToggleSound={() => setSoundMuted((m) => !m)}
            soundPrefs={soundPrefs}
            onToggleSoundPref={(key) =>
              setSoundPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
            }
            preferredToy={preferredToy}
            onPreferredToyChange={setPreferredToy}
            onSelectStyle={handleSelectStyle}
            onChange={handleDraftChange}
            onNameChange={handleNameChange}
            onSelectSpecies={handleSelectSpecies}
            onSurprise={handleSurprise}
            onCopy={handleCopy}
            onSave={handleSave}
            onDelete={handleDelete}
            onExport={handleExport}
            onImport={handleImport}
            onReset={handleReset}
            inspirationSettings={inspirationSettings}
            onInspirationChange={(next) => {
              setInspirationSettings(next);
              if (!next.enabled || !next.showInStage) {
                setActiveWhisper(null);
              }
            }}
            onPreviewWhisper={(item) => {
              soundEngine.unlock();
              showWhisper(item);
            }}
            onNotify={showToast}
          />
        </div>
      </main>

      <footer className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 mt-4 border-t border-[#DFE1E6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#7C828D]">
        <span>
          {t.brand} · {t.speciesNames.barys}, {t.speciesNames.qulyn}, {t.speciesNames.bota},{' '}
          {t.speciesNames.buzau}, {t.speciesNames.qozy}, {t.speciesNames.laq}
        </span>
        <span className="font-mono">{t.hotkeyHint}</span>
      </footer>

      <GlobalCursorOverlay
        active={globalActive}
        style={draftStyle}
        sleepAfterSec={sleepAfterSec}
      />

      <DownloadModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        lang={lang}
        style={draftStyle}
        onExportJson={handleExport}
        onImportJson={handleImport}
        onNotify={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#17181C] text-white text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
