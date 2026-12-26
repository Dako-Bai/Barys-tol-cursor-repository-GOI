import type {
  AccessoryId,
  CoatPattern,
  Language,
  PetPose,
  SoundReactionPrefs,
  SpeciesId,
} from './types';

export interface Translations {
  brand: string;
  navStage: string;
  navStudio: string;
  navGallery: string;
  globalOn: string;
  globalOff: string;
  stageTitle: string;
  stageSubtitle: string;
  hotkeyHint: string;
  soundOn: string;
  soundOff: string;
  volume: string;
  throwYarn: string;
  throwAsyk: string;
  clearToy: string;
  sleepTimer: string;
  secondsShort: string;
  actionsLabel: string;
  moreMoves: string;
  hideMoves: string;
  actPet: string;
  actDizzy: string;
  actRoll: string;
  actSleep: string;
  actTalk: string;
  actTap: string;
  actHop: string;
  fileCardLabel: string;
  scrollCardTitle: string;
  scrollCardHint: string;
  volumeWidgetLabel: string;
  studioTitle: string;
  studioSubtitle: string;
  tabStyle: string;
  tabCursor: string;
  dragToTurn: string;
  showBones: string;
  animSpeedLabel: string;
  slowMoToggle: string;
  posePreviewLabel: string;
  poseBasicLabel: string;
  poseExtraLabel: string;
  speciesLabel: string;
  patternLabel: string;
  colorsLabel: string;
  primaryColor: string;
  secondaryColor: string;
  innerEarColor: string;
  bellyColor: string;
  accessoryColor: string;
  eyeColor: string;
  eyeSize: string;
  pupilSize: string;
  scaleLabel: string;
  smoothnessLabel: string;
  anchorDotLabel: string;
  showNose: string;
  showOutline: string;
  showShadow: string;
  accessoryLabel: string;
  reactionSoundsLabel: string;
  toyPrefLabel: string;
  galleryTitle: string;
  gallerySubtitle: string;
  savedSection: string;
  builtInSection: string;
  btnSurprise: string;
  btnCopy: string;
  btnSave: string;
  btnDelete: string;
  btnExport: string;
  btnImport: string;
  btnReset: string;
  styleNameLabel: string;
  styleNamePlaceholder: string;
  toastSaved: string;
  toastCopied: string;
  toastDeleted: string;
  toastExported: string;
  toastImported: string;
  toastImportError: string;
  toastReset: string;
  toastCannotDeleteBuiltIn: string;
  poseLabels: Record<PetPose, string>;
  speciesNames: Record<SpeciesId, string>;
  patternLabels: Record<CoatPattern, string>;
  accessoryLabels: Record<AccessoryId, string>;
  soundPrefLabels: Record<keyof SoundReactionPrefs, string>;
  statePrefix: string;
  cursorActiveHere: string;
  emptySaved: string;
  fileNames: string[];
  globalModeDesc: string;
}

export const I18N: Record<Language, Translations> = {
  kk: {
    brand: 'Barys & Tól',
    navStage: 'Алаң',
    navGallery: 'Галерея',
    navStudio: 'Студия',
    globalOn: 'Жалпы курсор: Қосулы',
    globalOff: 'Жалпы курсорды қосу',
    stageTitle: 'Интерактивті сынақ алаңы',
    stageSubtitle:
      'Қар барысы мен төрт түлік төлдері курсор соңынан ереді, файлды сүйрегенде үстіне жабысып тартады, дөңгелекте домалайды.',
    hotkeyHint: 'Alt+Shift+C',
    soundOn: 'Дыбыс қосулы',
    soundOff: 'Дыбыс өшірулі',
    volume: 'Дыбыс деңгейі',
    throwYarn: 'Жіп орамы',
    throwAsyk: 'Асық',
    clearToy: 'Ойыншықты жинау',
    sleepTimer: 'Ұйқыға кету',
    secondsShort: 'сек',
    actionsLabel: 'Жылдам әрекеттер',
    moreMoves: 'Қосымша қимылдар',
    hideMoves: 'Жасыру',
    actPet: 'Сипалау',
    actDizzy: 'Айналдыру',
    actRoll: 'Домалату',
    actSleep: 'Ұйықтату',
    actTalk: 'Дауыс',
    actTap: 'Түрткілеу',
    actHop: 'Секірту',
    fileCardLabel: 'Сүйреп көр',
    scrollCardTitle: 'Дөңгелек',
    scrollCardHint: 'Осы терезені айналдырып көр',
    volumeWidgetLabel: 'Дыбыс тақтасы',
    studioTitle: 'Өз стиліңді жаса',
    studioSubtitle:
      'Түсін, өрнегін, әшекейін және курсор параметрлерін реттеп, әр позаны тірі күйінде тексер.',
    tabStyle: 'Стиль',
    tabCursor: 'Курсор',
    dragToTurn: 'Бұру үшін сүйре',
    showBones: 'Қаңқаны көрсету',
    animSpeedLabel: 'Қимыл жылдамдығы',
    slowMoToggle: '0.5× Баяу',
    posePreviewLabel: 'Қимыл позасы',
    poseBasicLabel: 'Негізгі',
    poseExtraLabel: 'Жаңа қимылдар',
    speciesLabel: 'Кейіпкер негізі',
    patternLabel: 'Жүн өрнегі',
    colorsLabel: 'Түстер',
    primaryColor: 'Негізгі',
    secondaryColor: 'Өрнек',
    innerEarColor: 'Құлақ іші',
    bellyColor: 'Қарны',
    accessoryColor: 'Әшекей',
    eyeColor: 'Көзі',
    eyeSize: 'Көз өлшемі',
    pupilSize: 'Қарашық өлшемі',
    scaleLabel: 'Дене өлшемі',
    smoothnessLabel: 'Ілесу жұмсақтығы',
    anchorDotLabel: 'Нұсқағыш нүктесі',
    showNose: 'Мұрынды көрсету',
    showOutline: 'Ақ жиек (стикер)',
    showShadow: 'Жұмсақ көлеңке',
    accessoryLabel: 'Әшекейлер',
    reactionSoundsLabel: 'Әрекет дыбыстары',
    toyPrefLabel: 'Әдепкі ойыншық',
    galleryTitle: 'Стильдер галереясы',
    gallerySubtitle: '7 негізгі кейіпкер және өзің сақтаған стильдер.',
    savedSection: 'Сақталғандар',
    builtInSection: 'Негізгі топтама',
    btnSurprise: 'Таңғажайып',
    btnCopy: 'Көшіру',
    btnSave: 'Сақтау',
    btnDelete: 'Жою',
    btnExport: 'JSON экспорт',
    btnImport: 'JSON импорт',
    btnReset: 'Бастапқы күй',
    styleNameLabel: 'Стиль атауы',
    styleNamePlaceholder: 'Мысалы: Ақшақар барыс',
    toastSaved: 'Стиль сақталды',
    toastCopied: 'Көшірме жасалды',
    toastDeleted: 'Стиль өшірілді',
    toastExported: 'JSON жүктелді',
    toastImported: 'Стиль импортталды',
    toastImportError: 'JSON пішімі дұрыс емес',
    toastReset: 'Баптаулар қалпына келтірілді',
    toastCannotDeleteBuiltIn: 'Негізгі кейіпкерді өшіруге болмайды',
    poseLabels: {
      idle: 'Тыныш',
      walk: 'Жүру',
      run: 'Жүгіру',
      sit: 'Отыру',
      loading: 'Жүктелу',
      sleep: 'Ұйқы',
      wake: 'Ояну',
      stretch: 'Созылу',
      leftPaw: 'Сол табан',
      rightPaw: 'Оң табан',
      bothPaws: 'Екі табан',
      drag: 'Сүйреу',
      roll: 'Домалату',
      dizzy: 'Айналу',
      purr: 'Пырыл',
      talk: 'Сөйлеу',
      peek: 'Сығалау',
      pounce: 'Атылу',
      groom: 'Жуыну',
      sniff: 'Иіскеу',
      yawn: 'Есінеу',
      happyHop: 'Қуану',
      shakeOff: 'Сілкіну',
      wave: 'Қол бұлғау',
      curiousTilt: 'Қисаю',
      digTap: 'Қазу',
    },
    speciesNames: {
      barys: 'Қар барысы',
      qulyn: 'Құлын',
      bota: 'Бота',
      buzau: 'Бұзау',
      qozy: 'Қозы',
      laq: 'Лақ',
      cat: 'Қара мысық',
    },
    patternLabels: {
      solid: 'Тегіс',
      rosettes: 'Дақтар',
      stripes: 'Жолақ',
      spots: 'Ала',
      tuxedo: 'Төсбелгілі',
      woolly: 'Бұйра',
    },
    accessoryLabels: {
      none: 'Ешқайсысы',
      taqiya: 'Тақия',
      tumar: 'Тұмар',
      scarf: 'Оюлы шарф',
      bell: 'Қоңырау',
      bowtie: 'Бантик',
      santa: 'Қалпақ',
    },
    soundPrefLabels: {
      tap: 'Түрткі',
      purr: 'Сипалау',
      dizzy: 'Айналу',
      sleep: 'Ұйқы',
      voice: 'Дауыс',
      roll: 'Домалау',
      toy: 'Ойыншық',
    },
    statePrefix: 'Күйі',
    cursorActiveHere: 'Алаңда тірі курсор қосулы',
    emptySaved: 'Сақталған стиль жоқ — «Сақтау» немесе «Көшіру» басыңыз.',
    fileNames: ['бауырсақ.txt', 'сүт.txt', 'жем.txt'],
    globalModeDesc: 'Бүкіл бетте қолдану (Alt+Shift+C)',
  },
  en: {
    brand: 'Barys & Tól',
    navStage: 'Stage',
    navGallery: 'Gallery',
    navStudio: 'Studio',
    globalOn: 'Global cursor: On',
    globalOff: 'Use globally',
    stageTitle: 'Interactive playground',
    stageSubtitle:
      'Snow leopard and baby livestock follow your cursor, cling onto files while dragging, and roll on scroll.',
    hotkeyHint: 'Alt+Shift+C',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    volume: 'Volume',
    throwYarn: 'Yarn ball',
    throwAsyk: 'Asyk',
    clearToy: 'Put toy away',
    sleepTimer: 'Sleep after',
    secondsShort: 's',
    actionsLabel: 'Quick actions',
    moreMoves: 'More moves',
    hideMoves: 'Hide moves',
    actPet: 'Pet',
    actDizzy: 'Spin dizzy',
    actRoll: 'Roll',
    actSleep: 'Sleep',
    actTalk: 'Talk',
    actTap: 'Tap',
    actHop: 'Hop',
    fileCardLabel: 'Drag me',
    scrollCardTitle: 'Scroll',
    scrollCardHint: 'Scroll inside this card',
    volumeWidgetLabel: 'Sound bar',
    studioTitle: 'Style customizer',
    studioSubtitle:
      'Tune coat colors, markings, accessories, cursor settings, and test every rigged pose live.',
    tabStyle: 'Style',
    tabCursor: 'Cursor',
    dragToTurn: 'Drag to turn',
    showBones: 'Show bones',
    animSpeedLabel: 'Animation speed',
    slowMoToggle: '0.5× Slow-mo',
    posePreviewLabel: 'Preview pose',
    poseBasicLabel: 'Core poses',
    poseExtraLabel: 'Expressive moves',
    speciesLabel: 'Base animal',
    patternLabel: 'Coat pattern',
    colorsLabel: 'Colors',
    primaryColor: 'Main',
    secondaryColor: 'Markings',
    innerEarColor: 'Inner ear',
    bellyColor: 'Belly',
    accessoryColor: 'Accessory',
    eyeColor: 'Eyes',
    eyeSize: 'Eye size',
    pupilSize: 'Pupil size',
    scaleLabel: 'Body scale',
    smoothnessLabel: 'Follow smoothness',
    anchorDotLabel: 'Pointer dot size',
    showNose: 'Show nose',
    showOutline: 'Sticker outline',
    showShadow: 'Soft shadow',
    accessoryLabel: 'Accessories',
    reactionSoundsLabel: 'Reaction sounds',
    toyPrefLabel: 'Default toy',
    galleryTitle: 'Styles gallery',
    gallerySubtitle: '7 built-in characters plus your saved custom creations.',
    savedSection: 'Saved styles',
    builtInSection: 'Built-in collection',
    btnSurprise: 'Surprise me',
    btnCopy: 'Copy style',
    btnSave: 'Save',
    btnDelete: 'Delete',
    btnExport: 'Export JSON',
    btnImport: 'Import JSON',
    btnReset: 'Reset defaults',
    styleNameLabel: 'Style name',
    styleNamePlaceholder: 'e.g. Alpine Barys',
    toastSaved: 'Style saved',
    toastCopied: 'Style copied',
    toastDeleted: 'Style deleted',
    toastExported: 'JSON downloaded',
    toastImported: 'Style imported',
    toastImportError: 'Invalid JSON file',
    toastReset: 'Defaults restored',
    toastCannotDeleteBuiltIn: 'Built-in styles cannot be deleted',
    poseLabels: {
      idle: 'Idle',
      walk: 'Walk',
      run: 'Run',
      sit: 'Sit',
      loading: 'Loading',
      sleep: 'Sleep',
      wake: 'Wake',
      stretch: 'Stretch',
      leftPaw: 'Left paw',
      rightPaw: 'Right paw',
      bothPaws: 'Both paws',
      drag: 'Drag',
      roll: 'Roll',
      dizzy: 'Dizzy',
      purr: 'Purr',
      talk: 'Talk',
      peek: 'Peek',
      pounce: 'Pounce',
      groom: 'Groom',
      sniff: 'Sniff',
      yawn: 'Yawn',
      happyHop: 'Happy hop',
      shakeOff: 'Shake off',
      wave: 'Wave',
      curiousTilt: 'Curious',
      digTap: 'Dig tap',
    },
    speciesNames: {
      barys: 'Snow Leopard',
      qulyn: 'Foal',
      bota: 'Baby Camel',
      buzau: 'Calf',
      qozy: 'Lamb',
      laq: 'Kid Goat',
      cat: 'Midnight Cat',
    },
    patternLabels: {
      solid: 'Solid',
      rosettes: 'Rosettes',
      stripes: 'Stripes',
      spots: 'Spots',
      tuxedo: 'Tuxedo',
      woolly: 'Woolly',
    },
    accessoryLabels: {
      none: 'None',
      taqiya: 'Taqiya cap',
      tumar: 'Tumar charm',
      scarf: 'Scarf',
      bell: 'Bell',
      bowtie: 'Bowtie',
      santa: 'Hat',
    },
    soundPrefLabels: {
      tap: 'Tap',
      purr: 'Purr',
      dizzy: 'Dizzy',
      sleep: 'Sleep',
      voice: 'Voice',
      roll: 'Roll',
      toy: 'Toy',
    },
    statePrefix: 'Pose',
    cursorActiveHere: 'Live pet active in stage',
    emptySaved: 'No saved styles yet — click Save or Copy above.',
    fileNames: ['baursaq.txt', 'milk.txt', 'hay.txt'],
    globalModeDesc: 'Use across the whole page (Alt+Shift+C)',
  },
};
