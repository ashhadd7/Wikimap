/**
 * Lightweight HTML5 Canvas Starfield — Midnight Space Edition
 *
 * Renders a layered deep-midnight starfield (#0a0a0c) with varied star sizes,
 * brightness, occasional cyan/lavender tints, multi-depth parallax tied to
 * the shared camera, and gentle twinkling. Designed for integrated graphics:
 * uses fast fillRect/arc calls without blur filters, respects reduced motion,
 * and pauses automatically when the browser tab is hidden.
 */

export function createStarfield(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    return { setCameraOffset() {}, destroy() {} };
  }

  const prefersReducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let rafId = null;
  let lastFrame = 0;
  let cameraX = 0;
  let cameraY = 0;
  let destroyed = false;

  // Weighted palette: predominantly cool white/ice-blue with restrained cyan & lavender
  function pickStarColor() {
    const roll = Math.random();
    if (roll < 0.45) return [242, 246, 255];
    if (roll < 0.68) return [170, 200, 255]; // blue
    if (roll < 0.84) return [255, 222, 170]; // gold
    return [208, 185, 255]; // lavender
  }

  // Soft halo per colour, drawn once and reused
  const halos = new Map();
  function halo(color) {
    const key = color.join();
    if (!halos.has(key)) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fill.addColorStop(0, `rgba(${key},0.7)`);
      fill.addColorStop(0.25, `rgba(${key},0.18)`);
      fill.addColorStop(1, `rgba(${key},0)`);
      g.fillStyle = fill;
      g.fillRect(0, 0, 64, 64);
      halos.set(key, c);
    }
    return halos.get(key);
  }

  function createStars(count) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const layer = Math.random();
      let depth;
      let radius;
      let baseAlpha;

      if (layer < 0.48) {
        // Distant dust layer
        depth = 0.03;
        radius = 0.55 + Math.random() * 0.35;
        baseAlpha = 0.22 + Math.random() * 0.26;
      } else if (layer < 0.78) {
        // Mid-far layer
        depth = 0.07;
        radius = 0.85 + Math.random() * 0.4;
        baseAlpha = 0.38 + Math.random() * 0.3;
      } else if (layer < 0.94) {
        // Mid-near layer
        depth = 0.13;
        radius = 1.15 + Math.random() * 0.45;
        baseAlpha = 0.55 + Math.random() * 0.32;
      } else {
        // Occasional bright foreground stars
        depth = 0.21;
        radius = 1.55 + Math.random() * 0.55;
        baseAlpha = 0.72 + Math.random() * 0.26;
      }

      const color = pickStarColor();
      // Keep tinted stars slightly gentler so the background stays refined
      const isTinted = color[0] === 85 || color[0] === 169;
      if (isTinted) {
        baseAlpha *= 0.84;
      }

      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius,
        depth,
        baseAlpha,
        color,
        twinkle: Math.random() < 0.58,
        twinkleSpeed: 0.4 + Math.random() * 1.25,
        twinklePhase: Math.random() * Math.PI * 2,
        sparkle: depth === 0.21 && Math.random() < 0.45,
      });
    }
    return list;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Richer density (~1 star per 3,600 px², capped at 460 for smooth integrated GPU performance)
    const count = Math.min(460, Math.max(190, Math.round((width * height) / 3600)));
    stars = createStars(count);
    render(performance.now());
  }

  function render(now) {
    // Deep midnight navy canvas base
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(0, 0, width, height);

    const t = now * 0.001;

    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      // Seamless toroidal wrap so panning never reveals empty borders
      const px = (((s.x + cameraX * s.depth) % width) + width) % width;
      const py = (((s.y + cameraY * s.depth) % height) + height) % height;

      let alpha = s.baseAlpha;
      if (!prefersReducedMotion && s.twinkle) {
        const wave = Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        alpha = s.baseAlpha * (0.55 + 0.45 * wave ** 3 + 0.2 * wave);
      }

      alpha = Math.max(0.05, Math.min(1, alpha));
      if (s.radius > 1.05) {
        const size = s.radius * 11;
        ctx.globalAlpha = alpha;
        ctx.drawImage(halo(s.color), px - size / 2, py - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
      const [r, g, b] = s.color;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;

      if (s.radius <= 1.05) {
        const size = s.radius * 1.45;
        ctx.fillRect(px, py, size, size);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle crisp glint on a handful of brightest foreground stars (no blur filters)
        if (s.sparkle && alpha > 0.55) {
          const arm = s.radius * 3.1;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.45).toFixed(3)})`;
          ctx.fillRect(px - arm, py - 0.5, arm * 2, 1);
          ctx.fillRect(px - 0.5, py - arm, 1, arm * 2);
        }
      }
    }
  }

  // Gentle ~24fps idle twinkle keeps CPU usage very low on ordinary laptops
  function loop(now) {
    if (destroyed) return;
    if (!document.hidden && now - lastFrame >= 42) {
      lastFrame = now;
      render(now);
    }
    rafId = requestAnimationFrame(loop);
  }

  function handleVisibilityChange() {
    if (!document.hidden) {
      lastFrame = 0;
      render(performance.now());
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', handleVisibilityChange);

  resize();
  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(loop);
  }

  return {
    setCameraOffset(x, y) {
      cameraX = x;
      cameraY = y;
      // Keep parallax locked cleanly to camera movement
      render(performance.now());
    },
    destroy() {
      destroyed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    },
  };
}
