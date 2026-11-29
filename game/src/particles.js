// Tiny particle pool for dust, splinters and rocket flame.
export class Particles {
  constructor() {
    this.items = [];
  }

  burst(x, y, count, color, speed, life, size, gravity = 500) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.items.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: life * (0.5 + Math.random() * 0.7),
        age: 0,
        size: size * (0.6 + Math.random() * 0.8),
        color, gravity,
      });
    }
    if (this.items.length > 420) this.items.splice(0, this.items.length - 420);
  }

  flame(x, y, angle) {
    const spread = (Math.random() - 0.5) * 0.5;
    const v = 180 + Math.random() * 140;
    this.items.push({
      x, y,
      vx: Math.cos(angle + spread) * v,
      vy: Math.sin(angle + spread) * v,
      life: 0.28 + Math.random() * 0.2,
      age: 0,
      size: 5 + Math.random() * 7,
      color: Math.random() < 0.5 ? '#ffb03a' : '#ff7a1a',
      gravity: -60,
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.items) {
      const t = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, t * 0.9);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
