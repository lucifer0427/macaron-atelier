import { STRINGS } from './i18n.js';
import { audio } from './audio.js';
import { ParticleFX } from './particles.js';
import { FLAVOR_PALETTE, FILLING_COLORS, renderStageSVG, renderFinishedMacaronSVG } from './svg.js';
import { ENDINGS, ENDING_HINTS, evaluateEnding } from './endings.js';
import { MacaronScene3D } from './scene3d.js';
import { generateOrder, evaluateOrder } from './orders.js';

const STORAGE_ENDINGS = 'macaron_atelier_endings_v1';
const STORAGE_LANG = 'macaron_atelier_lang_v1';
const STORAGE_STATS = 'macaron_atelier_stats_v1';

const el = {
  threeStage: document.getElementById('three-stage'),
  svgStage: document.getElementById('svg-stage'),
  orbitHint: document.getElementById('orbit-hint'),
  fxCanvas: document.getElementById('fx-canvas'),
  callouts: document.getElementById('floating-callouts'),
  stageViewport: document.getElementById('stage-viewport'),
  stageBadge: document.getElementById('stage-badge'),
  stageHint: document.getElementById('stage-hint'),
  meterLabel: document.getElementById('meter-label'),
  meterValue: document.getElementById('meter-value'),
  meterFill: document.getElementById('meter-fill'),
  meterSweet: document.getElementById('meter-sweet-zone'),
  meterSubRow: document.getElementById('meter-sub-row'),
  meterSubLabel: document.getElementById('meter-sub-label'),
  meterSubValue: document.getElementById('meter-sub-value'),
  controlsBody: document.getElementById('controls-body'),
  btnNext: document.getElementById('btn-next'),
  btnNextLabel: document.getElementById('btn-next-label'),
  btnReset: document.getElementById('btn-reset'),
  btnEndings: document.getElementById('btn-endings'),
  endingsCount: document.getElementById('endings-count'),
  btnHelp: document.getElementById('btn-help'),
  btnSound: document.getElementById('btn-sound'),
  orderTicket: document.getElementById('order-ticket'),
  orderCustomer: document.getElementById('order-customer'),
  orderChips: document.getElementById('order-chips'),
  btnNewOrder: document.getElementById('btn-new-order'),
  scoreVal: document.getElementById('score-val'),
  streakVal: document.getElementById('streak-val'),
  resultDialog: document.getElementById('result-dialog'),
  resultCategory: document.getElementById('result-category'),
  resultNewBadge: document.getElementById('result-new-badge'),
  resultPreview: document.getElementById('result-preview'),
  resultTitle: document.getElementById('result-title'),
  resultStars: document.getElementById('result-stars'),
  resultDesc: document.getElementById('result-desc'),
  resultMeta: document.getElementById('result-meta'),
  resultOrderBox: document.getElementById('result-order-box'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnResultCollection: document.getElementById('btn-result-collection'),
  endingsDialog: document.getElementById('endings-dialog'),
  endingsProgressText: document.getElementById('endings-progress-text'),
  endingsGrid: document.getElementById('endings-grid'),
  helpDialog: document.getElementById('help-dialog'),
  helpList: document.getElementById('help-list')
};

const fx = new ParticleFX(el.fxCanvas);
let scene3d = null;
try {
  scene3d = new MacaronScene3D(el.threeStage);
  el.svgStage.hidden = true;
} catch {
  el.threeStage.hidden = true;
  el.svgStage.hidden = false;
}

function loadUnlocked() {
  try {
    const raw = localStorage.getItem(STORAGE_ENDINGS);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveUnlocked(set) {
  try {
    localStorage.setItem(STORAGE_ENDINGS, JSON.stringify([...set]));
  } catch {
    // ignore storage quota errors
  }
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_STATS);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      score: Number.isFinite(Number(parsed?.score)) ? Number(parsed.score) : 0,
      streak: Number.isFinite(Number(parsed?.streak)) ? Number(parsed.streak) : 0
    };
  } catch {
    return { score: 0, streak: 0 };
  }
}

function saveStats(stats) {
  try {
    localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

let lang = localStorage.getItem(STORAGE_LANG) || 'zh';
if (!STRINGS[lang]) lang = 'zh';

const unlocked = loadUnlocked();
let stats = loadStats();
let gameMode = 'order';
let currentOrder = generateOrder();
let activeCollectionCat = 'all';

function renderOrderBar() {
  const s = t();
  el.scoreVal.textContent = String(stats.score);
  el.streakVal.textContent = String(stats.streak);
  el.orderTicket.hidden = gameMode !== 'order';
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mode === gameMode);
  });

  if (gameMode !== 'order') return;
  const cust = currentOrder.customer;
  el.orderCustomer.textContent = `${cust.icon} ${cust[lang] || cust.en}:`;

  const flavorOk = state.flavor === currentOrder.flavor;
  const fillingOk = state.filling === currentOrder.filling && state.fillingAmount > 10;
  const garnishOk = state.garnishes.includes(currentOrder.garnish);

  el.orderChips.innerHTML = `
    <span class="order-chip ${flavorOk ? 'is-done' : ''}">${flavorOk ? '✓ ' : ''}${s.flavors[currentOrder.flavor]}</span>
    <span class="order-chip ${fillingOk ? 'is-done' : ''}">${fillingOk ? '✓ ' : ''}${s.fillings[currentOrder.filling]}</span>
    <span class="order-chip ${garnishOk ? 'is-done' : ''}">${garnishOk ? '✓ ' : ''}${s.garnishes[currentOrder.garnish]}</span>
  `;
}

function createInitialState() {
  return {
    step: 0,
    flavor: 'strawberry',
    mixins: [],
    mixProgress: 0,
    stirAngle: 0,
    activeShell: 0,
    shellSizes: [0, 0],
    bubbles: 5,
    trayTaps: 0,
    skinProgress: 0,
    heat: 'mid',
    bakeProgress: 0,
    piedGrowth: 0,
    cracked: false,
    filling: 'ganache',
    fillingAmount: 0,
    capped: false,
    garnishes: [],
    served: false,
    isStirring: false,
    isPiping: false,
    isFanning: false,
    isFillingPipe: false,
    calloutFlags: {}
  };
}

let state = createInitialState();
let lastFrame = performance.now();

function t() {
  return STRINGS[lang];
}

function spawnCallout(text, xPct = 50, yPct = 42) {
  const node = document.createElement('div');
  node.className = 'callout-pop';
  node.textContent = text;
  node.style.left = `${xPct}%`;
  node.style.top = `${yPct}%`;
  el.callouts.appendChild(node);
  setTimeout(() => node.remove(), 920);
}

function applyI18nStatic() {
  const s = t();
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : lang;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (s[key]) node.textContent = s[key];
  });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.lang === lang);
  });
  el.endingsCount.textContent = `${unlocked.size} / ${ENDINGS.length}`;
  el.helpList.innerHTML = s.helpSteps.map((step) => `<li>${step}</li>`).join('');
}

function updateStepper() {
  document.querySelectorAll('.step-item').forEach((item) => {
    const idx = Number(item.dataset.step);
    item.classList.toggle('is-active', idx === state.step);
    item.classList.toggle('is-done', idx < state.step);
  });
}

function updateMeters() {
  const s = t();
  el.meterSubRow.hidden = true;
  el.meterSweet.style.display = 'block';

  el.btnNext.classList.remove('is-golden');

  if (state.step === 0) {
    el.meterLabel.textContent = s.meterMix;
    const batterStage = state.mixProgress < 35 ? s.batterLumpy : state.mixProgress <= 75 ? s.batterRibbon : s.batterOver;
    el.meterValue.textContent = `${Math.round(state.mixProgress)}% (${batterStage})`;
    el.meterFill.style.width = `${Math.min(100, state.mixProgress)}%`;
    el.meterSweet.style.left = '35%';
    el.meterSweet.style.width = '40%';
  } else if (state.step === 1) {
    const idx = state.activeShell;
    el.meterLabel.textContent = idx === 0 ? s.meterPipe1 : s.meterPipe2;
    el.meterValue.textContent = `${Math.round(state.shellSizes[idx])}%`;
    el.meterFill.style.width = `${Math.min(100, state.shellSizes[idx])}%`;
    el.meterSweet.style.left = '40%';
    el.meterSweet.style.width = '35%';
    el.meterSubRow.hidden = false;
    el.meterSubLabel.textContent = s.meterBubbles;
    el.meterSubValue.textContent = `${state.bubbles}`;
  } else if (state.step === 2) {
    el.meterLabel.textContent = s.meterRest;
    el.meterValue.textContent = `${Math.round(state.skinProgress)}%`;
    el.meterFill.style.width = `${Math.min(100, state.skinProgress)}%`;
    el.meterSweet.style.left = '55%';
    el.meterSweet.style.width = '45%';
  } else if (state.step === 3) {
    el.meterLabel.textContent = s.meterBake;
    el.meterValue.textContent = `${Math.round(state.bakeProgress)}%`;
    el.meterFill.style.width = `${Math.min(100, state.bakeProgress)}%`;
    el.meterSweet.style.left = '45%';
    el.meterSweet.style.width = '28%';
    el.meterSubRow.hidden = false;
    el.meterSubLabel.textContent = s.meterPied;
    el.meterSubValue.textContent = `${Math.round(state.piedGrowth)}%`;
    if (state.bakeProgress >= 45 && state.bakeProgress <= 73 && !state.cracked) {
      el.btnNext.classList.add('is-golden');
    }
  } else {
    el.meterLabel.textContent = s.meterFill;
    el.meterValue.textContent = `${Math.round(state.fillingAmount)}%`;
    el.meterFill.style.width = `${Math.min(100, state.fillingAmount)}%`;
    el.meterSweet.style.left = '30%';
    el.meterSweet.style.width = '48%';
  }
  renderOrderBar();
}

function renderControls() {
  const s = t();
  const c = el.controlsBody;

  if (state.step === 0) {
    c.innerHTML = `
      <div>
        <h2 class="ctrl-section-title">${s.flavorTitle}</h2>
        <div class="swatch-grid">
          ${Object.entries(FLAVOR_PALETTE).map(([key, pal]) => `
            <button type="button" class="choice-btn ${state.flavor === key ? 'is-selected' : ''}" data-flavor="${key}">
              <span class="swatch-dot" style="background:${pal.base}"></span>
              <span>${s.flavors[key]}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div>
        <h2 class="ctrl-section-title">${s.mixinTitle}</h2>
        <div class="swatch-grid">
          ${Object.keys(s.mixins).map((key) => `
            <button type="button" class="choice-btn ${state.mixins.includes(key) ? 'is-selected' : ''}" data-mixin="${key}">
              <span>${key === 'chili' ? '🌶️' : key === 'goldDust' ? '✨' : key === 'poppingCandy' ? '🎆' : '🧂'}</span>
              <span>${s.mixins[key]}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <button type="button" id="btn-stir-hold" class="action-hold-btn">${s.stirHold}</button>
    `;
    bindHoldButton('btn-stir-hold', (on) => { state.isStirring = on; });
    c.querySelectorAll('[data-flavor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        state.flavor = btn.dataset.flavor;
        renderControls();
        renderStage();
        renderOrderBar();
      });
    });
    c.querySelectorAll('[data-mixin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        const k = btn.dataset.mixin;
        if (state.mixins.includes(k)) {
          state.mixins = state.mixins.filter((m) => m !== k);
        } else {
          state.mixins.push(k);
        }
        renderControls();
        renderStage();
      });
    });
  } else if (state.step === 1) {
    c.innerHTML = `
      <div class="action-row-2">
        <button type="button" class="choice-btn ${state.activeShell === 0 ? 'is-selected' : ''}" data-shell="0">
          <span>① ${Math.round(state.shellSizes[0])}%</span>
        </button>
        <button type="button" class="choice-btn ${state.activeShell === 1 ? 'is-selected' : ''}" data-shell="1">
          <span>② ${Math.round(state.shellSizes[1])}%</span>
        </button>
      </div>
      <button type="button" id="btn-pipe-hold" class="action-hold-btn">${s.pipeHold.replace('{n}', state.activeShell + 1)}</button>
      <button type="button" id="btn-tap-tray" class="btn-secondary">${s.tapTray.replace('{n}', state.trayTaps)}</button>
    `;
    c.querySelectorAll('[data-shell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        state.activeShell = Number(btn.dataset.shell);
        renderControls();
        renderStage();
        updateMeters();
      });
    });
    bindHoldButton('btn-pipe-hold', (on) => {
      state.isPiping = on;
      renderStage();
    });
    document.getElementById('btn-tap-tray').addEventListener('click', handleTapTray);
  } else if (state.step === 2) {
    c.innerHTML = `
      <button type="button" id="btn-fan-hold" class="action-hold-btn">${s.fanHold}</button>
    `;
    bindHoldButton('btn-fan-hold', (on) => {
      state.isFanning = on;
      renderStage();
    });
  } else if (state.step === 3) {
    c.innerHTML = `
      <div>
        <h2 class="ctrl-section-title">${s.heatTitle}</h2>
        <div class="heat-row">
          <button type="button" class="heat-btn ${state.heat === 'lo' ? 'is-selected' : ''}" data-heat="lo">${s.heatLo}</button>
          <button type="button" class="heat-btn ${state.heat === 'mid' ? 'is-selected' : ''}" data-heat="mid">${s.heatMid}</button>
          <button type="button" class="heat-btn ${state.heat === 'hi' ? 'is-selected' : ''}" data-heat="hi">${s.heatHi}</button>
        </div>
      </div>
    `;
    c.querySelectorAll('[data-heat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        state.heat = btn.dataset.heat;
        renderControls();
        renderStage();
      });
    });
  } else {
    c.innerHTML = `
      <div>
        <h2 class="ctrl-section-title">${s.fillingTitle}</h2>
        <div class="swatch-grid">
          ${Object.entries(FILLING_COLORS).map(([key, col]) => `
            <button type="button" class="choice-btn ${state.filling === key ? 'is-selected' : ''}" data-filling="${key}">
              <span class="swatch-dot" style="background:${col}"></span>
              <span>${s.fillings[key]}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="action-row-2">
        <button type="button" id="btn-fill-hold" class="action-hold-btn">${s.pipeFillingHold}</button>
        <button type="button" id="btn-cap-shell" class="btn-secondary">${state.capped ? s.cappedDone : s.capShellBtn}</button>
      </div>
      <div>
        <h2 class="ctrl-section-title">${s.garnishTitle}</h2>
        <div class="swatch-grid">
          ${Object.keys(s.garnishes).map((key) => `
            <button type="button" class="choice-btn ${state.garnishes.includes(key) ? 'is-selected' : ''}" data-garnish="${key}">
              <span>${s.garnishes[key]}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    c.querySelectorAll('[data-filling]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        state.filling = btn.dataset.filling;
        renderControls();
        renderStage();
        renderOrderBar();
      });
    });
    bindHoldButton('btn-fill-hold', (on) => { state.isFillingPipe = on; });
    document.getElementById('btn-cap-shell').addEventListener('click', () => {
      audio.cap();
      state.capped = !state.capped;
      if (state.capped) {
        spawnCallout(s.callouts.capped, 50, 36);
        fx.spawn(0.5, 0.45, 10, { color: '#ffd97d', sizeRange: [2, 4] });
      }
      renderControls();
      renderStage();
    });
    c.querySelectorAll('[data-garnish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        const k = btn.dataset.garnish;
        if (state.garnishes.includes(k)) {
          state.garnishes = state.garnishes.filter((g) => g !== k);
        } else {
          state.garnishes.push(k);
          fx.spawn(0.5, 0.35, 10, { color: k === 'goldLeaf' ? '#f7cf46' : '#ff8fb1', shape: 'rect' });
        }
        renderControls();
        renderStage();
        renderOrderBar();
      });
    });
  }
}

function bindHoldButton(id, onChange) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const start = (e) => {
    e.preventDefault();
    if (e.pointerId != null && btn.setPointerCapture) {
      try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    btn.classList.add('is-pressing');
    onChange(true);
  };
  const stop = () => {
    btn.classList.remove('is-pressing');
    onChange(false);
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('lostpointercapture', stop);
  btn.addEventListener('blur', stop);
  btn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      btn.classList.add('is-pressing');
      onChange(true);
    }
  });
  btn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      btn.classList.remove('is-pressing');
      onChange(false);
    }
  });
}

function handleTapTray() {
  const s = t();
  audio.trayTap();
  state.trayTaps += 1;
  scene3d?.triggerTrayBounce();
  if (state.bubbles > 0) {
    state.bubbles -= 1;
    fx.spawn(0.35, 0.52, 6, { color: '#ffffff', sizeRange: [2, 4] });
    fx.spawn(0.65, 0.52, 6, { color: '#ffffff', sizeRange: [2, 4] });
    spawnCallout(s.callouts.popBubble, 50, 38);
  }
  renderControls();
  renderStage();
  updateMeters();
}

function renderStage() {
  const s = t();
  const hints = [s.hintMix, s.hintPipe, s.hintRest, s.hintBake, s.hintFill];
  el.stageBadge.textContent = `STEP ${state.step + 1} / 5`;
  el.stageHint.textContent = hints[state.step];
  el.orbitHint.hidden = !(scene3d && state.step === 4);

  if (!scene3d) {
    el.svgStage.innerHTML = renderStageSVG(state);
  }

  if (state.step === 3) {
    el.btnNextLabel.textContent = s.bakeOutBtn;
  } else if (state.step === 4) {
    el.btnNextLabel.textContent = s.serveBtn;
  } else {
    el.btnNextLabel.textContent = s.nextBtn;
  }

  // Gate step 1 -> 2 until at least a little batter is piped on both shells
  if (state.step === 1) {
    el.btnNext.disabled = state.shellSizes[0] < 12 || state.shellSizes[1] < 12;
  } else {
    el.btnNext.disabled = false;
  }
}

// Direct 3D/2D viewport interactions (Step 0 bowl swirl, Step 1 direct mat pipe / tray tap)
let swirlingInViewport = false;
let pipingInViewport = false;
let lastSwirlX = 0;
let lastSwirlY = 0;
el.stageViewport.addEventListener('pointerdown', (e) => {
  if (state.step === 0) {
    swirlingInViewport = true;
    lastSwirlX = e.clientX;
    lastSwirlY = e.clientY;
    el.stageViewport.setPointerCapture(e.pointerId);
  } else if (state.step === 1 && scene3d) {
    const hit = scene3d.hitTestMat(e.clientX, e.clientY);
    if (hit === 'shell0' || hit === 'shell1') {
      state.activeShell = hit === 'shell0' ? 0 : 1;
      state.isPiping = true;
      pipingInViewport = true;
      el.stageViewport.setPointerCapture(e.pointerId);
      renderControls();
      updateMeters();
    } else if (hit === 'tray') {
      handleTapTray();
    }
  }
});
el.stageViewport.addEventListener('pointermove', (e) => {
  if (state.step === 0 && swirlingInViewport) {
    const dist = Math.hypot(e.clientX - lastSwirlX, e.clientY - lastSwirlY);
    lastSwirlX = e.clientX;
    lastSwirlY = e.clientY;
    if (dist > 1) {
      advanceMix(Math.min(25, dist) * 0.12);
    }
  }
});
const stopViewportHold = () => {
  swirlingInViewport = false;
  if (pipingInViewport) {
    pipingInViewport = false;
    state.isPiping = false;
  }
};
el.stageViewport.addEventListener('pointerup', stopViewportHold);
el.stageViewport.addEventListener('pointercancel', stopViewportHold);

function advanceMix(amount) {
  const s = t();
  state.mixProgress = Math.min(100, state.mixProgress + amount);
  state.stirAngle = (state.stirAngle + amount * 14) % 360;
  audio.stirTick();
  if (Math.random() < 0.25) {
    fx.spawn(0.5, 0.44, 2, { color: FLAVOR_PALETTE[state.flavor].hi, sizeRange: [2, 3.5] });
  }
  if (state.mixProgress >= 38 && !state.calloutFlags.ribbon) {
    state.calloutFlags.ribbon = true;
    spawnCallout(s.callouts.ribbon, 50, 32);
  }
  if (state.mixProgress >= 78 && !state.calloutFlags.overmixed) {
    state.calloutFlags.overmixed = true;
    spawnCallout(s.callouts.overmixed, 50, 32);
  }
  renderStage();
  updateMeters();
}

function advanceStage() {
  audio.click();
  if (state.step < 4) {
    state.step += 1;
    state.isStirring = false;
    state.isPiping = false;
    state.isFanning = false;
    state.isFillingPipe = false;
    if (state.step === 3) {
      audio.ovenDing();
    }
    updateStepper();
    renderControls();
    renderStage();
    updateMeters();
  } else {
    serveMacaron();
  }
}

function serveMacaron() {
  const endingId = evaluateEnding(state);
  const ending = ENDINGS.find((e) => e.id === endingId) || ENDINGS[0];
  const isNew = !unlocked.has(ending.id);
  if (isNew) {
    unlocked.add(ending.id);
    saveUnlocked(unlocked);
    el.endingsCount.textContent = `${unlocked.size} / ${ENDINGS.length}`;
  }

  const s = t();
  const loc = ending[lang] || ending.en;
  audio.serveFanfare(ending.stars >= 3);

  el.resultCategory.textContent = s.categories[ending.cat];
  el.resultNewBadge.hidden = !isNew;
  el.resultPreview.innerHTML = renderFinishedMacaronSVG(state, true);
  el.resultTitle.textContent = loc.title;
  el.resultStars.textContent = '★'.repeat(ending.stars) + '☆'.repeat(5 - ending.stars);
  el.resultDesc.textContent = loc.desc;
  el.resultMeta.innerHTML = `
    <span class="meta-chip">${s.flavors[state.flavor]}</span>
    <span class="meta-chip">${s.fillings[state.filling]}</span>
    <span class="meta-chip">${s.meterBake}: ${Math.round(state.bakeProgress)}%</span>
  `;

  if (gameMode === 'order') {
    const res = evaluateOrder(currentOrder, state, ending);
    if (!state.served) {
      stats.score += res.reward;
      stats.streak = res.rank === 'S' || res.rank === 'A' ? stats.streak + 1 : 0;
      saveStats(stats);
      renderOrderBar();
    }

    const checkLabels = {
      flavor: s.orderCheckFlavor,
      filling: s.orderCheckFilling,
      garnish: s.orderCheckGarnish,
      craft: s.orderCheckCraft
    };
    el.resultOrderBox.hidden = false;
    el.resultOrderBox.innerHTML = `
      <div class="result-order-head">
        <span>${s.orderRankLabel} (+${res.reward})</span>
        <span class="rank-badge rank-${res.rank}">${res.rank}</span>
      </div>
      <div class="result-order-checks">
        ${res.checks.map((c) => `
          <span class="meta-chip">${c.ok ? '✅' : '❌'} ${checkLabels[c.key]}</span>
        `).join('')}
      </div>
    `;
    if (res.rank === 'S' || res.rank === 'A') {
      fx.spawn(0.5, 0.3, 28, { color: '#f7cf46', vxRange: [-3, 3], vyRange: [-4, 1], shape: 'rect', life: 60 });
      fx.spawn(0.5, 0.3, 20, { color: '#ff6b9d', vxRange: [-3, 3], vyRange: [-4, 1], shape: 'rect', life: 60 });
    }
  } else {
    el.resultOrderBox.hidden = true;
  }

  if (isNew) {
    fx.spawn(0.5, 0.35, 18, { color: '#8db379', vxRange: [-2.5, 2.5], vyRange: [-3.5, 0], shape: 'rect', life: 55 });
  }

  state.served = true;
  el.resultDialog.showModal();
}

function renderCollection() {
  const s = t();
  el.endingsProgressText.textContent = s.collectionProgress
    .replace('{n}', unlocked.size)
    .replace('{total}', ENDINGS.length);

  const list = activeCollectionCat === 'all'
    ? ENDINGS
    : ENDINGS.filter((e) => e.cat === activeCollectionCat);

  el.endingsGrid.innerHTML = list.map((e) => {
    const globalIdx = ENDINGS.indexOf(e) + 1;
    const isUnlocked = unlocked.has(e.id);
    const loc = e[lang] || e.en;
    const hint = ENDING_HINTS[e.id]?.[lang] || '';
    return `
      <article class="ending-card ${isUnlocked ? '' : 'is-locked'}">
        <div class="ending-card-head">
          <span>#${String(globalIdx).padStart(2, '0')}</span>
          <span>${isUnlocked ? '★'.repeat(e.stars) : '🔒'}</span>
        </div>
        <h2 class="ending-card-title">${isUnlocked ? loc.title : s.lockedTitle}</h2>
        <p class="ending-card-desc">${isUnlocked ? loc.desc : s.lockedDesc}</p>
        ${!isUnlocked && hint ? `<p class="ending-card-hint">${hint}</p>` : ''}
      </article>
    `;
  }).join('');
}

function resetGame() {
  audio.click();
  swirlingInViewport = false;
  pipingInViewport = false;
  el.callouts.innerHTML = '';
  state = createInitialState();
  updateStepper();
  renderControls();
  renderStage();
  updateMeters();
}

// Simulation Loop
let renderAccum = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const s = t();
  const anyDialogOpen = el.helpDialog.open || el.endingsDialog.open || el.resultDialog.open;
  let dirty = false;

  if (state.step === 0 && state.isStirring) {
    advanceMix(dt * 32);
  }

  if (state.step === 1 && state.isPiping) {
    const idx = state.activeShell;
    if (state.shellSizes[idx] < 100) {
      state.shellSizes[idx] = Math.min(100, state.shellSizes[idx] + dt * 36);
      audio.pipeTick();
      if (state.shellSizes[idx] >= 55 && !state.calloutFlags[`pipe${idx}`]) {
        state.calloutFlags[`pipe${idx}`] = true;
        spawnCallout(s.callouts.piped, idx === 0 ? 34 : 66, 40);
      }
      dirty = true;
    }
  }

  if (state.step === 2 && state.isFanning) {
    if (state.skinProgress < 100) {
      state.skinProgress = Math.min(100, state.skinProgress + dt * 34);
      audio.fanTick();
      if (Math.random() < 0.3) {
        fx.spawn(0.25 + Math.random() * 0.5, 0.32, 1, { color: '#b5dcf5', vxRange: [1.5, 3], vyRange: [0.1, 0.5], gravity: 0 });
      }
      if (state.skinProgress >= 58 && !state.calloutFlags.skinned) {
        state.calloutFlags.skinned = true;
        spawnCallout(s.callouts.skinned, 50, 34);
      }
      dirty = true;
    }
  }

  if (state.step === 3 && !anyDialogOpen) {
    const rate = state.heat === 'hi' ? 13.5 : state.heat === 'mid' ? 7.8 : 4.2;
    state.bakeProgress = Math.min(105, state.bakeProgress + dt * rate);

    if (state.mixProgress >= 30 && state.mixProgress <= 75) {
      const piedRate = state.heat === 'hi' ? 16 : state.heat === 'mid' ? 11 : 6;
      state.piedGrowth = Math.min(100, state.piedGrowth + dt * piedRate);
    }

    // Cracking conditions: under-skinned or high heat shock
    if (!state.cracked && state.bakeProgress > 24) {
      if ((state.skinProgress < 50 && Math.random() < dt * 0.65) || (state.heat === 'hi' && state.bakeProgress > 34 && Math.random() < dt * 0.45)) {
        state.cracked = true;
        audio.crack();
        scene3d?.triggerShake(0.1);
        spawnCallout(s.callouts.cracked, 50, 35);
      }
    }

    if (state.piedGrowth >= 45 && !state.calloutFlags.pied) {
      state.calloutFlags.pied = true;
      spawnCallout(s.callouts.pied, 50, 36);
    }

    if (state.bakeProgress >= 45 && !state.calloutFlags.golden) {
      state.calloutFlags.golden = true;
      audio.ovenDing();
      spawnCallout(s.goldenWindow, 50, 26);
    }

    if (state.bakeProgress >= 80 && !state.calloutFlags.burning) {
      state.calloutFlags.burning = true;
      spawnCallout(s.callouts.burning, 50, 30);
    }

    if (state.bakeProgress > 75 && Math.random() < 0.32) {
      fx.spawn(0.35 + Math.random() * 0.3, 0.55, 1, { color: '#4a3d39', vyRange: [-1.8, -0.8], gravity: -0.02, sizeRange: [4, 7] });
    }
    dirty = true;
  }

  if (state.step === 4 && state.isFillingPipe) {
    if (state.fillingAmount < 100) {
      state.fillingAmount = Math.min(100, state.fillingAmount + dt * 40);
      audio.pipeTick();
      if (state.fillingAmount >= 55 && !state.calloutFlags.filled) {
        state.calloutFlags.filled = true;
        spawnCallout(s.callouts.filled, 50, 44);
      }
      dirty = true;
    }
  }

  if (dirty) {
    updateMeters();
    renderAccum += dt;
    if (renderAccum >= 0.04) {
      renderAccum = 0;
      renderStage();
    }
    if (state.step === 1) {
      const btn = document.querySelector(`[data-shell="${state.activeShell}"] span`);
      if (btn) {
        btn.textContent = `${state.activeShell === 0 ? '①' : '②'} ${Math.round(state.shellSizes[state.activeShell])}%`;
      }
    }
  }

  scene3d?.update(dt, state);
  requestAnimationFrame(tick);
}

// Dialog management (per modern-web-guidance: reset returnValue + closedby="any" fallback)
document.querySelectorAll('dialog.game-dialog').forEach((dialog) => {
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    });
  }
});

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    document.getElementById(btn.dataset.closeDialog)?.close();
  });
});

// Top bar & modal actions
el.btnNext.addEventListener('click', advanceStage);
el.btnReset.addEventListener('click', resetGame);

el.btnEndings.addEventListener('click', () => {
  audio.click();
  renderCollection();
  el.endingsDialog.showModal();
});

el.btnHelp.addEventListener('click', () => {
  audio.click();
  el.helpDialog.showModal();
});

el.btnSound.addEventListener('click', () => {
  const next = el.btnSound.getAttribute('aria-pressed') !== 'true';
  el.btnSound.setAttribute('aria-pressed', String(next));
  el.btnSound.textContent = next ? '🔊' : '🔇';
  audio.setEnabled(next);
  if (next) audio.click();
});

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    lang = btn.dataset.lang;
    localStorage.setItem(STORAGE_LANG, lang);
    audio.click();
    applyI18nStatic();
    renderControls();
    renderStage();
    updateMeters();
  });
});

document.querySelectorAll('.col-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    audio.click();
    activeCollectionCat = tab.dataset.cat;
    document.querySelectorAll('.col-tab').forEach((tNode) => tNode.classList.toggle('is-active', tNode === tab));
    renderCollection();
  });
});

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    gameMode = btn.dataset.mode;
    renderOrderBar();
  });
});

el.btnNewOrder.addEventListener('click', () => {
  audio.click();
  currentOrder = generateOrder();
  renderOrderBar();
});

el.btnPlayAgain.addEventListener('click', () => {
  el.resultDialog.close();
  if (gameMode === 'order') {
    currentOrder = generateOrder();
  }
  resetGame();
});

el.btnResultCollection.addEventListener('click', () => {
  el.resultDialog.close();
  renderCollection();
  el.endingsDialog.showModal();
});

// Unlock Web Audio API on first user gesture (required by mobile & desktop browsers)
const unlockAudioOnce = () => {
  audio.unlock();
};
window.addEventListener('pointerdown', unlockAudioOnce, { once: true, capture: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true, capture: true });

// Boot
applyI18nStatic();
updateStepper();
renderControls();
renderStage();
updateMeters();
requestAnimationFrame(tick);
