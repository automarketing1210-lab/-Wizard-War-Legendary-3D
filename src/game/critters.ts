import { CritterEntity } from './types';
import { CANVAS_W, GROUND_Y } from './constants';

export class CritterManager {
  public critters: CritterEntity[] = [];
  private nextId = 1;
  private spawnCooldown = 120;

  public update(isNight: boolean) {
    this.spawnCooldown--;
    if (this.spawnCooldown <= 0 && this.critters.length < 8) {
      this.spawnCooldown = 180 + Math.random() * 240;
      this.spawnCritter(isNight);
    }

    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      c.x += c.vx;
      c.y += c.vy;
      c.frame++;
      c.timer--;

      if (c.isFlying) {
        c.vy = Math.sin(c.frame * 0.08) * 0.8;
      }

      // Despawn offscreen
      if (c.x < -120 || c.x > CANVAS_W + 120 || c.timer <= 0) {
        this.critters.splice(i, 1);
      }
    }
  }

  private spawnCritter(isNight: boolean) {
    const nightTypes: Array<'bat' | 'raven' | 'wolf' | 'owl'> = ['bat', 'raven', 'wolf', 'owl'];
    const dayTypes: Array<'fox' | 'cat' | 'squirrel' | 'dog' | 'butterfly' | 'bee'> = [
      'fox',
      'cat',
      'squirrel',
      'dog',
      'butterfly',
      'bee'
    ];

    const type = isNight
      ? nightTypes[Math.floor(Math.random() * nightTypes.length)]
      : dayTypes[Math.floor(Math.random() * dayTypes.length)];

    const goRight = Math.random() < 0.5;
    const startX = goRight ? -60 : CANVAS_W + 60;
    const speed = (0.8 + Math.random() * 1.4) * (goRight ? 1 : -1);

    const isFlying = ['bat', 'raven', 'owl', 'butterfly', 'bee'].includes(type);
    const startY = isFlying ? 120 + Math.random() * 180 : GROUND_Y - 22;

    this.critters.push({
      id: this.nextId++,
      type,
      x: startX,
      y: startY,
      vx: speed,
      vy: 0,
      facing: goRight ? 1 : -1,
      isFlying,
      frame: 0,
      timer: 1400,
      size: ['wolf', 'dog'].includes(type) ? 28 : ['fox', 'cat'].includes(type) ? 22 : 16
    });
  }

  public draw(ctx: CanvasRenderingContext2D, t: number) {
    for (const c of this.critters) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.facing, 1);

      const bob = Math.sin(c.frame * 0.15) * (c.isFlying ? 3 : 1.5);

      switch (c.type) {
        case 'fox':
          // Red fox running
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.ellipse(0, bob, 14, 8, 0, 0, 6.28);
          ctx.fill();
          // Head
          ctx.beginPath();
          ctx.arc(10, bob - 4, 6, 0, 6.28);
          ctx.fill();
          // Ears
          ctx.fillStyle = '#7c2d12';
          ctx.beginPath();
          ctx.moveTo(9, bob - 10);
          ctx.lineTo(13, bob - 10);
          ctx.lineTo(11, bob - 5);
          ctx.fill();
          // Fluffy white tail tip
          ctx.fillStyle = '#fed7aa';
          ctx.beginPath();
          ctx.ellipse(-14, bob - 2, 7, 4, -0.4, 0, 6.28);
          ctx.fill();
          break;

        case 'cat':
          // White playful cat
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(0, bob, 11, 7, 0, 0, 6.28);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(8, bob - 3, 5, 0, 6.28);
          ctx.fill();
          // Pink ears
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.moveTo(7, bob - 8);
          ctx.lineTo(10, bob - 8);
          ctx.lineTo(8, bob - 3);
          ctx.fill();
          break;

        case 'squirrel':
          // Squirrel with big curled tail
          ctx.fillStyle = '#b45309';
          ctx.beginPath();
          ctx.ellipse(0, bob, 8, 6, 0, 0, 6.28);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(6, bob - 3, 4, 0, 6.28);
          ctx.fill();
          // Curled tail
          ctx.beginPath();
          ctx.arc(-8, bob - 6, 6, 0, 3.14);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#92400e';
          ctx.stroke();
          break;

        case 'dog':
          // Friendly brown dog
          ctx.fillStyle = '#a16207';
          ctx.beginPath();
          ctx.ellipse(0, bob, 16, 9, 0, 0, 6.28);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(12, bob - 4, 7, 0, 6.28);
          ctx.fill();
          break;

        case 'butterfly': {
          // Colorful fluttering butterfly
          const wingFlap = Math.abs(Math.sin(c.frame * 0.3));
          ctx.fillStyle = c.id % 2 === 0 ? '#38bdf8' : '#f472b6';
          ctx.beginPath();
          ctx.ellipse(-3, bob, 6, 8 * wingFlap, 0.4, 0, 6.28);
          ctx.ellipse(3, bob, 6, 8 * wingFlap, -0.4, 0, 6.28);
          ctx.fill();
          break;
        }

        case 'bee': {
          // Buzzing honey bee
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.ellipse(0, bob, 6, 4, 0, 0, 6.28);
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-2, bob - 3, 2, 6);
          // Wings
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.beginPath();
          ctx.ellipse(0, bob - 5, 4, 2, 0, 0, 6.28);
          ctx.fill();
          break;
        }

        case 'bat': {
          // Night flying bat
          const wing = Math.sin(c.frame * 0.25) * 8;
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(-10, bob - wing);
          ctx.lineTo(0, bob);
          ctx.lineTo(10, bob - wing);
          ctx.lineTo(6, bob + 3);
          ctx.lineTo(-6, bob + 3);
          ctx.closePath();
          ctx.fill();
          break;
        }

        case 'raven': {
          // Black raven flying
          const wing = Math.sin(c.frame * 0.2) * 9;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(0, bob, 9, 5, 0, 0, 6.28);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-12, bob - wing);
          ctx.lineTo(0, bob);
          ctx.lineTo(12, bob - wing);
          ctx.stroke();
          break;
        }

        case 'wolf':
          // Wolf standing/howling
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.ellipse(0, bob, 18, 10, 0, 0, 6.28);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(13, bob - 7, 7, 0, 6.28);
          ctx.fill();
          // Snout pointing up howling
          ctx.beginPath();
          ctx.moveTo(15, bob - 8);
          ctx.lineTo(21, bob - 14);
          ctx.lineTo(18, bob - 6);
          ctx.fill();
          break;

        case 'owl':
          // Wise owl
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(0, bob, 8, 11, 0, 0, 6.28);
          ctx.fill();
          // Glowing yellow eyes
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(2, bob - 4, 2, 0, 6.28);
          ctx.arc(5, bob - 4, 2, 0, 6.28);
          ctx.fill();
          break;
      }

      ctx.restore();
    }
  }
}
