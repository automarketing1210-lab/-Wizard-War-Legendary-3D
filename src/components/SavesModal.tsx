import React, { useState, useEffect, useRef } from 'react';
import { GameSave, SaveEnvelopeV2, SaveSlot } from '../game/types';
import {
  deleteSaveSlot,
  deleteSavedGame,
  exportSave,
  getSaveInfo,
  getSaveSlots,
  importSave,
  loadFromSlot,
  persistSave,
  saveToNewNamedSlot
} from '../game/storage';
import { Sound } from '../game/sound';
import { useTranslation } from '../game/i18n';
import { getDefaultNickname } from '../game/i18nCatalogs';

interface SavesModalProps {
  save: GameSave;
  onClose: () => void;
  onLoaded: (newSave: GameSave, envelope?: SaveEnvelopeV2) => void;
  onCareerReset: (freshSave: GameSave) => void;
}

export const SavesModal: React.FC<SavesModalProps> = ({
  save,
  onClose,
  onLoaded,
  onCareerReset
}) => {
  const { lang, meta, t } = useTranslation();
  const defaultNick = getDefaultNickname(lang);
  const [nickname, setNickname] = useState(save.nickname || defaultNick);
  const [slots, setSlots] = useState<SaveSlot[]>([]);
  const [copiedJson, setCopiedJson] = useState(false);
  const [importText, setImportText] = useState('');
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState<0 | 1>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const saveInfo = getSaveInfo();

  useEffect(() => {
    setSlots(getSaveSlots());
  }, []);

  const showNotice = (text: string, isError = false) => {
    setMessage({ text, isError });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const handleCreateSave = () => {
    const cleanNick = nickname.replace(/[<>]/g, '').trim().slice(0, 24) || defaultNick;
    const nextSave = { ...save, nickname: cleanNick };
    persistSave(nextSave, 'manual');
    const newSlot = saveToNewNamedSlot(nextSave);
    setSlots(getSaveSlots());
    onLoaded(nextSave);
    Sound.coin();
    const kb = Math.max(0.1, Math.round((newSlot.data.length / 1024) * 10) / 10);
    showNotice(t('savesNoticeSavedSlot', { name: newSlot.saveName, kb }));
  };

  const handleLoadSlot = (slot: SaveSlot) => {
    const loaded = loadFromSlot(slot);
    if (loaded) {
      Sound.power();
      onLoaded(loaded);
      showNotice(t('savesNoticeSlotLoaded', { name: slot.saveName }));
    } else {
      showNotice(t('savesNoticeSlotCorrupt'), true);
    }
  };

  const handleDeleteSlot = (id: string) => {
    deleteSaveSlot(id);
    setSlots(getSaveSlots());
    Sound.hit();
  };

  const handleExportJson = () => {
    const json = exportSave();
    navigator.clipboard?.writeText(json).then(
      () => {
        setCopiedJson(true);
        window.setTimeout(() => setCopiedJson(false), 3000);
      },
      () => {
        setImportText(json);
        showNotice(t('savesNoticeJsonFallback'));
      }
    );
  };

  const handleDownloadJson = () => {
    const json = exportSave();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playgamefree-wizard-war-3d-save-v2-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Sound.coin();
    showNotice(t('savesNoticeDownloaded'));
  };

  const handleImportJson = (rawOverride?: string) => {
    const target = rawOverride ?? importText;
    const res = importSave(target);
    if (res.ok && res.envelope) {
      Sound.power();
      onLoaded(res.envelope.payload.permanent, res.envelope);
      setSlots(getSaveSlots());
      setImportText('');
      showNotice(t('savesNoticeImported'));
    } else {
      showNotice(res.error || t('savesNoticeImportErr'), true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmHardReset = () => {
    const freshEnvelope = deleteSavedGame();
    setSlots([]);
    setConfirmResetStep(0);
    setNickname(freshEnvelope.payload.permanent.nickname);
    Sound.hit();
    onCareerReset(freshEnvelope.payload.permanent);
    showNotice(t('savesNoticeCareerReset'));
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-[740px] max-w-full max-h-[92vh] flex flex-col bg-gradient-to-br from-[#23133f] to-[#100720] border border-amber-400/45 rounded-2xl p-5 sm:p-6 shadow-2xl overflow-y-auto">
        <div className="flex flex-wrap justify-between items-baseline gap-2 mb-3">
          <h2 className="text-xl sm:text-2xl font-black text-amber-300 tracking-wider">
            {t('savesTitle')}
          </h2>
          <div className="text-xs text-slate-300/80 font-mono tabular-nums">
            {t('gameTitle')} · v{saveInfo.schemaVersion} · {saveInfo.updatedAt ? t('savesUpdated', { time: new Date(saveInfo.updatedAt).toLocaleTimeString(meta.locale) }) : t('savesNotSaved')}
          </div>
        </div>

        {message && (
          <div
            className={`p-2.5 my-2 rounded-xl border text-xs font-bold text-center ${
              message.isError
                ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Local Profile & Quick Save Bar (strictly local profile, no fake OAuth) */}
        <div className="p-4 bg-black/40 rounded-xl border border-purple-500/25 my-2">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-1.5">
            <label className="block text-xs font-bold text-slate-200">
              {t('savesProfileLabel')}
            </label>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {saveInfo.evoName} · {t('hudLevelShort')} {saveInfo.playerLevel} · {saveInfo.coins} 🪙
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="flex-1 px-3.5 py-2 bg-purple-950/60 border border-purple-500/40 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              placeholder={t('savesNickPlaceholder')}
            />
            <button
              type="button"
              onClick={handleCreateSave}
              className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-colors"
            >
              {t('savesSaveNowBtn')}
            </button>
          </div>
          {saveInfo.corruptedBackupPresent && (
            <p className="text-[11px] text-amber-300/80 mt-2">
              {t('savesCorruptBackupNotice')}
            </p>
          )}
        </div>

        {/* Save Slots List */}
        <div className="my-3">
          <div className="text-xs font-bold text-slate-300 mb-2">
            {t('savesSlotsHeader', { count: slots.length })}
          </div>

          {slots.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-400 bg-black/25 rounded-xl border border-dashed border-purple-500/30">
              {t('savesSlotsEmpty')}
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-52 overflow-y-auto">
              {slots.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-purple-950/30 border border-purple-500/20 hover:border-amber-400/50 transition-all"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-amber-300 truncate">{s.saveName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                      {s.dateStr} {s.timeStr} · {s.evoName} · {s.coins} {t('menuCoinsUnit')}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadSlot(s)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {t('savesLoadSlotBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(s.id)}
                      aria-label={t('savesDeleteSlotAria', { name: s.saveName })}
                      className="px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-rose-200 font-bold text-xs rounded-lg cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* JSON Export / Import */}
        <div className="p-3.5 bg-black/35 rounded-xl border border-purple-500/20 my-2 space-y-2.5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <span className="text-xs font-bold text-slate-200">{t('savesExportImportTitle')}</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap"
              >
                {copiedJson ? t('savesCopiedBtn') : t('savesCopyJsonBtn')}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap border border-slate-600"
              >
                {t('savesDownloadJsonBtn')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap border border-slate-600"
              >
                {t('savesChooseFileBtn')}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={t('savesImportPlaceholder')}
              className="flex-1 px-3 py-1.5 bg-black/55 border border-purple-500/30 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={() => handleImportJson()}
              disabled={!importText.trim()}
              className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap"
            >
              {t('savesImportBtn')}
            </button>
          </div>
        </div>

        {/* Dangerous Full Career Reset with Double Confirmation */}
        <div className="p-3.5 bg-rose-950/25 rounded-xl border border-rose-500/35 my-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-rose-200">{t('savesDangerTitle')}</div>
              <div className="text-[11px] text-rose-200/70">
                {t('savesDangerDesc')}
              </div>
            </div>
            {confirmResetStep === 0 ? (
              <button
                type="button"
                onClick={() => setConfirmResetStep(1)}
                className="px-4 py-2 bg-rose-900/70 hover:bg-rose-800 border border-rose-500/50 text-rose-100 font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                {t('savesResetBtn')}
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmHardReset}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {t('savesResetConfirmBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(0)}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {t('savesCancelBtn')}
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-2 py-2.5 bg-purple-900/60 hover:bg-purple-800 text-white font-bold text-xs rounded-xl border border-purple-400/30 cursor-pointer"
        >
          {t('savesBackBtn')}
        </button>
      </div>
    </div>
  );
};
