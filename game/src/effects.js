// Effects: sparks on contact, smoke from damaged cars and locked tyres,
// spray behind cars in the rain, and dust on desert shoulders. All particles
// are plain canvas shapes — no images, no assets — and they are capped so the
// frame rate never pays for the show.
export function createEffects() {
  const particles = [];
  const MAX = 240;
  function spawn(x, y, vx, vy, life, size, color, gravity) {
    if (particles.length >= MAX) particles.shift();
    particles.push({ x, y, vx, vy, life, maxLife: life, size, color, gravity: gravity || 0 });
  }
  function sparks(x, y, n) {
    for (let i = 0; i < (n || 12); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 180;
      spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 60, 0.4 + Math.random() * 0.3, 2 + Math.random() * 2, Math.random() < 0.5 ? '#ffd23f' : '#ff9f1c', 300);
    }
  }
  function smoke(x, y, n, dark) {
    for (let i = 0; i < (n || 6); i += 1) {
      spawn(x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 30, -30 - Math.random() * 40, 0.8 + Math.random() * 0.6, 8 + Math.random() * 10, dark ? 'rgba(40,40,50,0.5)' : 'rgba(200,200,210,0.4)', -20);
    }
  }
  function spray(x, y, n) {
    for (let i = 0; i < (n || 8); i += 1) {
      spawn(x + (Math.random() - 0.5) * 40, y, (Math.random() - 0.5) * 60, -80 - Math.random() * 120, 0.4 + Math.random() * 0.3, 1.5 + Math.random() * 2, 'rgba(170,200,255,0.6)', 240);
    }
  }
  function dust(x, y, n) {
    for (let i = 0; i < (n || 6); i += 1) {
      spawn(x + (Math.random() - 0.5) * 30, y, (Math.random() - 0.5) * 40, -20 - Math.random() * 30, 0.6 + Math.random() * 0.5, 6 + Math.random() * 8, 'rgba(190,160,110,0.45)', -10);
    }
  }
  // Nitro flame: blue-orange jet particles behind the car while boosting.
  function nitroFlame(x, y, n) {
    for (let i = 0; i < (n || 10); i += 1) {
      const colors = ['#37e6ff', '#ff9f1c', '#ffd23f', '#ff3fa4'];
      spawn(x + (Math.random() - 0.5) * 24, y, (Math.random() - 0.5) * 20, 120 + Math.random() * 120, 0.25 + Math.random() * 0.2, 3 + Math.random() * 3, colors[i % colors.length], 0);
    }
  }
  // Confetti burst: coloured paper for a win, falling slowly with a flutter.
  function confetti(x, y, n) {
    const colors = ['#ffd23f', '#37e6ff', '#ff3fa4', '#3dff8e', '#ff9f1c'];
    for (let i = 0; i < (n || 60); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 160;
      spawn(x + (Math.random() - 0.5) * 200, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, 1.2 + Math.random() * 1.0, 3 + Math.random() * 3, colors[i % colors.length], 60);
    }
  }
  // Rain splash: tiny rings where spray hits the road in the wet.
  function splash(x, y, n) {
    for (let i = 0; i < (n || 8); i += 1) {
      spawn(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 10, -10 - Math.random() * 20, 0.3 + Math.random() * 0.2, 2 + Math.random() * 2, 'rgba(170,200,255,0.7)', -30);
    }
  }
  // Heat shimmer: rising air over the desert, drawn as faint rising dots.
  function shimmer(x, y, n) {
    for (let i = 0; i < (n || 6); i += 1) {
      spawn(x + (Math.random() - 0.5) * 120, y, (Math.random() - 0.5) * 8, -40 - Math.random() * 40, 0.8 + Math.random() * 0.4, 2 + Math.random() * 2, 'rgba(255,255,255,0.25)', -40);
    }
  }
  function step(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  function draw(ctx) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function clear() { particles.length = 0; }
  return {
    sparks, smoke, spray, dust, nitroFlame, confetti, splash, shimmer, step, draw, clear,
    get count() { return particles.length; },
  };
}
// Skid marks: dark arcs left on the road while drifting or locking up.
// Kept as a short trail (last 40 marks) in screen space.
export function createSkidTrail() {
  const marks = [];
  function add(x, y, angle, length) {
    marks.push({ x, y, angle, length, life: 2.5 });
    if (marks.length > 40) marks.shift();
  }
  function step(dt) {
    for (let i = marks.length - 1; i >= 0; i -= 1) {
      marks[i].life -= dt;
      if (marks[i].life <= 0) marks.splice(i, 1);
    }
  }
  function draw(ctx) {
    for (const m of marks) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.globalAlpha = Math.min(0.5, m.life / 2.5 * 0.5);
      ctx.fillStyle = '#0a0a12';
      ctx.fillRect(-m.length / 2, -3, m.length, 6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function clear() { marks.length = 0; }
  return { add, step, draw, clear, get count() { return marks.length; } };
}
