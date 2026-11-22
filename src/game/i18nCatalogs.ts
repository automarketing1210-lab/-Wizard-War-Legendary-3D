import type { GameLanguage, SkeletonVariant } from './types';
import { getCurrentLanguage } from './i18n';

type Triplet<T> = { ru: T; en: T; zh: T };

function pick<T>(entry: Triplet<T> | undefined, lang?: GameLanguage): T | undefined {
  if (!entry) return undefined;
  const l = lang || getCurrentLanguage();
  return entry[l] ?? entry.ru;
}

export const DEFAULT_NICKNAME_MAP: Record<GameLanguage, string> = {
  ru: 'Чародей',
  en: 'Wizard',
  zh: '大法师'
};

export function getDefaultNickname(lang?: GameLanguage): string {
  const l = lang || getCurrentLanguage();
  return DEFAULT_NICKNAME_MAP[l] || 'Чародей';
}

const SPELL_NAMES: Record<string, Triplet<string>> = {
  fire: { ru: 'Огонь', en: 'Fire', zh: '火焰' },
  ice: { ru: 'Лёд', en: 'Ice', zh: '寒冰' },
  lightning: { ru: 'Молния', en: 'Lightning', zh: '闪电' },
  wind: { ru: 'Ветер', en: 'Wind', zh: '狂风' },
  poison: { ru: 'Яд', en: 'Poison', zh: '剧毒' },
  arcane: { ru: 'Аркана', en: 'Arcane', zh: '奥术' }
};

export function getSpellName(id: string, lang?: GameLanguage): string {
  return pick(SPELL_NAMES[id], lang) || id;
}

const WAND_NAMES: Record<number, Triplet<string>> = {
  1: { ru: 'Дубовая палочка', en: 'Oak Wand', zh: '橡木法杖' },
  2: { ru: 'Ивовый жезл', en: 'Willow Rod', zh: '柳木魔杖' },
  3: { ru: 'Хрустальный посох', en: 'Crystal Staff', zh: '水晶法杖' },
  4: { ru: 'Посох Феникса', en: 'Phoenix Staff', zh: '凤凰圣杖' },
  5: { ru: 'Жезл Вечности', en: 'Scepter of Eternity', zh: '永恒权杖' }
};

export function getWandName(level: number, lang?: GameLanguage): string {
  return pick(WAND_NAMES[level], lang) || `Lv.${level}`;
}

const ARMOR_NAMES: Record<string, Triplet<{ name: string; desc: string }>> = {
  boots: {
    ru: { name: 'Сапоги-скороходы', desc: 'Скорость' },
    en: { name: 'Swift Boots', desc: 'Speed' },
    zh: { name: '疾风长靴', desc: '移动速度' }
  },
  cloak: {
    ru: { name: 'Мантия мага', desc: 'Здоровье' },
    en: { name: 'Mage Cloak', desc: 'Health' },
    zh: { name: '法师斗篷', desc: '生命上限' }
  },
  ring: {
    ru: { name: 'Кольцо защиты', desc: '−% урона' },
    en: { name: 'Ring of Protection', desc: '-% Damage' },
    zh: { name: '守护戒指', desc: '伤害减免 %' }
  },
  amulet: {
    ru: { name: 'Амулет силы', desc: 'Урон' },
    en: { name: 'Amulet of Power', desc: 'Damage' },
    zh: { name: '力量护符', desc: '法术伤害' }
  }
};

export function getArmorInfo(slot: string, lang?: GameLanguage): { name: string; desc: string } {
  return pick(ARMOR_NAMES[slot], lang) || { name: slot, desc: '' };
}

const TIER_LABELS: Record<number, Triplet<string>> = {
  1: { ru: 'Новичка', en: 'Novice', zh: '学徒' },
  2: { ru: 'Опытного', en: 'Adept', zh: '熟练' },
  3: { ru: 'Мастера', en: 'Master', zh: '大师' },
  4: { ru: 'Архимага', en: 'Archmage', zh: '大法师' }
};

export function getTierName(tier: number, lang?: GameLanguage): string {
  return pick(TIER_LABELS[tier], lang) || String(tier);
}

const PET_NAMES: Record<string, Triplet<string>> = {
  bat: { ru: 'Летучая мышь', en: 'Shadow Bat', zh: '暗影蝙蝠' },
  cat: { ru: 'Чёрный котик', en: 'Black Cat', zh: '玄黑灵猫' },
  zombie: { ru: 'Зомби', en: 'Risen Zombie', zh: '复苏僵尸' },
  snake: { ru: 'Змея', en: 'Venom Serpent', zh: '剧毒灵蛇' },
  dragon: { ru: 'Дракончик', en: 'Flame Drake', zh: '赤焰幼龙' }
};

export function getPetName(id: string, lang?: GameLanguage): string {
  return pick(PET_NAMES[id], lang) || id;
}

const SKIN_NAMES: Record<string, Triplet<string>> = {
  default: { ru: 'Послушник Света', en: 'Acolyte of Light', zh: '圣光侍僧' },
  fire: { ru: 'Маг Огня Инноса', en: 'Fire Mage of Innos', zh: '伊诺斯火法师' },
  ice: { ru: 'Страж Ледяного Пика', en: 'Frostpeak Warden', zh: '冰峰守望者' },
  dark: { ru: 'Культист Белиара', en: 'Cultist of Beliar', zh: '贝利亚尔狂信徒' },
  golden: { ru: 'Божественный Архимаг', en: 'Divine Archmage', zh: '神圣大法师' },
  lich: { ru: 'Владыка Некромантов', en: 'Necromancer Overlord', zh: '死灵君王' },
  titan: { ru: 'Титан Безмолвия', en: 'Titan of Silence', zh: '寂静泰坦' }
};

export function getSkinName(id: string, lang?: GameLanguage): string {
  return pick(SKIN_NAMES[id], lang) || id;
}

const ANCIENT_TOME_INFO: Record<string, Triplet<{ name: string; desc: string; bonusText: string }>> = {
  innos_fire: {
    ru: {
      name: 'Гримуар Древнего Огня Инноса',
      desc: 'Тайны первого жреца Нордмара. Огненные шары увеличиваются в размере и наносят +20% урона.',
      bonusText: 'Урон огня +20%, взрывной радиус'
    },
    en: {
      name: 'Grimoire of Innos Ancient Fire',
      desc: 'Secrets of the first priest of Nordmar. Fireballs grow larger and deal +20% damage.',
      bonusText: 'Fire damage +20%, blast radius'
    },
    zh: {
      name: '伊诺斯远古烈焰魔典',
      desc: '诺德玛首位祭司的秘传。火球体积增大且伤害 +20%。',
      bonusText: '火焰伤害 +20%，爆炸范围扩大'
    }
  },
  mana_fountain: {
    ru: {
      name: 'Манускрипт Вечного Источника',
      desc: 'Записи Высших Магов Воды. Регенерация маны ускоряется на +40%, а максимальный запас растет на +30.',
      bonusText: 'Мана +30, реген +40%'
    },
    en: {
      name: 'Manuscript of the Eternal Font',
      desc: 'Scrolls of the High Water Mages. Mana regeneration increases by +40% and max mana by +30.',
      bonusText: 'Max Mana +30, Regen +40%'
    },
    zh: {
      name: '永恒之泉手稿',
      desc: '高阶水系法师的秘录。法力回复速度 +40%，最大法力值 +30。',
      bonusText: '法力上限 +30，回蓝速度 +40%'
    }
  },
  titan_ice: {
    ru: {
      name: 'Скрижаль Ледяного Титана',
      desc: 'Замерзшие руны эпохи древних титанов. Ледяные снаряды вызывают мощное глубокое обморожение.',
      bonusText: 'Двойное замедление врагов'
    },
    en: {
      name: 'Tablet of the Frost Titan',
      desc: 'Frozen runes from the Titan Age. Ice projectiles inflict deep frostbite.',
      bonusText: 'Double enemy chill slow'
    },
    zh: {
      name: '冰霜泰坦石板',
      desc: '太古泰坦纪元的冰封符文。寒冰弹会造成强力深度冻伤。',
      bonusText: '敌人减速效果翻倍'
    }
  },
  storm_lord: {
    ru: {
      name: 'Трактат Повелителя Бурь',
      desc: 'Свитки громовержцев Анталора. Разряды молний разят на +30% быстрее и пробивают броню.',
      bonusText: 'Скорость молний +30%, пробитие'
    },
    en: {
      name: 'Treatise of the Stormlord',
      desc: 'Scrolls of Antaloor stormcallers. Lightning bolts strike +30% faster and pierce armor.',
      bonusText: 'Lightning speed +30%, pierce'
    },
    zh: {
      name: '风暴领主论著',
      desc: '安塔洛尔唤雷师的古卷。闪电弹飞行速度 +30% 并穿透护甲。',
      bonusText: '闪电速度 +30%，无视防御'
    }
  },
  vitality_nexus: {
    ru: {
      name: 'Кодекс Бессмертия',
      desc: 'Древнейшая реликвия Альбиона (Fable). Увеличивает здоровье чародея на +60 навсегда.',
      bonusText: 'Здоровье +60 HP'
    },
    en: {
      name: 'Codex of Immortality',
      desc: 'An ancient relic of Albion (Fable). Permanently increases your health by +60 HP.',
      bonusText: 'Max Health +60 HP'
    },
    zh: {
      name: '不朽法典',
      desc: '阿尔比恩（Fable）的远古圣物。永久提升大法师生命上限 +60 HP。',
      bonusText: '生命上限 +60 HP'
    }
  },
  void_embrace: {
    ru: {
      name: 'Фолиант Астрального Разлома',
      desc: 'Секреты Ксардаса и некромантов. При успешном блоке 20% урона возвращается врагу.',
      bonusText: 'Отражение урона щитом 20%'
    },
    en: {
      name: 'Tome of the Astral Rift',
      desc: 'Secrets of Xardas and the necromancers. Blocking reflects 20% of blocked damage back at attackers.',
      bonusText: '20% shield damage reflect'
    },
    zh: {
      name: '星界裂隙宝典',
      desc: '萨达斯与死灵法师的秘法。成功格挡时将 20% 伤害反弹给敌人。',
      bonusText: '护盾反伤 20%'
    }
  },
  altar_grimoire: {
    ru: {
      name: 'Гримуар Алтаря Стихий',
      desc: 'Древний фолиант с алтарного пюпитра. Вмещает тайны Огня, Молнии и Некромантии.',
      bonusText: 'Урон заклинаний +15%, макс. мана +15, открывает 3 алтарных свитка'
    },
    en: {
      name: 'Grimoire of the Elemental Altar',
      desc: 'Ancient tome from the altar lectern. Holds the secrets of Fire, Lightning, and Necromancy.',
      bonusText: 'Spell DMG +15%, Max Mana +15, unlocks 3 altar scrolls'
    },
    zh: {
      name: '元素祭坛魔典',
      desc: '祭坛讲台上的太古法典，蕴含火焰、闪电与死灵秘术。',
      bonusText: '法术伤害 +15%，最大法力 +15，解锁 3 张祭坛卷轴'
    }
  }
};

export function getAncientTomeInfo(id: string, lang?: GameLanguage): { name: string; desc: string; bonusText: string } {
  return pick(ANCIENT_TOME_INFO[id], lang) || { name: id, desc: '', bonusText: '' };
}

const SCROLL_INFO: Record<string, Triplet<{ name: string; school: string; desc: string; effectText: string }>> = {
  fire: {
    ru: {
      name: 'Свиток Огня',
      school: 'Магия Огня',
      desc: 'Сорванная с алтаря огненная руна. Обрушивает шквал пламени на врагов и выпускает веер огненных шаров.',
      effectText: 'Огненный взрыв по врагам + 5 огненных шаров'
    },
    en: {
      name: 'Scroll of Fire',
      school: 'Fire Magic',
      desc: 'A fiery rune torn from the altar. Unleashes a ring of flame and fans out 5 fireballs.',
      effectText: 'Fiery blast + 5 radial fireballs'
    },
    zh: {
      name: '火焰卷轴',
      school: '火焰魔法',
      desc: '取自祭坛的炽烈符文。在周围降下烈焰冲击并散射 5 颗火球。',
      effectText: '烈焰范围爆裂 + 5 发散射火球'
    }
  },
  lightning: {
    ru: {
      name: 'Свиток Молнии',
      school: 'Магия Молнии',
      desc: 'Грозовой пергамент архимага. Разит противников цепным разрядом, оглушая их и восполняя +35 маны.',
      effectText: 'Цепной удар молнии +35 маны'
    },
    en: {
      name: 'Scroll of Lightning',
      school: 'Storm Magic',
      desc: 'Archmage storm parchment. Strikes nearby enemies with chain lightning, stunning them and restoring +35 mana.',
      effectText: 'Chain lightning strike +35 mana'
    },
    zh: {
      name: '闪电卷轴',
      school: '雷电魔法',
      desc: '大法师的雷霆羊皮卷。以连锁闪电震晕敌人并立刻回复 +35 法力。',
      effectText: '连锁雷击 + 35 法力回复'
    }
  },
  necromancy: {
    ru: {
      name: 'Свиток Некромантии',
      school: 'Магия Некромантии',
      desc: 'Запретная страница некромантов. Вытягивает жизненную силу у всех врагов, лечит чародея и призывает духа-союзника.',
      effectText: 'Вампиризм по врагам +28 HP + призыв духа'
    },
    en: {
      name: 'Scroll of Necromancy',
      school: 'Necromancy',
      desc: 'A forbidden necromantic page. Drains life from all enemies, heals you, and summons an allied spirit.',
      effectText: 'Life drain +28 HP + summon allied spirit'
    },
    zh: {
      name: '死灵卷轴',
      school: '死灵魔法',
      desc: '死灵法师的禁忌书页。吸取所有敌人的生命力治疗自身，并召唤幽魂并肩作战。',
      effectText: '吸血恢复 +28 HP + 召唤幽魂'
    }
  }
};

export function getScrollInfo(id: string, lang?: GameLanguage): { name: string; school: string; desc: string; effectText: string } {
  return pick(SCROLL_INFO[id], lang) || { name: id, school: '', desc: '', effectText: '' };
}

const GRIMOIRE_CHAPTER_COPY: Record<
  string,
  Triplet<{
    tocTitle: string;
    chapterLabel: string;
    title: string;
    dropCap: string;
    bodyText: string;
    incantation: string;
    effectSummary: string;
  }>
> = {
  codex: {
    ru: {
      tocTitle: 'Кодекс Алтаря Стихий',
      chapterLabel: 'Пролог Архимага',
      title: 'Трактат о Трёх Печатях',
      dropCap: 'В',
      bodyText:
        'о глубине древнего зала на каменном алтаре сокрыт сей Гримуар, скреплённый золотой Печатью Соломона. Кто прочтёт его строки без страха и запечатлеет руны в памяти, того посох обретёт первородную силу, а дух вместит три стихийных свитка.',
      incantation:
        '«Да соединятся Пламя Небес, Гнев Грозы и Тень Загробного Мира в деснице призывателя, покуда горит алтарный огонь»',
      effectSummary: 'Реликвия Магазина: +15% к урону заклинаний, +15 макс. маны и 3 свитка стихий'
    },
    en: {
      tocTitle: 'Codex of the Elemental Altar',
      chapterLabel: 'Archmage Prologue',
      title: 'Treatise of the Three Seals',
      dropCap: 'D',
      bodyText:
        'eep within the ancient hall rests this Grimoire upon the stone altar, bound by the golden Seal of Solomon. Whoever reads its lines without fear and commits the runes to memory shall imbue their staff with primordial might and receive three elemental scrolls.',
      incantation:
        '"May Celestial Flame, Storm’s Wrath, and Sepulchral Shadow unite in the summoner’s hand while the altar fire burns."',
      effectSummary: 'Shop Relic: +15% Spell Damage, +15 Max Mana, and 3 Elemental Scrolls'
    },
    zh: {
      tocTitle: '元素祭坛法典',
      chapterLabel: '大法师序章',
      title: '三印秘论',
      dropCap: '古',
      bodyText:
        '殿深处的石坛之上，封存着这本以黄金所罗门封印束缚的魔典。凡无畏诵读其文、铭记符文之人，其法杖将觉醒太古神力，灵魂亦将承载三张元素圣卷。',
      incantation:
        '「愿天界圣火、雷霆之怒与冥界暗影齐聚召唤者掌中，直至祭坛圣火永燃不息。」',
      effectSummary: '商店圣物：法术伤害 +15%、最大法力 +15，并获得 3 张元素卷轴'
    }
  },
  fire: {
    ru: {
      tocTitle: 'I. Печать Вечного Пламени',
      chapterLabel: 'Глава I · Магия Огня',
      title: 'Заклинание Солнечного Костра',
      dropCap: 'П',
      bodyText:
        'ервая печать пробуждает первозданный жар земных недр. Начерти пятью углами звезды имя пламени, и вокруг мага взметнётся испепеляющий вихрь, а пять раскалённых сфер разлетятся во все стороны, сокрушая костяных стражей.',
      incantation:
        '«Восстань, Огонь Первородный, и обрати в прах всякого, кто преступит круг Печати Пламени!»',
      effectSummary: 'Свиток Огня [7]: круговой огненный взрыв по врагам + веер из 5 огненных шаров'
    },
    en: {
      tocTitle: 'I. Seal of Eternal Flame',
      chapterLabel: 'Chapter I · Fire Magic',
      title: 'Incantation of the Solar Pyre',
      dropCap: 'T',
      bodyText:
        'he first seal awakens the primordial heat beneath the earth. Trace the name of fire across the five star points, and a searing vortex will erupt around the mage while five blazing spheres scatter outward to shatter skeletal guards.',
      incantation:
        '"Arise, Primordial Flame, and reduce to ash all who dare cross the circle of the Fire Seal!"',
      effectSummary: 'Scroll of Fire [7]: radial flame detonation + fan of 5 scorching fireballs'
    },
    zh: {
      tocTitle: 'I. 永恒烈焰之印',
      chapterLabel: '第一章 · 火焰魔法',
      title: '曜阳火葬真言',
      dropCap: '初',
      bodyText:
        '印唤醒大地深处的太古炽热。依五芒星五角勾勒烈焰之名，焚灭旋涡将在施法者周身冲天而起，五颗炽热火球四散迸发，将骸骨守卫化为灰烬。',
      incantation:
        '「苏醒吧，太初圣火，将一切越过烈焰封印阵者焚作尘埃！」',
      effectSummary: '火焰卷轴 [7]：环形火焰爆破 + 5 颗扇形散射火球'
    }
  },
  lightning: {
    ru: {
      tocTitle: 'II. Печать Небесной Грозы',
      chapterLabel: 'Глава II · Магия Молнии',
      title: 'Заклинание Цепной Бури',
      dropCap: 'Г',
      bodyText:
        'розовые письмена второй главы призывают небесный разряд сквозь каменные своды. Молния сковывает движения врагов, прерывает их замахи и мгновенно наполняет источник маны самого чародея живой энергией бури.',
      incantation:
        '«Ниспошли, Буря Вечная, молнию разящую и влей небесный свет в жилы заклинателя!»',
      effectSummary: 'Свиток Молнии [8]: цепной удар с оглушением врагов, ускорение и +35 маны'
    },
    en: {
      tocTitle: 'II. Seal of Celestial Storm',
      chapterLabel: 'Chapter II · Storm Magic',
      title: 'Incantation of the Chain Tempest',
      dropCap: 'S',
      bodyText:
        'torm-etched glyphs of the second chapter summon skyborne lightning through stone vaults. The discharge locks enemies in place, interrupts their swings, and surges living tempest energy directly into the caster’s mana.',
      incantation:
        '"Send forth, Eternal Storm, your shattering bolt and pour celestial light into the caster’s veins!"',
      effectSummary: 'Scroll of Lightning [8]: chain shock stunning foes, haste & +35 mana'
    },
    zh: {
      tocTitle: 'II. 天穹雷暴之印',
      chapterLabel: '第二章 · 雷电魔法',
      title: '连锁狂雷真言',
      dropCap: '次',
      bodyText:
        '章的雷纹穿过石穹召唤九霄神雷。狂暴电弧麻痹敌军、强行打断蓄力劈砍，并将盎然风暴之力灌注于法师的魔力之源。',
      incantation:
        '「降临吧，永恒风暴，赐下破敌天雷，以天界神光充盈施法者经脉！」',
      effectSummary: '闪电卷轴 [8]：连锁雷击眩晕敌人、疾速加成与 +35 法力'
    }
  },
  necromancy: {
    ru: {
      tocTitle: 'III. Печать Тени и Духа',
      chapterLabel: 'Глава III · Некромантия',
      title: 'Заклинание Похищения Жизни',
      dropCap: 'Т',
      bodyText:
        'айные строки на последнем листе высечены чернилами из пепла и обсидиана. Произнёсший их вытягивает остатки жизни из врагов для собственного исцеления и призывает на помощь бесплотного духа-союзника.',
      incantation:
        '«Из бездны теней взываю к силе усопших: отдайте тепло врагов моих и встаньте на стражу подле меня!»',
      effectSummary: 'Свиток Некромантии [9]: вампиризм по врагам, +28 HP и призыв призрачного духа'
    },
    en: {
      tocTitle: 'III. Seal of Shadow & Spirit',
      chapterLabel: 'Chapter III · Necromancy',
      title: 'Incantation of Life Drain',
      dropCap: 'A',
      bodyText:
        'rcane verses on the final leaf are etched in ash and obsidian ink. Whoever speaks them siphons vitality from surrounding foes to mend their wounds and summons a spectral spirit ally to fight beside them.',
      incantation:
        '"From the abyss of shadows I summon the departed: yield the warmth of my foes and stand watch at my side!"',
      effectSummary: 'Scroll of Necromancy [9]: AoE life drain, +28 HP, and summon spectral ally'
    },
    zh: {
      tocTitle: 'III. 暗影与幽魂之印',
      chapterLabel: '第三章 · 死灵魔法',
      title: '生命汲取真言',
      dropCap: '末',
      bodyText:
        '页秘文以灰烬与黑曜石墨水铭刻。诵念者将掠夺周围敌人的生命精华治愈己身，并召唤灵体盟友协同作战。',
      incantation:
        '「自暗影深渊呼唤逝者之力：夺取吾敌之体温，立于吾侧护卫！」',
      effectSummary: '死灵卷轴 [9]：范围吸血、+28 生命值并召唤幽魂盟友'
    }
  }
};

export function getGrimoireChapterCopy(id: string, lang?: GameLanguage) {
  return pick(GRIMOIRE_CHAPTER_COPY[id], lang) || GRIMOIRE_CHAPTER_COPY.codex.ru;
}

const EVO_LABELS: Record<number, Triplet<string>> = {
  1: { ru: 'УЧЕНИК', en: 'APPRENTICE', zh: '学徒' },
  2: { ru: 'ПОДМАСТЕРЬЕ', en: 'JOURNEYMAN', zh: '熟手' },
  3: { ru: 'МАГ КРУГА', en: 'CIRCLE MAGE', zh: '秘法法师' },
  4: { ru: 'ВЫСШИЙ АРХИМАГ', en: 'HIGH ARCHMAGE', zh: '高阶大法师' },
  5: { ru: 'ЛЕГЕНДАРНЫЙ ВЛАДЫКА', en: 'LEGENDARY OVERLORD', zh: '传奇至尊' }
};

export function getEvoName(level: number, lang?: GameLanguage): string {
  return pick(EVO_LABELS[level], lang) || pick(EVO_LABELS[1], lang)!;
}

const ENEMY_TYPE_LABELS: Record<string, Triplet<string>> = {
  fire: { ru: 'Огненный маг', en: 'Fire Mage', zh: '火焰法师' },
  ice: { ru: 'Ледяной маг', en: 'Frost Mage', zh: '寒冰法师' },
  shadow: { ru: 'Тёмный ассасин', en: 'Shadow Assassin', zh: '暗影刺客' },
  necro: { ru: 'Некромант', en: 'Necromancer', zh: '死灵法师' },
  arcane: { ru: 'Страж-аркан', en: 'Arcane Warden', zh: '奥术守卫' },
  skeleton: { ru: 'Скелет-воин', en: 'Skeleton Warrior', zh: '骷髅战士' }
};

export function getEnemyTypeName(key: string, lang?: GameLanguage): string {
  return pick(ENEMY_TYPE_LABELS[key], lang) || key;
}

const BOSS_DESIGN_LABELS: Triplet<string>[] = [
  { ru: '👹 ТЁМНЫЙ ЛОРД БЕЛИАРА', en: '👹 DARK LORD OF BELIAR', zh: '👹 贝利亚尔暗黑领主' },
  { ru: '💀 КОРОЛЬ-ЛИЧ КСАРДАСА', en: '💀 LICH KING OF XARDAS', zh: '💀 萨达斯巫妖之王' },
  { ru: '❄️ ВЛАДЫКА ВЕЧНОГО ХОЛОДА', en: '❄️ LORD OF ETERNAL FROST', zh: '❄️ 永冬冰霜主宰' },
  { ru: '⚡ АРХИМАГ БУРЬ АНТАЛОРА', en: '⚡ STORMLORD ARCHMAGE', zh: '⚡ 安塔洛尔风暴大法师' }
];

const BOSS_POOL_LABELS: Triplet<string>[] = [
  { ru: '👹 ТЁМНЫЙ ЛОРД БЕЛИАРА', en: '👹 DARK LORD OF BELIAR', zh: '👹 贝利亚尔暗黑领主' },
  { ru: '💀 КОРОЛЬ-ЛИЧ КСАРДАСА', en: '💀 LICH KING OF XARDAS', zh: '💀 萨达斯巫妖之王' },
  { ru: '🔥 ДЕМОН ВУЛКАНА ГОРГОТ', en: '🔥 VOLCANO DEMON GORGOTH', zh: '🔥 戈尔戈斯火山恶魔' },
  { ru: '❄️ ТИТАН ВЕЧНОГО ХОЛОДА', en: '❄️ TITAN OF ETERNAL FROST', zh: '❄️ 永冻寒冰泰坦' },
  { ru: '⚡ АРХИМАГ АНТАЛОРА', en: '⚡ ARCHMAGE OF ANTALOOR', zh: '⚡ 安塔洛尔大法师' }
];

export function getBossDesignName(idx: number, lang?: GameLanguage): string {
  return pick(BOSS_DESIGN_LABELS[idx % BOSS_DESIGN_LABELS.length], lang) || BOSS_DESIGN_LABELS[0].ru;
}

export function getBossName(idx: number, lang?: GameLanguage): string {
  return pick(BOSS_POOL_LABELS[idx % BOSS_POOL_LABELS.length], lang) || BOSS_POOL_LABELS[0].ru;
}

export function localizeBossName(rawName?: string, lang?: GameLanguage): string {
  if (!rawName) return getBossDesignName(0, lang);
  for (const entry of [...BOSS_DESIGN_LABELS, ...BOSS_POOL_LABELS]) {
    if (entry.ru === rawName || entry.en === rawName || entry.zh === rawName) {
      return pick(entry, lang) || rawName;
    }
  }
  return rawName;
}

const DIFFICULTY_LABELS: Record<string, Triplet<{ badge: string; short: string }>> = {
  easy: {
    ru: { badge: '🌿 Легко', short: 'Легко' },
    en: { badge: '🌿 Easy', short: 'Easy' },
    zh: { badge: '🌿 简单', short: '简单' }
  },
  normal: {
    ru: { badge: '⚖ Нормал', short: 'Нормал' },
    en: { badge: '⚖ Normal', short: 'Normal' },
    zh: { badge: '⚖ 普通', short: '普通' }
  },
  hard: {
    ru: { badge: '🔥 Сложно', short: 'Сложно' },
    en: { badge: '🔥 Hard', short: 'Hard' },
    zh: { badge: '🔥 困难', short: '困难' }
  },
  legendary: {
    ru: { badge: '💀 Легенда', short: 'Легенда' },
    en: { badge: '💀 Legend', short: 'Legend' },
    zh: { badge: '💀 传奇', short: '传奇' }
  }
};

export function getDifficultyName(key = 'normal', short = false, lang?: GameLanguage): string {
  const entry = pick(DIFFICULTY_LABELS[key] || DIFFICULTY_LABELS.normal, lang)!;
  return short ? entry.short : entry.badge;
}

const WEATHER_LABELS: Record<string, Triplet<string>> = {
  clear: { ru: '🌙 Ясно', en: '🌙 Clear', zh: '🌙 晴朗' },
  rain: { ru: '🌧️ Дождь', en: '🌧️ Rain', zh: '🌧️ 细雨' },
  snow: { ru: '❄️ Снег', en: '❄️ Snow', zh: '❄️ 降雪' },
  fog: { ru: '🌫️ Туман', en: '🌫️ Fog', zh: '🌫️ 迷雾' },
  storm: { ru: '⚡ Гроза', en: '⚡ Storm', zh: '⚡ 雷暴' },
  petals: { ru: '🌸 Лепестки', en: '🌸 Petals', zh: '🌸 落樱' },
  sand: { ru: '🌪️ Буря', en: '🌪️ Sandstorm', zh: '🌪️ 沙暴' }
};

export function getWeatherName(id: string, lang?: GameLanguage): string {
  return pick(WEATHER_LABELS[id], lang) || id;
}

const LIGHTNING_TITLE_MAP: Record<string, Triplet<string>> = {
  '#3b82f6': { ru: 'Синяя', en: 'Blue', zh: '湛蓝' },
  '#ef4444': { ru: 'Красная', en: 'Crimson', zh: '赤红' },
  '#eab308': { ru: 'Жёлтая', en: 'Golden', zh: '金黄' },
  '#22c55e': { ru: 'Зелёная', en: 'Emerald', zh: '翠绿' },
  '#a855f7': { ru: 'Фиолетовая', en: 'Violet', zh: '紫罗兰' }
};

export function getLightningColorTitle(colorHex: string, lang?: GameLanguage): string {
  return pick(LIGHTNING_TITLE_MAP[colorHex], lang) || colorHex;
}

const MONTHLY_ITEMS: Record<number, Triplet<string>> = {
  1: { ru: '🌿 Лаванда', en: '🌿 Lavender', zh: '🌿 薰衣草' },
  2: { ru: '🧪 Малое зелье', en: '🧪 Minor Potion', zh: '🧪 初级药水' },
  3: { ru: '❄️ Северный корень', en: '❄️ Frostroot', zh: '❄️ 北境寒根' },
  4: { ru: '📜 Свиток богатства', en: '📜 Wealth Scroll', zh: '📜 财富卷轴' },
  5: { ru: '💎 Рубин Огня', en: '💎 Fire Ruby', zh: '💎 烈焰红宝石' },
  6: { ru: '🧪 Среднее зелье', en: '🧪 Greater Potion', zh: '🧪 中级药水' },
  7: { ru: '🃏 Карта стихии', en: '🃏 Element Card', zh: '🃏 元素卡牌' },
  8: { ru: '🐍 Змеиный корень', en: '🐍 Adder Root', zh: '🐍 蛇根草' },
  9: { ru: '🟡 Сера', en: '🟡 Sulfur', zh: '🟡 硫磺粉' },
  10: { ru: '💛 Топаз Молний', en: '💛 Storm Topaz', zh: '💛 雷电黄玉' },
  11: { ru: '🧪 Великое зелье', en: '🧪 Supreme Potion', zh: '🧪 特级药水' },
  12: { ru: '🔑 Золотой ключ', en: '🔑 Golden Key', zh: '🔑 黄金钥匙' },
  13: { ru: '🦆 Гусиная печень', en: '🦆 Goose Liver', zh: '🦆 烤鹅肝' },
  14: { ru: '📜 Свиток Огня', en: '📜 Fire Scroll', zh: '📜 火焰卷轴' },
  15: { ru: '💎 Магический кристалл', en: '💎 Arcane Crystal', zh: '💎 魔法水晶' },
  16: { ru: '❄️ Северный корень ×2', en: '❄️ Frostroot ×2', zh: '❄️ 北境寒根 ×2' },
  17: { ru: '🌿 Лаванда ×2', en: '🌿 Lavender ×2', zh: '🌿 薰衣草 ×2' },
  18: { ru: '⚡ Свиток Молнии', en: '⚡ Lightning Scroll', zh: '⚡ 闪电卷轴' },
  19: { ru: '💎 Рубин Огня', en: '💎 Fire Ruby', zh: '💎 烈焰红宝石' },
  20: { ru: '🧪 Среднее зелье ×2', en: '🧪 Greater Potion ×2', zh: '🧪 中级药水 ×2' },
  21: { ru: '💀 Свиток Некромантии', en: '💀 Necro Scroll', zh: '💀 死灵卷轴' },
  22: { ru: '🃏 Карта Арканы', en: '🃏 Arcane Card', zh: '🃏 奥术卡牌' },
  23: { ru: '💛 Топаз Молний', en: '💛 Storm Topaz', zh: '💛 雷电黄玉' },
  24: { ru: '🟡 Сера ×2', en: '🟡 Sulfur ×2', zh: '🟡 硫磺粉 ×2' },
  25: { ru: '🔑 Золотой ключ ×2', en: '🔑 Golden Key ×2', zh: '🔑 黄金钥匙 ×2' },
  26: { ru: '🧪 Великое зелье ×2', en: '🧪 Supreme Potion ×2', zh: '🧪 特级药水 ×2' },
  27: { ru: '💎 Магический кристалл ×2', en: '💎 Arcane Crystal ×2', zh: '💎 魔法水晶 ×2' },
  28: { ru: '📜 Свиток богатства ×3', en: '📜 Wealth Scroll ×3', zh: '📜 财富卷轴 ×3' },
  29: { ru: '🔥 Набор 3 свитков', en: '🔥 3-Scroll Bundle', zh: '🔥 三系卷轴礼盒' },
  30: { ru: '🏆 Легендарный сундук', en: '🏆 Legendary Chest', zh: '🏆 传奇宝箱' },
  31: { ru: '👑 Триумф Вечности', en: '👑 Eternal Triumph', zh: '👑 永恒凯旋' }
};

export function getMonthlyRewardItem(day: number, lang?: GameLanguage): string {
  return pick(MONTHLY_ITEMS[day], lang) || '';
}

const ACHIEVEMENT_MAP: Record<string, Triplet<{ name: string; desc: string }>> = {
  first_blood: {
    ru: { name: 'Первая кровь', desc: 'Одержи первую победу в дуэли' },
    en: { name: 'First Blood', desc: 'Win your very first duel' },
    zh: { name: '第一滴血', desc: '赢得你的首场决斗胜利' }
  },
  warrior: {
    ru: { name: 'Опытный Воин', desc: 'Одержи 5 побед на аренах' },
    en: { name: 'Seasoned Battlemage', desc: 'Win 5 arena battles' },
    zh: { name: '老练战法师', desc: '在竞技场赢得 5 场胜利' }
  },
  champion: {
    ru: { name: 'Чемпион Магии', desc: 'Одержи 10 побед над магами' },
    en: { name: 'Champion of Magic', desc: 'Win 10 battles' },
    zh: { name: '魔法冠军', desc: '赢得 10 场对决胜利' }
  },
  archmage: {
    ru: { name: 'Великий Архимаг', desc: 'Одержи 20 побед' },
    en: { name: 'Grand Archmage', desc: 'Win 20 battles' },
    zh: { name: '伟大法圣', desc: '赢得 20 场胜利' }
  },
  legend: {
    ru: { name: 'Абсолютная Легенда', desc: 'Стань ЛЕГЕНДОЙ (35+ побед)' },
    en: { name: 'Absolute Legend', desc: 'Reach 35+ total wins' },
    zh: { name: '无双传奇', desc: '达到传奇境界（35+ 胜场）' }
  },
  rich: {
    ru: { name: 'Богатей Анталора', desc: 'Накопи 500 золотых монет' },
    en: { name: 'Wealth of Antaloor', desc: 'Collect 500 gold coins' },
    zh: { name: '安塔洛尔富豪', desc: '积累 500 枚金币' }
  },
  veryrich: {
    ru: { name: 'Королевская Казна', desc: 'Накопи 2500 монет' },
    en: { name: 'Royal Treasury', desc: 'Collect 2,500 gold coins' },
    zh: { name: '皇家金库', desc: '积累 2,500 枚金币' }
  },
  fire_master: {
    ru: { name: 'Владыка Всех Стихий', desc: 'Открой все 6 стихийных школ' },
    en: { name: 'Master of All Elements', desc: 'Unlock all 6 spell schools' },
    zh: { name: '全元素主宰', desc: '解锁全部 6 大元素法术' }
  },
  collector: {
    ru: { name: 'Зверинец Мага', desc: 'Собери всех 5 боевых питомцев' },
    en: { name: 'Mage Menagerie', desc: 'Collect all 5 battle familiars' },
    zh: { name: '魔宠收藏家', desc: '集齐全部 5 只战斗魔宠' }
  },
  armed: {
    ru: { name: 'Боевое Одеяние', desc: 'Надень все элементы брони ур.1+' },
    en: { name: 'Battle Vestments', desc: 'Equip all 4 armor pieces Lv.1+' },
    zh: { name: '全套战袍', desc: '装备全部 4 件 1 级以上护甲饰品' }
  },
  streak3: {
    ru: { name: 'В огне сражений', desc: 'Серия из 3 побед подряд' },
    en: { name: 'Forged in Fire', desc: 'Reach a 3-win streak' },
    zh: { name: '战火淬炼', desc: '达成 3 连胜' }
  },
  streak5: {
    ru: { name: 'Неудержимый', desc: 'Серия из 5 побед подряд' },
    en: { name: 'Unstoppable', desc: 'Reach a 5-win streak' },
    zh: { name: '势不可挡', desc: '达成 5 连胜' }
  },
  streak10: {
    ru: { name: 'Покоритель 20 Миров', desc: 'Серия из 10 побед подряд' },
    en: { name: 'Conqueror of Realms', desc: 'Reach a 10-win streak' },
    zh: { name: '二十界征服者', desc: '达成 10 连胜' }
  },
  five_star: {
    ru: { name: 'Звёздный жезл', desc: 'Прокачай посох ур.5 до максимума' },
    en: { name: 'Starforged Scepter', desc: 'Max out Lv.5 Wand mastery' },
    zh: { name: '星辰法杖', desc: '将 5 级法杖星级升至满级' }
  },
  shopper: {
    ru: { name: 'Магический Гардероб', desc: 'Купи 3 уникальных скина мага' },
    en: { name: 'Arcane Wardrobe', desc: 'Unlock 3 unique wizard robes' },
    zh: { name: '奥术衣橱', desc: '解锁 3 套独特法师法袍' }
  },
  tome_collector: {
    ru: { name: 'Хранитель Знаний', desc: 'Изучи хотя бы один Древний Гримуар' },
    en: { name: 'Keeper of Lore', desc: 'Study at least one Ancient Grimoire' },
    zh: { name: '秘典守护者', desc: '研习任意一本远古魔典' }
  },
  explorer: {
    ru: { name: 'Путешественник Миров', desc: 'Открой 10 разных локаций' },
    en: { name: 'World Traveler', desc: 'Unlock 10 different arenas' },
    zh: { name: '万界旅者', desc: '解锁 10 座不同竞技场' }
  }
};

export function getAchievementInfo(id: string, lang?: GameLanguage): { name: string; desc: string } {
  return pick(ACHIEVEMENT_MAP[id], lang) || { name: id, desc: '' };
}

const LOCATION_INFO: Record<number, Triplet<{ name: string; region: string }>> = {
  0: {
    ru: { name: 'Забытые руины Нордмара', region: 'Нордмар (Gothic 3)' },
    en: { name: 'Forgotten Ruins of Nordmar', region: 'Nordmar (Gothic 3)' },
    zh: { name: '诺德玛遗忘废墟', region: '诺德玛（哥特王朝 3）' }
  },
  1: {
    ru: { name: 'Долина Рудников и Барьер', region: 'Колония (Gothic 1 & 2)' },
    en: { name: 'Valley of Mines & Barrier', region: 'The Colony (Gothic 1 & 2)' },
    zh: { name: '矿谷与魔法结界', region: '殖民地（哥特王朝 1 & 2）' }
  },
  2: {
    ru: { name: 'Башня Некроманта Ксардаса', region: 'Мрачная Цитадель' },
    en: { name: 'Tower of Xardas the Necromancer', region: 'Grim Citadel' },
    zh: { name: '死灵法师萨达斯之塔', region: '阴森堡垒' }
  },
  3: {
    ru: { name: 'Монастырь Огня Инноса', region: 'Святилище Света (Gothic)' },
    en: { name: 'Fire Monastery of Innos', region: 'Sanctuary of Light (Gothic)' },
    zh: { name: '伊诺斯圣火修道院', region: '圣光圣殿（哥特王朝）' }
  },
  4: {
    ru: { name: 'Болота Забытого Яркендара', region: 'Древний каньон (Gothic 2 NOTR)' },
    en: { name: 'Swamps of Lost Jharkendar', region: 'Ancient Canyon (Gothic 2 NOTR)' },
    zh: { name: '失落亚尔肯达尔沼泽', region: '远古峡谷（哥特王朝 2）' }
  },
  5: {
    ru: { name: 'Золотые Дюны Варанта', region: 'Великая Пустыня (Gothic 3)' },
    en: { name: 'Golden Dunes of Varant', region: 'Great Desert (Gothic 3)' },
    zh: { name: '瓦兰特黄金沙丘', region: '大沙漠（哥特王朝 3）' }
  },
  6: {
    ru: { name: 'Дремучий Лес Анталора', region: 'Сердце Земель (Two Worlds)' },
    en: { name: 'Deepwoods of Antaloor', region: 'Heartlands (Two Worlds)' },
    zh: { name: '安塔洛尔幽暗密林', region: '大陆腹地（两个世界）' }
  },
  7: {
    ru: { name: 'Остров Око Альсора', region: 'Побережье Пиратов (Two Worlds 2)' },
    en: { name: 'Alsorna Island Sanctum', region: 'Pirate Coast (Two Worlds 2)' },
    zh: { name: '阿尔索纳之眼岛', region: '海盗海岸（两个世界 2）' }
  },
  8: {
    ru: { name: 'Гильдия Магов Каталона', region: 'Столица Анталора' },
    en: { name: 'Mages Guild of Cathalon', region: 'Capital of Antaloor' },
    zh: { name: '卡塔隆法师公会', region: '安塔洛尔王都' }
  },
  9: {
    ru: { name: 'Озеро Бауэрстоун', region: 'Альбион (Fable)' },
    en: { name: 'Bowerstone Lake', region: 'Albion (Fable)' },
    zh: { name: '鲍尔斯通湖畔', region: '阿尔比恩（神鬼寓言）' }
  },
  10: {
    ru: { name: 'Ведьмины Топи Вудгроува', region: 'Гильдия Героев (Fable)' },
    en: { name: 'Witchwood Marshes', region: 'Heroes Guild (Fable)' },
    zh: { name: '巫木林沼泽', region: '英雄公会（神鬼寓言）' }
  },
  11: {
    ru: { name: 'Некрополь Древних Личей', region: 'Захоронения Королей' },
    en: { name: 'Necropolis of Ancient Liches', region: 'Tombs of Kings' },
    zh: { name: '太古巫妖墓园', region: '王者陵寝' }
  },
  12: {
    ru: { name: 'Вулканическая Кальдера Горгот', region: 'Сердце Пламени' },
    en: { name: 'Volcanic Caldera of Gorgoth', region: 'Heart of Flame' },
    zh: { name: '戈尔戈斯火山口', region: '烈焰之心' }
  },
  13: {
    ru: { name: 'Небесная Цитадель Архимагов', region: 'Парящие Острова' },
    en: { name: 'Sky Citadel of Archmages', region: 'Floating Isles' },
    zh: { name: '大法师天穹城堡', region: '浮空群岛' }
  },
  14: {
    ru: { name: 'Пещеры Кристаллов Маны', region: 'Глубинные Недра' },
    en: { name: 'Caverns of Mana Crystals', region: 'Deep Underdark' },
    zh: { name: '法力水晶洞窟', region: '幽深地底' }
  },
  15: {
    ru: { name: 'Древний Дольмен Рун', region: 'Круг Силы Друидов' },
    en: { name: 'Ancient Dolmen of Runes', region: 'Druid Circle of Power' },
    zh: { name: '远古符文石棚', region: '德鲁伊力量圣环' }
  },
  16: {
    ru: { name: 'Ледяной Пик Титана', region: 'Вечная Мерзлота' },
    en: { name: 'Frost Peak of the Titan', region: 'Permafrost' },
    zh: { name: '泰坦凛冬绝峰', region: '永冻冰原' }
  },
  17: {
    ru: { name: 'Бухта Забытых Кораблей', region: 'Остров Черепа' },
    en: { name: 'Cove of Forgotten Ships', region: 'Skull Island' },
    zh: { name: '沉船遗港', region: '骷髅岛' }
  },
  18: {
    ru: { name: 'Астральный Разлом Бездны', region: 'Межмировое Пространство' },
    en: { name: 'Astral Rift of the Abyss', region: 'Between Worlds' },
    zh: { name: '深渊星界裂隙', region: '位面夹缝' }
  },
  19: {
    ru: { name: 'Трон Вечного Владыки', region: 'Зал Богов Магии' },
    en: { name: 'Throne of the Eternal Overlord', region: 'Hall of Arcane Gods' },
    zh: { name: '永恒主宰王座', region: '众法之神殿堂' }
  }
};

export function getLocationInfo(id: number, lang?: GameLanguage): { name: string; region: string } {
  return pick(LOCATION_INFO[id], lang) || LOCATION_INFO[0].ru;
}

const TIME_OF_DAY_LABELS: Record<string, Triplet<string>> = {
  morning: { ru: '🌅 Утро', en: '🌅 Dawn', zh: '🌅 清晨' },
  day: { ru: '☀️ День', en: '☀️ Day', zh: '☀️ 白昼' },
  evening: { ru: '🌇 Закат', en: '🌇 Dusk', zh: '🌇 黄昏' },
  night: { ru: '🌙 Ночь', en: '🌙 Night', zh: '🌙 深夜' }
};

export function getTimeOfDayLabel(key: string, lang?: GameLanguage): string {
  return pick(TIME_OF_DAY_LABELS[key], lang) || key;
}

const SEASON_LABELS: Record<string, Triplet<string>> = {
  spring: { ru: '🌸 Весна', en: '🌸 Spring', zh: '🌸 春季' },
  summer: { ru: '☀️ Лето', en: '☀️ Summer', zh: '☀️ 夏季' },
  autumn: { ru: '🍂 Осень', en: '🍂 Autumn', zh: '🍂 秋季' },
  winter: { ru: '❄️ Зима', en: '❄️ Winter', zh: '❄️ 冬季' }
};

export function getSeasonLabel(key: string, lang?: GameLanguage): string {
  return pick(SEASON_LABELS[key], lang) || key;
}

const BAG_CATEGORY_LABELS: Record<string, Triplet<string>> = {
  herbs: { ru: '🌿 Травы', en: '🌿 Herbs', zh: '🌿 草药' },
  potions: { ru: '🧪 Зелья', en: '🧪 Potions', zh: '🧪 药水' },
  wands: { ru: '🪄 Посохи', en: '🪄 Wands', zh: '🪄 法杖' },
  cards: { ru: '🃏 Карточки', en: '🃏 Cards', zh: '🃏 秘卡' },
  misc: { ru: '💎 Разное', en: '💎 Misc', zh: '💎 珍宝' },
  scrolls: { ru: '📜 Свитки', en: '📜 Scrolls', zh: '📜 卷轴' }
};

export function getBagCategoryLabel(catKey: string, lang?: GameLanguage): string {
  return pick(BAG_CATEGORY_LABELS[catKey], lang) || catKey;
}

const BAG_ITEMS_INFO: Record<string, Triplet<{ name: string; desc: string }>> = {
  'herbs:lavender': {
    ru: { name: 'Лаванда', desc: 'Целебная трава. Восстанавливает +15 HP.' },
    en: { name: 'Lavender', desc: 'Healing herb. Restores +15 HP.' },
    zh: { name: '薰衣草', desc: '治疗草药。恢复 +15 生命值。' }
  },
  'herbs:frostroot': {
    ru: { name: 'Северный корень', desc: 'Восстанавливает +25 маны.' },
    en: { name: 'Frostroot', desc: 'Restores +25 mana.' },
    zh: { name: '北境寒根', desc: '恢复 +25 法力值。' }
  },
  'herbs:adder': {
    ru: { name: 'Змеиный корень', desc: 'Очищает тело от любого яда.' },
    en: { name: 'Adder Root', desc: 'Cleanses all active poison.' },
    zh: { name: '蛇根草', desc: '清除体内一切剧毒状态。' }
  },
  'herbs:gooseLiver': {
    ru: { name: 'Гусиная печень', desc: 'Сытный ингредиент. Восстанавливает +50 HP.' },
    en: { name: 'Roast Goose Liver', desc: 'Hearty dish. Restores +50 HP.' },
    zh: { name: '烤鹅肝', desc: '美味珍馐。恢复 +50 生命值。' }
  },
  'herbs:sulfur': {
    ru: { name: 'Сера', desc: 'Алхимический реагент для усиления урона огня.' },
    en: { name: 'Sulfur', desc: 'Alchemical reagent that boosts Fire damage (+25% for 15s).' },
    zh: { name: '硫磺粉', desc: '炼金催化剂，使火焰伤害提升 25%（15 秒）。' }
  },
  'herbs:ruby': {
    ru: { name: 'Рубин', desc: 'Драгоценный камень. Постоянно усиливает урон школы Огня на +5%.' },
    en: { name: 'Ruby', desc: 'Precious gem. Permanently increases Fire spell damage by +5%.' },
    zh: { name: '红宝石', desc: '珍稀宝石。永久提升火焰法术伤害 +5%。' }
  },
  'herbs:topaz': {
    ru: { name: 'Топаз', desc: 'Грозовой самоцвет. Постоянно усиливает урон школы Молний на +5%.' },
    en: { name: 'Topaz', desc: 'Storm gem. Permanently increases Lightning spell damage by +5%.' },
    zh: { name: '黄玉', desc: '雷霆宝石。永久提升闪电法术伤害 +5%。' }
  },
  'potions:heal1': {
    ru: { name: 'Малое зелье', desc: 'Мгновенно восстанавливает +25 HP. Горячая клавиша: 1.' },
    en: { name: 'Minor Potion', desc: 'Instantly restores +25 HP (+HoT). Hotkey: 1.' },
    zh: { name: '初级药水', desc: '立即恢复 +25 生命值并持续回复。快捷键：1。' }
  },
  'potions:heal2': {
    ru: { name: 'Среднее зелье', desc: 'Мгновенно восстанавливает +50 HP. Горячая клавиша: 2.' },
    en: { name: 'Greater Potion', desc: 'Instantly restores +50 HP (+HoT). Hotkey: 2.' },
    zh: { name: '中级药水', desc: '立即恢复 +50 生命值并持续回复。快捷键：2。' }
  },
  'potions:heal3': {
    ru: { name: 'Великое зелье', desc: 'Мгновенно восстанавливает +100 HP. Горячая клавиша: 3.' },
    en: { name: 'Supreme Potion', desc: 'Instantly restores +100 HP (+HoT). Hotkey: 3.' },
    zh: { name: '特级药水', desc: '立即恢复 +100 生命值并持续回复。快捷键：3。' }
  },
  'wands:1': {
    ru: { name: 'Дубовая палочка', desc: '1 снаряд, базовый урон 9. Подходит для начинающих.' },
    en: { name: 'Oak Wand', desc: '1 projectile, base damage 9. Ideal for novices.' },
    zh: { name: '橡木法杖', desc: '1 枚法球，基础伤害 9。适合初学者。' }
  },
  'wands:2': {
    ru: { name: 'Ивовый жезл', desc: '2 снаряда веером, базовый урон 13.' },
    en: { name: 'Willow Rod', desc: '2 spread projectiles, base damage 13.' },
    zh: { name: '柳木魔杖', desc: '2 枚扇形法球，基础伤害 13。' }
  },
  'wands:3': {
    ru: { name: 'Хрустальный посох', desc: '3 снаряда, базовый урон 17. Высокая кучность.' },
    en: { name: 'Crystal Staff', desc: '3 projectiles, base damage 17. Tight spread.' },
    zh: { name: '水晶法杖', desc: '3 枚法球，基础伤害 17。弹道集中。' }
  },
  'wands:4': {
    ru: { name: 'Посох Феникса', desc: '4 снаряда, базовый урон 22. Смертоносный залп.' },
    en: { name: 'Phoenix Staff', desc: '4 projectiles, base damage 22. Devastating salvo.' },
    zh: { name: '凤凰圣杖', desc: '4 枚法球，基础伤害 22。毁灭齐射。' }
  },
  'wands:5': {
    ru: { name: 'Жезл Вечности', desc: '5 снарядов, базовый урон 28. Легендарная мощь.' },
    en: { name: 'Scepter of Eternity', desc: '5 projectiles, base damage 28. Legendary power.' },
    zh: { name: '永恒权杖', desc: '5 枚法球，基础伤害 28。传奇神威。' }
  },
  'cards:fire': {
    ru: { name: 'Карта: Огонь', desc: 'Изучает или усиливает школу Огня.' },
    en: { name: 'Card: Fire', desc: 'Unlocks or empowers the Fire school.' },
    zh: { name: '卡牌：火焰', desc: '研习或强化火焰魔法学派。' }
  },
  'cards:ice': {
    ru: { name: 'Карта: Лёд', desc: 'Изучает школу Льда (замедление врагов).' },
    en: { name: 'Card: Ice', desc: 'Unlocks the Frost school (chills enemies).' },
    zh: { name: '卡牌：寒冰', desc: '研习寒冰魔法学派（减速敌人）。' }
  },
  'cards:lightning': {
    ru: { name: 'Карта: Молния', desc: 'Изучает школу Молний (сверхбыстрый разряд).' },
    en: { name: 'Card: Lightning', desc: 'Unlocks the Storm school (high-velocity bolts).' },
    zh: { name: '卡牌：闪电', desc: '研习闪电魔法学派（超高速雷击）。' }
  },
  'cards:wind': {
    ru: { name: 'Карта: Ветер', desc: 'Изучает школу Ветра (отбрасывает соперника).' },
    en: { name: 'Card: Wind', desc: 'Unlocks the Wind school (knocks back foes).' },
    zh: { name: '卡牌：狂风', desc: '研习狂风魔法学派（击退对手）。' }
  },
  'cards:poison': {
    ru: { name: 'Карта: Яд', desc: 'Изучает школу Яда (наносит периодический урон).' },
    en: { name: 'Card: Poison', desc: 'Unlocks the Poison school (damage over time).' },
    zh: { name: '卡牌：剧毒', desc: '研习剧毒魔法学派（持续中毒伤害）。' }
  },
  'cards:arcane': {
    ru: { name: 'Карта: Аркана', desc: 'Изучает школу Арканы (пробивает препятствия).' },
    en: { name: 'Card: Arcane', desc: 'Unlocks the Arcane school (pierces targets).' },
    zh: { name: '卡牌：奥术', desc: '研习奥术魔法学派（穿透障碍与目标）。' }
  },
  'misc:gem': {
    ru: { name: 'Магический кристалл', desc: 'Постоянно увеличивает максимальный запас маны на +10.' },
    en: { name: 'Arcane Crystal', desc: 'Permanently increases Max Mana by +10.' },
    zh: { name: '魔法水晶', desc: '永久提升最大法力值 +10。' }
  },
  'misc:scroll': {
    ru: { name: 'Свиток богатства', desc: 'Древний свиток алхимии. Дарует +50 золотых монет.' },
    en: { name: 'Scroll of Wealth', desc: 'Ancient alchemical scroll. Grants +50 gold coins.' },
    zh: { name: '财富卷轴', desc: '远古炼金卷轴。获得 +50 金币。' }
  },
  'misc:key': {
    ru: { name: 'Золотой ключ', desc: 'Открывает редкие рунические сундуки на арене.' },
    en: { name: 'Golden Key', desc: 'Opens rare runic chests (+45 coins & rare herb).' },
    zh: { name: '黄金钥匙', desc: '开启稀有符文宝箱（+45 金币与稀有草药）。' }
  },
  'scrolls:fire': {
    ru: { name: 'Свиток Огня', desc: 'Магия Огня из Алтарного Гримуара. Вызывает огненный взрыв и веер пламени.' },
    en: { name: 'Scroll of Fire', desc: 'Fire spell from the Altar Grimoire. Triggers a flame blast & fireball fan.' },
    zh: { name: '火焰卷轴', desc: '来自祭坛魔典的火焰秘法，触发烈焰爆破与扇形火球。' }
  },
  'scrolls:lightning': {
    ru: { name: 'Свиток Молнии', desc: 'Магия Молнии из Алтарного Гримуара. Разит врагов грозой и даёт +35 маны.' },
    en: { name: 'Scroll of Lightning', desc: 'Storm spell from the Altar Grimoire. Shocks enemies & grants +35 mana.' },
    zh: { name: '闪电卷轴', desc: '来自祭坛魔典的雷霆秘法，电击敌人并恢复 +35 法力。' }
  },
  'scrolls:necromancy': {
    ru: { name: 'Свиток Некромантии', desc: 'Магия Некромантии из Алтарного Гримуара. Похищает жизнь врагов (+28 HP) и призывает духа.' },
    en: { name: 'Scroll of Necromancy', desc: 'Necromancy spell from the Altar Grimoire. Drains life (+28 HP) & summons a spirit.' },
    zh: { name: '死灵卷轴', desc: '来自祭坛魔典的死灵秘法，吸取生命（+28 HP）并召唤幽魂。' }
  }
};

export function getBagItemInfo(catKey: string, itemId: string, lang?: GameLanguage): { name: string; desc: string } {
  return pick(BAG_ITEMS_INFO[`${catKey}:${itemId}`], lang) || { name: itemId, desc: '' };
}

const SKYRIM_SCHOOL_INFO: Record<string, Triplet<{ name: string; englishName: string; desc: string }>> = {
  destruction: {
    ru: {
      name: 'Разрушение',
      englishName: 'Destruction',
      desc: 'Искусство подчинения огня, льда и молний. Увеличивает смертоносный урон всех боевых стихий.'
    },
    en: {
      name: 'Destruction',
      englishName: 'Elemental',
      desc: 'Mastery over fire, frost, and storm. Increases the lethal power of all combat elements.'
    },
    zh: {
      name: '毁灭系',
      englishName: 'Destruction',
      desc: '驾驭火焰、寒冰与雷电的艺术，提升所有战斗法术的致命伤害。'
    }
  },
  restoration: {
    ru: {
      name: 'Восстановление',
      englishName: 'Restoration',
      desc: 'Управление жизненной силой, защитными оберегами и очищением от ядов.'
    },
    en: {
      name: 'Restoration',
      englishName: 'Vitality',
      desc: 'Command over life force, protective wards, and cleansing remedies.'
    },
    zh: {
      name: '恢复系',
      englishName: 'Restoration',
      desc: '掌控生命源泉、魔法防护结界以及净化毒素的秘术。'
    }
  },
  alteration: {
    ru: {
      name: 'Изменение',
      englishName: 'Alteration',
      desc: 'Искажение физических законов природы: каменная плоть, поглощение заклинаний и ускорение.'
    },
    en: {
      name: 'Alteration',
      englishName: 'Arcane Ward',
      desc: 'Bending physical laws: stoneflesh armor, spell absorption, and swift agility.'
    },
    zh: {
      name: '变化系',
      englishName: 'Alteration',
      desc: '扭曲物理法则：石化皮肤护甲、法术吸收与极速身法。'
    }
  },
  conjuration: {
    ru: {
      name: 'Колдовство',
      englishName: 'Conjuration',
      desc: 'Призыв потусторонних сущностей, захват душ и связь с мистическими фамильярами.'
    },
    en: {
      name: 'Conjuration',
      englishName: 'Summoning',
      desc: 'Summoning otherworldly entities, soul siphoning, and bonding with battle familiars.'
    },
    zh: {
      name: '召唤系',
      englishName: 'Conjuration',
      desc: '召唤异界灵体、灵魂汲取以及与战斗魔宠建立神秘契约。'
    }
  }
};

export function getSkyrimSchoolInfo(schoolKey: string, lang?: GameLanguage) {
  return pick(SKYRIM_SCHOOL_INFO[schoolKey], lang) || SKYRIM_SCHOOL_INFO.destruction.ru;
}

const SKYRIM_PERK_INFO: Record<string, Triplet<{ name: string; desc: string }>> = {
  destr_novice: {
    ru: { name: 'Новичок разрушения', desc: 'Заклинания разрушения расходуют на 25% меньше маны.' },
    en: { name: 'Novice Destruction', desc: 'Destruction spells cost 25% less mana.' },
    zh: { name: '毁灭学徒', desc: '毁灭系法术法力消耗降低 25%。' }
  },
  destr_dual_cast: {
    ru: { name: 'Двойной каст', desc: 'Каст с двух рук усиливает мощь и радиус заклинаний на +35%.' },
    en: { name: 'Dual Casting', desc: 'Dual-hand casting boosts spell damage and radius by +35%.' },
    zh: { name: '双手施法', desc: '双手施法使法术威力与范围额外提升 +35%。' }
  },
  destr_fire_mastery: {
    ru: { name: 'Усиленное пламя', desc: 'Огненные заклинания наносят на +30% больше урона и поджигают врага.' },
    en: { name: 'Augmented Flames', desc: 'Fire spells deal +30% more damage and ignite targets.' },
    zh: { name: '烈焰强化', desc: '火焰法术伤害额外 +30% 并点燃敌人。' }
  },
  destr_impact: {
    ru: { name: 'Ударная волна', desc: 'Двойной каст оглушает и сбивает противника с равновесия.' },
    en: { name: 'Impact', desc: 'Dual-cast spells stagger and stun opponents.' },
    zh: { name: '冲击波', desc: '双手施法可震晕敌人并使其失去平衡。' }
  },
  destr_frost_freeze: {
    ru: { name: 'Глубокая заморозка', desc: 'Магия льда замедляет цель на 50% и наносит дополнительный урон.' },
    en: { name: 'Deep Freeze', desc: 'Frost magic slows enemies by +50% and deals bonus damage.' },
    zh: { name: '深度冻结', desc: '寒冰魔法使目标减速增强 50% 并造成额外伤害。' }
  },
  destr_disintegrate: {
    ru: { name: 'Дезинтеграция', desc: 'Молнии мгновенно расщепляют цель с HP ниже 20% в пепел.' },
    en: { name: 'Disintegrate', desc: 'Lightning spells instantly disintegrate enemies below 20% HP.' },
    zh: { name: '雷电瓦解', desc: '闪电法术将立即秒杀生命值低于 20% 的敌人。' }
  },
  destr_master: {
    ru: { name: 'Мастер Армагеддона', desc: 'Абсолютная мощь: все стихийные заклинания наносят +60% урона, ульта заряжается в 2 раза быстрее.' },
    en: { name: 'Master of Armageddon', desc: 'Ultimate power: all elemental spells deal +60% DMG and charge Ultimate 2× faster.' },
    zh: { name: '末日宗师', desc: '究极力量：所有元素法术伤害 +60%，终极技充能速度翻倍。' }
  },
  resto_novice: {
    ru: { name: 'Новичок восстановления', desc: 'Эликсиры и исцеление восстанавливают на +30% больше здоровья.' },
    en: { name: 'Novice Restoration', desc: 'Potions and healing restore +30% more HP.' },
    zh: { name: '恢复学徒', desc: '药水与治疗法术的生命恢复效果提升 +30%。' }
  },
  resto_ward_absorb: {
    ru: { name: 'Поглощающий оберег', desc: 'Блок щитом поглощает 40% вражеского урона и восполняет вашу ману.' },
    en: { name: 'Ward Absorb', desc: 'Blocking absorbs 40% of enemy spell damage and restores your mana.' },
    zh: { name: '吸收结界', desc: '护盾格挡吸收 40% 敌方伤害并将其转化为你的法力。' }
  },
  resto_regeneration: {
    ru: { name: 'Регенерация', desc: 'Постоянное самоисцеление: восстанавливает +2 HP в секунду в бою.' },
    en: { name: 'Regeneration', desc: 'Passive self-healing: restores +2 HP per second during combat.' },
    zh: { name: '生命再生', desc: '战斗中每秒持续自动回复 +2 生命值。' }
  },
  resto_respite: {
    ru: { name: 'Передышка', desc: 'Лечение мгновенно сбрасывает время перезарядки рывка и восстанавливает выносливость.' },
    en: { name: 'Respite', desc: 'Healing immediately resets dash cooldown and restores stamina.' },
    zh: { name: '喘息重振', desc: '使用治疗时立刻重置冲刺冷却并恢复体力。' }
  },
  resto_necromage: {
    ru: { name: 'Некромаг', desc: 'Все ваши заклинания наносят на +35% больше урона нежити и демонам.' },
    en: { name: 'Necromage', desc: 'All your spells deal +35% bonus damage to undead and demonic foes.' },
    zh: { name: '死灵克星', desc: '所有法术对亡灵与恶魔敌人造成的伤害提升 +35%。' }
  },
  resto_cheat_death: {
    ru: { name: 'Обман смерти', desc: 'Раз в битву при падении здоровья до 0 мгновенно восстанавливает 60% HP.' },
    en: { name: 'Avoid Death', desc: 'Once per battle, falling to 0 HP instantly restores 60% HP.' },
    zh: { name: '欺骗死神', desc: '每场战斗限一次：生命归零时立即恢复 60% 生命值。' }
  },
  alt_novice: {
    ru: { name: 'Новичок изменения', desc: 'Снижает перезарядку рывка на 20% и усиливает оберег щита на +15%.' },
    en: { name: 'Novice Alteration', desc: 'Reduces dash cooldown by 20% and strengthens shield ward by +15%.' },
    zh: { name: '变化学徒', desc: '冲刺冷却缩短 20%，护盾吸收强度提升 +15%。' }
  },
  alt_stoneflesh: {
    ru: { name: 'Каменная плоть', desc: 'Пассивная сопротивляемость: весь входящий урон снижен на 15%.' },
    en: { name: 'Stoneflesh', desc: 'Passive armor: reduces all incoming damage by 15%.' },
    zh: { name: '石肤术', desc: '被动护甲：受到的所有伤害降低 15%。' }
  },
  alt_magic_resist: {
    ru: { name: 'Сопротивление магии', desc: 'Поглощает 20% урона от огня, холода и электричества.' },
    en: { name: 'Magic Resistance', desc: 'Reduces incoming damage by an additional 20%.' },
    zh: { name: '魔法抗性', desc: '额外吸收 20% 来自火焰、冰霜与雷电的伤害。' }
  },
  alt_wind_stride: {
    ru: { name: 'Поступь ветра', desc: 'Скорость перемещения увеличена на 20%, дальность рывка на +35%.' },
    en: { name: 'Wind Stride', desc: 'Movement speed increased by 20% and dash distance by +35%.' },
    zh: { name: '疾风步', desc: '移动速度提升 20%，冲刺距离增加 +35%。' }
  },
  alt_atronach: {
    ru: { name: 'Атронах', desc: '30% шанс полностью нейтрализовать вражеское заклинание и превратить его в ману.' },
    en: { name: 'Atronach', desc: '30% chance to completely absorb an incoming spell and turn it into mana.' },
    zh: { name: '元素圣盾', desc: '有 30% 概率完全免疫敌方法术并将其转化为你的法力。' }
  },
  conj_novice: {
    ru: { name: 'Новичок колдовства', desc: 'Призванные питомцы наносят на 35% больше урона.' },
    en: { name: 'Novice Conjuration', desc: 'Summoned familiars deal +35% more damage.' },
    zh: { name: '召唤学徒', desc: '召唤出的魔宠伤害提升 +35%。' }
  },
  conj_soul_stealer: {
    ru: { name: 'Пожиратель душ', desc: 'Каждое попадание по врагу восполняет +4 единицы маны.' },
    en: { name: 'Soul Siphon', desc: 'Every hit on an enemy restores +4 Mana.' },
    zh: { name: '灵魂虹吸', desc: '每次命中敌人恢复 +4 法力值。' }
  },
  conj_elemental_potency: {
    ru: { name: 'Стихийная мощь', desc: 'Фамильяры получают ауру горения, наносящую периодический урон вокруг.' },
    en: { name: 'Elemental Potency', desc: 'Familiars gain a burning aura dealing periodic damage.' },
    zh: { name: '元素潜能', desc: '魔宠获得灼烧光环，对周围敌人造成持续伤害。' }
  },
  conj_dark_souls: {
    ru: { name: 'Темный резонанс', desc: 'При критическом ударе появляется фантомная вспышка, поражающая врага.' },
    en: { name: 'Dark Resonance', desc: 'Critical hits trigger a phantom flare striking the enemy.' },
    zh: { name: '暗影共鸣', desc: '暴击时触发幻影闪击，追加额外暗影伤害。' }
  },
  conj_twin_souls: {
    ru: { name: 'Парные души', desc: 'Мощь фамильяра удваивается, а при его атаках враг замедляется и теряет защиту.' },
    en: { name: 'Twin Souls', desc: 'Doubles familiar power; their attacks chill and weaken enemy defense.' },
    zh: { name: '双生灵魂', desc: '魔宠威力翻倍，其攻击可减速敌人并削弱防御。' }
  }
};

export function getSkyrimPerkInfo(perkId: string, lang?: GameLanguage): { name: string; desc: string } {
  return pick(SKYRIM_PERK_INFO[perkId], lang) || { name: perkId, desc: '' };
}

const QUEST_TEXTS: Record<string, Triplet<string>> = {
  win2: {
    ru: 'Победи 2 раза на любой арене',
    en: 'Win 2 battles in any arena',
    zh: '在任意竞技场赢得 2 次胜利'
  },
  dmg300: {
    ru: 'Нанеси 300 ед. магического урона',
    en: 'Deal 300 magical damage',
    zh: '造成 300 点魔法伤害'
  },
  cast25: {
    ru: 'Сотвори 25 заклинаний в бою',
    en: 'Cast 25 spells in battle',
    zh: '在战斗中施放 25 次法术'
  },
  loot5: {
    ru: 'Собери 5 рунических сундуков',
    en: 'Collect 5 runic chests',
    zh: '收集 5 个符文宝箱'
  },
  pet10: {
    ru: 'Атакуй питомцем 10 раз',
    en: 'Attack 10 times with your familiar',
    zh: '指挥魔宠攻击 10 次'
  },
  crit5: {
    ru: 'Нанеси 5 критических ударов',
    en: 'Land 5 critical strikes',
    zh: '打出 5 次暴击'
  }
};

export function getQuestText(id: string, fallbackText = '', lang?: GameLanguage): string {
  return pick(QUEST_TEXTS[id], lang) || fallbackText || id;
}

const SKELETON_LABELS: Record<SkeletonVariant, Triplet<string>> = {
  skeleton_guard: { ru: 'Костяной страж', en: 'Bone Sentinel', zh: '骸骨哨卫' },
  skeleton_berserker: { ru: 'Скелет-берсерк', en: 'Skeleton Berserker', zh: '狂战骷髅' },
  skeleton_crossbow: { ru: 'Скелет-арбалетчик', en: 'Skeleton Marksman', zh: '骷髅弩手' },
  skeleton_mage: { ru: 'Костяной маг', en: 'Bone Mage', zh: '骸骨法师' },
  skeleton_warrior: { ru: 'Костяной воин', en: 'Skeleton Warrior', zh: '骷髅战士' }
};

export function getSkeletonLabel(variant: SkeletonVariant, lang?: GameLanguage): string {
  return pick(SKELETON_LABELS[variant] || SKELETON_LABELS.skeleton_warrior, lang)!;
}

const SUMMON_PORTAL_NAMES: Record<number, Triplet<string>> = {
  0: { ru: 'Северо-западная ниша', en: 'Northwest Crypt Niche', zh: '西北墓室壁龛' },
  1: { ru: 'Юго-западная ниша', en: 'Southwest Crypt Niche', zh: '西南墓室壁龛' },
  2: { ru: 'Северо-восточная ниша', en: 'Northeast Crypt Niche', zh: '东北墓室壁龛' },
  3: { ru: 'Юго-восточная ниша', en: 'Southeast Crypt Niche', zh: '东南墓室壁龛' },
  4: { ru: 'Южный рунный портал', en: 'Southern Rune Portal', zh: '南部符文传送门' },
  5: { ru: 'Восточный рунный портал', en: 'Eastern Rune Portal', zh: '东部符文传送门' }
};

export function getSummonPortalName(id: number, lang?: GameLanguage): string {
  return pick(SUMMON_PORTAL_NAMES[id] || SUMMON_PORTAL_NAMES[0], lang)!;
}

