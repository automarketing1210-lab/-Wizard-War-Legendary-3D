import { GameLanguage, GameSave, HeroSkillsLP, NpcMageDef, NpcMageKey, SanctuaryZoneDef, StoryQuestProgress } from './types';

export interface RpgGearItemDef {
  id: string;
  kind: 'sword' | 'shield' | 'card';
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  atkBonus: number;
  guardBonus: number;
  drBonus: number;
  element?: 'fire' | 'ice' | 'lightning' | 'wind' | 'poison' | 'arcane';
  color: string;
  runeColor: string;
  name: Record<GameLanguage, string>;
  desc: Record<GameLanguage, string>;
}

export interface StoryQuestDef {
  id: string;
  icon: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  title: Record<GameLanguage, string>;
  desc: Record<GameLanguage, string>;
}

export interface DialogOption {
  id: string;
  label: string;
  action: 'quest_claim' | 'heal_blessing' | 'teach_spell' | 'gift_card' | 'lore' | 'close';
  spellId?: string;
  cardId?: string;
  questId?: string;
  responseText: string;
}

export interface MageDialogData {
  npcKey: NpcMageKey;
  speakerName: string;
  speakerTitle: string;
  element: NpcMageDef['element'];
  accentColor: string;
  greeting: string;
  options: DialogOption[];
}

export const DEFAULT_HERO_SKILLS: HeroSkillsLP = {
  strength: 1,
  dexterity: 1,
  ancientKnowledge: 1,
  shieldMastery: 1,
  regeneration: 1
};

export const HERO_SKILL_META: Array<{
  key: keyof HeroSkillsLP;
  icon: string;
  color: string;
  name: Record<GameLanguage, string>;
  desc: Record<GameLanguage, string>;
}> = [
  {
    key: 'strength',
    icon: '⚔️',
    color: '#fb923c',
    name: { ru: 'Сила', en: 'Strength', zh: '力量' },
    desc: {
      ru: '+4 базового урона мечом за каждый уровень навыка',
      en: '+4 base sword damage per skill rank',
      zh: '每级提升 +4 剑术基础伤害'
    }
  },
  {
    key: 'dexterity',
    icon: '🏹',
    color: '#fde047',
    name: { ru: 'Ловкость', en: 'Dexterity', zh: '敏捷' },
    desc: {
      ru: '+4% шанса крита мечом (×1.85) и быстрее комбо-удары',
      en: '+4% sword crit chance (×1.85) and faster combo swings',
      zh: '每级 +4% 剑术暴击率 (×1.85) 并加快连招速度'
    }
  },
  {
    key: 'ancientKnowledge',
    icon: '🔮',
    color: '#38bdf8',
    name: { ru: 'Древнее знание', en: 'Ancient Knowledge', zh: '远古知识' },
    desc: {
      ru: '+6 макс. маны и +4% к магическому и стихийному урону',
      en: '+6 max Mana and +4% spell & elemental damage',
      zh: '每级 +6 最大法力并提升 +4% 法术与元素伤害'
    }
  },
  {
    key: 'shieldMastery',
    icon: '🛡️',
    color: '#4ade80',
    name: { ru: 'Мастерство щита', en: 'Shield Mastery', zh: '盾牌精通' },
    desc: {
      ru: '+15 прочности щита и −2% получаемого урона в бою',
      en: '+15 shield guard capacity and −2% damage taken',
      zh: '每级 +15 护盾值并减少 2% 所受伤害'
    }
  },
  {
    key: 'regeneration',
    icon: '💚',
    color: '#a7f3d0',
    name: { ru: 'Регенерация', en: 'Regeneration', zh: '生命回复' },
    desc: {
      ru: 'Ускоряет восстановление HP, маны и щита в круге стихий',
      en: 'Speeds up passive HP, mana, and guard regeneration',
      zh: '加快战斗中生命、法力与护盾的自然回复'
    }
  }
];

export const CASTLE_ZONES: SanctuaryZoneDef[] = [
  {
    id: 'altar',
    name: { ru: 'Алтарь Стихий', en: 'Elemental Altar', zh: '元素祭坛' },
    subtitle: { ru: 'Центр двухуровневого двора', en: 'Heart of the Split-Level Courtyard', zh: '双层中庭核心' },
    x: 24,
    z: 34,
    radius: 18.0,
    color: '#fbbf24'
  },
  {
    id: 'throne_nave',
    name: { ru: 'Тронный Неф', en: 'Grand Throne Nave', zh: '宏伟大王座中殿' },
    subtitle: { ru: 'Парадный зал и верхняя терраса', en: 'Ceremonial Nave & Royal Terrace', zh: '庄严王座大殿与高台' },
    x: 132,
    z: 14,
    radius: 36.0,
    color: '#a855f7'
  },
  {
    id: 'main_tomb',
    name: { ru: 'Главная Гробница', en: 'Grand Main Tomb', zh: '主陵墓石棺' },
    subtitle: { ru: 'Открывается ключом со скелета [E]', en: 'Unlocked with Skeleton Key [E]', zh: '用骷髅掉落的钥匙开启 [E]' },
    x: 124,
    z: -136,
    radius: 18.0,
    color: '#fde047'
  },
  {
    id: 'north_gate',
    name: { ru: 'Железные Врата', en: 'Iron Portcullis Gate', zh: '铁栅栏城堡大门' },
    subtitle: { ru: 'Откроются после победы над стражами', en: 'Rises when all hall guardians fall', zh: '击败大厅守卫后升起' },
    x: 24,
    z: -170,
    radius: 16.0,
    color: '#94a3b8'
  }
];

export const SANCTUARY_ZONES: SanctuaryZoneDef[] = [
  {
    id: 'water',
    name: { ru: 'Река Миртаны', en: 'River of Myrtana', zh: '自由之河' },
    subtitle: { ru: 'Воды Аданоса лечат у моста', en: 'Adanos waters heal by the bridge', zh: '桥边圣河自然回复' },
    x: -10,
    z: -8,
    radius: 16.5,
    color: '#0ea5e9',
    isWater: true
  },
  {
    id: 'fire_shrine',
    name: { ru: 'Дом Огня Пирокара', en: "Pyrokar's Hearth Cottage", zh: '皮罗卡火焰木屋' },
    subtitle: { ru: 'Поселение Магов Огня', en: 'Homestead of the Fire Order', zh: '火焰法师家园' },
    x: 42,
    z: -32,
    radius: 14.5,
    color: '#f97316'
  },
  {
    id: 'storm_spire',
    name: { ru: 'Северный Холм Бури', en: 'Northern Storm Hill', zh: '北方风暴山丘' },
    subtitle: { ru: 'Поляна ветров Аэриона', en: "Aerion's Wind Meadow", zh: '艾瑞昂疾风草地' },
    x: 18,
    z: -48,
    radius: 13.5,
    color: '#fde047'
  },
  {
    id: 'earth_bastion',
    name: { ru: 'Кузня у Леса', en: 'Forest Smithy Cottage', zh: '林间铁匠木屋' },
    subtitle: { ru: 'Подворье мастера Торгалора', en: "Torgalor's Blade Yard", zh: '托加洛剑术庭院' },
    x: 50,
    z: 26,
    radius: 14.5,
    color: '#84cc16'
  },
  {
    id: 'shadow_crypt',
    name: { ru: 'Роща Древних Камней', en: 'Standing Stones Grove', zh: '古石林地' },
    subtitle: { ru: 'Уединение Ксардаса', en: "Xardas's Forest Sanctuary", zh: '萨达斯林间隐居地' },
    x: -48,
    z: 26,
    radius: 15.0,
    color: '#a855f7'
  }
];

export const DEFAULT_WORLD_ZONE: SanctuaryZoneDef = {
  id: 'circle_hall',
  name: { ru: 'Зал Цитадели', en: 'Citadel Hall', zh: '城堡大厅' },
  subtitle: { ru: 'Сразитесь со стражами и найдите ключ', en: 'Defeat the guardians & claim the key', zh: '击败守卫并寻找钥匙' },
  x: 0,
  z: 0,
  radius: 999,
  color: '#d97706'
};

export const FREE_WORLD_DEFAULT_ZONE: SanctuaryZoneDef = {
  id: 'myrtana_valley',
  name: { ru: 'Свободный мир Миртаны', en: 'Free World of Myrtana', zh: '自由世界·米尔塔纳山谷' },
  subtitle: { ru: 'Лес, река, домики и Совет Пяти Магов', en: 'Forest, river, cottages & Five Mages', zh: '森林、河流、木屋与五位法师' },
  x: 0,
  z: 0,
  radius: 999,
  color: '#4ade80'
};

export function getZoneAt(x: number, z: number, castleStage = 1): SanctuaryZoneDef {
  if (castleStage < 5) {
    for (const zDef of CASTLE_ZONES) {
      if (Math.hypot(x - zDef.x, z - zDef.z) <= zDef.radius) {
        return zDef;
      }
    }
    return DEFAULT_WORLD_ZONE;
  }
  for (const zDef of SANCTUARY_ZONES) {
    if (Math.hypot(x - zDef.x, z - zDef.z) <= zDef.radius) {
      return zDef;
    }
  }
  return FREE_WORLD_DEFAULT_ZONE;
}

// Elemental Mage Mentors live in Stage 5 (Free World of Myrtana), outside the Castle combat halls
export const MAGE_NPCS: NpcMageDef[] = [
  {
    key: 'saturas',
    element: 'ice',
    x: -16,
    z: 6,
    rotY: 0.45,
    color: '#38bdf8',
    robeColor: '#0e7490',
    hatColor: '#155e75',
    staffColor: '#67e8f9',
    title: { ru: 'Мастер Магов Воды', en: 'Master of Water', zh: '水之法师导师' },
    name: { ru: 'Сатурас', en: 'Saturas', zh: '萨图拉斯' }
  },
  {
    key: 'pyrokar',
    element: 'fire',
    x: 34,
    z: -28,
    rotY: -0.75,
    color: '#f97316',
    robeColor: '#7f1d1d',
    hatColor: '#991b1b',
    staffColor: '#fbbf24',
    title: { ru: 'Верховный Маг Огня', en: 'High Fire Mage', zh: '高阶火焰法师' },
    name: { ru: 'Пирокар', en: 'Pyrokar', zh: '皮罗卡' }
  },
  {
    key: 'aerion',
    element: 'lightning',
    x: 16,
    z: -48,
    rotY: -0.35,
    color: '#fde047',
    robeColor: '#4338ca',
    hatColor: '#312e81',
    staffColor: '#fde047',
    title: { ru: 'Маг Бури и Эфира', en: 'Storm & Air Mage', zh: '风暴与以太法师' },
    name: { ru: 'Аэрион', en: 'Aerion', zh: '艾瑞昂' }
  },
  {
    key: 'torgalor',
    element: 'earth',
    x: 42,
    z: 24,
    rotY: -Math.PI * 0.65,
    color: '#84cc16',
    robeColor: '#3f6212',
    hatColor: '#365314',
    staffColor: '#fbbf24',
    title: { ru: 'Мастер Клинка и Земли', en: 'Earth & Blade Master', zh: '大地与剑术大师' },
    name: { ru: 'Торгалор', en: 'Torgalor', zh: '托加洛' }
  },
  {
    key: 'xardas',
    element: 'necro',
    x: -44,
    z: 24,
    rotY: Math.PI * 0.65,
    color: '#a855f7',
    robeColor: '#1f2937',
    hatColor: '#3b0764',
    staffColor: '#c084fc',
    title: { ru: 'Маг Тени и Яда', en: 'Shadow & Necro Mage', zh: '暗影与死灵法师' },
    name: { ru: 'Ксардас', en: 'Xardas', zh: '萨达斯' }
  }
];

export const RPG_GEAR_CATALOG: Record<string, RpgGearItemDef> = {
  // Swords dropped by skeletons
  skeleton_sword: {
    id: 'skeleton_sword',
    kind: 'sword',
    icon: '🗡️',
    rarity: 'common',
    atkBonus: 7,
    guardBonus: 0,
    drBonus: 0,
    color: '#cbd5e1',
    runeColor: '#94a3b8',
    name: { ru: 'Меч скелета', en: 'Skeleton Broadsword', zh: '骷髅阔剑' },
    desc: {
      ru: 'Трофейный клинок костяного воина. +7 к атаке мечом.',
      en: 'Trophy blade dropped by a skeleton warrior. +7 sword ATK.',
      zh: '骷髅战士掉落的战利品长剑。+7 剑术攻击。'
    }
  },
  guard_blade: {
    id: 'guard_blade',
    kind: 'sword',
    icon: '⚔️',
    rarity: 'rare',
    atkBonus: 12,
    guardBonus: 0,
    drBonus: 0,
    color: '#38bdf8',
    runeColor: '#38bdf8',
    name: { ru: 'Клинок стража', en: 'Crypt Guard Blade', zh: '地穴守卫之刃' },
    desc: {
      ru: 'Закалённый меч элитного стража. +12 к атаке мечом.',
      en: 'Tempered blade of an elite guard. +12 sword ATK.',
      zh: '精锐骷髅守卫的淬火长剑。+12 剑术攻击。'
    }
  },
  runic_claymore: {
    id: 'runic_claymore',
    kind: 'sword',
    icon: '🔱',
    rarity: 'epic',
    atkBonus: 18,
    guardBonus: 0,
    drBonus: 0,
    color: '#fbbf24',
    runeColor: '#f59e0b',
    name: { ru: 'Рунный клеймор', en: 'Runic Claymore', zh: '符文大剑' },
    desc: {
      ru: 'Сияющий рунами древней стали. +18 к атаке мечом.',
      en: 'Inscribed with ancient steel runes. +18 sword ATK.',
      zh: '刻满古老符文的精钢巨剑。+18 剑术攻击。'
    }
  },
  abyss_fang: {
    id: 'abyss_fang',
    kind: 'sword',
    icon: '🩸',
    rarity: 'legendary',
    atkBonus: 26,
    guardBonus: 0,
    drBonus: 0,
    color: '#c084fc',
    runeColor: '#a855f7',
    name: { ru: 'Клык Бездны', en: 'Fang of the Abyss', zh: '深渊之牙' },
    desc: {
      ru: 'Реликвия магов-некромантов. +26 к атаке мечом.',
      en: 'Relic blade of necromancer lords. +26 sword ATK.',
      zh: '死灵领主的遗物魔剑。+26 剑术攻击。'
    }
  },

  // Shields dropped by skeletons
  skeleton_shield: {
    id: 'skeleton_shield',
    kind: 'shield',
    icon: '🛡️',
    rarity: 'common',
    atkBonus: 0,
    guardBonus: 20,
    drBonus: 0.04,
    color: '#a8a29e',
    runeColor: '#d6d3d1',
    name: { ru: 'Щит скелета', en: 'Skeleton Buckler', zh: '骷髅圆盾' },
    desc: {
      ru: 'Прочный окованный щит. +20 прочности щита и −4% урона.',
      en: 'Reinforced bone-ward shield. +20 Guard & −4% DMG.',
      zh: '坚固包铁圆盾。+20 护盾耐久与 −4% 受伤。'
    }
  },
  iron_buckler: {
    id: 'iron_buckler',
    kind: 'shield',
    icon: '🔰',
    rarity: 'rare',
    atkBonus: 0,
    guardBonus: 36,
    drBonus: 0.08,
    color: '#38bdf8',
    runeColor: '#67e8f9',
    name: { ru: 'Кованый щит', en: 'Forged Iron Shield', zh: '精铁圆盾' },
    desc: {
      ru: 'Щит рыцарей круга. +36 прочности щита и −8% урона.',
      en: 'Shield of the Circle knights. +36 Guard & −8% DMG.',
      zh: '法环骑士精铁盾。+36 护盾耐久与 −8% 受伤。'
    }
  },
  crypt_aegis: {
    id: 'crypt_aegis',
    kind: 'shield',
    icon: '💠',
    rarity: 'epic',
    atkBonus: 0,
    guardBonus: 56,
    drBonus: 0.12,
    color: '#fbbf24',
    runeColor: '#fde047',
    name: { ru: 'Эгида Склепа', en: 'Crypt Aegis', zh: '地穴圣盾' },
    desc: {
      ru: 'Позолоченная преграда магов. +56 прочности щита и −12% урона.',
      en: 'Gilded arcane barrier. +56 Guard & −12% DMG.',
      zh: '镀金奥术圣盾。+56 护盾耐久与 −12% 受伤。'
    }
  },
  titan_bastion: {
    id: 'titan_bastion',
    kind: 'shield',
    icon: '👑',
    rarity: 'legendary',
    atkBonus: 0,
    guardBonus: 80,
    drBonus: 0.16,
    color: '#a855f7',
    runeColor: '#c084fc',
    name: { ru: 'Бастион Титана', en: 'Titan Bastion', zh: '泰坦壁垒' },
    desc: {
      ru: 'Несокрушимый оплот. +80 прочности щита и −16% урона.',
      en: 'Unbreakable fortress shield. +80 Guard & −16% DMG.',
      zh: '不可摧毁的堡垒巨盾。+80 护盾耐久与 −16% 受伤。'
    }
  },

  // Magic Cards dropped by skeletons & rewarded by elemental mages
  card_fire: {
    id: 'card_fire',
    kind: 'card',
    icon: '🔥',
    rarity: 'common',
    atkBonus: 5,
    guardBonus: 0,
    drBonus: 0,
    element: 'fire',
    color: '#f97316',
    runeColor: '#fbbf24',
    name: { ru: 'Карта: Пламя Инноса', en: 'Card: Flame of Innos', zh: '卡牌：伊诺斯烈焰' },
    desc: {
      ru: 'Наделяет удары меча жаром Инноса (+5 урона стихией).',
      en: 'Infuses sword slashes with Innos fire (+5 elemental DMG).',
      zh: '赋予剑击伊诺斯火焰之力（+5 元素伤害）。'
    }
  },
  card_ice: {
    id: 'card_ice',
    kind: 'card',
    icon: '❄️',
    rarity: 'rare',
    atkBonus: 5,
    guardBonus: 10,
    drBonus: 0.02,
    element: 'ice',
    color: '#38bdf8',
    runeColor: '#67e8f9',
    name: { ru: 'Карта: Лёд Аданоса', en: 'Card: Frost of Adanos', zh: '卡牌：阿达诺斯寒冰' },
    desc: {
      ru: 'Ледяная аура клинка замедляет врагов и укрепляет щит.',
      en: 'Frost blade aura chills foes and reinforces shield guard.',
      zh: '寒冰剑气减速敌人并强化护盾。'
    }
  },
  card_lightning: {
    id: 'card_lightning',
    kind: 'card',
    icon: '⚡',
    rarity: 'rare',
    atkBonus: 7,
    guardBonus: 0,
    drBonus: 0,
    element: 'lightning',
    color: '#fde047',
    runeColor: '#eab308',
    name: { ru: 'Карта: Искра Бури', en: 'Card: Storm Spark', zh: '卡牌：风暴火花' },
    desc: {
      ru: 'Разряд молнии срывает блок врага при ударе мечом.',
      en: 'Lightning arcs break enemy guard faster on sword hits.',
      zh: '闪电弧光在挥剑时更快击破敌人防御。'
    }
  },
  card_wind: {
    id: 'card_wind',
    kind: 'card',
    icon: '🌪️',
    rarity: 'rare',
    atkBonus: 5,
    guardBonus: 5,
    drBonus: 0,
    element: 'wind',
    color: '#6ee7b7',
    runeColor: '#34d399',
    name: { ru: 'Карта: Шторм Эфира', en: 'Card: Aether Gale', zh: '卡牌：以太狂风' },
    desc: {
      ru: 'Усиливает отбрасывание мечом и восполняет выносливость.',
      en: 'Boosts sword knockback and restores stamina on hits.',
      zh: '强化剑击击退效果并在命中时回复体力。'
    }
  },
  card_poison: {
    id: 'card_poison',
    kind: 'card',
    icon: '☠️',
    rarity: 'epic',
    atkBonus: 6,
    guardBonus: 0,
    drBonus: 0,
    element: 'poison',
    color: '#84cc16',
    runeColor: '#a3e635',
    name: { ru: 'Карта: Яд Белиара', en: 'Card: Beliar Venom', zh: '卡牌：贝利亚毒液' },
    desc: {
      ru: 'Отравляет врагов при ударе и усиливает тёмную магию.',
      en: 'Poisons targets on blade hits and empowers dark magic.',
      zh: '剑击附带中毒效果并强化黑暗魔法。'
    }
  },
  card_arcane: {
    id: 'card_arcane',
    kind: 'card',
    icon: '✨',
    rarity: 'legendary',
    atkBonus: 10,
    guardBonus: 15,
    drBonus: 0.03,
    element: 'arcane',
    color: '#c084fc',
    runeColor: '#a855f7',
    name: { ru: 'Карта: Печать Арканы', en: 'Card: Arcane Seal', zh: '卡牌：奥术之印' },
    desc: {
      ru: 'Высшая магическая карта: +10 урона, +15 щита и вампиризм маны.',
      en: 'Supreme arcane card: +10 DMG, +15 Guard & mana siphon.',
      zh: '至高奥术卡牌：+10 伤害、+15 护盾与吸蓝。'
    }
  }
};

export const STORY_QUEST_DEFS: StoryQuestDef[] = [
  {
    id: 'crypt_key_master',
    icon: '🗝️',
    target: 1,
    rewardCoins: 85,
    rewardXp: 70,
    title: {
      ru: 'Ключ от Главной Гробницы',
      en: 'Key of the Grand Tomb',
      zh: '主陵墓钥匙'
    },
    desc: {
      ru: 'Победите скелетов из саркофагов и подберите золотой Ключ.',
      en: 'Defeat the sarcophagus skeletons and pick up the golden Crypt Key.',
      zh: '击败石棺骷髅并拾取金色地穴钥匙。'
    }
  },
  {
    id: 'open_main_tomb',
    icon: '⚰️',
    target: 1,
    rewardCoins: 120,
    rewardXp: 90,
    title: {
      ru: 'Сокровище Главного Саркофага',
      en: 'Grand Sarcophagus Vault',
      zh: '主石棺宝藏'
    },
    desc: {
      ru: 'Откройте ключом Главную Гробницу на севере зала [E].',
      en: 'Use the key to open the Grand Main Tomb in the north hall [E].',
      zh: '用钥匙按 [E] 开启大厅北侧的主石棺。'
    }
  },
  {
    id: 'altar_awakening',
    icon: '📖',
    target: 1,
    rewardCoins: 80,
    rewardXp: 60,
    title: {
      ru: 'Тайна Алтаря Стихий',
      en: 'Mystery of the Altar',
      zh: '元素祭坛之谜'
    },
    desc: {
      ru: 'Подойдите к пюпитру в центре зала и прочтите Гримуар [E].',
      en: 'Approach the central lectern and read the Grimoire [E].',
      zh: '前往大厅中央讲台，按 [E] 研读魔典。'
    }
  },
  {
    id: 'skeleton_blades',
    icon: '⚔️',
    target: 3,
    rewardCoins: 120,
    rewardXp: 90,
    title: {
      ru: 'Трофеи павших скелетов',
      en: 'Relics of Fallen Skeletons',
      zh: '骸骨战利品'
    },
    desc: {
      ru: 'Подберите 3 меча, щита или карты, выпавшие со скелетов.',
      en: 'Collect 3 swords, shields, or magic cards dropped by skeletons.',
      zh: '拾取 3 件骷髅掉落的剑、盾或魔法卡牌。'
    }
  },
  {
    id: 'sword_mastery',
    icon: '🗡️',
    target: 12,
    rewardCoins: 110,
    rewardXp: 85,
    title: {
      ru: 'Искусство Клинка',
      en: 'Art of the Blade',
      zh: '剑术之道'
    },
    desc: {
      ru: 'Переключитесь на меч [T] и нанесите 12 ударов по врагам.',
      en: 'Switch to sword stance [T] and land 12 blade hits.',
      zh: '按 [T] 切换持剑姿态并命中敌人 12 次。'
    }
  },
  {
    id: 'enlightenment_path',
    icon: '✨',
    target: 1,
    rewardCoins: 130,
    rewardXp: 80,
    title: {
      ru: 'Луч Просветления',
      en: 'Ray of Enlightenment',
      zh: '启迪圣光'
    },
    desc: {
      ru: 'Получите новый уровень героя и распределите LP в Сумке [B].',
      en: 'Reach a new Hero Level and spend LP skills in Bag [B].',
      zh: '提升英雄等级并在行囊 [B] 中分配技能点。'
    }
  },
  {
    id: 'slay_guardians',
    icon: '🚪',
    target: 4,
    rewardCoins: 180,
    rewardXp: 130,
    title: {
      ru: 'Побег из Замка (4 зала)',
      en: 'Escape the Castle (4 Halls)',
      zh: '逃离城堡（4座大厅）'
    },
    desc: {
      ru: 'Пройдите через поднятые железные врата залов цитадели.',
      en: 'Clear the castle halls and pass through the lifted iron gates.',
      zh: '净化城堡大厅并通过升起的铁大门。'
    }
  },
  {
    id: 'archmage_trial',
    icon: '👑',
    target: 1,
    rewardCoins: 300,
    rewardXp: 200,
    title: {
      ru: 'Тронный Чертог Босса',
      en: 'Throne Hall Overlord',
      zh: '王座厅首领试炼'
    },
    desc: {
      ru: 'Одолейте Главного Босса в 4-м зале и выйдите на свободу!',
      en: 'Defeat the Castle Boss in Hall IV and escape to the Free World!',
      zh: '击败第4大厅的城堡首领并逃往自由世界！'
    }
  },
  {
    id: 'meet_saturas',
    icon: '🧙‍♂️',
    target: 1,
    rewardCoins: 100,
    rewardXp: 75,
    title: {
      ru: 'Встреча с Сатурасом у Реки',
      en: 'Meet Saturas by the River',
      zh: '河畔拜见萨图拉斯'
    },
    desc: {
      ru: 'В Свободном мире поговорите с Магом Воды у моста через реку [E].',
      en: 'In the Free World, speak with Water Mage Saturas by the river bridge [E].',
      zh: '在自由世界中前往河桥旁按 [E] 与水之法师萨图拉斯交谈。'
    }
  },
  {
    id: 'water_sanctuary',
    icon: '💧',
    target: 1,
    rewardCoins: 75,
    rewardXp: 55,
    title: {
      ru: 'Чистая Река Миртаны',
      en: 'Pure River of Myrtana',
      zh: '自由谷清河'
    },
    desc: {
      ru: 'Выйдите из замка и окунитесь в прохладную реку за воротами.',
      en: 'Reach the Free World and step into the healing river beyond the bridge.',
      zh: '离开城堡后踏入桥下清凉治愈的河流。'
    }
  },
  {
    id: 'forge_fusion',
    icon: '⚒️',
    target: 1,
    rewardCoins: 150,
    rewardXp: 100,
    title: {
      ru: 'Звёздное слияние',
      en: 'Star Fusion Craft',
      zh: '星级熔合'
    },
    desc: {
      ru: 'Слейте дубликаты меча, щита или карты в Сумке [B] до ★★.',
      en: 'Fuse duplicate gear or magic cards in Bag [B] to raise ★ rank.',
      zh: '在行囊 [B] 中熔合重复装备或卡牌以提升星级。'
    }
  },
  {
    id: 'meet_all_mages',
    icon: '🌲',
    target: 5,
    rewardCoins: 260,
    rewardXp: 190,
    title: {
      ru: 'Свободный Совет Пяти Магов',
      en: 'Council of Five Free Mages',
      zh: '自由谷五位法师'
    },
    desc: {
      ru: 'Обойдите домики и лес Свободного мира, поговорив с 5 магами.',
      en: 'Explore the cottages and forest to speak with all 5 elemental mages.',
      zh: '漫步木屋与森林，与全部 5 位元素法师交谈。'
    }
  }
];

export function createDefaultStoryQuests(): Record<string, StoryQuestProgress> {
  const out: Record<string, StoryQuestProgress> = {};
  for (const q of STORY_QUEST_DEFS) {
    out[q.id] = { prog: 0, target: q.target, done: false };
  }
  return out;
}

export function getGearRankMultiplier(rank: number): number {
  return 1 + Math.max(0, rank - 1) * 0.25;
}

export function getSwordGearBonus(save: GameSave): { atk: number; color: string; runeColor: string } {
  const id = save.equippedSword;
  if (!id || !(id in RPG_GEAR_CATALOG)) {
    return { atk: 0, color: '#cbd5e1', runeColor: '#38bdf8' };
  }
  const def = RPG_GEAR_CATALOG[id];
  const rank = save.itemRanks?.[id] || 1;
  return {
    atk: Math.round(def.atkBonus * getGearRankMultiplier(rank)),
    color: def.color,
    runeColor: def.runeColor
  };
}

export function getShieldGearBonus(save: GameSave): { guardBonus: number; drBonus: number; color: string } {
  const id = save.equippedShield;
  if (!id || !(id in RPG_GEAR_CATALOG)) {
    return { guardBonus: 0, drBonus: 0, color: '#38bdf8' };
  }
  const def = RPG_GEAR_CATALOG[id];
  const rank = save.itemRanks?.[id] || 1;
  return {
    guardBonus: Math.round(def.guardBonus * getGearRankMultiplier(rank)),
    drBonus: def.drBonus * (1 + Math.max(0, rank - 1) * 0.15),
    color: def.color
  };
}

export function getCardGearBonus(save: GameSave): {
  atkBonus: number;
  guardBonus: number;
  element: string;
  color: string;
} {
  const id = save.equippedCard || 'card_fire';
  const def = RPG_GEAR_CATALOG[id] || RPG_GEAR_CATALOG.card_fire;
  const rank = save.itemRanks?.[id] || 1;
  return {
    atkBonus: Math.round(def.atkBonus * getGearRankMultiplier(rank)),
    guardBonus: Math.round(def.guardBonus * getGearRankMultiplier(rank)),
    element: def.element || 'fire',
    color: def.color
  };
}

export function getMageDialog(npcKey: NpcMageKey, save: GameSave, lang: GameLanguage): MageDialogData {
  const npc = MAGE_NPCS.find(n => n.key === npcKey) || MAGE_NPCS[0];
  const metCount = Object.values(save.metMages || {}).filter(Boolean).length;

  const tPick = <T,>(rec: Record<GameLanguage, T>): T => rec[lang] || rec.ru;

  const baseClose: DialogOption = {
    id: 'close',
    label: tPick({ ru: 'До встречи, мастер.', en: 'Farewell, Master.', zh: '再会，大师。' }),
    action: 'close',
    responseText: ''
  };

  if (npcKey === 'saturas') {
    const waterQuestDone = Boolean(save.storyQuests?.water_sanctuary?.done);
    const saturasMet = Boolean(save.metMages?.saturas);
    return {
      npcKey,
      speakerName: tPick(npc.name),
      speakerTitle: tPick(npc.title),
      element: npc.element,
      accentColor: npc.color,
      greeting: tPick({
        ru: 'Приветствую в святилище Воды, путник. Воды Аданоса хранят равновесие этого круга и исцеляют уставших чародеев.',
        en: 'Welcome to the Sanctuary of Water, traveler. Adanos waters keep this circle in balance and mend weary mages.',
        zh: '欢迎来到圣水圣地，旅人。阿达诺斯之水维系着法环的平衡，并治愈疲惫的法师。'
      }),
      options: [
        {
          id: 'saturas_heal',
          label: tPick({
            ru: '💧 Принять благословение Воды (HP, Мана, Щит)',
            en: '💧 Receive Water Blessing (HP, Mana & Shield)',
            zh: '💧 接受圣水祝福（回复生命、法力与护盾）'
          }),
          action: 'heal_blessing',
          responseText: tPick({
            ru: 'Пусть чистый поток Аданоса омоет твои раны и наполнит источник маны!',
            en: 'May the pure current of Adanos wash away your wounds and refill your mana!',
            zh: '愿阿达诺斯的清泉洗去你的伤痛，注满你的法力之源！'
          })
        },
        {
          id: 'saturas_card',
          label: tPick({
            ru: saturasMet ? '❄️ Напомни о силе Льда и Воды' : '❄️ Получить карту Льда Аданоса',
            en: saturasMet ? '❄️ Recall the power of Frost & Water' : '❄️ Claim Card: Frost of Adanos',
            zh: saturasMet ? '❄️ 回顾寒冰与水之力' : '❄️ 领取卡牌：阿达诺斯寒冰'
          }),
          action: saturasMet ? 'lore' : 'gift_card',
          cardId: 'card_ice',
          responseText: tPick({
            ru: waterQuestDone
              ? 'Ты уже ощутил силу источника Воды! Продолжай соединять Лёд с Огнём и Молнией для сокрушительных реакций.'
              : 'Возьми руну Льда. Опусти стопы в пруд Воды на западе, чтобы ощутить природную регенерацию.',
            en: waterQuestDone
              ? 'You already felt the Water Sanctuary! Chain Frost with Fire and Lightning for shattering reactions.'
              : 'Take this Frost card. Step into the western Water pool to feel its natural regeneration.',
            zh: waterQuestDone
              ? '你已感受到圣水泉的力量！继续将寒冰与烈焰、闪电结合以触发元素反应。'
              : '收下这张寒冰卡牌。踏入西侧圣水池即可感受泉水的自然治愈。'
          })
        },
        {
          id: 'saturas_lore',
          label: tPick({
            ru: '📜 Расскажи о Пяти Орденах и скелетах',
            en: '📜 Tell me of the Five Orders and the skeletons',
            zh: '📜 讲述五教派与骷髅守卫的来历'
          }),
          action: 'lore',
          responseText: tPick({
            ru: `Когда алтарь треснул, пятеро магов стихий встали на страже святилища (${metCount}/5 найдено). Скелеты несут клинки, щиты и карты — забирай их и усиливай слиянием!`,
            en: `When the altar fractured, five elemental mages stood guard (${metCount}/5 met). Skeletons drop real swords, shields, and cards — collect and fuse them!`,
            zh: `祭坛裂开后，五位元素法师守护着圣地（已结识 ${metCount}/5）。骷髅会掉落剑、盾与卡牌，收集并熔合它们吧！`
          })
        },
        baseClose
      ]
    };
  }

  if (npcKey === 'pyrokar') {
    const met = Boolean(save.metMages?.pyrokar);
    return {
      npcKey,
      speakerName: tPick(npc.name),
      speakerTitle: tPick(npc.title),
      element: npc.element,
      accentColor: npc.color,
      greeting: tPick({
        ru: 'Свет Инноса озаряет тех, кто не боится тени! Помни: истинный архимаг владеет как посохом, так и раскалённым клинком.',
        en: 'The light of Innos illuminates those who fear no shadow! A true archmage commands both staff and fiery blade.',
        zh: '伊诺斯之光照耀无畏之人！真正的大法师既精通法杖，也能挥舞炽焰长剑。'
      }),
      options: [
        {
          id: 'pyrokar_bless',
          label: tPick({
            ru: '🔥 Вдохновение Огня (+Урон огня на 20с + Мана)',
            en: '🔥 Flame Inspiration (+Fire DMG 20s + Mana)',
            zh: '🔥 烈焰启示（20秒火伤加成 + 法力）'
          }),
          action: 'heal_blessing',
          responseText: tPick({
            ru: 'Пусть священный огонь Инноса разожжёт твой клинок и посох!',
            en: 'May the sacred fire of Innos ignite your blade and staff!',
            zh: '愿伊诺斯圣火点燃你的剑刃与法杖！'
          })
        },
        {
          id: 'pyrokar_card',
          label: tPick({
            ru: met ? '📖 О Гримуаре Алтаря' : '🔥 Принять дар: Карта Пламени Инноса',
            en: met ? '📖 About the Altar Grimoire' : '🔥 Accept Gift: Flame of Innos Card',
            zh: met ? '📖 关于祭坛魔典' : '🔥 接受赠礼：伊诺斯烈焰卡牌'
          }),
          action: met ? 'lore' : 'gift_card',
          cardId: 'card_fire',
          responseText: tPick({
            ru: 'В самом центре зала лежит Гримуар Алтаря. Прочти его [E], чтобы получить три свитка, а дубликаты карт плавь в Сумке [B] до ★★!',
            en: 'At the center rests the Altar Grimoire. Read it [E] to gain three scrolls, and fuse duplicate cards in Bag [B]!',
            zh: '大厅中央存放着祭坛魔典。按 [E] 研读可获得三张卷轴，并在行囊 [B] 中熔合重复卡牌！'
          })
        },
        baseClose
      ]
    };
  }

  if (npcKey === 'aerion') {
    const windUnlocked = Boolean(save.unlocked?.spells?.wind);
    return {
      npcKey,
      speakerName: tPick(npc.name),
      speakerTitle: tPick(npc.title),
      element: npc.element,
      accentColor: npc.color,
      greeting: tPick({
        ru: 'Ветер перемен свистит под сводами, а молнии ищут достойного проводника. Услышишь ли ты шёпот бури?',
        en: 'Winds of change sweep beneath these arches, and lightning seeks a worthy conduit. Can you hear the storm?',
        zh: '变革之风吹拂拱廊，闪电在寻找配得上它的引导者。你能听见风暴的低语吗？'
      }),
      options: [
        {
          id: 'aerion_teach',
          label: windUnlocked
            ? tPick({ ru: '⚡ Заряд Бури (+40 Маны + Энергия)', en: '⚡ Storm Surge (+40 Mana + Stamina)', zh: '⚡ 风暴充能（+40 法力与体力）' })
            : tPick({ ru: '🌪️ Изучить школу Ветра и получить карту', en: '🌪️ Learn Wind School & Claim Card', zh: '🌪️ 习得疾风学派并领取卡牌' }),
          action: windUnlocked ? 'heal_blessing' : 'teach_spell',
          spellId: 'wind',
          cardId: 'card_wind',
          responseText: windUnlocked
            ? tPick({
                ru: 'Гроза наполнила твои жилы скоростью ветра!',
                en: 'The tempest fills your veins with the swiftness of wind!',
                zh: '雷暴让你的经脉充满疾风般的速度！'
              })
            : tPick({
                ru: 'Отныне школа Ветра покорилась тебе! Заклинания воздуха раздувают огонь, лёд и яд.',
                en: 'The School of Wind is now yours! Air spells swirl fire, frost, and poison!',
                zh: '疾风学派已向你敞开！风系法术可扩散火焰、寒冰与毒素！'
              })
        },
        {
          id: 'aerion_lore',
          label: tPick({
            ru: '✨ Что даёт Просветление при повышении уровня?',
            en: '✨ What does Enlightenment grant on level up?',
            zh: '✨ 升级时的启迪圣光有何作用？'
          }),
          action: 'lore',
          responseText: tPick({
            ru: 'Каждый новый уровень призывает столб небесного света — Просветление. Оно полностью исцеляет героя и даёт +2 очка навыков LP для Силы, Ловкости и Знания!',
            en: 'Each level up summons a heavenly pillar of Enlightenment, restoring all HP/Mana/Stamina and granting +2 LP skill points!',
            zh: '每次升级都会降下启迪圣光柱，完全恢复生命、法力与体力，并赐予 +2 LP 技能点！'
          })
        },
        baseClose
      ]
    };
  }

  if (npcKey === 'torgalor') {
    const met = Boolean(save.metMages?.torgalor);
    return {
      npcKey,
      speakerName: tPick(npc.name),
      speakerTitle: tPick(npc.title),
      element: npc.element,
      accentColor: npc.color,
      greeting: tPick({
        ru: 'Сталь и земля никогда не предают. Переключай стойку [T], бей серией из трёх ударов и круши щиты выпадами [G]!',
        en: 'Steel and earth never betray you. Switch to blade [T], chain the 3-hit combo, and shatter shields with power lunges [G]!',
        zh: '钢铁与大地从不背叛。按 [T] 切换持剑，打出三段连招，并用重击 [G] 震碎盾牌！'
      }),
      options: [
        {
          id: 'torgalor_card',
          label: tPick({
            ru: met ? '🛡️ Укрепить стойкость щита и силы' : '⚔️ Взять трофейный меч скелета и карту Бури',
            en: met ? '🛡️ Reinforce Shield & Stamina' : '⚔️ Claim Training Sword & Storm Card',
            zh: met ? '🛡️ 强化护盾与体力' : '⚔️ 领取训练阔剑与风暴卡牌'
          }),
          action: met ? 'heal_blessing' : 'gift_card',
          cardId: 'skeleton_sword',
          responseText: tPick({
            ru: met
              ? 'Закаляй Силу и Мастерство щита в Сумке [B], а со скелетов выбивай клинки стража и рунные клейморы!'
              : 'Возьми этот меч скелета и испытай обновлённое фехтование в стойке [T]! Трёхударная серия рассекает кости врагов.',
            en: met
              ? 'Train Strength & Shield Mastery in Bag [B], and loot stronger blades from fallen skeletons!'
              : 'Take this Skeleton Broadsword and test the upgraded 3-hit blade combo in stance [T]!',
            zh: met
              ? '在行囊 [B] 中提升力量与盾牌精通，并从骷髅身上搜刮更强的武器！'
              : '收下这把骷髅阔剑，按 [T] 切换剑术姿态体验全新三段斩吧！'
          })
        },
        baseClose
      ]
    };
  }

  // Xardas (Shadow / Poison / Necro)
  const poisonUnlocked = Boolean(save.unlocked?.spells?.poison);
  return {
    npcKey,
    speakerName: tPick(npc.name),
    speakerTitle: tPick(npc.title),
    element: npc.element,
    accentColor: npc.color,
    greeting: tPick({
      ru: 'Тень не враг тому, кто понимает её природу. В этом склепе даже кости падших отдают свою магию тому, кто осмелится взять её.',
      en: 'Shadow is no enemy to one who grasps its nature. Even fallen bones yield their magic to the daring.',
      zh: '对于理解暗影本质之人，黑暗并非敌人。在这座墓穴中，连倒下的骸骨也会向勇者献出魔力。'
    }),
    options: [
      {
        id: 'xardas_teach',
        label: poisonUnlocked
          ? tPick({ ru: '☠️ Взять запретную силу (+HP/Мана)', en: '☠️ Draw Forbidden Power (+HP/Mana)', zh: '☠️ 汲取禁忌之力（回复生命/法力）' })
          : tPick({ ru: '☠️ Изучить магию Яда и взять карту Белиара', en: '☠️ Learn Poison Magic & Beliar Card', zh: '☠️ 习得剧毒魔法并领取贝利亚卡牌' }),
        action: poisonUnlocked ? 'heal_blessing' : 'teach_spell',
        spellId: 'poison',
        cardId: 'card_poison',
        responseText: poisonUnlocked
          ? tPick({
              ru: 'Тёмная энергия склепа откликнулась на твой зов.',
              en: 'The dark energy of the crypt answers your call.',
              zh: '墓穴的黑暗能量回应了你的呼唤。'
            })
          : tPick({
              ru: 'Магия Яда открыта! А если со скелета упадёт Клык Бездны или Печать Арканы — ты почувствуешь истинную власть.',
              en: 'Poison Magic unlocked! If a skeleton drops Fang of the Abyss or Arcane Seal, you will wield true dominion.',
              zh: '剧毒魔法已解锁！若从骷髅身上获得深渊之牙或奥术之印，你将掌握真正的主宰之力。'
            })
      },
      baseClose
    ]
  };
}
