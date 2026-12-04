export const FLAVOR_PALETTE = {
  vanilla: { base: '#f7ebd9', hi: '#fffaf2', shade: '#dec7a8', pied: '#ebd6b8' },
  strawberry: { base: '#f7a6ba', hi: '#ffd0dc', shade: '#d97b93', pied: '#f393ab' },
  matcha: { base: '#96b879', hi: '#bdd9a3', shade: '#6f9154', pied: '#84a668' },
  chocolate: { base: '#7a4d3b', hi: '#9c6853', shade: '#543123', pied: '#6a4030' },
  lavender: { base: '#bfa6df', hi: '#decdf5', shade: '#957ab8', pied: '#b095d1' },
  charcoal: { base: '#42424a', hi: '#61616b', shade: '#242429', pied: '#35353d' }
};

export const FILLING_COLORS = {
  ganache: '#47281e',
  raspberry: '#c92a54',
  saltedCaramel: '#d68538',
  pistachio: '#9ec47c',
  lemonCurd: '#f5d247',
  wasabi: '#8cc947'
};

function mixHex(hex1, hex2, t) {
  const c1 = parseInt(hex1.slice(1), 16);
  const c2 = parseInt(hex2.slice(1), 16);
  const r = Math.round(((c1 >> 16) & 255) * (1 - t) + ((c2 >> 16) & 255) * t);
  const g = Math.round(((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t);
  const b = Math.round((c1 & 255) * (1 - t) + (c2 & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function getBakedColors(state) {
  const pal = FLAVOR_PALETTE[state.flavor] || FLAVOR_PALETTE.vanilla;
  const b = state.bakeProgress;
  if (b <= 62) return pal;
  if (b <= 85) {
    const t = (b - 62) / 23;
    return {
      base: mixHex(pal.base, '#b9783e', t * 0.55),
      hi: mixHex(pal.hi, '#d49a5c', t * 0.45),
      shade: mixHex(pal.shade, '#7d4920', t * 0.65),
      pied: mixHex(pal.pied, '#a66832', t * 0.6)
    };
  }
  const t = Math.min(1, (b - 85) / 25);
  return {
    base: mixHex('#9a6232', '#26201e', t),
    hi: mixHex('#b57c48', '#3c3431', t),
    shade: mixHex('#663c1b', '#141110', t),
    pied: mixHex('#855125', '#1d1816', t)
  };
}

function renderMixins(mixins, cx, cy, rx, ry) {
  let out = '';
  if (mixins.includes('chili')) {
    out += `
      <circle cx="${cx - rx * 0.4}" cy="${cy - ry * 0.2}" r="3" fill="#d92b2b"/>
      <circle cx="${cx + rx * 0.3}" cy="${cy + ry * 0.15}" r="2.6" fill="#c21f1f"/>
      <circle cx="${cx + rx * 0.05}" cy="${cy - ry * 0.35}" r="2.4" fill="#e6452e"/>
    `;
  }
  if (mixins.includes('seaSalt')) {
    out += `
      <rect x="${cx - rx * 0.25}" y="${cy + ry * 0.2}" width="4" height="4" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="${cx + rx * 0.4}" y="${cy - ry * 0.1}" width="3.5" height="3.5" rx="1" fill="#ffffff" opacity="0.85"/>
    `;
  }
  if (mixins.includes('goldDust')) {
    out += `
      <circle cx="${cx - rx * 0.15}" cy="${cy - ry * 0.1}" r="2.5" fill="#f7cf46"/>
      <circle cx="${cx + rx * 0.25}" cy="${cy + ry * 0.25}" r="2" fill="#ffd95e"/>
      <circle cx="${cx - rx * 0.45}" cy="${cy + ry * 0.1}" r="1.8" fill="#f5c22c"/>
    `;
  }
  if (mixins.includes('poppingCandy')) {
    out += `
      <circle cx="${cx + rx * 0.12}" cy="${cy - ry * 0.18}" r="2.5" fill="#ff70c6"/>
      <circle cx="${cx - rx * 0.3}" cy="${cy + ry * 0.28}" r="2.5" fill="#5cc8ff"/>
    `;
  }
  return out;
}

export function renderStageSVG(state) {
  const pal = FLAVOR_PALETTE[state.flavor];

  // Stage 0: Mixing Bowl (Macaronage)
  if (state.step === 0) {
    const smooth = Math.min(1, state.mixProgress / 65);
    const rot = state.stirAngle || 0;
    const batterR = 86 + (state.mixProgress > 75 ? (state.mixProgress - 75) * 0.4 : 0);
    return `
      <svg viewBox="0 0 400 300" aria-label="Mixing bowl">
        <!-- Counter shadow -->
        <ellipse cx="200" cy="242" rx="130" ry="22" fill="#e5d0be" opacity="0.7"/>
        <!-- Copper Mixing Bowl -->
        <path d="M72 125 C72 225, 328 225, 328 125 Z" fill="#d98b5f" stroke="#5e3a28" stroke-width="4"/>
        <ellipse cx="200" cy="125" rx="128" ry="38" fill="#f2d5be" stroke="#5e3a28" stroke-width="4"/>
        <ellipse cx="200" cy="127" rx="116" ry="31" fill="#fffaf5"/>
        <!-- Batter Pool -->
        <ellipse cx="200" cy="130" rx="${batterR}" ry="${batterR * 0.26}" fill="${pal.base}" stroke="${pal.shade}" stroke-width="2.5"/>
        <!-- Swirl texture -->
        <g transform="translate(200,130) rotate(${rot})">
          <path d="M-45 0 C-20 -14, 20 -14, 48 2 C25 14, -22 14, -45 0" fill="none" stroke="${pal.hi}" stroke-width="${4 + smooth * 4}" stroke-linecap="round" opacity="0.75"/>
          <path d="M-24 -4 C-5 -10, 15 -8, 28 3" fill="none" stroke="${pal.shade}" stroke-width="2.5" stroke-linecap="round" opacity="${0.55 - smooth * 0.25}"/>
          ${renderMixins(state.mixins, 0, 0, 62, 16)}
        </g>
        <!-- Spatula -->
        <g transform="translate(${200 + Math.cos(rot * 0.05) * 28}, ${105 + Math.sin(rot * 0.05) * 8}) rotate(${-18 + Math.sin(rot * 0.04) * 10})">
          <rect x="-7" y="-82" width="14" height="70" rx="7" fill="#e8c39e" stroke="#5e3a28" stroke-width="3"/>
          <path d="M-16 -14 L16 -14 L12 22 C10 28, -10 28, -12 22 Z" fill="#f27d96" stroke="#5e3a28" stroke-width="3"/>
          <path d="M-11 10 L11 10 L10 21 C8 25, -8 25, -10 21 Z" fill="${pal.base}" opacity="0.9"/>
        </g>
      </svg>
    `;
  }

  // Stage 1: Piping Mat
  if (state.step === 1) {
    const r1 = 10 + state.shellSizes[0] * 0.42;
    const r2 = 10 + state.shellSizes[1] * 0.42;
    const spread = state.mixProgress > 75 ? 1.18 : 1;
    const bubbleCount = state.bubbles;
    const bubbleDots = (cx, cy, r, shellSize) => {
      if (shellSize < 10) return '';
      let b = '';
      for (let i = 0; i < bubbleCount; i++) {
        const ang = i * 1.9;
        const bx = cx + Math.cos(ang) * (r * 0.42);
        const by = cy + Math.sin(ang) * (r * 0.22);
        b += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="3.2" fill="${pal.hi}" stroke="${pal.shade}" stroke-width="1"/>`;
      }
      return b;
    };
    const activeX = state.activeShell === 0 ? 132 : 268;
    return `
      <svg viewBox="0 0 400 300" aria-label="Silicone baking mat">
        <!-- Baking Tray -->
        <rect x="28" y="54" width="344" height="205" rx="20" fill="#cfd6de" stroke="#5e3a28" stroke-width="4"/>
        <!-- Silicone Mat -->
        <rect x="42" y="68" width="316" height="177" rx="14" fill="#fbe8ee" stroke="#e4b8c5" stroke-width="2.5"/>
        <!-- Target Guidelines -->
        <ellipse cx="132" cy="164" rx="44" ry="28" fill="none" stroke="#d89aa9" stroke-width="2" stroke-dasharray="5 4"/>
        <ellipse cx="268" cy="164" rx="44" ry="28" fill="none" stroke="#d89aa9" stroke-width="2" stroke-dasharray="5 4"/>
        <!-- Piped Shell 1 -->
        ${state.shellSizes[0] > 2 ? `
          <ellipse cx="132" cy="166" rx="${(r1 * spread).toFixed(1)}" ry="${(r1 * 0.63 * spread).toFixed(1)}" fill="${pal.base}" stroke="${pal.shade}" stroke-width="2.5"/>
          <ellipse cx="126" cy="158" rx="${(r1 * 0.45).toFixed(1)}" ry="${(r1 * 0.22).toFixed(1)}" fill="${pal.hi}" opacity="0.75"/>
          ${bubbleDots(132, 164, r1, state.shellSizes[0])}
        ` : ''}
        <!-- Piped Shell 2 -->
        ${state.shellSizes[1] > 2 ? `
          <ellipse cx="268" cy="166" rx="${(r2 * spread).toFixed(1)}" ry="${(r2 * 0.63 * spread).toFixed(1)}" fill="${pal.base}" stroke="${pal.shade}" stroke-width="2.5"/>
          <ellipse cx="262" cy="158" rx="${(r2 * 0.45).toFixed(1)}" ry="${(r2 * 0.22).toFixed(1)}" fill="${pal.hi}" opacity="0.75"/>
          ${bubbleDots(268, 164, r2, state.shellSizes[1])}
        ` : ''}
        <!-- Piping Bag -->
        <g transform="translate(${activeX}, ${state.isPiping ? 95 : 78})">
          <path d="M-24 -68 L24 -68 L7 -8 L-7 -8 Z" fill="#fffaf5" stroke="#5e3a28" stroke-width="3"/>
          <path d="M-18 -56 L18 -56 L6 -10 L-6 -10 Z" fill="${pal.base}" opacity="0.85"/>
          <path d="M-6 -8 L6 -8 L3 6 L-3 6 Z" fill="#c7ccd1" stroke="#5e3a28" stroke-width="2"/>
        </g>
      </svg>
    `;
  }

  // Stage 2: Resting / Skinning
  if (state.step === 2) {
    const r1 = 10 + state.shellSizes[0] * 0.42;
    const r2 = 10 + state.shellSizes[1] * 0.42;
    const glossOpacity = Math.max(0.15, 0.85 - (state.skinProgress / 100) * 0.7);
    return `
      <svg viewBox="0 0 400 300" aria-label="Resting macaron shells">
        <rect x="28" y="64" width="344" height="190" rx="20" fill="#fbe8ee" stroke="#5e3a28" stroke-width="4"/>
        <!-- Shell 1 -->
        <ellipse cx="135" cy="164" rx="${r1.toFixed(1)}" ry="${(r1 * 0.62).toFixed(1)}" fill="${pal.base}" stroke="${pal.shade}" stroke-width="2.5"/>
        <ellipse cx="128" cy="154" rx="${(r1 * 0.42).toFixed(1)}" ry="${(r1 * 0.2).toFixed(1)}" fill="#ffffff" opacity="${glossOpacity.toFixed(2)}"/>
        <!-- Shell 2 -->
        <ellipse cx="265" cy="164" rx="${r2.toFixed(1)}" ry="${(r2 * 0.62).toFixed(1)}" fill="${pal.base}" stroke="${pal.shade}" stroke-width="2.5"/>
        <ellipse cx="258" cy="154" rx="${(r2 * 0.42).toFixed(1)}" ry="${(r2 * 0.2).toFixed(1)}" fill="#ffffff" opacity="${glossOpacity.toFixed(2)}"/>
        ${state.isFanning ? `
          <g stroke="#85b8d9" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.85">
            <path d="M40 96 Q110 82 180 96"/>
            <path d="M55 114 Q130 100 215 114"/>
            <path d="M185 98 Q260 84 340 98"/>
          </g>
        ` : ''}
      </svg>
    `;
  }

  // Stage 3: Baking Oven
  if (state.step === 3) {
    const bPal = getBakedColors(state);
    const piedH = Math.min(14, (state.piedGrowth / 100) * 14);
    const puff = Math.min(12, (state.bakeProgress / 65) * 10);
    const heatGlow = state.heat === 'hi' ? '#ff5436' : state.heat === 'mid' ? '#ff9d3b' : '#ffc86b';
    const flatFactor = state.mixProgress > 75 ? 0.55 : 1;

    const renderSideShell = (cx) => `
      <g transform="translate(${cx}, 196)">
        <!-- Pied (ruffled feet) -->
        ${piedH > 1.5 ? `
          <path d="M-44 0 Q-46 ${-piedH * 0.6} -40 ${-piedH} L40 ${-piedH} Q46 ${-piedH * 0.6} 44 0
            Q36 3 28 0 Q20 3 12 0 Q4 3 -4 0 Q-12 3 -20 0 Q-28 3 -36 0 Z"
            fill="${bPal.pied}" stroke="${bPal.shade}" stroke-width="2"/>
        ` : ''}
        <!-- Dome -->
        <path d="M-43 ${-piedH + 1} C-43 ${-piedH - (28 + puff) * flatFactor}, 43 ${-piedH - (28 + puff) * flatFactor}, 43 ${-piedH + 1} Z"
          fill="${bPal.base}" stroke="${bPal.shade}" stroke-width="2.5"/>
        <ellipse cx="-12" cy="${-piedH - 14 * flatFactor}" rx="16" ry="5" fill="${bPal.hi}" opacity="0.45"/>
        ${state.cracked ? `
          <path d="M-12 ${-piedH - 22 * flatFactor} L-3 ${-piedH - 12 * flatFactor} L6 ${-piedH - 18 * flatFactor} L15 ${-piedH - 6 * flatFactor}"
            fill="none" stroke="#4a281d" stroke-width="2.5" stroke-linecap="round"/>
        ` : ''}
      </g>
    `;

    return `
      <svg viewBox="0 0 400 300" aria-label="Patisserie deck oven">
        <!-- Oven Frame -->
        <rect x="24" y="28" width="352" height="244" rx="22" fill="#4f3e38" stroke="#2d201c" stroke-width="4"/>
        <!-- Oven Interior -->
        <rect x="44" y="48" width="312" height="204" rx="14" fill="#3a2923"/>
        <rect x="44" y="48" width="312" height="204" rx="14" fill="${heatGlow}" opacity="${state.heat === 'hi' ? 0.24 : state.heat === 'mid' ? 0.15 : 0.08}"/>
        <!-- Heating Coil -->
        <path d="M64 66 Q95 78 126 66 T188 66 T250 66 T312 66 L336 66" fill="none" stroke="${heatGlow}" stroke-width="5" stroke-linecap="round"/>
        <!-- Baking Sheet -->
        <rect x="64" y="196" width="272" height="14" rx="4" fill="#9ea6b0" stroke="#2d201c" stroke-width="2.5"/>
        ${renderSideShell(142)}
        ${renderSideShell(258)}
        <!-- Glass Reflection -->
        <path d="M54 58 L112 58 L70 242 L54 242 Z" fill="#ffffff" opacity="0.08"/>
      </svg>
    `;
  }

  // Stage 4 (or Preview): Fill & Serve on Marble Plate
  return renderFinishedMacaronSVG(state);
}

export function renderFinishedMacaronSVG(state, compact = false) {
  const bPal = getBakedColors(state);
  const fillCol = FILLING_COLORS[state.filling] || FILLING_COLORS.ganache;
  const flat = state.mixProgress > 75 ? 0.6 : 1;
  const piedH = Math.min(11, (state.piedGrowth / 100) * 11);
  const fillH = Math.min(22, (state.fillingAmount / 100) * 20);
  const overflow = state.fillingAmount > 82;
  const topY = state.capped ? 148 - fillH : 88;
  const avgSize = (state.shellSizes[0] + state.shellSizes[1]) / 2 || 55;
  const macScale = avgSize < 34 ? 0.72 : avgSize > 78 ? 1.24 : 1;

  const garnishMarkup = () => {
    let g = '';
    const gy = topY - piedH - 18 * flat;
    if (state.garnishes.includes('powderedSugar')) {
      g += `<ellipse cx="200" cy="${gy + 2}" rx="34" ry="8" fill="#ffffff" opacity="0.65"/>`;
    }
    if (state.garnishes.includes('icing')) {
      g += `<path d="M168 ${gy + 6} Q182 ${gy - 4} 195 ${gy + 6} T222 ${gy + 4} T235 ${gy + 8}" fill="none" stroke="#fff7fb" stroke-width="3.5" stroke-linecap="round"/>`;
    }
    if (state.garnishes.includes('sprinkles')) {
      g += `
        <rect x="176" y="${gy}" width="7" height="3" rx="1.5" transform="rotate(20 176 ${gy})" fill="#ff6b9d"/>
        <rect x="198" y="${gy - 4}" width="7" height="3" rx="1.5" transform="rotate(-15 198 ${gy})" fill="#ffd166"/>
        <rect x="215" y="${gy + 2}" width="7" height="3" rx="1.5" transform="rotate(35 215 ${gy})" fill="#6ec6ff"/>
      `;
    }
    if (state.garnishes.includes('berryCrunch')) {
      g += `
        <circle cx="185" cy="${gy + 3}" r="3.5" fill="#d92b5a"/>
        <circle cx="206" cy="${gy - 2}" r="3" fill="#e64572"/>
        <circle cx="220" cy="${gy + 5}" r="3.2" fill="#c21d4b"/>
      `;
    }
    if (state.garnishes.includes('goldLeaf')) {
      g += `<path d="M194 ${gy - 7} L208 ${gy - 10} L213 ${gy} L198 ${gy + 3} Z" fill="#f7cf46" stroke="#c9951a" stroke-width="1"/>`;
    }
    return g;
  };

  return `
    <svg viewBox="0 0 400 300" aria-label="Macaron on serving plate">
      ${compact ? '' : `
        <!-- Marble Plate -->
        <ellipse cx="200" cy="212" rx="138" ry="44" fill="#efe6de" stroke="#c9b6a6" stroke-width="3"/>
        <ellipse cx="200" cy="208" rx="108" ry="30" fill="#faf5f0" stroke="#dfd0c2" stroke-width="2"/>
      `}
      <g transform="translate(200, 195) scale(${macScale}) translate(-200, -195)">
        <!-- Shadow under macaron -->
        <ellipse cx="200" cy="204" rx="64" ry="15" fill="#c9b29e" opacity="0.45"/>

        <!-- Bottom Shell (upside down) -->
        <g transform="translate(200, 186)">
          <path d="M-54 -14 C-54 14, 54 14, 54 -14 Z" fill="${bPal.base}" stroke="${bPal.shade}" stroke-width="2.5"/>
          ${piedH > 1.5 ? `
            <rect x="-52" y="${-14 - piedH * 0.7}" width="104" height="${piedH * 0.85}" rx="4" fill="${bPal.pied}" stroke="${bPal.shade}" stroke-width="2"/>
          ` : ''}
        </g>

        <!-- Filling Layer -->
        ${state.fillingAmount > 4 ? `
          <g transform="translate(200, ${172 - piedH * 0.7})">
            <rect x="${overflow ? -60 : -50}" y="${-fillH}" width="${overflow ? 120 : 100}" height="${fillH + 4}" rx="${Math.min(12, fillH / 2 + 2)}" fill="${fillCol}" stroke="#4a2c20" stroke-width="2"/>
            ${overflow ? `<path d="M-32 0 Q-26 16 -18 0 M14 0 Q22 18 30 0" fill="${fillCol}" stroke="#4a2c20" stroke-width="1.5"/>` : ''}
          </g>
        ` : ''}

        <!-- Top Shell -->
        <g transform="translate(200, ${topY})">
          ${piedH > 1.5 ? `
            <path d="M-53 0 L-50 ${-piedH} L50 ${-piedH} L53 0 Z" fill="${bPal.pied}" stroke="${bPal.shade}" stroke-width="2"/>
          ` : ''}
          <path d="M-54 ${-piedH + 1} C-54 ${-piedH - 34 * flat}, 54 ${-piedH - 34 * flat}, 54 ${-piedH + 1} Z" fill="${bPal.base}" stroke="${bPal.shade}" stroke-width="2.5"/>
          <ellipse cx="-16" cy="${-piedH - 16 * flat}" rx="18" ry="6" fill="${bPal.hi}" opacity="0.5"/>
          ${state.cracked ? `
            <path d="M-15 ${-piedH - 25 * flat} L-2 ${-piedH - 12 * flat} L10 ${-piedH - 20 * flat} L20 ${-piedH - 6 * flat}"
              fill="none" stroke="#4a281d" stroke-width="2.5" stroke-linecap="round"/>
          ` : ''}
        </g>

        ${garnishMarkup()}
      </g>
    </svg>
  `;
}
