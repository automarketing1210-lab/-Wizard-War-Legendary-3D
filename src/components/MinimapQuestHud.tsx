import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/engine';
import { ARENA_BOUND, ARENA_COVER_OBSTACLES } from '../game/arenaLayout';
import { GameLanguage, useTranslation } from '../game/i18n';
import {
  DEFAULT_WORLD_ZONE,
  MAGE_NPCS,
  SANCTUARY_ZONES,
  STORY_QUEST_DEFS
} from '../game/rpgWorldData';
import { GameSave } from '../game/types';

interface MinimapQuestHudProps {
  engineRef: React.RefObject<GameEngine | null>;
  save: GameSave;
  activeZoneId: string;
  lang: GameLanguage;
}

export const MinimapQuestHud: React.FC<MinimapQuestHudProps> = ({
  engineRef,
  save,
  activeZoneId,
  lang
}) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [questsOpen, setQuestsOpen] = useState<boolean>(
    () => typeof window === 'undefined' || window.innerWidth >= 640
  );

  // Synced 120ms radar painter (avoids React state churn per frame)
  useEffect(() => {
    const drawRadar = () => {
      const cvs = canvasRef.current;
      const eng = engineRef.current;
      if (!cvs || !eng || !eng.p1) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;

      const size = cvs.width;
      const half = size / 2;
      const r = half - 4;
      const worldScale = r / (ARENA_BOUND + 5);

      const toMapX = (wx: number) => half + wx * worldScale;
      const toMapY = (wz: number) => half + wz * worldScale;

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.clip();

      // Deep mossy sanctuary slate background
      const bgGrad = ctx.createRadialGradient(half, half, 4, half, half, r);
      bgGrad.addColorStop(0, '#273021');
      bgGrad.addColorStop(0.7, '#1b2217');
      bgGrad.addColorStop(1, '#11160f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, size, size);

      // Subtle concentric radar grid ring
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(half, half, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      // Water Sanctuary Pond (west side, matching Myrtana-style water cove)
      const waterZone = SANCTUARY_ZONES.find(z => z.isWater);
      if (waterZone) {
        const wx = toMapX(waterZone.x);
        const wy = toMapY(waterZone.z);
        const wr = Math.max(8, waterZone.radius * worldScale);
        // Stone bank around pond
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.arc(wx, wy, wr + 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Deep blue water surface
        ctx.fillStyle = '#0c4a6e';
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 4 Elemental Shrines subtle ground medallions
      for (const zDef of SANCTUARY_ZONES) {
        if (zDef.isWater || zDef.id === 'altar') continue;
        const zx = toMapX(zDef.x);
        const zy = toMapY(zDef.z);
        ctx.fillStyle = `${zDef.color}33`;
        ctx.beginPath();
        ctx.arc(zx, zy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central Elemental Altar octagon
      const ax = toMapX(0);
      const ay = toMapY(0);
      ctx.fillStyle = 'rgba(180, 83, 9, 0.45)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ax, ay, Math.max(6, 13 * worldScale), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Architectural stone cover pillars & bastions
      ctx.fillStyle = '#78716c';
      for (const obs of ARENA_COVER_OBSTACLES) {
        if (obs.kind === 'lectern') continue;
        const ox = toMapX(obs.x);
        const oy = toMapY(obs.z);
        const or = Math.max(1.8, obs.radius * worldScale);
        ctx.beginPath();
        ctx.arc(ox, oy, or, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground Drops (golden/cyan twinkling loot markers)
      for (const drop of eng.groundDrops) {
        const dx = toMapX(drop.x);
        const dy = toMapY(drop.z);
        ctx.fillStyle = drop.kind === 'card' ? '#38bdf8' : drop.kind === 'shield' ? '#4ade80' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Living Elemental Mage NPCs
      for (const npc of MAGE_NPCS) {
        const nx = toMapX(npc.x);
        const ny = toMapY(npc.z);
        ctx.fillStyle = npc.color;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Enemies (Skeleton guards + Archmage boss)
      for (const m of eng.enemyMinions) {
        if (m.hp <= 0) continue;
        const mx = toMapX(m.x3d ?? 0);
        const my = toMapY(m.z3d ?? 0);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (eng.p2 && eng.p2.hp > 0 && !eng.p2.waitingInAmbush) {
        const b3x = eng.p2.x3d ?? ((eng.p2.x - 510) / 380) * 71;
        const b3z = eng.p2.z3d ?? ((eng.p2.z || 0) / 380) * 71;
        const bx = toMapX(b3x);
        const by = toMapY(b3z);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(bx, by, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Player Directional Green Triangle
      const p3x = eng.p1.x3d ?? ((eng.p1.x - 510) / 380) * 71;
      const p3z = eng.p1.z3d ?? ((eng.p1.z || 0) / 380) * 71;
      const px = toMapX(p3x);
      const py = toMapY(p3z);
      const yaw = eng.p1.yaw ?? 0;

      ctx.save();
      ctx.translate(px, py);
      // Screen forward (-Z) corresponds to yaw=0 in engine movement
      ctx.rotate(-yaw);
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 4.2);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-4.2, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    drawRadar();
    const id = window.setInterval(drawRadar, 120);
    return () => window.clearInterval(id);
  }, [engineRef]);

  const zoneObj = SANCTUARY_ZONES.find(z => z.id === activeZoneId) || DEFAULT_WORLD_ZONE;
  const zoneName = zoneObj.name[lang] || zoneObj.name.ru;

  const progressMap = save.storyQuests || {};
  const completedCount = STORY_QUEST_DEFS.filter(q => {
    const p = progressMap[q.id];
    return p && (p.done || p.prog >= q.target);
  }).length;

  const activeQuests = STORY_QUEST_DEFS.filter(q => {
    const p = progressMap[q.id];
    return !p || (!p.done && p.prog < q.target);
  }).slice(0, 3);

  return (
    <div
      onPointerDown={e => e.stopPropagation()}
      className="pointer-events-none flex flex-col items-end gap-1.5 select-none"
    >
      {/* Circular Bronze-Framed Radar Minimap */}
      <div className="relative pointer-events-auto rounded-full p-[3px] bg-gradient-to-b from-[#d97706] via-[#78350f] to-[#451a03] shadow-[0_10px_28px_rgba(0,0,0,0.9)]">
        <div className="relative w-[92px] h-[92px] sm:w-[124px] sm:h-[124px] rounded-full overflow-hidden border border-amber-300/40 bg-[#12160f]">
          <canvas
            ref={canvasRef}
            width={124}
            height={124}
            className="w-full h-full block"
          />
          <span className="absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] sm:text-[10px] font-black font-serif text-amber-200 drop-shadow-[0_1px_2px_black] pointer-events-none">
            {t('minimapNorth')}
          </span>
        </div>
      </div>

      {/* Active Sanctuary Zone Badge */}
      <div
        style={{ borderColor: `${zoneObj.color}99` }}
        className="px-3 py-0.5 rounded-full bg-[#15110d]/92 border text-[10px] sm:text-[11px] font-serif font-bold text-amber-100 shadow-[0_4px_12px_rgba(0,0,0,0.85)] tracking-wide"
      >
        {zoneName}
      </div>

      {/* Collapsible Story & Elemental Order Quests Panel */}
      <div className="pointer-events-auto w-[190px] sm:w-[238px] rounded-lg bg-[#17120d]/90 border border-[#b45309]/80 shadow-[0_8px_22px_rgba(0,0,0,0.9)] overflow-hidden backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setQuestsOpen(v => !v)}
          className="w-full px-2.5 py-1.5 flex items-center justify-between text-left cursor-pointer hover:bg-amber-900/20 transition-colors"
        >
          <span className="text-[11px] sm:text-xs font-black font-serif text-amber-300 tracking-wide truncate">
            ◈ {t('minimapQuestsHeader', { done: completedCount, total: STORY_QUEST_DEFS.length })}
          </span>
          <span className="text-[10px] text-amber-400/80 ml-1">{questsOpen ? '▾' : '▸'}</span>
        </button>

        {questsOpen && (
          <div className="px-2.5 pb-2 pt-0.5 flex flex-col gap-1 border-t border-amber-800/40">
            {activeQuests.length > 0 ? (
              activeQuests.map(q => {
                const prog = Math.min(q.target, progressMap[q.id]?.prog || 0);
                return (
                  <div key={q.id} className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] leading-tight text-stone-200">
                    <span className="truncate flex items-center gap-1">
                      <span className="shrink-0">{q.icon}</span>
                      <span className="truncate">{q.title[lang] || q.title.ru}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[9px] sm:text-[10px] font-bold text-amber-300">
                      {prog}/{q.target}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-[10px] text-emerald-300 font-bold py-0.5">
                ✓ {t('minimapAllQuestsDone')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
