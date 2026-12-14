// Illustrated long-form 16:9: painted AI backgrounds (no people, made on the laptop) + code-drawn cartoon
// characters (Toon) + weather, a story map and a running DAY counter, so the story reads with the sound off.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import type {Word} from './Short';
import {Card, Chapter, Subs} from './Long';
import {GridViz, NumberViz, SVisual} from './LongStick';
import {K, SeatRow, Toon, ToonFig} from './Toon';

const FPS = 30;
const RED = '#FF3348';
const INK = '#1e1a17';

export type MapSpec = {stage?: 'home' | 'flight' | 'crash' | 'route'; progress?: number; from?: number;
  pins?: [number, number, string][]; path?: [number, number][]; bg?: string};
export type TScene = {s: number; e: number; bg?: string; figs?: ToonFig[]; fx?: string[]; cam?: string; day?: number; map?: MapSpec;
  visual?: SVisual; chapter?: {n: number; title: string}; card?: {big: string; small?: string; red?: boolean}; seats?: {x: number; y: number; size?: number; rot?: number}[]; canoe?: {x: number; y: number; size?: number};
  rope?: [number, number, number, number][]; raft?: {x: number; y: number; size?: number}; cat?: {x: number; y: number; size?: number};
  light?: number[]};   // light: per-channel multipliers that match the drawn characters to the background's light (longform.py)

// Close-up camera (cam "face"): push in on the lead character's head. Head height above the feet per pose, in Toon units.
const HEAD: Record<string, number> = {stand: 314, walk: 314, wade: 314, point: 314, wave: 314, holdhead: 314, reach: 314, graduate: 314,
  panic: 314, sit: 312, kneel: 278, sitground: 216, fish: 216};
export const faceBox = (sc: TScene, p: number) => {
  const lead = (sc.figs || []).filter((g) => HEAD[g.pose || 'stand'] !== undefined && !g.dim).sort((a, b) => (b.size || 1) - (a.size || 1))[0];
  if (!lead) return null;
  const s = (lead.size || 1) * K;
  const hx = lead.x, hy = lead.y - HEAD[lead.pose || 'stand'] * s;
  const Z = Math.min(2.2, Math.max(1.3, 324 / (132 * s))) * (1 + 0.04 * p);   // head about 30% of the frame height, slow push
  const tx = Math.min(0, Math.max(1920 - 1920 * Z, 960 - Z * hx));
  const ty = Math.min(0, Math.max(1080 - 1080 * Z, 430 - Z * hy));
  return {Z, tx, ty, x: tx + Z * hx};
};
export type LongToonProps = {durationSec: number; voice: string; words: Word[]; scenes: TScene[]; fadeIn?: number; subs?: boolean};

// ---------- weather / light ----------
const Fx: React.FC<{fx: string[]}> = ({fx}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const has = (k: string) => fx.includes(k);
  return (
    <>
      {has('dusk') && <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,140,60,.25), rgba(80,30,60,.25))', mixBlendMode: 'multiply'}} />}
      {has('dark') && <AbsoluteFill style={{background: 'radial-gradient(ellipse 55% 60% at 50% 62%, rgba(120,135,160,.25), rgba(20,30,50,.55) 100%)', mixBlendMode: 'multiply'}} />}
      {has('night') && <AbsoluteFill style={{background: 'radial-gradient(ellipse 55% 60% at 50% 62%, rgba(150,165,215,.55), rgba(10,20,55,.8) 100%)', mixBlendMode: 'multiply'}} />}  {/* moonlit centre keeps the characters readable */}
      {has('green') && <AbsoluteFill style={{background: 'rgba(60,120,60,.18)', mixBlendMode: 'multiply'}} />}
      {has('fog') && <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,255,255,.0), rgba(230,235,230,.35) 60%, rgba(255,255,255,.1))'}} />}
      {(has('rain') || has('storm')) && <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {new Array(110).fill(0).map((_, i) => {
          const x = random(`rx${i}`) * 2100 - 100, sp = 26 + 10 * random(`rv${i}`);
          const y = ((random(`ry${i}`) * 1200 + f * sp) % 1200) - 80;
          return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 46} stroke="#dfe9f2" strokeWidth={2.5} opacity={0.55} />;
        })}</svg>}
      {has('storm') && (f % 70 < 3 || (f % 70 > 7 && f % 70 < 9)) && <AbsoluteFill style={{background: '#fff', opacity: 0.55}} />}
      {has('debris') && <svg width={1920} height={1080} style={{position: 'absolute'}}>{new Array(18).fill(0).map((_, i) => {
        const a = random(`da${i}`) * 6.28, v = 8 + 14 * random(`dv${i}`), x = 1000 + Math.cos(a) * v * f, y = 480 + Math.sin(a) * v * f * 0.7 + 0.3 * f * f * 0.05;
        return <rect key={i} x={x} y={y} width={18 + 30 * random(`dw${i}`)} height={10 + 14 * random(`dh${i}`)} fill={i % 3 ? '#e9e6df' : '#9aa0a6'} stroke={INK} strokeWidth={3}
          transform={`rotate(${f * (5 + i)} ${x} ${y})`} />;
      })}</svg>}
      {has('snow') && <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {new Array(140).fill(0).map((_, i) => {
          const sp = 3 + 5 * random(`sv${i}`), x = (random(`sx${i}`) * 2100 + f * (6 + 4 * random(`sw${i}`)) + 30 * Math.sin(t * 1.5 + i)) % 2100 - 90;
          const y = ((random(`sy${i}`) * 1200 + f * sp) % 1200) - 60;
          return <circle key={i} cx={x} cy={y} r={2 + 3.5 * random(`sr${i}`)} fill="#fff" opacity={0.75} />;
        })}</svg>}
      {has('fireflies') && <svg width={1920} height={1080} style={{position: 'absolute'}}>{new Array(26).fill(0).map((_, i) =>
        <circle key={i} cx={random(`fx${i}`) * 1920 + 30 * Math.sin(t + i)} cy={300 + random(`fy${i}`) * 600 + 20 * Math.cos(t * 0.7 + i)} r={4}
          fill="#f6f2a0" opacity={0.4 + 0.4 * Math.sin(t * 3 + i)} />)}</svg>}
      {has('searchplane') && (() => {
        const x = ((f * 9) % 2600) - 340;
        return <svg width={1920} height={1080} style={{position: 'absolute'}}><g transform={`translate(${x} 120)`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
          <path d="M 0 30 L 170 26 Q 210 32 170 44 L 0 46 Z" fill="#e9e4da" /><path d="M 70 32 L 40 -14 L 62 -14 L 104 32 Z M 70 44 L 40 88 L 62 88 L 104 44 Z M 4 32 L -10 4 L 8 4 L 24 32" fill="#d23b33" />
          {[40, 70, 100, 130].map((wx) => <circle key={wx} cx={wx} cy={37} r={4} fill="#5a7b9a" strokeWidth={2} />)}</g></svg>;
      })()}
    </>
  );
};

// ---------- map (stylised Peru: coast, Andes, jungle) ----------
const MapView: React.FC<{m: MapSpec; len: number}> = ({m, len}) => {
  const f = useCurrentFrame();
  const lima = [520, 800], puc = [1380, 330], crash = [1230, 560], hut = [1490, 470], pang = [1210, 640];
  const stopAt = 0.82; // where the plane went down along the line
  const fl = m.stage === 'flight' ? interpolate(f, [10, len - 10], [0, stopAt * 0.9], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : m.stage === 'home' ? 0 : 1;
  const k = Math.min(fl, stopAt);
  const px = lima[0] + (crash[0] - lima[0]) * (k / stopAt), py = lima[1] + (crash[1] - lima[1]) * (k / stopAt);
  const river = `M ${crash[0]} ${crash[1]} C 1290 600, 1330 520, 1370 540 S 1440 520, ${hut[0]} ${hut[1]}`;
  const rp = m.stage === 'route' ? interpolate(f, [8, Math.max(9, len - 8)], [m.from ?? 0, m.progress ?? 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  const lab = (x: number, y: number, s: string, c = INK) => <text x={x} y={y} fontFamily="Inter" fontWeight={800} fontSize={34} fill={c} stroke="#f4ead2" strokeWidth={8} paintOrder="stroke" letterSpacing={3}>{s}</text>;
  return (
    <AbsoluteFill style={{background: '#8ec3d8'}}>
      <svg width={1920} height={1080}>
        <defs><pattern id="tree" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="20" cy="22" r="12" fill="#3f7d45" /><circle cx="48" cy="48" r="10" fill="#4b8c4f" /></pattern></defs>
        <path d="M 640 0 L 1920 0 L 1920 1080 L 820 1080 Q 700 900 560 860 Q 470 800 420 640 Q 380 420 520 200 Z" fill="#e8d9b0" stroke={INK} strokeWidth={6} />
        <path d="M 900 0 L 1920 0 L 1920 1080 L 1080 1080 Q 1000 800 1040 600 Q 1060 380 900 0 Z" fill="#5f9e5c" />
        <path d="M 900 0 L 1920 0 L 1920 1080 L 1080 1080 Q 1000 800 1040 600 Q 1060 380 900 0 Z" fill="url(#tree)" />
        {new Array(9).fill(0).map((_, i) => <path key={i} d={`M ${640 + i * 40} ${980 - i * 105} l 50 -90 l 50 90 Z`} fill="#a98a62" stroke={INK} strokeWidth={4} />)}
        <path d="M 1500 0 C 1460 200, 1420 300, 1400 340 S 1340 500, 1300 620 S 1280 900, 1320 1080" fill="none" stroke="#5aa6d1" strokeWidth={12} />
        <path d="M 1700 300 C 1600 380, 1540 430, 1490 470 C 1440 520, 1380 530, 1370 540" fill="none" stroke="#5aa6d1" strokeWidth={8} />
        {lab(60, 980, 'PACIFIC OCEAN', '#2b5d78')}{lab(700, 120, 'ANDES')}{lab(1560, 980, 'AMAZON RAINFOREST', '#1f4a23')}
        <circle cx={lima[0]} cy={lima[1]} r={14} fill={INK} />{lab(lima[0] - 140, lima[1] + 10, 'LIMA')}
        <circle cx={puc[0]} cy={puc[1]} r={14} fill={INK} />{lab(puc[0] + 24, puc[1] + 10, 'PUCALLPA')}
        {m.stage !== 'flight' || true ? <line x1={lima[0]} y1={lima[1]} x2={puc[0]} y2={puc[1]} stroke={INK} strokeWidth={5} strokeDasharray="16 14" opacity={m.stage === 'home' ? 0.5 : 0.35} /> : null}
        {m.stage === 'home' && <><circle cx={pang[0]} cy={pang[1]} r={12} fill="#f2d24b" stroke={INK} strokeWidth={4} />{lab(pang[0] - 250, pang[1] + 50, 'PANGUANA')}</>}
        {m.stage !== 'home' && <line x1={lima[0]} y1={lima[1]} x2={px} y2={py} stroke={RED} strokeWidth={7} />}
        {m.stage !== 'home' && fl < stopAt && <g transform={`translate(${px} ${py}) rotate(${Math.atan2(crash[1] - lima[1], crash[0] - lima[0]) * 57.3})`}>
          <path d="M -40 -6 L 30 -6 Q 46 0 30 6 L -40 6 Z M -6 -6 L -22 -36 L -8 -36 L 14 -6 Z M -6 6 L -22 36 L -8 36 L 14 6 Z" fill="#fff" stroke={INK} strokeWidth={4} /></g>}
        {fl >= stopAt && <g transform={`translate(${crash[0]} ${crash[1]})`} stroke={RED} strokeWidth={12} strokeLinecap="round"><line x1={-26} y1={-26} x2={26} y2={26} /><line x1={26} y1={-26} x2={-26} y2={26} /></g>}
        {fl >= stopAt && m.stage === 'crash' && lab(crash[0] - 190, crash[1] + 70, 'DEC 24, 1971', RED)}
        {m.stage === 'route' && <>
          <path d={river} fill="none" stroke="#2f7fb0" strokeWidth={10} />
          <path d={river} fill="none" stroke="#f2d24b" strokeWidth={10} pathLength={1} strokeDasharray={`${rp} 1`} />
          {rp > 0.98 && <><path d={`M ${hut[0] - 26} ${hut[1] - 10} L ${hut[0]} ${hut[1] - 34} L ${hut[0] + 26} ${hut[1] - 10} Z`} fill="#c49a5a" stroke={INK} strokeWidth={4} />{lab(hut[0] + 30, hut[1] - 40, 'HUT')}</>}
        </>}
      </svg>
    </AbsoluteFill>
  );
};

const Canoe: React.FC<{x: number; y: number; size?: number}> = ({x, y, size = 1}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y + 4 * Math.sin(f / 14)}) scale(${size})`} stroke={INK} strokeWidth={6} strokeLinejoin="round">
      <path d="M -520 -60 Q -470 30 -300 40 L 300 40 Q 470 30 520 -60 Q 0 -30 -520 -60 Z" fill="#7a4f2c" />
      <path d="M -480 -50 Q 0 -22 480 -50" fill="none" stroke="#a87545" strokeWidth={8} />
      <path d={`M -560 40 q 40 -14 80 0 t 80 0 M 380 44 q 40 -14 80 0 t 80 0`} fill="none" stroke="#d9c4a0" strokeWidth={4} />
    </g>
  );
};

const DayBadge: React.FC<{day: number}> = ({day}) => (
  <div style={{position: 'absolute', top: 40, left: 48, background: 'rgba(0,0,0,.72)', borderRadius: 14, padding: '10px 26px 8px', border: `3px solid ${RED}`}}>
    <span style={{fontFamily: 'Anton', fontSize: 54, color: '#fff', letterSpacing: 2}}>DAY <span style={{color: RED}}>{day}</span></span>
  </div>
);

// generic story map: a painted (text-free) map background + pins with labels + an animated route
const CustomMap: React.FC<{m: MapSpec; bg?: string; len: number}> = ({m, bg, len}) => {
  const f = useCurrentFrame();
  const path = m.path || [];
  const d = path.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
  const pr = interpolate(f, [10, Math.max(11, len - 10)], [m.from ?? 0, m.progress ?? 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lab = (x: number, y: number, s: string) => <text x={x} y={y} fontFamily="Inter" fontWeight={800} fontSize={40} fill={INK} stroke="#f4ead2" strokeWidth={9} paintOrder="stroke" letterSpacing={3} textAnchor="middle">{s}</text>;
  return (
    <AbsoluteFill style={{background: '#d9c9a0'}}>
      {bg && <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {d && <path d={d} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="16 14" opacity={0.45} />}
        {d && <path d={d} fill="none" stroke={RED} strokeWidth={9} pathLength={1} strokeDasharray={`${pr} 1`} strokeLinecap="round" />}
        {(m.pins || []).map(([x, y, s], i) => {
          const p = spring({frame: f - 6 - i * 12, fps: FPS, config: {damping: 12}});
          return <g key={i} transform={`translate(${x} ${y}) scale(${p})`}><circle r={16} fill={RED} stroke={INK} strokeWidth={5} />{lab(0, -34, s)}</g>;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Rope: React.FC<{r: [number, number, number, number]}> = ({r}) => {
  const f = useCurrentFrame();
  const [x1, y1, x2, y2] = r, sag = 10 * Math.sin(f / 20), mx = (x1 + x2) / 2 + sag, my = (y1 + y2) / 2 + Math.abs(x2 - x1) * 0.06;
  const dd = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
  return <g fill="none" strokeLinecap="round"><path d={dd} stroke={INK} strokeWidth={13} /><path d={dd} stroke="#e0a23a" strokeWidth={7} /><path d={dd} stroke="#a8641e" strokeWidth={7} strokeDasharray="6 10" /></g>;
};

const Raft: React.FC<{x: number; y: number; size?: number}> = ({x, y, size = 1}) => {
  const f = useCurrentFrame();
  const by = 6 * Math.sin(f / 18), rot = 2 * Math.sin(f / 25);
  return (
    <g transform={`translate(${x} ${y + by}) rotate(${rot}) scale(${size})`} stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <path d="M -300 0 L 300 0 L 280 40 L -280 40 Z" fill="#8a6a44" />
      {[-240, -160, -80, 0, 80, 160, 240].map((px) => <path key={px} d={`M ${px} 0 L ${px - 6} 40`} strokeWidth={3} />)}
      <path d="M -300 0 L 300 0" stroke="#b08a5a" strokeWidth={10} />
      <path d={`M -360 40 q 40 -14 80 0 t 80 0 t 80 0 M 200 44 q 40 -14 80 0 t 80 0 t 80 0`} fill="none" stroke="#e8f2f8" strokeWidth={5} opacity={0.8} />
    </g>
  );
};

const Cat: React.FC<{x: number; y: number; size?: number}> = ({x, y, size = 1}) => {
  const f = useCurrentFrame();
  const tail = 12 * Math.sin(f / 9);
  return (
    <g transform={`translate(${x} ${y}) scale(${size * 1.2})`} stroke={INK} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M 40 -30 Q 70 ${-50 + tail} 66 ${-80 + tail}`} fill="none" stroke="#e9e1d2" strokeWidth={12} /><path d={`M 40 -30 Q 70 ${-50 + tail} 66 ${-80 + tail}`} fill="none" strokeWidth={3} />
      <ellipse cx={10} cy={-30} rx={44} ry={30} fill="#e9e1d2" />
      <circle cx={-34} cy={-62} r={26} fill="#e9e1d2" />
      <path d="M -54 -80 L -52 -104 L -36 -86 M -26 -86 L -14 -104 L -12 -80" fill="#e9e1d2" />
      <circle cx={-42} cy={-64} r={3.5} fill={INK} /><circle cx={-26} cy={-64} r={3.5} fill={INK} />
      <path d="M -36 -54 l 2 3 l 2 -3" fill="none" strokeWidth={2.5} />
      <path d="M -20 -2 L -20 0 M 30 -2 L 30 0" strokeWidth={10} stroke="#e9e1d2" />
    </g>
  );
};

const SceneView: React.FC<{sc: TScene; len: number; idx: number}> = ({sc, len, idx}) => {
  const f = useCurrentFrame();
  if (sc.map && (sc.map.pins || sc.map.path)) return <CustomMap m={sc.map} bg={sc.bg} len={len} />;
  if (sc.map) return <MapView m={sc.map} len={len} />;
  const cam = sc.cam || (idx % 2 ? 'in' : 'out');
  const p = interpolate(f, [0, len], [0, 1]);
  let sc0 = 1.06, sc1 = 1.0, x0 = 0, x1 = 0;
  if (cam === 'none') { sc0 = sc1 = 1.0; }
  if (cam === 'in') { sc0 = 1.0; sc1 = 1.07; }
  if (cam === 'slow') { sc0 = 1.0; sc1 = 1.14; }
  if (cam === 'left') { sc0 = sc1 = 1.08; x0 = 40; x1 = -40; }
  if (cam === 'right') { sc0 = sc1 = 1.08; x0 = -40; x1 = 40; }
  const shake = cam === 'shake' ? `translate(${6 * Math.sin(f * 1.7)}px, ${5 * Math.sin(f * 2.3)}px)` : '';
  const zoom = sc0 + (sc1 - sc0) * p, tx = x0 + (x1 - x0) * p;
  const fb = cam === 'face' ? faceBox(sc, p) : null;
  const lt = sc.light && sc.light.length === 3 ? sc.light : null;
  return (
    <AbsoluteFill style={fb ? {transform: `translate(${fb.tx}px, ${fb.ty}px) scale(${fb.Z})`, transformOrigin: '0 0'}
      : {transform: `${shake} translateX(${tx}px) scale(${zoom})`, transformOrigin: '50% 62%'}}>
      {sc.bg ? <Img src={staticFile(sc.bg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: (sc.fx || []).includes('blur') ? 'blur(9px)' : fb ? 'blur(2px)' : undefined}} /> : <AbsoluteFill style={{background: '#0b0b0b'}} />}
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {lt && <defs><filter id={`lt${idx}`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={`${lt[0]} 0 0 0 0 0 ${lt[1]} 0 0 0 0 0 ${lt[2]} 0 0 0 0 0 1 0`} /></filter></defs>}
        <g filter={lt ? `url(#lt${idx})` : undefined}>
          {(sc.seats || []).map((s, i) => <SeatRow key={i} {...s} />)}
          {(sc.rope || []).map((r, i) => <Rope key={`r${i}`} r={r} />)}
          {sc.raft && <Raft {...sc.raft} />}
          {(sc.figs || []).map((fg, i) => <Toon key={i} f={fg} />)}
          {sc.canoe && <Canoe {...sc.canoe} />}
          {sc.cat && <Cat {...sc.cat} />}
        </g>
      </svg>
      <Fx fx={sc.fx || []} />
      {sc.visual && sc.visual.type !== 'scene' && <AbsoluteFill style={{background: 'rgba(0,0,0,.72)'}}>
        {sc.visual.type === 'number' ? <NumberViz v={sc.visual} /> : <GridViz v={sc.visual as Extract<SVisual, {type: 'grid'}>} />}
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

export const LongToon: React.FC<LongToonProps> = (p) => {
  const f = useCurrentFrame();
  const now = f / FPS;
  const cur = p.scenes.find((s) => now >= s.s && now < s.e);
  const hideSubs = p.subs === false || p.scenes.some((s) => (s.card && now >= s.s && now < s.e) || (s.chapter && !s.card && now >= s.s && now < s.s + 2.8));
  const fadeIn = p.fadeIn ? interpolate(f, [0, p.fadeIn * FPS], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  const pop = cur && cur.day ? spring({frame: f - Math.round(cur.s * FPS), fps: FPS, config: {damping: 14}}) : 1;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {p.scenes.map((sc, i) => {
        const from = Math.round(sc.s * FPS), len = Math.max(1, Math.round(sc.e * FPS) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={len}>
            <SceneView sc={sc} len={len} idx={i} />
            {sc.card && <Card {...sc.card} />}
            {sc.chapter && !sc.card && <Sequence durationInFrames={Math.min(len, 84)}><Chapter {...sc.chapter} /></Sequence>}
          </Sequence>
        );
      })}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 62%, rgba(0,0,0,.45) 100%)'}} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('grain.png')})`, opacity: 0.06, mixBlendMode: 'overlay'}} />
      {cur && cur.day && !cur.card && !cur.map && <div style={{transform: `scale(${0.9 + 0.1 * pop})`, transformOrigin: '0 0'}}><DayBadge day={cur.day} /></div>}
      {!hideSubs && <Subs words={p.words} />}
      <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />
      {p.voice && <Audio src={staticFile(p.voice)} />}
    </AbsoluteFill>
  );
};
