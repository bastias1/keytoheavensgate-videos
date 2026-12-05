"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Values picked in the sky tuning prototype.
const SPEED = 1.8;
const COVER = 0.7;
const PARALLAX_PX = 40;
const WAVES = 2;
const HORIZON = 0.8; // fraction of the screen height, from the top
const SHARE_PAGE_DIM = 1;
const RESOLUTION = 0.5; // the sky is soft, so a quarter of the pixels looks the same once scaled up; the shader is per-pixel heavy
const FRAME_MS = 1000 / 30; // clouds drift slowly, so 30 fps looks the same and halves the work
const IDLE_MS = 60_000; // no input for this long freezes the sky

/** Converts an oklch colour to gamma-encoded sRGB in 0–1, clipped to the gamut. */
export function oklchToSrgb(L: number, C: number, h: number): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const [r, g, bl] = linear.map((c) => {
    c = Math.min(1, Math.max(0, c));
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  });
  return [r, g, bl];
}

// The site's sky hue, deeper than the CSS gradient behind it so white clouds stand out.
const PALETTE = {
  cTop: oklchToSrgb(0.76, 0.09, 237),
  cMid: oklchToSrgb(0.87, 0.055, 235),
  cBot: oklchToSrgb(0.985, 0.006, 240),
  cCloud: oklchToSrgb(1, 0, 0),
  cShade: oklchToSrgb(0.74, 0.035, 245),
  cDeep: oklchToSrgb(0.56, 0.05, 250),
  cWaterFar: oklchToSrgb(0.86, 0.04, 238),
  cWaterNear: oklchToSrgb(0.66, 0.08, 240),
};

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCover, uHorizon, uWave, uDim;
uniform vec2 uPar;
uniform vec3 cTop, cMid, cBot, cCloud, cShade, cDeep, cWaterFar, cWaterNear;
uniform sampler2D uNoise;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02 + 17.0; a *= 0.5; }
  return v;
}

// The site's sky gradient stops, stretched over the sky above the horizon.
vec3 skyGradient(float fromTop) {
  float t = clamp(fromTop / uHorizon, 0.0, 1.0);
  return mix(mix(cTop, cMid, smoothstep(0.0, 0.45, t)), cBot, smoothstep(0.45, 1.0, t));
}

// 3D value noise from one 256x256 texture: G holds R shifted by (37,17), so one lookup gives two z-slices.
float noise3(vec3 x) {
  vec3 p = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  vec2 uv = p.xy + vec2(37.0, 17.0) * (p.z + 1.0) + f.xy;
  vec2 rg = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
  return mix(rg.g, rg.r, f.z);
}

// Cumulus slab above the viewer, in world units (camera at height 0).
const float BASE = 1.0;
const float THICK = 2.2;
float cloudDensity(vec3 p, bool detail) {
  float h = (p.y - BASE) / THICK;
  if (h < 0.0 || h > 1.0) return 0.0;
  vec3 q = p + vec3(uTime * 0.05, 0.0, uTime * 0.02);
  // Smaller cells than one per screen-width, so every part of the sky gets its own clouds.
  float cov = noise3(q * 0.55) * 0.55 + noise3(q * 1.1) * 0.3 + noise3(q * 2.3) * 0.15;
  // Flat bases, domed tops: each cloud narrows as it rises.
  float d = (cov - mix(0.62, 0.44, uCover) - h * 0.28) * smoothstep(0.0, 0.04, h);
  // Fine billows eat into the outline: the cauliflower edge of a cumulus.
  if (detail && d > -0.1) d -= (1.0 - (noise3(q * 3.4) * 0.6 + noise3(q * 6.8) * 0.4)) * 0.16;
  return clamp(d * 10.0, 0.0, 1.0);
}

// March through the slab front to back, with sun shadowing and height-based ambient light.
vec4 clouds(vec3 ro, vec3 rd, int steps, float jitter) {
  if (rd.y <= 0.01) return vec4(0.0);
  float t0 = (BASE - ro.y) / rd.y, t1 = min((BASE + THICK - ro.y) / rd.y, 40.0);
  if (t0 > 40.0) return vec4(0.0);
  float dt = (t1 - t0) / float(steps);
  float t = t0 + dt * mix(0.5, hash(gl_FragCoord.xy), jitter);
  vec3 sun = normalize(vec3(-0.8, 0.45, -0.3)); // low and to the side, so cloud flanks catch the light
  vec4 sum = vec4(0.0);
  float tHit = 0.0;
  for (int i = 0; i < 64; i++) {
    if (i >= steps || sum.a > 0.97) break;
    vec3 pos = ro + rd * t;
    float d = cloudDensity(pos, true);
    if (d > 0.005) {
      if (tHit == 0.0) tHit = t;
      float l = cloudDensity(pos + sun * 0.25, false) + cloudDensity(pos + sun * 0.8, false);
      float lit = exp(-l * 1.1);
      float h = clamp((pos.y - BASE) / THICK, 0.0, 1.0);
      // Undersides sink into deep slate, flanks take the sky's blue, sunlit faces go white.
      vec3 amb = mix(cDeep, mix(cShade, cTop, 0.35), smoothstep(0.0, 0.35, h));
      // The sun outshines the ambient light, so lit faces blow out to white instead of averaging to grey.
      vec3 col = amb * 0.85 + cCloud * lit * 1.6;
      col = col / (1.0 + col * 0.25) * 1.25;
      float a = 1.0 - exp(-d * dt * 6.0);
      sum.rgb += (1.0 - sum.a) * a * col;
      sum.a += (1.0 - sum.a) * a;
    }
    t += dt;
  }
  if (sum.a < 0.001) return vec4(0.0);
  float fog = 1.0 - exp(-tHit * 0.06); // distant clouds wash into the horizon colour
  return vec4(mix(min(sum.rgb / sum.a, vec3(1.0)), cBot, fog * 0.85), sum.a * (1.0 - fog * 0.5));
}

vec3 skyAt(float x, float hgt, float fromTop, vec2 par, int steps, float jitter) {
  vec3 col = skyGradient(fromTop);
  vec3 rd = normalize(vec3(x * 1.1, hgt * 1.1, 1.0));
  // Parallax moves the camera, so near clouds shift more than distant ones.
  vec4 c = clouds(vec3(-par.x * 3.0, -par.y * 1.5, 0.0), rd, steps, jitter);
  return mix(col, c.rgb, c.a * smoothstep(0.0, 0.04, hgt));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.y;
  float x = uv.x - 0.5 * uRes.x / uRes.y;
  float yh = 1.0 - uHorizon;
  float fromTop = 1.0 - uv.y;
  vec3 col;
  if (uv.y >= yh) {
    col = skyAt(x, uv.y - yh, fromTop, uPar, 56, 1.0); // full jitter trades step stripes for fine grain
  } else {
    float dd = yh - uv.y;
    float zw = 1.0 / (dd + 0.03);
    vec2 w = vec2(x * zw * 0.6, zw * 1.6);
    float n = fbm(w * vec2(1.0, 3.0) + vec2(uTime * 0.05, -uTime * 0.35));
    float dist = (n - 0.5) * uWave * (0.006 + 0.08 * dd);
    // The reflection ignores the cursor, so the water stays still. No jitter: grain shows on water.
    vec3 refl = skyAt(x + dist, dd + dist * 0.6, uHorizon - dd, vec2(0.0), 10, 0.0);
    float depthT = smoothstep(0.0, yh, dd);
    col = mix(mix(cWaterFar, cWaterNear, depthT), refl, mix(0.72, 0.38, depthT));
    col += vec3(smoothstep(0.78, 0.84, n) * 0.06 * uWave * (1.0 - depthT));
  }
  col = mix(col, cBot, exp(-abs(uv.y - yh) * 70.0) * 0.55); // soft horizon haze
  col = mix(col, cBot, uDim * 0.55);
  gl_FragColor = vec4(col, 1.0);
}`;

/** Clouds drifting over water behind every page; dimmer and slower on the Share Page. */
export function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dim = usePathname().startsWith("/v/") ? SHARE_PAGE_DIM : 0;
  const dimRef = useRef(dim);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    dimRef.current = dim;
    redrawRef.current();
  }, [dim]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    // No WebGL, or only a software renderer such as SwiftShader when hardware acceleration is off:
    // the CSS gradient on <body> stays as the background.
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    const program = createProgram(gl);
    if (!program) return;
    const U = (name: string) => gl.getUniformLocation(program, name);
    for (const [name, rgb] of Object.entries(PALETTE)) gl.uniform3fv(U(name), rgb);
    createNoiseTexture(gl);
    gl.uniform1i(U("uNoise"), 0);
    gl.uniform1f(U("uCover"), COVER);
    gl.uniform1f(U("uHorizon"), HORIZON);
    gl.uniform1f(U("uWave"), WAVES);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let time = 20;
    const par = { x: 0, tx: 0 }; // side to side only

    const draw = () => {
      gl.uniform2f(U("uRes"), canvas.width, canvas.height);
      gl.uniform1f(U("uTime"), time);
      gl.uniform2f(U("uPar"), par.x / innerHeight, 0);
      gl.uniform1f(U("uDim"), dimRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    redrawRef.current = draw;

    const resize = () => {
      const scale = Math.min(devicePixelRatio, 2) * RESOLUTION;
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch screens get no parallax
      par.tx = -(e.clientX / innerWidth - 0.5) * 2 * PARALLAX_PX;
    };

    // Paused while the window is unfocused, idle, or a video plays (the Share Page's player is the focus).
    let focused = document.hasFocus();
    let idleTimer = 0;
    let idle = false;
    const playing = new Set<EventTarget>();
    const wake = () => {
      idle = false;
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => (idle = true), IDLE_MS);
    };
    const onFocus = () => ((focused = true), wake());
    const onBlur = () => (focused = false);
    const onPlay = (e: Event) => playing.add(e.target!);
    const onStop = (e: Event) => playing.delete(e.target!);
    const wakeEvents = ["pointermove", "keydown", "scroll", "pointerdown"] as const;
    wakeEvents.forEach((n) => addEventListener(n, wake, { passive: true }));
    addEventListener("focus", onFocus);
    addEventListener("blur", onBlur);
    for (const n of ["play", "playing"]) document.addEventListener(n, onPlay, true);
    for (const n of ["pause", "ended", "emptied"]) document.addEventListener(n, onStop, true);
    wake();

    let frameId = 0;
    let last = performance.now();
    const frame = (now: number) => {
      frameId = requestAnimationFrame(frame);
      if (now - last < FRAME_MS - 1) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (still.matches || document.hidden || !focused || idle || playing.size) return;
      time += dt * SPEED * Math.max(0.25, 1 - 0.5 * dimRef.current);
      const k = 1 - Math.exp(-dt / 0.35); // the parallax settles in about a second
      par.x += (par.tx - par.x) * k;
      draw();
    };

    resize();
    canvas.style.opacity = "1";
    frameId = requestAnimationFrame(frame);
    addEventListener("resize", resize);
    addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(idleTimer);
      wakeEvents.forEach((n) => removeEventListener(n, wake));
      removeEventListener("focus", onFocus);
      removeEventListener("blur", onBlur);
      for (const n of ["play", "playing"]) document.removeEventListener(n, onPlay, true);
      for (const n of ["pause", "ended", "emptied"]) document.removeEventListener(n, onStop, true);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onPointer);
      redrawRef.current = () => {};
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 size-full opacity-0 transition-opacity duration-500"
    />
  );
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vertex, "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }");
  gl.compileShader(vertex);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(fragment, FRAGMENT);
  gl.compileShader(fragment);
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Sky shader failed:", gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  // One triangle that covers the whole screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return program;
}

// Noise texture for noise3(): R is seeded random, G is R shifted by (37,17).
function createNoiseTexture(gl: WebGLRenderingContext) {
  const N = 256;
  const px = new Uint8Array(N * N * 4);
  let seed = 1;
  for (let i = 0; i < N * N; i++) {
    seed = (seed * 16807) % 2147483647;
    px[i * 4] = seed & 255;
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) px[(y * N + x) * 4 + 1] = px[(((y - 17) & 255) * N + ((x - 37) & 255)) * 4];
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
}
