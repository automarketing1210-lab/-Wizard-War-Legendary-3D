export interface SkyrimPerk {
  id: string;
  name: string;
  school: 'destruction' | 'restoration' | 'alteration' | 'conjuration';
  reqLevel: number;
  desc: string;
  x: number; // 0..100 within constellation canvas
  y: number; // 0..100 within constellation canvas
  parents: string[];
}

export interface SkyrimSchoolDef {
  key: 'destruction' | 'restoration' | 'alteration' | 'conjuration';
  name: string;
  englishName: string;
  icon: string;
  color: string;
  bgGrad: string;
  desc: string;
  perks: SkyrimPerk[];
}

export const SKYRIM_SCHOOLS: Record<'destruction' | 'restoration' | 'alteration' | 'conjuration', SkyrimSchoolDef> = {
  destruction: {
    key: 'destruction',
    name: 'Разрушение',
    englishName: 'Destruction',
    icon: '🔥',
    color: '#f97316',
    bgGrad: 'from-orange-950/60 via-red-950/40 to-black',
    desc: 'Искусство подчинения огня, льда и молний. Увеличивает смертоносный урон всех боевых стихий.',
    perks: [
      {
        id: 'destr_novice',
        name: 'Новичок разрушения',
        school: 'destruction',
        reqLevel: 15,
        desc: 'Заклинания разрушения расходуют на 25% меньше маны.',
        x: 50,
        y: 85,
        parents: []
      },
      {
        id: 'destr_dual_cast',
        name: 'Двойной каст',
        school: 'destruction',
        reqLevel: 25,
        desc: 'Каст с двух рук усиливает мощь и радиус заклинаний на +35%.',
        x: 30,
        y: 65,
        parents: ['destr_novice']
      },
      {
        id: 'destr_fire_mastery',
        name: 'Усиленное пламя',
        school: 'destruction',
        reqLevel: 40,
        desc: 'Огненные заклинания наносят на +30% больше урона и поджигают врага.',
        x: 70,
        y: 65,
        parents: ['destr_novice']
      },
      {
        id: 'destr_impact',
        name: 'Ударная волна',
        school: 'destruction',
        reqLevel: 55,
        desc: 'Двойной каст оглушает и сбивает противника с равновесия.',
        x: 25,
        y: 40,
        parents: ['destr_dual_cast']
      },
      {
        id: 'destr_frost_freeze',
        name: 'Глубокая заморозка',
        school: 'destruction',
        reqLevel: 65,
        desc: 'Магия льда замедляет цель на 50% и наносит дополнительный урон.',
        x: 50,
        y: 45,
        parents: ['destr_fire_mastery']
      },
      {
        id: 'destr_disintegrate',
        name: 'Дезинтеграция',
        school: 'destruction',
        reqLevel: 80,
        desc: 'Молнии мгновенно расщепляют цель с HP ниже 20% в пепел.',
        x: 75,
        y: 35,
        parents: ['destr_fire_mastery']
      },
      {
        id: 'destr_master',
        name: 'Мастер Армагеддона',
        school: 'destruction',
        reqLevel: 100,
        desc: 'Абсолютная мощь: все стихийные заклинания наносят +60% урона, ульта заряжается в 2 раза быстрее.',
        x: 50,
        y: 15,
        parents: ['destr_impact', 'destr_frost_freeze', 'destr_disintegrate']
      }
    ]
  },
  restoration: {
    key: 'restoration',
    name: 'Восстановление',
    englishName: 'Restoration',
    icon: '✨',
    color: '#10b981',
    bgGrad: 'from-emerald-950/60 via-teal-950/40 to-black',
    desc: 'Управление жизненной силой, защитными оберегами и очищением от ядов.',
    perks: [
      {
        id: 'resto_novice',
        name: 'Новичок восстановления',
        school: 'restoration',
        reqLevel: 15,
        desc: 'Эликсиры и исцеление восстанавливают на +30% больше здоровья.',
        x: 50,
        y: 85,
        parents: []
      },
      {
        id: 'resto_ward_absorb',
        name: 'Поглощающий оберег',
        school: 'restoration',
        reqLevel: 30,
        desc: 'Блок щитом поглощает 40% вражеского урона и восполняет вашу ману.',
        x: 30,
        y: 60,
        parents: ['resto_novice']
      },
      {
        id: 'resto_regeneration',
        name: 'Регенерация',
        school: 'restoration',
        reqLevel: 45,
        desc: 'Постоянное самоисцеление: восстанавливает +2 HP в секунду в бою.',
        x: 70,
        y: 60,
        parents: ['resto_novice']
      },
      {
        id: 'resto_respite',
        name: 'Передышка',
        school: 'restoration',
        reqLevel: 60,
        desc: 'Лечение мгновенно сбрасывает время перезарядки рывка и восстанавливает выносливость.',
        x: 40,
        y: 38,
        parents: ['resto_ward_absorb']
      },
      {
        id: 'resto_necromage',
        name: 'Некромаг',
        school: 'restoration',
        reqLevel: 75,
        desc: 'Все ваши заклинания наносят на +35% больше урона нежити и демонам.',
        x: 65,
        y: 38,
        parents: ['resto_regeneration']
      },
      {
        id: 'resto_cheat_death',
        name: 'Обман смерти',
        school: 'restoration',
        reqLevel: 100,
        desc: 'Раз в битву при падении здоровья до 0 мгновенно восстанавливает 60% HP.',
        x: 50,
        y: 15,
        parents: ['resto_respite', 'resto_necromage']
      }
    ]
  },
  alteration: {
    key: 'alteration',
    name: 'Изменение',
    englishName: 'Alteration',
    icon: '🛡️',
    color: '#38bdf8',
    bgGrad: 'from-sky-950/60 via-blue-950/40 to-black',
    desc: 'Искажение физических законов природы: каменная плоть, поглощение заклинаний и ускорение.',
    perks: [
      {
        id: 'alt_novice',
        name: 'Новичок изменения',
        school: 'alteration',
        reqLevel: 15,
        desc: 'Снижает перезарядку рывка на 20% и усиливает оберег щита на +15%.',
        x: 50,
        y: 85,
        parents: []
      },
      {
        id: 'alt_stoneflesh',
        name: 'Каменная плоть',
        school: 'alteration',
        reqLevel: 30,
        desc: 'Пассивная сопротивляемость: весь входящий урон снижен на 15%.',
        x: 35,
        y: 60,
        parents: ['alt_novice']
      },
      {
        id: 'alt_magic_resist',
        name: 'Сопротивление магии',
        school: 'alteration',
        reqLevel: 50,
        desc: 'Поглощает 20% урона от огня, холода и электричества.',
        x: 65,
        y: 60,
        parents: ['alt_novice']
      },
      {
        id: 'alt_wind_stride',
        name: 'Поступь ветра',
        school: 'alteration',
        reqLevel: 70,
        desc: 'Скорость перемещения увеличена на 20%, дальность рывка на +35%.',
        x: 40,
        y: 35,
        parents: ['alt_stoneflesh']
      },
      {
        id: 'alt_atronach',
        name: 'Атронах',
        school: 'alteration',
        reqLevel: 100,
        desc: '30% шанс полностью нейтрализовать вражеское заклинание и превратить его в ману.',
        x: 50,
        y: 15,
        parents: ['alt_wind_stride', 'alt_magic_resist']
      }
    ]
  },
  conjuration: {
    key: 'conjuration',
    name: 'Колдовство',
    englishName: 'Conjuration',
    icon: '👁️',
    color: '#c084fc',
    bgGrad: 'from-purple-950/60 via-violet-950/40 to-black',
    desc: 'Призыв потусторонних сущностей, захват душ и связь с мистическими фамильярами.',
    perks: [
      {
        id: 'conj_novice',
        name: 'Новичок колдовства',
        school: 'conjuration',
        reqLevel: 15,
        desc: 'Призванные питомцы наносят на 35% больше урона.',
        x: 50,
        y: 85,
        parents: []
      },
      {
        id: 'conj_soul_stealer',
        name: 'Пожиратель душ',
        school: 'conjuration',
        reqLevel: 30,
        desc: 'Каждое попадание по врагу восполняет +4 единицы маны.',
        x: 30,
        y: 60,
        parents: ['conj_novice']
      },
      {
        id: 'conj_elemental_potency',
        name: 'Стихийная мощь',
        school: 'conjuration',
        reqLevel: 50,
        desc: 'Фамильяры получают ауру горения, наносящую периодический урон вокруг.',
        x: 70,
        y: 60,
        parents: ['conj_novice']
      },
      {
        id: 'conj_dark_souls',
        name: 'Темный резонанс',
        school: 'conjuration',
        reqLevel: 75,
        desc: 'При критическом ударе появляется фантомная вспышка, поражающая врага.',
        x: 45,
        y: 35,
        parents: ['conj_soul_stealer']
      },
      {
        id: 'conj_twin_souls',
        name: 'Парные души',
        school: 'conjuration',
        reqLevel: 100,
        desc: 'Мощь фамильяра удваивается, а при его атаках враг замедляется и теряет защиту.',
        x: 50,
        y: 15,
        parents: ['conj_dark_souls', 'conj_elemental_potency']
      }
    ]
  }
};

export function getDefaultSkyrimSchools() {
  return {
    destruction: { level: 15, xp: 0, xpNext: 120 },
    restoration: { level: 15, xp: 0, xpNext: 120 },
    alteration: { level: 15, xp: 0, xpNext: 120 },
    conjuration: { level: 15, xp: 0, xpNext: 120 }
  };
}

export function calculatePerkModifiers(perks: Record<string, boolean> = {}) {
  let damageMult = 1.0;
  let fireBonus = 1.0;
  let frostSlow = 1.0;
  let manaCostMult = 1.0;
  let damageReduction = 0.0;
  let speedMult = 1.0;
  let dashDistMult = 1.0;
  let dashCdMult = 1.0;
  let healBonus = 1.0;
  let manaOnHit = 0;
  let wardAbsorb = 0.0;
  let ultChargeMult = 1.0;
  let impactStagger = false;
  let disintegrateThreshold = 0.0;
  let regenPerSec = 0;
  let respiteReset = false;
  let necromageMult = 1.0;
  let cheatDeath = false;
  let atronachChance = 0.0;
  let petDmgMult = 1.0;
  let petFireAura = false;
  let critPhantom = false;
  let twinSouls = false;

  // Destruction
  if (perks['destr_novice']) manaCostMult *= 0.75;
  if (perks['destr_dual_cast']) damageMult *= 1.35;
  if (perks['destr_fire_mastery']) fireBonus *= 1.30;
  if (perks['destr_impact']) impactStagger = true;
  if (perks['destr_frost_freeze']) frostSlow *= 1.5;
  if (perks['destr_disintegrate']) disintegrateThreshold = 0.20;
  if (perks['destr_master']) {
    damageMult *= 1.60;
    ultChargeMult *= 2.0;
  }

  // Restoration
  if (perks['resto_novice']) healBonus *= 1.30;
  if (perks['resto_ward_absorb']) wardAbsorb = 0.40;
  if (perks['resto_regeneration']) regenPerSec = 2;
  if (perks['resto_respite']) respiteReset = true;
  if (perks['resto_necromage']) necromageMult = 1.35;
  if (perks['resto_cheat_death']) cheatDeath = true;

  // Alteration
  if (perks['alt_novice']) {
    dashCdMult *= 0.80;
    wardAbsorb += 0.15;
  }
  if (perks['alt_stoneflesh']) damageReduction += 0.15;
  if (perks['alt_magic_resist']) damageReduction += 0.20;
  if (perks['alt_wind_stride']) {
    speedMult *= 1.20;
    dashDistMult *= 1.35;
  }
  if (perks['alt_atronach']) atronachChance = 0.30;

  // Conjuration
  if (perks['conj_novice']) petDmgMult *= 1.35;
  if (perks['conj_soul_stealer']) manaOnHit += 4;
  if (perks['conj_elemental_potency']) petFireAura = true;
  if (perks['conj_dark_souls']) critPhantom = true;
  if (perks['conj_twin_souls']) {
    twinSouls = true;
    petDmgMult *= 2.0;
  }

  return {
    damageMult,
    fireBonus,
    frostSlow,
    manaCostMult,
    damageReduction: Math.min(0.65, damageReduction),
    speedMult,
    dashDistMult,
    dashCdMult,
    healBonus,
    manaOnHit,
    wardAbsorb,
    ultChargeMult,
    impactStagger,
    disintegrateThreshold,
    regenPerSec,
    respiteReset,
    necromageMult,
    cheatDeath,
    atronachChance,
    petDmgMult,
    petFireAura,
    critPhantom,
    twinSouls
  };
}
