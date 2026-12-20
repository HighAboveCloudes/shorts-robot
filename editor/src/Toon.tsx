// Cartoon characters for illustrated long videos (v3, Dec 2026). Design rules: docs/STORY.md.
// v3: irises, lids and teeth in the face, mitten hands with thumbs, cel shading on head and hair, idle acting
// (gesture changes every few seconds, head tilt, eye darts) so nobody holds one frozen pose; 'panic' pose for close-ups.
// Big round head with a full face (eyes with whites and highlights, brows, nose, ears, cheeks), real-world skin tones,
// filled limbs (sleeves, trousers, skin), boots, and one strong silhouette feature per lead (hair, hat, hood, jacket colour).
// Drawn in code so a character looks identical in every scene.
import React from 'react';
import {useCurrentFrame} from 'remotion';

const FPS = 30;
const INK = '#1e1a17';
const SKIN = '#fbe3cc';
export const K = 1.3; // global character scale
// head centre above the feet per pose, in Toon units (close-up camera, thumbnails, covers)
export const HEAD: Record<string, number> = {stand: 314, walk: 314, wade: 314, point: 314, wave: 314, holdhead: 314, reach: 314, graduate: 314,
  panic: 314, sit: 312, kneel: 278, sitground: 216, fish: 216};

export type Face = 'neutral' | 'happy' | 'scared' | 'pain' | 'determined' | 'sad' | 'sleep' | 'shock' | 'cry';
export type Pose = 'stand' | 'walk' | 'wade' | 'sit' | 'sitground' | 'kneel' | 'lie' | 'fall' | 'point' | 'wave' | 'holdhead' | 'reach' | 'graduate'
  | 'crawl' | 'hang' | 'climb' | 'fish' | 'panic';
export type Who = string;
export type Hold = 'bag' | 'can' | 'camera' | 'cap' | 'book' | 'axe' | 'coil' | 'knife' | 'rifle' | 'fish' | 'tray' | 'paper';
export type ToonFig = {who: Who; pose?: Pose; face?: Face; x: number; y: number; size?: number; flip?: boolean;
  sling?: boolean; glasses?: boolean; hold?: Hold; torn?: boolean; seat?: boolean; water?: boolean; dim?: boolean; still?: boolean;
  hurt?: boolean; pack?: boolean; parka?: boolean; old?: boolean; light?: number[]};   // light: scene light multipliers (r, g, b)

type HairStyle = 'long' | 'bun' | 'short' | 'messy' | 'cap' | 'bushhat' | 'curly' | 'beanie' | 'braids' | 'sidepart' | 'strawhat';
type Look = {hair: string; hairStyle: HairStyle; top: string; bottom?: string; dress?: boolean; beard?: boolean; skin?: string;
  jacket?: boolean; hat?: string; shoes?: string; parka?: string; sleeves?: 'long' | 'short'};
const LOOKS: Record<string, Look> = {
  // L-004
  juliane: {hair: '#c28a45', hairStyle: 'long', top: '#7fb3d6', dress: true, shoes: '#f2efe6'},
  mom: {hair: '#5a3a24', hairStyle: 'bun', top: '#5f8f5a', dress: true},
  dad: {hair: '#d6b98a', hairStyle: 'bushhat', top: '#d9c49a', bottom: '#6b5a44'},
  worker1: {hair: '#231a14', hairStyle: 'cap', top: '#c4583e', bottom: '#3f4a5c', skin: '#c99063'},
  worker2: {hair: '#231a14', hairStyle: 'short', top: '#e2d4b4', bottom: '#4f4a3e', skin: '#b98257'},
  worker3: {hair: '#231a14', hairStyle: 'messy', top: '#5b7fa6', bottom: '#3f3a34', skin: '#c48a5c'},
  herzog: {hair: '#4a3526', hairStyle: 'short', top: '#7a5c3e', bottom: '#2f2f33'},
  man: {hair: '#3b2a1e', hairStyle: 'short', top: '#8a8f99', bottom: '#3a3d44'},
  woman: {hair: '#2c1d14', hairStyle: 'long', top: '#b0596a', dress: true},
  doctor: {hair: '#3b2a1e', hairStyle: 'short', top: '#f4f4f0', bottom: '#d9dde2'},
  // L-005 Touching the Void: Joe = red jacket + shaggy hair, Simon = blue jacket + yellow beanie
  joe: {hair: '#5b3a22', hairStyle: 'messy', top: '#d63a2a', bottom: '#2b3a55', jacket: true, skin: '#f3d0b0', shoes: '#4a3a2c', sleeves: 'long'},
  simon: {hair: '#d8b56a', hairStyle: 'beanie', hat: '#f0b323', top: '#2f6fc0', bottom: '#33343a', jacket: true, skin: '#f5d6b8', shoes: '#4a3a2c', sleeves: 'long'},
  richard: {hair: '#6a4a32', hairStyle: 'sidepart', top: '#7d8b4e', bottom: '#6b5a44', skin: '#f2cfae', sleeves: 'long'},
  // L-006 Poon Lim
  poon: {hair: '#16110e', hairStyle: 'short', top: '#f3f0e6', bottom: '#2e2e33', skin: '#e2b48a', shoes: '#2a2420'},
  fisher1: {hair: '#16110e', hairStyle: 'strawhat', hat: '#e0c06a', top: '#e8d48a', bottom: '#4a5a7a', skin: '#a8724a'},
  fisher2: {hair: '#16110e', hairStyle: 'short', top: '#b8453a', bottom: '#3d4a5e', skin: '#8f5d3b'},
  // N-001 Vesna Vulovic (Shorts v4)
  vesna: {hair: '#e0b45c', hairStyle: 'long', top: '#2c4a86', dress: true, shoes: '#22242c', sleeves: 'long'},
  vesna2: {hair: '#4a2c1c', hairStyle: 'bun', top: '#2c4a86', dress: true, shoes: '#22242c', sleeves: 'long'},
  honke: {hair: '#8a8278', hairStyle: 'cap', top: '#5d5a3c', bottom: '#3a3530', jacket: true, sleeves: 'long'},
  // L-007 Ada Blackjack
  ada: {hair: '#141010', hairStyle: 'braids', top: '#9a5a3a', dress: true, skin: '#cf9a70', parka: '#7a4a2a', shoes: '#5a3a22'},
  boy: {hair: '#141010', hairStyle: 'short', top: '#6aa0c8', bottom: '#3d4a5e', skin: '#cf9a70'},
  crawford: {hair: '#c89a58', hairStyle: 'sidepart', top: '#56687a', bottom: '#3a3d44', jacket: true, sleeves: 'long'},
  knight: {hair: '#4a3020', hairStyle: 'short', beard: true, top: '#7a3b2e', bottom: '#3a3530', jacket: true, sleeves: 'long'},
  maurer: {hair: '#2c2018', hairStyle: 'messy', top: '#4f6b4f', bottom: '#3a3530', jacket: true, sleeves: 'long'},
  galle: {hair: '#a0703a', hairStyle: 'cap', top: '#8a6a4a', bottom: '#3a3530', jacket: true, sleeves: 'long'},
  noice: {hair: '#3b2a1e', hairStyle: 'short', top: '#2f3b4f', bottom: '#2a2d33', jacket: true, sleeves: 'long', beard: false},
};
const DEFAULT_LOOK: Look = {hair: '#3b2a1e', hairStyle: 'short', top: '#8a8f99', bottom: '#3a3d44'};

const rad = (d: number) => (d * Math.PI) / 180;
const end = (x: number, y: number, len: number, deg: number): [number, number] => [x + len * Math.sin(rad(deg)), y + len * Math.cos(rad(deg))];
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

// the scene's light baked into a colour: free at render time (an SVG filter per frame doubled the render time)
const lit = <T extends string | undefined>(hex: T, m?: number[]): T => {
  if (!hex || !m || m.length !== 3 || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = (sh: number, k: number) => Math.min(255, Math.round(((n >> sh) & 255) * k)).toString(16).padStart(2, '0');
  return ('#' + c(16, m[0]) + c(8, m[1]) + c(0, m[2])) as T;
};

const mix = (hex: string, to: string, k: number) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = (sh: number) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

// ---- face (head centre at 0,0, radius 66) ----
const IRIS = '#5b3b26';
const FaceDraw: React.FC<{face: Face; blink: boolean; glasses?: boolean; t: number; skin: string; dart?: number}> = ({face, blink, glasses, t, skin, dart = 0}) => {
  const ey = 4, ex = 23;
  const closed = face === 'sleep' || (blink && !['scared', 'shock', 'pain'].includes(face));
  const eye = (x: number) => {
    if (closed) return <path key={x} d={`M ${x - 12} ${ey} q 12 9 24 0`} stroke={INK} strokeWidth={5.5} fill="none" strokeLinecap="round" />;
    if (face === 'pain') return <path key={x} d={x < 0 ? `M ${x - 11} ${ey - 7} l 16 7 l -16 7` : `M ${x + 11} ${ey - 7} l -16 7 l 16 7`} stroke={INK} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    const big = face === 'scared' || face === 'shock';
    const j = face === 'scared' ? 1.6 * Math.sin(t * 20) : 0;
    const look = face === 'sad' || face === 'cry' ? 2 : 0;
    const rx = big ? 14.5 : 13, ry = big ? 17 : 15;
    const px = x + j + dart + (x < 0 ? 1.5 : -1.5), py = ey + 2 + look;
    return (
      <g key={x}>
        <ellipse cx={x} cy={ey} rx={rx} ry={ry} fill="#fff" stroke={INK} strokeWidth={4} />
        <ellipse cx={px} cy={py} rx={big ? 6 : 8.5} ry={big ? 6.5 : 10} fill={IRIS} />
        <ellipse cx={px} cy={py + 0.5} rx={big ? 3 : 4.6} ry={big ? 3.4 : 5.6} fill="#140d09" />
        <circle cx={px - 2.5} cy={py - 3.5} r={big ? 2 : 3} fill="#fff" />
        <circle cx={px + 2.6} cy={py + 3} r={1.3} fill="#fff" opacity={0.85} />
        <path d={`M ${x - rx + 1} ${ey - 3} Q ${x} ${ey - ry - 5} ${x + rx - 1} ${ey - 3}`} stroke={INK} strokeWidth={6.5} fill="none" strokeLinecap="round" />
        {(face === 'sad' || face === 'cry') && <path d={`M ${x - 17} ${ey - 21} L ${x + 17} ${ey - 21} L ${x + 17} ${ey + (x < 0 ? -12 : -3)} L ${x - 17} ${ey + (x < 0 ? -3 : -12)} Z`} fill={skin} />}
        {face === 'determined' && <path d={`M ${x - 17} ${ey - 21} L ${x + 17} ${ey - 21} L ${x + 17} ${ey - 8} L ${x - 17} ${ey - 8} Z`} fill={skin} />}
        {(face === 'sad' || face === 'cry' || face === 'determined') && <path d={face === 'determined' ? `M ${x - 14} ${ey - 8} L ${x + 14} ${ey - 8}` : `M ${x - 14} ${ey + (x < 0 ? -4 : -11)} L ${x + 14} ${ey + (x < 0 ? -11 : -4)}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />}
      </g>
    );
  };
  const brows: Record<Face, string> = {
    neutral: `M -36 -22 Q -24 -27 -12 -23 M 12 -23 Q 24 -27 36 -22`,
    happy: `M -36 -24 Q -24 -33 -12 -27 M 12 -27 Q 24 -33 36 -24`,
    scared: `M -37 -20 L -12 -32 M 12 -32 L 37 -20`,
    shock: `M -36 -31 Q -24 -41 -12 -33 M 12 -33 Q 24 -41 36 -31`,
    pain: `M -36 -27 L -12 -17 M 12 -17 L 36 -27`,
    determined: `M -37 -29 L -10 -18 M 10 -18 L 37 -29`,
    sad: `M -36 -16 L -12 -27 M 12 -27 L 36 -16`,
    cry: `M -36 -16 L -12 -27 M 12 -27 L 36 -16`,
    sleep: `M -36 -21 L -12 -21 M 12 -21 L 36 -21`,
  };
  const MOUTH = '#6e2626', TEETH = '#fbf7f0', TONGUE = '#d9707a';
  const mouths: Record<Face, React.ReactNode> = {
    neutral: <path d="M -12 36 Q 0 40 12 36" fill="none" />,
    happy: <g><path d="M -21 29 Q 0 56 21 29 Z" fill={MOUTH} /><path d="M -19 30 L 19 30 L 16 36 Q 0 38 -16 36 Z" fill={TEETH} strokeWidth={2.5} /><path d="M -9 45 Q 0 39 9 45 Q 0 50 -9 45 Z" fill={TONGUE} stroke="none" /></g>,
    scared: <g><path d="M -14 31 Q 0 28 14 31 L 21 47 Q 0 52 -21 47 Z" fill={MOUTH} /><path d="M -13.5 31.5 Q 0 28.5 13.5 31.5 L 15 35.5 Q 0 33 -15 35.5 Z" fill={TEETH} strokeWidth={2.5} /></g>,
    shock: <g><ellipse cx={0} cy={41} rx={13} ry={17} fill={MOUTH} /><path d="M -10 28 Q 0 24.5 10 28 L 9 32 Q 0 30 -9 32 Z" fill={TEETH} strokeWidth={2} /><ellipse cx={0} cy={51} rx={7} ry={4.5} fill={TONGUE} stroke="none" /></g>,
    pain: <g><path d="M -21 32 L 21 32 Q 22 44 0 45 Q -22 44 -21 32 Z" fill={TEETH} /><path d="M -21 38 L 21 38 M -10 32 L -10 44 M 0 32 L 0 45 M 10 32 L 10 44" fill="none" strokeWidth={2.5} /></g>,
    determined: <path d="M -15 37 Q 0 34 15 35" fill="none" />,
    sad: <path d="M -15 42 Q 0 31 15 42" fill="none" />,
    cry: <g><path d="M -18 45 Q 0 28 18 45 Z" fill={MOUTH} /><ellipse cx={0} cy={42} rx={6} ry={3} fill={TONGUE} stroke="none" /></g>,
    sleep: <path d="M -8 37 Q 0 41 8 37" fill="none" />,
  };
  return (
    <g>
      {face !== 'pain' && face !== 'shock' && <g fill="#e8806f" opacity={0.32}><ellipse cx={-38} cy={24} rx={11} ry={7} /><ellipse cx={38} cy={24} rx={11} ry={7} /></g>}
      {[-ex, ex].map(eye)}
      <path d="M -3 14 Q 5 22 -3 25" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
      <g stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        <path d={brows[face]} fill="none" strokeWidth={6.5} />
        {mouths[face]}
      </g>
      {(face === 'scared' || face === 'shock') && <path d="M -58 -46 q 7 12 0 17 q -7 -5 0 -17" fill="#bfe6ff" stroke={INK} strokeWidth={2.5} />}
      {face === 'cry' && <path d={`M 28 18 q -6 ${14 + 4 * Math.sin(t * 3)} 0 22 q 6 -8 0 -22`} fill="#8fd0ff" stroke={INK} strokeWidth={2} />}
      {face === 'pain' && <path d="M 50 -30 q 6 10 0 14 q -6 -4 0 -14" fill="#bfe6ff" stroke={INK} strokeWidth={2} />}
      {glasses && <g stroke={INK} strokeWidth={4} fill="rgba(255,255,255,.15)"><circle cx={-ex} cy={ey} r={18} /><circle cx={ex} cy={ey} r={18} /><path d="M -5 2 Q 0 -3 5 2" fill="none" /></g>}
    </g>
  );
};

const HairBack: React.FC<{l: Look}> = ({l}) => {
  const s = {fill: l.hair, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const};
  if (l.hairStyle === 'long') return <path d="M -72 -6 Q -80 -86 0 -84 Q 80 -86 72 -6 L 76 84 Q 40 96 30 70 L -30 70 Q -40 96 -76 84 Z" {...s} />;
  if (l.hairStyle === 'bun') return <circle cx={0} cy={-78} r={30} {...s} />;
  if (l.hairStyle === 'braids') return <g {...s}>{[-1, 1].map((d) => <g key={d}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={d * (62 + i * 2)} cy={30 + i * 26} rx={15} ry={16} />)}<path d={`M ${d * 64} 128 l ${d * 4} 16`} strokeWidth={6} /></g>)}</g>;
  return null;
};
const HairFront: React.FC<{l: Look}> = ({l}) => {
  const s = {fill: l.hair, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const};
  switch (l.hairStyle) {
    case 'long': return <path d="M -66 -10 Q -70 -70 0 -70 Q 70 -70 66 -10 Q 50 -40 24 -36 Q 10 -50 -6 -34 Q -30 -48 -66 -10 Z" {...s} />;
    case 'bun': return <path d="M -66 -8 Q -66 -68 0 -68 Q 66 -68 66 -8 Q 40 -44 0 -40 Q -40 -44 -66 -8 Z" {...s} />;
    case 'braids': return <path d="M -67 0 Q -68 -70 0 -70 Q 68 -70 67 0 Q 54 -40 4 -44 L 0 -30 L -4 -44 Q -54 -40 -67 0 Z" {...s} />;
    case 'short': return <path d="M -64 -16 Q -62 -72 0 -72 Q 62 -72 64 -16 Q 44 -50 0 -46 Q -44 -50 -64 -16 Z" {...s} />;
    case 'sidepart': return <path d="M -65 -10 Q -64 -74 0 -74 Q 64 -74 65 -12 Q 52 -44 -10 -48 Q -40 -40 -65 -10 Z" {...s} />;
    case 'messy': return <path d="M -66 -4 L -76 -30 L -60 -38 L -68 -64 L -38 -62 L -28 -86 L 0 -72 L 22 -88 L 36 -66 L 64 -70 L 60 -42 L 78 -30 L 66 -4 Q 40 -44 0 -40 Q -40 -44 -66 -4 Z" {...s} />;
    case 'curly': return <g {...s}>{[-50, -25, 0, 25, 50].map((x) => <circle key={x} cx={x} cy={-58 + Math.abs(x) * 0.35} r={22} />)}</g>;
    case 'cap': return <g {...s}><path d="M -64 -18 Q -60 -76 0 -76 Q 60 -76 64 -18 Z" /><path d="M 30 -22 L 104 -14 L 98 -4 L 40 -10 Z" /></g>;
    case 'beanie': {
      const h = l.hat || '#c33';
      return <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
        <path d="M -66 -2 Q -70 -40 -58 -46 L 58 -46 Q 70 -40 66 -2 Q 40 -20 0 -18 Q -40 -20 -66 -2 Z" fill={l.hair} />
        <path d="M -64 -26 Q -64 -96 0 -96 Q 64 -96 64 -26 Z" fill={h} />
        <path d="M -70 -30 L 70 -30 L 70 -12 L -70 -12 Z" fill={shade(h.startsWith('#') ? h : '#cc3333', 0.8)} />
        <circle cx={0} cy={-104} r={16} fill={h} />
        {[-40, -20, 0, 20, 40].map((x) => <path key={x} d={`M ${x} -30 L ${x} -12`} strokeWidth={2.5} />)}
      </g>;
    }
    case 'strawhat': return <g stroke={INK} strokeWidth={5} strokeLinejoin="round"><path d="M -110 -28 Q 0 -50 110 -28 Q 112 -16 96 -16 Q 0 -32 -96 -16 Q -112 -16 -110 -28 Z" fill={l.hat || '#e0c06a'} /><path d="M -56 -36 Q -52 -92 0 -92 Q 52 -92 56 -36 Z" fill={l.hat || '#e0c06a'} /><path d="M -56 -44 L 56 -44" strokeWidth={8} stroke="#8a4a2a" /></g>;
    case 'bushhat': return <g stroke={INK} strokeWidth={5} strokeLinejoin="round" fill={l.hair}><path d="M -98 -30 Q 0 -54 98 -30 Q 100 -18 86 -18 Q 0 -36 -86 -18 Q -100 -18 -98 -30 Z" /><path d="M -58 -36 Q -56 -96 0 -96 Q 56 -96 58 -36 Z" /><path d="M -58 -44 L 58 -44" strokeWidth={9} stroke="#6b4a2e" /></g>;
  }
  return null;
};

// a soft highlight on the hair (cel shading): makes the flat colour read as hair under light
const HairShine: React.FC<{l: Look}> = ({l}) => {
  if (['cap', 'beanie', 'strawhat', 'bushhat'].includes(l.hairStyle)) return null;
  return <g fill="none" stroke={mix(l.hair, '#ffffff', 0.4)} strokeLinecap="round" opacity={0.55}>
    <path d="M -44 -52 Q -18 -64 12 -60" strokeWidth={7} />
    <path d="M -52 -36 Q -40 -46 -24 -50" strokeWidth={4} />
  </g>;
};

const Held: React.FC<{what: Hold; x: number; y: number; up?: boolean}> = ({what, x, y, up}) => {
  const s = {stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const g = (c: React.ReactNode, dx = 0, dy = 0, rot = 0) => <g transform={`translate(${x + dx} ${y + dy}) rotate(${rot})`}>{c}</g>;
  switch (what) {
    case 'bag': return g(<><path d="M -18 0 L 18 0 L 22 44 L -22 44 Z" fill="#e8b84a" {...s} /><circle cx={-6} cy={30} r={5} fill="#e05a6a" {...s} strokeWidth={2} /><circle cx={8} cy={28} r={5} fill="#5ab0e0" {...s} strokeWidth={2} /></>);
    case 'can': return g(<><rect x={-20} y={-6} width={40} height={50} rx={5} fill="#b8c0c8" {...s} /><path d="M -20 8 L 20 8 M -20 30 L 20 30" {...s} strokeWidth={2.5} /></>);
    case 'camera': return g(<><rect x={-34} y={0} width={68} height={42} rx={4} fill="#333" {...s} /><circle cx={-16} cy={-10} r={14} fill="#555" {...s} /><circle cx={16} cy={-10} r={14} fill="#555" {...s} /></>, 0, -20);
    case 'cap': return g(<path d="M -30 0 L 0 -14 L 30 0 L 0 14 Z" fill="#222" {...s} />, 0, -10);
    case 'book': return g(<rect x={-24} y={0} width={48} height={34} rx={3} fill="#8a4a3a" {...s} />);
    case 'paper': return g(<><rect x={-22} y={-10} width={44} height={56} rx={2} fill="#f4efe2" {...s} /><path d="M -14 4 L 14 4 M -14 16 L 14 16 M -14 28 L 8 28" {...s} strokeWidth={2.5} /></>);
    case 'tray': return g(<><path d="M -50 0 L 50 0" {...s} strokeWidth={7} /><path d="M -20 0 Q 0 -36 20 0 Z" fill="#d8dde2" {...s} /></>, 0, -4);
    case 'axe': return g(<><path d="M 0 30 L 0 -80" stroke="#6b4a2e" strokeWidth={9} strokeLinecap="round" /><path d="M 0 -80 L 0 30" stroke={INK} strokeWidth={2} /><path d="M -38 -78 Q 0 -96 34 -82 L 34 -72 Q 0 -84 -30 -68 Z" fill="#9aa3ad" {...s} /></>, 0, 0, up ? 0 : 20);
    case 'coil': return g(<g fill="none" stroke="#e0a23a" strokeWidth={7}>{[0, 1, 2].map((i) => <ellipse key={i} cx={0} cy={18 + i * 4} rx={30 - i * 3} ry={22 - i * 2} />)}<ellipse cx={0} cy={22} rx={34} ry={26} stroke={INK} strokeWidth={2} /></g>);
    case 'knife': return g(<><rect x={-5} y={0} width={10} height={24} rx={3} fill="#7a1f1f" {...s} strokeWidth={3} /><path d="M -4 0 L -4 -40 Q 4 -36 5 0 Z" fill="#dfe5ea" {...s} strokeWidth={3} /></>, 0, -4, -20);
    case 'rifle': return g(<><path d="M -70 60 L 90 -70" stroke="#5a3a22" strokeWidth={12} strokeLinecap="round" /><path d="M 10 -6 L 110 -88" stroke="#3a3f45" strokeWidth={7} strokeLinecap="round" /><path d="M -70 60 L 90 -70" stroke={INK} strokeWidth={2} /></>);
    case 'fish': return g(<><path d="M -34 0 Q 0 -22 30 0 Q 0 22 -34 0 Z" fill="#9fb8c8" {...s} /><path d="M 28 0 L 48 -14 L 48 14 Z" fill="#9fb8c8" {...s} /><circle cx={-20} cy={-3} r={3} fill={INK} /></>, 0, 10, -60);
  }
  return null;
};

// one airline seat row (three seats), local origin at floor centre, drawn behind the character
export const SeatRow: React.FC<{x: number; y: number; size?: number; rot?: number; torn?: boolean; inner?: boolean}> = ({x, y, size = 1, rot = 0, torn, inner}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${inner ? size : size * K})`} stroke={INK} strokeWidth={5} strokeLinejoin="round">
    {[-1, 0, 1].map((i) => <g key={i} transform={`translate(${i * 150} 0)`}>
      <path d="M -40 -250 Q -44 -280 -20 -284 L 40 -284 Q 58 -280 54 -250 L 46 -120 L -34 -120 Z" fill={torn ? '#7a6658' : '#8f5a3c'} />
      <path d="M -52 -120 L 70 -120 Q 78 -100 64 -90 L -44 -90 Q -58 -100 -52 -120 Z" fill={torn ? '#6a5848' : '#7a4a30'} />
    </g>)}
    <path d="M -200 -86 L 220 -86 L 220 -74 L -200 -74 Z" fill="#9aa0a6" />
    <path d="M -160 -74 L -170 0 M 180 -74 L 190 0" fill="none" strokeWidth={8} />
  </g>
);

type P2 = [number, number];
const pts = (p: P2[]) => p.map((q) => q.join(',')).join(' ');
// a limb: ink outline, then colour; optional second colour for the lower part (skin below a short sleeve)
const Limb: React.FC<{p: [P2, P2, P2]; w: number; c1: string; c2?: string}> = ({p, w, c1, c2}) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <polyline points={pts(p)} stroke={INK} strokeWidth={w + 9} />
    <polyline points={pts(p)} stroke={c2 || c1} strokeWidth={w} />
    {c2 && <polyline points={pts([p[0], p[1]])} stroke={c1} strokeWidth={w + 2} />}
  </g>
);

// mitten hand with a thumb, turned along the forearm (elbow -> wrist)
const Hand: React.FC<{a: [P2, P2, P2]; skin: string; left?: boolean}> = ({a, skin, left}) => {
  const ang = (Math.atan2(a[2][1] - a[1][1], a[2][0] - a[1][0]) * 180) / Math.PI;
  const ty = left ? -7 : 7;
  return (
    <g transform={`translate(${a[2][0]} ${a[2][1]}) rotate(${ang})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
      <ellipse cx={6} cy={ty} rx={6.5} ry={4.6} fill={skin} transform={`rotate(${left ? -35 : 35} 6 ${ty})`} />
      <ellipse cx={9} cy={0} rx={13.5} ry={10.5} fill={skin} />
      <path d="M 15 -3.5 L 21 -3.5 M 15 3.5 L 21 3.5" strokeWidth={2.2} opacity={0.45} />
    </g>
  );
};

export const Toon: React.FC<{f: ToonFig}> = ({f}) => {
  const fr = useCurrentFrame();
  const t = fr / FPS + f.x / 517;
  const b0 = LOOKS[f.who] || DEFAULT_LOOK, m = f.light;
  const base: Look = m ? {...b0, hair: lit(b0.hair, m), top: lit(b0.top, m), bottom: lit(b0.bottom, m), skin: lit(b0.skin || SKIN, m),
    hat: lit(b0.hat, m), parka: lit(b0.parka || '#7a4a2a', m), shoes: lit(b0.shoes, m)} : b0;
  const l: Look = f.old ? {...base, hair: lit('#b9b5ae', m)} : base;
  const skin = l.skin || SKIN;
  const pose = f.pose || 'stand';
  const face = f.face || 'neutral';
  const s = (f.size || 1) * K;
  const moving = !f.still;
  const walking = pose === 'walk' || pose === 'wade';
  const sw = walking ? (pose === 'wade' ? 16 : 28) * Math.sin(t * (pose === 'wade' ? 4.2 : 7.5)) : 0;
  const br = moving ? 2.5 * Math.sin(t * 2.2) : 0;
  const bob = walking ? -Math.abs(Math.sin(t * (pose === 'wade' ? 4.2 : 7.5))) * 6 : 0;
  const blink = moving && (fr + Math.round(f.x)) % 110 < 4;
  const dart = moving ? [0, 3, 0, -3][Math.floor((t + 50) / 1.9) % 4] : 0;   // eyes glance around
  const tilt = moving ? 3.2 * Math.sin(t * 0.85) : 0;
  const parka = !!f.parka;
  const topC = parka ? (l.parka || '#7a4a2a') : f.torn && !l.dress && !l.jacket ? '#e9e2d0' : l.top;
  const longSleeves = parka || l.sleeves === 'long' || l.jacket;

  // ---------- skeleton (local coords, feet at y=0) ----------
  let hip: P2 = [0, -120];
  let legs: [P2, P2, P2][] = [];
  const LEG = 120;
  let sh: P2;
  let headC: P2;
  let horizontal = false;
  if (pose === 'crawl') {
    const c = moving ? Math.sin(t * 3) : 0;
    hip = [-70, -64]; sh = [70, -96 + 4 * c]; headC = [150 + 4 * c, -150];
    legs = [[hip, [-130 + 10 * c, -14], [-210 + 10 * c, -10]], [hip, [-150, -40], [-236, -20]]];
    horizontal = true;
  } else {
    if (pose === 'sit') { hip = [0, -118]; legs = [[hip, [52, -112], [56, 0]], [hip, [44, -110], [40, 0]]]; }
    else if (pose === 'sitground' || pose === 'fish') { hip = [0, -22]; legs = [[hip, [60, -60], [110, -6]], [hip, [70, -40], [124, -4]]]; }
    else if (pose === 'kneel') { hip = [0, -84]; legs = [[hip, [36, -20], [-30, 0]], [hip, [56, -70], [60, 0]]]; }
    else if (pose === 'hang') { const d = 6 * Math.sin(t * 1.3); legs = [[[-14, hip[1]], [-22 + d, -64], [-30 + d, 0]], [[14, hip[1]], [24 + d, -60], [14 + d, -4]]]; }
    else if (pose === 'climb') { const c = moving ? 10 * Math.sin(t * 2) : 0; legs = [[hip, [-46, -66 + c], [-40, 0 + c]], [hip, [44, -50 - c], [52, 6 - c]]]; }
    else {
      const a1 = 10 + sw, a2 = -10 - sw;
      const k1 = end(hip[0], hip[1], LEG / 2, a1), k2 = end(hip[0], hip[1], LEG / 2, a2);
      const h1: P2 = [hip[0] + 15, hip[1]], h2: P2 = [hip[0] - 15, hip[1]];
      const q1 = end(h1[0], h1[1], LEG / 2, a1), q2 = end(h2[0], h2[1], LEG / 2, a2);
      legs = [[h1, q1, end(q1[0], q1[1], LEG / 2, a1 - Math.max(0, sw) * 0.6)], [h2, q2, end(q2[0], q2[1], LEG / 2, a2 + Math.max(0, -sw) * 0.6)]];
    }
    sh = [hip[0], hip[1] - 112 + br];
    headC = [sh[0], sh[1] - 82];
  }
  // arms: [shoulder, elbow, hand]
  const S0: P2 = horizontal ? sh : [sh[0], sh[1] + 8];
  const arm = (deg: number, bend: number, ox = 0): [P2, P2, P2] => {
    const o: P2 = [S0[0] + ox, S0[1]]; const e = end(o[0], o[1], 52, deg); return [o, e, end(e[0], e[1], 50, deg + bend)];
  };
  let arms: [P2, P2, P2][] = [arm(28 - sw * 0.9, -6, 32), arm(-28 + sw * 0.9, 6, -32)];
  if (pose === 'sit' || pose === 'sitground') arms = [arm(22, 40, 32), arm(-10, 50, -32)];
  if (pose === 'fish') arms = [arm(22, 40, 32), arm(-70, 10, -32)];
  if (pose === 'panic') arms = [arm(110, 50, 32), arm(-110, -50, -32)];
  // idle acting: a standing figure changes gesture every ~3 s (smoothly), chosen by its emotion
  if (pose === 'stand' && moving && !f.hold && !f.sling) {
    const sets: [number, number, number, number][] = face === 'scared' || face === 'shock'
      ? [[110, 50, -110, -50], [150, -100, -150, 100]]
      : face === 'cry' || face === 'pain'
      ? [[28, -6, -20, 120], [150, -100, -150, 100]]
      : [[28, -6, -28, 6], [28, -6, -20, 120], [40, -50, -40, 50]];
    const P = 3.2, u = (t + 50) / P, k = Math.floor(u) % sets.length, prev = (k + sets.length - 1) % sets.length;
    const b = Math.min(1, ((u - Math.floor(u)) * P) / 0.45), e = b * b * (3 - 2 * b);
    const A = sets[prev], B = sets[k], m = (q: number) => A[q] + (B[q] - A[q]) * e;
    arms = [arm(m(0), m(1), 32), arm(m(2), m(3), -32)];
  }
  if (pose === 'point') arms = [arm(28, -6, 32), arm(-100, 0, -32)];
  if (pose === 'wave') arms = [arm(28, -6, 32), arm(-150 + 18 * Math.sin(t * 8), -20, -32)];
  if (pose === 'holdhead') arms = [arm(150, -100, 32), arm(-150, 100, -32)];
  if (pose === 'reach') arms = [arm(28, -6, 32), arm(-120, 10, -32)];
  if (pose === 'graduate') arms = [arm(28, -6, 32), arm(-160, -10, -32)];
  if (pose === 'hang') { const hy = headC[1] - 175; arms = [[[S0[0] + 32, S0[1]], [70, headC[1] - 40], [12, hy + 34]], [[S0[0] - 32, S0[1]], [-70, headC[1] - 50], [-12, hy]]]; }
  if (pose === 'climb') { const c = moving ? 14 * Math.sin(t * 2) : 0; arms = [arm(160 + c, 10, 32), arm(-150 + c, -10, -32)]; }
  if (pose === 'fall') { const w = 30 * Math.sin(t * 9); arms = [arm(140 + w, 0, 32), arm(-140 - w, 0, -32)]; }
  if (pose === 'crawl') { const c = moving ? 16 * Math.sin(t * 3) : 0; arms = [[S0, [S0[0] + 30 + c, -36], [S0[0] + 80 + c, -8]], [S0, [S0[0] + 10 - c, -30], [S0[0] + 60 - c, -6]]]; }
  if (f.sling) arms[1] = [S0, [S0[0] + 10, S0[1] + 56], [S0[0] - 30, S0[1] + 44]];

  const legC = l.dress ? skin : (l.bottom || '#333');
  const shoeC = l.shoes || '#3a2c22';
  const shoe = (p: P2, k: string, bare?: boolean) => bare
    ? <ellipse key={k} cx={p[0] + 6} cy={p[1] - 3} rx={12} ry={7} fill={skin} stroke={INK} strokeWidth={4} />
    : <path key={k} d={`M ${p[0] - 14} ${p[1] - 2} Q ${p[0] - 16} ${p[1] - 20} ${p[0]} ${p[1] - 20} Q ${p[0] + 22} ${p[1] - 18} ${p[0] + 28} ${p[1] - 6} Q ${p[0] + 30} ${p[1] + 2} ${p[0] + 20} ${p[1] + 2} Z`} fill={shoeC} stroke={INK} strokeWidth={4} strokeLinejoin="round" />;

  // ---------- torso / clothes ----------
  const top = sh[1] - 6, waist = hip[1] - 4;
  let clothes: React.ReactNode;
  if (horizontal) {
    clothes = <g strokeLinecap="round"><polyline points={pts([hip, sh])} stroke={INK} strokeWidth={78} /><polyline points={pts([hip, sh])} stroke={topC} strokeWidth={68} />
      {l.jacket && <polyline points={pts([[hip[0] + 10, hip[1] + 8], [sh[0] - 10, sh[1] + 8]])} stroke={shade(topC.startsWith('#') ? topC : '#888888', 0.75)} strokeWidth={4} />}</g>;
  } else if (l.dress || parka) {
    const wide = pose === 'sit' || pose === 'sitground' || pose === 'fish' ? 70 : 52, low = pose === 'sit' ? 6 : pose === 'sitground' || pose === 'fish' ? 10 : parka ? 46 : 40;
    const hem = `L ${hip[0] + wide} ${hip[1] + low} ${f.torn ? 'l -12 -14 l -10 16 l -14 -12 l -12 14 l -16 -14 l -12 12' : ''} L ${hip[0] - wide} ${hip[1] + low}`;
    clothes = <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <path d={`M ${sh[0] - 38} ${top + 4} Q ${sh[0] - 36} ${top - 8} ${sh[0] - 22} ${top - 8} L ${sh[0] + 22} ${top - 8} Q ${sh[0] + 36} ${top - 8} ${sh[0] + 38} ${top + 4} ${hem} Z`} fill={topC} />
      <path d={`M ${sh[0] + 6} ${top + 10} L ${hip[0] + wide - 14} ${hip[1] + low - 8} L ${hip[0] + 10} ${hip[1] + low - 4} Z`} fill="#000" opacity={0.1} stroke="none" />
      {parka && <path d={`M ${hip[0] - wide - 4} ${hip[1] + low} L ${hip[0] + wide + 4} ${hip[1] + low}`} stroke="#efe6d6" strokeWidth={16} strokeLinecap="round" />}
      {parka && <path d={`M ${sh[0] - 22} ${top + 30} L ${sh[0] + 22} ${top + 30}`} stroke="#c9a46a" strokeWidth={8} />}
    </g>;
  } else {
    clothes = <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <path d={`M ${sh[0] - 40} ${top + 6} Q ${sh[0] - 40} ${top - 6} ${sh[0] - 26} ${top - 6} L ${sh[0] + 26} ${top - 6} Q ${sh[0] + 40} ${top - 6} ${sh[0] + 40} ${top + 6} L ${hip[0] + 37} ${waist + 12} L ${hip[0] - 37} ${waist + 12} Z`} fill={topC} />
      <path d={`M ${sh[0] + 8} ${top + 8} L ${hip[0] + 28} ${waist + 8} L ${hip[0] + 6} ${waist + 10} Z`} fill="#000" opacity={0.12} stroke="none" />
      {l.jacket ? <><path d={`M ${sh[0]} ${top + 4} L ${hip[0]} ${waist + 12}`} strokeWidth={3} /><path d={`M ${sh[0] - 18} ${top - 2} L ${sh[0]} ${top + 18} L ${sh[0] + 18} ${top - 2}`} fill={shade(topC.startsWith('#') ? topC : '#888888', 0.8)} /></>
        : <path d={`M ${sh[0] - 12} ${top} L ${sh[0]} ${top + 14} L ${sh[0] + 12} ${top}`} fill="none" strokeWidth={3.5} />}
      <path d={`M ${hip[0] - 32} ${waist + 4} L ${hip[0] + 32} ${waist + 4}`} strokeWidth={4} opacity={0.5} />
      {f.torn && <path d={`M ${hip[0] - 32} ${waist + 12} l 10 -12 l 10 12 l 10 -10 l 12 12 l 10 -12 l 12 10`} fill={topC} strokeWidth={3} />}
    </g>;
  }

  const pack = f.pack && !horizontal && <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
    <rect x={sh[0] - 50} y={top - 6} width={100} height={110} rx={22} fill="#556b3a" />
    <path d={`M ${sh[0] - 50} ${top + 8} Q ${sh[0]} ${top - 28} ${sh[0] + 50} ${top + 8}`} fill="#4a5c32" />
  </g>;

  const armW = 15;
  const body = (
    <g>
      {pack}
      {legs.map((lg, i) => <Limb key={`l${i}`} p={lg} w={l.dress && !parka ? 13 : 22} c1={parka && l.dress ? (l.bottom || '#5a3a22') : legC} />)}
      {f.hurt && legs[1] && <g><polyline points={pts([legs[1][1], legs[1][2]])} stroke={INK} strokeWidth={30} strokeLinecap="round" fill="none" /><polyline points={pts([legs[1][1], legs[1][2]])} stroke="#e9e4d8" strokeWidth={22} strokeLinecap="round" fill="none" strokeDasharray="10 6" /></g>}
      {legs.map((lg, i) => shoe(lg[2], `s${i}`, (f.who === 'juliane' && f.torn && i === 1) || (f.torn && f.who === 'poon')))}
      {!horizontal && <rect x={sh[0] - 11} y={sh[1] - 30} width={22} height={30} fill={skin} stroke={INK} strokeWidth={4} />}
      {!horizontal && <rect x={sh[0] - 9} y={sh[1] - 28} width={18} height={10} fill="#000" opacity={0.16} />}
      {clothes}
      {f.sling && <path d={`M ${sh[0] - 18} ${sh[1] - 2} L ${sh[0] + 30} ${sh[1] + 66} L ${sh[0] - 44} ${sh[1] + 54} Z`} fill="#f4f1ea" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
      {pose === 'hang' && <path d={`M ${hip[0] - 40} ${hip[1] - 4} L ${hip[0] + 40} ${hip[1] - 4}`} stroke="#2b2b2b" strokeWidth={12} strokeLinecap="round" />}
      {f.pack && !horizontal && <path d={`M ${sh[0] - 26} ${top} L ${sh[0] - 22} ${waist} M ${sh[0] + 26} ${top} L ${sh[0] + 22} ${waist}`} stroke="#3e4a28" strokeWidth={9} strokeLinecap="round" />}
      {arms.map((a, i) => <Limb key={`a${i}`} p={a} w={armW} c1={topC} c2={longSleeves ? undefined : skin} />)}
      {parka && arms.map((a, i) => <circle key={`cf${i}`} cx={a[2][0] + (a[1][0] - a[2][0]) * 0.18} cy={a[2][1] + (a[1][1] - a[2][1]) * 0.18} r={11} fill="#efe6d6" stroke={INK} strokeWidth={3} />)}
      {arms.map((a, i) => <Hand key={`h${i}`} a={a} skin={skin} left={i === 1} />)}
      {f.hold && <Held what={f.hold} x={arms[1][2][0]} y={arms[1][2][1]} up={pose === 'climb'} />}
      {pose === 'fish' && <path d={`M ${arms[1][2][0]} ${arms[1][2][1]} Q ${arms[1][2][0] + 80} ${arms[1][2][1] + 40} ${arms[1][2][0] + 120} ${arms[1][2][1] + 220}`} stroke="#e9e4d8" strokeWidth={3} fill="none" />}
      <g transform={`translate(${headC[0]} ${headC[1]}) rotate(${horizontal ? 8 : tilt} 0 50)`}>
        {parka && <circle cx={0} cy={0} r={92} fill="#efe6d6" stroke={INK} strokeWidth={5} />}
        {parka && [...Array(18)].map((_, i) => { const a = (i / 18) * 6.283; return <path key={i} d={`M ${Math.cos(a) * 84} ${Math.sin(a) * 84} l ${Math.cos(a) * 14} ${Math.sin(a) * 14}`} stroke={INK} strokeWidth={3} />; })}
        {parka && <circle cx={0} cy={0} r={78} fill={l.parka || '#7a4a2a'} stroke={INK} strokeWidth={4} />}
        {!parka && <HairBack l={l} />}
        {!parka && [-1, 1].map((d) => <g key={d}><ellipse cx={d * 64} cy={8} rx={13} ry={17} fill={skin} stroke={INK} strokeWidth={4.5} /><path d={`M ${d * 62} 2 q ${d * 6} 6 0 12`} stroke={INK} strokeWidth={2.5} fill="none" /></g>)}
        <circle cx={0} cy={0} r={66} fill={skin} stroke={INK} strokeWidth={6} />
        <path d="M 30 -58 A 66 66 0 0 1 30 58 A 173 173 0 0 0 30 -58 Z" fill="#000" opacity={0.09} />
        <path d="M -24 -50 Q -48 -34 -52 0" stroke="#fff" strokeWidth={7} opacity={0.2} fill="none" strokeLinecap="round" />
        {l.beard && <path d="M -56 14 Q -50 80 0 84 Q 50 80 56 14 Q 40 34 24 30 Q 0 52 -24 30 Q -40 34 -56 14 Z" fill={l.hair} stroke={INK} strokeWidth={4} />}
        <FaceDraw face={face} blink={blink} glasses={f.glasses} t={t} skin={skin} dart={dart} />
        {parka ? <path d="M -60 -20 Q -60 -66 0 -66 Q 60 -66 60 -20 Q 40 -44 0 -40 Q -40 -44 -60 -20 Z" fill={l.hair} stroke={INK} strokeWidth={5} /> : <><HairFront l={l} /><HairShine l={l} /></>}
        {(f.torn || f.hurt) && <g stroke="#b8484a" strokeWidth={3} opacity={0.8}><path d="M 30 -30 l 12 8" /><path d="M -40 30 l 8 6" /></g>}
      </g>
    </g>
  );

  let tr = `translate(${f.x} ${f.y + bob}) scale(${f.flip ? -s : s} ${s})`;
  if (pose === 'lie') tr = `translate(${f.x + 200 * s} ${f.y - 70 * s}) rotate(-90) scale(${s})`;
  if (pose === 'fall') tr = `translate(${f.x} ${f.y + 12 * Math.sin(t * 2)}) rotate(${(fr * 1.8) % 360}) scale(${s}) translate(0 200)`;
  if (pose === 'hang') tr = `translate(${f.x} ${f.y}) rotate(${3 * Math.sin(t * 0.9)} 0 ${-460 * s}) scale(${f.flip ? -s : s} ${s})`;
  const wl = f.y - 70 * s, cid = `wc${Math.round(f.x)}_${Math.round(f.y)}`;
  return (
    <g opacity={f.dim ? 0.55 : 1}>
      {!['fall', 'lie', 'hang', 'climb'].includes(pose) && !f.water && <ellipse cx={f.x} cy={f.y + 2} rx={(pose === 'crawl' ? 150 : 70) * s} ry={13 * s} fill="rgba(0,0,0,.25)" />}
      {f.water && <defs><clipPath id={cid}><rect x={f.x - 600} y={-3000} width={1200} height={wl + 3000} /></clipPath></defs>}
      <g clipPath={f.water ? `url(#${cid})` : undefined}>
        <g transform={tr}>
          {(f.seat || pose === 'fall') && f.who === 'juliane' && <SeatRow x={0} y={0} size={0.95} torn={f.torn} inner />}
          {body}
        </g>
      </g>
      {f.water && <g fill="none" stroke="#efe3c8" strokeLinecap="round" opacity={0.85}>
        {[0, 1, 2].map((k) => {
          const ph = ((t * 0.8 + k / 3) % 1);
          return <ellipse key={k} cx={f.x} cy={wl + 4} rx={(40 + 110 * ph) * s / K} ry={(8 + 18 * ph) * s / K} strokeWidth={4} opacity={1 - ph} />;
        })}
        <ellipse cx={f.x} cy={wl + 4} rx={36 * s / K} ry={8 * s / K} strokeWidth={5} />
      </g>}
    </g>
  );
};
