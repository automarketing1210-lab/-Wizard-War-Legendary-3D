import React, { useState } from 'react';
import { GameSave } from '../game/types';
import { SKYRIM_SCHOOLS, SkyrimPerk } from '../game/skyrimPerksData';
import { Sound } from '../game/sound';
import { useTranslation } from '../game/i18n';
import { getSkyrimPerkInfo, getSkyrimSchoolInfo } from '../game/i18nCatalogs';

interface SkyrimPerksModalProps {
  save: GameSave;
  onClose: () => void;
  onUpdateSave: (updater: (s: GameSave) => void) => void;
}

export function SkyrimPerksModal({ save, onClose, onUpdateSave }: SkyrimPerksModalProps) {
  const { lang, t } = useTranslation();
  const [selectedSchoolKey, setSelectedSchoolKey] = useState<'destruction' | 'restoration' | 'alteration' | 'conjuration'>('destruction');
  const [selectedPerk, setSelectedPerk] = useState<SkyrimPerk | null>(() => {
    return SKYRIM_SCHOOLS.destruction.perks[0];
  });

  const schools = save.magicSchools || {
    destruction: { level: 15, xp: 0, xpNext: 120 },
    restoration: { level: 15, xp: 0, xpNext: 120 },
    alteration: { level: 15, xp: 0, xpNext: 120 },
    conjuration: { level: 15, xp: 0, xpNext: 120 }
  };

  const unlockedPerks = save.perks || { destr_novice: true };
  const perkPoints = save.perkPoints !== undefined ? save.perkPoints : 0;

  const currentSchool = SKYRIM_SCHOOLS[selectedSchoolKey];
  const currentSchoolInfo = getSkyrimSchoolInfo(selectedSchoolKey, lang);
  const schoolProgress = schools[selectedSchoolKey] || { level: 15, xp: 0, xpNext: 120 };
  const selectedPerkInfo = selectedPerk ? getSkyrimPerkInfo(selectedPerk.id, lang) : null;

  const handleSelectSchool = (key: 'destruction' | 'restoration' | 'alteration' | 'conjuration') => {
    setSelectedSchoolKey(key);
    setSelectedPerk(SKYRIM_SCHOOLS[key].perks[0]);
    Sound.coin();
  };

  const handleUnlockPerk = (perk: SkyrimPerk) => {
    if (unlockedPerks[perk.id]) return;
    if (perkPoints <= 0) return;
    if (schoolProgress.level < perk.reqLevel) return;

    // Check parents
    if (perk.parents.length > 0) {
      const hasParent = perk.parents.some((pId) => unlockedPerks[pId]);
      if (!hasParent) return;
    }

    onUpdateSave((s) => {
      if (!s.perks) s.perks = {};
      s.perks[perk.id] = true;
      s.perkPoints = Math.max(0, (s.perkPoints || 1) - 1);
    });

    Sound.perkSelect();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 select-none">
      <div className="relative w-[960px] max-w-full h-[640px] max-h-[95vh] flex flex-col bg-gradient-to-b from-[#0c0a1a] via-[#080612] to-[#040308] border-2 border-amber-500/40 rounded-3xl shadow-[0_0_80px_rgba(0,0,0,0.95),0_0_50px_rgba(245,158,11,0.25)] overflow-hidden">
        {/* Sky Constellation Header & School Tabs */}
        <div className="relative z-10 px-6 py-4 flex flex-col gap-3 border-b border-amber-500/20 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🌌</span>
              <div>
                <h2 className="text-2xl font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-100 uppercase">
                  {t('perksTitle')}
                </h2>
                <p className="text-[11px] text-amber-200/60 uppercase tracking-widest">
                  {t('perksSubtitle')}
                </p>
              </div>
            </div>

            {/* Perk Points Badge */}
            <div className="flex items-center gap-3">
              <div className="px-4 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center gap-2 shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                <span className="text-amber-400 font-extrabold text-xs tracking-wider">{t('perksPointsLabel')}</span>
                <span className="font-mono font-black text-amber-300 text-base">{perkPoints}</span>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>
          </div>

          {/* School Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(SKYRIM_SCHOOLS) as Array<keyof typeof SKYRIM_SCHOOLS>).map((key) => {
              const sc = SKYRIM_SCHOOLS[key];
              const scInfo = getSkyrimSchoolInfo(key, lang);
              const prog = schools[key] || { level: 15, xp: 0, xpNext: 120 };
              const isSelected = selectedSchoolKey === key;

              return (
                <button
                  key={key}
                  onClick={() => handleSelectSchool(key)}
                  className={`relative px-4 py-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_20px_rgba(251,191,36,0.4)] scale-102'
                      : 'border-white/10 bg-black/40 hover:border-white/30 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{sc.icon}</span>
                    <div className="text-left">
                      <div className={`text-xs font-black tracking-wider uppercase ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                        {scInfo.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {t('perksSchoolLvl', { lvl: prog.level })}
                      </div>
                    </div>
                  </div>
                  {/* Circular level progress mini-indicator */}
                  <div className="w-6 h-6 rounded-full border border-amber-500/40 flex items-center justify-center text-[9px] font-mono font-bold text-amber-300">
                    {prog.level}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Constellation Canvas & Sky View */}
        <div className="relative flex-1 flex overflow-hidden">
          {/* Constellation Interactive Star Map */}
          <div className="relative flex-1 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950/70 to-black">
            {/* Background Nebulae & Stars */}
            <div className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(circle_at_40%_35%,_rgba(168,85,247,0.35),_transparent_60%),radial-gradient(circle_at_70%_65%,_rgba(249,115,22,0.3),_transparent_55%)]" />

            {/* SVG Constellation Linking Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {currentSchool.perks.map((perk) => {
                return perk.parents.map((parentKey) => {
                  const parentPerk = currentSchool.perks.find((p) => p.id === parentKey);
                  if (!parentPerk) return null;
                  const isLinkActive = unlockedPerks[perk.id] && unlockedPerks[parentPerk.id];

                  return (
                    <line
                      key={`${parentPerk.id}-${perk.id}`}
                      x1={`${parentPerk.x}%`}
                      y1={`${parentPerk.y}%`}
                      x2={`${perk.x}%`}
                      y2={`${perk.y}%`}
                      stroke={isLinkActive ? '#fbbf24' : 'rgba(148, 163, 184, 0.28)'}
                      strokeWidth={isLinkActive ? '2.5' : '1.2'}
                      strokeDasharray={isLinkActive ? 'none' : '4 3'}
                      className={isLinkActive ? 'drop-shadow-[0_0_8px_#fbbf24]' : ''}
                    />
                  );
                });
              })}
            </svg>

            {/* Constellation Star Nodes */}
            {currentSchool.perks.map((perk) => {
              const isUnlocked = Boolean(unlockedPerks[perk.id]);
              const meetsLevel = schoolProgress.level >= perk.reqLevel;
              const parentUnlocked =
                perk.parents.length === 0 || perk.parents.some((pId) => unlockedPerks[pId]);
              const canUnlock = !isUnlocked && meetsLevel && parentUnlocked && perkPoints > 0;
              const isSelected = selectedPerk?.id === perk.id;
              const perkInfo = getSkyrimPerkInfo(perk.id, lang);

              return (
                <div
                  key={perk.id}
                  onClick={() => {
                    setSelectedPerk(perk);
                    Sound.coin();
                  }}
                  style={{ left: `${perk.x}%`, top: `${perk.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group flex flex-col items-center"
                >
                  {/* Star Glyph Core */}
                  <div
                    className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isSelected
                        ? 'ring-4 ring-amber-300 scale-125'
                        : 'group-hover:scale-115'
                    } ${
                      isUnlocked
                        ? 'bg-amber-400 shadow-[0_0_20px_#fbbf24] text-slate-950 font-black'
                        : canUnlock
                        ? 'bg-cyan-400 shadow-[0_0_15px_#38bdf8] text-slate-950 font-black animate-pulse'
                        : 'bg-slate-800 border border-slate-600 text-slate-400'
                    }`}
                  >
                    <span className="text-xs">
                      {isUnlocked ? '★' : canUnlock ? '✦' : '•'}
                    </span>
                  </div>

                  {/* Star Label */}
                  <div
                    className={`mt-1.5 px-2 py-0.5 rounded text-[10px] font-extrabold whitespace-nowrap backdrop-blur-sm border transition-all ${
                      isSelected
                        ? 'bg-amber-400/90 text-slate-950 border-amber-300 shadow-md'
                        : isUnlocked
                        ? 'bg-black/75 text-amber-300 border-amber-500/40'
                        : 'bg-black/60 text-slate-300 border-slate-700/50'
                    }`}
                  >
                    {perkInfo.name}
                  </div>
                </div>
              );
            })}

            {/* School Emblem & Level Progress Watermark (bottom-left) */}
            <div className="absolute bottom-5 left-6 p-4 rounded-2xl bg-black/70 border border-amber-500/30 backdrop-blur-md max-w-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">{currentSchool.icon}</span>
                <span className="text-sm font-black text-amber-300 uppercase tracking-widest">
                  {lang === 'en' ? currentSchoolInfo.name : `${currentSchoolInfo.name} (${currentSchool.englishName})`}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mb-2 leading-relaxed">
                {currentSchoolInfo.desc}
              </p>
              <div className="flex justify-between text-[10px] font-bold text-amber-200/80 mb-1 font-mono">
                <span>{t('perksSchoolProgress')}</span>
                <span>{t('perksSchoolCap', { lvl: schoolProgress.level })}</span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-amber-500/30">
                <div
                  style={{ width: `${Math.min(100, (schoolProgress.level / 100) * 100)}%` }}
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-300"
                />
              </div>
            </div>
          </div>

          {/* Right Detail Pane */}
          <div className="w-80 border-l border-amber-500/20 bg-black/60 backdrop-blur-lg p-6 flex flex-col justify-between">
            {selectedPerk && selectedPerkInfo ? (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="text-[10px] text-amber-400 uppercase tracking-widest font-black mb-1">
                    {t('perksAbilityHeader', { school: currentSchoolInfo.name.toUpperCase() })}
                  </div>
                  <h3 className="text-xl font-black text-white tracking-wide">
                    {selectedPerkInfo.name}
                  </h3>
                </div>

                {/* Level Requirement Badge */}
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-black font-mono border ${
                      schoolProgress.level >= selectedPerk.reqLevel
                        ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                        : 'bg-red-950/80 border-red-500 text-red-300'
                    }`}
                  >
                    {t('perksReqLevel', { lvl: selectedPerk.reqLevel })}
                  </span>
                  {unlockedPerks[selectedPerk.id] && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-amber-400 text-slate-950">
                      {t('perksLearned')}
                    </span>
                  )}
                </div>

                {/* Description */}
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-amber-500/20 text-xs text-slate-200 leading-relaxed">
                  {selectedPerkInfo.desc}
                </div>

                {/* Prerequisites Check */}
                {selectedPerk.parents.length > 0 && (
                  <div className="text-[11px] text-slate-400">
                    <span className="font-bold text-amber-300">{t('perksRequires')}</span>
                    {selectedPerk.parents
                      .map((pId) => getSkyrimPerkInfo(pId, lang).name || pId)
                      .join(', ')}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                {t('perksSelectHint')}
              </div>
            )}

            {/* Action Button */}
            {selectedPerk && (
              <div className="mt-4">
                {unlockedPerks[selectedPerk.id] ? (
                  <button
                    disabled
                    className="w-full py-3 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-xl font-black text-xs tracking-wider cursor-default opacity-80"
                  >
                    {t('perksActiveBtn')}
                  </button>
                ) : (
                  <button
                    onClick={() => handleUnlockPerk(selectedPerk)}
                    disabled={
                      perkPoints <= 0 ||
                      schoolProgress.level < selectedPerk.reqLevel ||
                      (selectedPerk.parents.length > 0 &&
                        !selectedPerk.parents.some((pId) => unlockedPerks[pId]))
                    }
                    className={`w-full py-3 rounded-xl font-black text-xs tracking-wider uppercase transition-all shadow-lg ${
                      perkPoints > 0 &&
                      schoolProgress.level >= selectedPerk.reqLevel &&
                      (selectedPerk.parents.length === 0 ||
                        selectedPerk.parents.some((pId) => unlockedPerks[pId]))
                        ? 'bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.6)] cursor-pointer active:scale-95'
                        : 'bg-slate-900 border border-slate-700 text-slate-500 cursor-not-allowed opacity-60'
                    }`}
                  >
                    {schoolProgress.level < selectedPerk.reqLevel
                      ? t('perksNeedLevelBtn', { lvl: selectedPerk.reqLevel })
                      : perkPoints <= 0
                      ? t('perksNoPointsBtn')
                      : t('perksUnlockBtn')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
