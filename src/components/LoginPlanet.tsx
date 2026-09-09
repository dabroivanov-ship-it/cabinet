import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { getMobileDpr } from '@/hooks/useAnimationLoop';

const BG = '#10161f';
const COLORS = {
  deep: '#050b14',
  sea: '#12314f',
  land: '#4c9ada',
  landNight: '#16324e',
  city: '#ffb85c',
  coast: '#8fd0ff',
  grid: '#2b465e',
  air: '#49b3ff',
  accent: '#49b3ff',
  warn: '#ffb547',
} as const;

const RADIUS = 1;
const DEG = Math.PI / 180;
const TRAIL = 14;
const TRAIL_SPAN = 0.16;

type GeoFeature = {
  properties?: { name?: string };
  geometry?: { type: string; coordinates: unknown };
};

type LandPoly = {
  outer: number[][];
  holes: number[][][];
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
};

type City = { name: string; lng: number; lat: number; v: number };

const CITIES: City[] = [
  { name: 'Москва', lng: 37.6, lat: 55.8, v: 88 },
  { name: 'Лондон', lng: -0.1, lat: 51.5, v: 82 },
  { name: 'Париж', lng: 2.4, lat: 48.9, v: 70 },
  { name: 'Берлин', lng: 13.4, lat: 52.5, v: 64 },
  { name: 'Дубай', lng: 55.3, lat: 25.3, v: 76 },
  { name: 'Сингапур', lng: 103.8, lat: 1.3, v: 80 },
  { name: 'Токио', lng: 139.7, lat: 35.7, v: 86 },
  { name: 'Нью-Йорк', lng: -74, lat: 40.7, v: 90 },
  { name: 'Лос-Анджелес', lng: -118.2, lat: 34.1, v: 68 },
  { name: 'Сан-Паулу', lng: -46.6, lat: -23.6, v: 62 },
  { name: 'Сидней', lng: 151.2, lat: -33.9, v: 58 },
  { name: 'Стамбул', lng: 28.98, lat: 41.01, v: 60 },
  { name: 'Мумбаи', lng: 72.9, lat: 19.1, v: 66 },
  { name: 'Сеул', lng: 127, lat: 37.6, v: 72 },
  { name: 'Бангкок', lng: 100.5, lat: 13.8, v: 54 },
  { name: 'Гонконг', lng: 114.2, lat: 22.3, v: 74 },
  { name: 'Торонто', lng: -79.4, lat: 43.7, v: 56 },
];

const ROUTES: [string, string][] = [
  ['Москва', 'Лондон'],
  ['Дубай', 'Сингапур'],
  ['Токио', 'Нью-Йорк'],
  ['Париж', 'Нью-Йорк'],
  ['Сингапур', 'Сидней'],
  ['Лос-Анджелес', 'Токио'],
  ['Москва', 'Дубай'],
  ['Сеул', 'Берлин'],
  ['Гонконг', 'Лондон'],
  ['Сан-Паулу', 'Торонто'],
];

const CITY_BY_NAME = Object.fromEntries(CITIES.map((c) => [c.name, c]));

function latLngToVec(lng: number, lat: number, r = RADIUS): Vector3 {
  return new Vector3(
    r * Math.cos(lat * DEG) * Math.cos(lng * DEG),
    r * Math.sin(lat * DEG),
    -r * Math.cos(lat * DEG) * Math.sin(lng * DEG),
  );
}

function greatArc(from: [number, number], to: [number, number], steps = 72, lift = 0.58): Vector3[] {
  const toCart = ([lng, lat]: [number, number]) => {
    const x = Math.cos(lat * DEG) * Math.cos(lng * DEG);
    const y = Math.sin(lat * DEG);
    const z = Math.cos(lat * DEG) * Math.sin(lng * DEG);
    return [x, y, z] as const;
  };
  const a = toCart(from);
  const b = toCart(to);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const sin = Math.sin(omega) || 1e-6;
  const out: Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s0 = Math.sin((1 - t) * omega) / sin;
    const s1 = Math.sin(t * omega) / sin;
    let x = a[0] * s0 + b[0] * s1;
    let y = a[1] * s0 + b[1] * s1;
    let z = a[2] * s0 + b[2] * s1;
    const len = Math.hypot(x, y, z) || 1;
    const amp = 1 + Math.sin(t * Math.PI) * lift * Math.sqrt(omega / Math.PI);
    out.push(new Vector3((x / len) * amp, (y / len) * amp, -(z / len) * amp));
  }
  return out;
}

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInLandPoly(lng: number, lat: number, poly: LandPoly): boolean {
  if (lng < poly.minLng || lng > poly.maxLng || lat < poly.minLat || lat > poly.maxLat) return false;
  if (!pointInRing(lng, lat, poly.outer)) return false;
  return !poly.holes.some((hole) => pointInRing(lng, lat, hole));
}

function pushPolygon(coords: number[][][], out: LandPoly[]) {
  const outer = coords[0];
  if (!outer || outer.length < 3) return;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of outer) {
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }
  if (maxLat < -55) return;
  out.push({ outer, holes: coords.slice(1), minLng, maxLng, minLat, maxLat });
}

function extractLand(features: GeoFeature[]): LandPoly[] {
  const out: LandPoly[] = [];
  for (const f of features) {
    if ((f.properties?.name || '').toLowerCase().includes('antarctica')) continue;
    const g = f.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') pushPolygon(g.coordinates as number[][][], out);
    else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates as number[][][][]) pushPolygon(poly, out);
    }
  }
  return out;
}

function sampleLandPoints(polys: LandPoly[], step: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let lat = -72; lat <= 83; lat += step) {
    const cols = Math.max(1, Math.round(360 / (step / Math.max(0.2, Math.cos(lat * DEG)))));
    for (let i = 0; i < cols; i++) {
      const lng = -180 + (i * 360) / cols;
      if (polys.some((p) => pointInLandPoly(lng, lat, p))) pts.push([lng, lat]);
    }
  }
  return pts;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.3, 'rgba(255,255,255,.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

function makeRingTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(32, 32, 29, 0, Math.PI * 2);
  ctx.stroke();
  return new CanvasTexture(c);
}

const SEA_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vW = normalize(mat3(modelMatrix) * normal);
    vec4 mv = modelViewMatrix * vec4(position,1.); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const SEA_FRAG = /* glsl */ `
  uniform vec3 uDeep, uSea, uSun; uniform float uNight;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float day = smoothstep(-0.18, 0.32, dot(vW, uSun));
    float fres = pow(1.0 - max(dot(vN, vV), 0.0), 2.6);
    vec3 c = mix(uDeep * uNight, mix(uDeep, uSea, 0.55), day);
    c += uSea * fres * (0.25 + day * 0.5);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const AIR_FRAG = /* glsl */ `
  uniform vec3 uCol; uniform vec3 uSun; uniform float uA;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float rim = pow(max(1.0 - abs(dot(vN, vV)), 0.0), 5.5);
    float lit = smoothstep(-0.55, 0.45, dot(vW, uSun));
    gl_FragColor = vec4(uCol, rim * (0.22 + lit * 0.78) * uA);
  }
`;

const LAND_VERT = /* glsl */ `
  uniform float uSize; uniform vec3 uSun;
  attribute float aCity;
  varying float vFace; varying float vDay; varying float vCity;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFace = smoothstep(-0.12, 0.5, normalize(mat3(modelViewMatrix) * position).z);
    vDay  = smoothstep(-0.14, 0.3, dot(normalize(mat3(modelMatrix) * position), uSun));
    vCity = aCity;
    gl_PointSize = uSize * (2.6 / -mv.z) * (1.0 + aCity * (1.0 - vDay) * 0.5);
    gl_Position = projectionMatrix * mv;
  }
`;

const LAND_FRAG = /* glsl */ `
  uniform vec3 uDay, uDark, uCity;
  varying float vFace; varying float vDay; varying float vCity;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float night = 1.0 - vDay;
    vec3 c = mix(uDark, uDay, vDay);
    float glow = vCity * night;
    c = mix(c, uCity, glow * 0.9);
    float a = (1.0 - d * 1.25) * vFace * (0.55 + vDay * 0.45 + glow * 0.6);
    gl_FragColor = vec4(c, a);
  }
`;

const COAST_VERT = /* glsl */ `
  uniform vec3 uSun; varying float vFace; varying float vDay;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFace = smoothstep(-0.05, 0.42, normalize(mat3(modelViewMatrix) * position).z);
    vDay  = smoothstep(-0.2, 0.35, dot(normalize(mat3(modelMatrix) * position), uSun));
    gl_Position = projectionMatrix * mv;
  }
`;

const COAST_FRAG = /* glsl */ `
  uniform vec3 uCol; uniform float uA; varying float vFace; varying float vDay;
  void main(){ gl_FragColor = vec4(uCol, vFace * (0.3 + vDay * 0.7) * uA); }
`;

interface LoginPlanetProps {
  className?: string;
  ready?: boolean;
}

function cameraDistance(width: number, height: number): number {
  const short = Math.max(1, Math.min(width, height));
  const fill = short < 320 ? 0.78 : 0.54;
  const fovTan = Math.tan((32 * Math.PI) / 180 / 2);
  return 1.08 / (fovTan * fill);
}

export default function LoginPlanet({ className = '', ready = true }: LoginPlanetProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !ready) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compact = wrap.clientHeight < 320;
    const isPanel = !compact;
    let disposed = false;
    let raf = 0;
    let renderer: WebGLRenderer | null = null;
    let cleanupScene: (() => void) | null = null;

    const showFallback = () => {
      if (fallbackRef.current) fallbackRef.current.hidden = false;
      if (renderer) renderer.domElement.style.visibility = 'hidden';
    };

    const boot = async () => {
      let features: GeoFeature[] = [];
      try {
        const res = await fetch('/globe/countries.geojson');
        const json = await res.json();
        features = (json.features || []) as GeoFeature[];
      } catch {
        features = [];
      }
      if (disposed) return;

      try {
        renderer = new WebGLRenderer({
          antialias: isPanel,
          alpha: true,
          powerPreference: compact ? 'low-power' : 'high-performance',
        });
      } catch {
        showFallback();
        return;
      }

      const canvas = renderer.domElement;
      canvas.style.cssText = compact
        ? 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'
        : 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab';
      wrap.appendChild(canvas);

      const scene = new Scene();
      const camera = new PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, cameraDistance(wrap.clientWidth || 1, wrap.clientHeight || 1));

      const world = new Group();
      world.rotation.x = 0.32;
      scene.add(world);

      const sun = new Vector3(1, 0.22, 0.45).normalize();

      const seaMat = new ShaderMaterial({
        uniforms: {
          uDeep: { value: new Color(COLORS.deep) },
          uSea: { value: new Color(COLORS.sea) },
          uSun: { value: sun },
          uNight: { value: 0.26 },
        },
        vertexShader: SEA_VERT,
        fragmentShader: SEA_FRAG,
      });
      world.add(new Mesh(new SphereGeometry(RADIUS * 0.995, compact ? 48 : 72, compact ? 32 : 48), seaMat));

      const airMat = new ShaderMaterial({
        uniforms: {
          uCol: { value: new Color(COLORS.air) },
          uSun: { value: sun },
          uA: { value: 1 },
        },
        vertexShader: SEA_VERT,
        fragmentShader: AIR_FRAG,
        side: BackSide,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      world.add(new Mesh(new SphereGeometry(RADIUS * 1.035, compact ? 32 : 48, compact ? 24 : 32), airMat));

      const polys = extractLand(features);
      const landPts = sampleLandPoints(polys, compact ? 2.6 : 2.0);
      const pos = new Float32Array(landPts.length * 3);
      const cityAttr = new Float32Array(landPts.length);
      landPts.forEach(([lng, lat], i) => {
        latLngToVec(lng, lat, RADIUS * 1.002).toArray(pos, i * 3);
        const noise = Math.abs(Math.sin(lng * 12.9898 + lat * 78.233) * 43758.5453) % 1;
        cityAttr[i] = noise < 0.34 * (1 - Math.min(1, Math.abs(lat) / 72) * 0.75) ? 1 : 0;
      });
      const landGeo = new BufferGeometry();
      landGeo.setAttribute('position', new BufferAttribute(pos, 3));
      landGeo.setAttribute('aCity', new BufferAttribute(cityAttr, 1));
      const landMat = new ShaderMaterial({
        uniforms: {
          uDay: { value: new Color(COLORS.land) },
          uDark: { value: new Color(COLORS.landNight) },
          uCity: { value: new Color(COLORS.city) },
          uSun: { value: sun },
          uSize: { value: (compact ? 1.8 : 2.2) * Math.min(getMobileDpr(), compact ? 1.25 : 1.5) },
        },
        vertexShader: LAND_VERT,
        fragmentShader: LAND_FRAG,
        transparent: true,
        depthWrite: false,
      });
      world.add(new Points(landGeo, landMat));

      const coastPos: number[] = [];
      for (const poly of polys) {
        const ring = poly.outer;
        for (let i = 1; i < ring.length; i++) {
          if (Math.abs(ring[i][0] - ring[i - 1][0]) > 170) continue;
          const a = latLngToVec(ring[i - 1][0], ring[i - 1][1], RADIUS * 1.006);
          const b = latLngToVec(ring[i][0], ring[i][1], RADIUS * 1.006);
          coastPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
      const coastGeo = new BufferGeometry();
      coastGeo.setAttribute('position', new BufferAttribute(new Float32Array(coastPos), 3));
      const coastMat = new ShaderMaterial({
        uniforms: {
          uCol: { value: new Color(COLORS.coast) },
          uSun: { value: sun },
          uA: { value: 0.9 },
        },
        vertexShader: COAST_VERT,
        fragmentShader: COAST_FRAG,
        transparent: true,
        depthWrite: false,
      });
      world.add(new LineSegments(coastGeo, coastMat));

      const gridPos: number[] = [];
      const pushSeg = (a: Vector3, b: Vector3) => gridPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      for (let lat = -60; lat <= 60; lat += 30) {
        for (let i = 0; i < 120; i++) {
          pushSeg(
            latLngToVec(i * 3 - 180, lat, RADIUS * 1.003),
            latLngToVec((i + 1) * 3 - 180, lat, RADIUS * 1.003),
          );
        }
      }
      for (let lng = -180; lng < 180; lng += 30) {
        for (let i = 0; i < 60; i++) {
          pushSeg(
            latLngToVec(lng, i * 3 - 90, RADIUS * 1.003),
            latLngToVec(lng, (i + 1) * 3 - 90, RADIUS * 1.003),
          );
        }
      }
      const gridGeo = new BufferGeometry();
      gridGeo.setAttribute('position', new BufferAttribute(new Float32Array(gridPos), 3));
      world.add(
        new LineSegments(
          gridGeo,
          new LineBasicMaterial({
            color: COLORS.grid,
            transparent: true,
            opacity: 0.1,
            depthWrite: false,
          }),
        ),
      );

      const orbit = new Group();
      orbit.rotation.set(1.16, 0, 0.34);
      scene.add(orbit);
      const orbitPts: number[] = [];
      for (let i = 0; i <= 240; i++) {
        const a = (i / 240) * Math.PI * 2;
        orbitPts.push(Math.cos(a) * RADIUS * 1.42, 0, Math.sin(a) * RADIUS * 1.42);
      }
      const orbitGeo = new BufferGeometry();
      orbitGeo.setAttribute('position', new BufferAttribute(new Float32Array(orbitPts), 3));
      orbit.add(
        new LineLoop(
          orbitGeo,
          new LineBasicMaterial({
            color: COLORS.accent,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          }),
        ),
      );
      const satObjs = [0, 0.38, 0.71].map((phase, i) => {
        const mesh = new Mesh(
          new SphereGeometry(0.016, 10, 8),
          new MeshBasicMaterial({ color: COLORS.accent, transparent: true, opacity: 0.95 }),
        );
        orbit.add(mesh);
        return { mesh, phase, speed: 0.06 + i * 0.017 };
      });

      const routesGroup = new Group();
      world.add(routesGroup);
      type RouteAnim = { head: Line; curve: Vector3[]; phase: number; speed: number };
      const routeAnims: RouteAnim[] = [];
      const visibleRoutes = compact ? ROUTES.slice(0, 5) : ROUTES;
      visibleRoutes.forEach(([fromName, toName], i) => {
        const from = CITY_BY_NAME[fromName];
        const to = CITY_BY_NAME[toName];
        if (!from || !to) return;
        const curve = greatArc([from.lng, from.lat], [to.lng, to.lat], 72, 0.58);
        const color = i % 4 === 3 ? COLORS.warn : COLORS.accent;
        routesGroup.add(
          new Line(
            new BufferGeometry().setFromPoints(curve),
            new LineBasicMaterial({ color, transparent: true, opacity: 0.34, depthWrite: false }),
          ),
        );
        const headGeo = new BufferGeometry();
        headGeo.setAttribute('position', new BufferAttribute(new Float32Array(TRAIL * 3), 3));
        const head = new Line(
          headGeo,
          new LineBasicMaterial({
            color,
            transparent: true,
            opacity: 0.95,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        );
        routesGroup.add(head);
        routeAnims.push({ head, curve, phase: (i * 0.173) % 1, speed: 0.16 + (i % 5) * 0.012 });
      });

      const glowTex = makeGlowTexture();
      const ringTex = makeRingTexture();
      const markers = CITIES.map((city, i) => {
        const p = latLngToVec(city.lng, city.lat, RADIUS * 1.012);
        const color = city.v > 80 ? COLORS.warn : COLORS.accent;
        const glow = new Sprite(
          new SpriteMaterial({
            map: glowTex,
            color,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
          }),
        );
        glow.position.copy(p);
        glow.scale.setScalar(0.07 + (city.v / 100) * 0.05);
        world.add(glow);
        const ring = new Sprite(
          new SpriteMaterial({
            map: ringTex,
            color,
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
            blending: AdditiveBlending,
          }),
        );
        ring.position.copy(p);
        world.add(ring);
        return { ring, phase: (i * 0.29) % 1, base: 0.06 + (city.v / 100) * 0.06 };
      });

      let dragging: { x: number; y: number } | null = null;
      let spinVel = 0;
      const onDown = (e: PointerEvent) => {
        dragging = { x: e.clientX, y: e.clientY };
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = (e.clientX - dragging.x) * 0.006;
        const dy = (e.clientY - dragging.y) * 0.005;
        world.rotation.y += dx;
        world.rotation.x = Math.max(-1.1, Math.min(1.1, world.rotation.x + dy));
        spinVel = dx * 0.35;
        dragging = { x: e.clientX, y: e.clientY };
      };
      const onUp = () => {
        dragging = null;
        canvas.style.cursor = 'grab';
      };
      if (isPanel) {
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
      } else {
        canvas.style.pointerEvents = 'none';
      }

      const resize = () => {
        if (!renderer || disposed) return;
        const w = Math.max(1, wrap.clientWidth);
        const h = Math.max(1, wrap.clientHeight);
        renderer.setPixelRatio(Math.min(getMobileDpr(), compact ? 1.25 : 1.5));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = cameraDistance(w, h);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);
      resize();

      let running = true;
      const t0 = performance.now();
      const tick = (now: number) => {
        if (disposed || !renderer || !running) return;
        raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        const t = (now - t0) / 1000;
        if (!dragging) {
          world.rotation.y += (reduced ? 0 : 0.03) * 0.016 + spinVel;
          spinVel *= 0.94;
        }
        const sunT = reduced ? 0.6 : t * ((Math.PI * 2) / 90);
        sun.set(Math.cos(sunT), 0.22, Math.sin(sunT)).normalize();

        routeAnims.forEach((rt) => {
          const n = rt.curve.length;
          const headT = (t * rt.speed + rt.phase) % 1;
          const attr = rt.head.geometry.getAttribute('position') as BufferAttribute;
          for (let i = 0; i < TRAIL; i++) {
            const f = Math.max(0, headT - i * (TRAIL_SPAN / TRAIL)) * (n - 1);
            const k = Math.min(n - 2, f | 0);
            const u = f - k;
            const a = rt.curve[k];
            const b = rt.curve[k + 1];
            attr.setXYZ(i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u);
          }
          attr.needsUpdate = true;
          (rt.head.material as LineBasicMaterial).opacity =
            0.95 * Math.min(1, Math.sin(headT * Math.PI) * 2.4);
        });

        markers.forEach((m) => {
          const p = (t * 0.5 + m.phase) % 1;
          m.ring.scale.setScalar(m.base * (1 + p * 3.2));
          (m.ring.material as SpriteMaterial).opacity = (1 - p) * 0.55;
        });

        satObjs.forEach((s) => {
          const a = ((t * s.speed + s.phase) % 1) * Math.PI * 2;
          s.mesh.position.set(Math.cos(a) * RADIUS * 1.42, 0, Math.sin(a) * RADIUS * 1.42);
        });

        renderer.setClearColor(new Color(BG), 0);
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      cleanupScene = () => {
        running = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        seaMat.dispose();
        airMat.dispose();
        landMat.dispose();
        landGeo.dispose();
        coastMat.dispose();
        coastGeo.dispose();
        gridGeo.dispose();
        glowTex.dispose();
        ringTex.dispose();
        renderer?.dispose();
        if (canvas.parentElement === wrap) wrap.removeChild(canvas);
      };

      if (disposed) {
        cleanupScene();
        cleanupScene = null;
      }
    };

    void boot().catch(() => showFallback());

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanupScene?.();
    };
  }, [ready]);

  return (
    <div ref={wrapRef} className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      <img
        ref={fallbackRef}
        src="/globe/ton-fallback.webp"
        alt=""
        hidden
        className="absolute inset-0 h-full w-full object-contain opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 z-10 hidden lg:block">
        <i className="absolute left-2 top-2 h-5 w-5 border-l border-t border-[#49b3ff]/50" />
        <i className="absolute right-2 top-2 h-5 w-5 border-r border-t border-[#49b3ff]/50" />
        <i className="absolute bottom-2 left-2 h-5 w-5 border-b border-l border-[#49b3ff]/50" />
        <i className="absolute bottom-2 right-2 h-5 w-5 border-b border-r border-[#49b3ff]/50" />
      </div>
    </div>
  );
}
