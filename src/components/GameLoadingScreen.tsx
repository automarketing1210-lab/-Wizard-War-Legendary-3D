import { useTranslation } from '../game/i18n';

interface GameLoadingScreenProps {
  progress: number;
  stage?: string;
  isFadingOut: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function GameLoadingScreen({
  progress,
  stage,
  isFadingOut,
  error,
  onRetry
}: GameLoadingScreenProps) {
  const { t } = useTranslation();
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role={error ? 'alert' : 'status'}
      aria-live="polite"
      aria-label={error ? t('loadingAriaError') : t('loadingAriaProgress', { progress: clampedProgress })}
      className={`fixed inset-0 z-[100] flex items-center justify-center px-6 bg-[#050310] transition-opacity duration-200 ${
        isFadingOut && !error ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-sm rounded-lg border border-amber-400/35 bg-[#090617]/95 px-8 py-7 sm:px-10 sm:py-8 text-center shadow-[0_0_40px_rgba(0,0,0,0.9)]">
        <h1 className="font-serif text-xl sm:text-2xl font-bold tracking-[0.18em] uppercase text-amber-200 text-balance">
          {t('gameTitle')}
        </h1>

        {error ? (
          <div className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-rose-200/90">
              {error}
            </p>
            <p className="text-[11px] text-slate-400">
              {t('loadingLocalSafe')}
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="w-full min-h-[42px] px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs tracking-[0.14em] uppercase cursor-pointer transition-colors"
              >
                {t('loadingRetry')}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 h-1.5 w-full rounded-full bg-slate-900 border border-amber-500/20 overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-150 ease-out bg-gradient-to-r from-amber-600 via-amber-400 to-amber-200"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-amber-200/75 font-mono tabular-nums">
              <span className="truncate pr-2 font-sans">{stage || t('loadingStageDefault')}</span>
              <span>{clampedProgress}%</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
