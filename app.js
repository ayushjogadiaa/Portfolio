/**
 * Dark Tech portfolio behaviors:
 * - Canvas constellation / particle-link background
 * - Smooth page enter/exit transitions
 * - Small UX helpers (copyright year)
 */

(() => {
  document.documentElement.classList.add("js");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  // ----- Mobile drawer nav -----
  const drawer = document.getElementById("mobile-drawer");
  const drawerToggle = document.querySelector("[data-drawer-toggle]");
  if (drawer && drawerToggle instanceof HTMLButtonElement) {
    const closeEls = drawer.querySelectorAll("[data-drawer-close]");

    const setOpenState = (isOpen) => {
      drawer.classList.toggle("is-open", isOpen);
      drawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
      drawerToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      document.body.classList.toggle("is-drawer-open", isOpen);
    };

    drawerToggle.addEventListener("click", () => {
      setOpenState(!drawer.classList.contains("is-open"));
    });

    for (const el of closeEls) el.addEventListener("click", () => setOpenState(false));

    // Close when clicking a link inside the drawer (run before global nav interception).
    drawer.addEventListener(
      "click",
      (event) => {
        const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
        if (!anchor) return;
        setOpenState(false);
      },
      { capture: true }
    );

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpenState(false);
    });

    // If the viewport grows back to desktop, ensure the drawer is closed.
    const mql = window.matchMedia?.("(max-width: 720px)");
    mql?.addEventListener?.("change", () => {
      if (!mql.matches) setOpenState(false);
    });
  }

  // ----- Page transitions -----
  const page = document.body;
  const markLoaded = () => page.classList.add("is-loaded");

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markLoaded, { once: true });
  } else {
    markLoaded();
  }

  // Intercept same-origin nav clicks to animate exit before leaving.
  document.addEventListener("click", (event) => {
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!anchor) return;

    const href = anchor.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    if (anchor.target === "_blank") return;
    if (event.defaultPrevented) return;

    // Only handle internal page navigation (simple multi-page site).
    const isSameOrigin =
      !href.startsWith("http://") && !href.startsWith("https://") && !href.startsWith("//");
    if (!isSameOrigin) return;

    event.preventDefault();
    page.classList.add("is-leaving");
    window.setTimeout(() => {
      window.location.href = href;
    }, 170);
  });

  // Year helper
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ----- Constellation background (canvas) -----
  const canvas = document.getElementById("bg-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  if (prefersReducedMotion) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const state = {
    width: 0,
    height: 0,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    particles: [],
    mouse: { x: 0, y: 0, active: false },
  };

  const rand = (min, max) => min + Math.random() * (max - min);

  function resize() {
    state.width = Math.max(1, window.innerWidth);
    state.height = Math.max(1, window.innerHeight);
    state.dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // Particle count scales with area (bounded).
    const targetCount = Math.max(42, Math.min(110, Math.floor((state.width * state.height) / 14000)));
    const currentCount = state.particles.length;

    if (currentCount < targetCount) {
      for (let i = currentCount; i < targetCount; i += 1) state.particles.push(makeParticle());
    } else if (currentCount > targetCount) {
      state.particles.length = targetCount;
    }
  }

  function makeParticle() {
    const speed = rand(0.18, 0.55);
    const angle = rand(0, Math.PI * 2);
    return {
      x: rand(0, state.width),
      y: rand(0, state.height),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: rand(1.0, 2.1),
    };
  }

  const color = {
    dot: "rgba(233,238,248,0.70)",
    line: "rgba(0,229,255,0.15)",
    line2: "rgba(124,77,255,0.10)",
  };

  function step() {
    ctx.clearRect(0, 0, state.width, state.height);

    // Subtle vignette overlay for depth.
    ctx.save();
    const g = ctx.createRadialGradient(
      state.width * 0.6,
      state.height * 0.2,
      80,
      state.width * 0.5,
      state.height * 0.5,
      Math.max(state.width, state.height) * 0.75
    );
    g.addColorStop(0, "rgba(0,229,255,0.04)");
    g.addColorStop(0.6, "rgba(0,0,0,0.00)");
    g.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.restore();

    // Update and draw particles.
    for (const p of state.particles) {
      p.x += p.vx;
      p.y += p.vy;

      // Soft bounce at edges.
      if (p.x < -10) p.x = state.width + 10;
      if (p.x > state.width + 10) p.x = -10;
      if (p.y < -10) p.y = state.height + 10;
      if (p.y > state.height + 10) p.y = -10;

      ctx.beginPath();
      ctx.fillStyle = color.dot;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Link lines
    const maxDist = 140;
    const maxDist2 = maxDist * maxDist;

    for (let i = 0; i < state.particles.length; i += 1) {
      const a = state.particles[i];
      for (let j = i + 1; j < state.particles.length; j += 1) {
        const b = state.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > maxDist2) continue;

        const alpha = 1 - d2 / maxDist2;
        ctx.strokeStyle = j % 3 === 0 ? color.line2 : color.line;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (state.mouse.active) {
        const dx = a.x - state.mouse.x;
        const dy = a.y - state.mouse.y;
        const d2 = dx * dx + dy * dy;
        const mouseMax = 170;
        const mouseMax2 = mouseMax * mouseMax;
        if (d2 < mouseMax2) {
          const alpha = 1 - d2 / mouseMax2;
          ctx.strokeStyle = "rgba(233,238,248,0.12)";
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(state.mouse.x, state.mouse.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    rafId = window.requestAnimationFrame(step);
  }

  let rafId = 0;
  resize();
  rafId = window.requestAnimationFrame(step);

  // Input handling
  const onMove = (event) => {
    state.mouse.x = event.clientX;
    state.mouse.y = event.clientY;
    state.mouse.active = true;
  };
  const onLeave = () => {
    state.mouse.active = false;
  };

  window.addEventListener("mousemove", onMove, { passive: true });
  window.addEventListener("mouseout", onLeave, { passive: true });

  let resizeTimer = 0;
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    },
    { passive: true }
  );

  // Cleanup if the page is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.cancelAnimationFrame(rafId);
    } else {
      rafId = window.requestAnimationFrame(step);
    }
  });
})();
