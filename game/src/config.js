// Tumbleworks tuning: world size, physics constants, palette and the parts catalogue.
export const WORLD = { width: 1280, height: 720, floorY: 648 };

export const PHYSICS = {
  gravity: 950,
  fixedStep: 1 / 60,
  subSteps: 2,
  solverIterations: 6,
  linearDamping: 0.12,
  angularDamping: 0.25,
  maxSpeed: 1400,
  sleepSpeed: 7,
  sleepDelay: 0.6,
  grabStiffness: 90,
  grabDamping: 14,
};

export const PALETTE = {
  skyTop: '#16365c',
  skyBottom: '#0d2038',
  grid: 'rgba(120,180,255,0.10)',
  gridMajor: 'rgba(120,180,255,0.18)',
  panel: '#102a47',
  panelEdge: '#2f6fb4',
  ink: '#eaf3ff',
  dim: '#9fc2e8',
  accent: '#ff8c1a',
  accentDark: '#c85f00',
  good: '#3ddc84',
  bad: '#ff5d5d',
  wood: '#c98d4b',
  woodDark: '#8a5a28',
  woodLight: '#e8b877',
  steel: '#b9c6d4',
  steelDark: '#5f7288',
  rubber: '#e14b4b',
  balloon: '#ff5d8f',
  rocket: '#d7dee8',
  flame: '#ffb03a',
};

export const PART_CATALOG = [
  { key: 'crate', name: 'Crate', shape: 'box', w: 48, h: 48, density: 0.9, friction: 0.65, bounce: 0.02, blurb: 'light wooden box' },
  { key: 'plank', name: 'Plank', shape: 'box', w: 168, h: 18, density: 0.55, friction: 0.5, bounce: 0.05, blurb: 'long bridge board' },
  { key: 'ball', name: 'Steel ball', shape: 'circle', r: 22, density: 3.2, friction: 0.25, bounce: 0.25, blurb: 'heavy rolling ball' },
  { key: 'wheel', name: 'Wheel', shape: 'circle', r: 27, density: 1.1, friction: 0.9, bounce: 0.15, blurb: 'pin to a plank to drive' },
  { key: 'balloon', name: 'Balloon', shape: 'circle', r: 24, density: 0.12, friction: 0.1, bounce: 0.5, lift: 1500, blurb: 'lifts what it holds' },
  { key: 'rocket', name: 'Rocket', shape: 'box', w: 62, h: 24, density: 1.4, friction: 0.4, bounce: 0.1, thrust: 2600, blurb: 'click it to ignite' },
];

export function partDef(key) {
  return PART_CATALOG.find((p) => p.key === key) || PART_CATALOG[0];
}
