import React from 'react';
import { Calendar, Check, Tv, X } from 'lucide-react';
import { GameSave } from '../game/types';
import {
  canClaimDailyToday,
  DAILY_REWARD_SCHEDULE,
  DailyMilestoneType,
  getNextClaimDay,
  normalizeDailyRewards
} from '../game/dailyRewards';
import { useTranslation } from '../game/i18n';

interface MonthlyModalProps {
  save: GameSave;
  onClose: () => void;
  onClaim: (multiplier: 1 | 2) => void;
  adPending?: boolean;
}

export const MonthlyModal: React.FC<MonthlyModalProps> = ({
  save,
  onClose,
  onClaim,
  adPending = false
}) => {
  const { t } = useTranslation();
  const dailyRewards = normalizeDailyRewards(save.dailyRewards);
  const canClaimToday = canClaimDailyToday(dailyRewards);
  const nextDailyDay = getNextClaimDay(dailyRewards);
  const isFreshCycleReady = dailyRewards.streakDay >= 30 && canClaimToday;
  const todayEntry = DAILY_REWARD_SCHEDULE[nextDailyDay - 1] || DAILY_REWARD_SCHEDULE[0];

  const milestoneText = (milestone: DailyMilestoneType): string => {
    switch (milestone) {
      case 'spell_wind':
        return t('dailyMilestoneWind');
      case 'perk_point':
        return t('dailyMilestonePerk');
      case 'spell_arcane':
        return t('dailyMilestoneArcane');
      case 'archmage_reliquary':
      default:
        return t('dailyMilestoneReliquary');
    }
  };

  return (
    <div
      onPointerDown={e => e.stopPropagation()}
      className="absolute inset-0 z-50 bg-black/88 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="max-w-3xl w-full bg-[#0f172a] border border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.95)] relative max-h-[92dvh] flex flex-col">
        {/* Header (Zero-Pill Unboxed Metadata with Cinzel Title) */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
              <h2
                className="text-lg sm:text-xl font-bold text-white truncate"
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                {t('dailyCalendarTitle')}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">{t('dailyCalendarSubtitle')}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-2 tabular-nums">
              <span className="font-semibold text-sky-300">
                {t('dailyCalendarCycleLabel', { cycle: dailyRewards.cycleCount + 1 })}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>{t('dailyCalendarProgressLabel', { day: dailyRewards.streakDay })}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-amber-300 font-bold">🪙 {save.coins.toLocaleString()}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 30-Day Grid */}
        <div className="flex-1 overflow-y-auto pr-1 my-4">
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
            {DAILY_REWARD_SCHEDULE.map(entry => {
              const isClaimed =
                !isFreshCycleReady && dailyRewards.claimedDays.includes(entry.day);
              const isTodayReady = canClaimToday && entry.day === nextDailyDay;
              const isMilestone = Boolean(entry.milestone);

              return (
                <div
                  key={entry.day}
                  className={`rounded-xl border p-2.5 flex flex-col justify-between min-h-[92px] transition-colors ${
                    isTodayReady
                      ? 'bg-sky-500/15 border-sky-400 text-white shadow-[0_0_18px_rgba(56,189,248,0.22)]'
                      : isClaimed
                        ? 'bg-slate-950/60 border-emerald-500/40 text-slate-400'
                        : isMilestone
                          ? 'bg-slate-950/95 border-amber-400/55 text-slate-100'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                        isTodayReady
                          ? 'text-sky-300'
                          : isMilestone
                            ? 'text-amber-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {t('dailyCalendarDayLabel', { day: entry.day })}
                    </span>
                    {isClaimed && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    {!isClaimed && isTodayReady && (
                      <span className="text-[10px] font-bold text-sky-300 whitespace-nowrap">
                        {t('dailyCalendarReadyLabel')}
                      </span>
                    )}
                  </div>

                  <div className="my-1.5 text-center">
                    <div className="text-xl leading-none">{entry.icon}</div>
                    <div className="text-xs font-extrabold text-amber-300 font-mono tabular-nums mt-1.5 whitespace-nowrap">
                      +{entry.coins.toLocaleString()} 🪙
                    </div>
                  </div>

                  {entry.milestone ? (
                    <div
                      className="text-[10px] text-amber-200/90 text-center leading-tight truncate"
                      title={milestoneText(entry.milestone)}
                    >
                      {milestoneText(entry.milestone)}
                    </div>
                  ) : (
                    <div className="h-[13px]" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Claim Action Footer */}
        <div className="pt-4 border-t border-slate-800">
          {canClaimToday ? (
            <div className="space-y-2.5">
              {todayEntry.milestone && (
                <div className="text-xs font-semibold text-amber-200 text-center tabular-nums">
                  {t('dailyCalendarDayLabel', { day: todayEntry.day })}: +{todayEntry.coins.toLocaleString()} 🪙 ·{' '}
                  {milestoneText(todayEntry.milestone)}
                </div>
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  disabled={adPending}
                  onClick={() => onClaim(1)}
                  className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-sky-400 text-slate-950 hover:bg-sky-300 font-extrabold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap tabular-nums flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {t('dailyCalendarClaimBtn')} (+{todayEntry.coins.toLocaleString()} 🪙)
                  </span>
                </button>
                <button
                  type="button"
                  disabled={adPending}
                  onClick={() => onClaim(2)}
                  className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 font-extrabold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap tabular-nums flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Tv className="w-4 h-4 shrink-0" />
                  <span>
                    {t('dailyCalendarClaim2xBtn')} (+{(todayEntry.coins * 2).toLocaleString()} 🪙)
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="min-h-[44px] flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-emerald-400">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t('dailyCalendarTomorrow')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
