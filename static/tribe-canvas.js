const REDUCED_MOTION = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ellipsePoint(cx, cy, rx, ry, rot, theta) {
  const lx = Math.cos(theta) * rx;
  const ly = Math.sin(theta) * ry;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  return {
    x: cx + lx * cosR - ly * sinR,
    y: cy + lx * sinR + ly * cosR,
  };
}

// Project the rings edge-on as the hero folds into the next scene.
function drawOrbitScene(ctx, w, h, t, scroll, alpha, progress) {
  if (alpha <= 0) return;
  const cx = w / 2, cy = h / 2;
  const fold = clamp(scroll / .48);
  const open = clamp((scroll - .48) / .54);
  const radius = Math.min(w * .58, h * .39);
  const reach = lerp(Math.min(w * .44 + 22, h * .68), Math.min(w * .52, h * .5), fold);
  const angle = lerp(.68, Math.PI / 2, open);
  const axis = lerp(reach, radius * (.93 - progress * .24), open);
  ctx.save();
  ctx.globalAlpha = alpha * 0.72;
  ctx.strokeStyle = 'rgba(156,150,139,.44)';
  ctx.lineWidth = .85;

  const tracks = [
    [-0.26, 0.42],
    [0.34, 0.36],
    [0.05, 0.24],
    [0.72, 0.52],
    [1.24, 0.72],
    [-1.28, 0.58],
    [-0.58, 0.86],
  ];
  tracks.forEach(([tilt, ratio], i) => {
    const rot = lerp(tilt + t * 0.045 * (i % 2 ? 1 : -1) + 0.08 * Math.sin(t * 0.24 + i), angle, fold);
    const rx = lerp(reach, radius, open);
    const ry = lerp(reach * ratio, 1, fold) + open * radius * 0.99;
    const visibility = i === 4 ? 1 : i < 4 ? 1 - open : 1 - fold;
    if (!visibility) return;
    ctx.save();
    ctx.globalAlpha *= visibility;
    ctx.setLineDash(open > .4 ? [] : [2.5, 3.5]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  const side = Math.sin(progress * Math.PI * 1.4 + t * .28) * .22;
  if (fold > 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha *= fold;
    ctx.beginPath();
    ctx.moveTo(-axis, 0);
    ctx.lineTo(axis, 0);
    ctx.stroke();
    for (const sign of [-1, 0, 1]) {
      const x = sign * radius * .46;
      const y = -sign * radius * side * open;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * .49, Math.max(.1, radius * .49 * open), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (!sign) continue;
      ctx.beginPath();
      ctx.moveTo(sign * axis, 0);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = '#a9a197';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const i of [0, 1]) {
    const [tilt, ratio] = tracks[i];
    const rot = tilt + t * 0.045 * (i % 2 ? 1 : -1) + 0.08 * Math.sin(t * 0.24 + i);
    const phase = (i ? -0.9 : Math.PI * 0.85) + t * (i ? 0.68 : 0.84);
    const end = ellipsePoint(cx, cy, axis, 0, angle, i ? 0 : Math.PI);
    const size = lerp((i ? 34 : 46) * (1 + 0.14 * Math.sin(phase)), 24, fold);
    const color = i ? '#65d9ee' : '#00f7fb';
    const core = i ? '#2563eb' : '#009de5';
    const count = Math.max(1, Math.ceil(56 * (1 - fold * 0.92)));
    for (let j = count; j >= 0; j--) {
      const tail = j / count;
      const point = ellipsePoint(cx, cy, reach, reach * ratio, rot, phase - j * 0.015);
      const x = lerp(point.x, end.x, fold);
      const y = lerp(point.y, end.y, fold);
      const r = size * (1 - tail * 0.22);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, core);
      g.addColorStop(0.35, color);
      g.addColorStop(0.85, color);
      g.addColorStop(1, color + '00');
      ctx.globalAlpha = alpha * 0.65 * (j ? 0.2 * (1 - tail) ** 1.7 : 0.72);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  ctx.restore();
}

function drawRadialDial(ctx, w, h, t, alpha, progress) {
  if (alpha <= 0.01) return;
  ctx.save();
  // Kept subtle and strictly behind cards so Capture/Route/Understand stay crisp
  ctx.globalAlpha = alpha * 0.55;

  const isDesktop = w >= 1024;
  const cx = isDesktop ? w * 0.77 : w * 0.5;
  const cy = isDesktop ? h * 0.5 : h * 0.58;
  const radius = isDesktop ? Math.min(w * 0.41, h * 0.58) : Math.min(w, h) * 0.42;
  const spin = progress * 0.75 + t * 0.08;

  ctx.strokeStyle = 'rgba(169, 161, 151, 0.28)';
  ctx.lineWidth = 1;
  const ticks = 240;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2 + spin * 0.25;
    const r0 = radius * 0.96;
    const r1 = radius * 1.03;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  [0.96, 0.68].forEach((scale) => {
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(169, 161, 151, 0.24)';
    ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
    ctx.stroke();
  });

  const spokes = 24;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + spin * 0.25;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(169, 161, 151, 0.14)';
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.96, cy + Math.sin(a) * radius * 0.96);
    ctx.stroke();
  }

  const dotCount = 26;
  const highlights = {
    7: '#65d9ee',
    8: '#38bdf8',
    9: '#2563eb',
    10: '#0d4e6e',
  };
  for (let i = 0; i < dotCount; i++) {
    const a = (i / dotCount) * Math.PI * 2 + spin * 1.4;
    const r = radius * (0.51 + 0.35 * Math.sin(i * 0.31 + progress * 4 + t * .32));
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    ctx.fillStyle = highlights[i] || 'rgba(169, 161, 151, 0.6)';
    ctx.beginPath();
    ctx.arc(px, py, highlights[i] ? 6.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVennOrbits(ctx, w, h, t, alpha, progress) {
  if (alpha <= 0.01) return;
  ctx.save();
  // Subtle ambient background so the phone, signals, and 4 primitives stand out clearly
  ctx.globalAlpha = alpha * 0.22;

  const isDesktop = w >= 1024;
  const cx = isDesktop ? w * 0.25 : w * 0.5;
  const cy = h * 0.52;
  const r = isDesktop ? Math.min(w * 0.16, h * 0.26) : Math.min(w, h) * 0.22;
  const rot = t * 0.22 + progress * 0.8;

  ctx.strokeStyle = 'rgba(169, 161, 151, 0.42)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    const ox = cx + Math.cos(a) * (r * 0.62);
    const oy = cy + Math.sin(a) * (r * 0.62);
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const nodes = [
    { angle: rot + 0.3, dist: r * 0.5, color: '#2563eb' },
    { angle: rot + 2.4, dist: r * 0.18, color: '#65d9ee' },
    { angle: rot + 4.2, dist: r * 1.48, color: '#0d4e6e' },
    { angle: rot + 5.3, dist: r * 0.45, color: '#a9a197' },
  ];
  nodes.forEach((n) => {
    ctx.fillStyle = n.color;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(n.angle) * n.dist, cy + Math.sin(n.angle) * n.dist, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

export function initOrbitalExperience() {
  const canvas = document.getElementById('orbital-canvas');
  if (!canvas) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const whatSec = document.getElementById('what-we-do');
  const modelSec = document.getElementById('model');
  const partnersSec = document.getElementById('partners');
  const newsSec = document.getElementById('newsroom');

  const heroFixedBottom = document.querySelector('.hero-fixed-bottom');
  const heroGrid = document.querySelector('.hero-grid');
  const whatOverlay = document.querySelector('.what-we-do-overlay');
  const whatHeading = whatOverlay?.querySelector('h2');
  const modelCardWraps = Array.from(document.querySelectorAll('.model-card-wrap'));

  let rafId = 0;
  const start = performance.now();

  function updateCards(vh) {
    modelCardWraps.forEach((wrap, idx) => {
      const card = wrap.querySelector('.model-card');
      if (!card) return;
      const next = modelCardWraps[idx + 1];
      if (!next) {
        card.style.setProperty('--stack-scale', '1');
        return;
      }
      const nextRect = next.getBoundingClientRect();
      const overlap = clamp((vh * 0.85 - nextRect.top) / (vh * 0.45));
      const scale = lerp(1, 0.94, overlap);
      card.style.setProperty('--stack-scale', scale.toFixed(4));
    });
  }

  function frame(now) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const speedScale = motion.matches ? 0.65 : 1;
    const t = ((now - start) * 0.001) * speedScale;
    const scrollY = window.scrollY || window.pageYOffset;

    const whatRect = whatSec ? whatSec.getBoundingClientRect() : null;
    const modelRect = modelSec ? modelSec.getBoundingClientRect() : null;
    const partnersRect = partnersSec ? partnersSec.getBoundingClientRect() : null;
    const newsRect = newsSec ? newsSec.getBoundingClientRect() : null;

    const scroll = scrollY / h;
    const menuOpen = document.body.classList.contains('menu-open');
    const heroFade = clamp((.52 - scroll) / .28);
    if (heroFixedBottom) {
      heroFixedBottom.style.opacity = String(heroFade);
      heroFixedBottom.inert = menuOpen || heroFade < .2;
    }
    if (heroGrid) {
      heroGrid.style.opacity = String(clamp((.72 - scroll) / .38));
      heroGrid.style.transform = `translateY(${Math.min(scrollY, h) * .22}px)`;
    }

    let whatAlpha = 0;
    let whatProgress = 0;
    if (whatRect) {
      const enter = clamp((scroll - .52) / .28);
      const leave = clamp((whatRect.bottom - h * 0.92) / (h * .32));
      whatAlpha = enter * leave;
      whatProgress = clamp(-whatRect.top / Math.max(1, whatRect.height - h));
    }
    if (whatOverlay) {
      whatOverlay.style.opacity = String(whatAlpha);
      whatOverlay.inert = menuOpen || whatAlpha < .2;
      if (whatHeading) {
        whatHeading.classList.toggle('is-revealed', whatAlpha > .01);
        if (typeof window.__setWhatWeDoTextProgress === 'function') {
          const fillP = whatRect
            ? clamp((h * 0.55 - whatRect.top) / Math.max(1, whatRect.height * 0.42))
            : 0;
          window.__setWhatWeDoTextProgress(whatAlpha > 0.01 ? fillP : 0);
        }
      }
    }

    let modelAlpha = 0;
    let modelProgress = 0;
    if (modelRect) {
      const enter = clamp((h * 1.03 - modelRect.top) / (h * .48));
      const leave = clamp((modelRect.bottom - h * 0.2) / (h * 0.45));
      modelAlpha = enter * leave;
      modelProgress = clamp(-modelRect.top / Math.max(1, modelRect.height - h));
    }

    let partnersAlpha = 0;
    let partnersProgress = 0;
    if (partnersRect) {
      const enter = clamp((h * 0.78 - partnersRect.top) / (h * 0.4));
      const leave = clamp((partnersRect.bottom - h * 0.15) / (h * 0.4));
      partnersAlpha = enter * leave;
      partnersProgress = clamp((h - partnersRect.top) / (h + partnersRect.height));
    }

    let newsAlpha = 0;
    if (newsRect) {
      const enter = clamp((h * 0.85 - newsRect.top) / (h * 0.4));
      const leave = clamp(newsRect.bottom / (h * 0.4));
      newsAlpha = enter * leave * 0.35;
    }

    drawOrbitScene(ctx, w, h, t, scroll, whatAlpha, whatProgress);
    drawRadialDial(ctx, w, h, t, modelAlpha, modelProgress);
    drawVennOrbits(ctx, w, h, t, partnersAlpha + newsAlpha, partnersProgress);

    updateCards(h);

    rafId = 0;
    if (!document.hidden && (!newsRect || newsRect.bottom > -200)) schedule();
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }
  schedule();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);

  const scrollBtn = document.getElementById('hero-scroll-btn');
  if (scrollBtn && whatSec) {
    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();
      scrollBtn.classList.remove('is-clicked');
      void scrollBtn.offsetWidth;
      scrollBtn.classList.add('is-clicked');
      setTimeout(() => scrollBtn.classList.remove('is-clicked'), 850);

      const rect = whatSec.getBoundingClientRect();
      const targetY = Math.max(0, Math.round((window.scrollY || window.pageYOffset) + rect.top + rect.height * 0.22));
      const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

      if (window.__tribeLenis && typeof window.__tribeLenis.scrollTo === 'function') {
        window.__tribeLenis.scrollTo(targetY, {
          duration: 1.3,
          easing: easeInOutQuart,
        });
      } else {
        const startY = window.scrollY || window.pageYOffset;
        const delta = targetY - startY;
        const duration = 1150;
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          window.scrollTo(0, startY + delta * easeInOutQuart(p));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    });
  }

  return () => cancelAnimationFrame(rafId);
}

// Looping Hero Right-Side Motion Graphic (Remotion-inspired Canvas Telemetry Loop)
export function initHeroTelemetryCanvas() {
  const canvas = document.getElementById('hero-telemetry-canvas');
  if (!canvas) return;

  let active = true;
  let rafId = 0;
  const start = performance.now();

  // Rapid-fire realistic Northline mobile interactions (fast 0.82s cycle)
  const events = [
    {
      label: 'content_view',
      shortLabel: 'view',
      cta: 'OPEN NORTH SUMMIT',
      topic: 'behavior.conferences',
      shortTopic: 'conferences',
      pts: '+1',
      ptsNum: 1,
      color: '#0a99c3',
      lane: 0,
      bar: 0,
      chipIdx: 1,
      tabIdx: 0,
      tapTarget: 'banner',
      cardTag: 'NORTHLINE / TORONTO',
      cardTitle: 'North Summit 2026',
      cardMeta: 'Dec 8 · Harbour Hall · $149',
      subTitle: 'Harbour Gala Night',
      subMeta: 'Montréal · $95 CAD',
    },
    {
      label: 'bookmark_add',
      shortLabel: 'bookmark',
      cta: 'SAVED TO WATCHLIST ★',
      topic: 'behavior.shows',
      shortTopic: 'shows',
      pts: '+4',
      ptsNum: 4,
      color: '#38bdf8',
      lane: 1,
      bar: 1,
      chipIdx: 2,
      tabIdx: 0,
      tapTarget: 'bookmark',
      cardTag: 'LIVE SHOWCASE · MTL',
      cardTitle: 'Harbour Gala Night',
      cardMeta: 'Dec 14 · Waterfront · $95',
      subTitle: 'Design Ops Workshop',
      subMeta: 'Ottawa · $120 CAD',
    },
    {
      label: 'ticket_purchase',
      shortLabel: 'ticket',
      cta: 'BUY 2 PASSES · $298',
      topic: 'business.commerce',
      shortTopic: 'commerce',
      pts: '+8',
      ptsNum: 8,
      color: '#2563eb',
      lane: 2,
      bar: 0,
      chipIdx: 1,
      tabIdx: 2,
      tapTarget: 'cta',
      cardTag: 'CHECKOUT · INSTANT QR',
      cardTitle: 'North Summit 2026',
      cardMeta: '2 × General Pass · $298 CAD',
      subTitle: 'NL-SUMMIT-01 · Ready',
      subMeta: 'Gate A Digital Wallet',
    },
    {
      label: 'meeting_booked',
      shortLabel: 'meeting',
      cta: 'BOOK 10:00 ET SLOT',
      topic: 'business.meetings',
      shortTopic: 'meetings',
      pts: '+6',
      ptsNum: 6,
      color: '#0d5c80',
      lane: 1,
      bar: 2,
      chipIdx: 3,
      tabIdx: 3,
      tapTarget: 'cta',
      cardTag: 'PLANNER · ADVISORY',
      cardTitle: 'Venue & AV Review',
      cardMeta: 'Harbour Hall · 120 Guests',
      subTitle: 'Proposal Brief · Saved',
      subMeta: 'Toronto · AV + Stage',
    },
    {
      label: 'product_purchase',
      shortLabel: 'merch',
      cta: 'ORDER TOTE · $32',
      topic: 'business.commerce',
      shortTopic: 'commerce',
      pts: '+6',
      ptsNum: 6,
      color: '#2563eb',
      lane: 2,
      bar: 3,
      chipIdx: 0,
      tabIdx: 1,
      tapTarget: 'subcard',
      cardTag: 'EVENT SHOP · PICKUP',
      cardTitle: 'Northline Canvas Tote',
      cardMeta: 'Harbour Hall Desk · $32',
      subTitle: 'Summit Hoodie · Navy',
      subMeta: 'Pickup · $68 CAD',
    },
    {
      label: 'proposal_request',
      shortLabel: 'proposal',
      cta: 'REQUEST PROPOSAL',
      topic: 'business.planning',
      shortTopic: 'planning',
      pts: '+10',
      ptsNum: 10,
      color: '#0a99c3',
      lane: 0,
      bar: 2,
      chipIdx: 3,
      tabIdx: 3,
      tapTarget: 'cta',
      cardTag: 'HIGH-INTENT · BRIEF',
      cardTitle: 'Partner Summit Brief',
      cardMeta: '120 Guests · Custom AV',
      subTitle: 'Consultation Confirmed',
      subMeta: 'Dec 1 · 10:00 ET',
    },
  ];

  const chips = ['All', 'Conf', 'Shows', 'Work'];
  const tabs = ['Events', 'Shop', 'Tickets', 'Work'];
  const barLabels = ['Conferences', 'Shows', 'Meetings', 'Workshops'];
  const barCurrent = [0.62, 0.44, 0.36, 0.30];
  const barPoints = [42, 28, 22, 18];
  const recentRows = [
    { event: 'content_view', topic: 'conferences', pts: '+1', color: '#0a99c3', age: 1 },
    { event: 'bookmark_add', topic: 'shows', pts: '+4', color: '#38bdf8', age: 2 },
    { event: 'meeting_booked', topic: 'meetings', pts: '+6', color: '#0d5c80', age: 3 },
  ];

  let lastCycleIndex = -1;
  let totalScore = 110;
  let lastClickFlash = 0;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function draw(now) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 640);
    const h = Math.max(240, rect.height || 470);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Very fast, snappy cadence (~0.82s per click)
    const speed = REDUCED_MOTION() ? 0.4 : 1;
    const elapsed = (Math.max(0, now - start) * 0.001) * speed;
    const cycleLen = 0.82;
    const totalStep = Math.floor(elapsed / cycleLen);
    const phase = (elapsed % cycleLen) / cycleLen;
    const idx = totalStep % events.length;
    const prevIdx = (idx - 1 + events.length) % events.length;
    const ev = events[idx];
    const prevEv = events[prevIdx];

    // Update live telemetry table + score instantaneously as each click lands
    if (totalStep !== lastCycleIndex) {
      lastCycleIndex = totalStep;
      totalScore += ev.ptsNum;
      barPoints[ev.bar] += ev.ptsNum;
      lastClickFlash = 1;
      recentRows.unshift({
        event: ev.label,
        topic: ev.shortTopic,
        pts: ev.pts,
        color: ev.color,
        age: 0,
      });
      if (recentRows.length > 3) recentRows.pop();
    }
    lastClickFlash = Math.max(0, lastClickFlash - 0.045);

    // Shared layout geometry for Phone (left) + Gold Profile Table (right)
    const phoneX = 8;
    const phoneY = h * 0.03;
    const phoneW = w * 0.39;
    const phoneH = h * 0.94;
    const innerX = phoneX + 6;
    const innerY = phoneY + 6;
    const innerW = phoneW - 12;
    const innerH = phoneH - 12;

    const headerY = innerY + 34;
    const chipY = headerY + 10;
    const cardPad = 10;
    const eCardX = innerX + cardPad;
    const eCardY = chipY + 25;
    const eCardW = innerW - cardPad * 2;
    const eCardH = innerH * 0.34;
    const bmX = eCardX + eCardW - 22;
    const bmY = eCardY + 8;
    const btnX = eCardX;
    const btnY = eCardY + eCardH + 9;
    const btnW = eCardW;
    const btnH = 29;
    const subY = btnY + btnH + 9;
    const navH = 38;
    const subH = Math.max(46, innerY + innerH - navH - subY - 8);

    const getTapPoint = (item) => {
      if (item.tapTarget === 'bookmark') return { x: bmX + 7.5, y: bmY + 7.5 };
      if (item.tapTarget === 'banner') return { x: eCardX + eCardW * 0.55, y: eCardY + eCardH * 0.58 };
      if (item.tapTarget === 'subcard') return { x: eCardX + eCardW * 0.62, y: subY + subH * 0.5 };
      return { x: btnX + btnW * 0.72, y: btnY + btnH * 0.5 };
    };
    const curTap = getTapPoint(ev);
    const prevTap = getTapPoint(prevEv);

    const startX = phoneX + phoneW - 2;
    const startY = curTap.y;
    const endX = w * 0.55;
    const laneYs = [h * 0.24, h * 0.50, h * 0.76];
    const cardX = endX + 2;
    const cardY = h * 0.03;
    const cardW = w - cardX - 8;
    const cardH = h * 0.94;

    // =====================================================
    // 1. SIGNAL LANES (behind panels)
    // =====================================================
    laneYs.forEach((ly, i) => {
      const isCurrent = i === ev.lane;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(startX + 34, startY, endX - 36, ly, endX, ly);
      ctx.strokeStyle = isCurrent ? ev.color : 'rgba(6, 20, 27, 0.14)';
      ctx.lineWidth = isCurrent ? 2.2 : 1;
      ctx.setLineDash(isCurrent ? [] : [3.5, 3.5]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // =====================================================
    // 2. RIGHT LIVE UPDATING GOLD PROFILE & TELEMETRY TABLE
    // =====================================================
    ctx.save();
    ctx.shadowColor = 'rgba(6, 20, 27, 0.16)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#06141b';
    roundRect(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.restore();

    // Subtle flash border when new click lands in the table
    ctx.strokeStyle = lastClickFlash > 0.05
      ? `rgba(101, 217, 238, ${(0.18 + lastClickFlash * 0.62).toFixed(2)})`
      : 'rgba(101, 217, 238, 0.14)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cardX + 0.6, cardY + 0.6, cardW - 1.2, cardH - 1.2, 17.5);
    ctx.stroke();

    // Header row: pulsing dot + GOLD PROFILE · LIVE + live total score pill
    const pulseR = 2.6 + Math.sin(elapsed * 8) * 0.7;
    ctx.fillStyle = '#65d9ee';
    ctx.beginPath();
    ctx.arc(cardX + 18, cardY + 23, pulseR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#65d9ee';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.fillText('GOLD PROFILE · LIVE', cardX + 26, cardY + 26);

    // Live total points pill on top-right
    const scoreTxt = `${totalScore} PTS`;
    ctx.fillStyle = 'rgba(101, 217, 238, 0.16)';
    roundRect(ctx, cardX + cardW - 66, cardY + 14, 52, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(scoreTxt, cardX + cardW - 40, cardY + 26);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#fafaf8';
    ctx.font = '400 17px "Newsreader", Georgia, serif';
    ctx.fillText('Interest Signal', cardX + 15, cardY + 49);

    // Active topic pill with instant highlight flash
    ctx.fillStyle = lastClickFlash > 0.25 ? 'rgba(101, 217, 238, 0.24)' : 'rgba(101, 217, 238, 0.12)';
    roundRect(ctx, cardX + 15, cardY + 58, cardW - 30, 23, 6);
    ctx.fill();
    ctx.fillStyle = '#65d9ee';
    ctx.font = '500 8.8px "IBM Plex Mono", monospace';
    ctx.fillText(ev.topic, cardX + 22, cardY + 72.5);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(ev.pts, cardX + cardW - 22, cardY + 72.5);
    ctx.textAlign = 'left';

    // 4 Snappy Interest Bars with live numeric points + instant delta badge
    const targetBars = [
      0.52 + (ev.bar === 0 ? 0.40 : 0.04 * Math.sin(elapsed * 2)),
      0.40 + (ev.bar === 1 ? 0.42 : 0.04 * Math.cos(elapsed * 2)),
      0.34 + (ev.bar === 2 ? 0.46 : 0.04 * Math.sin(elapsed * 2 + 1)),
      0.28 + (ev.bar === 3 ? 0.44 : 0.04 * Math.sin(elapsed * 2 + 2)),
    ];

    const barsTop = cardY + 98;
    const barRowH = 34;
    barLabels.forEach((lbl, i) => {
      barCurrent[i] = lerp(barCurrent[i], clamp(targetBars[i], 0.18, 0.96), 0.24);
      const by = barsTop + i * barRowH;
      const isUpdated = i === ev.bar;

      ctx.fillStyle = isUpdated ? '#ffffff' : '#b7c7d1';
      ctx.font = `${isUpdated ? '600' : '500'} 9px "IBM Plex Mono", monospace`;
      ctx.fillText(lbl, cardX + 15, by);

      ctx.fillStyle = isUpdated ? '#65d9ee' : '#8ea3b0';
      ctx.textAlign = 'right';
      const ptsDisplay = isUpdated && lastClickFlash > 0.15
        ? `${barPoints[i]} pts (${ev.pts})`
        : `${barPoints[i]} pts`;
      ctx.fillText(ptsDisplay, cardX + cardW - 15, by);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(195, 208, 216, 0.15)';
      roundRect(ctx, cardX + 15, by + 6, cardW - 30, 7.5, 3.75);
      ctx.fill();

      ctx.fillStyle = isUpdated ? ev.color : '#65d9ee';
      roundRect(ctx, cardX + 15, by + 6, (cardW - 30) * barCurrent[i], 7.5, 3.75);
      ctx.fill();
    });

    // Live Updating Event Table (updates every click with highlighted newest row!)
    const tblTop = barsTop + barLabels.length * barRowH + 8;
    const tblW = cardW - 30;
    const tblH = Math.max(88, cardY + cardH - tblTop - 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, cardX + 15, tblTop, tblW, tblH, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(101, 217, 238, 0.14)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Table header
    ctx.fillStyle = '#7b93a1';
    ctx.font = '600 7.2px "IBM Plex Mono", monospace';
    ctx.fillText('LIVE STREAM', cardX + 23, tblTop + 15);
    ctx.textAlign = 'right';
    ctx.fillText('SIGNAL', cardX + 15 + tblW - 8, tblTop + 15);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(cardX + 21, tblTop + 21);
    ctx.lineTo(cardX + 15 + tblW - 6, tblTop + 21);
    ctx.stroke();

    // 3 Live Table Rows (row 0 flashes & slides in smoothly on every click)
    const rowStart = tblTop + 25;
    const rowH = Math.min(24, (tblH - 28) / 3);
    recentRows.forEach((row, ri) => {
      const slideOffset = ri === 0 ? (1 - clamp(phase / 0.22)) * -6 : 0;
      const ry = rowStart + ri * rowH + slideOffset;

      if (ri === 0) {
        ctx.fillStyle = `rgba(101, 217, 238, ${(0.08 + lastClickFlash * 0.24).toFixed(2)})`;
        roundRect(ctx, cardX + 20, ry, tblW - 10, rowH - 3, 5);
        ctx.fill();
      }

      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(cardX + 27, ry + (rowH - 3) / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ri === 0 ? '#ffffff' : '#b7c7d1';
      ctx.font = `${ri === 0 ? '600' : '500'} 8px "IBM Plex Mono", monospace`;
      ctx.fillText(row.event, cardX + 34, ry + (rowH - 3) / 2 + 2.8);

      ctx.fillStyle = ri === 0 ? '#65d9ee' : '#8ea3b0';
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(row.pts, cardX + 15 + tblW - 10, ry + (rowH - 3) / 2 + 2.8);
      ctx.textAlign = 'left';
    });

    // =====================================================
    // 3. LEFT HYPER-REALISTIC MOBILE APPLICATION
    // =====================================================
    ctx.save();
    ctx.shadowColor = 'rgba(6, 20, 27, 0.18)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    const bezelGrad = ctx.createLinearGradient(phoneX, phoneY, phoneX + phoneW, phoneY + phoneH);
    bezelGrad.addColorStop(0, '#13242e');
    bezelGrad.addColorStop(0.45, '#06141b');
    bezelGrad.addColorStop(1, '#102029');
    ctx.fillStyle = bezelGrad;
    roundRect(ctx, phoneX, phoneY, phoneW, phoneH, 24);
    ctx.fill();
    ctx.restore();

    // Subtle metallic rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    roundRect(ctx, phoneX + 1, phoneY + 1, phoneW - 2, phoneH - 2, 23);
    ctx.stroke();

    // Screen canvas (clipped inside phone display)
    ctx.save();
    roundRect(ctx, innerX, innerY, innerW, innerH, 18);
    ctx.clip();
    ctx.fillStyle = '#fafaf8';
    ctx.fillRect(innerX, innerY, innerW, innerH);

    // iOS Status Bar (9:41 + Dynamic Island + Signal/Battery)
    ctx.fillStyle = '#06141b';
    ctx.font = '600 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('9:41', innerX + 12, innerY + 15);
    roundRect(ctx, innerX + innerW * 0.33, innerY + 6, innerW * 0.34, 11, 5.5);
    ctx.fill();
    const rx = innerX + innerW - 30;
    for (let b = 0; b < 3; b++) {
      ctx.fillStyle = '#06141b';
      ctx.fillRect(rx + b * 3.5, innerY + 13 - b * 2, 2, 3 + b * 2);
    }
    ctx.strokeStyle = '#06141b';
    ctx.lineWidth = 1;
    roundRect(ctx, rx + 13, innerY + 8.5, 11, 6.5, 1.5);
    ctx.stroke();
    ctx.fillStyle = '#06141b';
    ctx.fillRect(rx + 14.5, innerY + 10, 7.5, 3.5);

    // App Header: northline ✳
    ctx.fillStyle = '#06141b';
    ctx.font = '700 13.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('northline', innerX + 12, headerY);
    ctx.fillStyle = '#0a99c3';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('✳', innerX + innerW - 22, headerY);

    // Filter Chips Row (All / Conf / Shows / Work)
    let cxCursor = innerX + 10;
    const chipGap = 4;
    const chipW = (innerW - 20 - chipGap * 3) / 4;
    chips.forEach((lbl, ci) => {
      const isAct = ci === ev.chipIdx;
      ctx.fillStyle = isAct ? '#06141b' : '#ffffff';
      roundRect(ctx, cxCursor, chipY, chipW, 18, 9);
      ctx.fill();
      ctx.strokeStyle = isAct ? '#06141b' : 'rgba(6, 20, 27, 0.12)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = isAct ? '#fafaf8' : '#526068';
      ctx.font = '600 7.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, cxCursor + chipW / 2, chipY + 11.5);
      ctx.textAlign = 'left';
      cxCursor += chipW + chipGap;
    });

    // Primary Event Card
    const isBannerTap = ev.tapTarget === 'banner' && phase < 0.25;
    const cardScaleY = isBannerTap ? 1.5 : 0;

    const grad = ctx.createLinearGradient(eCardX, eCardY, eCardX + eCardW, eCardY + eCardH);
    grad.addColorStop(0, '#06141b');
    grad.addColorStop(0.55, '#0a3346');
    grad.addColorStop(1, ev.color);
    ctx.fillStyle = grad;
    roundRect(ctx, eCardX, eCardY + cardScaleY, eCardW, eCardH, 11);
    ctx.fill();

    // Specular diagonal glass sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.moveTo(eCardX + eCardW * 0.45, eCardY);
    ctx.lineTo(eCardX + eCardW, eCardY);
    ctx.lineTo(eCardX + eCardW, eCardY + eCardH * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#65d9ee';
    ctx.font = '600 7.5px "IBM Plex Mono", monospace';
    ctx.fillText(ev.cardTag, eCardX + 10, eCardY + 17 + cardScaleY);

    ctx.fillStyle = ev.tapTarget === 'bookmark' ? '#65d9ee' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, bmX, bmY + cardScaleY, 15, 15, 7.5);
    ctx.fill();
    ctx.fillStyle = ev.tapTarget === 'bookmark' ? '#06141b' : '#ffffff';
    ctx.font = '700 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', bmX + 7.5, bmY + 10.5 + cardScaleY);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#ffffff';
    ctx.font = '400 15px "Newsreader", Georgia, serif';
    ctx.fillText(ev.cardTitle, eCardX + 10, eCardY + eCardH - 24 + cardScaleY);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '500 8px "IBM Plex Mono", monospace';
    ctx.fillText(ev.cardMeta, eCardX + 10, eCardY + eCardH - 10 + cardScaleY);

    // Primary Interactive CTA Button
    const isCtaPress = ev.tapTarget === 'cta' && phase < 0.28;
    const pressOffset = isCtaPress ? 2 : 0;

    ctx.fillStyle = isCtaPress ? ev.color : '#06141b';
    roundRect(ctx, btnX, btnY + pressOffset, btnW, btnH, 7);
    ctx.fill();
    ctx.fillStyle = '#fafaf8';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.fillText(ev.cta, btnX + 10, btnY + 18 + pressOffset);
    ctx.fillStyle = '#65d9ee';
    ctx.textAlign = 'right';
    ctx.fillText('→', btnX + btnW - 10, btnY + 18 + pressOffset);
    ctx.textAlign = 'left';

    // Secondary Feed Card
    const isSubPress = ev.tapTarget === 'subcard' && phase < 0.25;
    ctx.fillStyle = isSubPress ? '#eef7fb' : '#ffffff';
    roundRect(ctx, eCardX, subY, eCardW, subH, 9);
    ctx.fill();
    ctx.strokeStyle = isSubPress ? ev.color : 'rgba(6, 20, 27, 0.10)';
    ctx.lineWidth = isSubPress ? 1.3 : 0.9;
    ctx.stroke();

    const thumbSize = Math.min(34, subH - 14);
    const tGrad = ctx.createLinearGradient(eCardX + 8, subY + 8, eCardX + 8 + thumbSize, subY + 8 + thumbSize);
    tGrad.addColorStop(0, '#0d4e6e');
    tGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = tGrad;
    roundRect(ctx, eCardX + 8, subY + (subH - thumbSize) / 2, thumbSize, thumbSize, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 8px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NL', eCardX + 8 + thumbSize / 2, subY + subH / 2 + 3);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#06141b';
    ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ev.subTitle, eCardX + 14 + thumbSize, subY + subH * 0.42);
    ctx.fillStyle = '#68767e';
    ctx.font = '500 7.8px "IBM Plex Mono", monospace';
    ctx.fillText(ev.subMeta, eCardX + 14 + thumbSize, subY + subH * 0.72);

    // Bottom Navigation Bar + Home Indicator
    const navY = innerY + innerH - navH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(innerX, navY, innerW, navH);
    ctx.strokeStyle = 'rgba(6, 20, 27, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerX, navY);
    ctx.lineTo(innerX + innerW, navY);
    ctx.stroke();

    const tabW = innerW / 4;
    tabs.forEach((tName, ti) => {
      const isTabAct = ti === ev.tabIdx;
      const tx = innerX + ti * tabW + tabW / 2;
      ctx.fillStyle = isTabAct ? '#0a99c3' : '#94a0a8';
      ctx.beginPath();
      ctx.arc(tx, navY + 12, isTabAct ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${isTabAct ? '600' : '500'} 7px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(tName, tx, navY + 24);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = 'rgba(6, 20, 27, 0.78)';
    roundRect(ctx, innerX + innerW * 0.34, innerY + innerH - 7, innerW * 0.32, 3, 1.5);
    ctx.fill();

    // Multi-Ring Water-Wave Click Ripple Effect (3 concentric expanding waves)
    if (phase < 0.74) {
      const rp = phase / 0.74;
      const impact = ctx.createRadialGradient(curTap.x, curTap.y, 0, curTap.x, curTap.y, 28 * rp + 6);
      impact.addColorStop(0, ev.color + '55');
      impact.addColorStop(0.55, ev.color + '1c');
      impact.addColorStop(1, ev.color + '00');
      ctx.fillStyle = impact;
      ctx.beginPath();
      ctx.arc(curTap.x, curTap.y, 28 * rp + 6, 0, Math.PI * 2);
      ctx.fill();

      [0, 0.14, 0.28].forEach((delay, wi) => {
        const wp = clamp((rp - delay) / (1 - delay));
        if (wp > 0 && wp < 1) {
          const eased = 1 - Math.pow(1 - wp, 3);
          ctx.strokeStyle = wi === 0 ? '#65d9ee' : ev.color;
          ctx.globalAlpha = (1 - wp) * (0.95 - wi * 0.22);
          ctx.lineWidth = Math.max(0.8, 2.6 - wi * 0.65 - wp * 1.2);
          ctx.beginPath();
          ctx.arc(curTap.x, curTap.y, 4 + eased * (28 + wi * 9), 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      });
    }

    // Fast-gliding realistic touch indicator dot
    const glide = clamp(phase / 0.16);
    const easedGlide = 1 - Math.pow(1 - glide, 3);
    const fingerX = lerp(prevTap.x, curTap.x, easedGlide);
    const fingerY = lerp(prevTap.y, curTap.y, easedGlide);
    const fingerScale = phase < 0.22 ? 0.82 : 1;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.shadowColor = 'rgba(6, 20, 27, 0.28)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(fingerX, fingerY, 6.2 * fingerScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ev.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end screen clip

    // =====================================================
    // 4. HIGH-SPEED SIGNAL COMET PACKET (on top)
    // =====================================================
    const tCurve = clamp((phase - 0.06) / 0.60);
    if (tCurve > 0 && tCurve < 1) {
      const ly = laneYs[ev.lane];
      const p0 = { x: startX, y: startY };
      const p1 = { x: startX + 34, y: startY };
      const p2 = { x: endX - 36, y: ly };
      const p3 = { x: endX, y: ly };
      const bezPt = (u) => {
        const inv = 1 - u;
        return {
          x: inv ** 3 * p0.x + 3 * inv ** 2 * u * p1.x + 3 * inv * u ** 2 * p2.x + u ** 3 * p3.x,
          y: inv ** 3 * p0.y + 3 * inv ** 2 * u * p1.y + 3 * inv * u ** 2 * p2.y + u ** 3 * p3.y,
        };
      };

      for (let s = 5; s >= 1; s--) {
        const tu = Math.max(0, tCurve - s * 0.045);
        const pt = bezPt(tu);
        ctx.fillStyle = ev.color;
        ctx.globalAlpha = (1 - s / 6) * 0.45;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6 - s * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const head = bezPt(tCurve);
      const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 18);
      glow.addColorStop(0, '#65d9ee');
      glow.addColorStop(0.5, ev.color + 'aa');
      glow.addColorStop(1, ev.color + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#06141b';
      roundRect(ctx, head.x - 16, head.y - 10, 32, 20, 10);
      ctx.fill();
      ctx.strokeStyle = '#65d9ee';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ev.pts, head.x, head.y + 3.2);
      ctx.textAlign = 'left';
    }

    if (active) rafId = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(rafId);
      if (active) rafId = requestAnimationFrame(draw);
    },
    { threshold: 0.05 }
  );
  observer.observe(canvas);
  rafId = requestAnimationFrame(draw);
}

export function initLissajousCanvases() {
  const canvases = document.querySelectorAll('.lissajous-canvas');
  if (!canvases.length) return;

  canvases.forEach((canvas) => {
    const variant = Number(canvas.dataset.variant || 0);
    const color = canvas.dataset.color || '#ffffff';
    let visible = false;
    let rafId = 0;

    function render(now) {
      const dpr = 2;
      const size = 88;
      if (canvas.width !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const t = (now * 0.0022) * (REDUCED_MOTION() ? 0.55 : 1);
      const grid = 11;
      const pad = 7;
      const step = (size - pad * 2) / (grid - 1);
      ctx.fillStyle = color;

      for (let row = 0; row < grid; row++) {
        for (let col = 0; col < grid; col++) {
          const nx = (col / (grid - 1)) * 2 - 1;
          const ny = (row / (grid - 1)) * 2 - 1;
          let energy = 0;

          if (variant === 0) {
            const dist = Math.hypot(nx, ny);
            energy = 0.5 + 0.5 * Math.cos(dist * 5.5 - t);
          } else if (variant === 1) {
            const diag1 = Math.abs(nx - ny);
            const diag2 = Math.abs(nx + ny);
            energy = 0.5 + 0.5 * Math.sin((diag1 - diag2) * 4 + t);
          } else {
            const liss = Math.sin(nx * 3 + t) * Math.cos(ny * 2.5 - t * 0.8);
            energy = 0.5 + 0.5 * liss;
          }

          const radius = 0.9 + Math.pow(energy, 1.5) * 2.1;
          ctx.globalAlpha = 0.28 + energy * 0.72;
          ctx.beginPath();
          ctx.arc(pad + col * step, pad + row * step, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (visible) {
        rafId = requestAnimationFrame(render);
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        cancelAnimationFrame(rafId);
        if (visible) rafId = requestAnimationFrame(render);
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);
  });
}
