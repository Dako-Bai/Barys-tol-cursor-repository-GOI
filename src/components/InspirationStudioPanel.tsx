import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  INSPIRATION_CATEGORIES,
  INSPIRATION_INTERVAL_OPTIONS,
  createDefaultInspirationSettings,
  getInspirationText,
  parseInspirationImport,
  serializeInspirationItems,
  type InspirationCategory,
  type InspirationItem,
  type InspirationSettings,
} from '../engine/inspiration';
import type { Language } from '../engine/types';

interface InspirationStudioPanelProps {
  settings: InspirationSettings;
  lang: Language;
  onChange: (next: InspirationSettings) => void;
  onPreviewWhisper: (item?: InspirationItem) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_LABELS: Record<InspirationCategory, { kk: string; en: string }> = {
  encouragement: { kk: 'Қолдау', en: 'Support' },
  focus: { kk: 'Зейін', en: 'Focus' },
  wisdom: { kk: 'Даналық', en: 'Wisdom' },
  break: { kk: 'Үзіліс', en: 'Break' },
  custom: { kk: 'Өзімдікі', en: 'Custom' },
};

const COPY = {
  kk: {
    intro: 'Жұмыс пен оқу кезінде алаңдатпай, жұмсақ қолдау мен ой салу сөздерін көрсетеді.',
    masterLabel: 'Қосулы',
    masterDesc: 'Шабыт пен қолдау ескертулері',
    showStage: 'Сахнада көрсету',
    quietMode: 'Тыныш режим (дыбыссыз)',
    intervalLabel: 'Жиілігі',
    showNow: 'Қазір көрсету',
    allCats: 'Барлығы',
    inputPlaceholder: 'Өз қолдау сөзіңізді немесе ойыңызды жазыңыз...',
    addBtn: 'Қосу',
    saveBtn: 'Сақтау',
    cancelBtn: 'Болдырмау',
    editTitle: 'Өзгерту',
    deleteTitle: 'Өшіру',
    previewTitle: 'Алдын ала көру',
    exportBtn: 'JSON экспорт',
    importBtn: 'JSON импорт',
    resetBtn: 'Қалпына келтіру',
    empty: 'Бұл санатта жазба жоқ.',
    activeCount: 'белсенді',
    toastAdded: 'Жазба қосылды',
    toastUpdated: 'Жазба жаңартылды',
    toastDeleted: 'Жазба өшірілді',
    toastExported: 'Шабыт сөздері экспортталды',
    toastImported: 'Жазбалар импортталды',
    toastImportError: 'JSON файлы дұрыс емес',
    toastReset: 'Әдепкі жазбалар қалпына келтірілді',
  },
  en: {
    intro: 'Gentle, non-intrusive reminders to keep focus steady and spirits warm.',
    masterLabel: 'Enabled',
    masterDesc: 'Focus & inspiration whispers',
    showStage: 'Show on stage',
    quietMode: 'Quiet mode (silent)',
    intervalLabel: 'Frequency',
    showNow: 'Show now',
    allCats: 'All',
    inputPlaceholder: 'Write your own encouraging note or reminder...',
    addBtn: 'Add',
    saveBtn: 'Save',
    cancelBtn: 'Cancel',
    editTitle: 'Edit',
    deleteTitle: 'Delete',
    previewTitle: 'Preview',
    exportBtn: 'Export JSON',
    importBtn: 'Import JSON',
    resetBtn: 'Reset',
    empty: 'No notes in this category yet.',
    activeCount: 'active',
    toastAdded: 'Note added',
    toastUpdated: 'Note updated',
    toastDeleted: 'Note deleted',
    toastExported: 'Notes exported as JSON',
    toastImported: 'Notes imported',
    toastImportError: 'Invalid JSON file',
    toastReset: 'Defaults restored',
  },
};

export function InspirationStudioPanel({
  settings,
  lang,
  onChange,
  onPreviewWhisper,
  onNotify,
}: InspirationStudioPanelProps) {
  const c = COPY[lang];
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [filterCat, setFilterCat] = useState<InspirationCategory | 'all'>('all');
  const [draftText, setDraftText] = useState('');
  const [draftCat, setDraftCat] = useState<InspirationCategory>('custom');
  const [editingId, setEditingId] = useState<string | null>(null);

  const enabledCount = settings.items.filter((i) => i.enabled).length;
  const visibleItems =
    filterCat === 'all'
      ? settings.items
      : settings.items.filter((i) => i.category === filterCat);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftText.trim().slice(0, 180);
    if (!cleaned) return;

    if (editingId) {
      onChange({
        ...settings,
        items: settings.items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                category: draftCat,
                text: { ...item.text, [lang]: cleaned },
              }
            : item,
        ),
      });
      setEditingId(null);
      setDraftText('');
      onNotify(c.toastUpdated);
      return;
    }

    const nextItem: InspirationItem = {
      id: `custom-insp-${Date.now()}`,
      category: draftCat,
      enabled: true,
      builtIn: false,
      createdAt: Date.now(),
      text: { kk: cleaned, en: cleaned },
    };
    onChange({
      ...settings,
      activeCategories: settings.activeCategories.includes(draftCat)
        ? settings.activeCategories
        : [...settings.activeCategories, draftCat],
      items: [nextItem, ...settings.items],
    });
    setDraftText('');
    onNotify(c.toastAdded);
  };

  const handleStartEdit = (item: InspirationItem) => {
    setEditingId(item.id);
    setDraftText(getInspirationText(item, lang));
    setDraftCat(item.category);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDraftText('');
    setDraftCat('custom');
  };

  const handleToggleItem = (id: string) => {
    onChange({
      ...settings,
      items: settings.items.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    });
  };

  const handleDeleteItem = (id: string) => {
    if (editingId === id) handleCancelEdit();
    onChange({
      ...settings,
      items: settings.items.filter((item) => item.id !== id),
    });
    onNotify(c.toastDeleted);
  };

  const handleExport = () => {
    const json = serializeInspirationItems(settings.items);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'barys-tol-inspiration.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify(c.toastExported);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseInspirationImport(text);
      if (!imported) {
        onNotify(c.toastImportError);
        return;
      }
      const existingIds = new Set(settings.items.map((i) => i.id));
      const deduped = imported.map((item, idx) =>
        existingIds.has(item.id)
          ? { ...item, id: `imp-${Date.now()}-${idx}` }
          : item,
      );
      onChange({
        ...settings,
        items: [...deduped, ...settings.items],
      });
      onNotify(c.toastImported);
    } catch {
      onNotify(c.toastImportError);
    }
  };

  const handleReset = () => {
    handleCancelEdit();
    onChange(createDefaultInspirationSettings());
    onNotify(c.toastReset);
  };

  return (
    <div className="space-y-4" data-testid="inspiration-studio-panel">
      <p className="text-xs text-[#5B606A] leading-relaxed">{c.intro}</p>

      {/* Top master settings */}
      <div className="rounded-xl bg-[#FAFBFD] border border-[#E5E7EC] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              data-testid="inspiration-master-toggle"
              checked={settings.enabled}
              onChange={(e) => onChange({ ...settings, enabled: e.target.checked })}
              className="accent-[#1C4E80] w-4 h-4 rounded cursor-pointer"
            />
            <span className="text-xs font-semibold text-[#17181C]">
              {c.masterDesc}
            </span>
          </label>

          <button
            type="button"
            data-testid="inspiration-show-now-btn"
            onClick={() => onPreviewWhisper()}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-[#1C4E80] text-white hover:bg-[#163E66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {c.showNow}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E7EC]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showInStage}
                onChange={(e) => onChange({ ...settings, showInStage: e.target.checked })}
                className="accent-[#1C4E80] w-3.5 h-3.5 rounded cursor-pointer"
              />
              {c.showStage}
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17181C] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.quietMode}
                onChange={(e) => onChange({ ...settings, quietMode: e.target.checked })}
                className="accent-[#1C4E80] w-3.5 h-3.5 rounded cursor-pointer"
              />
              {c.quietMode}
            </label>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="insp-interval" className="text-xs text-[#5B606A]">
              {c.intervalLabel}
            </label>
            <select
              id="insp-interval"
              value={settings.intervalSec}
              onChange={(e) => onChange({ ...settings, intervalSec: Number(e.target.value) })}
              className="h-8 px-2 text-xs font-medium text-[#17181C] bg-white border border-[#DFE1E6] rounded-lg cursor-pointer"
            >
              {INSPIRATION_INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {lang === 'kk' ? opt.kk : opt.en}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Add / Edit note form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            data-testid="inspiration-input"
            maxLength={180}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={c.inputPlaceholder}
            className="flex-1 h-9 px-3 text-xs text-[#17181C] bg-[#F7F8FA] border border-[#DFE1E6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D6FD6]/30 focus:border-[#1D6FD6]"
          />
          <select
            aria-label="Category"
            value={draftCat}
            onChange={(e) => setDraftCat(e.target.value as InspirationCategory)}
            className="h-9 px-2.5 text-xs font-medium text-[#17181C] bg-white border border-[#DFE1E6] rounded-lg cursor-pointer shrink-0"
          >
            {INSPIRATION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat][lang]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            data-testid="inspiration-add-btn"
            disabled={!draftText.trim()}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-[#17181C] text-white hover:bg-[#2C2E36] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {editingId ? c.saveBtn : c.addBtn}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center justify-center h-9 px-2.5 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#5B606A] hover:bg-[#F2F3F5] cursor-pointer shrink-0"
              aria-label={c.cancelBtn}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`h-7 px-2.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
              filterCat === 'all'
                ? 'bg-[#17181C] text-white border-[#17181C]'
                : 'bg-white text-[#5B606A] border-[#DFE1E6] hover:bg-[#F2F3F5]'
            }`}
          >
            {c.allCats}
          </button>
          {INSPIRATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`h-7 px-2.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#1C4E80] text-white border-[#1C4E80]'
                  : 'bg-white text-[#5B606A] border-[#DFE1E6] hover:bg-[#F2F3F5]'
              }`}
            >
              {CATEGORY_LABELS[cat][lang]}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[#7C828D]">
          {enabledCount}/{settings.items.length} {c.activeCount}
        </span>
      </div>

      {/* Scrollable Notes List */}
      <div className="max-h-[248px] overflow-y-auto studio-scroll rounded-xl border border-[#E5E7EC] divide-y divide-[#ECEEF2] bg-white">
        {visibleItems.length === 0 ? (
          <p className="p-4 text-xs text-[#7C828D] text-center">{c.empty}</p>
        ) : (
          visibleItems.map((item) => (
            <div
              key={item.id}
              data-testid={`inspiration-row-${item.id}`}
              className={`flex items-start gap-2.5 p-2.5 transition-colors ${
                item.enabled ? 'bg-white' : 'bg-[#FAFBFD] opacity-65'
              }`}
            >
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={() => handleToggleItem(item.id)}
                className="accent-[#1C4E80] w-3.5 h-3.5 mt-0.5 rounded cursor-pointer shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#17181C] leading-snug break-words">
                  {getInspirationText(item, lang)}
                </p>
                <span className="inline-block text-[10px] font-medium text-[#7C828D] mt-0.5">
                  {CATEGORY_LABELS[item.category][lang]}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title={c.previewTitle}
                  onClick={() => onPreviewWhisper(item)}
                  className="w-7 h-7 rounded-md flex items-center justify-center text-[#5B606A] hover:text-[#1C4E80] hover:bg-[#F2F7FF] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
                {!item.builtIn && (
                  <>
                    <button
                      type="button"
                      title={c.editTitle}
                      onClick={() => handleStartEdit(item)}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title={c.deleteTitle}
                      onClick={() => handleDeleteItem(item.id)}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer export/import/reset */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#ECEEF2]">
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {c.exportBtn}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          {c.importBtn}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg bg-white border border-[#DFE1E6] text-[#5B606A] hover:text-[#17181C] hover:bg-[#F2F3F5] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {c.resetBtn}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImport(file);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
