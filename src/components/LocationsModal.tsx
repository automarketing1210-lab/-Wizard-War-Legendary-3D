import React from 'react';
import { GameSave } from '../game/types';
import { LOCATIONS } from '../game/locations';
import { Sound } from '../game/sound';
import { persistSave } from '../game/storage';
import { useTranslation } from '../game/i18n';
import { getLocationInfo, getSeasonLabel, getTimeOfDayLabel, getWeatherName } from '../game/i18nCatalogs';

interface LocationsModalProps {
  save: GameSave;
  onClose: () => void;
  onSelectLocation: (locId: number) => void;
  onRefresh: () => void;
  onUpdateSave?: (updater: (s: GameSave) => void) => void;
}

export const LocationsModal: React.FC<LocationsModalProps> = ({
  save,
  onClose,
  onSelectLocation,
  onRefresh,
  onUpdateSave
}) => {
  const { lang, t } = useTranslation();

  const handleSelectTime = (timeKey: 'morning' | 'day' | 'evening' | 'night') => {
    if (onUpdateSave) {
      onUpdateSave(s => { s.timeOfDay = timeKey; });
    } else {
      save.timeOfDay = timeKey;
      persistSave(save);
      onRefresh();
    }
    Sound.power();
  };

  const handleSelectSeason = (seasonKey: 'spring' | 'summer' | 'autumn' | 'winter') => {
    if (onUpdateSave) {
      onUpdateSave(st => { st.season = seasonKey; });
    } else {
      save.season = seasonKey;
      persistSave(save);
      onRefresh();
    }
    Sound.power();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-[880px] max-w-full max-h-[92vh] flex flex-col bg-gradient-to-br from-[#2a174d] to-[#120824] border border-amber-400/50 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h2 className="text-2xl font-black text-amber-400 tracking-wider">
              {t('locTitle')}
            </h2>
            <div className="text-xs text-purple-300">
              {t('locSubtitle')}
            </div>
          </div>
          <div className="text-cyan-300 font-bold text-xs bg-cyan-950/60 px-3 py-1.5 rounded-full border border-cyan-500">
            {t('locWinsCount', { wins: save.totalWins })}
          </div>
        </div>

        {/* Time of Day & Seasons Bar */}
        <div className="flex flex-wrap gap-4 items-center justify-between p-3 my-2 bg-black/40 rounded-2xl border border-purple-500/20">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-300">{t('locTimeLabel')}</span>
            {(['morning', 'day', 'evening', 'night'] as const).map(timeKey => (
              <button
                key={timeKey}
                onClick={() => handleSelectTime(timeKey)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  save.timeOfDay === timeKey
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-purple-950/60 text-purple-200 border border-purple-500/30 hover:bg-purple-900'
                }`}
              >
                {getTimeOfDayLabel(timeKey, lang)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-300">{t('locSeasonLabel')}</span>
            {(['spring', 'summer', 'autumn', 'winter'] as const).map(seasonKey => (
              <button
                key={seasonKey}
                onClick={() => handleSelectSeason(seasonKey)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  save.season === seasonKey
                    ? 'bg-purple-500 text-white shadow'
                    : 'bg-purple-950/60 text-purple-200 border border-purple-500/30 hover:bg-purple-900'
                }`}
              >
                {getSeasonLabel(seasonKey, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* 20 Locations Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 my-3">
          {LOCATIONS.map(loc => {
            const isUnlocked = save.unlocked.locations?.[loc.id] ?? (loc.id === 0);
            const isSelected = save.selectedLocation === loc.id;
            const locInfo = getLocationInfo(loc.id, lang);

            return (
              <div
                key={loc.id}
                onClick={() => {
                  if (isUnlocked) {
                    onSelectLocation(loc.id);
                  }
                }}
                className={`p-3 rounded-2xl border flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400/20 shadow-[0_0_20px_#fbbf24] cursor-pointer'
                    : isUnlocked
                    ? 'border-purple-500/30 bg-purple-950/30 hover:border-amber-400/60 hover:bg-purple-900/40 cursor-pointer'
                    : 'border-white/5 bg-black/40 opacity-40 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex justify-between items-center text-[10px] text-purple-300 mb-1">
                    <span>{t('locArenaNum', { num: loc.id + 1 })}</span>
                    <span>{getWeatherName(loc.defaultWeather, lang)}</span>
                  </div>
                  <div className="font-black text-sm text-amber-300">{locInfo.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{locInfo.region}</div>
                </div>

                <div className="mt-3 flex justify-between items-center">
                  <div
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ background: loc.skyColors[1] }}
                  />
                  {isSelected ? (
                    <span className="text-[10px] font-black text-amber-400">{t('locSelectedBadge')}</span>
                  ) : isUnlocked ? (
                    <span className="text-[10px] font-bold text-emerald-400">{t('locUnlockedBadge')}</span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500">{t('locLockedBadge')}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="mt-4 py-2.5 bg-purple-900/60 hover:bg-purple-800 text-white font-bold text-xs rounded-xl border border-purple-400/30 cursor-pointer"
        >
          {t('questsBackBtn')}
        </button>
      </div>
    </div>
  );
};
