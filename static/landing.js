import { setupShell, $, loadSample } from './shared.js?v=20261215m';
import { initOrbitalExperience, initHeroTelemetryCanvas, initLissajousCanvases } from './tribe-canvas.js?v=20261215m';
import { initWeaveHeroRibbon } from './weave-ribbon.js';

setupShell();
initOrbitalExperience();
initWeaveHeroRibbon();
initHeroTelemetryCanvas();
initLissajousCanvases();

import './app.js';
import './architecture.js';
import './insights.js';

const stage = $('#swarm-stage');
const phoneEl = $('#demo-phone-3d');
const handEl = $('#demo-hand-cursor');
const rippleEl = $('#demo-tap-ripple');
const packetEl = $('#demo-signal-packet');
const feedEl = $('#demo-signal-feed');
const stepperEl = $('#reg-stepper');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

let paused = false;
let visible = true;
let timer = null;
let stepTimeouts = [];
let tick = 0;
let total = 128;
let sceneIndex = 0;

if (stage && phoneEl) {
  const visitors = ['visitor_024', 'visitor_048', 'visitor_096', 'visitor_128', 'visitor_203'];
  const counts = { tickets: 0, meetings: 0, orders: 0, checkins: 0 };
  const feedItems = [];
  const chartHistory = [80, 74, 70, 62, 56, 48, 42, 34, 26];

  const scenes = [
    {
      tab: 'events',
      kicker: 'CORPORATE EVENTS · CANADA',
      heading: 'Find your next event.',
      chips: ['All', 'Conferences', 'Shows', 'Workshops'],
      activeChip: 'Conferences',
      cardTag: 'NORTHLINE / TORONTO',
      cardTitle: 'North Summit 2026',
      cardMeta: 'Dec 8 · Harbour Hall · $149 CAD',
      cta: 'Open North Summit',
      event: 'content_view',
      topic: 'behavior.conferences',
      pts: '+1',
      ptsNum: 1,
      accent: '#0a99c3',
      counterKey: null,
    },
    {
      tab: 'events',
      kicker: 'EVENT DETAILS · TORONTO',
      heading: 'North Summit 2026',
      chips: ['Keynote', 'Harbour Hall', '2 Passes'],
      activeChip: '2 Passes',
      cardTag: 'CHECKOUT READY',
      cardTitle: '2 × General Admission',
      cardMeta: 'Demo total · $298 CAD · Instant QR',
      cta: 'Buy 2 Summit Passes',
      event: 'ticket_purchase',
      topic: 'business.commerce',
      pts: '+8',
      ptsNum: 8,
      accent: '#2563eb',
      counterKey: 'tickets',
      counterInc: 2,
    },
    {
      tab: 'tickets',
      kicker: 'DIGITAL WALLET · 2 PASSES',
      heading: 'Your passes are ready.',
      chips: ['NL-SUMMIT-01', 'NL-SUMMIT-02'],
      activeChip: 'NL-SUMMIT-01',
      cardTag: 'ENTRY QR · VERIFIED',
      cardTitle: 'Harbour Hall Gate A',
      cardMeta: 'Scan at venue desk · Live attendance',
      cta: 'Simulate Check-In',
      event: 'ticket_checkin',
      topic: 'business.attendance',
      pts: 'LOG',
      ptsNum: 2,
      accent: '#0a99c3',
      counterKey: 'checkins',
      counterInc: 1,
    },
    {
      tab: 'shop',
      kicker: 'EVENT SHOP · PICKUP',
      heading: 'Northline Merch',
      chips: ['Tote', 'Hoodie', 'Badge'],
      activeChip: 'Tote',
      cardTag: 'HARBOUR HALL PICKUP',
      cardTitle: 'Northline Canvas Tote',
      cardMeta: '$32 CAD · Ready at registration desk',
      cta: 'Order Northline Tote',
      event: 'product_purchase',
      topic: 'business.commerce',
      pts: '+6',
      ptsNum: 6,
      accent: '#2563eb',
      counterKey: 'orders',
      counterInc: 1,
    },
    {
      tab: 'workspace',
      kicker: 'MEETINGS · PLANNER',
      heading: 'Book a consultation.',
      chips: ['Dec 1', '10:00 ET', '30 Min'],
      activeChip: '10:00 ET',
      cardTag: 'NORTHLINE ADVISORY',
      cardTitle: 'Venue & AV Review',
      cardMeta: 'Harbour Hall · 120 guests · Live slot',
      cta: 'Book 10:00 ET Slot',
      event: 'meeting_booked',
      topic: 'business.meetings',
      pts: '+6',
      ptsNum: 6,
      accent: '#0d4e6e',
      counterKey: 'meetings',
      counterInc: 1,
    },
    {
      tab: 'workspace',
      kicker: 'EVENT BRIEF · PROPOSAL',
      heading: 'Partner Summit Brief',
      chips: ['Toronto', '120 Guests', 'AV + Stage'],
      activeChip: 'AV + Stage',
      cardTag: 'HIGH-INTENT SIGNAL',
      cardTitle: 'Custom Proposal Request',
      cardMeta: 'Routed to organizer sales pipeline',
      cta: 'Request Proposal',
      event: 'proposal_requested',
      topic: 'business.planning',
      pts: '+10',
      ptsNum: 10,
      accent: '#2563eb',
      counterKey: 'meetings',
      counterInc: 1,
    },
  ];

  function clearStepTimers() {
    stepTimeouts.forEach((id) => clearTimeout(id));
    stepTimeouts = [];
  }

  function setStepper(activeIdx) {
    if (!stepperEl) return;
    stepperEl.querySelectorAll('span').forEach((el, idx) => {
      el.classList.toggle('is-active', idx === activeIdx);
      el.classList.toggle('is-done', idx < activeIdx);
    });
  }

  function renderPhone(scene) {
    const mini = $('#mini-scene');
    if (!mini) return;
    mini.innerHTML = `
      <div class="mini-scene-enter">
        <div class="demo-kicker">${scene.kicker}</div>
        <div class="demo-title">${scene.heading}</div>
        <div class="demo-chips">
          ${scene.chips.map((c) => `<span class="${c === scene.activeChip ? 'is-selected' : ''}">${c}</span>`).join('')}
        </div>
        <div class="mini-event-art">
          <span>${scene.cardTag}</span>
          <b>${scene.cardTitle}</b>
          <small>${scene.cardMeta}</small>
        </div>
        <button type="button" class="mini-tap" id="demo-active-cta">${scene.cta}</button>
      </div>
    `;

    const nav = $('#demo-phone-nav');
    if (nav) {
      nav.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.demoTab === scene.tab);
      });
    }

    const ctaBtn = $('#demo-active-cta');
    if (ctaBtn) {
      ctaBtn.onclick = () => {
        runStep(sceneIndex, true);
      };
    }
  }

  function updateGraphAndFeed(scene) {
    tick++;
    total += Math.max(1, Math.round(scene.ptsNum / 2));
    if (scene.counterKey) {
      counts[scene.counterKey] += scene.counterInc || 1;
    }

    if ($('#hero-count')) $('#hero-count').textContent = total.toLocaleString();
    if ($('#chart-delta')) $('#chart-delta').textContent = `${scene.pts} live`;
    if ($('#hero-event')) $('#hero-event').textContent = scene.event;
    if ($('#hero-topic')) $('#hero-topic').textContent = scene.topic;
    if ($('#hero-user')) $('#hero-user').textContent = visitors[tick % visitors.length];
    if ($('#hero-pts')) {
      $('#hero-pts').textContent = scene.pts === 'LOG' ? 'LOGGED' : `${scene.pts} PTS`;
      $('#hero-pts').style.background = scene.accent;
    }

    if ($('#design-count')) $('#design-count').textContent = counts.tickets;
    if ($('#travel-count')) $('#travel-count').textContent = counts.meetings;
    if ($('#food-count')) $('#food-count').textContent = counts.orders;
    if ($('#checkin-count')) $('#checkin-count').textContent = counts.checkins;

    // Update live chart smoothly upward with realistic variance
    const prevY = chartHistory[chartHistory.length - 1];
    const nextY = Math.max(10, Math.min(78, prevY - (scene.ptsNum * 1.4) + Math.sin(tick * 1.3) * 14));
    chartHistory.shift();
    chartHistory.push(nextY);
    const pts = chartHistory.map((y, i) => [i * 30, y]);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`).join(' ');
    if ($('#swarm-line')) $('#swarm-line').setAttribute('d', line);
    if ($('#swarm-area')) $('#swarm-area').setAttribute('d', line + ' L240 105 L0 105 Z');
    const last = pts[pts.length - 1];
    if ($('#swarm-dot')) {
      $('#swarm-dot').setAttribute('cx', last[0]);
      $('#swarm-dot').setAttribute('cy', last[1].toFixed(1));
    }

    // Update compact 3-item live registered signal feed
    feedItems.unshift({ event: scene.event, topic: scene.topic, pts: scene.pts, accent: scene.accent });
    if (feedItems.length > 3) feedItems.pop();
    if (feedEl) {
      feedEl.innerHTML = feedItems
        .map(
          (item, i) => `
          <div class="feed-row ${i === 0 ? 'feed-row-new' : ''}">
            <i style="background:${item.accent}"></i>
            <b>${item.event}</b>
            <span>${item.topic}</span>
            <em>${item.pts}</em>
          </div>`
        )
        .join('');
    }
  }

  function moveHandTo(el, pressAfter = true) {
    if (!handEl || !el || reduce.matches) return null;
    const stageRect = stage.getBoundingClientRect();
    const targetRect = el.getBoundingClientRect();
    const x = targetRect.left - stageRect.left + targetRect.width * 0.68;
    const y = targetRect.top - stageRect.top + targetRect.height * 0.55;
    handEl.style.opacity = '1';
    handEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

    // Subtle 3D phone tilt reacting to touch position
    const relX = (x / Math.max(1, stageRect.width) - 0.25) * 6;
    const relY = (y / Math.max(1, stageRect.height) - 0.5) * -6;
    phoneEl.style.transform = `perspective(1050px) rotateY(${(4 + relX).toFixed(1)}deg) rotateX(${(2 + relY).toFixed(1)}deg)`;

    if (pressAfter) {
      stepTimeouts.push(
        setTimeout(() => {
          handEl.classList.add('is-pressing');
          if (rippleEl) {
            rippleEl.style.left = `${x.toFixed(1)}px`;
            rippleEl.style.top = `${y.toFixed(1)}px`;
            rippleEl.classList.remove('is-popping');
            void rippleEl.offsetWidth;
            rippleEl.classList.add('is-popping');
          }
          stepTimeouts.push(setTimeout(() => handEl.classList.remove('is-pressing'), 240));
        }, 380)
      );
    }
    return { x, y };
  }

  function launchPacket(fromPos, scene) {
    if (!packetEl || !fromPos || reduce.matches) return;
    const card = $('#floating-event-card');
    if (!card) return;
    const stageRect = stage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const toX = cardRect.left - stageRect.left + cardRect.width * 0.35;
    const toY = cardRect.top - stageRect.top + cardRect.height * 0.5;
    const midX = (fromPos.x + toX) * 0.5;
    const midY = Math.min(fromPos.y, toY) - 34;

    packetEl.textContent = scene.pts;
    packetEl.style.background = scene.accent;
    packetEl.animate(
      [
        { transform: `translate3d(${fromPos.x}px, ${fromPos.y}px, 0) scale(0.6)`, opacity: 0 },
        { transform: `translate3d(${fromPos.x}px, ${fromPos.y}px, 0) scale(1.08)`, opacity: 1, offset: 0.14 },
        { transform: `translate3d(${midX}px, ${midY}px, 0) scale(1.02)`, opacity: 1, offset: 0.55 },
        { transform: `translate3d(${toX}px, ${toY}px, 0) scale(0.82)`, opacity: 0 },
      ],
      { duration: 540, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    );
  }

  function runStep(index, manual = false) {
    clearStepTimers();
    const scene = scenes[index];
    renderPhone(scene);
    setStepper(0);

    const ctaEl = $('#demo-active-cta');
    const tabBtn = $(`#demo-phone-nav button[data-demo-tab="${scene.tab}"]`);

    // Glide hand from active tab to CTA, press, launch packet, and update telemetry
    if (tabBtn && !manual && !reduce.matches) {
      moveHandTo(tabBtn, false);
      stepTimeouts.push(
        setTimeout(() => {
          const pos = moveHandTo(ctaEl, true);
          stepTimeouts.push(
            setTimeout(() => {
              if (ctaEl) {
                ctaEl.classList.remove('is-tapping');
                void ctaEl.offsetWidth;
                ctaEl.classList.add('is-tapping');
              }
              setStepper(1);
              launchPacket(pos, scene);
            }, 390)
          );
          stepTimeouts.push(
            setTimeout(() => {
              setStepper(2);
              const eventCard = $('#floating-event-card');
              if (eventCard && !reduce.matches) {
                eventCard.animate(
                  [
                    { borderColor: scene.accent, boxShadow: `0 0 0 4px ${scene.accent}33`, transform: 'translateY(-2px) scale(1.015)' },
                    { borderColor: 'rgba(6, 20, 27, 0.08)', boxShadow: '0 0 0 0 transparent', transform: 'translateY(0) scale(1)' },
                  ],
                  { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
                );
              }
              updateGraphAndFeed(scene);
            }, 780)
          );
        }, 320)
      );
    } else {
      const pos = moveHandTo(ctaEl, true);
      setStepper(1);
      launchPacket(pos, scene);
      stepTimeouts.push(
        setTimeout(() => {
          setStepper(2);
          updateGraphAndFeed(scene);
        }, 340)
      );
    }

    sceneIndex = (index + 1) % scenes.length;
  }

  function sync() {
    const stopped = paused || document.hidden || !visible;
    const pauseBtn = $('#pause-swarm');
    if (pauseBtn) {
      pauseBtn.textContent = paused ? 'Play ▷' : 'Pause Ⅱ';
      pauseBtn.setAttribute('aria-pressed', String(paused));
    }
    clearInterval(timer);
    if (!stopped) {
      timer = setInterval(() => runStep(sceneIndex), 2400);
    }
  }

  // Wire up interactive bottom nav tabs inside the 3D demo phone
  const demoNav = $('#demo-phone-nav');
  if (demoNav) {
    demoNav.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-demo-tab]');
      if (!btn) return;
      const targetTab = btn.dataset.demoTab;
      const foundIdx = scenes.findIndex((s) => s.tab === targetTab);
      if (foundIdx >= 0) {
        sceneIndex = foundIdx;
        runStep(sceneIndex, true);
      }
    });
  }

  const controls = $('.stage-controls');
  if (controls) {
    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = 'Next →';
    next.className = 'mini-next';
    controls.append(next);
    next.onclick = () => runStep(sceneIndex, true);
  }

  if ($('#pause-swarm')) {
    $('#pause-swarm').onclick = () => {
      paused = !paused;
      sync();
    };
  }
  reduce.addEventListener('change', () => {
    paused = reduce.matches;
    sync();
  });
  document.addEventListener('visibilitychange', sync);

  // Initial render + kick off when visible
  renderPhone(scenes[0]);
  updateGraphAndFeed(scenes[0]);
  sceneIndex = 1;

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
      if (visible && !paused) {
        setTimeout(() => runStep(sceneIndex), 450);
      }
    },
    { threshold: 0.15 }
  ).observe(stage);
}

const seedBtn = $('#load-audience');
if (seedBtn) {
  seedBtn.onclick = async () => {
    try {
      await loadSample(seedBtn);
      if ($('#seed-status')) {
        $('#seed-status').innerHTML =
          'Sample queued. <a href="#architecture">Watch the pipeline →</a> or <a href="#insights">explore the audience →</a>';
      }
    } catch {
      // handled in loadSample toast
    }
  };
}
