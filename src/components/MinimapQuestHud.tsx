import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/engine';
import {
  ALTAR_CENTER_X,
  ALTAR_CENTER_Z,
  CASTLE_KEEP_ZONES,
  CASTLE_STAGE_META,
  FREE_WORLD_BRIDGE_HALF_W,
  FREE_WORLD_HOUSES,
  KEEP_ELEVATION_ZONES,
  MAIN_TOMB_POS,
  THRONE_DAIS_POS,
  getActiveBound,
  getActiveObstacles,
  getFreeWorldRiverZ,
  getMainTombPos,
  getStageManaCrystals,
  getStageNorthGatePos,
  getStageSecretSwitches,
  getStageUndeadSpawns,
  hasStageAltar
} from '../game/arenaLayout';
import { GameLanguage, useTranslation } from '../game/i18n';
import {
  CASTLE_ZONES,
  DEFAULT_WORLD_ZONE,
  FREE_WORLD_DEFAULT_ZONE,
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

      const stage = eng.castleStage || 1;
      const activeBound = getActiveBound(stage);
      const size = cvs.width;
      const half = size / 2;
      const r = half - 4;
      const worldScale = r / (activeBound + 5);

      const toMapX = (wx: number) => half + wx * worldScale;
      const toMapY = (wz: number) => half + wz * worldScale;

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.clip();

      if (stage >= 5) {
        // Sunlit Valley of Myrtana grass backdrop
        const bgGrad = ctx.createRadialGradient(half, half, 4, half, half, r);
        bgGrad.addColorStop(0, '#32562b');
        bgGrad.addColorStop(0.7, '#223d1e');
        bgGrad.addColorStop(1, '#142612');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, size, size);

        // Subtle radar grid ring
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(half, half, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        // Branching dirt paths connecting exit gatehouse, bridge, cottages & druid grove
        ctx.save();
        ctx.strokeStyle = 'rgba(180, 134, 82, 0.55)';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2.2, 4.5 * worldScale);
        ctx.beginPath();
        ctx.moveTo(toMapX(0), toMapY(96));
        ctx.lineTo(toMapX(0), toMapY(-60));
        ctx.moveTo(toMapX(0), toMapY(28));
        ctx.quadraticCurveTo(toMapX(24), toMapY(26), toMapX(50), toMapY(28));
        ctx.moveTo(toMapX(0), toMapY(28));
        ctx.quadraticCurveTo(toMapX(-26), toMapY(30), toMapX(-52), toMapY(32));
        ctx.moveTo(toMapX(0), toMapY(-34));
        ctx.quadraticCurveTo(toMapX(20), toMapY(-36), toMapX(42), toMapY(-36));
        ctx.moveTo(toMapX(0), toMapY(-34));
        ctx.quadraticCurveTo(toMapX(-20), toMapY(-36), toMapX(-42), toMapY(-38));
        ctx.stroke();
        ctx.restore();

        // Winding River of Myrtana
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let wx = -activeBound - 6; wx <= activeBound + 6; wx += 4) {
          const mx = toMapX(wx);
          const my = toMapY(getFreeWorldRiverZ(wx));
          if (wx === -activeBound - 6) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        }
        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = Math.max(7, 14 * worldScale);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(2, 4 * worldScale);
        ctx.stroke();
        ctx.restore();

        // Wooden Arched Bridge over river at x = 0
        const brZ = getFreeWorldRiverZ(0);
        const brW = Math.max(5, FREE_WORLD_BRIDGE_HALF_W * 2 * worldScale);
        const brH = Math.max(8, 17 * worldScale);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(toMapX(0) - brW / 2, toMapY(brZ) - brH / 2, brW, brH);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(toMapX(0) - brW / 2, toMapY(brZ) - brH / 2, brW, brH);

        // Village Cottages
        for (const h of FREE_WORLD_HOUSES) {
          ctx.save();
          ctx.translate(toMapX(h.x), toMapY(h.z));
          ctx.rotate(-h.rotY);
          const hw = Math.max(5, h.width * worldScale);
          const hd = Math.max(4, h.depth * worldScale);
          ctx.fillStyle = h.roofColor;
          ctx.fillRect(-hw / 2, -hd / 2, hw, hd);
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(-hw / 2, -hd / 2, hw, hd);
          ctx.restore();
        }

        // Monoliths & Castle Exit Gatehouse Towers
        ctx.fillStyle = '#78716c';
        for (const obs of getActiveObstacles(5)) {
          if (obs.kind === 'cottage') continue;
          const ox = toMapX(obs.x);
          const oy = toMapY(obs.z);
          const or = Math.max(1.8, obs.radius * worldScale);
          ctx.beginPath();
          ctx.arc(ox, oy, or, 0, Math.PI * 2);
          ctx.fill();
        }

        // 5 Living Elemental Mage NPCs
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
      } else {
        const meta = CASTLE_STAGE_META[stage] || CASTLE_STAGE_META[1];
        const shape = meta.shape;

        // Castle Keep Backdrop tuned by stage mood (dark damp ruin -> brighter grand keep)
        const bgGrad = ctx.createRadialGradient(half, half, 4, half, half, r);
        if (shape === 'cave') {
          bgGrad.addColorStop(0, '#18171d');
          bgGrad.addColorStop(0.65, '#0d0c11');
          bgGrad.addColorStop(1, '#040407');
        } else if (shape === 'circle') {
          bgGrad.addColorStop(0, '#13242a');
          bgGrad.addColorStop(0.7, '#0b171c');
          bgGrad.addColorStop(1, '#060c0f');
        } else if (shape === 'octagon') {
          bgGrad.addColorStop(0, '#261a12');
          bgGrad.addColorStop(0.7, '#18100b');
          bgGrad.addColorStop(1, '#0b0705');
        } else {
          bgGrad.addColorStop(0, '#241a2b');
          bgGrad.addColorStop(0.7, '#16101c');
          bgGrad.addColorStop(1, '#0a070e');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, size, size);

        // Multi-Room Fortress Keep Floor Blueprint (stroke exterior outline then fill interior rooms)
        const zoneStrokeColor = `${meta.accentHex}88`;
        const zoneFillColor =
          shape === 'cave'
            ? 'rgba(38, 36, 44, 0.88)'
            : shape === 'circle'
              ? 'rgba(26, 49, 56, 0.86)'
              : shape === 'octagon'
                ? 'rgba(54, 37, 25, 0.86)'
                : 'rgba(48, 36, 62, 0.86)';

        const traceZonePath = (z: (typeof CASTLE_KEEP_ZONES)[number]) => {
          ctx.beginPath();
          if (z.kind === 'rect') {
            ctx.rect(
              toMapX(z.cx - z.halfW),
              toMapY(z.cz - z.halfD),
              z.halfW * 2 * worldScale,
              z.halfD * 2 * worldScale
            );
          } else if (z.kind === 'circle') {
            ctx.arc(toMapX(z.cx), toMapY(z.cz), z.r * worldScale, 0, Math.PI * 2);
          } else if (z.vertices.length >= 3) {
            ctx.moveTo(toMapX(z.vertices[0].x), toMapY(z.vertices[0].z));
            for (let vi = 1; vi < z.vertices.length; vi++) {
              ctx.lineTo(toMapX(z.vertices[vi].x), toMapY(z.vertices[vi].z));
            }
            ctx.closePath();
          }
        };

        ctx.lineWidth = 2.0;
        ctx.strokeStyle = zoneStrokeColor;
        for (const z of CASTLE_KEEP_ZONES) {
          traceZonePath(z);
          ctx.stroke();
        }

        ctx.fillStyle = zoneFillColor;
        for (const z of CASTLE_KEEP_ZONES) {
          traceZonePath(z);
          ctx.fill();
        }

        // Multi-level RPG Elevation Shading: Sunken Pits (-), Raised Balconies/Terraces (+), Ramps & Stairs
        for (const ez of KEEP_ELEVATION_ZONES) {
          if (ez.kind === 'plateau' && ez.shape === 'rect' && ez.x !== undefined && ez.z !== undefined && ez.halfW !== undefined && ez.halfD !== undefined) {
            const rx = toMapX(ez.x - ez.halfW);
            const ry = toMapY(ez.z - ez.halfD);
            const rw = ez.halfW * 2 * worldScale;
            const rd = ez.halfD * 2 * worldScale;
            if (ez.y < 0) {
              ctx.fillStyle = 'rgba(7, 10, 22, 0.72)';
              ctx.fillRect(rx, ry, rw, rd);
              ctx.strokeStyle = 'rgba(99, 102, 241, 0.52)';
              ctx.lineWidth = 1.0;
              ctx.strokeRect(rx, ry, rw, rd);
            } else {
              ctx.fillStyle = 'rgba(180, 165, 140, 0.28)';
              ctx.fillRect(rx, ry, rw, rd);
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
              ctx.lineWidth = 0.9;
              ctx.strokeRect(rx, ry, rw, rd);
            }
          } else if (ez.kind === 'ramp' || ez.kind === 'stairs') {
            ctx.save();
            ctx.strokeStyle = ez.kind === 'stairs' ? 'rgba(251, 191, 36, 0.65)' : 'rgba(148, 163, 184, 0.58)';
            ctx.lineWidth = Math.max(2.2, ez.halfWidth * 1.7 * worldScale);
            ctx.lineCap = 'butt';
            if (ez.kind === 'stairs') ctx.setLineDash([1.6, 1.4]);
            ctx.beginPath();
            ctx.moveTo(toMapX(ez.x0), toMapY(ez.z0));
            ctx.lineTo(toMapX(ez.x1), toMapY(ez.z1));
            ctx.stroke();
            ctx.restore();
          }
        }

        // Dark NE Tower subtle gloom tint
        ctx.fillStyle = 'rgba(6, 5, 10, 0.48)';
        ctx.beginPath();
        ctx.arc(toMapX(MAIN_TOMB_POS.x), toMapY(MAIN_TOMB_POS.z), 32 * worldScale, 0, Math.PI * 2);
        ctx.fill();

        // Grand Throne Nave & Terrace royal crimson carpet runner
        ctx.fillStyle = 'rgba(136, 19, 55, 0.65)';
        const carpX1 = toMapX(114);
        const carpX2 = toMapX(THRONE_DAIS_POS.x + 2);
        const carpY = toMapY(THRONE_DAIS_POS.z);
        const carpH = Math.max(3.2, 9 * worldScale);
        ctx.fillRect(carpX1, carpY - carpH / 2, Math.max(6, carpX2 - carpX1), carpH);

        // Central Elemental Altar octagon (Stage 4 only)
        if (hasStageAltar(stage)) {
          const ax = toMapX(ALTAR_CENTER_X);
          const ay = toMapY(ALTAR_CENTER_Z);
          ctx.fillStyle = 'rgba(180, 83, 9, 0.55)';
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ax, ay, Math.max(5.5, 13 * worldScale), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Architectural stone cover pillars, rotated octagon sanctum walls, partitions & sarcophagi
        for (const obs of getActiveObstacles(stage, eng.openedSecretIds)) {
          if (obs.kind === 'lectern' || obs.kind === 'main_tomb') continue;
          const ox = toMapX(obs.x);
          const oy = toMapY(obs.z);
          if (obs.shape === 'box' && obs.halfW && obs.halfD) {
            const rw = Math.max(2.2, obs.halfW * 2 * worldScale);
            const rd = Math.max(2.2, obs.halfD * 2 * worldScale);
            ctx.save();
            ctx.translate(ox, oy);
            if (obs.rotY) ctx.rotate(-obs.rotY);
            ctx.fillStyle = obs.secretId ? '#6b4f32' : '#57534e';
            ctx.fillRect(-rw / 2, -rd / 2, rw, rd);
            ctx.strokeStyle = obs.secretId ? '#d97706' : '#a8a29e';
            ctx.lineWidth = 0.7;
            ctx.strokeRect(-rw / 2, -rd / 2, rw, rd);
            ctx.restore();
          } else {
            ctx.fillStyle = obs.kind === 'sarcophagus' ? '#9ca3af' : shape === 'cave' ? '#52525b' : '#78716c';
            const or = Math.max(1.7, obs.radius * worldScale);
            ctx.beginPath();
            ctx.arc(ox, oy, or, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Collapsed wall rubble spawn markers
        for (const sp of getStageUndeadSpawns(stage)) {
          if (sp.kind !== 'rubble') continue;
          const rx = toMapX(sp.x);
          const ry = toMapY(sp.z);
          ctx.fillStyle = 'rgba(120, 96, 72, 0.78)';
          ctx.beginPath();
          ctx.arc(rx, ry, Math.max(2.1, 3.0 * worldScale), 0, Math.PI * 2);
          ctx.fill();
        }

        // Secret Masonry Switches (unopened)
        for (const sw of getStageSecretSwitches(stage)) {
          if (eng.openedSecretIds?.has(sw.secretId)) continue;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(toMapX(sw.x) - 1.8, toMapY(sw.z) - 1.8, 3.6, 3.6);
        }

        // Welkynd & Varla Mana Crystals
        for (const cr of getStageManaCrystals(stage)) {
          if (eng.usedCrystalIds.has(cr.id)) continue;
          const cx = toMapX(cr.x);
          const cy = toMapY(cr.z);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = cr.kind === 'varla' ? '#fbbf24' : '#38bdf8';
          ctx.fillRect(-2.1, -2.1, 4.2, 4.2);
          ctx.restore();
        }

        // Grand Main Tomb Sarcophagus (Dark NE Tower)
        const mainTomb = getMainTombPos(stage);
        const tx = toMapX(mainTomb.x);
        const ty = toMapY(mainTomb.z);
        const tw = Math.max(5.2, 7.5 * worldScale);
        const th = Math.max(3.6, 5 * worldScale);
        ctx.fillStyle = eng.mainTombOpenedThisRoom ? '#57534e' : '#fbbf24';
        ctx.fillRect(tx - tw / 2, ty - th / 2, tw, th);
        ctx.strokeStyle = eng.mainTombOpenedThisRoom ? '#a8a29e' : '#fef08a';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx - tw / 2, ty - th / 2, tw, th);

        // Northern Iron Portcullis Gate
        const gatePos = getStageNorthGatePos(stage);
        const gx = toMapX(gatePos.x);
        const gy = toMapY(gatePos.z);
        const gw = Math.max(10, 15 * worldScale);
        ctx.fillStyle = eng.gateOpenTriggered ? '#4ade80' : '#94a3b8';
        ctx.fillRect(gx - gw / 2, gy - 2, gw, 4);
        if (eng.gateOpenTriggered) {
          ctx.strokeStyle = '#bbf7d0';
          ctx.lineWidth = 1;
          ctx.strokeRect(gx - gw / 2, gy - 2, gw, 4);
        }
      }

      // Ground Drops (Crypt Key + swords, shields, magic cards)
      for (const drop of eng.groundDrops) {
        const dx = toMapX(drop.x);
        const dy = toMapY(drop.z);
        if (drop.kind === 'crypt_key') {
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(-2.8, -2.8, 5.6, 5.6);
          ctx.restore();
        } else {
          ctx.fillStyle =
            drop.kind === 'card' ? '#38bdf8' : drop.kind === 'shield' ? '#4ade80' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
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

      // Fog-of-War Veil for unexplored 6m cells in Castle Stages 1-4
      if (stage <= 4 && eng.exploredCells.size > 0) {
        const maxGrid = Math.ceil((activeBound + 4) / 6);
        const cellPx = 6 * worldScale + 0.65;
        ctx.fillStyle = 'rgba(5, 6, 12, 0.86)';
        for (let gx = -maxGrid; gx <= maxGrid; gx++) {
          for (let gz = -maxGrid; gz <= maxGrid; gz++) {
            if (!eng.exploredCells.has(`${gx},${gz}`)) {
              const cx = toMapX(gx * 6);
              const cy = toMapY(gz * 6);
              ctx.fillRect(cx - cellPx / 2, cy - cellPx / 2, cellPx, cellPx);
            }
          }
        }
      }

      // Player Directional Green Triangle (aligned with 3D camera gaze)
      const p3x = eng.p1.x3d ?? ((eng.p1.x - 510) / 380) * 71;
      const p3z = eng.p1.z3d ?? ((eng.p1.z || 0) / 380) * 71;
      const px = toMapX(p3x);
      const py = toMapY(p3z);
      const camYaw = eng.p1.cameraYaw ?? 0;

      ctx.save();
      ctx.translate(px, py);
      // World North (-Z) is canvas Up (angle = 0); East (+X) is clockwise +PI/2
      ctx.rotate(camYaw);

      // Subtle camera gaze cone so look orientation is immediately readable
      const coneGrad = ctx.createLinearGradient(0, -1, 0, -18);
      coneGrad.addColorStop(0, 'rgba(34, 197, 94, 0.36)');
      coneGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(-8.5, -18);
      ctx.lineTo(8.5, -18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -6.0);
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
  }, [engineRef, save.castleStage]);

  const castleStage = engineRef.current?.castleStage || save.castleStage || 1;
  const stageMeta = CASTLE_STAGE_META[castleStage] || CASTLE_STAGE_META[1];
  const zoneObj =
    [...CASTLE_ZONES, ...SANCTUARY_ZONES].find(z => z.id === activeZoneId) ||
    (castleStage >= 5 ? FREE_WORLD_DEFAULT_ZONE : DEFAULT_WORLD_ZONE);
  const zoneName = zoneObj.name[lang] || zoneObj.name.ru;
  const stageName = stageMeta.name[lang] || stageMeta.name.ru;

  const progressMap = save.storyQuests || {};
  const completedCount = STORY_QUEST_DEFS.filter(q => {
    const p = progressMap[q.id];
    return p && (p.done || p.prog >= q.target);
  }).length;

  const activeQuests = STORY_QUEST_DEFS.filter(q => {
    const p = progressMap[q.id];
    return !p || (!p.done && p.prog < q.target);
  }).slice(0, 3);

  const cryptKeys = save.cryptKeys || 0;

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

      {/* Stage & Zone Pills */}
      <div className="flex flex-wrap items-center justify-end gap-1">
        <div
          style={{ borderColor: `${stageMeta.accentHex}99` }}
          className="px-2.5 py-0.5 rounded-full bg-[#15110d]/92 border text-[10px] sm:text-[11px] font-serif font-black text-amber-200 shadow-[0_4px_12px_rgba(0,0,0,0.85)] tracking-wide"
        >
          {stageMeta.icon} {stageName}
        </div>
        {cryptKeys > 0 && (
          <div className="px-2 py-0.5 rounded-full bg-amber-950/95 border border-amber-400 text-[10px] sm:text-[11px] font-mono font-black text-amber-200 shadow-[0_4px_12px_rgba(0,0,0,0.85)]">
            {t('hudKeysCount', { count: cryptKeys })}
          </div>
        )}
      </div>

      <div
        style={{ borderColor: `${zoneObj.color}99` }}
        className="px-3 py-0.5 rounded-full bg-[#15110d]/92 border text-[10px] sm:text-[11px] font-serif font-bold text-amber-100 shadow-[0_4px_12px_rgba(0,0,0,0.85)] tracking-wide"
      >
        {zoneName}
      </div>

      {/* Collapsible Story & Elemental Order Quests Panel */}
      <div className="pointer-events-auto w-[190px] sm:w-[238px] rounded-lg bg-[#17120d]/95 border border-[#b45309]/80 shadow-[0_8px_22px_rgba(0,0,0,0.9)] overflow-hidden">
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

