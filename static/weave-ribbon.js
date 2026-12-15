/**
 * Interactive 3D Helical Wave Ribbon — reverse-engineered from WeaveOS.
 * Instanced WebGL2/WebGL1 rounded-bevel rectangular slats along a twisted spline
 * with 3D pointer-mapped localized twist, displacement, Gaussian spatial falloff,
 * dynamic surface-normal studio shading, and spring-damped return to rest.
 */

const ARRIVE_SECONDS = 1.8;
const CAMERA = 6400;
const FROM = 1.4;
const SPIN = 250;
const STUDIO_TILT = (14 * Math.PI) / 180;
const TWIST = 230;
const TWIST_AT_REST = 104;
const YAW = 0.48;

const SLAB = {
  gap: 54,
  across: 40,
  length: 264,
  thick: 16,
  fill: 0.94,
};

const MAX_INSTANCES = 96;

// Behavior Lab signature cyan-blue default (#0a99c3), cycling on double-click wave flip
const PALETTE = [
  [0.04, 0.60, 0.77],  // Behavior Lab signature blue (#0a99c3)
  [0.08, 0.44, 0.68],  // Deep ocean blue (#1470ad)
  [0.24, 0.78, 0.90],  // Luminous brand cyan (#3dc7e6)
];

function flown(arrived, index, count) {
  return Math.min(1, Math.max(0, (arrived - (index / Math.max(1, count - 1)) * 0.58) / 0.42));
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function createRibbonProjection(yaw, tilt, length, thick, gap, fill) {
  const sinYaw = Math.abs(Math.sin(yaw));
  const cosYaw = Math.cos(yaw);
  const s = Math.abs(Math.tan(yaw) * Math.sin(tilt));
  const d = Math.hypot(length, thick);
  const sinTilt = Math.sin(tilt);
  const cosTilt = Math.cos(tilt);

  return {
    sinYaw,
    cosYaw,
    sinTilt,
    cosTilt,
    measure(width, height, maxCount) {
      const r = Math.max(120, (height - 32 - s * width) * fill);
      let scale = r / d;
      const denom = CAMERA - (width / 2) / Math.max(0.001, scale * cosYaw) * sinYaw;
      if (denom > 100) {
        scale = r / ((CAMERA / denom) * d);
      }
      const c = (width / 2) * 1.18;
      const reach = (CAMERA * c) / Math.max(100, cosYaw * scale * CAMERA - c * sinYaw);
      const count = Math.min(maxCount, Math.ceil((2 * reach) / gap) + 1);
      return { scale, reach, count, row: (count - 1) * gap };
    },
    hover(h, angleDeg, scale, ptrX, ptrY) {
      const persp = (CAMERA * scale) / (CAMERA + h * sinYaw * cosTilt);
      const m = ptrX / persp - h * cosYaw;
      const n = ptrY / persp + h * sinYaw * sinTilt;
      const rad = (angleDeg * Math.PI) / 180;
      const fx = -sinYaw * Math.sin(rad);
      const fy = cosTilt * Math.cos(rad) - sinTilt * cosYaw * Math.sin(rad);
      const g = Math.max(-length / 2, Math.min(length / 2, (m * fx + n * fy) / (fx * fx + fy * fy)));
      const distSq = (m - g * fx) ** 2 + (n - g * fy) ** 2;
      // Slightly wider falloff radius (1.28 * gap) for rich tactile wave ripple across neighbors
      const falloff = gap * 1.28;
      return Math.exp(-distSq / (falloff * falloff));
    },
  };
}

/**
 * Generates a high-precision 3D rounded-bevel rectangular slat mesh
 * with analytic smooth normals on all faces, edges, and corners.
 */
function createRoundedSlatGeometry(w, h, d, radius = 4.2) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45, hd * 0.45);
  const cw = hw - r;
  const ch = hh - r;
  const cd = hd - r;

  const positions = [];
  const normals = [];
  const indices = [];

  // Build 6 subdivided faces of a cube, then project onto rounded-box SDF surface
  const faces = [
    { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], su: 6, sv: 10 },  // +Z (front)
    { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], su: 6, sv: 10 }, // -Z (back)
    { u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], su: 4, sv: 10 },  // +X (right)
    { u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], su: 4, sv: 10 },  // -X (left)
    { u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0], su: 6, sv: 4 },   // +Y (top)
    { u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], su: 6, sv: 4 },   // -Y (bottom)
  ];

  // Non-uniform spacing packs extra rings near the rounded edges for silky highlights
  function edgeBiased(t) {
    const s = t * 2 - 1;
    const sign = Math.sign(s);
    const a = Math.abs(s);
    // Smooth concentration near |s| = 1
    return sign * (1 - Math.pow(1 - a, 1.55));
  }

  let baseVertex = 0;
  for (const face of faces) {
    const { u, v, n, su, sv } = face;
    for (let iy = 0; iy <= sv; iy++) {
      const ty = edgeBiased(iy / sv);
      for (let ix = 0; ix <= su; ix++) {
        const tx = edgeBiased(ix / su);
        const rawX = (tx * u[0] + ty * v[0] + n[0]) * hw;
        const rawY = (tx * u[1] + ty * v[1] + n[1]) * hh;
        const rawZ = (tx * u[2] + ty * v[2] + n[2]) * hd;

        const cx = Math.max(-cw, Math.min(cw, rawX));
        const cy = Math.max(-ch, Math.min(ch, rawY));
        const cz = Math.max(-cd, Math.min(cd, rawZ));

        let dx = rawX - cx;
        let dy = rawY - cy;
        let dz = rawZ - cz;
        const len = Math.hypot(dx, dy, dz);
        if (len > 1e-6) {
          dx /= len;
          dy /= len;
          dz /= len;
        } else {
          dx = n[0];
          dy = n[1];
          dz = n[2];
        }

        positions.push(cx + dx * r, cy + dy * r, cz + dz * r);
        normals.push(dx, dy, dz);
      }
    }

    for (let iy = 0; iy < sv; iy++) {
      for (let ix = 0; ix < su; ix++) {
        const a = baseVertex + iy * (su + 1) + ix;
        const b = a + 1;
        const c = a + (su + 1);
        const dIdx = c + 1;
        indices.push(a, b, dIdx, a, dIdx, c);
      }
    }
    baseVertex += (su + 1) * (sv + 1);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

function createWebGLRibbonRenderer(canvas, slab, yaw, tilt, maxInstances) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const vsSource = `#version 300 es
    precision highp float;

    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in vec3 aNormal;
    // Per-instance: x = h, y = angleRad, z = push (0..1), w = visible (0 or 1)
    layout(location = 2) in vec4 aInstance;

    uniform vec2 uResolution;
    uniform float uScale;
    uniform float uCamera;
    uniform float uYaw;
    uniform float uTilt;
    uniform float uVerticalOffset;

    out vec3 vNormal;
    out vec3 vViewDir;
    out float vPush;
    out float vDepth;
    out vec3 vLocalPos;

    mat3 rotX(float a) {
      float c = cos(a), s = sin(a);
      return mat3(
        1.0, 0.0, 0.0,
        0.0,   c,  -s,
        0.0,   s,   c
      );
    }

    mat3 rotY(float a) {
      float c = cos(a), s = sin(a);
      return mat3(
          c, 0.0,   s,
        0.0, 1.0, 0.0,
         -s, 0.0,   c
      );
    }

    void main() {
      float h = aInstance.x;
      float angleRad = aInstance.y;
      float push = aInstance.z;
      float vis = aInstance.w;

      if (vis < 0.5) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }

      // Local slat rotation around X + subtle localized hover lift & displacement
      mat3 rLocal = rotX(angleRad);
      vec3 pLocal = rLocal * aPosition;
      vec3 nLocal = rLocal * aNormal;

      // Localized displacement along spline/normal on hover
      pLocal.x += h;
      pLocal.y += push * 14.0;
      pLocal.z += push * 34.0;

      // Global ribbon studio orientation: rotateX(tilt) * rotateY(-yaw)
      // Note: WebGL Y is up (+Y), whereas CSS Y is down, so negate tilt & angle sign consistently
      mat3 rGroup = rotX(-uTilt) * rotY(-uYaw);
      vec3 pWorld = (rGroup * pLocal) * uScale;
      vec3 nWorld = normalize(rGroup * nLocal);

      // Perspective projection matching CSS perspective = uCamera
      float zCam = uCamera - pWorld.z;
      float invZ = uCamera / max(100.0, zCam);

      float ndcX = (pWorld.x * invZ) / (uResolution.x * 0.5);
      float ndcY = ((pWorld.y * invZ) + uVerticalOffset) / (uResolution.y * 0.5);

      // Map z to [-1, 1] depth buffer cleanly
      float depthNdc = clamp((-pWorld.z) / 3600.0, -0.95, 0.95);

      gl_Position = vec4(ndcX, ndcY, depthNdc, 1.0);

      vNormal = nWorld;
      vViewDir = normalize(vec3(-pWorld.x, -pWorld.y, zCam));
      vPush = push;
      vDepth = pWorld.z;
      vLocalPos = aPosition;
    }
  `;

  const fsSource = `#version 300 es
    precision highp float;

    in vec3 vNormal;
    in vec3 vViewDir;
    in float vPush;
    in float vDepth;
    in vec3 vLocalPos;

    uniform vec3 uTint;

    out vec4 outColor;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vViewDir);
      if (!gl_FrontFacing) N = -N;

      // Studio 3-point lighting matching WeaveOS sculptural glass/acrylic slats
      vec3 L1 = normalize(vec3(-0.38, 0.74, 0.55));  // Primary overhead-left warm key
      vec3 L2 = normalize(vec3(0.55, -0.32, 0.77));  // Front-right studio fill
      vec3 L3 = normalize(vec3(-0.20, -0.82, 0.53)); // Subtle lower bounce

      float ndl1 = dot(N, L1);
      float ndl2 = max(dot(N, L2), 0.0);
      float ndl3 = max(dot(N, L3), 0.0);
      float ndv = max(dot(N, V), 0.0);

      // Rich high-contrast normal-driven diffuse + subsurface wrap
      float keyDiff = clamp((ndl1 + 0.28) / 1.28, 0.0, 1.0);
      float coreShadow = smoothstep(-0.35, 0.65, ndl1);

      // Deep ocean-navy shadow core when slats turn edge-on/away
      vec3 deepColor = uTint * vec3(0.22, 0.28, 0.42);
      // Luminous Behavior Lab brand cyan mid-to-highlight (#65d9ee / #b8f2ff)
      vec3 brightColor = mix(uTint, vec3(0.72, 0.96, 1.0), 0.46);
      vec3 topHighlight = mix(uTint, vec3(0.88, 0.98, 1.0), 0.72);

      vec3 col = mix(deepColor, uTint, coreShadow * 0.85 + 0.15);
      col = mix(col, brightColor, pow(keyDiff, 1.3) * 0.74);
      col += uTint * ndl2 * 0.26;
      col += mix(uTint, vec3(0.65, 0.93, 1.0), 0.5) * ndl3 * 0.16;

      // Crisp specular highlight on rounded bevels & broad faces
      vec3 H1 = normalize(L1 + V);
      float spec1 = pow(max(dot(N, H1), 0.0), 34.0);
      vec3 H2 = normalize(L2 + V);
      float spec2 = pow(max(dot(N, H2), 0.0), 56.0);
      col += topHighlight * spec1 * (0.44 + vPush * 0.26);
      col += vec3(0.92, 0.98, 1.0) * spec2 * 0.24;

      // Glassy Fresnel rim light along beveled edges
      float fresnel = pow(1.0 - ndv, 2.5);
      col += mix(uTint * 1.25, vec3(0.80, 0.97, 1.0), 0.58) * fresnel * (0.54 + vPush * 0.32);

      // Hover energy: luminous cyan sheen as pointer twists local slats
      col += mix(uTint, vec3(0.82, 0.98, 1.0), 0.55) * vPush * 0.20;

      // Subtle translucent acrylic alpha (solid core, crisp glowing bevels)
      float alpha = clamp(0.88 + fresnel * 0.12 + vPush * 0.06, 0.0, 0.98);

      // Premultiplied alpha output for clean compositing on #fafaf8 paper canvas
      outColor = vec4(col * alpha, alpha);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('WeaveRibbon shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('WeaveRibbon link error:', gl.getProgramInfoLog(program));
    return null;
  }

  const geom = createRoundedSlatGeometry(slab.across, slab.length, slab.thick, 4.4);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const normBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

  const instanceData = new Float32Array(maxInstances * 4);
  const instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(2, 1);

  gl.bindVertexArray(null);

  const uResolution = gl.getUniformLocation(program, 'uResolution');
  const uScale = gl.getUniformLocation(program, 'uScale');
  const uCamera = gl.getUniformLocation(program, 'uCamera');
  const uYaw = gl.getUniformLocation(program, 'uYaw');
  const uTilt = gl.getUniformLocation(program, 'uTilt');
  const uVerticalOffset = gl.getUniformLocation(program, 'uVerticalOffset');
  const uTint = gl.getUniformLocation(program, 'uTint');

  let width = 1;
  let height = 1;
  let scale = 1;
  let camera = CAMERA;
  const currentTint = [...PALETTE[0]];
  let targetTint = [...PALETTE[0]];

  return {
    resize(w, h, s, cam) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, w);
      height = Math.max(1, h);
      scale = s;
      camera = cam;
      const cw = Math.round(width * dpr);
      const ch = Math.round(height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
    },
    setTargetTint(rgb) {
      targetTint = rgb;
    },
    piece(i, hPos, angleDeg, visible, push) {
      const o = i * 4;
      instanceData[o] = hPos;
      instanceData[o + 1] = -(angleDeg * Math.PI) / 180;
      instanceData[o + 2] = push;
      instanceData[o + 3] = visible ? 1.0 : 0.0;
    },
    render(count, dt, verticalOffsetPx) {
      const tintLerp = 1 - Math.exp(-5 * dt);
      for (let k = 0; k < 3; k++) {
        currentTint[k] += (targetTint[k] - currentTint[k]) * tintLerp;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(program);
      gl.uniform2f(uResolution, width, height);
      gl.uniform1f(uScale, scale);
      gl.uniform1f(uCamera, camera);
      gl.uniform1f(uYaw, yaw);
      gl.uniform1f(uTilt, tilt);
      gl.uniform1f(uVerticalOffset, verticalOffsetPx);
      gl.uniform3fv(uTint, currentTint);

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceData.subarray(0, count * 4));
      gl.drawElementsInstanced(gl.TRIANGLES, geom.indices.length, gl.UNSIGNED_SHORT, 0, count);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteBuffer(instBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}

export function initWeaveHeroRibbon() {
  const wrap = document.getElementById('weave-ribbon-wrap');
  const canvas = document.getElementById('weave-ribbon-canvas');
  const halo = document.getElementById('weave-hover-halo');
  if (!wrap || !canvas) return;

  const renderer = createWebGLRibbonRenderer(canvas, SLAB, YAW, STUDIO_TILT, MAX_INSTANCES);
  if (!renderer) return;

  const proj = createRibbonProjection(YAW, STUDIO_TILT, SLAB.length, SLAB.thick, SLAB.gap, SLAB.fill);
  const { cosYaw } = proj;

  const pieces = Array.from({ length: MAX_INSTANCES }, () => ({ push: 0 }));

  let B = 0;
  let O = 0;
  let F = 1;
  let W = 0;
  let row = 0;
  let Y = NaN;
  let D = 0;
  let wavePhase = 0;
  let ptrX = 0;
  let ptrY = 0;
  let pointerInside = false;
  let arrived = 0;
  let arrivedStart = performance.now() + 120;
  let flipElapsed = -1;
  let flipSwapped = true;
  let paletteIdx = 0;
  let clicks = [];
  let rafId = 0;
  let lastNow = performance.now();

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Ribbon sits cleanly in the lower-middle sweep of the hero (matching WeaveOS composition)
  function getVerticalOffsetPx() {
    // Positive NDC Y is up; negative shifts ribbon slightly downward below hero headline
    return -O * 0.14;
  }

  function resize() {
    B = wrap.clientWidth || window.innerWidth;
    O = wrap.clientHeight || window.innerHeight;
    // Measure against ~62% of viewport height so slats match WeaveOS proportions cleanly
    const measured = proj.measure(B, Math.min(O * 0.62, 560), MAX_INSTANCES);
    F = measured.scale;
    W = measured.count;
    row = measured.row;
    renderer.resize(B, O, F, CAMERA * F);
  }

  function onPointerMove(e) {
    const rect = wrap.getBoundingClientRect();
    const inHero = e.clientY >= rect.top && e.clientY <= rect.bottom && (window.scrollY || 0) < window.innerHeight * 0.85;
    pointerInside = inHero;
    if (inHero) {
      ptrX = e.clientX - rect.left - B / 2;
      // Align pointer Y with the ribbon's vertical center offset
      const ribbonCenterY = O / 2 - getVerticalOffsetPx();
      ptrY = e.clientY - rect.top - ribbonCenterY;
      if (halo) {
        halo.style.opacity = '1';
        halo.style.transform = `translate3d(${(e.clientX - rect.left).toFixed(1)}px, ${(e.clientY - rect.top).toFixed(1)}px, 0)`;
      }
    } else if (halo) {
      halo.style.opacity = '0';
    }
  }

  function onPointerLeave() {
    pointerInside = false;
    if (halo) halo.style.opacity = '0';
  }

  function onPointerUp(e) {
    if (!e.isPrimary || flipElapsed >= 0) return;
    if ((window.scrollY || 0) > window.innerHeight * 0.7) return;
    // Ignore clicks on buttons/links so we don't interfere with CTAs
    if (e.target && e.target.closest('a, button, input, summary')) return;
    const now = e.timeStamp;
    const last = clicks[clicks.length - 1];
    if (!last || now - last > 1200) clicks = [];
    clicks.push(now);
    // Double-click or rapid sweep triggers WeaveOS's 360° color-cycle wave flip
    if (clicks.length >= 2) {
      clicks = [];
      flipElapsed = 0;
      flipSwapped = false;
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;

    const scrollRatio = (window.scrollY || window.pageYOffset) / Math.max(1, window.innerHeight);
    // Fade the 3D helical wave smoothly as the user scrolls past #home into #what-we-do
    const heroAlpha = Math.max(0, Math.min(1, (0.92 - scrollRatio) / 0.36));
    wrap.style.opacity = heroAlpha.toFixed(3);

    if (heroAlpha > 0.005 && !document.hidden) {
      const motionScale = motionQuery.matches ? 0.45 : 1.0;
      if (arrived < 1) {
        arrived = Math.min(1, Math.max(0, (now - arrivedStart) / (ARRIVE_SECONDS * 1000)));
      }

      // Continuous right-to-left helical wave flow: slats glide right -> left & twist phase travels right -> left
      D += (64 * dt * motionScale) / Math.max(0.05, F * cosYaw);
      wavePhase = (wavePhase + 22 * dt * motionScale) % 360;

      const targetTwist = TWIST_AT_REST + scrollRatio * 170;
      Y = Number.isNaN(Y) ? targetTwist : Y + (targetTwist - Y) * (1 - Math.exp(-8 * dt));
      const pushLerp = 1 - Math.exp(-6 * dt);

      if (flipElapsed >= 0) {
        flipElapsed += dt;
        if (!flipSwapped && flipElapsed > 0.85) {
          flipSwapped = true;
          paletteIdx = (paletteIdx + 1) % PALETTE.length;
          renderer.setTargetTint(PALETTE[paletteIdx]);
        }
        if (flipElapsed > 1.7) flipElapsed = -1;
      }

      const totalSpan = W * SLAB.gap;
      for (let i = 0; i < W; i++) {
        const piece = pieces[i];
        const raw = (i - (W - 1) / 2) * SLAB.gap - D;
        const r = raw - totalSpan * Math.round(raw / totalSpan);

        const fl = flown(arrived, i, W);
        const visible = fl > 0;
        const c = Math.pow(1 - fl, 3);
        const h = r + c * FROM * row;
        const p = Y + wavePhase + TWIST * ((r * F * cosYaw) / Math.max(1, B)) + c * SPIN;

        const targetPush = pointerInside ? proj.hover(h, p, F, ptrX, ptrY) : 0;
        piece.push += (targetPush - piece.push) * pushLerp;

        const normX = Math.min(1, Math.max(0, (h * F * cosYaw) / Math.max(1, B) + 0.5));
        const flipDeg =
          flipElapsed < 0 ? 0 : 360 * easeInOutQuad(Math.min(1, Math.max(0, (flipElapsed - 0.9 * normX) / 0.8)));

        const finalAngle = p + piece.push * 38 + flipDeg;
        renderer.piece(i, h, finalAngle, visible, piece.push);
      }

      renderer.render(W, dt, getVerticalOffsetPx());
    }

    rafId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('blur', onPointerLeave);

  rafId = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
    renderer.dispose();
  };
}
