export class ParticleFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.raf = null;
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawn(xNorm, yNorm, count, opts = {}) {
    const {
      color = '#ffffff',
      vxRange = [-1.2, 1.2],
      vyRange = [-2.2, -0.5],
      sizeRange = [2, 5],
      life = 42,
      gravity = 0.03,
      shape = 'circle'
    } = opts;

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: xNorm * this.w + (Math.random() - 0.5) * 24,
        y: yNorm * this.h + (Math.random() - 0.5) * 18,
        vx: vxRange[0] + Math.random() * (vxRange[1] - vxRange[0]),
        vy: vyRange[0] + Math.random() * (vyRange[1] - vyRange[0]),
        size: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
        life,
        maxLife: life,
        gravity,
        color,
        shape
      });
    }
    this.startLoop();
  }

  startLoop() {
    if (this.raf) return;
    const tick = () => {
      this.ctx.clearRect(0, 0, this.w, this.h);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= 1;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        const alpha = Math.max(0, p.life / p.maxLife);
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          this.ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
      this.ctx.globalAlpha = 1;
      if (this.particles.length > 0) {
        this.raf = requestAnimationFrame(tick);
      } else {
        this.raf = null;
      }
    };
    this.raf = requestAnimationFrame(tick);
  }
}
