import { useEffect, useRef } from 'react';
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';
import ThreeGlobe from 'three-globe';
import { getMobileDpr } from '@/hooks/useAnimationLoop';

/** Cap pixel ratio — decorative globe doesn't need full retina cost */
function globeDpr(): number {
  return Math.min(getMobileDpr(), 1.25);
}

/** Visual config mirrored from ton.org globe defaults */
const TON = {
  backgroundColor: '#10161f',
  globeColor: '#071127',
  globeEmissive: '#030713',
  globeOpacity: 0.12,
  atmosphereColor: '#90a6bb',
  atmosphereAltitude: 0.15,
  continentAreaColor: '#4a5d78',
  continentAreaOpacity: 0.72,
  continentAreaAltitude: 0.007,
  continentPerimeterColor: '#c5d6e8',
  continentPerimeterOpacity: 0.85,
  continentPerimeterAltitude: 0.01,
  oceanGlowColor: '#6aa8d7',
  oceanGlowRimOpacity: 0.25,
  oceanGlowRimPower: 1.55,
  oceanGlowCenterPower: 0.4,
  oceanGlowRadius: 1.006,
  plasmaGlowColor: '#67d8ff',
  plasmaGlowHotColor: '#f1fbff',
  plasmaGlowOpacity: 0.68,
  plasmaGlowArcCenter: 2.28,
  plasmaGlowArcSpan: 0.62,
  plasmaGlowWidth: 0.48,
  plasmaGlowRimPower: 2.05,
  plasmaGlowRadius: 1.026,
  plasmaGlowNoise: 0.32,
  plasmaGlowSpeed: 0.85,
  rotationSpeed: 0.16,
  globeRotationX: 0.44,
  globeRotationY: -0.29,
  globeRotationZ: 0.06,
  cameraDistance: 430,
  cameraFov: 44,
  ambientIntensity: 0.74,
  keyLightColor: '#9bdcff',
  keyLightIntensity: 1.8,
  rimLightColor: '#ff6db8',
  rimLightIntensity: 0.7,
  arcColor: '#ff8a3d',
  arcColorFlash: '#ffb347',
  pointColor: '#ffd4a8',
} as const;

const OCEAN_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform vec3 glowColor;
  uniform float glowOpacity;
  uniform float rimOpacity;
  uniform float rimPower;
  uniform float centerPower;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  void main() {
    float facing = clamp(dot(normalize(vWorldNormal), normalize(vViewDirection)), 0.0, 1.0);
    float centerGlow = pow(facing, centerPower) * glowOpacity;
    float rimGlow = pow(1.0 - facing, rimPower) * rimOpacity;
    gl_FragColor = vec4(glowColor, centerGlow + rimGlow);
  }
`;

const PLASMA_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewNormal;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const PLASMA_FRAG = /* glsl */ `
  uniform vec3 glowColor;
  uniform vec3 hotColor;
  uniform float glowOpacity;
  uniform float arcCenter;
  uniform float arcSpan;
  uniform float glowWidth;
  uniform float rimPower;
  uniform float noiseAmount;
  uniform float flowSpeed;
  uniform float time;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewNormal;

  float angleDistance(float a, float b) {
    return abs(atan(sin(a - b), cos(a - b)));
  }

  void main() {
    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    float facing = clamp(dot(normalize(vWorldNormal), viewDirection), 0.0, 1.0);
    float horizon = 1.0 - facing;
    float rimBand = smoothstep(1.0 - glowWidth, 1.0, horizon);
    float rimCore = smoothstep(1.0 - glowWidth * 0.38, 1.0, horizon);
    float screenAngle = atan(vViewNormal.y, vViewNormal.x);
    float arcDistance = angleDistance(screenAngle, arcCenter);
    float arcMask = 1.0 - smoothstep(arcSpan * 0.5, arcSpan + 0.66, arcDistance);
    float upperBias = smoothstep(-0.42, 0.28, vViewNormal.y);
    float leftBias = 1.0 - smoothstep(0.38, 0.92, vViewNormal.x);
    float waveA = sin(screenAngle * 28.0 + time * flowSpeed * 2.1);
    float waveB = sin(vViewNormal.y * 34.0 - time * flowSpeed * 3.7);
    float plasma = 1.0 + (waveA * waveB) * noiseAmount;
    float filament = pow(max(0.0, sin((screenAngle - arcCenter) * 18.0 - time * flowSpeed * 4.2)), 5.0) * noiseAmount;
    float alpha = glowOpacity * rimBand * arcMask * upperBias * leftBias * plasma;
    alpha += glowOpacity * filament * arcMask * upperBias * leftBias * rimCore;
    alpha = clamp(alpha, 0.0, 1.0);
    vec3 color = mix(glowColor, hotColor, clamp(filament + rimCore * 0.36, 0.0, 0.75));
    gl_FragColor = vec4(color, alpha);
  }
`;

type GeoFeature = {
  type: string;
  properties?: { name?: string };
  geometry?: { type: string; coordinates: unknown };
};

type NodePoint = {
  lat: number;
  lng: number;
  size: number;
};

type ArcLink = {
  id: number;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  opacity: number;
  altitude: number;
};

type LandPoly = {
  outer: number[][];
  holes: number[][][];
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
  weight: number;
};

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInLandPoly(lng: number, lat: number, poly: LandPoly): boolean {
  if (!pointInRing(lng, lat, poly.outer)) return false;
  for (const hole of poly.holes) {
    if (pointInRing(lng, lat, hole)) return false;
  }
  return true;
}

function pushPolygonRings(coords: number[][][], out: LandPoly[]) {
  const outer = coords[0];
  if (!outer || outer.length < 3) return;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of outer) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  // Skip Antarctica / far south
  if (maxLat < -55) return;
  const weight = Math.max(0.0001, (maxLng - minLng) * (maxLat - minLat));
  out.push({
    outer,
    holes: coords.slice(1),
    minLng,
    maxLng,
    minLat,
    maxLat,
    weight,
  });
}

function extractLandPolys(features: GeoFeature[]): LandPoly[] {
  const out: LandPoly[] = [];
  for (const f of features) {
    const name = (f.properties?.name || '').toLowerCase();
    if (name.includes('antarctica')) continue;
    const g = f.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') {
      pushPolygonRings(g.coordinates as number[][][], out);
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates as number[][][][]) {
        pushPolygonRings(poly, out);
      }
    }
  }
  return out;
}

function sampleLandPoints(features: GeoFeature[], count: number): NodePoint[] {
  const polys = extractLandPolys(features);
  if (!polys.length) return [];
  const totalWeight = polys.reduce((s, p) => s + p.weight, 0);
  const pts: NodePoint[] = [];
  let guard = 0;
  while (pts.length < count && guard < count * 80) {
    guard += 1;
    let r = Math.random() * totalWeight;
    let poly = polys[0];
    for (const p of polys) {
      r -= p.weight;
      if (r <= 0) {
        poly = p;
        break;
      }
    }
    const lng = poly.minLng + Math.random() * (poly.maxLng - poly.minLng);
    const lat = poly.minLat + Math.random() * (poly.maxLat - poly.minLat);
    if (lat < -55) continue;
    if (!pointInLandPoly(lng, lat, poly)) continue;
    pts.push({ lat, lng, size: 0.16 + (pts.length % 5) * 0.028 });
  }
  return pts;
}

function haversineKm(a: NodePoint, b: NodePoint): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

type CityPoint = NodePoint & { name: string };

type GlobeLabel = {
  lat: number;
  lng: number;
  text: string;
};

const WORLD_CITIES: CityPoint[] = [
  { name: 'Москва', lat: 55.7558, lng: 37.6173, size: 0.2 },
  { name: 'Лондон', lat: 51.5074, lng: -0.1278, size: 0.18 },
  { name: 'Париж', lat: 48.8566, lng: 2.3522, size: 0.18 },
  { name: 'Берлин', lat: 52.52, lng: 13.405, size: 0.17 },
  { name: 'Дубай', lat: 25.2048, lng: 55.2708, size: 0.17 },
  { name: 'Сингапур', lat: 1.3521, lng: 103.8198, size: 0.16 },
  { name: 'Токио', lat: 35.6762, lng: 139.6503, size: 0.18 },
  { name: 'Нью-Йорк', lat: 40.7128, lng: -74.006, size: 0.19 },
  { name: 'Sao Paulo', lat: -23.5505, lng: -46.6333, size: 0.17 },
  { name: 'Сидней', lat: -33.8688, lng: 151.2093, size: 0.17 },
  { name: 'Стамбул', lat: 41.0082, lng: 28.9784, size: 0.17 },
  { name: 'Алматы', lat: 43.222, lng: 76.8512, size: 0.16 },
  { name: 'Мумбаи', lat: 19.076, lng: 72.8777, size: 0.17 },
  { name: 'Торонто', lat: 43.6532, lng: -79.3832, size: 0.16 },
  { name: 'Сеул', lat: 37.5665, lng: 126.978, size: 0.17 },
  { name: 'Бангкок', lat: 13.7563, lng: 100.5018, size: 0.16 },
  { name: 'Гонконг', lat: 22.3193, lng: 114.1694, size: 0.16 },
  { name: 'Лос-Анджелес', lat: 34.0522, lng: -118.2437, size: 0.17 },
  { name: 'Мадрид', lat: 40.4168, lng: -3.7038, size: 0.16 },
  { name: 'Рим', lat: 41.9028, lng: 12.4964, size: 0.16 },
];

function pickTravelPair(points: NodePoint[]): { from: NodePoint; to: NodePoint } | null {
  if (points.length < 2) return null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const from = points[Math.floor(Math.random() * points.length)];
    const to = points[Math.floor(Math.random() * points.length)];
    if (from === to) continue;
    const dist = haversineKm(from, to);
    if (dist > 800 && dist < 12000) return { from, to };
  }
  const from = points[Math.floor(Math.random() * points.length)];
  let to = points[Math.floor(Math.random() * points.length)];
  if (to === from) to = points[(points.indexOf(from) + 1) % points.length];
  return { from, to };
}

function pickCityPair(cities: CityPoint[]): { from: CityPoint; to: CityPoint } | null {
  if (cities.length < 2) return null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const from = cities[Math.floor(Math.random() * cities.length)];
    const to = cities[Math.floor(Math.random() * cities.length)];
    if (from === to) continue;
    const dist = haversineKm(from, to);
    if (dist > 800 && dist < 12000) return { from, to };
  }
  const from = cities[Math.floor(Math.random() * cities.length)];
  let to = cities[Math.floor(Math.random() * cities.length)];
  if (to === from) to = cities[(cities.indexOf(from) + 1) % cities.length];
  return { from, to };
}

interface LoginPlanetProps {
  className?: string;
  ready?: boolean;
  variant?: 'panel' | 'backdrop';
}

export default function LoginPlanet({
  className = '',
  ready = true,
  variant = 'panel',
}: LoginPlanetProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);
  // Mobile backdrop: skip WebGL entirely — static image is enough behind the form
  const staticOnly = variant === 'backdrop';

  useEffect(() => {
    if (staticOnly) {
      const img = fallbackRef.current;
      if (img) img.hidden = false;
      return;
    }

    const wrap = wrapRef.current;
    if (!wrap || !ready) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isPanel = variant === 'panel';
    let disposed = false;
    let raf = 0;
    let renderer: WebGLRenderer | null = null;
    let cleanupScene: (() => void) | null = null;

    const showFallback = () => {
      const img = fallbackRef.current;
      if (img) img.hidden = false;
      if (renderer) {
        renderer.domElement.style.visibility = 'hidden';
      }
    };

    const boot = async () => {
      let countries: GeoFeature[] = [];
      try {
        const res = await fetch('/globe/countries.geojson');
        const json = await res.json();
        countries = (json.features || []) as GeoFeature[];
      } catch {
        countries = [];
      }
      if (disposed) return;

      const w = wrap.clientWidth || 1;
      const h = wrap.clientHeight || 1;
      const dpr = globeDpr();

      try {
        renderer = new WebGLRenderer({
          antialias: false,
          alpha: true,
          powerPreference: isPanel ? 'high-performance' : 'low-power',
        });
      } catch {
        showFallback();
        return;
      }

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      renderer.setClearColor(new Color(TON.backgroundColor), 1);
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      // Decorative only — clicks must not zoom / drag the camera
      renderer.domElement.style.pointerEvents = 'none';
      wrap.appendChild(renderer.domElement);

      const scene = new Scene();
      const camera = new PerspectiveCamera(TON.cameraFov, w / h, 0.1, 2000);
      camera.position.z = TON.cameraDistance;

      const ambient = new AmbientLight('#ffffff', TON.ambientIntensity);
      const key = new DirectionalLight(TON.keyLightColor, TON.keyLightIntensity);
      key.position.set(-1.4, 1.1, 0);
      const rim = new DirectionalLight(TON.rimLightColor, TON.rimLightIntensity);
      rim.position.set(1.6, -0.6, -1.2);
      scene.add(ambient, key, rim);

      const axis = new Group();
      axis.rotation.set(TON.globeRotationX, TON.globeRotationY, TON.globeRotationZ);
      scene.add(axis);

      const points = isPanel ? WORLD_CITIES : sampleLandPoints(countries as GeoFeature[], 28);
      let flashTimer = 0;
      let beamId = 0;

      const setCityLabels = (labels: GlobeLabel[]) => {
        globe
          .labelsData(labels)
          .labelLat('lat')
          .labelLng('lng')
          .labelText('text')
          .labelSize(1.35)
          .labelDotRadius(0.28)
          .labelColor(() => 'rgba(255, 220, 180, 0.95)')
          .labelResolution(3)
          .labelsTransitionDuration(650);
      };

      const globe = new ThreeGlobe({ waitForGlobeReady: true, animateIn: false })
        .showGlobe(true)
        .showAtmosphere(true)
        .atmosphereColor(TON.atmosphereColor)
        .atmosphereAltitude(TON.atmosphereAltitude)
        .showGraticules(false)
        .globeCurvatureResolution(8)
        .polygonsData(countries)
        .polygonCapColor(() => {
          const c = new Color(TON.continentAreaColor);
          return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${TON.continentAreaOpacity})`;
        })
        .polygonSideColor(() => 'rgba(0,0,0,0)')
        .polygonStrokeColor(() => {
          const c = new Color(TON.continentPerimeterColor);
          return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${TON.continentPerimeterOpacity})`;
        })
        .polygonAltitude(() => TON.continentAreaAltitude)
        .polygonsTransitionDuration(0)
        .pointsData(points)
        .pointLat('lat')
        .pointLng('lng')
        .pointColor(() => TON.pointColor)
        .pointAltitude(0.01)
        .pointRadius((d: NodePoint) => d.size)
        .pointsMerge(true)
        .pointsTransitionDuration(0)
        .arcsData([])
        .arcStartLat('startLat')
        .arcStartLng('startLng')
        .arcEndLat('endLat')
        .arcEndLng('endLng')
        .arcColor(() => TON.arcColorFlash)
        .arcAltitude('altitude')
        .arcStroke(0.52)
        .arcDashLength(0.3)
        .arcDashGap(1.35)
        .arcDashInitialGap(1)
        .arcDashAnimateTime(2200)
        .arcsTransitionDuration(0)
        .ringsData([])
        .ringLat('lat')
        .ringLng('lng')
        .ringColor(() => (t: number) => `rgba(255, 179, 71, ${Math.max(0, 0.65 * (1 - t))})`)
        .ringMaxRadius(2.4)
        .ringPropagationSpeed(2.2)
        .ringRepeatPeriod(0);

      let arrivalTimer = 0;

      const clearBeam = () => {
        globe.arcsData([]);
        globe.ringsData([]);
        if (isPanel) setCityLabels([]);
      };

      const startTravelBeam = () => {
        if (disposed || reduced || points.length < 2) return;
        window.clearTimeout(arrivalTimer);
        clearBeam();

        const pair = isPanel
          ? pickCityPair(points as CityPoint[])
          : pickTravelPair(points);
        if (!pair) return;

        beamId += 1;
        const dist = haversineKm(pair.from, pair.to);
        const travelMs = 1800 + Math.min(900, dist / 8);
        const altitude = 0.14 + Math.min(0.3, dist / 38000);

        const beam: ArcLink = {
          id: beamId,
          startLat: pair.from.lat,
          startLng: pair.from.lng,
          endLat: pair.to.lat,
          endLng: pair.to.lng,
          opacity: 1,
          altitude,
        };

        globe
          .arcDashLength(0.28)
          .arcDashGap(1.5)
          .arcDashInitialGap(1)
          .arcDashAnimateTime(travelMs);

        if (isPanel) {
          const fromName = (pair.from as CityPoint).name;
          setCityLabels([{ lat: pair.from.lat, lng: pair.from.lng, text: fromName }]);
        }

        globe.ringsData([{ lat: pair.from.lat, lng: pair.from.lng }]);
        globe.arcsData([beam]);

        arrivalTimer = window.setTimeout(() => {
          if (disposed) return;
          globe.ringsData([{ lat: pair.to.lat, lng: pair.to.lng }]);
          if (isPanel) {
            const fromName = (pair.from as CityPoint).name;
            const toName = (pair.to as CityPoint).name;
            setCityLabels([
              { lat: pair.from.lat, lng: pair.from.lng, text: fromName },
              { lat: pair.to.lat, lng: pair.to.lng, text: toName },
            ]);
          }
        }, Math.max(400, travelMs * 0.88));

        flashTimer = window.setTimeout(() => {
          if (disposed) return;
          clearBeam();
          flashTimer = window.setTimeout(startTravelBeam, 1600 + Math.random() * 1400);
        }, travelMs + 480);
      };

      if (!reduced) {
        flashTimer = window.setTimeout(startTravelBeam, 1200 + Math.random() * 900);
      }

      const mat = globe.globeMaterial();
      mat.color.set(TON.globeColor);
      mat.emissive.set(TON.globeEmissive);
      mat.shininess = 0;
      mat.transparent = true;
      mat.opacity = TON.globeOpacity;
      mat.map = null;

      axis.add(globe);

      const globeRadius = globe.getGlobeRadius?.() ?? 100;

      const oceanMat = new ShaderMaterial({
        vertexShader: OCEAN_VERT,
        fragmentShader: OCEAN_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          glowColor: { value: new Color(TON.oceanGlowColor) },
          glowOpacity: { value: 0 },
          rimOpacity: { value: TON.oceanGlowRimOpacity },
          rimPower: { value: TON.oceanGlowRimPower },
          centerPower: { value: TON.oceanGlowCenterPower },
        },
      });
      const sphereSeg = isPanel ? 40 : 24;
      const ocean = new Mesh(
        new SphereGeometry(globeRadius * TON.oceanGlowRadius, sphereSeg, sphereSeg),
        oceanMat,
      );
      axis.add(ocean);

      // Plasma is the heaviest shader — keep only on desktop panel
      let plasmaMat: ShaderMaterial | null = null;
      let plasma: Mesh | null = null;
      if (isPanel) {
        plasmaMat = new ShaderMaterial({
          vertexShader: PLASMA_VERT,
          fragmentShader: PLASMA_FRAG,
          transparent: true,
          depthWrite: false,
          uniforms: {
            glowColor: { value: new Color(TON.plasmaGlowColor) },
            hotColor: { value: new Color(TON.plasmaGlowHotColor) },
            glowOpacity: { value: TON.plasmaGlowOpacity },
            arcCenter: { value: TON.plasmaGlowArcCenter },
            arcSpan: { value: TON.plasmaGlowArcSpan },
            glowWidth: { value: TON.plasmaGlowWidth },
            rimPower: { value: TON.plasmaGlowRimPower },
            noiseAmount: { value: TON.plasmaGlowNoise },
            flowSpeed: { value: TON.plasmaGlowSpeed },
            time: { value: 0 },
          },
        });
        plasma = new Mesh(
          new SphereGeometry(globeRadius * TON.plasmaGlowRadius, sphereSeg, sphereSeg),
          plasmaMat,
        );
        axis.add(plasma);
      }

      // Soft parallax only — no OrbitControls (click/zoom caused square crop + zoom-in)
      const pointer = new Vector2(0, 0);
      const onPointer = (e: PointerEvent) => {
        const rect = wrap.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      };
      if (isPanel) window.addEventListener('pointermove', onPointer, { passive: true });

      const baseZ = TON.cameraDistance;
      camera.position.set(0, 0, baseZ);

      // ~30fps is enough for a decorative slow-rotating globe
      const frameInterval = 1000 / 30;
      let last = performance.now();
      let lastFrame = 0;
      const tick = (now: number) => {
        if (disposed || !renderer) return;
        raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        if (now - lastFrame < frameInterval) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        lastFrame = now;

        if (!reduced) {
          axis.rotation.y += dt * TON.rotationSpeed * 0.35;
          if (plasmaMat) plasmaMat.uniforms.time.value = now * 0.001;
        }

        const targetX = pointer.x * 14;
        const targetY = -pointer.y * 10;
        camera.position.x += (targetX - camera.position.x) * 0.04;
        camera.position.y += (targetY - camera.position.y) * 0.04;
        camera.position.z = baseZ;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      const onResize = () => {
        if (!renderer || disposed) return;
        const nw = wrap.clientWidth || 1;
        const nh = wrap.clientHeight || 1;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(globeDpr());
        renderer.setSize(nw, nh, false);
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(wrap);

      cleanupScene = () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(flashTimer);
        window.clearTimeout(arrivalTimer);
        ro.disconnect();
        if (isPanel) window.removeEventListener('pointermove', onPointer);
        ocean.geometry.dispose();
        oceanMat.dispose();
        plasma?.geometry.dispose();
        plasmaMat?.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentElement === wrap) {
          wrap.removeChild(renderer.domElement);
        }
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
  }, [ready, variant, staticOnly]);

  return (
    <div
      ref={wrapRef}
      className={`absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <img
        ref={fallbackRef}
        src="/globe/ton-fallback.webp"
        alt=""
        hidden={!staticOnly}
        className="absolute inset-0 h-full w-full object-contain opacity-90"
      />
      {variant === 'panel' ? (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#10161f]/40" />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#10161f]/55 via-[#10161f]/25 to-[#10161f]/90" />
      )}
    </div>
  );
}
