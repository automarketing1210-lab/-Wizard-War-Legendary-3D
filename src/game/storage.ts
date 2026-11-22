import { GameSave, SaveSlot } from './types';
import {
  GAME_ID,
  SAVE_KEY,
  SAVE_TMP_KEY,
  SAVE_CORRUPT_BACKUP_KEY,
  getDefaultSave,
  resetQuestsIfNeeded,
  saveManager,
  saveGame,
  loadGame,
  hasSavedGame,
  deleteSavedGame,
  startNewGame,
  getSaveInfo,
  exportSave,
  importSave
} from './saveManager';

export {
  GAME_ID,
  SAVE_KEY,
  SAVE_TMP_KEY,
  SAVE_CORRUPT_BACKUP_KEY,
  getDefaultSave,
  resetQuestsIfNeeded,
  saveManager,
  saveGame,
  loadGame,
  hasSavedGame,
  deleteSavedGame,
  startNewGame,
  getSaveInfo,
  exportSave,
  importSave
};

export const SLOTS_KEY = SAVE_KEY;

export function loadSave(): GameSave {
  return saveManager.loadGame().payload.permanent;
}

export function persistSave(save: GameSave, reason = 'game_update'): void {
  saveManager.saveGame(reason, { permanent: save });
}

export function getSaveSlots(): SaveSlot[] {
  return saveManager.getNamedSlots();
}

export function saveToNewNamedSlot(save: GameSave): SaveSlot {
  return saveManager.saveToNewNamedSlot(save);
}

export function loadFromSlot(slot: SaveSlot): GameSave | null {
  const env = saveManager.loadFromSlot(slot);
  return env ? env.payload.permanent : null;
}

export function deleteSaveSlot(slotId: string): void {
  saveManager.deleteSaveSlot(slotId);
}
