import React, { useState } from 'react';
import { GameSave } from '../game/types';
import {
  SPELLS,
  WANDS,
  PETS,
  ARMOR,
  SKINS,
  ANCIENT_TOMES,
  ELEMENTAL_SCROLLS,
  ElementalScrollId,
  PRICES,
  IN_APP_PACKS,
  InAppPackDef,
  MENU_AD_DAILY_LIMIT,
  MENU_AD_REWARD_COINS
} from '../game/constants';
import { Sound } from '../game/sound';
import { persistSave } from '../game/storage';
import { useTranslation } from '../game/i18n';
import {
  getAncientTomeInfo,
  getArmorInfo,
  getPetName,
  getScrollInfo,
  getSkinName,
  getSpellName,
  getTierName,
  getWandName
} from '../game/i18nCatalogs';

export type ShopTabId =
  | 'treasury'
  | 'books'
  | 'mastery'
  | 'tomes'
  | 'scrolls'
  | 'wands'
  | 'pets'
  | 'armor'
  | 'potions'
  | 'skins'
  | 'forge';

interface ShopModalProps {
  save: GameSave;
  initialTab?: ShopTabId;
  onClose: () => void;
  onRefresh: () => void;
  onUpdateSave?: (updater: (s: GameSave) => void) => void;
  onWatchMenuAd?: () => void;
  onRequestPurchase?: (pack: InAppPackDef) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  initialTab = 'books',
  onClose,
  onRefresh,
  onUpdateSave,
  onWatchMenuAd,
  onRequestPurchase
}) => {
  const { lang, t } = useTranslation();
  const [shopTab, setShopTab] = useState<ShopTabId>(initialTab);

  const mutateSave = (updater: (s: GameSave) => void) => {
    if (onUpdateSave) {
      onUpdateSave(updater);
    } else {
      updater(save);
      persistSave(save);
      onRefresh();
    }
  };

  const buySpell = (key: string, price: number) => {
    if (save.coins < price) return;
    mutateSave(s => {
      s.coins -= price;
      s.unlocked.spells[key] = true;
      s.activeSpell = key;
    });
    Sound.coin();
  };

  const activateSpell = (key: string) => {
    mutateSave(s => {
      s.activeSpell = key;
    });
    Sound.power();
  };

  const upgradeMastery = (key: string, nextLvl: number, cost: number) => {
    if (save.coins < cost) return;
    mutateSave(s => {
      s.coins -= cost;
      if (!s.spellMastery) s.spellMastery = {};
      s.spellMastery[key] = nextLvl;
    });
    Sound.level();
  };

  const buyAncientTome = (tomeKey: string, cost: number) => {
    if (save.coins < cost) return;
    mutateSave(s => {
      s.coins -= cost;
      if (!s.ancientTomes) s.ancientTomes = {};
      s.ancientTomes[tomeKey] = 1;
    });
    Sound.tome();
  };

  const buyWand = (lvl: number, price: number) => {
    if (save.coins < price) return;
    mutateSave(s => {
      s.coins -= price;
      s.unlocked.wands[lvl] = true;
      s.activeWand = lvl;
    });
    Sound.coin();
  };

  const equipWand = (lvl: number) => {
    mutateSave(s => {
      s.activeWand = lvl;
    });
    Sound.power();
  };

  const buyArmor = (slot: string, lvl: number, price: number) => {
    if (save.coins < price) return;
    mutateSave(s => {
      s.coins -= price;
      s.unlocked.armor[slot][lvl] = true;
      s.armor[slot as keyof typeof s.armor] = lvl;
    });
    Sound.coin();
  };

  const buySkin = (id: string, cost: number) => {
    if (save.coins < cost) return;
    mutateSave(s => {
      s.coins -= cost;
      s.unlocked.skins[id] = true;
      s.activeSkin = id;
    });
    Sound.coin();
  };

  const equipSkin = (id: string) => {
    mutateSave(s => {
      s.activeSkin = id;
    });
    Sound.power();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-[920px] max-w-full max-h-[92vh] flex flex-col bg-gradient-to-br from-[#2a174d] to-[#120824] border border-amber-400/50 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h2 className="text-2xl font-black text-amber-400 tracking-wider">
              {t('shopTitle')}
            </h2>
            <div className="text-xs text-purple-300">
              {t('shopSubtitle')}
            </div>
          </div>
          <div className="text-amber-300 font-black text-sm bg-amber-950/60 px-4 py-1.5 rounded-full border border-amber-500">
            🪙 {save.coins}
          </div>
        </div>

        {/* Shop Tabs */}
        <div className="flex gap-1.5 flex-wrap mb-3.5">
          {(
            [
              ['treasury', t('shopTabTreasury')],
              ['books', t('shopTabBooks')],
              ['mastery', t('shopTabMastery')],
              ['tomes', t('shopTabTomes')],
              ['scrolls', t('shopTabScrolls')],
              ['wands', t('shopTabWands')],
              ['pets', t('shopTabPets')],
              ['armor', t('shopTabArmor')],
              ['potions', t('shopTabPotions')],
              ['skins', t('shopTabSkins')],
              ['forge', t('shopTabForge')]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setShopTab(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
                shopTab === key
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : key === 'treasury'
                    ? 'bg-amber-950/60 text-amber-200 border border-amber-500/45 hover:bg-amber-900/60'
                    : 'bg-purple-950/60 text-purple-200 border border-purple-500/30 hover:bg-purple-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="flex flex-col gap-2 min-h-[300px]">
          {/* 0. Treasury: Free Ad Coins + In-Game Packs */}
          {shopTab === 'treasury' && (() => {
            const today = new Date().toDateString();
            const adUsed = save.monetization?.menuAdDate === today ? (save.monetization?.menuAdCount || 0) : 0;
            const adLeft = Math.max(0, MENU_AD_DAILY_LIMIT - adUsed);

            return (
              <div className="flex flex-col gap-3">
                {/* Free Coins via Rewarded Ad */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-purple-950/85 via-indigo-950/80 to-black/60 border border-purple-400/50">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">📺</span>
                    <div>
                      <div className="font-black text-sm text-amber-300">{t('treasuryAdBannerTitle')}</div>
                      <div className="text-xs text-purple-200/90 mt-0.5 tabular-nums">
                        {t('treasuryAdBannerDesc', {
                          coins: MENU_AD_REWARD_COINS,
                          left: adLeft,
                          limit: MENU_AD_DAILY_LIMIT
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={adLeft <= 0 || !onWatchMenuAd}
                    onClick={() => onWatchMenuAd?.()}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-400 text-white font-black text-xs cursor-pointer shadow-md whitespace-nowrap tabular-nums"
                  >
                    {adLeft > 0 ? t('treasuryAdWatchBtn', { coins: MENU_AD_REWARD_COINS }) : t('menuFreeCoinsLimitBtn', { limit: MENU_AD_DAILY_LIMIT })}
                  </button>
                </div>

                {/* Coin & Starter Packs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {IN_APP_PACKS.map(pack => {
                    const isStarter = pack.id === 'starter_archmage';
                    const starterClaimed = isStarter && Boolean(save.monetization?.starterBundleClaimed);
                    const totalCoins = pack.coins + (pack.bonusCoins || 0);
                    const titleKey =
                      pack.id === 'starter_archmage'
                        ? 'packStarterName'
                        : pack.id === 'coin_pouch'
                          ? 'packPouchName'
                          : pack.id === 'coin_chest'
                            ? 'packChestName'
                            : 'packVaultName';
                    const descKey =
                      pack.id === 'starter_archmage'
                        ? 'packStarterDesc'
                        : pack.id === 'coin_pouch'
                          ? 'packPouchDesc'
                          : pack.id === 'coin_chest'
                            ? 'packChestDesc'
                            : 'packVaultDesc';

                    return (
                      <div
                        key={pack.id}
                        className={`flex flex-col justify-between gap-3 p-4 rounded-2xl bg-gradient-to-br ${pack.accent} border`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="text-3xl leading-none mt-0.5">{pack.icon}</span>
                            <div>
                              <div className="font-black text-sm text-amber-200">{t(titleKey)}</div>
                              <div className="text-[11px] text-slate-300/90 mt-1">{t(descKey)}</div>
                              <div className="mt-2 flex items-center gap-2 text-xs font-mono font-black text-amber-400 tabular-nums">
                                <span>+{totalCoins} 🪙</span>
                                {pack.oneTime ? (
                                  <span className="text-[10px] font-sans text-amber-200/80">· {t('packOneTimeBadge')}</span>
                                ) : pack.bonusCoins ? (
                                  <span className="text-[10px] font-sans text-emerald-300">· {t('packBonusBadge', { bonus: pack.bonusCoins })}</span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>

                        {starterClaimed ? (
                          <div className="w-full min-h-[42px] rounded-xl bg-emerald-950/60 border border-emerald-500/60 text-emerald-300 font-black text-xs flex items-center justify-center">
                            {t('packOwnedBadge')}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestPurchase?.(pack)}
                            className="w-full min-h-[44px] py-2 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-xs cursor-pointer shadow active:scale-[0.98] transition-all whitespace-nowrap tabular-nums"
                          >
                            {t('packBuyPriceBtn', { price: pack.priceLabels[lang] })}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 1. Books / Elements */}
          {shopTab === 'books' &&
            Object.entries(SPELLS).map(([key, sp]) => {
              const unlocked = save.unlocked.spells[key];
              const active = save.activeSpell === key && unlocked;
              const price = PRICES.spell[key] || 0;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{sp.icon}</span>
                    <div>
                      <div className="font-bold text-sm" style={{ color: sp.c2 }}>
                        {getSpellName(key, lang)}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t('shopSpellStats', { dmg: sp.dmg, spd: sp.spd, mana: sp.mana })}
                      </div>
                    </div>
                  </div>
                  {active ? (
                    <span className="text-xs font-bold text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg border border-amber-400">
                      {t('shopActiveBadge')}
                    </span>
                  ) : unlocked ? (
                    <button
                      onClick={() => activateSpell(key)}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopActivateBtn')}
                    </button>
                  ) : (
                    <button
                      disabled={save.coins < price}
                      onClick={() => buySpell(key, price)}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopBuyBtn', { price })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 2. Spell Mastery (1 -> 5) */}
          {shopTab === 'mastery' &&
            Object.entries(SPELLS).map(([key, sp]) => {
              const curLvl = save.spellMastery?.[key] || 1;
              const isMax = curLvl >= 5;
              const nextCost = [0, 150, 300, 600, 1200][curLvl] || 500;
              const spellTitle = getSpellName(key, lang);

              return (
                <div
                  key={key}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-purple-500/30"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{sp.icon}</span>
                    <div>
                      <div className="font-bold text-sm flex items-center gap-2">
                        <span style={{ color: sp.c2 }}>{t('shopMasteryPrefix', { name: spellTitle })}</span>
                        <span className="text-amber-400 font-mono text-xs">{t('shopMasteryLvl', { lvl: curLvl })}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {curLvl === 1 && t('shopMasteryD1')}
                        {curLvl === 2 && t('shopMasteryD2')}
                        {curLvl === 3 && t('shopMasteryD3')}
                        {curLvl === 4 && t('shopMasteryD4')}
                        {curLvl === 5 && t('shopMasteryD5')}
                      </div>
                    </div>
                  </div>

                  {isMax ? (
                    <span className="text-xs font-black text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg border border-amber-400">
                      {t('shopMaxBadge')}
                    </span>
                  ) : (
                    <button
                      disabled={save.coins < nextCost}
                      onClick={() => upgradeMastery(key, curLvl + 1, nextCost)}
                      className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:from-slate-700 disabled:to-slate-800 text-slate-950 font-black text-xs rounded-xl shadow cursor-pointer whitespace-nowrap"
                    >
                      {t('shopUpgradeToLvl', { lvl: curLvl + 1, cost: nextCost })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 3. Ancient Tomes */}
          {shopTab === 'tomes' &&
            Object.entries(ANCIENT_TOMES).map(([tKey, tome]) => {
              const isAltarRelic = tKey === 'altar_grimoire';
              const owned = Boolean(save.ancientTomes?.[tKey] || (isAltarRelic && save.altarGrimoireClaimed));
              const tomeInfo = getAncientTomeInfo(tKey, lang);
              return (
                <div
                  key={tKey}
                  className={`flex items-center justify-between p-3.5 rounded-xl bg-black/40 border ${
                    isAltarRelic && owned
                      ? 'border-amber-400/70 bg-amber-950/20'
                      : 'border-purple-500/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{tome.icon}</span>
                    <div>
                      <div className="font-bold text-sm text-amber-300 flex items-center gap-2">
                        <span>{tomeInfo.name}</span>
                        {isAltarRelic && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200">
                            {t('shopAltarRelicBadge')}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">{tomeInfo.desc}</div>
                      <div className="text-[11px] text-cyan-300 font-bold mt-1">
                        {t('shopEffectPrefix', { text: tomeInfo.bonusText })}
                      </div>
                    </div>
                  </div>

                  {owned ? (
                    <span className="text-xs font-black text-emerald-400 bg-emerald-950/60 px-3 py-1.5 rounded-lg border border-emerald-500 whitespace-nowrap">
                      {isAltarRelic ? t('shopAltarClaimedBadge') : t('shopStudiedBadge')}
                    </span>
                  ) : isAltarRelic ? (
                    <span className="text-[11px] font-bold text-amber-300 bg-amber-950/60 px-3 py-1.5 rounded-lg border border-amber-500/50 text-right max-w-[200px]">
                      {t('shopReadAtAltar')}
                    </span>
                  ) : (
                    <button
                      disabled={save.coins < tome.cost}
                      onClick={() => buyAncientTome(tKey, tome.cost)}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 text-white font-bold text-xs rounded-xl shadow cursor-pointer whitespace-nowrap"
                    >
                      {t('shopLearnBtn', { cost: tome.cost })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 3.5 Elemental Scrolls from the Altar Grimoire */}
          {shopTab === 'scrolls' && (
            <div className="flex flex-col gap-2.5">
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  save.altarGrimoireClaimed
                    ? 'bg-amber-950/35 border-amber-400/60'
                    : 'bg-purple-950/40 border-purple-500/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl">📖</span>
                  <div>
                    <div className="font-black text-sm text-amber-300">
                      {t('shopAltarBannerTitle')}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {save.altarGrimoireClaimed
                        ? t('shopAltarBannerClaimed')
                        : t('shopAltarBannerUnclaimed')}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-black px-3 py-1.5 rounded-lg border whitespace-nowrap ${
                    save.altarGrimoireClaimed
                      ? 'text-emerald-300 bg-emerald-950/60 border-emerald-500'
                      : 'text-amber-300 bg-black/50 border-amber-500/50'
                  }`}
                >
                  {save.altarGrimoireClaimed ? t('shopInShopBadge') : t('shopOnAltarBadge')}
                </span>
              </div>

              {(Object.keys(ELEMENTAL_SCROLLS) as ElementalScrollId[]).map(sId => {
                const sc = ELEMENTAL_SCROLLS[sId];
                const scInfo = getScrollInfo(sId, lang);
                const qty = save.bag?.scrolls?.[sId] || 0;
                const unlocked = Boolean(save.altarGrimoireClaimed || qty > 0);
                return (
                  <div
                    key={sId}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-purple-500/30"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{sc.icon}</span>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2" style={{ color: sc.color }}>
                          <span>{scInfo.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-black/60 border border-white/10 text-slate-300">
                            {scInfo.school}
                          </span>
                          <span className="text-xs font-mono text-amber-300">{t('shopInBagCount', { count: qty })}</span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">{scInfo.desc}</div>
                        <div className="text-[11px] text-cyan-300 font-bold mt-1">
                          {t('shopCombatUsePrefix', { text: scInfo.effectText })}
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        disabled={save.coins < sc.cost}
                        onClick={() => {
                          if (save.coins < sc.cost) return;
                          mutateSave(s => {
                            s.coins -= sc.cost;
                            if (!s.bag.scrolls) s.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
                            s.bag.scrolls[sId] = (s.bag.scrolls[sId] || 0) + 1;
                          });
                          Sound.coin();
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        {t('shopBuyMoreBtn', { cost: sc.cost })}
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap">
                        {t('shopLockedByGrimoire')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. Wands */}
          {shopTab === 'wands' &&
            [1, 2, 3, 4, 5].map(l => {
              const w = WANDS[l];
              const unlocked = save.unlocked.wands[l];
              const active = save.activeWand === l;
              const price = PRICES.wand[l as 1 | 2 | 3 | 4 | 5];
              return (
                <div
                  key={l}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{w.icon}</span>
                    <div>
                      <div className="font-bold text-sm" style={{ color: w.color }}>
                        {t('shopWandLvl', { name: getWandName(l, lang), lvl: l })}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t('shopWandStats', { dmg: w.dmg, count: w.count })}
                      </div>
                    </div>
                  </div>
                  {active ? (
                    <span className="text-xs font-bold text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg border border-amber-400">
                      {t('shopEquippedHandBadge')}
                    </span>
                  ) : unlocked ? (
                    <button
                      onClick={() => equipWand(l)}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopEquipBtn')}
                    </button>
                  ) : (
                    <button
                      disabled={save.coins < price}
                      onClick={() => buyWand(l, price)}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopBuyBtn', { price })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 5. Pets */}
          {shopTab === 'pets' &&
            Object.entries(PETS).map(([pKey, p]) => {
              const lvl = save.pets[pKey] || 0;
              const nextLvl = lvl + 1;
              const cost = [0, 120, 280, 600][nextLvl] || 300;
              const isMax = lvl >= 3;

              return (
                <div
                  key={pKey}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{p.icon}</span>
                    <div>
                      <div className="font-bold text-sm" style={{ color: p.color }}>
                        {getPetName(pKey, lang)} {lvl > 0 ? `(${t('hudLevelShort')} ${lvl})` : ''}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t('shopPetStats', { dmg: p.dmg + lvl, hp: p.hp * (lvl || 1) })} {p.fly ? t('shopPetFly') : ''}
                      </div>
                    </div>
                  </div>

                  {isMax ? (
                    <span className="text-xs font-bold text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg">
                      {t('shopMaxBadge')}
                    </span>
                  ) : (
                    <button
                      disabled={save.coins < cost}
                      onClick={() => {
                        if (save.coins >= cost) {
                          mutateSave(s => {
                            s.coins -= cost;
                            s.pets[pKey] = nextLvl;
                          });
                          Sound.coin();
                        }
                      }}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {lvl === 0 ? t('shopSummonBtn', { cost }) : t('shopUpgradeBtn', { cost })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 6. Armor */}
          {shopTab === 'armor' &&
            (['boots', 'cloak', 'ring', 'amulet'] as const).map(slot => {
              const arm = ARMOR[slot];
              const armInfo = getArmorInfo(slot, lang);
              const curLvl = save.armor[slot] || 0;
              const nextLvl = curLvl + 1;
              const price = nextLvl <= 4 ? PRICES.armor[slot][nextLvl] : 0;
              const isMax = curLvl >= 4;

              return (
                <div
                  key={slot}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{arm.icon}</span>
                    <div>
                      <div className="font-bold text-sm text-cyan-300">
                        {armInfo.name} {curLvl > 0 ? `(${t('hudLevelShort')} ${curLvl}: ${getTierName(curLvl, lang)})` : ''}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t('shopArmorStat', { desc: armInfo.desc, val: arm.b[curLvl || 1] })}
                      </div>
                    </div>
                  </div>

                  {isMax ? (
                    <span className="text-xs font-bold text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg">
                      {t('shopMaxBadge')}
                    </span>
                  ) : (
                    <button
                      disabled={save.coins < price}
                      onClick={() => buyArmor(slot, nextLvl, price)}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopUpgradeBtn', { cost: price })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 7. Potions */}
          {shopTab === 'potions' &&
            [1, 2, 3].map(l => {
              const price = PRICES.potion[l as 1 | 2 | 3];
              const names = [t('shopPotionNames1'), t('shopPotionNames2'), t('shopPotionNames3')];
              const pCount = save.bag.potions[`heal${l}`] || 0;

              return (
                <div
                  key={l}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">🧪</span>
                    <div>
                      <div className="font-bold text-sm text-emerald-300">{names[l - 1]}</div>
                      <div className="text-xs text-slate-400">{t('shopInBagCount', { count: pCount })}</div>
                    </div>
                  </div>
                  <button
                    disabled={save.coins < price}
                    onClick={() => {
                      if (save.coins >= price) {
                        mutateSave(s => {
                          s.coins -= price;
                          s.bag.potions[`heal${l}`] = (s.bag.potions[`heal${l}`] || 0) + 1;
                        });
                        Sound.coin();
                      }
                    }}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                  >
                    {t('shopBuyBtn', { price })}
                  </button>
                </div>
              );
            })}

          {/* 8. Skins (Brutal Evolution & Outfits) */}
          {shopTab === 'skins' &&
            Object.entries(SKINS).map(([sKey, sk]) => {
              const unlocked = save.unlocked.skins[sKey];
              const active = save.activeSkin === sKey;

              return (
                <div
                  key={sKey}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-purple-500/20"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-lg"
                      style={{
                        background: sk.robe2,
                        borderColor: sk.trim,
                        boxShadow: `0 0 15px ${sk.glow}`
                      }}
                    >
                      🧙
                    </div>
                    <div>
                      <div className="font-bold text-sm" style={{ color: sk.glow }}>
                        {getSkinName(sKey, lang)}
                      </div>
                      <div className="text-xs text-slate-400">
                        {sk.horns && t('shopSkinHorns')}
                        {sk.crown && t('shopSkinCrown')}
                        {t('shopSkinGlow', { glow: sk.glow })}
                      </div>
                    </div>
                  </div>

                  {active ? (
                    <span className="text-xs font-black text-amber-400 bg-amber-400/20 px-3 py-1.5 rounded-lg border border-amber-400">
                      {t('shopEquippedSkinBadge')}
                    </span>
                  ) : unlocked ? (
                    <button
                      onClick={() => equipSkin(sKey)}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopEquipBtn')}
                    </button>
                  ) : (
                    <button
                      disabled={save.coins < sk.cost}
                      onClick={() => buySkin(sKey, sk.cost)}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      {t('shopBuyBtn', { price: sk.cost })}
                    </button>
                  )}
                </div>
              );
            })}

          {/* 9. Forge */}
          {shopTab === 'forge' && (
            <div className="p-4 bg-black/40 rounded-xl border border-purple-500/30 text-center">
              <div className="text-base font-bold text-amber-400 mb-2">{t('shopForgeTitle')}</div>
              <p className="text-xs text-purple-200 mb-4">
                {t('shopForgeDesc')}
              </p>
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map(l => {
                  const count = save.bag.wands[l] || 0;
                  return (
                    <div
                      key={l}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-purple-950/30 border border-purple-500/20"
                    >
                      <span className="text-xs font-bold text-amber-300">
                        {t('shopForgeRow', { name: getWandName(l, lang), lvl: l, count })}
                      </span>
                      <button
                        disabled={count < 3}
                        onClick={() => {
                          if (count >= 3) {
                            mutateSave(s => {
                              s.bag.wands[l] -= 3;
                              s.bag.wands[l + 1] = (s.bag.wands[l + 1] || 0) + 1;
                              s.unlocked.wands[l + 1] = true;
                            });
                            Sound.merge();
                          }
                        }}
                        className="px-3 py-1 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        {t('shopForgeMergeBtn', { next: l + 1 })}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-4 py-2.5 bg-purple-900/60 hover:bg-purple-800 text-white font-bold text-xs rounded-xl border border-purple-400/30 cursor-pointer"
        >
          {t('savesBackBtn')}
        </button>
      </div>
    </div>
  );
};
