declare module 'three-globe' {
  import type { Object3D, Material } from 'three';

  export default class ThreeGlobe extends Object3D {
    constructor(config?: { waitForGlobeReady?: boolean; animateIn?: boolean });
    // Chainable API — kept loose to match upstream kapsule style
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [method: string]: any;
    globeMaterial(): Material & {
      color: { set: (c: string) => void } & import('three').Color;
      emissive: import('three').Color;
      shininess: number;
      transparent: boolean;
      opacity: number;
      map: unknown;
    };
    getGlobeRadius(): number;
  }
}
