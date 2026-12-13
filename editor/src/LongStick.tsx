// Long-form 16:9 in the Shorts' stick-figure look: black stage, spotlight, white stick figures,
// simple white line-art props (jungle, river, plane, hut...), big-number / grid graphics, cards,
// chapter titles and subtitles. Everything is drawn in code: no footage or AI images needed.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, random} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import type {Word} from './Short';
import {Card, Chapter, Subs} from './Long';

const FPS = 30;
const RED = '#FF3348';
const W = 1920, FLOOR = 830;

export type Fig = {pose?: 'stand' | 'walk' | 'sit' | 'lie' | 'fall' | 'wade' | 'kneel'; x?: number; y?: number; size?: number;
  sling?: boolean; hair?: boolean; cap?: boolean; flip?: boolean; dim?: boolean; hold?: 'bag' | 'can' | 'torch'; seats?: boolean};
export type SVisual =
  | {type: 'scene'; figs?: Fig[]; set?: string[]; zoom?: 'in' | 'out' | 'slow'}
  | {type: 'number'; value: number; prefix?: string; suffix?: string; label?: string; plain?: boolean; from?: number}
  | {type: 'grid'; total: number; red: number; label?: string};
export type SScene = {s: number; e: number; visual?: SVisual; chapter?: {n: number; title: string}; card?: {big: string; small?: string; red?: boolean}};
export type LongStickProps = {durationSec: number; series: string; voice: string; words: Word[]; scenes: SScene[]; fadeIn?: number};

const L = (x1: number, y1: number, x2: number, y2: number, k?: string) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} />;
const limb = (x: number, y: number, len: number, deg: number) => [x + len * Math.sin((deg * Math.PI) / 180), y + len * Math.cos((deg * Math.PI) / 180)];

// ---------- stick figure (local 200x400 box, feet at y=370) ----------
const Body: React.FC<{f: Fig; t: number}> = ({f, t}) => {
  const pose = f.pose || 'stand';
  const walking = pose === 'walk' || pose === 'wade';
  const swing = walking ? (pose === 'wade' ? 14 : 26) * Math.sin(t * (pose === 'wade' ? 4 : 7)) : 0;
  const br = 2 * Math.sin(t * 2.5);
  const parts: React.ReactNode[] = [];
  let shY = 118 + br, headY = 62 + br;
  const hip = {x: 100, y: 230};
  if (pose === 'sit' || pose === 'kneel') {
    hip.y = pose === 'sit' ? 300 : 270; shY = hip.y - 112 + br; headY = shY - 56;
    if (pose === 'sit') parts.push(L(100, hip.y, 175, hip.y + 10, 't1'), L(175, hip.y + 10, 190, 370, 's1'), L(100, hip.y, 160, hip.y + 25, 't2'), L(160, hip.y + 25, 165, 370, 's2'));
    else parts.push(L(100, hip.y, 150, 330, 't1'), L(150, 330, 150, 370, 's1'), L(100, hip.y, 70, 370, 't2'), L(70, 370, 20, 370, 's2'));
  } else {
    const [l1x, l1y] = limb(hip.x, hip.y, 140, 12 + swing);
    const [l2x, l2y] = limb(hip.x, hip.y, 140, -12 - swing);
    parts.push(L(hip.x, hip.y, l1x, l1y, 'l1'), L(hip.x, hip.y, l2x, l2y, 'l2'));
  }
  parts.push(L(100, shY, hip.x, hip.y, 'b'));
  // arms
  const armSwing = walking ? swing * 0.8 : pose === 'fall' ? 70 + 30 * Math.sin(t * 9) : 0;
  const [a1x, a1y] = limb(100, shY + 10, 105, 24 - armSwing);
  parts.push(L(100, shY + 10, a1x, a1y, 'a1'));
  if (f.sling) {
    parts.push(L(100, shY + 10, 125, shY + 70, 'a2u'), L(125, shY + 70, 75, shY + 62, 'a2l'));
    parts.push(<path key="sl" d={`M 95 ${shY - 4} L 130 ${shY + 78} L 68 ${shY + 70} Z`} strokeWidth={6} opacity={0.7} />);
  } else {
    const [a2x, a2y] = limb(100, shY + 10, 105, -24 + (pose === 'fall' ? -armSwing : armSwing));
    parts.push(L(100, shY + 10, a2x, a2y, 'a2'));
    if (f.hold) {
      const [hx, hy] = [a2x, a2y];
      parts.push(f.hold === 'bag' ? <rect key="h" x={hx - 14} y={hy} width={28} height={30} rx={6} strokeWidth={6} />
        : f.hold === 'can' ? <rect key="h" x={hx - 16} y={hy} width={32} height={42} rx={3} strokeWidth={6} />
        : <g key="h"><rect x={hx - 7} y={hy - 4} width={14} height={34} rx={3} strokeWidth={6} /><circle cx={hx} cy={hy - 14} r={10} fill="#fff" opacity={0.3 + 0.2 * Math.sin(t * 8)} stroke="none" /></g>);
    }
  }
  return (
    <g stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx={100} cy={headY} r={32} fill="#fff" stroke="none" />
      {f.hair && <path d={`M 68 ${headY - 6} Q 60 ${headY + 40} 74 ${headY + 70} M 132 ${headY - 6} Q 140 ${headY + 40} 126 ${headY + 70}`} strokeWidth={9} />}
      {f.cap && <g strokeWidth={0} fill="#fff"><path d={`M 48 ${headY - 34} L 100 ${headY - 52} L 152 ${headY - 34} L 100 ${headY - 18} Z`} /><rect x={86} y={headY - 40} width={28} height={14} /></g>}
      {parts}
    </g>
  );
};

const Seats: React.FC = () => (
  <g stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.8}>
    {[0, 1, 2].map((i) => <g key={i}><path d={`M ${-60 + i * 110} 230 L ${-60 + i * 110} 120 Q ${-60 + i * 110} 100 ${-40 + i * 110} 100 L ${0 + i * 110} 100`} /></g>)}
    {L(-70, 235, 280, 235)}{L(-40, 235, -40, 300)}{L(250, 235, 250, 300)}
  </g>
);

const Figure: React.FC<{f: Fig}> = ({f}) => {
  const fr = useCurrentFrame();
  const t = fr / FPS + (f.x || 0) / 300;
  const s = (f.size || 1) * 1.3;
  const cx = W / 2 + (f.x || 0), base = FLOOR + (f.y || 0);
  const pose = f.pose || 'stand';
  let tr = `translate(${cx - 100 * s} ${base - 370 * s}) scale(${f.flip ? -s : s} ${s})${f.flip ? ' translate(-200 0)' : ''}`;
  if (pose === 'lie') tr = `translate(${cx - 200 * s} ${base + 75 * s}) rotate(-90) scale(${s})`;
  if (pose === 'fall') {
    const rot = (fr * 2.2) % 360;
    tr = `translate(${cx} ${base - 330 + 10 * Math.sin(t * 2)}) rotate(${rot}) scale(${0.8 * s}) translate(-100 -230)`;
  }
  return (
    <g transform={tr} opacity={f.dim ? 0.45 : 1}>
      {(f.seats || pose === 'fall') && <g transform="translate(0 20)"><Seats /></g>}
      <Body f={f} t={t} />
    </g>
  );
};

// ---------- props ----------
const Tree: React.FC<{x: number; h: number; k: number; t: number}> = ({x, h, k, t}) => {
  const sway = 4 * Math.sin(t * 0.8 + k);
  return (
    <g stroke="#fff" strokeWidth={7} fill="none" opacity={0.55} strokeLinecap="round">
      <path d={`M ${x} ${FLOOR} Q ${x + 10} ${FLOOR - h / 2} ${x + sway} ${FLOOR - h}`} />
      {[0, 1, 2].map((j) => <ellipse key={j} cx={x + sway + (j - 1) * 70} cy={FLOOR - h - 20 + (j % 2) * 30} rx={95} ry={55} />)}
      <path d={`M ${x + sway - 40} ${FLOOR - h + 20} Q ${x - 50} ${FLOOR - h / 2} ${x - 30 + sway} ${FLOOR - h / 3}`} strokeWidth={4} opacity={0.7} />
    </g>
  );
};

const Props: React.FC<{set: string[]}> = ({set}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const has = (k: string) => set.includes(k);
  const out: React.ReactNode[] = [];
  if (has('city')) out.push(<g key="city" stroke="#fff" strokeWidth={6} fill="none" opacity={0.45}>
    <polyline points={`120,${FLOOR} 120,560 260,560 260,640 360,640 360,480 470,480 470,600 560,600 560,${FLOOR}`} />
    <polyline points={`1360,${FLOOR} 1360,600 1450,600 1450,500 1560,500 1560,620 1680,620 1680,540 1800,540 1800,${FLOOR}`} /></g>);
  if (has('station')) out.push(<g key="st" stroke="#fff" strokeWidth={7} fill="none" opacity={0.6} strokeLinejoin="round">
    <polyline points={`1350,${FLOOR} 1350,640 1700,640 1700,${FLOOR}`} /><polyline points="1310,650 1525,520 1740,650" /><rect x={1480} y={700} width={90} height={130} /></g>);
  if (has('jungle') || has('canopy')) {
    [[180, 430, 0], [420, 520, 1], [1500, 480, 2], [1760, 420, 3]].forEach(([x, h, k]) => out.push(<Tree key={`t${k}`} x={x} h={h} k={k} t={t} />));
    out.push(<g key="vines" stroke="#fff" strokeWidth={4} fill="none" opacity={0.35}>{[300, 640, 1290, 1620].map((x, i) =>
      <path key={i} d={`M ${x} 0 Q ${x + 30 * Math.sin(t + i)} 180 ${x - 10} ${300 + i * 40}`} />)}</g>);
  }
  if (has('canopy')) out.push(<g key="can" stroke="#fff" strokeWidth={6} fill="none" opacity={0.5}>{new Array(11).fill(0).map((_, i) =>
    <ellipse key={i} cx={i * 190 + 20} cy={40 + (i % 2) * 50} rx={150} ry={80} />)}</g>);
  if (has('river') || has('stream')) {
    const top = has('river') ? 760 : 800, n = has('river') ? 4 : 2;
    out.push(<g key="riv" stroke="#9fd6ff" strokeWidth={has('river') ? 6 : 4} fill="none" opacity={0.55}>
      {new Array(n).fill(0).map((_, j) => {
        const y = top + j * 26, ph = t * 2 + j;
        const d = new Array(25).fill(0).map((__, i) => `${i === 0 ? 'M' : 'L'} ${i * 80} ${y + 6 * Math.sin(i * 0.9 + ph)}`).join(' ');
        return <path key={j} d={d} />;
      })}</g>);
  }
  if (has('caiman')) {
    const x = 1350 + 20 * Math.sin(t * 0.7);
    out.push(<g key="cai" stroke="#fff" strokeWidth={6} fill="none" opacity={0.75} strokeLinecap="round">
      <path d={`M ${x} 770 Q ${x + 120} 735 ${x + 260} 760 L ${x + 380} 768 L ${x + 260} 778 Q ${x + 120} 790 ${x} 770`} />
      <circle cx={x + 300} cy={757} r={6} fill="#fff" />{[0, 1, 2, 3].map((i) => L(x + 60 + i * 50, 748, x + 75 + i * 50, 738, `sc${i}`))}</g>);
  }
  if (has('stingray')) out.push(<g key="ray" stroke="#fff" strokeWidth={5} fill="none" opacity={0.6}>
    <path d="M 560 815 Q 640 770 720 815 Q 640 840 560 815" /><path d={`M 720 815 Q 780 ${812 + 10 * Math.sin(t * 3)} 840 820`} /></g>);
  if (has('rain') || has('storm')) out.push(<g key="rain" stroke="#fff" strokeWidth={3} opacity={0.3}>{new Array(70).fill(0).map((_, i) => {
    const x = random(`rx${i}`) * W, y = ((random(`ry${i}`) * 1100 + f * (22 + 8 * random(`rv${i}`))) % 1100) - 60;
    return L(x, y, x - 10, y + 40, `r${i}`);
  })}</g>);
  if (has('storm')) {
    const flash = (f % 75) < 3 ? 1 : 0;
    out.push(<rect key="fl" x={0} y={0} width={1920} height={1080} fill="#fff" opacity={0.18 * flash} />);
    if ((f % 75) < 6) out.push(<polyline key="bolt" points="1300,0 1240,160 1300,170 1210,360" stroke="#fff" strokeWidth={8} fill="none" opacity={0.9} />);
  }
  if (has('plane')) {
    const sh = has('storm') ? 6 * Math.sin(t * 25) : 0;
    out.push(<g key="pl" transform={`translate(${sh} ${has('storm') ? 4 * Math.sin(t * 19) : 0})`} stroke="#fff" strokeWidth={8} fill="none" strokeLinejoin="round" opacity={0.85}>
      <path d="M 380 420 L 1400 420 Q 1560 430 1560 470 Q 1560 510 1400 520 L 380 520 L 300 420 Z" />
      <path d="M 860 520 L 760 680 L 840 680 L 1000 520" /><path d="M 860 420 L 780 300 L 850 300 L 980 420" /><path d="M 330 420 L 300 320 L 360 320 L 420 420" />
      {new Array(11).fill(0).map((_, i) => <circle key={i} cx={480 + i * 80} cy={460} r={11} strokeWidth={5} />)}</g>);
  }
  if (has('cabin')) out.push(<g key="cab" stroke="#fff" strokeWidth={7} fill="none" opacity={0.5}>
    <path d="M 0 140 Q 960 40 1920 140" /><path d="M 0 900 Q 960 1000 1920 900" />
    {[260, 600, 1320, 1660].map((x, i) => <rect key={i} x={x - 55} y={260} width={110} height={150} rx={50} />)}</g>);
  if (has('treetops')) out.push(<g key="tt" stroke="#fff" strokeWidth={6} fill="none" opacity={0.5}>{new Array(14).fill(0).map((_, i) =>
    <g key={i}><circle cx={i * 150 + 40} cy={950 - 0.6 * f % 40} r={70} /><circle cx={i * 150 + 100} cy={990 - 0.6 * f % 40} r={55} /></g>)}</g>);
  if (has('clouds')) out.push(<g key="cl" stroke="#fff" strokeWidth={5} fill="none" opacity={0.3}>{[0, 1, 2, 3].map((i) => {
    const y = ((i * 300 - f * 9) % 1300 + 1300) % 1300 - 100;
    return <path key={i} d={`M ${200 + i * 420} ${y} q 60 -60 120 0 q 60 -50 120 0 q 50 40 -20 50 l -200 0 q -60 -10 -20 -50`} />;
  })}</g>);
  if (has('searchplane')) {
    const x = ((f * 7) % 2400) - 240;
    out.push(<g key="sp" transform={`translate(${x} 110)`} stroke="#fff" strokeWidth={6} fill="none" opacity={0.6}>
      <path d="M 0 30 L 160 30 Q 200 35 160 45 L 0 45 Z" /><path d="M 70 30 L 50 -20 M 70 45 L 50 95 M 10 30 L 0 5" /></g>);
  }
  if (has('hut')) out.push(<g key="hut" stroke="#fff" strokeWidth={7} fill="none" opacity={0.7} strokeLinejoin="round">
    <path d="M 1250 600 L 1500 480 L 1750 600 Z" />{[0, 1, 2, 3, 4, 5].map((i) => L(1290 + i * 80, 590, 1330 + i * 70, 520, `h${i}`))}
    {L(1290, 600, 1290, FLOOR)}{L(1710, 600, 1710, FLOOR)}</g>);
  if (has('canoe')) out.push(<g key="can" transform={`translate(${-100 + ((f * 2) % 200)} ${3 * Math.sin(t * 2)})`} stroke="#fff" strokeWidth={8} fill="none" opacity={0.85}>
    <path d="M 560 800 Q 960 880 1360 800 L 1320 840 Q 960 900 600 840 Z" /></g>);
  if (has('wreck')) out.push(<g key="wr" stroke="#fff" strokeWidth={7} fill="none" opacity={0.6} strokeLinejoin="round">
    <path d={`M 1250 ${FLOOR} L 1280 640 L 1700 600 L 1760 680 L 1720 ${FLOOR}`} /><path d="M 1330 650 L 1360 700 M 1480 640 L 1450 720 M 1600 630 L 1640 690" />
    {[1360, 1460, 1560, 1660].map((x, i) => <circle key={i} cx={x} cy={700} r={14} strokeWidth={5} />)}</g>);
  if (has('hospital')) out.push(<g key="hos" stroke="#fff" strokeWidth={7} fill="none" opacity={0.6}>
    <rect x={1320} y={460} width={420} height={370} /><path d="M 1505 520 h 50 v 50 h 50 v 50 h -50 v 50 h -50 v -50 h -50 v -50 h 50 z" stroke={RED} /></g>);
  if (has('camera')) out.push(<g key="cam" stroke="#fff" strokeWidth={7} fill="none" opacity={0.7}>
    <rect x={1380} y={560} width={180} height={110} rx={10} /><circle cx={1420} cy={530} r={34} /><circle cx={1510} cy={530} r={34} />
    <path d="M 1560 590 L 1640 560 L 1640 670 L 1560 640" />{L(1470, 670, 1430, FLOOR)}{L(1470, 670, 1510, FLOOR)}</g>);
  if (has('bat')) {
    const y = 300 + 30 * Math.sin(t * 2);
    out.push(<g key="bat" stroke="#fff" strokeWidth={6} fill="none" opacity={0.7} transform={`translate(${1400 + 80 * Math.sin(t)} ${y})`}>
      <path d={`M 0 0 Q 40 ${-30 - 15 * Math.sin(t * 12)} 80 -10 Q 100 10 120 -10 Q 160 ${-30 - 15 * Math.sin(t * 12)} 200 0 Q 150 10 100 30 Q 50 10 0 0`} /></g>);
  }
  return <svg width={1920} height={1080} style={{position: 'absolute'}}>{out}</svg>;
};

// ---------- graphics ----------
const Words: React.FC<{text: string; size: number}> = ({text, size}) => (
  <>{text.split(' ').map((w, i) => <span key={i} style={{color: w.includes('*') ? RED : '#fff', marginRight: size * 0.22, display: 'inline-block'}}>{w.replace(/[*]/g, '')}</span>)}</>
);

export const NumberViz: React.FC<{v: Extract<SVisual, {type: 'number'}>}> = ({v}) => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [0, 30], [v.from ?? 0, v.value], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const pop = spring({frame: f - 30, fps: FPS, config: {damping: 9, stiffness: 200}});
  return (
    <div style={{position: 'absolute', top: 220, width: '100%', textAlign: 'center'}}>
      <div style={{fontFamily: 'Anton', fontSize: 300, lineHeight: 1, color: RED, transform: `scale(${1 + 0.06 * pop})`, textShadow: `0 0 60px ${RED}66`}}>
        {v.prefix || ''}{v.plain ? String(n) : n.toLocaleString('en-US')}{v.suffix || ''}
      </div>
      {v.label && <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 56, color: '#fff', textTransform: 'uppercase', marginTop: 16, letterSpacing: 3}}><Words text={v.label} size={56} /></div>}
    </div>
  );
};

const Mini: React.FC<{x: number; y: number; red: boolean; s: number}> = ({x, y, red, s}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={red ? RED : '#fff'} strokeWidth={9} strokeLinecap="round" fill="none" opacity={red ? 1 : 0.45}>
    <circle cx={0} cy={-38} r={13} fill={red ? RED : '#fff'} stroke="none" />
    <line x1={0} y1={-24} x2={0} y2={14} /><line x1={0} y1={14} x2={-12} y2={44} /><line x1={0} y1={14} x2={12} y2={44} />
    <line x1={0} y1={-16} x2={-14} y2={8} /><line x1={0} y1={-16} x2={14} y2={8} />
  </g>
);

export const GridViz: React.FC<{v: Extract<SVisual, {type: 'grid'}>}> = ({v}) => {
  const f = useCurrentFrame();
  const cols = v.total > 40 ? 23 : 10, rows = Math.ceil(v.total / cols);
  const shown = interpolate(f, [10, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cw = 1500 / cols, ch = Math.min(150, 560 / rows), s = Math.min(1.2, ch / 100);
  return (
    <div style={{position: 'absolute', top: 160, width: '100%', textAlign: 'center'}}>
      <svg width={1600} height={rows * ch + 40}>
        {Array.from({length: v.total}).map((_, i) => <Mini key={i} x={50 + cw * (i % cols) + cw / 2} y={70 + ch * Math.floor(i / cols)}
          red={i < v.red && shown > 0.99} s={s} />)}
      </svg>
      {v.label && <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 54, color: '#fff', textTransform: 'uppercase', letterSpacing: 3, marginTop: 10}}><Words text={v.label} size={54} /></div>}
    </div>
  );
};

// ---------- stage ----------
const Stage: React.FC = () => {
  const f = useCurrentFrame();
  const flick = 0.9 + 0.1 * Math.sin(f / 9) * Math.sin(f / 23);
  return (
    <AbsoluteFill style={{background: '#050505'}}>
      <AbsoluteFill style={{opacity: 0.55 * flick, background: 'radial-gradient(ellipse 45% 90% at 50% 0%, rgba(255,255,255,.2) 0%, rgba(255,255,255,.05) 45%, transparent 70%)'}} />
      <AbsoluteFill style={{opacity: 0.3 * flick, clipPath: 'polygon(42% 0, 58% 0, 72% 78%, 28% 78%)', background: 'linear-gradient(180deg, rgba(255,255,255,.26), rgba(255,255,255,.03))'}} />
      <div style={{position: 'absolute', top: FLOOR, left: 0, right: 0, height: 4, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)'}} />
      <div style={{position: 'absolute', top: FLOOR - 30, left: 710, width: 500, height: 60, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,255,255,.16), transparent 70%)'}} />
      {new Array(30).fill(0).map((_, i) => {
        const r = (k: string) => random(`p${i}${k}`);
        const y = ((r('y') * FLOOR - f * (0.6 + r('v'))) % FLOOR + FLOOR) % FLOOR;
        return <div key={i} style={{position: 'absolute', left: 300 + r('x') * 1320, top: y, width: 4, height: 4, borderRadius: 2, background: '#fff', opacity: 0.12 + 0.22 * r('o')}} />;
      })}
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{sc: SScene; len: number; idx: number}> = ({sc, len, idx}) => {
  const f = useCurrentFrame();
  const v: SVisual = sc.visual || {type: 'scene', figs: [{pose: 'stand'}]};
  if (v.type === 'number') return <NumberViz v={v} />;
  if (v.type === 'grid') return <GridViz v={v} />;
  const zoom = v.zoom === 'in' ? interpolate(f, [0, len], [1.0, 1.09]) : v.zoom === 'slow' ? interpolate(f, [0, len], [1.0, 1.12]) : v.zoom === 'out' ? interpolate(f, [0, len], [1.08, 1.0])
    : interpolate(f, [0, len], idx % 2 ? [1.0, 1.04] : [1.04, 1.0]);
  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 60%'}}>
      <Props set={v.set || []} />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {(v.figs || [{pose: 'stand'}]).map((fg, i) => <Figure key={i} f={fg} />)}
        {(v.set || []).includes('wade') || (v.figs || []).some((x) => x.pose === 'wade') ? (
          <rect x={0} y={FLOOR - 95} width={1920} height={200} fill="url(#water)" />) : null}
        <defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050505" stopOpacity="0.2" /><stop offset="0.25" stopColor="#050505" stopOpacity="0.95" /><stop offset="1" stopColor="#050505" /></linearGradient></defs>
      </svg>
      {((v.set || []).includes('wade') || (v.figs || []).some((x) => x.pose === 'wade')) && <Props set={['river']} />}
    </AbsoluteFill>
  );
};

export const LongStick: React.FC<LongStickProps> = (p) => {
  const f = useCurrentFrame();
  const now = f / FPS;
  const cuts = p.scenes.slice(1).map((s) => Math.round(s.s * FPS));
  const flash = Math.max(0, ...cuts.map((c) => (f >= c && f < c + 4 ? 1 - (f - c) / 4 : 0)));
  const hideSubs = p.scenes.some((s) => (s.card && now >= s.s && now < s.e) || (s.chapter && !s.card && now >= s.s && now < s.s + 2.8));
  const fadeIn = p.fadeIn ? interpolate(f, [0, p.fadeIn * FPS], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Stage />
      {p.scenes.map((sc, i) => {
        const len = Math.max(1, Math.round(sc.e * FPS) - Math.round(sc.s * FPS));
        return (
          <Sequence key={i} from={Math.round(sc.s * FPS)} durationInFrames={len}>
            {!sc.card && <SceneView sc={sc} len={len} idx={i} />}
            {sc.card && <Card {...sc.card} />}
            {sc.chapter && !sc.card && <Sequence durationInFrames={Math.min(len, 84)}><Chapter {...sc.chapter} /></Sequence>}
          </Sequence>
        );
      })}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.75) 100%)'}} />
      <AbsoluteFill style={{background: '#fff', opacity: flash * 0.08}} />
      {!hideSubs && <Subs words={p.words} />}
      <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />
      {p.voice && <Audio src={staticFile(p.voice)} />}
    </AbsoluteFill>
  );
};
