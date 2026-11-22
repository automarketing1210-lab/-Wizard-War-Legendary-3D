import React, { useEffect, useState } from 'react';
import { GRIMOIRE_CHAPTERS, GrimoireChapter } from '../game/constants';
import { Sound } from '../game/sound';
import { useTranslation } from '../game/i18n';
import { getGrimoireChapterCopy } from '../game/i18nCatalogs';

interface GrimoireReaderModalProps {
  onClaim: () => void;
  onCloseOnly: () => void;
}

const HEBREW_ALPHABET_RING = [
  'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'כ',
  'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ', 'ק', 'ר', 'ש', 'ת'
];

// 5 outer pentagram vertex angles starting at top (-90 deg)
const PENTAGRAM_ANGLES = [-90, -18, 54, 126, 198].map(deg => (deg * Math.PI) / 180);

function SealOfSolomonSvg({ chapter, sealAria }: { chapter: GrimoireChapter; sealAria: string }) {
  const cx = 160;
  const cy = 160;
  const outerR = 142;
  const ringMidR = 123;
  const pentR = 104;

  const pts = PENTAGRAM_ANGLES.map(a => ({
    x: cx + Math.cos(a) * pentR,
    y: cy + Math.sin(a) * pentR
  }));

  // 5-pointed star order: 0 -> 2 -> 4 -> 1 -> 3 -> 0
  const starPath = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)} L ${pts[2].x.toFixed(2)} ${pts[2].y.toFixed(2)} L ${pts[4].x.toFixed(2)} ${pts[4].y.toFixed(2)} L ${pts[1].x.toFixed(2)} ${pts[1].y.toFixed(2)} L ${pts[3].x.toFixed(2)} ${pts[3].y.toFixed(2)} Z`;
  const outerPentagonPath = `M ${pts.map(p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' L ')} Z`;

  return (
    <div className="relative flex items-center justify-center w-[240px] h-[240px] sm:w-[276px] sm:h-[276px] mx-auto select-none">
      {/* Subtle parchment glow behind the golden seal */}
      <div
        className="absolute inset-4 rounded-full pointer-events-none transition-colors duration-300"
        style={{
          background: `radial-gradient(circle, ${chapter.sealGlow} 0%, rgba(217,119,6,0.12) 48%, transparent 72%)`
        }}
      />

      <svg
        viewBox="0 0 320 320"
        className="w-full h-full drop-shadow-[0_2px_6px_rgba(92,50,12,0.35)]"
        aria-label={sealAria}
      >
        <defs>
          <linearGradient id="solomonGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="35%" stopColor="#d97706" />
            <stop offset="70%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id="solomonAccent" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="50%" stopColor={chapter.sealColor} />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>

        {/* Slowly Rotating Outer Zodiac & 22 Hebrew Letters Ring */}
        <g className="origin-center animate-solomon-slow" style={{ transformOrigin: '160px 160px' }}>
          <circle cx={cx} cy={cy} r={outerR} fill="none" stroke="url(#solomonGold)" strokeWidth="2.4" />
          <circle cx={cx} cy={cy} r={outerR - 6} fill="none" stroke="url(#solomonGold)" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx={cx} cy={cy} r={pentR + 4} fill="none" stroke="url(#solomonGold)" strokeWidth="2" />

          {HEBREW_ALPHABET_RING.map((letter, idx) => {
            const angleDeg = (idx / HEBREW_ALPHABET_RING.length) * 360 - 90;
            const rad = (angleDeg * Math.PI) / 180;
            const lx = cx + Math.cos(rad) * ringMidR;
            const ly = cy + Math.sin(rad) * ringMidR;
            return (
              <g key={idx} transform={`translate(${lx.toFixed(2)}, ${ly.toFixed(2)}) rotate(${angleDeg + 90})`}>
                <text
                  x="0"
                  y="0"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#6b2d0c"
                  className="font-hebrew-seal"
                  fontSize="13.5"
                  fontWeight="700"
                >
                  {letter}
                </text>
              </g>
            );
          })}
        </g>

        {/* Static Inner Solomon Pentagram & Vertex Medallions */}
        <circle cx={cx} cy={cy} r={pentR} fill="none" stroke="url(#solomonAccent)" strokeWidth="1.5" opacity="0.7" />
        <path d={outerPentagonPath} fill="none" stroke="url(#solomonGold)" strokeWidth="1.3" opacity="0.65" />
        <path
          d={starPath}
          fill="rgba(217, 119, 6, 0.08)"
          stroke="url(#solomonGold)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d={starPath}
          fill="none"
          stroke="#451a03"
          strokeWidth="0.9"
          strokeLinejoin="round"
          opacity="0.6"
        />

        {/* Inner Sacred Circle & Central Hebrew Word */}
        <circle cx={cx} cy={cy} r={39} fill="rgba(244, 229, 195, 0.85)" stroke="url(#solomonGold)" strokeWidth="2.4" />
        <circle cx={cx} cy={cy} r={33} fill="none" stroke="url(#solomonAccent)" strokeWidth="1.1" strokeDasharray="2 3" />

        <text
          x={cx}
          y={cy - 7}
          textAnchor="middle"
          dominantBaseline="central"
          fill={chapter.sealColor}
          fontSize="16"
        >
          {chapter.glyphSymbol}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#451a03"
          className="font-hebrew-seal"
          fontSize="19"
          fontWeight="700"
          direction="rtl"
        >
          {chapter.hebrewCenterWord}
        </text>

        {/* 5 Hebrew Pentagram Vertex Seals */}
        {pts.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="13.5" fill="#f2dfb8" stroke="url(#solomonGold)" strokeWidth="1.8" />
            <text
              x={p.x}
              y={p.y + 0.5}
              textAnchor="middle"
              dominantBaseline="central"
              fill={chapter.sealColor}
              className="font-hebrew-seal"
              fontSize="14.5"
              fontWeight="700"
            >
              {chapter.hebrewVertices[idx]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export const GrimoireReaderModal: React.FC<GrimoireReaderModalProps> = ({ onClaim, onCloseOnly }) => {
  const { lang, t } = useTranslation();
  const [chapterIdx, setChapterIdx] = useState(0);
  const chapter = GRIMOIRE_CHAPTERS[chapterIdx] || GRIMOIRE_CHAPTERS[0];
  const copy = getGrimoireChapterCopy(chapter.id, lang);

  const selectChapter = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(GRIMOIRE_CHAPTERS.length - 1, nextIdx));
    if (clamped !== chapterIdx) {
      setChapterIdx(clamped);
      Sound.pageTurn();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        setChapterIdx(prev => {
          const next = Math.max(0, prev - 1);
          if (next !== prev) Sound.pageTurn();
          return next;
        });
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        e.stopPropagation();
        setChapterIdx(prev => {
          const next = Math.min(GRIMOIRE_CHAPTERS.length - 1, prev + 1);
          if (next !== prev) Sound.pageTurn();
          return next;
        });
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onClaim();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseOnly();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClaim, onCloseOnly]);

  const romanNumerals = ['I', 'II', 'III', 'IV'];

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-6 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={t('grimoireAriaLabel')}
    >
      {/* Ornate Leather-Bound Tome Spread (Oblivion / Skyrim Style) */}
      <div className="relative w-full max-w-[960px] rounded-2xl p-2.5 sm:p-3.5 bg-gradient-to-br from-[#3a2012] via-[#1c0f08] to-[#2c170c] border-2 border-amber-700/70 shadow-[0_30px_90px_rgba(0,0,0,0.95),inset_0_1px_2px_rgba(251,191,36,0.25)]">
        {/* Forged Brass Corner Clasps */}
        <div className="pointer-events-none absolute top-1.5 left-1.5 w-5 h-5 border-t-2 border-l-2 border-amber-500/80 rounded-tl-md" />
        <div className="pointer-events-none absolute top-1.5 right-1.5 w-5 h-5 border-t-2 border-r-2 border-amber-500/80 rounded-tr-md" />
        <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-5 h-5 border-b-2 border-l-2 border-amber-500/80 rounded-bl-md" />
        <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-5 h-5 border-b-2 border-r-2 border-amber-500/80 rounded-br-md" />

        {/* Crimson Silk Bookmark Ribbon */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 w-5 h-9 bg-gradient-to-b from-[#991b1b] to-[#450a0a] border-x border-amber-600/40 shadow-lg"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
        />

        {/* Double Parchment Spread */}
        <div
          className="relative grid grid-cols-1 md:grid-cols-2 rounded-xl overflow-hidden border border-[#8a6536] shadow-inner max-h-[78vh] overflow-y-auto"
          style={{
            background:
              'radial-gradient(circle at 25% 45%, #f5e6c4 0%, #e7cf9e 68%, #cba86d 100%)'
          }}
        >
          {/* Central Spine Shadow Gutter on Desktop */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 z-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(66,36,12,0) 0%, rgba(66,36,12,0.22) 45%, rgba(42,21,6,0.42) 50%, rgba(66,36,12,0.22) 55%, rgba(66,36,12,0) 100%)'
            }}
          />

          {/* LEFT PAGE: Skyrim Table of Contents + Lore & Drop Cap */}
          <div className="relative flex flex-col justify-between p-5 sm:p-7 md:pr-9 text-[#29170d] border-b md:border-b-0 md:border-r border-[#9b7642]/45">
            <div>
              {/* Kicker */}
              <div className="text-[11px] font-skyrim-display font-bold tracking-[0.18em] text-[#7c2d12] uppercase">
                {t('grimoireKicker')}
              </div>

              <h2 className="mt-1 font-skyrim-display text-xl sm:text-2xl font-extrabold text-[#2b1508] tracking-wide">
                {copy.title}
              </h2>

              <div className="my-2.5 h-px w-full bg-gradient-to-r from-[#8b5a2b]/70 via-[#8b5a2b]/30 to-transparent" />

              {/* Oblivion/Skyrim Interactive Chapter Index */}
              <div className="mb-4">
                <div className="text-[11px] font-skyrim-display font-bold tracking-widest text-[#6b3e1b] uppercase mb-1.5">
                  {t('grimoireTocTitle')}
                </div>
                <nav className="flex flex-col divide-y divide-[#9a713d]/25 border-y border-[#9a713d]/35" aria-label={t('grimoireTocAria')}>
                  {GRIMOIRE_CHAPTERS.map((ch, idx) => {
                    const active = idx === chapterIdx;
                    const chCopy = getGrimoireChapterCopy(ch.id, lang);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectChapter(idx)}
                        className={`flex items-center justify-between py-1.5 px-2 text-left transition-colors cursor-pointer font-skyrim-book text-[15px] sm:text-base ${
                          active
                            ? 'text-[#7f1d1d] font-bold bg-[#b45309]/10'
                            : 'text-[#3d2514] hover:text-[#7f1d1d] hover:bg-[#b45309]/5'
                        }`}
                      >
                        <span className="truncate">{chCopy.tocTitle}</span>
                        <span className="font-skyrim-display text-xs tracking-wider ml-2 shrink-0 opacity-80">
                          {active ? `◆ ${romanNumerals[idx]}` : romanNumerals[idx]}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Illuminated Drop Cap + Book Lore Prose */}
              <div className="font-skyrim-book text-[17px] sm:text-[18px] leading-[1.52] text-[#27160b]">
                <span
                  className="float-left mr-2.5 mt-0.5 px-2.5 py-0.5 font-gothic-blackletter text-4xl sm:text-[42px] leading-none text-[#7f1d1d] border border-[#b45309]/60 bg-[#edd39b]/60 shadow-xs"
                  aria-hidden="true"
                >
                  {copy.dropCap}
                </span>
                {copy.bodyText}
              </div>
            </div>

            {/* Bottom Page Effect Summary & Pagination */}
            <div className="mt-5 pt-3 border-t border-[#9a713d]/35">
              <div className="text-xs sm:text-[13px] font-skyrim-book font-semibold text-[#5c2511] mb-3">
                {copy.effectSummary}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs font-skyrim-display font-bold">
                <button
                  type="button"
                  disabled={chapterIdx === 0}
                  onClick={() => selectChapter(chapterIdx - 1)}
                  className="px-3 py-1.5 rounded border border-[#8b5a2b]/50 text-[#3b200e] hover:bg-[#8b5a2b]/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  {t('grimoirePrevBtn')}
                </button>
                <span className="text-[#6b3e1b] tracking-widest">
                  {t('grimoirePageCounter', { roman: romanNumerals[chapterIdx] })}
                </span>
                <button
                  type="button"
                  disabled={chapterIdx === GRIMOIRE_CHAPTERS.length - 1}
                  onClick={() => selectChapter(chapterIdx + 1)}
                  className="px-3 py-1.5 rounded border border-[#8b5a2b]/50 text-[#3b200e] hover:bg-[#8b5a2b]/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  {t('grimoireNextBtn')}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PAGE: Golden Seal of Solomon + Gothic Spell Incantation */}
          <div className="relative flex flex-col items-center justify-between p-5 sm:p-7 md:pl-9 text-center text-[#29170d]">
            <div className="w-full">
              <div className="text-[11px] font-skyrim-display font-bold tracking-[0.2em] text-[#6b3e1b] uppercase">
                {copy.chapterLabel}
              </div>
              <div className="mt-1 mb-2 font-gothic-blackletter text-2xl sm:text-[26px] leading-tight text-[#3a1808] tracking-wide">
                {chapter.latinFormula}
              </div>
            </div>

            {/* Golden Pentagram & Hebrew Seal of Solomon */}
            <SealOfSolomonSvg chapter={chapter} sealAria={t('grimoireSealAria')} />

            {/* Archaic Incantation Text */}
            <div className="w-full mt-2 pt-3 border-t border-[#9a713d]/35">
              <p className="font-skyrim-book italic font-semibold text-[16px] sm:text-[17px] leading-snug text-[#3d1c0c]">
                {copy.incantation}
              </p>
              <div className="mt-1.5 text-[11px] font-skyrim-display tracking-[0.14em] text-[#7c4a1d]">
                {t('grimoireFooterSeal')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Action Footer Outside Book Frame */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onCloseOnly}
          className="px-5 py-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-stone-600/80 text-stone-200 font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
        >
          {t('grimoireCloseBtn')}
        </button>
        <button
          type="button"
          onClick={onClaim}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_28px_rgba(251,191,36,0.6)] border border-amber-200 cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
        >
          {t('grimoireClaimBtn')}
        </button>
      </div>
    </div>
  );
};
