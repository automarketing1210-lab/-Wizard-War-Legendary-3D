import { SpellConfig, WandConfig, PetConfig, SkinConfig, Achievement } from './types';

export const CANVAS_W = 1100;
export const CANVAS_H = 620;
export const GROUND_Y = 620 - 130;

export const SPELLS: Record<string, SpellConfig> = {
  fire: { name: 'Огонь', icon: '🔥', c1: '#fff7cc', c2: '#fbbf24', c3: '#dc2626', dmg: 1.0, spd: 1.0, mana: 4 },
  ice: { name: 'Лёд', icon: '❄️', c1: '#e0f7ff', c2: '#67e8f9', c3: '#0e7490', dmg: 0.95, spd: 0.95, mana: 5, slow: 90 },
  lightning: { name: 'Молния', icon: '⚡', c1: '#fffbe0', c2: '#fde047', c3: '#7c3aed', dmg: 1.15, spd: 1.55, mana: 5 },
  wind: { name: 'Ветер', icon: '🌪️', c1: '#e6fff4', c2: '#a7f3d0', c3: '#059669', dmg: 0.75, spd: 0.85, mana: 3, knock: 18 },
  poison: { name: 'Яд', icon: '☠️', c1: '#eaffcc', c2: '#84cc16', c3: '#365314', dmg: 0.85, spd: 0.95, mana: 5, poison: 4 },
  arcane: { name: 'Аркана', icon: '✨', c1: '#f3e8ff', c2: '#c084fc', c3: '#6d28d9', dmg: 1.3, spd: 1.2, mana: 7, pierce: true }
};

export const SPELL_LIST = ['fire', 'ice', 'lightning', 'wind', 'poison', 'arcane'];

export const WANDS: Record<number, WandConfig> = {
  1: { name: 'Дубовая палочка', icon: '🪵', dmg: 9, count: 1, spread: 0, color: '#a16207' },
  2: { name: 'Ивовый жезл', icon: '🌿', dmg: 13, count: 2, spread: 22, color: '#84cc16' },
  3: { name: 'Хрустальный посох', icon: '💎', dmg: 17, count: 3, spread: 22, color: '#67e8f9' },
  4: { name: 'Посох Феникса', icon: '🔥', dmg: 22, count: 4, spread: 20, color: '#f97316' },
  5: { name: 'Жезл Вечности', icon: '🌟', dmg: 28, count: 5, spread: 18, color: '#c084fc' }
};

export const ARMOR = {
  boots: { name: 'Сапоги-скороходы', icon: '👢', b: [0, 8, 18, 32, 55], desc: 'Скорость' },
  cloak: { name: 'Мантия мага', icon: '🧥', b: [0, 25, 55, 95, 150], desc: 'Здоровье' },
  ring: { name: 'Кольцо защиты', icon: '💍', b: [0, 3, 7, 12, 18], desc: '−% урона' },
  amulet: { name: 'Амулет силы', icon: '📿', b: [0, 6, 14, 24, 40], desc: 'Урон' }
};

export const TIER_NAMES: Record<number, string> = { 1: 'Новичка', 2: 'Опытного', 3: 'Мастера', 4: 'Архимага' };
export const TIER_COLORS: Record<number, string> = { 1: '#cbd5e1', 2: '#67e8f9', 3: '#fbbf24', 4: '#c084fc' };

export const PETS: Record<string, PetConfig> = {
  bat: { name: 'Летучая мышь', icon: '🦇', dmg: 2, hp: 8, color: '#4c1d95', fly: true },
  cat: { name: 'Чёрный котик', icon: '🐈‍⬛', dmg: 3, hp: 11, color: '#1e1b4b' },
  zombie: { name: 'Зомби', icon: '🧟', dmg: 5, hp: 22, color: '#4d7c0f' },
  snake: { name: 'Змея', icon: '🐍', dmg: 2, hp: 9, color: '#65a30d', poison: 3 },
  dragon: { name: 'Дракончик', icon: '🐉', dmg: 4, hp: 15, color: '#b91c1c', fly: true, ranged: true }
};

export const SKINS: Record<string, SkinConfig> = {
  default: {
    name: 'Послушник Света',
    cost: 0,
    robe1: '#1e40af',
    robe2: '#3b82f6',
    robe3: '#1e3a8a',
    cape1: '#7c3aed',
    cape2: '#4c1d95',
    hat1: '#4c1d95',
    hat2: '#1e3a8a',
    trim: '#fbbf24',
    glow: '#67e8f9',
    glow2: '#0ea5e9'
  },
  fire: {
    name: 'Маг Огня Инноса',
    cost: 500,
    robe1: '#7f1d1d',
    robe2: '#dc2626',
    robe3: '#450a0a',
    cape1: '#ea580c',
    cape2: '#7c2d12',
    hat1: '#7c2d12',
    hat2: '#450a0a',
    trim: '#fbbf24',
    glow: '#fbbf24',
    glow2: '#ea580c',
    aura: 'rgba(239, 68, 68, 0.4)'
  },
  ice: {
    name: 'Страж Ледяного Пика',
    cost: 500,
    robe1: '#0e7490',
    robe2: '#06b6d4',
    robe3: '#083344',
    cape1: '#67e8f9',
    cape2: '#0e7490',
    hat1: '#0e7490',
    hat2: '#083344',
    trim: '#e0f7ff',
    glow: '#e0f7ff',
    glow2: '#67e8f9',
    aura: 'rgba(56, 189, 248, 0.4)'
  },
  dark: {
    name: 'Культист Белиара',
    cost: 800,
    robe1: '#1f2937',
    robe2: '#374151',
    robe3: '#0f172a',
    cape1: '#7c3aed',
    cape2: '#3b0764',
    hat1: '#4c1d95',
    hat2: '#1f2937',
    trim: '#a78bfa',
    glow: '#a78bfa',
    glow2: '#7c3aed',
    horns: true,
    aura: 'rgba(168, 85, 247, 0.5)'
  },
  golden: {
    name: 'Божественный Архимаг',
    cost: 1500,
    robe1: '#92400e',
    robe2: '#fbbf24',
    robe3: '#451a03',
    cape1: '#fde68a',
    cape2: '#d97706',
    hat1: '#d97706',
    hat2: '#92400e',
    trim: '#fff7cc',
    glow: '#fde68a',
    glow2: '#fbbf24',
    crown: true,
    aura: 'rgba(251, 191, 36, 0.6)'
  },
  lich: {
    name: 'Владыка Некромантов',
    cost: 2500,
    robe1: '#022c22',
    robe2: '#059669',
    robe3: '#064e3b',
    cape1: '#10b981',
    cape2: '#047857',
    hat1: '#064e3b',
    hat2: '#022c22',
    trim: '#6ee7b7',
    glow: '#34d399',
    glow2: '#059669',
    horns: true,
    aura: 'rgba(52, 211, 153, 0.6)'
  },
  titan: {
    name: 'Титан Безмолвия',
    cost: 4000,
    robe1: '#262626',
    robe2: '#525252',
    robe3: '#171717',
    cape1: '#e11d48',
    cape2: '#881337',
    hat1: '#881337',
    hat2: '#171717',
    trim: '#fda4af',
    glow: '#f43f5e',
    glow2: '#e11d48',
    crown: true,
    aura: 'rgba(244, 63, 94, 0.7)'
  }
};

export const ROBES = SKINS;

export const ANCIENT_TOMES: Record<
  string,
  { name: string; icon: string; desc: string; cost: number; bonusText: string }
> = {
  innos_fire: {
    name: 'Гримуар Древнего Огня Инноса',
    icon: '📜',
    desc: 'Тайны первого жреца Нордмара. Огненные шары увеличиваются в размере и наносят +20% урона.',
    cost: 300,
    bonusText: 'Урон огня +20%, взрывной радиус'
  },
  mana_fountain: {
    name: 'Манускрипт Вечного Источника',
    icon: '📘',
    desc: 'Записи Высших Магов Воды. Регенерация маны ускоряется на +40%, а максимальный запас растет на +30.',
    cost: 350,
    bonusText: 'Мана +30, реген +40%'
  },
  titan_ice: {
    name: 'Скрижаль Ледяного Титана',
    icon: '❄️',
    desc: 'Замерзшие руны эпохи древних титанов. Ледяные снаряды вызывают мощное глубокое обморожение.',
    cost: 400,
    bonusText: 'Двойное замедление врагов'
  },
  storm_lord: {
    name: 'Трактат Повелителя Бурь',
    icon: '⚡',
    desc: 'Свитки громовержцев Анталора. Разряды молний разят на +30% быстрее и пробивают броню.',
    cost: 450,
    bonusText: 'Скорость молний +30%, пробитие'
  },
  vitality_nexus: {
    name: 'Кодекс Бессмертия',
    icon: '❤️',
    desc: 'Древнейшая реликвия Альбиона (Fable). Увеличивает здоровье чародея на +60 навсегда.',
    cost: 500,
    bonusText: 'Здоровье +60 HP'
  },
  void_embrace: {
    name: 'Фолиант Астрального Разлома',
    icon: '🌌',
    desc: 'Секреты Ксардаса и некромантов. При успешном блоке 20% урона возвращается врагу.',
    cost: 650,
    bonusText: 'Отражение урона щитом 20%'
  },
  altar_grimoire: {
    name: 'Гримуар Алтаря Стихий',
    icon: '📖',
    desc: 'Древний фолиант с алтарного пюпитра. Вмещает тайны Огня, Молнии и Некромантии.',
    cost: 0,
    bonusText: 'Урон заклинаний +15%, макс. мана +15, открывает 3 алтарных свитка'
  }
};

export type ElementalScrollId = 'fire' | 'lightning' | 'necromancy';

export const ELEMENTAL_SCROLLS: Record<
  ElementalScrollId,
  {
    id: ElementalScrollId;
    name: string;
    school: string;
    icon: string;
    color: string;
    cost: number;
    desc: string;
    effectText: string;
  }
> = {
  fire: {
    id: 'fire',
    name: 'Свиток Огня',
    school: 'Магия Огня',
    icon: '🔥',
    color: '#f97316',
    cost: 110,
    desc: 'Сорванная с алтаря огненная руна. Обрушивает шквал пламени на врагов и выпускает веер огненных шаров.',
    effectText: 'Огненный взрыв по врагам + 5 огненных шаров'
  },
  lightning: {
    id: 'lightning',
    name: 'Свиток Молнии',
    school: 'Магия Молнии',
    icon: '⚡',
    color: '#fde047',
    cost: 125,
    desc: 'Грозовой пергамент архимага. Разит противников цепным разрядом, оглушая их и восполняя +35 маны.',
    effectText: 'Цепной удар молнии +35 маны'
  },
  necromancy: {
    id: 'necromancy',
    name: 'Свиток Некромантии',
    school: 'Магия Некромантии',
    icon: '💀',
    color: '#a855f7',
    cost: 145,
    desc: 'Запретная страница некромантов. Вытягивает жизненную силу у всех врагов, лечит чародея и призывает духа-союзника.',
    effectText: 'Вампиризм по врагам +28 HP + призыв духа'
  }
};

export interface GrimoireChapter {
  id: 'codex' | ElementalScrollId;
  tocTitle: string;
  chapterLabel: string;
  title: string;
  latinFormula: string;
  dropCap: string;
  bodyText: string;
  incantationRu: string;
  effectSummary: string;
  sealColor: string;
  sealGlow: string;
  hebrewVertices: [string, string, string, string, string];
  hebrewCenterWord: string;
  glyphSymbol: string;
}

export const GRIMOIRE_CHAPTERS: GrimoireChapter[] = [
  {
    id: 'codex',
    tocTitle: 'Кодекс Алтаря Стихий',
    chapterLabel: 'Пролог Архимага',
    title: 'Трактат о Трёх Печатях',
    latinFormula: 'Sigillum Salomonis · Ignis, Fulgur et Umbra',
    dropCap: 'В',
    bodyText:
      'о глубине древнего зала на каменном алтаре сокрыт сей Гримуар, скреплённый золотой Печатью Соломона. Кто прочтёт его строки без страха и запечатлеет руны в памяти, того посох обретёт первородную силу, а дух вместит три стихийных свитка.',
    incantationRu:
      '«Да соединятся Пламя Небес, Гнев Грозы и Тень Загробного Мира в деснице призывателя, покуда горит алтарный огонь»',
    effectSummary: 'Реликвия Магазина: +15% к урону заклинаний, +15 макс. маны и 3 свитка стихий',
    sealColor: '#b45309',
    sealGlow: 'rgba(217, 119, 6, 0.38)',
    hebrewVertices: ['א', 'ג', 'ל', 'א', 'ה'],
    hebrewCenterWord: 'אגלא',
    glyphSymbol: '✦'
  },
  {
    id: 'fire',
    tocTitle: 'I. Печать Вечного Пламени',
    chapterLabel: 'Глава I · Магия Огня',
    title: 'Заклинание Солнечного Костра',
    latinFormula: 'Ignis Aeternus · Ardeat Flamma Innos',
    dropCap: 'П',
    bodyText:
      'ервая печать пробуждает первозданный жар земных недр. Начерти пятью углами звезды имя пламени, и вокруг мага взметнётся испепеляющий вихрь, а пять раскалённых сфер разлетятся во все стороны, сокрушая костяных стражей.',
    incantationRu:
      '«Восстань, Огонь Первородный, и обрати в прах всякого, кто преступит круг Печати Пламени!»',
    effectSummary: 'Свиток Огня [7]: круговой огненный взрыв по врагам + веер из 5 огненных шаров',
    sealColor: '#b91c1c',
    sealGlow: 'rgba(220, 38, 38, 0.42)',
    hebrewVertices: ['א', 'ש', 'ח', 'מ', 'ה'],
    hebrewCenterWord: 'אש',
    glyphSymbol: '🜂'
  },
  {
    id: 'lightning',
    tocTitle: 'II. Печать Небесной Грозы',
    chapterLabel: 'Глава II · Магия Молнии',
    title: 'Заклинание Цепной Бури',
    latinFormula: 'Fulgur Caeli · Tonitrus Et Lux',
    dropCap: 'Г',
    bodyText:
      'розовые письмена второй главы призывают небесный разряд сквозь каменные своды. Молния сковывает движения врагов, прерывает их замахи и мгновенно наполняет источник маны самого чародея живой энергией бури.',
    incantationRu:
      '«Ниспошли, Буря Вечная, молнию разящую и влей небесный свет в жилы заклинателя!»',
    effectSummary: 'Свиток Молнии [8]: цепной удар с оглушением врагов, ускорение и +35 маны',
    sealColor: '#0369a1',
    sealGlow: 'rgba(14, 165, 233, 0.40)',
    hebrewVertices: ['ב', 'ר', 'ק', 'ע', 'ז'],
    hebrewCenterWord: 'ברק',
    glyphSymbol: '⚡'
  },
  {
    id: 'necromancy',
    tocTitle: 'III. Печать Тени и Духа',
    chapterLabel: 'Глава III · Некромантия',
    title: 'Заклинание Похищения Жизни',
    latinFormula: 'Umbra Sepulcri · Veni Spiritus Noctis',
    dropCap: 'Т',
    bodyText:
      'айные строки на последнем листе высечены чернилами из пепла и обсидиана. Произнёсший их вытягивает остатки жизни из врагов для собственного исцеления и призывает на помощь бесплотного духа-союзника.',
    incantationRu:
      '«Из бездны теней взываю к силе усопших: отдайте тепло врагов моих и встаньте на стражу подле меня!»',
    effectSummary: 'Свиток Некромантии [9]: вампиризм по врагам, +28 HP и призыв призрачного духа',
    sealColor: '#6b21a8',
    sealGlow: 'rgba(147, 51, 234, 0.42)',
    hebrewVertices: ['ר', 'ו', 'ח', 'צ', 'ל'],
    hebrewCenterWord: 'רוח',
    glyphSymbol: '☽'
  }
];

export const PRICES = {
  wand: { 1: 60, 2: 110, 3: 200, 4: 380, 5: 700 },
  spell: { fire: 0, ice: 0, lightning: 60, wind: 85, poison: 115, arcane: 150 } as Record<string, number>,
  pet: { 1: 120, 2: 280, 3: 600 } as Record<number, number>,
  armor: {
    boots: { 1: 40, 2: 100, 3: 220, 4: 480 },
    cloak: { 1: 60, 2: 150, 3: 330, 4: 700 },
    ring: { 1: 80, 2: 200, 3: 420, 4: 880 },
    amulet: { 1: 70, 2: 170, 3: 360, 4: 760 }
  } as Record<string, Record<number, number>>,
  potion: { 1: 20, 2: 45, 3: 90 } as Record<number, number>
};

export const EVO_NAMES: Record<number, string> = {
  1: 'УЧЕНИК',
  2: 'ПОДМАСТЕРЬЕ',
  3: 'МАГ КРУГА',
  4: 'ВЫСШИЙ АРХИМАГ',
  5: 'ЛЕГЕНДАРНЫЙ ВЛАДЫКА'
};
export const EVO_COLORS: Record<number, string> = {
  1: '#67e8f9',
  2: '#84cc16',
  3: '#fbbf24',
  4: '#f97316',
  5: '#f472b6'
};

export const MAX_LEVEL = 50;
export const XP_TABLE: number[] = Array.from({ length: MAX_LEVEL + 1 }, (_, lvl) =>
  lvl === 0 ? 0 : Math.round(55 + 32 * lvl + 10 * Math.pow(lvl, 1.35))
);
export const LEVEL_BONUS = (lvl: number) => ({
  hp: (lvl - 1) * 6,
  dmg: Number((1 + (lvl - 1) * 0.03).toFixed(2)),
  mana: (lvl - 1) * 2
});

export const ENEMY_TYPES: Record<string, {
  name: string;
  icon: string;
  colors: {
    robe1: string; robe2: string; robe3: string;
    cape1: string; cape2: string; hat1: string; hat2: string;
    trim: string; glow: string; glow2: string;
    skin1: string; skin2: string; beard: string;
  };
  hpMult: number;
  dmgMult: number;
  behavior: 'aggressive' | 'defensive' | 'rush' | 'summoner' | 'tanky';
}> = {
  fire: {
    name: 'Огненный маг',
    icon: '🔥',
    colors: { robe1: '#7f1d1d', robe2: '#dc2626', robe3: '#450a0a', cape1: '#ea580c', cape2: '#7c2d12', hat1: '#7c2d12', hat2: '#450a0a', trim: '#fbbf24', glow: '#fbbf24', glow2: '#dc2626', skin1: '#f5d7b8', skin2: '#d4a574', beard: '#1f2937' },
    hpMult: 1.0,
    dmgMult: 1.0,
    behavior: 'aggressive'
  },
  ice: {
    name: 'Ледяной маг',
    icon: '❄️',
    colors: { robe1: '#0e7490', robe2: '#06b6d4', robe3: '#083344', cape1: '#67e8f9', cape2: '#0e7490', hat1: '#0e7490', hat2: '#083344', trim: '#e0f7ff', glow: '#a5f3fc', glow2: '#0891b2', skin1: '#e0e7ff', skin2: '#a5b4fc', beard: '#1e293b' },
    hpMult: 1.1,
    dmgMult: 0.9,
    behavior: 'defensive'
  },
  shadow: {
    name: 'Тёмный ассасин',
    icon: '🌑',
    colors: { robe1: '#1f2937', robe2: '#374151', robe3: '#0f172a', cape1: '#7c3aed', cape2: '#3b0764', hat1: '#4c1d95', hat2: '#1f2937', trim: '#a78bfa', glow: '#c084fc', glow2: '#7c3aed', skin1: '#94a3b8', skin2: '#64748b', beard: '#0f172a' },
    hpMult: 0.75,
    dmgMult: 1.35,
    behavior: 'rush'
  },
  necro: {
    name: 'Некромант',
    icon: '💀',
    colors: { robe1: '#3f6212', robe2: '#65a30d', robe3: '#1a2e05', cape1: '#84cc16', cape2: '#365314', hat1: '#365314', hat2: '#1a2e05', trim: '#bef264', glow: '#a3e635', glow2: '#4d7c0f', skin1: '#d1d5db', skin2: '#9ca3af', beard: '#374151' },
    hpMult: 1.15,
    dmgMult: 0.85,
    behavior: 'summoner'
  },
  arcane: {
    name: 'Страж-аркан',
    icon: '✨',
    colors: { robe1: '#4c1d95', robe2: '#6b21a8', robe3: '#2e1065', cape1: '#581c87', cape2: '#3b0764', hat1: '#4c1d95', hat2: '#2e1065', trim: '#d4a373', glow: '#b48ead', glow2: '#7e22ce', skin1: '#e6ccb2', skin2: '#c6a485', beard: '#4b5563' },
    hpMult: 1.35,
    dmgMult: 1.1,
    behavior: 'tanky'
  },
  skeleton: {
    name: 'Скелет-воин',
    icon: '💀',
    colors: { robe1: '#292524', robe2: '#44403c', robe3: '#1c1917', cape1: '#3f2e26', cape2: '#1c1917', hat1: '#44403c', hat2: '#292524', trim: '#a8a29e', glow: '#d97706', glow2: '#9a3412', skin1: '#d8cfb8', skin2: '#b8ae96', beard: '#78716c' },
    hpMult: 0.9,
    dmgMult: 1.05,
    behavior: 'rush'
  }
};

export const BOSS_DESIGN: Array<{
  name: string;
  type: string;
  phases: number[];
}> = [
  { name: '👹 ТЁМНЫЙ ЛОРД БЕЛИАРА', type: 'fire', phases: [1.0, 1.35, 1.8] },
  { name: '💀 КОРОЛЬ-ЛИЧ КСАРДАСА', type: 'necro', phases: [1.0, 1.4, 1.9] },
  { name: '❄️ ВЛАДЫКА ВЕЧНОГО ХОЛОДА', type: 'ice', phases: [1.0, 1.3, 1.75] },
  { name: '⚡ АРХИМАГ БУРЬ АНТАЛОРА', type: 'arcane', phases: [1.0, 1.45, 2.0] }
];

export interface DifficultyConfig {
  name: string;
  hpMult: number;
  dmgMult: number;
  aiSpeed: number;
  reward: number;
  xpMult: number;
  color: string;
  dodgeChance: number;
  dodgeCooldown: number;
  blockChance: number;
  blockAbsorb: number;
  counterChance: number;
  reactionRange: number;
  projSpeedMult: number;
  leadAim: number;
  burstChance: number;
  skeletonHitCapPct: number;
  mageHitCapPct: number;
  bossHitCapPct: number;
  shieldDeflectChance: number;
  healChargesSkel: number;
  healChargesMage: number;
  healChargesBoss: number;
  repulseThreshold: number;
  maxActiveAttackers: number;
  playerDmgMult: number;
  playerDrBonus: number;
}

export const DIFFICULTIES: Record<string, DifficultyConfig> = {
  easy: {
    name: '🌿 Легко',
    hpMult: 1.25,
    dmgMult: 0.78,
    aiSpeed: 1.08,
    reward: 1.05,
    xpMult: 1.05,
    color: '#4ade80',
    dodgeChance: 0.56,
    dodgeCooldown: 60,
    blockChance: 0.54,
    blockAbsorb: 0.68,
    counterChance: 0.48,
    reactionRange: 25,
    projSpeedMult: 0.98,
    leadAim: 0.3,
    burstChance: 0.18,
    skeletonHitCapPct: 0.082,
    mageHitCapPct: 0.052,
    bossHitCapPct: 0.028,
    shieldDeflectChance: 0.3,
    healChargesSkel: 1,
    healChargesMage: 1,
    healChargesBoss: 2,
    repulseThreshold: 4,
    maxActiveAttackers: 2,
    playerDmgMult: 1.12,
    playerDrBonus: 0.12
  },
  normal: {
    name: '⚖ Нормал',
    hpMult: 1.55,
    dmgMult: 1.1,
    aiSpeed: 1.24,
    reward: 1.25,
    xpMult: 1.2,
    color: '#fbbf24',
    dodgeChance: 0.68,
    dodgeCooldown: 48,
    blockChance: 0.62,
    blockAbsorb: 0.76,
    counterChance: 0.62,
    reactionRange: 27,
    projSpeedMult: 1.08,
    leadAim: 0.54,
    burstChance: 0.3,
    skeletonHitCapPct: 0.07,
    mageHitCapPct: 0.044,
    bossHitCapPct: 0.024,
    shieldDeflectChance: 0.52,
    healChargesSkel: 1,
    healChargesMage: 2,
    healChargesBoss: 2,
    repulseThreshold: 3,
    maxActiveAttackers: 2,
    playerDmgMult: 1.0,
    playerDrBonus: 0.0
  },
  hard: {
    name: '🔥 Сложно',
    hpMult: 1.95,
    dmgMult: 1.44,
    aiSpeed: 1.44,
    reward: 1.7,
    xpMult: 1.55,
    color: '#f97316',
    dodgeChance: 0.82,
    dodgeCooldown: 36,
    blockChance: 0.72,
    blockAbsorb: 0.82,
    counterChance: 0.8,
    reactionRange: 30,
    projSpeedMult: 1.24,
    leadAim: 0.78,
    burstChance: 0.48,
    skeletonHitCapPct: 0.06,
    mageHitCapPct: 0.038,
    bossHitCapPct: 0.021,
    shieldDeflectChance: 0.66,
    healChargesSkel: 1,
    healChargesMage: 2,
    healChargesBoss: 3,
    repulseThreshold: 3,
    maxActiveAttackers: 2,
    playerDmgMult: 1.0,
    playerDrBonus: 0
  },
  legendary: {
    name: '💀 Легенда',
    hpMult: 2.5,
    dmgMult: 1.8,
    aiSpeed: 1.66,
    reward: 2.6,
    xpMult: 2.3,
    color: '#dc2626',
    dodgeChance: 0.92,
    dodgeCooldown: 26,
    blockChance: 0.82,
    blockAbsorb: 0.86,
    counterChance: 0.94,
    reactionRange: 34,
    projSpeedMult: 1.4,
    leadAim: 0.96,
    burstChance: 0.68,
    skeletonHitCapPct: 0.052,
    mageHitCapPct: 0.034,
    bossHitCapPct: 0.019,
    shieldDeflectChance: 0.78,
    healChargesSkel: 2,
    healChargesMage: 3,
    healChargesBoss: 3,
    repulseThreshold: 2,
    maxActiveAttackers: 3,
    playerDmgMult: 1.0,
    playerDrBonus: 0
  }
};

export function getDifficultyConfig(key?: string): DifficultyConfig {
  return DIFFICULTIES[key || 'normal'] || DIFFICULTIES.normal;
}

export const BOSS_NAMES = [
  '👹 ТЁМНЫЙ ЛОРД БЕЛИАРА',
  '💀 КОРОЛЬ-ЛИЧ КСАРДАСА',
  '🔥 ДЕМОН ВУЛКАНА ГОРГОТ',
  '❄️ ТИТАН ВЕЧНОГО ХОЛОДА',
  '⚡ АРХИМАГ АНТАЛОРА'
];

export const WEATHERS = [
  { id: 'clear', name: '🌙 Ясно', color: '#fbbf24' },
  { id: 'rain', name: '🌧️ Дождь', color: '#6bb6ff' },
  { id: 'snow', name: '❄️ Снег', color: '#a5f3fc' },
  { id: 'fog', name: '🌫️ Туман', color: '#a78bfa' },
  { id: 'storm', name: '⚡ Гроза', color: '#fbbf24' },
  { id: 'petals', name: '🌸 Лепестки', color: '#fbcfe8' },
  { id: 'sand', name: '🌪️ Буря', color: '#d4a574' }
];

export const LIGHTNING_COLORS = [
  { color: '#3b82f6', title: 'Синяя', bg: 'radial-gradient(circle at 35% 30%,#93c5fd,#1d4ed8)' },
  { color: '#ef4444', title: 'Красная', bg: 'radial-gradient(circle at 35% 30%,#fca5a5,#b91c1c)' },
  { color: '#eab308', title: 'Жёлтая', bg: 'radial-gradient(circle at 35% 30%,#fde047,#a16207)' },
  { color: '#22c55e', title: 'Зелёная', bg: 'radial-gradient(circle at 35% 30%,#86efac,#15803d)' },
  { color: '#a855f7', title: 'Фиолетовая', bg: 'radial-gradient(circle at 35% 30%,#d8b4fe,#6d28d9)' }
];

export const MONTHLY_CALENDAR_REWARDS = [
  { day: 1, coins: 40, item: '🌿 Лаванда' },
  { day: 2, coins: 50, item: '🧪 Малое зелье' },
  { day: 3, coins: 65, item: '❄️ Северный корень' },
  { day: 4, coins: 80, item: '📜 Свиток богатства' },
  { day: 5, coins: 95, item: '💎 Рубин Огня' },
  { day: 6, coins: 110, item: '🧪 Среднее зелье' },
  { day: 7, coins: 180, item: '🃏 Карта стихии' },
  { day: 8, coins: 120, item: '🐍 Змеиный корень' },
  { day: 9, coins: 135, item: '🟡 Сера' },
  { day: 10, coins: 150, item: '💛 Топаз Молний' },
  { day: 11, coins: 165, item: '🧪 Великое зелье' },
  { day: 12, coins: 180, item: '🔑 Золотой ключ' },
  { day: 13, coins: 200, item: '🦆 Гусиная печень' },
  { day: 14, coins: 300, item: '📜 Свиток Огня' },
  { day: 15, coins: 220, item: '💎 Магический кристалл' },
  { day: 16, coins: 240, item: '❄️ Северный корень ×2' },
  { day: 17, coins: 260, item: '🌿 Лаванда ×2' },
  { day: 18, coins: 280, item: '⚡ Свиток Молнии' },
  { day: 19, coins: 300, item: '💎 Рубин Огня' },
  { day: 20, coins: 320, item: '🧪 Среднее зелье ×2' },
  { day: 21, coins: 450, item: '💀 Свиток Некромантии' },
  { day: 22, coins: 350, item: '🃏 Карта Арканы' },
  { day: 23, coins: 380, item: '💛 Топаз Молний' },
  { day: 24, coins: 400, item: '🟡 Сера ×2' },
  { day: 25, coins: 430, item: '🔑 Золотой ключ ×2' },
  { day: 26, coins: 460, item: '🧪 Великое зелье ×2' },
  { day: 27, coins: 500, item: '💎 Магический кристалл ×2' },
  { day: 28, coins: 650, item: '📜 Свиток богатства ×3' },
  { day: 29, coins: 750, item: '🔥 Набор 3 свитков' },
  { day: 30, coins: 900, item: '🏆 Легендарный сундук' },
  { day: 31, coins: 1200, item: '👑 Триумф Вечности' }
];

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_blood', name: 'Первая кровь', desc: 'Одержи первую победу в дуэли', reward: 20, check: s => s.totalWins >= 1 },
  { id: 'warrior', name: 'Опытный Воин', desc: 'Одержи 5 побед на аренах', reward: 50, check: s => s.totalWins >= 5 },
  { id: 'champion', name: 'Чемпион Магии', desc: 'Одержи 10 побед над магами', reward: 100, check: s => s.totalWins >= 10 },
  { id: 'archmage', name: 'Великий Архимаг', desc: 'Одержи 20 побед', reward: 200, check: s => s.totalWins >= 20 },
  { id: 'legend', name: 'Абсолютная Легенда', desc: 'Стань ЛЕГЕНДОЙ (35+ побед)', reward: 500, check: s => s.totalWins >= 35 },
  { id: 'rich', name: 'Богатей Анталора', desc: 'Накопи 500 золотых монет', reward: 50, check: s => s.coins >= 500 },
  { id: 'veryrich', name: 'Королевская Казна', desc: 'Накопи 2500 монет', reward: 250, check: s => s.coins >= 2500 },
  { id: 'fire_master', name: 'Владыка Всех Стихий', desc: 'Открой все 6 стихийных школ', reward: 150, check: s => Object.values(s.unlocked.spells).every(Boolean) },
  { id: 'collector', name: 'Зверинец Мага', desc: 'Собери всех 5 боевых питомцев', reward: 300, check: s => Object.values(s.pets).every(v => v > 0) },
  { id: 'armed', name: 'Боевое Одеяние', desc: 'Надень все элементы брони ур.1+', reward: 100, check: s => s.armor.boots > 0 && s.armor.cloak > 0 && s.armor.ring > 0 && s.armor.amulet > 0 },
  { id: 'streak3', name: 'В огне сражений', desc: 'Серия из 3 побед подряд', reward: 60, check: s => (s.bestStreak || 0) >= 3 },
  { id: 'streak5', name: 'Неудержимый', desc: 'Серия из 5 побед подряд', reward: 150, check: s => (s.bestStreak || 0) >= 5 },
  { id: 'streak10', name: 'Покоритель 20 Миров', desc: 'Серия из 10 побед подряд', reward: 400, check: s => (s.bestStreak || 0) >= 10 },
  { id: 'five_star', name: 'Звёздный жезл', desc: 'Прокачай посох ур.5 до максимума', reward: 600, check: s => (s.wandStars[5] || 0) >= 300 },
  { id: 'shopper', name: 'Магический Гардероб', desc: 'Купи 3 уникальных скина мага', reward: 250, check: s => Object.values(s.unlocked.skins).filter(Boolean).length >= 3 },
  { id: 'tome_collector', name: 'Хранитель Знаний', desc: 'Изучи хотя бы один Древний Гримуар', reward: 150, check: s => Object.values(s.ancientTomes || {}).some(v => v > 0) },
  { id: 'explorer', name: 'Путешественник Миров', desc: 'Открой 10 разных локаций', reward: 300, check: s => Object.values(s.unlocked?.locations || {}).filter(Boolean).length >= 10 }
];

export const DAILY_STREAK_REWARDS = [30, 50, 75, 100, 140, 180, 250] as const;
export const MENU_AD_REWARD_COINS = 75;
export const MENU_AD_DAILY_LIMIT = 8;

export interface InAppPackDef {
  id: 'starter_archmage' | 'coin_pouch' | 'coin_chest' | 'coin_vault';
  icon: string;
  coins: number;
  bonusCoins?: number;
  oneTime?: boolean;
  potionsHeal1?: number;
  potionsHeal2?: number;
  scrolls?: boolean;
  priceLabels: Record<'ru' | 'en' | 'zh', string>;
  accent: string;
}

export const IN_APP_PACKS: InAppPackDef[] = [
  {
    id: 'starter_archmage',
    icon: '🧙‍♂️',
    coins: 350,
    bonusCoins: 150,
    oneTime: true,
    potionsHeal1: 3,
    potionsHeal2: 2,
    scrolls: true,
    priceLabels: { ru: '149 ₽', en: '$1.99', zh: '¥12' },
    accent: 'from-amber-500/25 via-purple-900/40 to-amber-950/30 border-amber-400'
  },
  {
    id: 'coin_pouch',
    icon: '🪙',
    coins: 250,
    priceLabels: { ru: '79 ₽', en: '$0.99', zh: '¥6' },
    accent: 'from-slate-900/80 to-purple-950/50 border-amber-500/45'
  },
  {
    id: 'coin_chest',
    icon: '🧰',
    coins: 850,
    bonusCoins: 150,
    priceLabels: { ru: '249 ₽', en: '$2.99', zh: '¥18' },
    accent: 'from-indigo-950/75 to-purple-950/60 border-cyan-400/60'
  },
  {
    id: 'coin_vault',
    icon: '👑',
    coins: 2400,
    bonusCoins: 600,
    priceLabels: { ru: '549 ₽', en: '$6.99', zh: '¥45' },
    accent: 'from-amber-950/65 to-rose-950/45 border-amber-300/80'
  }
];

