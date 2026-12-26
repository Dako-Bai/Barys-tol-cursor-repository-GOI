import type { Language } from './types';

export type InspirationCategory =
  | 'encouragement'
  | 'focus'
  | 'wisdom'
  | 'break'
  | 'custom';

export interface InspirationItem {
  id: string;
  text: { kk: string; en: string };
  category: InspirationCategory;
  enabled: boolean;
  builtIn?: boolean;
  createdAt: number;
}

export interface InspirationSettings {
  enabled: boolean;
  intervalSec: number; // 45, 300, 600, 1200, 1800, 3600
  quietMode: boolean; // subtle pill only, no chime or mouth pop
  showInStage: boolean;
  activeCategories: InspirationCategory[];
  items: InspirationItem[];
}

export const INSPIRATION_STORAGE_KEY = 'barys_tol_inspiration_v1';

export const INSPIRATION_CATEGORIES: InspirationCategory[] = [
  'encouragement',
  'focus',
  'wisdom',
  'break',
  'custom',
];

export const INSPIRATION_INTERVAL_OPTIONS = [
  { value: 45, kk: '45 сек (сынақ)', en: '45s (demo)' },
  { value: 300, kk: '5 мин', en: '5 min' },
  { value: 600, kk: '10 мин', en: '10 min' },
  { value: 1200, kk: '20 мин', en: '20 min' },
  { value: 1800, kk: '30 мин', en: '30 min' },
  { value: 3600, kk: '60 мин', en: '60 min' },
];

export const DEFAULT_INSPIRATION_ITEMS: InspirationItem[] = [
  {
    id: 'bi-enc-1',
    category: 'encouragement',
    enabled: true,
    builtIn: true,
    createdAt: 1,
    text: {
      kk: 'Қадам-қадаммен бәріне жетесің — бүгінгі қарқының өте жақсы.',
      en: 'Step by step, you are getting there — your pace today is wonderful.',
    },
  },
  {
    id: 'bi-enc-2',
    category: 'encouragement',
    enabled: true,
    builtIn: true,
    createdAt: 2,
    text: {
      kk: 'Кішкентай істің өзі үлкен нәтиженің берік негізі.',
      en: 'Even small progress builds the strongest foundation.',
    },
  },
  {
    id: 'bi-enc-3',
    category: 'encouragement',
    enabled: true,
    builtIn: true,
    createdAt: 3,
    text: {
      kk: 'Сенде ойды іске асыруға жеткілікті сабыр мен дарын бар.',
      en: 'You have the calm and creativity to bring this idea to life.',
    },
  },
  {
    id: 'bi-foc-1',
    category: 'focus',
    enabled: true,
    builtIn: true,
    createdAt: 4,
    text: {
      kk: 'Дәл қазір тек бір маңызды қадамға назар аудар.',
      en: 'Focus gently on just one meaningful step right now.',
    },
  },
  {
    id: 'bi-foc-2',
    category: 'focus',
    enabled: true,
    builtIn: true,
    createdAt: 5,
    text: {
      kk: '25 минут таза зейін + 5 минут тыныс — миың сергек қалады.',
      en: '25 min deep focus + 5 min calm rest keeps your mind crisp.',
    },
  },
  {
    id: 'bi-foc-3',
    category: 'focus',
    enabled: true,
    builtIn: true,
    createdAt: 6,
    text: {
      kk: 'Мінсіз болуы шарт емес — аяқталған нәтиже анағұрлым құнды.',
      en: 'Progress beats perfection — finishing matters more than polishing forever.',
    },
  },
  {
    id: 'bi-wis-1',
    category: 'wisdom',
    enabled: true,
    builtIn: true,
    createdAt: 7,
    text: {
      kk: 'Сабыр түбі — сары алтын.',
      en: 'Patience turns steady effort into gold.',
    },
  },
  {
    id: 'bi-wis-2',
    category: 'wisdom',
    enabled: true,
    builtIn: true,
    createdAt: 8,
    text: {
      kk: 'Көз қорқақ, қол батыр — бастап кеткеніңде жол өзі ашылады.',
      en: 'The path reveals itself once you take the first calm step.',
    },
  },
  {
    id: 'bi-wis-3',
    category: 'wisdom',
    enabled: true,
    builtIn: true,
    createdAt: 9,
    text: {
      kk: 'Тауды тескен су тамшысы емес — оның тұрақтылығы.',
      en: 'It is consistency, not speed, that carves lasting work.',
    },
  },
  {
    id: 'bi-brk-1',
    category: 'break',
    enabled: true,
    builtIn: true,
    createdAt: 10,
    text: {
      kk: 'Иығыңды босатып, терең тыныс ал — ойың бірден айқындалады.',
      en: 'Drop your shoulders and take one slow breath — clarity follows.',
    },
  },
  {
    id: 'bi-brk-2',
    category: 'break',
    enabled: true,
    builtIn: true,
    createdAt: 11,
    text: {
      kk: 'Бір жұтым су іш және 20 секунд алысқа қарап көзіңді демалт.',
      en: 'Take a sip of water and rest your eyes on something far away for 20s.',
    },
  },
  {
    id: 'bi-brk-3',
    category: 'break',
    enabled: true,
    builtIn: true,
    createdAt: 12,
    text: {
      kk: 'Арқаңды тіктеп отырып, мойныңды ақырын созып жібер.',
      en: 'Unclench your jaw, straighten your back, and gently stretch your neck.',
    },
  },
];

export function createDefaultInspirationSettings(): InspirationSettings {
  return {
    enabled: true,
    intervalSec: 600,
    quietMode: false,
    showInStage: true,
    activeCategories: [...INSPIRATION_CATEGORIES],
    items: DEFAULT_INSPIRATION_ITEMS.map((item) => ({
      ...item,
      text: { ...item.text },
    })),
  };
}

export function validateInspirationItem(raw: unknown): InspirationItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id.trim()) return null;

  const validCats: InspirationCategory[] = [...INSPIRATION_CATEGORIES];
  const category = validCats.includes(o.category as InspirationCategory)
    ? (o.category as InspirationCategory)
    : 'custom';

  let kk = '';
  let en = '';
  if (o.text && typeof o.text === 'object') {
    const t = o.text as Record<string, unknown>;
    kk = typeof t.kk === 'string' ? t.kk.trim().slice(0, 180) : '';
    en = typeof t.en === 'string' ? t.en.trim().slice(0, 180) : '';
  } else if (typeof o.text === 'string') {
    kk = o.text.trim().slice(0, 180);
    en = kk;
  }

  if (!kk && !en) return null;
  if (!kk) kk = en;
  if (!en) en = kk;

  return {
    id: o.id.slice(0, 80),
    text: { kk, en },
    category,
    enabled: o.enabled !== false,
    builtIn: o.builtIn === true,
    createdAt: typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : Date.now(),
  };
}

export function loadInspirationSettings(): InspirationSettings {
  const defaults = createDefaultInspirationSettings();
  if (typeof localStorage === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(INSPIRATION_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    const validInterval = INSPIRATION_INTERVAL_OPTIONS.some((x) => x.value === parsed.intervalSec)
      ? (parsed.intervalSec as number)
      : defaults.intervalSec;

    const cats = Array.isArray(parsed.activeCategories)
      ? parsed.activeCategories.filter((c): c is InspirationCategory =>
          INSPIRATION_CATEGORIES.includes(c as InspirationCategory),
        )
      : defaults.activeCategories;

    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((it) => validateInspirationItem(it))
          .filter((it): it is InspirationItem => it !== null)
      : defaults.items;

    return {
      enabled: parsed.enabled !== false,
      intervalSec: validInterval,
      quietMode: parsed.quietMode === true,
      showInStage: parsed.showInStage !== false,
      activeCategories: cats.length > 0 ? cats : defaults.activeCategories,
      items: items.length > 0 ? items : defaults.items,
    };
  } catch {
    return defaults;
  }
}

export function saveInspirationSettings(settings: InspirationSettings): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(INSPIRATION_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function getEligibleInspirations(settings: InspirationSettings): InspirationItem[] {
  return settings.items.filter(
    (item) => item.enabled && settings.activeCategories.includes(item.category),
  );
}

export function pickNextInspiration(
  settings: InspirationSettings,
  lastId?: string | null,
  rng: () => number = Math.random,
): InspirationItem | null {
  const pool = getEligibleInspirations(settings);
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const filtered = lastId ? pool.filter((p) => p.id !== lastId) : pool;
  const src = filtered.length > 0 ? filtered : pool;
  const idx = Math.floor(rng() * src.length) % src.length;
  return src[idx];
}

export function getInspirationText(item: InspirationItem, lang: Language): string {
  return lang === 'kk' ? item.text.kk || item.text.en : item.text.en || item.text.kk;
}

export function serializeInspirationItems(items: InspirationItem[]): string {
  return JSON.stringify(
    {
      format: 'barys-tol-inspiration-v1',
      items,
    },
    null,
    2,
  );
}

export function parseInspirationImport(json: string): InspirationItem[] | null {
  try {
    const parsed = JSON.parse(json) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).items)
      ? ((parsed as Record<string, unknown>).items as unknown[])
      : null;
    if (!arr) return null;
    const valid = arr
      .map((item) => validateInspirationItem(item))
      .filter((item): item is InspirationItem => item !== null)
      .map((item) => ({ ...item, builtIn: false }));
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}
