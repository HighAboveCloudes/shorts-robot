// "Explainer" style: black stage, spotlight, white stick figure, big headline with red keywords,
// one simple animated graphic per scene (counter, grid, bar, arrows). No stock footage needed.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, random} from 'remotion';
import '@fontsource/inter/800.css';
import '@fontsource/anton/400.css';

const RED = '#FF3348';
const FPS = 30;

export type Visual =
  | {type: 'figure'; pose?: 'stand' | 'walk' | 'sit' | 'lie' | 'climb' | 'fall'}
  | {type: 'number'; value: number; prefix?: string; suffix?: string; label?: string; plain?: boolean; from?: number}
  | {type: 'grid'; total?: number; red: number; label?: string}
  | {type: 'bar'; value: number; label?: string}
  | {type: 'arrows'; dir?: 'up' | 'down'}
  | {type: 'none'};
export type XLine = {text: string; s: number};
export type XScene = {s: number; e: number; lines: XLine[]; visual?: Visual};
export type ExplainerProps = {durationSec: number; series: string; voice: string; scenes: XScene[]};

const Words: React.FC<{text: string; size: number}> = ({text, size}) => (
  <>
    {text.split(' ').map((w, i) => {
      const hot = w.includes('*');
      return <span key={i} style={{color: hot ? RED : '#fff', marginRight: size * 0.22, display: 'inline-block'}}>{w.replace(/[*]/g, '')}</span>;
    })}
  </>
);

const Headline: React.FC<{lines: XLine[]; start: number; first: boolean}> = ({lines, start, first}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chars = lines.reduce((n, l) => n + l.text.length, 0);
  const size = first ? (chars > 70 ? 82 : 96) : chars > 90 ? 64 : chars > 60 ? 72 : 82;
  return (
    <div style={{position: 'absolute', top: first ? 300 : 330, left: 80, right: 80, textAlign: 'center', fontFamily: 'Inter', fontWeight: 800,
      fontSize: size, lineHeight: 1.12, letterSpacing: -1, textTransform: 'uppercase'}}>
      {lines.map((l, i) => {
        const at = Math.round((l.s - start) * fps);
        if (f < at - 2) return null;
        const p = spring({frame: f - at + 2, fps, config: {damping: 15, stiffness: 240, mass: 0.5}});
        return <div key={i} style={{opacity: p, transform: `translateY(${(1 - p) * 26}px) scale(${0.94 + 0.06 * p})`, marginBottom: 10}}><Words text={l.text} size={size} /></div>;
      })}
    </div>
  );
};

// ---------- stick figure ----------
const seg = (x1: number, y1: number, x2: number, y2: number, k: string) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} />;
const limb = (x: number, y: number, len: number, deg: number) => [x + len * Math.sin((deg * Math.PI) / 180), y + len * Math.cos((deg * Math.PI) / 180)];

const Figure: React.FC<{pose: string}> = ({pose}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const swing = pose === 'walk' || pose === 'climb' ? 28 * Math.sin(t * 7) : 0;
  const breathe = 2 * Math.sin(t * 2.5);
  const parts: React.ReactNode[] = [];
  let hipX = 100, hipY = 230, shY = 118 + breathe, headY = 62 + breathe;
  if (pose === 'sit') {
    hipY = 250;
    parts.push(seg(100, shY, 100, hipY, 'b'), seg(100, hipY, 165, hipY, 't1'), seg(165, hipY, 165, 360, 's1'),
      seg(100, shY + 12, 175, 185, 'a1'), seg(100, shY + 12, 165, 200, 'a2'));
    parts.push(<g key="desk" strokeWidth={8} opacity={0.75}>{seg(150, 192, 330, 192, 'd')}{seg(310, 192, 310, 370, 'dl')}{seg(60, 262, 60, 370, 'c')}{seg(60, 262, 110, 262, 'cs')}</g>);
    parts.push(<rect key="lap" x={190} y={150} width={90} height={42} rx={4} fill="#9fd6ff" opacity={0.25 + 0.1 * Math.sin(t * 3)} stroke="none" />);
  } else {
    const [l1x, l1y] = limb(hipX, hipY, 140, 12 + swing);
    const [l2x, l2y] = limb(hipX, hipY, 140, -12 - swing);
    const [a1x, a1y] = limb(100, shY + 10, 105, 24 - swing * 0.8);
    const [a2x, a2y] = limb(100, shY + 10, 105, -24 + swing * 0.8);
    parts.push(seg(100, shY, hipX, hipY, 'b'), seg(hipX, hipY, l1x, l1y, 'l1'), seg(hipX, hipY, l2x, l2y, 'l2'),
      seg(100, shY + 10, a1x, a1y, 'a1'), seg(100, shY + 10, a2x, a2y, 'a2'));
  }
  const body = (
    <g stroke="#fff" strokeWidth={13} strokeLinecap="round" fill="none">
      <circle cx={100} cy={headY} r={32} fill="#fff" stroke="none" />
      {parts}
    </g>
  );
  const scale = 1.55;
  if (pose === 'lie') {
    return (
      <svg width={700} height={420} viewBox="-150 0 500 420" style={{position: 'absolute', left: 190, top: 1110}}>
        <g transform="translate(330 250) rotate(-90) translate(-100 -230)">{body}</g>
        <g stroke="#fff" strokeWidth={8} opacity={0.75} strokeLinecap="round">{seg(-120, 300, 330, 300, 'bed')}{seg(-120, 300, -120, 380, 'b1')}{seg(330, 300, 330, 380, 'b2')}{seg(-120, 240, -120, 300, 'hb')}</g>
      </svg>
    );
  }
  const ph = pose === 'climb' ? Math.min(4, (t % 5) * 1.1) : 0;
  const climbX = pose === 'climb' ? -300 + 150 * ph : 0;
  const climbY = pose === 'climb' ? -80 * ph : 0;
  const fallRot = pose === 'fall' ? interpolate(f, [0, 18], [0, 75], {extrapolateRight: 'clamp'}) : 0;
  return (
    <>
      {pose === 'climb' && (
        <svg width={1080} height={600} style={{position: 'absolute', left: 0, top: 1000}} stroke="#fff" strokeWidth={8} opacity={0.6} fill="none">
          <polyline points="60,500 315,500 315,420 465,420 465,340 615,340 615,260 765,260 765,180 1020,180" />
        </svg>
      )}
      <svg width={200 * scale} height={400 * scale} viewBox="0 0 200 400"
        style={{position: 'absolute', left: 540 - 100 * scale + climbX, top: 1500 - 370 * scale + climbY, transform: `rotate(${fallRot}deg)`, transformOrigin: '50% 92%'}}>
        {body}
      </svg>
    </>
  );
};

// ---------- graphics ----------
const NumberViz: React.FC<{v: Extract<Visual, {type: 'number'}>}> = ({v}) => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [0, 24], [v.from ?? Math.floor(v.value * 0.8), v.value], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const pop = spring({frame: f - 24, fps: FPS, config: {damping: 9, stiffness: 200}});
  return (
    <div style={{position: 'absolute', top: 900, width: '100%', textAlign: 'center'}}>
      <div style={{fontFamily: 'Anton', fontSize: 330, lineHeight: 1, color: RED, transform: `scale(${1 + 0.06 * pop})`, textShadow: `0 0 60px ${RED}66`}}>
        {v.prefix || ''}{v.plain ? String(n) : n.toLocaleString('en-US')}{v.suffix || ''}
      </div>
      {v.label && <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 54, color: '#fff', textTransform: 'uppercase', marginTop: 10, letterSpacing: 2, padding: '0 80px'}}><Words text={v.label} size={54} /></div>}
    </div>
  );
};

const Mini: React.FC<{x: number; y: number; red: boolean; s: number}> = ({x, y, red, s}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={red ? RED : '#fff'} strokeWidth={9} strokeLinecap="round" fill="none" opacity={red ? 1 : 0.55}>
    <circle cx={0} cy={-38} r={13} fill={red ? RED : '#fff'} stroke="none" />
    <line x1={0} y1={-24} x2={0} y2={14} /><line x1={0} y1={14} x2={-12} y2={44} /><line x1={0} y1={14} x2={12} y2={44} />
    <line x1={0} y1={-16} x2={-14} y2={8} /><line x1={0} y1={-16} x2={14} y2={8} />
  </g>
);

const GridViz: React.FC<{v: Extract<Visual, {type: 'grid'}>}> = ({v}) => {
  const f = useCurrentFrame();
  const total = v.total || 20, cols = total <= 20 ? 5 : 10, rows = Math.ceil(total / cols);
  const shown = Math.round(interpolate(f, [8, 30], [0, v.red], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const cw = 820 / cols, ch = Math.min(130, 520 / rows), s = Math.min(1.3, ch / 100);
  return (
    <div style={{position: 'absolute', top: 880, width: '100%', textAlign: 'center'}}>
      <svg width={900} height={rows * ch + 40} viewBox={`0 0 900 ${rows * ch + 40}`}>
        {Array.from({length: total}).map((_, i) => <Mini key={i} x={40 + cw * (i % cols) + cw / 2} y={70 + ch * Math.floor(i / cols)} red={i < shown} s={s} />)}
      </svg>
      {v.label && <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 50, color: '#fff', textTransform: 'uppercase', letterSpacing: 2}}><Words text={v.label} size={50} /></div>}
    </div>
  );
};

const BarViz: React.FC<{v: Extract<Visual, {type: 'bar'}>}> = ({v}) => {
  const f = useCurrentFrame();
  const w = interpolate(f, [6, 36], [0, v.value], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 1050, left: 140, right: 140}}>
      <div style={{height: 70, border: '6px solid #fff', borderRadius: 40, padding: 8}}>
        <div style={{height: '100%', width: `${w}%`, background: RED, borderRadius: 30, boxShadow: `0 0 40px ${RED}88`}} />
      </div>
      <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 52, color: '#fff', textTransform: 'uppercase', textAlign: 'center', marginTop: 30, letterSpacing: 2}}>
        {Math.round(w)}%{v.label ? ' ' : ''}<Words text={v.label || ''} size={52} />
      </div>
    </div>
  );
};

const Arrows: React.FC<{dir: string}> = ({dir}) => {
  const f = useCurrentFrame();
  const up = dir === 'up';
  return (
    <svg width={600} height={420} style={{position: 'absolute', left: 240, top: 1000}}>
      {[0, 1, 2].map((i) => {
        const y = ((f * 6 + i * 140) % 420);
        const yy = up ? 420 - y : y;
        return <polygon key={i} points={up ? `${100 + i * 200},${yy - 40} ${60 + i * 200},${yy + 20} ${140 + i * 200},${yy + 20}` : `${100 + i * 200},${yy + 40} ${60 + i * 200},${yy - 20} ${140 + i * 200},${yy - 20}`}
          fill={RED} opacity={0.4 + 0.6 * Math.sin((y / 420) * Math.PI)} />;
      })}
    </svg>
  );
};

const Stage: React.FC = () => {
  const f = useCurrentFrame();
  const flick = 0.9 + 0.1 * Math.sin(f / 9) * Math.sin(f / 23);
  return (
    <AbsoluteFill style={{background: '#050505'}}>
      <AbsoluteFill style={{opacity: 0.55 * flick, background: 'radial-gradient(ellipse 60% 85% at 50% 0%, rgba(255,255,255,.22) 0%, rgba(255,255,255,.06) 45%, transparent 70%)'}} />
      <AbsoluteFill style={{opacity: 0.35 * flick, clipPath: 'polygon(40% 0, 60% 0, 88% 82%, 12% 82%)', background: 'linear-gradient(180deg, rgba(255,255,255,.28), rgba(255,255,255,.04))'}} />
      <div style={{position: 'absolute', top: 1500, left: 0, right: 0, height: 4, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)'}} />
      <div style={{position: 'absolute', top: 1470, left: 290, width: 500, height: 60, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,255,255,.18), transparent 70%)'}} />
      {new Array(24).fill(0).map((_, i) => {
        const r = (k: string) => random(`p${i}${k}`);
        const y = ((r('y') * 1500 - f * (0.6 + r('v'))) % 1500 + 1500) % 1500;
        return <div key={i} style={{position: 'absolute', left: 250 + r('x') * 580, top: y, width: 4, height: 4, borderRadius: 2, background: '#fff', opacity: 0.15 + 0.25 * r('o')}} />;
      })}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, transparent 55%, rgba(0,0,0,.8) 100%)'}} />
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{sc: XScene; first: boolean}> = ({sc, first}) => {
  const v = sc.visual || {type: 'figure', pose: 'stand'};
  return (
    <AbsoluteFill>
      <Headline lines={sc.lines} start={sc.s} first={first} />
      {v.type === 'figure' && <Figure pose={v.pose || 'stand'} />}
      {v.type === 'number' && <NumberViz v={v} />}
      {v.type === 'grid' && <GridViz v={v} />}
      {v.type === 'bar' && <BarViz v={v} />}
      {v.type === 'arrows' && <><Arrows dir={v.dir || 'down'} /></>}
    </AbsoluteFill>
  );
};

export const Explainer: React.FC<ExplainerProps> = (props) => {
  const f = useCurrentFrame();
  const cuts = props.scenes.slice(1).map((s) => Math.round(s.s * FPS));
  const flash = Math.max(0, ...cuts.map((c) => (f >= c && f < c + 4 ? 1 - (f - c) / 4 : 0)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Stage />
      {props.scenes.map((sc, i) => (
        <Sequence key={i} from={Math.round(sc.s * FPS)} durationInFrames={Math.max(1, Math.round((sc.e - sc.s) * FPS))}>
          <SceneView sc={sc} first={i === 0} />
        </Sequence>
      ))}
      <AbsoluteFill style={{background: '#fff', opacity: flash * 0.12}} />
      <div style={{position: 'absolute', top: 1640, width: '100%', textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: 28, letterSpacing: 8, color: '#fff', opacity: 0.35}}>{props.series}</div>
      <Audio src={staticFile(props.voice)} />
    </AbsoluteFill>
  );
};
