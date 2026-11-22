import React, { useEffect, useState } from 'react';
import { GameLanguage, useTranslation } from '../game/i18n';
import { DialogOption, getMageDialog } from '../game/rpgWorldData';
import { GameSave, NpcMageKey } from '../game/types';

interface NpcDialogModalProps {
  npcKey: NpcMageKey;
  save: GameSave;
  lang: GameLanguage;
  onSelectOption: (opt: DialogOption) => void;
  onClose: () => void;
}

export const NpcDialogModal: React.FC<NpcDialogModalProps> = ({
  npcKey,
  save,
  lang,
  onSelectOption,
  onClose
}) => {
  const { t } = useTranslation();
  const dialog = getMageDialog(npcKey, save, lang);
  const [replyText, setReplyText] = useState<string>(dialog.greeting);

  useEffect(() => {
    setReplyText(dialog.greeting);
  }, [npcKey, dialog.greeting]);

  return (
    <div
      onPointerDown={e => e.stopPropagation()}
      className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
    >
      <div
        style={{ borderColor: dialog.accentColor }}
        className="w-[620px] max-w-full max-h-[88dvh] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#1f1812] via-[#120e0a] to-[#0a0806] border-2 p-4 sm:p-6 shadow-[0_24px_65px_rgba(0,0,0,0.95)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-amber-800/50 pb-3 mb-3">
          <div>
            <div
              style={{ color: dialog.accentColor }}
              className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] font-serif"
            >
              {dialog.speakerTitle}
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-serif text-amber-100 mt-0.5">
              {dialog.speakerName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-stone-900/80 hover:bg-stone-800 border border-amber-700/50 text-amber-200 font-bold cursor-pointer"
            aria-label={t('bagCloseBtn')}
          >
            ✕
          </button>
        </div>

        {/* Speech Bubble */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-black/55 border border-amber-700/40 text-xs sm:text-sm text-stone-100 leading-relaxed font-serif mb-4">
          «{replyText}»
        </div>

        {/* Dialog Choices */}
        <div className="flex flex-col gap-2">
          {dialog.options.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (opt.action === 'close') {
                  onClose();
                  return;
                }
                setReplyText(opt.responseText);
                onSelectOption(opt);
              }}
              className={`min-h-[44px] w-full text-left px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                opt.action === 'close'
                  ? 'bg-stone-900/70 hover:bg-stone-800 border-stone-700 text-stone-300'
                  : 'bg-[#281b10]/90 hover:bg-[#3a2716] border-amber-600/70 hover:border-amber-400 text-amber-100 shadow-md active:scale-[0.99]'
              }`}
            >
              <span>{opt.label}</span>
              <span className="text-amber-400 text-xs shrink-0">›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
