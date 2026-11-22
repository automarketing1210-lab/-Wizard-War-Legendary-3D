import { FC } from 'react';
import { useTranslation } from '../game/i18n';

interface CombosModalProps {
  onClose: () => void;
}

export const CombosModal: FC<CombosModalProps> = ({ onClose }) => {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#1c0e35] via-[#120824] to-[#0a0416] border-2 border-amber-400/80 rounded-2xl shadow-[0_0_60px_rgba(251,191,36,0.35)] p-6 overflow-y-auto max-h-[90vh] text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-500/30 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⚔️</span>
            <div>
              <h2 className="text-xl font-black text-amber-300 tracking-wide uppercase">
                {t('combosTitle')}
              </h2>
              <p className="text-xs text-purple-300">
                {t('combosSubtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-purple-900/50 hover:bg-purple-800 text-purple-200 border border-purple-400/40 flex items-center justify-center font-bold text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Section 1: Perfect Parry */}
        <div className="mb-6 p-4 rounded-xl bg-cyan-950/40 border border-cyan-400/40">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">🛡️</span>
            <h3 className="text-base font-black text-cyan-300 uppercase">
              {t('combosParryHeading')}
            </h3>
          </div>
          <p className="text-xs text-slate-300 mb-3 leading-relaxed">
            {t('combosParryLead')}
            <span className="font-mono text-cyan-300 font-bold">{t('combosParryLeadKey')}</span>
            {t('combosParryLeadTail')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-black/40 border border-cyan-500/30">
              <span className="text-cyan-300 font-bold block mb-1">{t('combosReflectTitle')}</span>
              <span className="text-slate-300 text-[11px]">{t('combosReflectDesc')}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-cyan-500/30">
              <span className="text-amber-300 font-bold block mb-1">{t('combosRestoreTitle')}</span>
              <span className="text-slate-300 text-[11px]">{t('combosRestoreDesc')}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-cyan-500/30">
              <span className="text-purple-300 font-bold block mb-1">{t('combosBlockTitle')}</span>
              <span className="text-slate-300 text-[11px]">{t('combosBlockDesc')}</span>
            </div>
          </div>
        </div>

        {/* Section 2: Elemental Reactions */}
        <div className="mb-6">
          <h3 className="text-sm font-black text-amber-300 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span>💥</span> {t('combosReactionsHeading')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Melt */}
            <div className="p-3 rounded-xl bg-orange-950/40 border border-orange-500/40">
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-orange-400">{t('combosMeltTitle')}</span>
                <span className="text-[10px] bg-orange-500/20 text-orange-300 px-1.5 py-0.5 rounded font-mono">{t('combosMeltBadge')}</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                {t('combosMeltDesc')}
              </p>
            </div>

            {/* Superconduct */}
            <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/40">
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-purple-400">{t('combosSuperTitle')}</span>
                <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-mono">{t('combosSuperBadge')}</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                {t('combosSuperDesc')}
              </p>
            </div>

            {/* Toxic Detonation */}
            <div className="p-3 rounded-xl bg-lime-950/40 border border-lime-500/40">
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-lime-400">{t('combosToxicTitle')}</span>
                <span className="text-[10px] bg-lime-500/20 text-lime-300 px-1.5 py-0.5 rounded font-mono">{t('combosToxicBadge')}</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                {t('combosToxicDesc')}
              </p>
            </div>

            {/* Swirl */}
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40">
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-emerald-400">{t('combosSwirlTitle')}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">{t('combosSwirlBadge')}</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                {t('combosSwirlDesc')}
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Ultimates */}
        <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/40">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🌟</span>
              <h3 className="text-base font-black text-amber-300 uppercase">
                {t('combosUltHeading')}
              </h3>
            </div>
            <span className="text-[11px] font-mono text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/40">
              {t('combosUltBadge')}
            </span>
          </div>
          <p className="text-xs text-slate-300 mb-2 leading-relaxed">
            {t('combosUltDescPrefix')}
            <span className="font-mono text-amber-300 font-bold">[R]</span>
            {t('combosUltDescSuffix')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="p-2 rounded bg-black/40 border border-red-500/30 text-red-300">
              🔥 <span className="font-bold">{t('combosUltFire')}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-cyan-500/30 text-cyan-300">
              ❄️ <span className="font-bold">{t('combosUltIce')}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-yellow-500/30 text-yellow-300">
              ⚡ <span className="font-bold">{t('combosUltLight')}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-emerald-500/30 text-emerald-300">
              🌪️ <span className="font-bold">{t('combosUltWind')}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-lime-500/30 text-lime-300">
              ☠️ <span className="font-bold">{t('combosUltPoison')}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-purple-500/30 text-purple-300">
              ✨ <span className="font-bold">{t('combosUltArcane')}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl shadow-lg cursor-pointer transition-all active:scale-95"
          >
            {t('combosCloseBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
