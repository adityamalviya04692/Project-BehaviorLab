import Lenis from './vendor/lenis.mjs';

const REDUCED_MOTION = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createChevronDotsSvg() {
  return `<svg class="tribe-chevron" viewBox="0 0 20 33" aria-hidden="true" focusable="false">
    <circle cx="4" cy="4.5" r="2" data-dot="0"></circle>
    <circle cx="10" cy="10.5" r="2" data-dot="1"></circle>
    <circle cx="16" cy="16.5" r="2" data-dot="2"></circle>
    <circle cx="10" cy="22.5" r="2" data-dot="3"></circle>
    <circle cx="4" cy="28.5" r="2" data-dot="4"></circle>
  </svg>`;
}

export function initSmoothScroll() {
  if (REDUCED_MOTION()) return null;
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4,
    prevent: node => node.matches('.screen, #event-list, .table-scroll, .menu-content'),
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
  window.__tribeLenis = lenis;
  return lenis;
}

export function initHeroFormation() {
  requestAnimationFrame(() => {
    document.body.classList.add('hero-formed');
  });
}

export function initCardTilt() {
  if (REDUCED_MOTION() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cards = document.querySelectorAll('[data-tilt]');
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      card.style.setProperty('--tilt-x', `${(-ny * 4.5).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(nx * 4.5).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });
}

export function initSplitReveal() {
  const reduced = REDUCED_MOTION();

  // Keep hero headline split for its immediate entrance + shimmer animation
  const heroHeadline = document.querySelector('.hero-headline[data-split-reveal]');
  if (heroHeadline) {
    let lines;
    if (heroHeadline.hasAttribute('data-text')) {
      lines = heroHeadline.getAttribute('data-text').split(/\n|\\n/);
    } else {
      lines = heroHeadline.innerHTML.split(/<br\s*\/?>/i).map((chunk) => {
        const tmp = document.createElement('div');
        tmp.innerHTML = chunk;
        return tmp.textContent.trim();
      });
    }
    const fullText = lines.join(' ').replace(/\s+/g, ' ').trim();
    if (!heroHeadline.getAttribute('aria-label')) heroHeadline.setAttribute('aria-label', fullText);
    heroHeadline.innerHTML = '';
    let charIndex = 0;
    lines.forEach((line, lineIdx) => {
      if (lineIdx > 0) heroHeadline.appendChild(document.createElement('br'));
      const words = line.trim().split(/\s+/).filter(Boolean);
      words.forEach((word, wordIdx) => {
        const wordWrap = document.createElement('span');
        wordWrap.className = 'split-word';
        wordWrap.setAttribute('aria-hidden', 'true');
        for (const ch of word) {
          const span = document.createElement('span');
          span.className = 'split-char';
          span.textContent = ch;
          span.style.setProperty('--char-delay', `${Math.min(charIndex * 18, 900)}ms`);
          charIndex += 1;
          wordWrap.appendChild(span);
        }
        heroHeadline.appendChild(wordWrap);
        if (wordIdx < words.length - 1) heroHeadline.appendChild(document.createTextNode(' '));
      });
    });
    requestAnimationFrame(() => heroHeadline.classList.add('is-revealed'));
  }

  // M13-style scroll-scrubbed character color-fill across the ENTIRE application
  const selectors = [
    '.what-we-do-heading',
    '.section-heading',
    '.spa-heading',
    '.model-card h3.serif-display',
    '.editorial-card h3.serif-display',
    '.next-page h3.serif-display',
    '.system-map h3.serif-display',
    '.production-note h3.serif-display',
    '.surface h2.serif-display',
    '.footer-tagline',
    '.section-copy',
    '.intro > div > p',
    '.page-intro > div > p',
    '.production-note > p',
    '.assurance-copy',
  ].join(', ');

  const rawTargets = Array.from(document.querySelectorAll(selectors)).filter(
    (el) => !el.closest('.hero-center-stage') && !el.dataset.m13Init
  );

  // Split text into words + characters while preserving <br> and child spans (e.g. #runtime-status)
  const items = [];

  const splitNodeIntoChars = (el, charsOut) => {
    const htmlLines = el.innerHTML.split(/<br\s*\/?>/i);
    const fullText = el.textContent.replace(/\s+/g, ' ').trim();
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', fullText);
    el.innerHTML = '';

    htmlLines.forEach((chunk, lineIdx) => {
      if (lineIdx > 0) el.appendChild(document.createElement('br'));
      const tmp = document.createElement('div');
      tmp.innerHTML = chunk;
      const text = tmp.textContent.replace(/\s+/g, ' ').trim();
      const words = text.split(/\s+/).filter(Boolean);
      words.forEach((word, wordIdx) => {
        const wordWrap = document.createElement('span');
        wordWrap.className = 'm13-word';
        wordWrap.setAttribute('aria-hidden', 'true');
        for (const ch of word) {
          const span = document.createElement('span');
          span.className = 'm13-char';
          span.textContent = ch;
          charsOut.push(span);
          wordWrap.appendChild(span);
        }
        el.appendChild(wordWrap);
        if (wordIdx < words.length - 1) {
          el.appendChild(document.createTextNode(' '));
        }
      });
    });
  };

  rawTargets.forEach((el) => {
    // Skip paragraphs that contain dynamic status spans updated by JS (#runtime-status)
    if (el.querySelector('#runtime-status, [data-runtime-status]')) {
      el.classList.add('m13-copy-fill');
      return;
    }
    el.dataset.m13Init = '1';
    el.classList.add('m13-scroll-text');
    const isDark = Boolean(el.closest('.tribe-footer, .model-card, .intent-panel, .hero-chart'));
    if (isDark) el.classList.add('m13-on-dark');

    const isCopy = el.matches('p') && !el.classList.contains('footer-tagline');
    const chars = [];
    splitNodeIntoChars(el, chars);
    if (!chars.length) return;

    const isWhatWeDo = el.classList.contains('what-we-do-heading');
    items.push({
      el,
      chars,
      isDark,
      isCopy,
      isWhatWeDo,
      target: 0,
      current: 0,
      lastPainted: -1,
    });
  });

  // Helper: interpolate character color (muted -> Behavior Lab cyan/cobalt frontier -> crisp ink)
  const paintItem = (item, progress) => {
    const n = item.chars.length;
    if (!n) return;
    // Spread controls how many characters are actively transitioning at the color frontier
    const spread = item.isCopy ? Math.max(8, n * 0.14) : Math.max(4.5, n * 0.12);
    const head = progress * (n + spread);

    // Palette endpoints (zero orange — pure Behavior Lab ink / cyan / cobalt / paper)
    const mutedR = item.isDark ? 250 : 6;
    const mutedG = item.isDark ? 250 : 20;
    const mutedB = item.isDark ? 248 : 27;
    const mutedA = item.isDark ? 0.24 : 0.20;

    const accR = item.isDark ? 101 : 10;
    const accG = item.isDark ? 217 : 153;
    const accB = item.isDark ? 238 : 195;

    const inkR = item.isDark ? 250 : 6;
    const inkG = item.isDark ? 250 : 20;
    const inkB = item.isDark ? 248 : 27;

    for (let i = 0; i < n; i++) {
      const ch = item.chars[i];
      const raw = (head - i) / spread;
      const p = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;

      if (p <= 0.001) {
        ch.style.color = `rgba(${mutedR}, ${mutedG}, ${mutedB}, ${mutedA})`;
        ch.style.transform = 'translate3d(0, 2px, 0)';
      } else if (p >= 0.999) {
        ch.style.color = `rgb(${inkR}, ${inkG}, ${inkB})`;
        ch.style.transform = 'translate3d(0, 0, 0)';
      } else if (p < 0.55) {
        // Phase 1: muted ink -> vivid cyan-cobalt color bloom
        const k = p / 0.55;
        const r = Math.round(mutedR + (accR - mutedR) * k);
        const g = Math.round(mutedG + (accG - mutedG) * k);
        const b = Math.round(mutedB + (accB - mutedB) * k);
        const a = (mutedA + (1 - mutedA) * k).toFixed(3);
        const dy = ((1 - p) * 2.2).toFixed(2);
        ch.style.color = `rgba(${r}, ${g}, ${b}, ${a})`;
        ch.style.transform = `translate3d(0, ${dy}px, 0)`;
      } else {
        // Phase 2: vivid cyan-cobalt color bloom -> crisp final ink
        const k = (p - 0.55) / 0.45;
        const r = Math.round(accR + (inkR - accR) * k);
        const g = Math.round(accG + (inkG - accG) * k);
        const b = Math.round(accB + (inkB - accB) * k);
        const dy = ((1 - p) * 2.2).toFixed(2);
        ch.style.color = `rgb(${r}, ${g}, ${b})`;
        ch.style.transform = `translate3d(0, ${dy}px, 0)`;
      }
    }
    item.lastPainted = progress;
  };

  // Initial paint at 0 (muted ink ready to fill on scroll)
  items.forEach((item) => paintItem(item, 0));

  // External hook for sticky Section 2 (.what-we-do-heading)
  let whatWeDoTarget = 0;
  let rafId = 0;

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(step);
  };

  window.__setWhatWeDoTextProgress = (p) => {
    const clamped = Math.max(0, Math.min(1, Number(p) || 0));
    if (Math.abs(clamped - whatWeDoTarget) > 0.001) {
      whatWeDoTarget = clamped;
      schedule();
    }
  };

  const computeTargets = () => {
    const vh = window.innerHeight || 900;
    const docScrollMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const atBottom = (window.scrollY || window.pageYOffset) >= docScrollMax - 24;

    for (const item of items) {
      if (item.isWhatWeDo) {
        const whatSec = document.getElementById('what-we-do');
        if (whatSec) {
          const wr = whatSec.getBoundingClientRect();
          const fillP = (vh * 0.55 - wr.top) / Math.max(1, wr.height * 0.44);
          item.target = Math.max(0, Math.min(1, fillP));
        } else {
          item.target = whatWeDoTarget;
        }
        continue;
      }
      const rect = item.el.getBoundingClientRect();
      // Start filling as element crosses 90% viewport height; complete by ~34% (or when near page bottom)
      const startY = vh * 0.90;
      const endY = item.isCopy ? vh * 0.42 : vh * 0.34;
      let p = (startY - rect.top) / Math.max(1, startY - endY);
      if (atBottom && rect.top < vh * 0.96) p = 1;
      item.target = Math.max(0, Math.min(1, p));
    }
  };

  const step = () => {
    rafId = 0;
    computeTargets();
    let needsMore = false;

    for (const item of items) {
      const diff = item.target - item.current;
      if (Math.abs(diff) > 0.0012) {
        item.current += diff * 0.16;
        needsMore = true;
      } else {
        item.current = item.target;
      }
      if (Math.abs(item.current - item.lastPainted) > 0.0008) {
        paintItem(item, item.current);
      }
    }

    if (needsMore) {
      rafId = requestAnimationFrame(step);
    }
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  schedule();

  // M13-style horizontal wipe reveal for eyebrow labels, badges & copy fallback
  const pillTargets = Array.from(
    document.querySelectorAll('.eyebrow, .eyebrow-caption, .card-kicker, .card-pill, .badge')
  ).filter((el) => !el.closest('.hero-center-stage'));
  pillTargets.forEach((el, idx) => {
    el.classList.add('m13-pill-wipe');
    el.style.setProperty('--pill-delay', `${(idx % 3) * 60}ms`);
  });

  const copyFallback = Array.from(document.querySelectorAll('.m13-copy-fill'));

  const syncWipes = () => {
    const vh = window.innerHeight || 900;
    const docScrollMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const atBottom = (window.scrollY || window.pageYOffset) >= docScrollMax - 24;
    pillTargets.forEach((el) => {
      const r = el.getBoundingClientRect();
      const visible = atBottom || r.top < vh * 0.95;
      el.classList.toggle('is-pill-visible', visible);
    });
    copyFallback.forEach((el) => {
      const r = el.getBoundingClientRect();
      const visible = atBottom || r.top < vh * 0.95;
      el.classList.toggle('is-copy-lit', visible);
    });
  };

  window.addEventListener('scroll', syncWipes, { passive: true });
  window.addEventListener('resize', syncWipes, { passive: true });
  syncWipes();
}

export function initRevealItems() {
  document.querySelectorAll(`
    .spa-section .surface, .intro-side, .runtime-card, .phone, .panel, .production-note,
    .insight-metrics, .section-copy, .model-actions, .stack-tile, .footer-cols, .footer-tagline,
    .footer-assurance, .footer-shortcuts
  `).forEach(el => el.setAttribute('data-reveal', ''));
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;

  if (REDUCED_MOTION()) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else if (entry.boundingClientRect.top >= innerHeight * .94) {
          entry.target.classList.remove('is-visible');
        }
      });
    },
    { threshold: 0, rootMargin: '0px 0px -5% 0px' }
  );
  items.forEach((el) => observer.observe(el));
}

export function initFooterCanvas() {
  const canvas = document.getElementById('footer-canvas');
  if (!canvas) return;
  const footer = canvas.closest('footer');
  if (!footer) return;

  let active = false;
  let rafId = 0;

  function draw(now) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = footer.clientWidth;
    const h = footer.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const t = (now * 0.00034) * (REDUCED_MOTION() ? 0.5 : 1);

    // Subtle radial ambient glow behind footer
    const bgGlow = ctx.createRadialGradient(w * 0.72, h * 0.25, 20, w * 0.72, h * 0.25, Math.max(w, h) * 0.65);
    bgGlow.addColorStop(0, 'rgba(10, 153, 195, 0.14)');
    bgGlow.addColorStop(1, 'rgba(6, 20, 27, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, w, h);

    // Low-contrast oversized backdrop wordmark anchored at bottom
    const fontSize = Math.max(54, Math.min(w * 0.128, 210));
    ctx.save();
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#0c2231';
    ctx.fillText('BEHAVIOR LAB', w / 2, h - Math.max(16, fontSize * 0.14));
    ctx.restore();

    // Multi-layer glowing orbital arcs sweeping across the dark footer
    const arcs = [
      { cx: w * 0.48, cy: h * 1.15, rx: w * 0.56, ry: h * 0.48, rot: -0.06, color: '#65d9ee', phase: 0.4 },
      { cx: w * 0.54, cy: h * 1.10, rx: w * 0.48, ry: h * 0.38, rot: 0.09, color: '#65d9ee', phase: 2.1 },
      { cx: w * 0.42, cy: h * 1.20, rx: w * 0.62, ry: h * 0.36, rot: -0.14, color: '#2563eb', phase: 4.0 },
    ];

    arcs.forEach((arc) => {
      ctx.save();
      ctx.translate(arc.cx, arc.cy);
      ctx.rotate(arc.rot);
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(101, 217, 238, 0.14)';
      ctx.lineWidth = 1;
      ctx.ellipse(0, 0, arc.rx, arc.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const a = t + arc.phase;
      const px = Math.cos(a) * arc.rx;
      const py = Math.sin(a) * arc.ry;

      const glow = ctx.createRadialGradient(px, py, 0, px, py, 22);
      glow.addColorStop(0, arc.color);
      glow.addColorStop(1, arc.color + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = arc.color;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (active) {
      rafId = requestAnimationFrame(draw);
    }
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(rafId);
      if (active) rafId = requestAnimationFrame(draw);
    },
    { threshold: 0.02 }
  );
  observer.observe(footer);
  window.addEventListener('resize', () => {
    if (active) { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(draw); }
  });
}

export function decorateButtons() {
  document.querySelectorAll('.tribe-cta:not([data-decorated])').forEach((btn) => {
    btn.setAttribute('data-decorated', 'true');
    const text = btn.textContent.trim();
    btn.innerHTML = `<span class="cta-label">${text}</span><span class="cta-spacer" aria-hidden="true"></span>${createChevronDotsSvg()}`;
  });
}

export function initHeaderContrast() {
  const footer = document.querySelector('.tribe-footer');
  const progressBar = document.getElementById('scroll-progress-bar');
  const check = () => {
    const y = window.scrollY || window.pageYOffset;
    if (footer) {
      const rect = footer.getBoundingClientRect();
      document.body.classList.toggle('header-on-dark', rect.top <= 64);
    }
    document.body.classList.toggle('is-scrolled', y > 130);
    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll)).toFixed(4)})`;
    }
  };
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check, { passive: true });
  check();
}

function initPressFeedback() {
  const press = event => {
    const control = event.target.closest('a, button, summary');
    if (!control || control.matches(':disabled') || REDUCED_MOTION()) return;
    control.animate([{scale:'1'}, {scale:'.95', offset:.32}, {scale:'1.02', offset:.74}, {scale:'1'}],
      {duration:300, easing:'cubic-bezier(0.22, 1, 0.36, 1)'});
  };
  document.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) press(e);
  });
  document.addEventListener('keydown', e => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) press(e);
  });
}

export function initAnchorScroll() {
  const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

  const scrollToSection = (target) => {
    if (!target) return;
    const isTop = target.id === 'home';
    const offset = isTop ? 0 : target.id === 'playground' ? 68 : 80;
    const startY = window.scrollY || window.pageYOffset;
    const targetY = isTop
      ? 0
      : Math.max(0, Math.round(startY + target.getBoundingClientRect().top - offset));
    const dist = Math.abs(targetY - startY);
    const durationSec = Math.min(1.65, Math.max(1.0, dist / 2000));

    if (window.__tribeLenis && typeof window.__tribeLenis.scrollTo === 'function') {
      window.__tribeLenis.scrollTo(targetY, {
        duration: durationSec,
        easing: easeInOutQuart,
      });
    } else {
      const delta = targetY - startY;
      const durationMs = durationSec * 1000;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / durationMs);
        window.scrollTo(0, startY + delta * easeInOutQuart(p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  };

  document.addEventListener('click', (e) => {
    const tapBtn = e.target.closest('.tribe-cta, .shortcut-squares a');
    if (tapBtn) {
      tapBtn.classList.remove('is-tapped');
      void tapBtn.offsetWidth;
      tapBtn.classList.add('is-tapped');
      setTimeout(() => tapBtn.classList.remove('is-tapped'), 700);
    }

    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (link.matches('.tribe-center-mark, .tribe-wordmark')) {
      const centerMark = document.querySelector('.tribe-center-mark');
      if (centerMark) {
        centerMark.classList.remove('is-launching');
        void centerMark.offsetWidth;
        centerMark.classList.add('is-launching');
        setTimeout(() => centerMark.classList.remove('is-launching'), 700);
      }
    }
    scrollToSection(target);
  });

  const pathSection = location.pathname.replace(/^\/+/, '');
  if (['playground', 'architecture', 'insights'].includes(pathSection)) {
    const target = document.getElementById(pathSection);
    if (target) setTimeout(() => scrollToSection(target), 120);
  }
}

function initHeroTextAnimation() {
  const headline = document.querySelector('.hero-headline');
  const copy = document.querySelector('.hero-purpose-copy');
  const reduced = REDUCED_MOTION();

  if (headline) {
    headline.classList.add('hero-headline-animated');
    const chars = Array.from(headline.querySelectorAll('.split-char'));
    chars.forEach((ch, idx) => {
      ch.style.setProperty('--char-delay', `${idx * 18}ms`);
      // Apply subtle periodic cobalt-cyan shimmer wave to the final line ("all the way to insight.")
      if (idx >= 33) {
        ch.classList.add('hero-shimmer-char');
        ch.style.setProperty('--shimmer-delay', `${(idx - 33) * 42}ms`);
      }
    });
    if (!reduced) {
      headline.classList.remove('is-revealed');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => headline.classList.add('is-revealed'));
      });
    } else {
      headline.classList.add('is-revealed');
    }
  }

  if (copy && !copy.dataset.animatedCopy) {
    copy.dataset.animatedCopy = '1';
    const raw = copy.textContent.replace(/\s+/g, ' ').trim();
    copy.setAttribute('aria-label', raw);

    // Highlighted phrases that pulse sequentially in rhythm with the live signal loop
    const highlights = [
      'live clickstream sandbox',
      'Northline Events app',
      'captured in SQLite',
      'streamed through Kafka topics',
      'explainable interest profile',
      'real time',
    ];

    let remaining = raw;
    const segments = [];
    while (remaining.length > 0) {
      let earliestIdx = -1;
      let earliestMatch = '';
      for (const phrase of highlights) {
        const i = remaining.indexOf(phrase);
        if (i !== -1 && (earliestIdx === -1 || i < earliestIdx)) {
          earliestIdx = i;
          earliestMatch = phrase;
        }
      }
      if (earliestIdx === -1) {
        segments.push({ text: remaining, highlight: false });
        break;
      }
      if (earliestIdx > 0) {
        segments.push({ text: remaining.slice(0, earliestIdx), highlight: false });
      }
      segments.push({ text: earliestMatch, highlight: true });
      remaining = remaining.slice(earliestIdx + earliestMatch.length);
    }

    copy.innerHTML = '';
    let wordIdx = 0;
    const phraseEls = [];

    const appendWords = (container, text) => {
      const parts = text.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          container.appendChild(document.createTextNode(' '));
        } else {
          const span = document.createElement('span');
          span.className = 'hero-copy-word';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = part;
          span.style.setProperty('--word-delay', `${280 + wordIdx * 26}ms`);
          wordIdx += 1;
          container.appendChild(span);
        }
      });
    };

    segments.forEach((seg) => {
      if (seg.highlight) {
        const wrap = document.createElement('span');
        wrap.className = 'hero-live-phrase';
        wrap.setAttribute('aria-hidden', 'true');
        appendWords(wrap, seg.text);
        copy.appendChild(wrap);
        phraseEls.push(wrap);
      } else {
        appendWords(copy, seg.text);
      }
    });

    if (reduced) {
      copy.classList.add('is-copy-revealed');
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => copy.classList.add('is-copy-revealed'));
    });

    if (phraseEls.length) {
      let activeIdx = 0;
      const pulseNext = () => {
        phraseEls.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
        activeIdx = (activeIdx + 1) % phraseEls.length;
      };
      setTimeout(() => {
        pulseNext();
        setInterval(pulseNext, 950);
      }, 1150);
    }
  }
}

function initPreloader(onReveal) {
  const loader = document.getElementById('bl-preloader');
  if (!loader) {
    document.body.classList.remove('is-preloading');
    onReveal();
    return;
  }

  const fillEl = document.getElementById('bl-preloader-fill');
  const stageEl = document.getElementById('bl-preloader-stage');
  const pctEl = document.getElementById('bl-preloader-pct');

  const stages = [
    { at: 0, label: '01 · INITIALIZING OUTBOX' },
    { at: 30, label: '02 · ROUTING 9 KAFKA TOPICS' },
    { at: 64, label: '03 · MATERIALIZING SIGNALS' },
    { at: 92, label: '04 · PIPELINE READY' },
  ];

  const run = () => {
    loader.classList.remove('is-hidden', 'is-exiting');
    document.body.classList.add('is-preloading');
    if (fillEl) fillEl.style.width = '0%';
    if (pctEl) pctEl.textContent = '00%';
    if (stageEl) stageEl.textContent = stages[0].label;

    const reduced = REDUCED_MOTION();
    const duration = reduced ? 650 : 1550;
    const start = performance.now();
    let fontsReady = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { fontsReady = true; }).catch(() => { fontsReady = true; });
    } else {
      fontsReady = true;
    }

    let exited = false;
    const finish = () => {
      if (exited) return;
      exited = true;
      if (fillEl) fillEl.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      if (stageEl) stageEl.textContent = stages[stages.length - 1].label;

      setTimeout(() => {
        loader.classList.add('is-exiting');
        document.body.classList.remove('is-preloading');
        onReveal();
        setTimeout(() => {
          loader.classList.add('is-hidden');
        }, 820);
      }, 180);
    };

    const tick = (now) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - raw, 3);
      const pct = Math.min(99, Math.round(eased * 100));

      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
      if (stageEl) {
        let current = stages[0].label;
        for (const s of stages) {
          if (pct >= s.at) current = s.label;
        }
        if (stageEl.textContent !== current) stageEl.textContent = current;
      }

      if (raw < 1 || (!fontsReady && elapsed < 2400)) {
        requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    requestAnimationFrame(tick);
  };

  run();

  // Also replay if the browser restores the page from bfcache
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) run();
  });
}

export function initTribeChrome() {
  initPressFeedback();
  decorateButtons();
  initSmoothScroll();
  initAnchorScroll();
  initSplitReveal();
  initRevealItems();
  initCardTilt();
  initFooterCanvas();
  initHeaderContrast();
  initPreloader(() => {
    initHeroFormation();
    initHeroTextAnimation();
  });
}
