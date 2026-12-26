import type {
  AccessoryId,
  CharacterStyle,
  CoatPattern,
  Language,
  SoundReactionPrefs,
  SpeciesId,
} from './types';

export const SPECIES_LIST: SpeciesId[] = [
  'barys',
  'qulyn',
  'bota',
  'buzau',
  'qozy',
  'laq',
  'cat',
];

export const PATTERN_LIST: CoatPattern[] = [
  'solid',
  'rosettes',
  'stripes',
  'spots',
  'tuxedo',
  'woolly',
];

export const ACCESSORY_LIST: AccessoryId[] = [
  'none',
  'taqiya',
  'tumar',
  'scarf',
  'bell',
  'bowtie',
  'santa',
];

export const DEFAULT_SOUND_PREFS: SoundReactionPrefs = {
  tap: true,
  purr: true,
  dizzy: true,
  sleep: true,
  voice: true,
  roll: true,
  toy: true,
};

export const SPECIES_SPEECH: Record<SpeciesId, string[]> = {
  barys: ['Пррф!', 'МИЯУ!', 'Ур-р!'],
  qulyn: ['ТЫҚЫР!', 'Иго-го!', 'Фрр-р!'],
  bota: ['БОЗ!', 'Бо-о!', 'Үү-үү!'],
  buzau: ['МӨӨ!', 'Мө-ө-ө!', 'Мүү!'],
  qozy: ['МӘӘ!', 'Мә-ә!', 'Бә-ә!'],
  laq: ['ШІР!', 'Мәә-һә!', 'Ке-ке!'],
  cat: ['МИЯУ!', 'Прр-р!', 'Мәу!'],
};

export const BUILTIN_CHARACTERS: CharacterStyle[] = [
  {
    id: 'builtin-barys',
    name: { kk: 'Қар барысы', en: 'Snow Leopard' },
    species: 'barys',
    pattern: 'rosettes',
    primaryColor: '#ECEFF3',
    secondaryColor: '#565E6B',
    innerEarColor: '#EAB8BE',
    bellyColor: '#FFFFFF',
    accessoryColor: '#2B9EB3',
    eyeColor: '#4A9FC4',
    eyeSize: 1.08,
    pupilSize: 0.56,
    scale: 1.05,
    smoothness: 0.22,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'tumar',
    builtIn: true,
  },
  {
    id: 'builtin-qulyn',
    name: { kk: 'Құлын', en: 'Foal' },
    species: 'qulyn',
    pattern: 'tuxedo',
    primaryColor: '#B87246',
    secondaryColor: '#3E271A',
    innerEarColor: '#DFB0A3',
    bellyColor: '#D8A27A',
    accessoryColor: '#1B6E8C',
    eyeColor: '#3B2418',
    eyeSize: 1.04,
    pupilSize: 0.62,
    scale: 1.04,
    smoothness: 0.22,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'scarf',
    builtIn: true,
  },
  {
    id: 'builtin-bota',
    name: { kk: 'Бота', en: 'Baby Camel' },
    species: 'bota',
    pattern: 'solid',
    primaryColor: '#DFB880',
    secondaryColor: '#A97C47',
    innerEarColor: '#EBCAB3',
    bellyColor: '#F3DFC0',
    accessoryColor: '#C83E4D',
    eyeColor: '#3C2819',
    eyeSize: 1.08,
    pupilSize: 0.64,
    scale: 1.06,
    smoothness: 0.18,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'bell',
    builtIn: true,
  },
  {
    id: 'builtin-buzau',
    name: { kk: 'Бұзау', en: 'Calf' },
    species: 'buzau',
    pattern: 'spots',
    primaryColor: '#F6F2EA',
    secondaryColor: '#6C4A33',
    innerEarColor: '#EFBAC0',
    bellyColor: '#FFFFFF',
    accessoryColor: '#C83E4D',
    eyeColor: '#2F241E',
    eyeSize: 1.05,
    pupilSize: 0.6,
    scale: 1.05,
    smoothness: 0.19,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'bell',
    builtIn: true,
  },
  {
    id: 'builtin-qozy',
    name: { kk: 'Қозы', en: 'Lamb' },
    species: 'qozy',
    pattern: 'woolly',
    primaryColor: '#FAF8F4',
    secondaryColor: '#D6BFA8',
    innerEarColor: '#EDBDC2',
    bellyColor: '#FFFFFF',
    accessoryColor: '#1E5B70',
    eyeColor: '#2D2724',
    eyeSize: 1.1,
    pupilSize: 0.62,
    scale: 1.04,
    smoothness: 0.21,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'taqiya',
    builtIn: true,
  },
  {
    id: 'builtin-laq',
    name: { kk: 'Лақ', en: 'Kid Goat' },
    species: 'laq',
    pattern: 'tuxedo',
    primaryColor: '#EFF1F3',
    secondaryColor: '#A2AAB5',
    innerEarColor: '#E9BCC1',
    bellyColor: '#FFFFFF',
    accessoryColor: '#1B6E8C',
    eyeColor: '#C59A38',
    eyeSize: 1.04,
    pupilSize: 0.52,
    scale: 1.02,
    smoothness: 0.25,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'none',
    builtIn: true,
  },
  {
    id: 'builtin-cat',
    name: { kk: 'Қара мысық', en: 'Midnight Cat' },
    species: 'cat',
    pattern: 'solid',
    primaryColor: '#202229',
    secondaryColor: '#3A3E4A',
    innerEarColor: '#D99BA3',
    bellyColor: '#30333E',
    accessoryColor: '#D93B4E',
    eyeColor: '#F4C542',
    eyeSize: 1.14,
    pupilSize: 0.52,
    scale: 1.02,
    smoothness: 0.22,
    anchorDotSize: 3.5,
    showNose: true,
    showOutline: true,
    showShadow: true,
    accessory: 'bowtie',
    builtIn: true,
  },
];

export function getStyleDisplayName(style: CharacterStyle, lang: Language): string {
  return style.name[lang] || style.name.kk || style.name.en || style.species;
}

export function cloneStyle(
  style: CharacterStyle,
  overrides?: Partial<CharacterStyle>,
): CharacterStyle {
  return {
    ...style,
    name: { ...style.name },
    builtIn: false,
    ...overrides,
  };
}

const SURPRISE_PALETTES = [
  { p: '#F0F3F8', s: '#525E70', e: '#F0B6C0', b: '#FFFFFF', a: '#2B9EB3', eye: '#3B9BC2' },
  { p: '#F7E7CE', s: '#A06D3E', e: '#F2C0B6', b: '#FFF8ED', a: '#1B6E8C', eye: '#3D2719' },
  { p: '#E3C2A3', s: '#6F4930', e: '#EAB2B2', b: '#F8EAE0', a: '#C83E4D', eye: '#2C2119' },
  { p: '#E5E7EB', s: '#6B7280', e: '#F3B8C4', b: '#FFFFFF', a: '#1E5B70', eye: '#D4A12A' },
  { p: '#292C36', s: '#8B93A4', e: '#DC99A4', b: '#3A3E4A', a: '#D93B4E', eye: '#EAB308' },
  { p: '#FAF4EC', s: '#B87B56', e: '#F2B8C0', b: '#FFFFFF', a: '#1B6E8C', eye: '#407A6E' },
  { p: '#D9C3B0', s: '#5E4638', e: '#E7B0B5', b: '#F5ECE4', a: '#C88D2B', eye: '#28364A' },
];

export function createSurpriseStyle(
  base?: CharacterStyle,
  rng: () => number = Math.random,
): CharacterStyle {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length) % arr.length];
  const species = pick(SPECIES_LIST);
  const pattern = pick(PATTERN_LIST);
  const palette = pick(SURPRISE_PALETTES);
  const accessory = pick(ACCESSORY_LIST);
  const baseMatch = BUILTIN_CHARACTERS.find((c) => c.species === species) ?? BUILTIN_CHARACTERS[0];

  return {
    id: `custom-${Date.now()}-${Math.floor(rng() * 1000)}`,
    name: {
      kk: `Өз ${baseMatch.name.kk.toLowerCase()}`,
      en: `Custom ${baseMatch.name.en}`,
    },
    species,
    pattern,
    primaryColor: palette.p,
    secondaryColor: palette.s,
    innerEarColor: palette.e,
    bellyColor: palette.b,
    accessoryColor: palette.a,
    eyeColor: palette.eye,
    eyeSize: Number((0.92 + rng() * 0.34).toFixed(2)),
    pupilSize: Number((0.46 + rng() * 0.28).toFixed(2)),
    scale: base?.scale ?? 1.05,
    smoothness: base?.smoothness ?? 0.22,
    anchorDotSize: base?.anchorDotSize ?? 3.5,
    showNose: true,
    showOutline: base?.showOutline ?? true,
    showShadow: base?.showShadow ?? true,
    accessory,
    builtIn: false,
  };
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function safeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val) ? val : fallback;
}

export function validateStyleObject(raw: unknown): CharacterStyle | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const species = SPECIES_LIST.includes(obj.species as SpeciesId)
    ? (obj.species as SpeciesId)
    : null;
  if (!species) return null;

  const baseMatch = BUILTIN_CHARACTERS.find((c) => c.species === species) ?? BUILTIN_CHARACTERS[0];
  const pattern = PATTERN_LIST.includes(obj.pattern as CoatPattern)
    ? (obj.pattern as CoatPattern)
    : 'solid';
  const accessory = ACCESSORY_LIST.includes(obj.accessory as AccessoryId)
    ? (obj.accessory as AccessoryId)
    : 'none';

  let nameKk = 'Импортталған стиль';
  let nameEn = 'Imported style';
  if (typeof obj.name === 'string' && obj.name.trim()) {
    nameKk = obj.name.trim().slice(0, 48);
    nameEn = obj.name.trim().slice(0, 48);
  } else if (obj.name && typeof obj.name === 'object') {
    const n = obj.name as Record<string, unknown>;
    if (typeof n.kk === 'string' && n.kk.trim()) nameKk = n.kk.trim().slice(0, 48);
    if (typeof n.en === 'string' && n.en.trim()) nameEn = n.en.trim().slice(0, 48);
  }

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim() && !obj.id.startsWith('builtin-')
        ? obj.id.trim().slice(0, 64)
        : `import-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: { kk: nameKk, en: nameEn },
    species,
    pattern,
    primaryColor: safeHex(obj.primaryColor, baseMatch.primaryColor),
    secondaryColor: safeHex(obj.secondaryColor, baseMatch.secondaryColor),
    innerEarColor: safeHex(obj.innerEarColor, baseMatch.innerEarColor),
    bellyColor: safeHex(obj.bellyColor, baseMatch.bellyColor),
    accessoryColor: safeHex(obj.accessoryColor, baseMatch.accessoryColor),
    eyeColor: safeHex(obj.eyeColor, baseMatch.eyeColor),
    eyeSize:
      typeof obj.eyeSize === 'number' && Number.isFinite(obj.eyeSize)
        ? clamp(obj.eyeSize, 0.74, 1.38)
        : baseMatch.eyeSize,
    pupilSize:
      typeof obj.pupilSize === 'number' && Number.isFinite(obj.pupilSize)
        ? clamp(obj.pupilSize, 0.36, 0.86)
        : baseMatch.pupilSize,
    scale:
      typeof obj.scale === 'number' && Number.isFinite(obj.scale)
        ? clamp(obj.scale, 0.65, 1.55)
        : baseMatch.scale,
    smoothness:
      typeof obj.smoothness === 'number' && Number.isFinite(obj.smoothness)
        ? clamp(obj.smoothness, 0.08, 0.38)
        : baseMatch.smoothness,
    anchorDotSize:
      typeof obj.anchorDotSize === 'number' && Number.isFinite(obj.anchorDotSize)
        ? clamp(obj.anchorDotSize, 0, 8)
        : 3.5,
    showNose: typeof obj.showNose === 'boolean' ? obj.showNose : true,
    showOutline: typeof obj.showOutline === 'boolean' ? obj.showOutline : true,
    showShadow: typeof obj.showShadow === 'boolean' ? obj.showShadow : true,
    accessory,
    builtIn: false,
  };
}

export function serializeStyle(style: CharacterStyle): string {
  const { builtIn: _builtIn, ...exportable } = style;
  return JSON.stringify(exportable, null, 2);
}

export function parseStyleJson(text: string): CharacterStyle | null {
  try {
    const parsed = JSON.parse(text);
    return validateStyleObject(parsed);
  } catch {
    return null;
  }
}

export const STORAGE_KEYS = {
  savedStyles: 'barys_tol_saved_styles_v1',
  activeStyleId: 'barys_tol_active_style_v1',
  language: 'barys_tol_lang_v1',
  soundMuted: 'barys_tol_muted_v1',
  soundPrefs: 'barys_tol_sound_prefs_v1',
  volume: 'barys_tol_volume_v1',
  sleepAfterSec: 'barys_tol_sleep_sec_v1',
  preferredToy: 'barys_tol_toy_v1',
};
