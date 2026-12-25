import type { PaletteColors } from './types';

export interface PaletteDef {
  id: string;
  name: string;
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const PALETTES: Record<string, PaletteDef> = {
  'midnight-jazz': {
    id: 'midnight-jazz',
    name: 'Midnight Jazz',
    bg: '#070914',
    primary: '#3b82f6',
    secondary: '#f59e0b',
    accent: '#fef3c7',
  },
  'blue-note': {
    id: 'blue-note',
    name: 'Blue Note',
    bg: '#040a1a',
    primary: '#00a8e8',
    secondary: '#1d4ed8',
    accent: '#f8fafc',
  },
  'golden-brass': {
    id: 'golden-brass',
    name: 'Golden Brass',
    bg: '#0e0a05',
    primary: '#eab308',
    secondary: '#b45309',
    accent: '#fffbeb',
  },
  'velvet-crimson': {
    id: 'velvet-crimson',
    name: 'Velvet Crimson',
    bg: '#12040a',
    primary: '#e11d48',
    secondary: '#fb923c',
    accent: '#ffe4e6',
  },
  'neon-tokyo': {
    id: 'neon-tokyo',
    name: 'Neon Tokyo',
    bg: '#090314',
    primary: '#f43f8e',
    secondary: '#06b6d4',
    accent: '#fef08a',
  },
  'emerald-smoke': {
    id: 'emerald-smoke',
    name: 'Emerald Smoke',
    bg: '#04120d',
    primary: '#10b981',
    secondary: '#0d9488',
    accent: '#d1fae5',
  },
  'monochrome-ink': {
    id: 'monochrome-ink',
    name: 'Monochrome Ink',
    bg: '#08080a',
    primary: '#e5e7eb',
    secondary: '#9ca3af',
    accent: '#ffffff',
  },
  'escher-woodcut': {
    id: 'escher-woodcut',
    name: 'Escher Woodcut',
    bg: '#14120f',
    primary: '#e7e0d2',
    secondary: '#8f8473',
    accent: '#c9a66b',
  },
  'solar-flare': {
    id: 'solar-flare',
    name: 'Solar Flare',
    bg: '#110502',
    primary: '#f97316',
    secondary: '#ef4444',
    accent: '#fde047',
  },
  'arctic-aurora': {
    id: 'arctic-aurora',
    name: 'Arctic Aurora',
    bg: '#030d16',
    primary: '#2dd4bf',
    secondary: '#60a5fa',
    accent: '#c4b5fd',
  },
  'cosmic-violet': {
    id: 'cosmic-violet',
    name: 'Cosmic Violet',
    bg: '#090416',
    primary: '#a855f7',
    secondary: '#ec4899',
    accent: '#38bdf8',
  },
  'cyber-cyan': {
    id: 'cyber-cyan',
    name: 'Cyber Cyan',
    bg: '#030b12',
    primary: '#22d3ee',
    secondary: '#3b82f6',
    accent: '#f0abfc',
  },
  'amber-vinyl': {
    id: 'amber-vinyl',
    name: 'Amber Vinyl',
    bg: '#0c0805',
    primary: '#d97706',
    secondary: '#78350f',
    accent: '#fcd34d',
  },
  'copper-patina': {
    id: 'copper-patina',
    name: 'Copper Patina',
    bg: '#071010',
    primary: '#45b8a9',
    secondary: '#c87544',
    accent: '#f1e3d3',
  },
  'pastel-bauhaus': {
    id: 'pastel-bauhaus',
    name: 'Pastel Bauhaus',
    bg: '#12131c',
    primary: '#f87171',
    secondary: '#60a5fa',
    accent: '#facc15',
  },
  'infrared': {
    id: 'infrared',
    name: 'Infrared',
    bg: '#0a0108',
    primary: '#ff2a5f',
    secondary: '#7e22ce',
    accent: '#ffd166',
  },
  'bioluminescent': {
    id: 'bioluminescent',
    name: 'Bioluminescent',
    bg: '#010812',
    primary: '#00f5d4',
    secondary: '#00bbf9',
    accent: '#9b5de5',
  },
  'acid-prism': {
    id: 'acid-prism',
    name: 'Acid Prism',
    bg: '#060904',
    primary: '#a3e635',
    secondary: '#06b6d4',
    accent: '#f472b6',
  },
  'champagne-noir': {
    id: 'champagne-noir',
    name: 'Champagne Noir',
    bg: '#090809',
    primary: '#d6c3a5',
    secondary: '#7e7366',
    accent: '#fff8ec',
  },
  'deep-ocean': {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    bg: '#020714',
    primary: '#2563eb',
    secondary: '#0891b2',
    accent: '#67e8f9',
  },
  'holly-hearth': {
    id: 'holly-hearth',
    name: 'Holly Hearth',
    bg: '#05130d',
    primary: '#dc2626',
    secondary: '#10b981',
    accent: '#fde68a',
  },
  'winter-frost': {
    id: 'winter-frost',
    name: 'Winter Frost',
    bg: '#040b18',
    primary: '#38bdf8',
    secondary: '#cbd5e1',
    accent: '#f8fafc',
  },
  'gilded-noel': {
    id: 'gilded-noel',
    name: 'Gilded Noel',
    bg: '#140408',
    primary: '#f59e0b',
    secondary: '#be123c',
    accent: '#fef3c7',
  },
  'aurora-pine': {
    id: 'aurora-pine',
    name: 'Aurora Pine',
    bg: '#031014',
    primary: '#34d399',
    secondary: '#fbbf24',
    accent: '#a78bfa',
  },
};

export const PALETTE_LIST: PaletteDef[] = Object.values(PALETTES);

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

function rgb01ToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function rotateHueRgb01(rgb: [number, number, number], degrees: number): [number, number, number] {
  if (!degrees || Math.abs(degrees) < 0.01) return rgb;
  const rad = (degrees * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const [r, g, b] = rgb;
  // Rodrigues rotation around (1,1,1)/sqrt(3)
  const k = 1 / 3;
  const sq = Math.sqrt(k);
  const nr = r * (cosA + (1 - cosA) * k) + g * ((1 - cosA) * k - sq * sinA) + b * ((1 - cosA) * k + sq * sinA);
  const ng = r * ((1 - cosA) * k + sq * sinA) + g * (cosA + (1 - cosA) * k) + b * ((1 - cosA) * k - sq * sinA);
  const nb = r * ((1 - cosA) * k - sq * sinA) + g * ((1 - cosA) * k + sq * sinA) + b * (cosA + (1 - cosA) * k);
  return [
    Math.max(0, Math.min(1, nr)),
    Math.max(0, Math.min(1, ng)),
    Math.max(0, Math.min(1, nb)),
  ];
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb01(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a.toFixed(3)})`;
}

export function getPaletteColors(
  paletteId: string,
  hueShift = 0,
  customColors?: [string, string, string, string],
): PaletteColors {
  const base = PALETTES[paletteId] ?? PALETTES['midnight-jazz'];
  const bgHex = customColors ? customColors[0] : base.bg;
  const pHex = customColors ? customColors[1] : base.primary;
  const sHex = customColors ? customColors[2] : base.secondary;
  const aHex = customColors ? customColors[3] : base.accent;

  const bgRgb = rotateHueRgb01(hexToRgb01(bgHex), hueShift * 0.25);
  const primaryRgb = rotateHueRgb01(hexToRgb01(pHex), hueShift);
  const secondaryRgb = rotateHueRgb01(hexToRgb01(sHex), hueShift);
  const accentRgb = rotateHueRgb01(hexToRgb01(aHex), hueShift * 0.5);

  return {
    id: base.id,
    name: customColors ? 'Custom' : base.name,
    bg: rgb01ToHex(...bgRgb),
    primary: rgb01ToHex(...primaryRgb),
    secondary: rgb01ToHex(...secondaryRgb),
    accent: rgb01ToHex(...accentRgb),
    bgRgb,
    primaryRgb,
    secondaryRgb,
    accentRgb,
    css: hexToRgba,
  };
}
