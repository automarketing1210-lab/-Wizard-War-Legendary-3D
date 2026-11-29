import { GameSave } from './types';

export type DailyMilestoneType =
  | 'spell_wind'
  | 'perk_point'
  | 'spell_arcane'
  | 'archmage_reliquary';

export interface DailyRewardsSave {
  streakDay: number;
  lastClaimDate: string | null;
  claimedDays: number[];
  cycleCount: number;
  lastClaimTimestamp: number;
}

export interface DailyRewardDay {
  day: number;
  coins: number;
  milestone?: DailyMilestoneType;
  fallbackCoins?: number;
  icon: string;
}

export interface DailyClaimResult {
  day: number;
  coinsGranted: number;
  milestoneExtra?: string;
}

export const DAILY_REWARD_SCHEDULE: DailyRewardDay[] = [
  { day: 1, coins: 50, icon: '🪙' },
  { day: 2, coins: 75, icon: '🪙' },
  { day: 3, coins: 100, icon: '🪙' },
  { day: 4, coins: 125, icon: '🪙' },
  { day: 5, coins: 150, icon: '🪙' },
  { day: 6, coins: 200, icon: '🪙' },
  { day: 7, coins: 400, milestone: 'spell_wind', fallbackCoins: 350, icon: '🌪️' },
  { day: 8, coins: 225, icon: '🪙' },
  { day: 9, coins: 250, icon: '🪙' },
  { day: 10, coins: 300, icon: '🪙' },
  { day: 11, coins: 325, icon: '🪙' },
  { day: 12, coins: 350, icon: '🪙' },
  { day: 13, coins: 400, icon: '🪙' },
  { day: 14, coins: 750, milestone: 'perk_point', fallbackCoins: 400, icon: '⚡' },
  { day: 15, coins: 450, icon: '🪙' },
  { day: 16, coins: 475, icon: '🪙' },
  { day: 17, coins: 500, icon: '🪙' },
  { day: 18, coins: 550, icon: '🪙' },
  { day: 19, coins: 600, icon: '🪙' },
  { day: 20, coins: 650, icon: '🪙' },
  { day: 21, coins: 1200, milestone: 'spell_arcane', fallbackCoins: 600, icon: '🔮' },
  { day: 22, coins: 700, icon: '🪙' },
  { day: 23, coins: 750, icon: '🪙' },
  { day: 24, coins: 800, icon: '🪙' },
  { day: 25, coins: 850, icon: '🪙' },
  { day: 26, coins: 900, icon: '🪙' },
  { day: 27, coins: 1000, icon: '🪙' },
  { day: 28, coins: 1100, icon: '🪙' },
  { day: 29, coins: 1250, icon: '🪙' },
  { day: 30, coins: 3500, milestone: 'archmage_reliquary', fallbackCoins: 1500, icon: '👑' }
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultDailyRewards(): DailyRewardsSave {
  return {
    streakDay: 0,
    lastClaimDate: null,
    claimedDays: [],
    cycleCount: 0,
    lastClaimTimestamp: 0
  };
}

export function normalizeDailyRewards(raw?: Partial<DailyRewardsSave> | null): DailyRewardsSave {
  const streakDay =
    typeof raw?.streakDay === 'number' && Number.isFinite(raw.streakDay)
      ? Math.max(0, Math.min(30, Math.floor(raw.streakDay)))
      : 0;
  const lastClaimDate =
    typeof raw?.lastClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastClaimDate)
      ? raw.lastClaimDate
      : null;
  const claimedDays = Array.isArray(raw?.claimedDays)
    ? Array.from(
        new Set(
          raw.claimedDays.filter(
            (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 30
          )
        )
      ).sort((a, b) => a - b)
    : [];
  const cycleCount =
    typeof raw?.cycleCount === 'number' && Number.isFinite(raw.cycleCount)
      ? Math.max(0, Math.floor(raw.cycleCount))
      : 0;
  const lastClaimTimestamp =
    typeof raw?.lastClaimTimestamp === 'number' && Number.isFinite(raw.lastClaimTimestamp)
      ? Math.max(0, Math.floor(raw.lastClaimTimestamp))
      : 0;
  return { streakDay, lastClaimDate, claimedDays, cycleCount, lastClaimTimestamp };
}

export function canClaimDailyToday(
  daily?: Partial<DailyRewardsSave> | null,
  todayKey: string = getLocalDateKey(),
  nowMs: number = Date.now()
): boolean {
  const norm = normalizeDailyRewards(daily);
  if (norm.lastClaimDate === todayKey) return false;
  if (norm.lastClaimTimestamp && nowMs < norm.lastClaimTimestamp) {
    return false;
  }
  return true;
}

export function getNextClaimDay(daily?: Partial<DailyRewardsSave> | null): number {
  const norm = normalizeDailyRewards(daily);
  if (norm.streakDay >= 30) return 1;
  return norm.streakDay + 1;
}

export function applyDailyRewardClaimToSave(
  save: GameSave,
  multiplier: 1 | 2 = 1,
  milestoneLabels?: Record<DailyMilestoneType, string>
): DailyClaimResult | null {
  const daily = normalizeDailyRewards(save.dailyRewards);
  const nowMs = Date.now();
  const todayKey = getLocalDateKey();
  if (!canClaimDailyToday(daily, todayKey, nowMs)) return null;

  const mult = multiplier === 2 ? 2 : 1;
  const isNewCycle = daily.streakDay >= 30;
  const targetDay = getNextClaimDay(daily);
  const entry = DAILY_REWARD_SCHEDULE[targetDay - 1] || DAILY_REWARD_SCHEDULE[0];

  let coinsGranted = entry.coins * mult;
  let milestoneExtra: string | undefined;

  if (!save.bag.scrolls) {
    save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
  }

  if (entry.milestone === 'spell_wind') {
    if (!save.unlocked.spells.wind) {
      save.unlocked.spells.wind = true;
      save.bag.cards.wind = (save.bag.cards.wind || 0) + 1;
      milestoneExtra = milestoneLabels?.spell_wind || 'Wind Spell';
    } else {
      const fb = entry.fallbackCoins || 350;
      coinsGranted += fb;
      milestoneExtra = `+${fb} 🪙`;
    }
  } else if (entry.milestone === 'perk_point') {
    save.perkPoints = (save.perkPoints || 0) + 1;
    save.skillPoints = (save.skillPoints || 0) + 1;
    milestoneExtra = milestoneLabels?.perk_point || '+1 Perk & +1 LP';
  } else if (entry.milestone === 'spell_arcane') {
    if (!save.unlocked.spells.arcane) {
      save.unlocked.spells.arcane = true;
      save.bag.cards.arcane = (save.bag.cards.arcane || 0) + 1;
      milestoneExtra = milestoneLabels?.spell_arcane || 'Arcane Spell';
    } else {
      const fb = entry.fallbackCoins || 600;
      coinsGranted += fb;
      milestoneExtra = `+${fb} 🪙`;
    }
  } else if (entry.milestone === 'archmage_reliquary') {
    save.perkPoints = (save.perkPoints || 0) + 1;
    save.bag.misc.gem = (save.bag.misc.gem || 0) + 2;
    save.bag.misc.key = (save.bag.misc.key || 0) + 2;
    save.bag.scrolls.fire = (save.bag.scrolls.fire || 0) + 1;
    save.bag.scrolls.lightning = (save.bag.scrolls.lightning || 0) + 1;
    save.bag.scrolls.necromancy = (save.bag.scrolls.necromancy || 0) + 1;
    milestoneExtra = milestoneLabels?.archmage_reliquary || 'Archmage Reliquary';
  }

  save.coins += coinsGranted;

  const nextClaimed = isNewCycle ? [targetDay] : Array.from(new Set([...daily.claimedDays, targetDay])).sort((a, b) => a - b);
  save.dailyRewards = {
    streakDay: targetDay,
    lastClaimDate: todayKey,
    claimedDays: nextClaimed,
    cycleCount: isNewCycle ? daily.cycleCount + 1 : daily.cycleCount,
    lastClaimTimestamp: nowMs
  };
  save.daily = {
    last: new Date().toDateString(),
    streak: targetDay + save.dailyRewards.cycleCount * 30,
    adDoubledDate: mult === 2 ? new Date().toDateString() : save.daily?.adDoubledDate
  };

  return { day: targetDay, coinsGranted, milestoneExtra };
}
