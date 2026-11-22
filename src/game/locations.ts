import { LocationConfig } from './types';

export const LOCATIONS: LocationConfig[] = [
  {
    id: 0,
    name: 'Забытые руины Нордмара',
    region: 'Нордмар (Gothic 3)',
    skyColors: ['#0f172a', '#1e293b', '#334155', '#475569'],
    mountainColor1: '#1e293b',
    mountainColor2: '#0f172a',
    groundColors: ['#334155', '#1e293b', '#0f172a'],
    accentGlow: 'rgba(103, 232, 249, 0.4)',
    defaultWeather: 'snow',
    ambientParticles: 'snow'
  },
  {
    id: 1,
    name: 'Долина Рудников и Барьер',
    region: 'Колония (Gothic 1 & 2)',
    skyColors: ['#1c0b2b', '#2e1065', '#581c87', '#3b0764'],
    mountainColor1: '#2e1065',
    mountainColor2: '#1e0538',
    groundColors: ['#3b185f', '#20073b', '#110321'],
    accentGlow: 'rgba(168, 85, 247, 0.5)',
    defaultWeather: 'storm',
    ambientParticles: 'dust'
  },
  {
    id: 2,
    name: 'Башня Некроманта Ксардаса',
    region: 'Мрачная Цитадель',
    skyColors: ['#05050d', '#110c22', '#1d1238', '#2a164d'],
    mountainColor1: '#150a2e',
    mountainColor2: '#0a031a',
    groundColors: ['#281245', '#140826', '#090212'],
    accentGlow: 'rgba(192, 132, 252, 0.6)',
    defaultWeather: 'clear',
    ambientParticles: 'void'
  },
  {
    id: 3,
    name: 'Монастырь Огня Инноса',
    region: 'Святилище Света (Gothic)',
    skyColors: ['#2a0800', '#5c1d00', '#8c2e00', '#b84500'],
    mountainColor1: '#541700',
    mountainColor2: '#2b0900',
    groundColors: ['#592000', '#361100', '#1c0700'],
    accentGlow: 'rgba(251, 191, 36, 0.7)',
    defaultWeather: 'clear',
    ambientParticles: 'embers'
  },
  {
    id: 4,
    name: 'Болота Забытого Яркендара',
    region: 'Древний каньон (Gothic 2 NOTR)',
    skyColors: ['#051c14', '#0d3829', '#14523c', '#1b694e'],
    mountainColor1: '#0e382b',
    mountainColor2: '#051c14',
    groundColors: ['#1b4d3e', '#0f3328', '#071c15'],
    accentGlow: 'rgba(52, 211, 153, 0.5)',
    defaultWeather: 'fog',
    ambientParticles: 'leaves'
  },
  {
    id: 5,
    name: 'Золотые Дюны Варанта',
    region: 'Великая Пустыня (Gothic 3)',
    skyColors: ['#2e1505', '#572d0c', '#8a4b16', '#b56824'],
    mountainColor1: '#4a2508',
    mountainColor2: '#241002',
    groundColors: ['#8c511e', '#59300e', '#2e1605'],
    accentGlow: 'rgba(245, 158, 11, 0.6)',
    defaultWeather: 'sand',
    ambientParticles: 'dust'
  },
  {
    id: 6,
    name: 'Дремучий Лес Анталора',
    region: 'Сердце Земель (Two Worlds)',
    skyColors: ['#061a12', '#0f3626', '#1a543d', '#287556'],
    mountainColor1: '#113b2c',
    mountainColor2: '#071f16',
    groundColors: ['#1e4734', '#112b1e', '#07140e'],
    accentGlow: 'rgba(74, 222, 128, 0.5)',
    defaultWeather: 'petals',
    ambientParticles: 'leaves'
  },
  {
    id: 7,
    name: 'Остров Око Альсора',
    region: 'Побережье Пиратов (Two Worlds 2)',
    skyColors: ['#082236', '#0f3d61', '#195a8f', '#257bbd'],
    mountainColor1: '#103554',
    mountainColor2: '#071d2e',
    groundColors: ['#1d4b70', '#102f47', '#081a29'],
    accentGlow: 'rgba(56, 189, 248, 0.6)',
    defaultWeather: 'storm',
    ambientParticles: 'stars'
  },
  {
    id: 8,
    name: 'Гильдия Магов Каталона',
    region: 'Столица Анталора',
    skyColors: ['#1b0c36', '#31175e', '#4b258c', '#6835be'],
    mountainColor1: '#2f145c',
    mountainColor2: '#170830',
    groundColors: ['#3f1b73', '#250f45', '#120524'],
    accentGlow: 'rgba(167, 139, 250, 0.7)',
    defaultWeather: 'clear',
    ambientParticles: 'stars'
  },
  {
    id: 9,
    name: 'Озеро Бауэрстоун',
    region: 'Альбион (Fable)',
    skyColors: ['#0e1e38', '#1a355f', '#2a4f8a', '#3d6eb5'],
    mountainColor1: '#1c365e',
    mountainColor2: '#0b1c36',
    groundColors: ['#284b7a', '#173052', '#0c1a2e'],
    accentGlow: 'rgba(147, 197, 253, 0.5)',
    defaultWeather: 'petals',
    ambientParticles: 'petals'
  },
  {
    id: 10,
    name: 'Ведьмины Топи Вудгроува',
    region: 'Гильдия Героев (Fable)',
    skyColors: ['#170924', '#2c1245', '#461f6e', '#612c96'],
    mountainColor1: '#281140',
    mountainColor2: '#12061f',
    groundColors: ['#331454', '#1f0936', '#10031c'],
    accentGlow: 'rgba(236, 72, 153, 0.6)',
    defaultWeather: 'fog',
    ambientParticles: 'leaves'
  },
  {
    id: 11,
    name: 'Некрополь Древних Личей',
    region: 'Захоронения Королей',
    skyColors: ['#050811', '#0b1224', '#13203d', '#1d3159'],
    mountainColor1: '#0d162b',
    mountainColor2: '#050a14',
    groundColors: ['#182645', '#0d172e', '#050a17'],
    accentGlow: 'rgba(34, 197, 94, 0.6)',
    defaultWeather: 'fog',
    ambientParticles: 'void'
  },
  {
    id: 12,
    name: 'Вулканическая Кальдера Горгот',
    region: 'Сердце Пламени',
    skyColors: ['#360808', '#631212', '#991f1f', '#cc2d2d'],
    mountainColor1: '#540f0f',
    mountainColor2: '#2b0505',
    groundColors: ['#4d1313', '#2e0a0a', '#1a0404'],
    accentGlow: 'rgba(239, 68, 68, 0.8)',
    defaultWeather: 'clear',
    ambientParticles: 'embers'
  },
  {
    id: 13,
    name: 'Небесная Цитадель Архимагов',
    region: 'Парящие Острова',
    skyColors: ['#1e1045', '#39217d', '#5836b8', '#794ef0'],
    mountainColor1: '#361e7a',
    mountainColor2: '#190a40',
    groundColors: ['#49299c', '#2b1563', '#150838'],
    accentGlow: 'rgba(192, 132, 252, 0.8)',
    defaultWeather: 'clear',
    ambientParticles: 'stars'
  },
  {
    id: 14,
    name: 'Пещеры Кристаллов Маны',
    region: 'Глубинные Недра',
    skyColors: ['#07192b', '#0e3152', '#184f82', '#2471b8'],
    mountainColor1: '#0e3357',
    mountainColor2: '#05182b',
    groundColors: ['#1a4975', '#0d2b47', '#051424'],
    accentGlow: 'rgba(56, 189, 248, 0.8)',
    defaultWeather: 'clear',
    ambientParticles: 'stars'
  },
  {
    id: 15,
    name: 'Древний Дольмен Рун',
    region: 'Круг Силы Друидов',
    skyColors: ['#121c17', '#21362d', '#335447', '#467362'],
    mountainColor1: '#20362c',
    mountainColor2: '#0d1a14',
    groundColors: ['#2a473a', '#172b22', '#0b1712'],
    accentGlow: 'rgba(74, 222, 128, 0.7)',
    defaultWeather: 'petals',
    ambientParticles: 'leaves'
  },
  {
    id: 16,
    name: 'Ледяной Пик Титана',
    region: 'Вечная Мерзлота',
    skyColors: ['#0b2238', '#143c61', '#215c91', '#3080c4'],
    mountainColor1: '#143d63',
    mountainColor2: '#081d33',
    groundColors: ['#285c8a', '#143857', '#071d30'],
    accentGlow: 'rgba(125, 211, 252, 0.7)',
    defaultWeather: 'snow',
    ambientParticles: 'snow'
  },
  {
    id: 17,
    name: 'Бухта Забытых Кораблей',
    region: 'Остров Черепа',
    skyColors: ['#121624', '#212940', '#333e5e', '#485782'],
    mountainColor1: '#1e263d',
    mountainColor2: '#0c101c',
    groundColors: ['#2c3754', '#182033', '#0a0d17'],
    accentGlow: 'rgba(148, 163, 184, 0.5)',
    defaultWeather: 'rain',
    ambientParticles: 'dust'
  },
  {
    id: 18,
    name: 'Астральный Разлом Бездны',
    region: 'Межмировое Пространство',
    skyColors: ['#0d041c', '#1e0a3b', '#361366', '#521d96'],
    mountainColor1: '#250a47',
    mountainColor2: '#0e021c',
    groundColors: ['#39116e', '#200742', '#0d011f'],
    accentGlow: 'rgba(216, 180, 254, 0.8)',
    defaultWeather: 'storm',
    ambientParticles: 'void'
  },
  {
    id: 19,
    name: 'Трон Вечного Владыки',
    region: 'Зал Богов Магии',
    skyColors: ['#211500', '#472f05', '#734d0c', '#a87216'],
    mountainColor1: '#4a3208',
    mountainColor2: '#1f1402',
    groundColors: ['#69470f', '#3d2806', '#1c1201'],
    accentGlow: 'rgba(251, 191, 36, 0.9)',
    defaultWeather: 'clear',
    ambientParticles: 'stars'
  }
];

export const TIME_OF_DAY_MODIFIERS = {
  morning: {
    label: '🌅 Утро',
    skyTint: 'rgba(254, 215, 170, 0.15)',
    lightMult: 1.1,
    sunColor: '#fed7aa',
    isNight: false
  },
  day: {
    label: '☀️ День',
    skyTint: 'rgba(255, 255, 255, 0.05)',
    lightMult: 1.25,
    sunColor: '#fef08a',
    isNight: false
  },
  evening: {
    label: '🌇 Закат',
    skyTint: 'rgba(244, 63, 94, 0.22)',
    lightMult: 0.95,
    sunColor: '#f43f5e',
    isNight: false
  },
  night: {
    label: '🌙 Ночь',
    skyTint: 'rgba(15, 23, 42, 0.45)',
    lightMult: 0.75,
    sunColor: '#c084fc',
    isNight: true
  }
};

export const SEASONS = {
  spring: { label: '🌸 Весна', particle: 'petals' },
  summer: { label: '☀️ Лето', particle: 'stars' },
  autumn: { label: '🍂 Осень', particle: 'leaves' },
  winter: { label: '❄️ Зима', particle: 'snow' }
};
