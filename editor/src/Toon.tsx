// Cartoon characters for illustrated long videos: big round head with a drawn face, black stick limbs,
// dot hands, simple clothes and hair. Drawn in code so a character looks identical in every scene.
import React from 'react';
import {useCurrentFrame} from 'remotion';

const FPS = 30;
const INK = '#1e1a17';
const SKIN = '#fbecd9';
export const K = 1.3; // global character scale

export type Face = 'neutral' | 'happy' | 'scared' | 'pain' | 'determined' | 'sad' | 'sleep' | 'shock' | 'cry';
export type Pose = 'stand' | 'walk' | 'wade' | 'sit' | 'sitground' | 'kneel' | 'lie' | 'fall' | 'point' | 'wave' | 'holdhead' | 'reach' | 'graduate';
export type Who = 'juliane' | 'mom' | 'dad' | 'worker1' | 'worker2' | 'worker3' | 'herzog' | 'man' | 'woman' | 'doctor';
export type ToonFig = {who: Who; pose?: Pose; face?: Face; x: number; y: number; size?: number; flip?: boolean;
  sling?: boolean; glasses?: boolean; hold?: 'bag' | 'can' | 'camera' | 'cap' | 'book'; torn?: boolean; seat?: boolean; water?: boolean; dim?: boolean; still?: boolean};

type Look = {hair: string; hairStyle: 'long' | 'bun' | 'short' | 'messy' | 'cap' | 'bushhat' | 'curly'; top: string; bottom?: string; dress?: boolean; beard?: boolean};
const LOOKS: Record<Who, Look> = {
  juliane: {hair: '#c28a45', hairStyle: 'long', top: '#7fb3d6', dress: true},
  mom: {hair: '#5a3a24', hairStyle: 'bun', top: '#5f8f5a', dress: true},
  dad: {hair: '#d6b98a', hairStyle: 'bushhat', top: '#d9c49a', bottom: '#6b5a44'},
  worker1: {hair: '#231a14', hairStyle: 'cap', top: '#c4583e', bottom: '#3f4a5c'},
  worker2: {hair: '#231a14', hairStyle: 'short', top: '#e2d4b4', bottom: '#4f4a3e'},
  worker3: {hair: '#231a14', hairStyle: 'messy', top: '#5b7fa6', bottom: '#3f3a34'},
  herzog: {hair: '#4a3526', hairStyle: 'short', top: '#7a5c3e', bottom: '#2f2f33'},
  man: {hair: '#3b2a1e', hairStyle: 'short', top: '#8a8f99', bottom: '#3a3d44'},
  woman: {hair: '#2c1d14', hairStyle: 'long', top: '#b0596a', dress: true},
  doctor: {hair: '#3b2a1e', hairStyle: 'short', top: '#f4f4f0', bottom: '#d9dde2'},
};

const rad = (d: number) => (d * Math.PI) / 180;
const end = (x: number, y: number, len: number, deg: number): [number, number] => [x + len * Math.sin(rad(deg)), y + len * Math.cos(rad(deg))];

// ---- face (head centre at 0,0, radius 66) ----
const FaceDraw: React.FC<{face: Face; blink: boolean; glasses?: boolean; t: number}> = ({face, blink, glasses, t}) => {
  const ey = 2, ex = 22;
  const eyes = () => {
    if (face === 'sleep' || (blink && !['scared', 'shock', 'pain'].includes(face)))
      return <g stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round"><path d={`M ${-ex - 9} ${ey} q 9 7 18 0`} /><path d={`M ${ex - 9} ${ey} q 9 7 18 0`} /></g>;
    if (face === 'pain')
      return <g stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round"><path d={`M ${-ex - 10} ${ey - 6} l 14 6 l -14 6`} /><path d={`M ${ex + 10} ${ey - 6} l -14 6 l 14 6`} /></g>;
    if (face === 'scared' || face === 'shock') {
      const j = face === 'scared' ? 1.5 * Math.sin(t * 20) : 0;
      return <g>{[-ex, ex].map((x) => <g key={x}><circle cx={x} cy={ey} r={13} fill="#fff" stroke={INK} strokeWidth={4} /><circle cx={x + j} cy={ey + 1} r={5.5} fill={INK} /></g>)}</g>;
    }
    return <g fill={INK}><ellipse cx={-ex} cy={ey} rx={7} ry={8.5} /><ellipse cx={ex} cy={ey} rx={7} ry={8.5} /></g>;
  };
  const brows: Record<Face, string> = {
    neutral: `M -34 -22 L -12 -24 M 12 -24 L 34 -22`,
    happy: `M -34 -24 Q -23 -32 -12 -26 M 12 -26 Q 23 -32 34 -24`,
    scared: `M -34 -20 L -12 -30 M 12 -30 L 34 -20`,
    shock: `M -34 -28 Q -23 -36 -12 -30 M 12 -30 Q 23 -36 34 -28`,
    pain: `M -34 -26 L -12 -16 M 12 -16 L 34 -26`,
    determined: `M -36 -28 L -10 -16 M 10 -16 L 36 -28`,
    sad: `M -34 -16 L -12 -26 M 12 -26 L 34 -16`,
    cry: `M -34 -16 L -12 -26 M 12 -26 L 34 -16`,
    sleep: `M -34 -20 L -12 -20 M 12 -20 L 34 -20`,
  };
  const mouths: Record<Face, React.ReactNode> = {
    neutral: <path d="M -12 32 L 12 32" />,
    happy: <path d="M -18 26 Q 0 44 18 26" />,
    scared: <ellipse cx={0} cy={34} rx={7} ry={9} fill={INK} />,
    shock: <ellipse cx={0} cy={36} rx={11} ry={15} fill={INK} />,
    pain: <path d="M -18 34 l 6 -5 l 6 5 l 6 -5 l 6 5 l 6 -5" />,
    determined: <path d="M -16 32 L 16 30" />,
    sad: <path d="M -15 38 Q 0 26 15 38" />,
    cry: <path d="M -15 38 Q 0 26 15 38" />,
    sleep: <path d="M -8 34 Q 0 38 8 34" />,
  };
  return (
    <g>
      {eyes()}
      <g stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round">
        <path d={brows[face]} />
        {mouths[face]}
      </g>
      {face === 'cry' && <path d={`M 26 14 q -6 ${14 + 4 * Math.sin(t * 3)} 0 22 q 6 -8 0 -22`} fill="#8fd0ff" stroke={INK} strokeWidth={2} />}
      {glasses && <g stroke={INK} strokeWidth={4} fill="rgba(255,255,255,.15)"><circle cx={-ex} cy={ey} r={17} /><circle cx={ex} cy={ey} r={17} /><path d="M -5 0 Q 0 -4 5 0" fill="none" /></g>}
    </g>
  );
};

const HairBack: React.FC<{l: Look}> = ({l}) => {
  if (l.hairStyle === 'long') return <path d="M -72 -6 Q -80 -86 0 -84 Q 80 -86 72 -6 L 76 84 Q 40 96 30 70 L -30 70 Q -40 96 -76 84 Z" fill={l.hair} stroke={INK} strokeWidth={5} />;
  if (l.hairStyle === 'bun') return <circle cx={0} cy={-78} r={30} fill={l.hair} stroke={INK} strokeWidth={5} />;
  return null;
};
const HairFront: React.FC<{l: Look}> = ({l}) => {
  const s = {fill: l.hair, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const};
  switch (l.hairStyle) {
    case 'long': return <path d="M -66 -10 Q -70 -70 0 -70 Q 70 -70 66 -10 Q 50 -40 24 -36 Q 10 -50 -6 -34 Q -30 -48 -66 -10 Z" {...s} />;
    case 'bun': return <path d="M -66 -8 Q -66 -68 0 -68 Q 66 -68 66 -8 Q 40 -44 0 -40 Q -40 -44 -66 -8 Z" {...s} />;
    case 'short': return <path d="M -64 -16 Q -62 -72 0 -72 Q 62 -72 64 -16 Q 44 -50 0 -46 Q -44 -50 -64 -16 Z" {...s} />;
    case 'messy': return <path d="M -66 -4 L -74 -34 L -58 -40 L -64 -66 L -36 -62 L -26 -84 L 0 -70 L 20 -86 L 34 -64 L 62 -68 L 58 -40 L 76 -30 L 66 -4 Q 40 -44 0 -40 Q -40 -44 -66 -4 Z" {...s} />;
    case 'curly': return <g {...s}>{[-50, -25, 0, 25, 50].map((x) => <circle key={x} cx={x} cy={-58 + Math.abs(x) * 0.35} r={22} />)}</g>;
    case 'cap': return <g {...s}><path d="M -64 -18 Q -60 -76 0 -76 Q 60 -76 64 -18 Z" /><path d="M 30 -22 L 104 -14 L 98 -4 L 40 -10 Z" /></g>;
    case 'bushhat': return <g {...s}><path d="M -98 -30 Q 0 -54 98 -30 Q 100 -18 86 -18 Q 0 -36 -86 -18 Q -100 -18 -98 -30 Z" /><path d="M -58 -36 Q -56 -96 0 -96 Q 56 -96 58 -36 Z" /><path d="M -58 -44 L 58 -44" strokeWidth={9} stroke="#6b4a2e" /></g>;
  }
};

const Held: React.FC<{what: NonNullable<ToonFig['hold']>; x: number; y: number}> = ({what, x, y}) => {
  const s = {stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const};
  if (what === 'bag') return <g transform={`translate(${x} ${y})`}><path d="M -18 0 L 18 0 L 22 44 L -22 44 Z" fill="#e8b84a" {...s} /><path d="M -10 14 l 6 -4 l 6 4 l 6 -4" fill="none" {...s} /><circle cx={-6} cy={30} r={5} fill="#e05a6a" {...s} strokeWidth={2} /><circle cx={8} cy={28} r={5} fill="#5ab0e0" {...s} strokeWidth={2} /></g>;
  if (what === 'can') return <g transform={`translate(${x} ${y})`}><rect x={-22} y={0} width={44} height={56} rx={4} fill="#c8372d" {...s} /><path d="M 10 0 L 18 -14 L 24 -10 L 20 0" fill="#c8372d" {...s} /><rect x={-14} y={14} width={28} height={20} fill="#f2d24b" {...s} strokeWidth={2} /></g>;
  if (what === 'camera') return <g transform={`translate(${x} ${y - 20})`}><rect x={-34} y={0} width={68} height={42} rx={4} fill="#333" {...s} /><circle cx={-16} cy={-10} r={14} fill="#555" {...s} /><circle cx={16} cy={-10} r={14} fill="#555" {...s} /><path d="M 34 10 L 56 0 L 56 40 L 34 30 Z" fill="#555" {...s} /></g>;
  if (what === 'cap') return <g transform={`translate(${x} ${y - 10})`}><path d="M -30 0 L 0 -14 L 30 0 L 0 14 Z" fill="#222" {...s} /></g>;
  return <g transform={`translate(${x} ${y})`}><rect x={-24} y={0} width={48} height={34} rx={3} fill="#8a4a3a" {...s} /></g>;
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

export const Toon: React.FC<{f: ToonFig}> = ({f}) => {
  const fr = useCurrentFrame();
  const t = fr / FPS + f.x / 517;
  const l = LOOKS[f.who];
  const pose = f.pose || 'stand';
  const face = f.face || 'neutral';
  const s = (f.size || 1) * K;
  const moving = !f.still;
  const walking = pose === 'walk' || pose === 'wade';
  const sw = walking ? (pose === 'wade' ? 16 : 28) * Math.sin(t * (pose === 'wade' ? 4.2 : 7.5)) : 0;
  const br = moving ? 2.5 * Math.sin(t * 2.2) : 0;
  const bob = walking ? -Math.abs(Math.sin(t * (pose === 'wade' ? 4.2 : 7.5))) * 6 : 0;
  const blink = moving && (fr + Math.round(f.x)) % 110 < 4;

  // skeleton in local coords: feet at y=0
  let hip: [number, number] = [0, -120], legs: Array<[[number, number], [number, number], [number, number]]> = [];
  const LEG = 120;
  if (pose === 'sit') { hip = [0, -118]; legs = [[hip, [52, -112], [56, 0]], [hip, [44, -110], [40, 0]]]; }
  else if (pose === 'sitground') { hip = [0, -22]; legs = [[hip, [60, -60], [110, -6]], [hip, [70, -40], [124, -4]]]; }
  else if (pose === 'kneel') { hip = [0, -84]; legs = [[hip, [36, -20], [-30, 0]], [hip, [56, -70], [60, 0]]]; }
  else {
    const a1 = 10 + sw, a2 = -10 - sw;
    const k1 = end(hip[0], hip[1], LEG / 2, a1), k2 = end(hip[0], hip[1], LEG / 2, a2);
    legs = [[hip, k1, end(k1[0], k1[1], LEG / 2, a1 - Math.max(0, sw) * 0.6)], [hip, k2, end(k2[0], k2[1], LEG / 2, a2 + Math.max(0, -sw) * 0.6)]];
  }
  const sh: [number, number] = [hip[0], hip[1] - 112 + br];
  const headC: [number, number] = [sh[0], sh[1] - 78];
  // arms: [shoulder, elbow, hand]
  const arm = (deg: number, bend: number): [[number, number], [number, number], [number, number]] => {
    const e = end(sh[0], sh[1] + 6, 50, deg); return [[sh[0], sh[1] + 6], e, end(e[0], e[1], 48, deg + bend)];
  };
  let arms = [arm(28 - sw * 0.9, -6), arm(-28 + sw * 0.9, 6)];
  if (pose === 'sit' || pose === 'sitground') arms = [arm(22, 40), arm(-10, 50)];
  if (pose === 'point') arms = [arm(28, -6), arm(-100, 0)];
  if (pose === 'wave') arms = [arm(28, -6), arm(-150 + 18 * Math.sin(t * 8), -20)];
  if (pose === 'holdhead') arms = [arm(150, -100), arm(-150, 100)];
  if (pose === 'reach') arms = [arm(28, -6), arm(-120, 10)];
  if (pose === 'graduate') arms = [arm(28, -6), arm(-160, -10)];
  if (pose === 'fall') { const w = 30 * Math.sin(t * 9); arms = [arm(140 + w, 0), arm(-140 - w, 0)]; }
  if (f.sling) arms[1] = [[sh[0], sh[1] + 6], [sh[0] + 10, sh[1] + 56], [sh[0] - 30, sh[1] + 44]];

  const line = (p: [number, number][], k: string) => <polyline key={k} points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />;
  const shoe = (p: [number, number], k: string, bare?: boolean) => bare
    ? <ellipse key={k} cx={p[0] + 6} cy={p[1] - 3} rx={11} ry={6} fill={SKIN} stroke={INK} strokeWidth={4} />
    : <ellipse key={k} cx={p[0] + 8} cy={p[1] - 4} rx={15} ry={8} fill={f.who === 'juliane' ? '#f2efe6' : '#3a2c22'} stroke={INK} strokeWidth={4} />;

  // clothes: dress (trapezoid) or shirt + trousers
  const top = sh[1] - 4, waist = hip[1] - 6;
  const clothes = l.dress
    ? <path d={`M ${sh[0] - 26} ${top} L ${sh[0] + 26} ${top} L ${hip[0] + (pose === 'sit' ? 70 : 48)} ${hip[1] + (pose === 'sit' ? 6 : 40)} ${f.torn ? `l -12 -14 l -10 16 l -14 -12 l -12 14 l -16 -14 l -12 12` : ''} L ${hip[0] - 48} ${hip[1] + (pose === 'sit' ? 10 : 40)} Z`}
      fill={l.top} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    : <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
        <path d={`M ${sh[0] - 30} ${top} L ${sh[0] + 30} ${top} L ${hip[0] + 28} ${waist + 10} L ${hip[0] - 28} ${waist + 10} Z`} fill={l.top} />
      </g>;
  const trousers = !l.dress && legs.map((lg, i) => <polyline key={`tr${i}`} points={lg.map((q) => q.join(',')).join(' ')} fill="none" stroke={l.bottom || '#333'} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />);

  const body = (
    <g>
      {legs.map((lg, i) => line(lg, `l${i}`))}
      {trousers}
      {legs.map((lg, i) => shoe(lg[2], `s${i}`, f.who === 'juliane' && f.torn && i === 1))}
      {line([sh, hip], 'spine')}
      {clothes}
      {f.sling && <path d={`M ${sh[0] - 18} ${sh[1] - 2} L ${sh[0] + 30} ${sh[1] + 66} L ${sh[0] - 44} ${sh[1] + 54} Z`} fill="#f4f1ea" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
      {arms.map((a, i) => line(a, `a${i}`))}
      {arms.map((a, i) => <circle key={`h${i}`} cx={a[2][0]} cy={a[2][1]} r={10} fill={INK} />)}
      {f.hold && <Held what={f.hold} x={arms[1][2][0]} y={arms[1][2][1]} />}
      <g transform={`translate(${headC[0]} ${headC[1]})`}>
        <HairBack l={l} />
        <circle cx={0} cy={0} r={66} fill={SKIN} stroke={INK} strokeWidth={6} />
        {l.beard && <path d="M -50 20 Q 0 90 50 20 Q 30 50 0 50 Q -30 50 -50 20 Z" fill={l.hair} stroke={INK} strokeWidth={4} />}
        <FaceDraw face={face} blink={blink} glasses={f.glasses} t={t} />
        <HairFront l={l} />
        {f.torn && <g stroke="#b8484a" strokeWidth={3} opacity={0.8}><path d="M 30 -30 l 12 8" /><path d="M -40 30 l 8 6" /></g>}
      </g>
    </g>
  );

  let tr = `translate(${f.x} ${f.y + bob}) scale(${f.flip ? -s : s} ${s})`;
  if (pose === 'lie') tr = `translate(${f.x + 200 * s} ${f.y - 70 * s}) rotate(-90) scale(${s})`;
  if (pose === 'fall') tr = `translate(${f.x} ${f.y + 12 * Math.sin(t * 2)}) rotate(${(fr * 1.8) % 360}) scale(${s}) translate(0 200)`;
  const wl = f.y - 70 * s, cid = `wc${Math.round(f.x)}_${Math.round(f.y)}`;
  return (
    <g opacity={f.dim ? 0.55 : 1}>
      {pose !== 'fall' && pose !== 'lie' && !f.water && <ellipse cx={f.x} cy={f.y + 2} rx={70 * s} ry={13 * s} fill="rgba(0,0,0,.25)" />}
      {f.water && <defs><clipPath id={cid}><rect x={f.x - 600} y={-3000} width={1200} height={wl + 3000} /></clipPath></defs>}
      <g clipPath={f.water ? `url(#${cid})` : undefined}>
        <g transform={tr}>
          {(f.seat || pose === 'fall') && <SeatRow x={0} y={0} size={0.95} torn={f.torn} inner />}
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
