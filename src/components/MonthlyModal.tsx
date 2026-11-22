import React from 'react';
import { GameSave } from '../game/types';
import { MONTHLY_CALENDAR_REWARDS } from '../game/constants';
import { Sound } from '../game/sound';
import { persistSave } from '../game/storage';
import { useTranslation } from '../game/i18n';
import { getMonthlyRewardItem } from '../game/i18nCatalogs';

interface MonthlyModalProps {
  save: GameSave;
  onClose: () => void;
  onRefresh: () => void;
  onUpdateSave?: (updater: (s: GameSave) => void) => void;
}

export const MonthlyModal: React.FC<MonthlyModalProps> = ({ save, onClose, onRefresh, onUpdateSave }) => {
  const { lang, meta, t } = useTranslation();
  const now = new Date();
  const currentDay = now.getDate();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthName = now.toLocaleString(meta.locale, { month: 'long', year: 'numeric' });

  const claimedDays = save.monthly?.claimedDays || {};

  const grantMonthlyItem = (s: GameSave, day: number) => {
    if (!s.bag.scrolls) s.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
    switch (day) {
      case 1: s.bag.herbs.lavender = (s.bag.herbs.lavender || 0) + 1; break;
      case 2: s.bag.potions.heal1 = (s.bag.potions.heal1 || 0) + 1; break;
      case 3: s.bag.herbs.frostroot = (s.bag.herbs.frostroot || 0) + 1; break;
      case 4: s.bag.misc.scroll = (s.bag.misc.scroll || 0) + 1; break;
      case 5: s.bag.herbs.ruby = (s.bag.herbs.ruby || 0) + 1; break;
      case 6: s.bag.potions.heal2 = (s.bag.potions.heal2 || 0) + 1; break;
      case 7:
        s.bag.cards.wind = (s.bag.cards.wind || 0) + 1;
        s.unlocked.spells.wind = true;
        break;
      case 8: s.bag.herbs.adder = (s.bag.herbs.adder || 0) + 1; break;
      case 9: s.bag.herbs.sulfur = (s.bag.herbs.sulfur || 0) + 1; break;
      case 10: s.bag.herbs.topaz = (s.bag.herbs.topaz || 0) + 1; break;
      case 11: s.bag.potions.heal3 = (s.bag.potions.heal3 || 0) + 1; break;
      case 12: s.bag.misc.key = (s.bag.misc.key || 0) + 1; break;
      case 13: s.bag.herbs.gooseLiver = (s.bag.herbs.gooseLiver || 0) + 1; break;
      case 14: s.bag.scrolls.fire = (s.bag.scrolls.fire || 0) + 1; break;
      case 15: s.bag.misc.gem = (s.bag.misc.gem || 0) + 1; break;
      case 16: s.bag.herbs.frostroot = (s.bag.herbs.frostroot || 0) + 2; break;
      case 17: s.bag.herbs.lavender = (s.bag.herbs.lavender || 0) + 2; break;
      case 18: s.bag.scrolls.lightning = (s.bag.scrolls.lightning || 0) + 1; break;
      case 19: s.bag.herbs.ruby = (s.bag.herbs.ruby || 0) + 1; break;
      case 20: s.bag.potions.heal2 = (s.bag.potions.heal2 || 0) + 2; break;
      case 21: s.bag.scrolls.necromancy = (s.bag.scrolls.necromancy || 0) + 1; break;
      case 22:
        s.bag.cards.arcane = (s.bag.cards.arcane || 0) + 1;
        s.unlocked.spells.arcane = true;
        break;
      case 23: s.bag.herbs.topaz = (s.bag.herbs.topaz || 0) + 1; break;
      case 24: s.bag.herbs.sulfur = (s.bag.herbs.sulfur || 0) + 2; break;
      case 25: s.bag.misc.key = (s.bag.misc.key || 0) + 2; break;
      case 26: s.bag.potions.heal3 = (s.bag.potions.heal3 || 0) + 2; break;
      case 27: s.bag.misc.gem = (s.bag.misc.gem || 0) + 2; break;
      case 28: s.bag.misc.scroll = (s.bag.misc.scroll || 0) + 3; break;
      case 29:
        s.bag.scrolls.fire = (s.bag.scrolls.fire || 0) + 1;
        s.bag.scrolls.lightning = (s.bag.scrolls.lightning || 0) + 1;
        s.bag.scrolls.necromancy = (s.bag.scrolls.necromancy || 0) + 1;
        break;
      case 30:
        s.bag.potions.heal3 = (s.bag.potions.heal3 || 0) + 2;
        s.bag.misc.key = (s.bag.misc.key || 0) + 2;
        s.bag.misc.gem = (s.bag.misc.gem || 0) + 1;
        break;
      case 31:
        s.perkPoints = (s.perkPoints || 0) + 1;
        s.bag.misc.gem = (s.bag.misc.gem || 0) + 2;
        break;
    }
  };

  const handleClaimDay = (day: number, coins: number) => {
    if (day !== currentDay) return;
    if (claimedDays[day]) return;

    const applyReward = (s: GameSave) => {
      s.coins += coins;
      grantMonthlyItem(s, day);
      if (!s.monthly) {
        s.monthly = { monthKey, claimedDays: {} };
      }
      s.monthly.claimedDays[day] = true;
      s.daily.last = new Date().toDateString();
    };

    if (onUpdateSave) {
      onUpdateSave(applyReward);
    } else {
      applyReward(save);
      persistSave(save);
      onRefresh();
    }

    Sound.coin();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-[840px] max-w-full max-h-[92vh] flex flex-col bg-gradient-to-br from-[#2a174d] to-[#120824] border border-amber-400/50 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h2 className="text-2xl font-black text-amber-400 tracking-wider">
              {t('monthlyTitle')}
            </h2>
            <div className="text-xs text-purple-300 capitalize">{t('monthlyDayLabel', { month: monthName, day: currentDay })}</div>
          </div>
          <div className="text-amber-300 font-black text-sm bg-amber-950/60 px-4 py-1.5 rounded-full border border-amber-500">
            🪙 {save.coins}
          </div>
        </div>

        <p className="text-xs text-slate-300 mb-4 bg-purple-950/40 p-3 rounded-xl border border-purple-500/20">
          {t('monthlyDesc')}
        </p>

        {/* 30-Day Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-7 gap-2.5 my-2">
          {MONTHLY_CALENDAR_REWARDS.map(r => {
            const isPast = r.day < currentDay;
            const isToday = r.day === currentDay;
            const isClaimed = !!claimedDays[r.day];
            const canClaim = isToday && !isClaimed;
            const itemName = getMonthlyRewardItem(r.day, lang);

            return (
              <div
                key={r.day}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-between text-center transition-all ${
                  isClaimed
                    ? 'border-emerald-500/60 bg-emerald-950/30 opacity-70'
                    : canClaim
                    ? 'border-amber-400 bg-amber-400/20 shadow-[0_0_15px_#fbbf24] animate-pulse'
                    : isPast
                    ? 'border-white/10 bg-black/40 opacity-50'
                    : 'border-white/5 bg-black/30 opacity-40'
                }`}
              >
                <div className="text-[10px] font-black text-purple-300">{t('monthlyCardDay', { day: r.day })}</div>
                <div className="text-sm font-black text-amber-400 font-mono my-1">+{r.coins} 🪙</div>
                <div className="text-[10px] text-slate-300 truncate w-full">{itemName}</div>

                {isClaimed ? (
                  <span className="text-[10px] font-bold text-emerald-400 mt-1">{t('monthlyClaimed')}</span>
                ) : canClaim ? (
                  <button
                    onClick={() => handleClaimDay(r.day, r.coins)}
                    className="mt-1 px-2 py-0.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] rounded cursor-pointer shadow"
                  >
                    {t('monthlyClaimBtn')}
                  </button>
                ) : isPast ? (
                  <span className="text-[10px] text-slate-500 mt-1">{t('monthlyMissed')}</span>
                ) : (
                  <span className="text-[10px] text-slate-500 mt-1">{t('monthlySoon')}</span>
                )}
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
