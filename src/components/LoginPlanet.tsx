import { useEffect, useRef } from 'react';

// Lightweight Canvas-2D globe used as the login background.
// No WebGL / three.js / external GeoJSON fetch: the land mask is embedded below.
const LAND_MASK = [
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000011111110111111111111110000000000000000110000000000010000000000000000000000',
  '000000000000000010000010111001111111111111100000000010000000000000000000000110000000000000000000',
  '000000000000000111010111110100000111111111000000000000000000001000000111111111110100000000000000',
  '000011111110111101111101010011000011111110000000000001111000000010101111111111111111111111111111',
  '110111111111111111111111100011000011110000110000000111011001111111111111111111111111111111111111',
  '000011111111111111111110000110000001100000000000011110111111111111111111111111111111111111101110',
  '000000100000111111111110000111100000000000000000000100011111111111111111111111111111110000100000',
  '000000000000011111111111110111111000000000000001001011111111111111111111111111111111100000100000',
  '000000000000001111111111111111110000000000000001111111111111111111111111111111111111100000000000',
  '000000000000000111111111111111100000000000000001111111111111111111111111111111111111100000000000',
  '000000000000000111111111111110000000000000000011100101100001101111111111111111111111011000000000',
  '000000000000000111111111111100000000000000000111001011011111101111111111111111111100010000000000',
  '000000000000000011111111111100000000000000000010111000000011111111111111111111110010100000000000',
  '000000000000000001111111110000000000000000000111111101100111111111111111111111110000000000000000',
  '000000000000000000111100001000000000000000000111111111111111101111111111111111110000000000000000',
  '000000000000000000011100000000000000000000001111111111111011111000111111111111110000000000000000',
  '000000000000000000001100100100000000000000001111111111111101111100011110011100000000000000000000',
  '000000000000000000000111000000000000000000001111111111111101110000001100011110001000000000000000',
  '000000000000000000000000010000000000000000001111111111111110000000001000001110000000000000000000',
  '000000000000000000000000000011110000000000001111111111111111100000001100000000010100000000000000',
  '000000000000000000000000000111111100000000000111011111111111100000000000000000010000000000000000',
  '000000000000000000000000000111111110000000000000000111111111000000000000001100100000000000000000',
  '000000000000000000000000001111111111000000000000001111111110000000000000000101100001000000000000',
  '000000000000000000000000001111111111111000000000000111111100000000000000000000000000011000000000',
  '000000000000000000000000000111111111111000000000000111111110000000000000000000000000000100000000',
  '000000000000000000000000000011111111110000000000000111111110000000000000000000000001000000000000',
  '000000000000000000000000000001111111110000000000000111111100100000000000000000000111101000000000',
  '000000000000000000000000000001111111100000000000000011111000100000000000000000011111111100000000',
  '000000000000000000000000000001111110000000000000000011111000100000000000000000111111111110000000',
  '000000000000000000000000000001111110000000000000000011111000000000000000000000111111111110000000',
  '000000000000000000000000000001111100000000000000000001110000000000000000000000011101111110000000',
  '000000000000000000000000000001111000000000000000000000000000000000000000000000000000011100000010',
  '000000000000000000000000000011100000000000000000000000000000000000000000000000000000000000000010',
  '000000000000000000000000000001100000000000000000000000000000000000000000000000000000000000000100',
  '000000000000000000000000000011000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000011000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
];

const MASK_COLS = 96;
const MASK_ROWS = 48;
const DEG = Math.PI / 180;
const CAMERA_DISTANCE = 3.4;
const CAMERA_FACTOR = Math.sqrt(CAMERA_DISTANCE * CAMERA_DISTANCE - 1);
const TILT = 0.34;
const TILT_COS = Math.cos(TILT);
const TILT_SIN = Math.sin(TILT);

type Vec3 = { x: number; y: number; z: number };
type LandPoint = Vec3 & { warm: boolean };
type City = { lng: number; lat: number; v: number };

const CITIES: City[] = [
  { lng: 37.6, lat: 55.8, v: 88 },
  { lng: -0.1, lat: 51.5, v: 82 },
  { lng: 2.4, lat: 48.9, v: 70 },
  { lng: 55.3, lat: 25.3, v: 76 },
  { lng: 103.8, lat: 1.3, v: 80 },
  { lng: 139.7, lat: 35.7, v: 86 },
  { lng: -74, lat: 40.7, v: 90 },
  { lng: -118.2, lat: 34.1, v: 68 },
  { lng: -46.6, lat: -23.6, v: 62 },
  { lng: 151.2, lat: -33.9, v: 58 },
];

const ROUTES: [number, number][] = [
  [0, 1],
  [3, 4],
  [5, 6],
  [2, 6],
  [4, 9],
];

function latLngToVec(lng: number, lat: number): Vec3 {
  const latRad = lat * DEG;
  const lngRad = lng * DEG;
  return {
    x: Math.cos(latRad) * Math.cos(lngRad),
    y: Math.sin(latRad),
    z: -Math.cos(latRad) * Math.sin(lngRad),
  };
}

function tilt(v: Vec3): Vec3 {
  return {
    x: v.x,
    y: v.y * TILT_COS - v.z * TILT_SIN,
    z: v.y * TILT_SIN + v.z * TILT_COS,
  };
}

const LAND_POINTS: LandPoint[] = (() => {
  const points: LandPoint[] = [];
  for (let r = 0; r < MASK_ROWS; r++) {
    const row = LAND_MASK[r];
    const lat = 90 - (r + 0.5) * (180 / MASK_ROWS);
    for (let c = 0; c < MASK_COLS; c++) {
      if (row[c] !== '1') continue;
      const lng = -180 + (c + 0.5) * (360 / MASK_COLS);
      const v = tilt(latLngToVec(lng, lat));
      const noise = Math.abs(Math.sin(lng * 12.9898 + lat * 78.233) * 43758.5453) % 1;
      points.push({ x: v.x, y: v.y, z: v.z, warm: noise > 0.93 });
    }
  }
  return points;
})();

const GRID_LINES: Vec3[][] = (() => {
  const lines: Vec3[][] = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts: Vec3[] = [];
    for (let lng = -180; lng <= 180; lng += 4) {
      pts.push(tilt(latLngToVec(lng, lat)));
    }
    lines.push(pts);
  }
  for (let lng = -150; lng <= 150; lng += 30) {
    const pts: Vec3[] = [];
    for (let lat = -80; lat <= 80; lat += 4) {
      pts.push(tilt(latLngToVec(lng, lat)));
    }
    lines.push(pts);
  }
  return lines;
})();

const CITY_POINTS = CITIES.map((city, index) => ({
  pos: tilt(latLngToVec(city.lng, city.lat)),
  warm: city.v > 80,
  phase: (index * 0.271) % 1,
}));

function greatArcPoints(from: Vec3, to: Vec3, steps = 36): Vec3[] {
  const dot = Math.max(-1, Math.min(1, from.x * to.x + from.y * to.y + from.z * to.z));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega) || 1e-6;
  const out: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = Math.sin((1 - t) * omega) / sinOmega;
    const b = Math.sin(t * omega) / sinOmega;
    let x = from.x * a + to.x * b;
    let y = from.y * a + to.y * b;
    let z = from.z * a + to.z * b;
    const len = Math.hypot(x, y, z) || 1;
    x /= len;
    y /= len;
    z /= len;
    const lift = 1 + Math.sin(t * Math.PI) * 0.14;
    out.push(tilt({ x: x * lift, y: y * lift, z: z * lift }));
  }
  return out;
}

const ROUTE_LINES = ROUTES.map(([fromIdx, toIdx], index) => ({
  points: greatArcPoints(
    latLngToVec(CITIES[fromIdx].lng, CITIES[fromIdx].lat),
    latLngToVec(CITIES[toIdx].lng, CITIES[toIdx].lat),
  ),
  warm: index % 3 === 2,
  phase: (index * 0.23) % 1,
  speed: 0.14 + index * 0.018,
}));

interface LoginPlanetProps {
  className?: string;
  ready?: boolean;
}

export default function LoginPlanet({ className = '', ready = true }: LoginPlanetProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ready) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compact = window.matchMedia('(max-width: 767px)').matches;
    const targetFps = compact ? 30 : 60;
    const frameInterval = 1000 / targetFps;
    const maxDpr = compact ? 1.25 : 1.5;

    let width = 0;
    let height = 0;
    let radius = 0;
    let cx = 0;
    let cy = 0;
    let haloGradient: CanvasGradient | null = null;
    let sphereGradient: CanvasGradient | null = null;
    let raf = 0;
    let lastDraw = 0;
    let spin = 0;
    let disposed = false;

    const resize = () => {
      const w = Math.max(1, wrap.clientWidth);
      const h = Math.max(1, wrap.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = w;
      height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = w / 2;
      cy = h / 2;
      radius = Math.max(120, Math.min(w, h) * (compact ? 0.46 : 0.38));

      haloGradient = ctx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, radius * 1.75);
      haloGradient.addColorStop(0, 'rgba(249, 115, 22, 0.18)');
      haloGradient.addColorStop(0.55, 'rgba(249, 115, 22, 0.06)');
      haloGradient.addColorStop(1, 'rgba(249, 115, 22, 0)');

      sphereGradient = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.4,
        radius * 0.05,
        cx,
        cy,
        radius * 1.12,
      );
      sphereGradient.addColorStop(0, '#3a1d0d');
      sphereGradient.addColorStop(0.45, '#1d1009');
      sphereGradient.addColorStop(1, '#05070d');
    };

    const project = (x: number, y: number, z: number, focal: number) => {
      const scale = focal / Math.max(0.2, CAMERA_DISTANCE - z);
      return { x: cx + x * scale, y: cy - y * scale };
    };

    const draw = (timeSec: number) => {
      if (disposed) return;
      const focal = radius * CAMERA_FACTOR;
      const angle = reduced ? 0 : spin;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      ctx.clearRect(0, 0, width, height);

      if (haloGradient) {
        ctx.fillStyle = haloGradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.75, 0, Math.PI * 2);
        ctx.fill();
      }

      if (sphereGradient) {
        ctx.fillStyle = sphereGradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Latitude / longitude grid on the visible hemisphere
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.15)';
      ctx.lineWidth = 1;
      for (const line of GRID_LINES) {
        ctx.beginPath();
        let drawing = false;
        for (const p of line) {
          const x = p.x * cosA + p.z * sinA;
          const z = -p.x * sinA + p.z * cosA;
          if (z <= 0) {
            drawing = false;
            continue;
          }
          const proj = project(x, p.y, z, focal);
          if (drawing) ctx.lineTo(proj.x, proj.y);
          else {
            ctx.moveTo(proj.x, proj.y);
            drawing = true;
          }
        }
        ctx.stroke();
      }

      // Flight routes
      for (const route of ROUTE_LINES) {
        const routeColor = route.warm ? '253, 224, 138' : '249, 115, 22';
        ctx.strokeStyle = `rgba(${routeColor}, 0.3)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        let drawing = false;
        for (const p of route.points) {
          const x = p.x * cosA + p.z * sinA;
          const z = -p.x * sinA + p.z * cosA;
          if (z <= 0.02) {
            drawing = false;
            continue;
          }
          const proj = project(x, p.y, z, focal);
          if (drawing) ctx.lineTo(proj.x, proj.y);
          else {
            ctx.moveTo(proj.x, proj.y);
            drawing = true;
          }
        }
        ctx.stroke();

        const n = route.points.length;
        const headT = (timeSec * route.speed + route.phase) % 1;
        const headIdx = Math.min(n - 1, Math.floor(headT * (n - 1)));
        const hp = route.points[headIdx];
        const hx = hp.x * cosA + hp.z * sinA;
        const hz = -hp.x * sinA + hp.z * cosA;
        if (hz > 0.02) {
          const proj = project(hx, hp.y, hz, focal);
          ctx.fillStyle = route.warm ? 'rgba(254, 215, 170, 0.95)' : 'rgba(253, 186, 116, 0.95)';
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Land dots
      const dotBase = Math.max(1.1, Math.min(2.2, radius * 0.009));
      ctx.fillStyle = 'rgb(253, 186, 116)';
      for (const p of LAND_POINTS) {
        const x = p.x * cosA + p.z * sinA;
        const z = -p.x * sinA + p.z * cosA;
        if (z <= 0.01) continue;
        const proj = project(x, p.y, z, focal);
        const alpha = 0.14 + z * 0.72;
        const size = dotBase * (0.55 + z * 0.55);
        const warm = p.warm && z > 0.25;
        if (warm) ctx.fillStyle = 'rgb(254, 215, 170)';
        ctx.globalAlpha = alpha;
        ctx.fillRect(proj.x - size / 2, proj.y - size / 2, size, size);
        if (warm) ctx.fillStyle = 'rgb(253, 186, 116)';
      }
      ctx.globalAlpha = 1;

      // City markers with pulsing rings
      for (const city of CITY_POINTS) {
        const x = city.pos.x * cosA + city.pos.z * sinA;
        const z = -city.pos.x * sinA + city.pos.z * cosA;
        if (z <= 0.08) continue;
        const proj = project(x, city.pos.y, z, focal);
        const pulse = (timeSec * 0.35 + city.phase) % 1;
        ctx.globalAlpha = (1 - pulse) * 0.6;
        ctx.strokeStyle = city.warm ? 'rgb(254, 215, 170)' : 'rgb(253, 186, 116)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 2.2 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = city.warm ? 'rgb(255, 237, 213)' : 'rgb(254, 215, 170)';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Subtle atmosphere rim
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    };

    const tick = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (now - lastDraw < frameInterval) return;
      const dt = Math.min(0.05, (now - (lastDraw || now)) / 1000);
      lastDraw = now;
      spin += dt * 0.12;
      draw(now / 1000);
    };

    const start = () => {
      if (disposed || raf) return;
      lastDraw = 0;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    resize();
    draw(0);
    if (!reduced) start();
    document.addEventListener('visibilitychange', onVisibility);

    const ro = new ResizeObserver(() => {
      resize();
      if (!raf) draw(performance.now() / 1000);
    });
    ro.observe(wrap);

    return () => {
      disposed = true;
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ready]);

  return (
    <div
      ref={wrapRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
