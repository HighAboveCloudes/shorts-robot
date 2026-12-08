import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, random} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';

const ANTON = 'Anton';
const INTER = 'Inter';
export const FPS = 30;

export type Word = {t: string; s: number; e: number; emph: boolean};
export type Bg = {kind: 'procedural'; palette: number} | {kind: 'image'; src: string} | {kind: 'video'; src: string};
export type Scene = {s: number; e: number; bg: Bg};
export type ShortProps = {
  durationSec: number; series: string; voice: string; music: string;
  sfx: {src: string; at: number; vol: number}[];
  words: Word[]; scenes: Scene[];
};

// Signature colours: deep night blues + warm gold highlight
const GOLD = '#FFC93C';
const PALETTES = [
  ['#0b1026', '#2b1b4d', '#ff8a3d'],
  ['#050b14', '#0f3a5f', '#58c4ff'],
  ['#140606', '#4a1010', '#ff5a36'],
  ['#07120c', '#123d2a', '#7dffb0'],
  ['#0d0d0d', '#33261a', '#ffc93c'],
];

const Procedural: React.FC<{palette: number; seed: string; len: number}> = ({palette, seed, len}) => {
  const f = useCurrentFrame();
  const [a, b, glow] = PALETTES[palette % PALETTES.length];
  const t = f / len;
  const gx = 50 + 25 * Math.sin(f / 70 + random(seed) * 6);
  const gy = 40 + 20 * Math.cos(f / 90 + random(seed + 'y') * 6);
  const particles = new Array(70).fill(0).map((_, i) => {
    const r = (k: string) => random(`${seed}-${i}-${k}`);
    const speed = 0.4 + r('v') * 1.6;
    const y = ((r('y') * 1920 - f * speed * 2) % 1920 + 1920) % 1920;
    const x = r('x') * 1080 + 30 * Math.sin(f / 40 + r('p') * 10);
    const size = 2 + r('s') * 6;
    const op = 0.15 + 0.5 * r('o') * (0.6 + 0.4 * Math.sin(f / 15 + r('q') * 10));
    return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: glow, opacity: op, filter: `blur(${size > 5 ? 2 : 0}px)`, boxShadow: `0 0 ${size * 3}px ${glow}`}} />;
  });
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at ${gx}% ${gy}%, ${b} 0%, ${a} 65%)`}}>
      {/* light rays */}
      <AbsoluteFill style={{opacity: 0.18 + 0.1 * Math.sin(f / 30), background: `conic-gradient(from ${200 + t * 40}deg at 50% -10%, transparent 0deg, ${glow}55 8deg, transparent 16deg, transparent 30deg, ${glow}33 36deg, transparent 44deg, transparent 360deg)`, mixBlendMode: 'screen'}} />
      {particles}
    </AbsoluteFill>
  );
};

const SceneBg: React.FC<{scene: Scene; idx: number}> = ({scene, idx}) => {
  const f = useCurrentFrame();
  const len = Math.max(1, Math.round((scene.e - scene.s) * FPS));
  const zoom = interpolate(f, [0, len], [1.08, 1.2]);
  const punch = interpolate(f, [0, 6], [1.12, 1], {extrapolateRight: 'clamp'});
  const media = scene.bg.kind === 'image'
    ? <Img src={staticFile(scene.bg.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    : scene.bg.kind === 'video'
      ? <OffthreadVideo src={staticFile(scene.bg.src)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      : <Procedural palette={scene.bg.palette} seed={`s${idx}`} len={len} />;
  return (
    <AbsoluteFill style={{transform: `scale(${zoom * punch}) translateX(${(idx % 2 ? -1 : 1) * interpolate(f, [0, len], [0, 1.5])}%)`}}>
      {media}
      {scene.bg.kind !== 'procedural' && <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.15) 40%, rgba(0,0,0,.55) 100%)'}} />}
    </AbsoluteFill>
  );
};

// Group words into short caption chunks (max 3 words, break on punctuation)
const chunk = (words: Word[]) => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const end = /[.!?,;:]$/.test(w.t) || cur.length >= 3 || w.emph || (words[i + 1] && words[i + 1].emph) || (words[i + 1] && words[i + 1].s - w.e > 0.25);
    if (end) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
};

const Captions: React.FC<{words: Word[]}> = ({words}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const now = f / fps;
  const groups = chunk(words);
  const g = groups.find((grp, i) => now >= grp[0].s - 0.05 && now < (groups[i + 1] ? groups[i + 1][0].s - 0.05 : grp[grp.length - 1].e + 0.6));
  if (!g) return null;
  const startF = Math.round((g[0].s - 0.05) * fps);
  const pop = spring({frame: f - startF, fps, config: {damping: 12, stiffness: 220, mass: 0.6}});
  const hasEmph = g.some((w) => w.emph);
  const shake = hasEmph ? interpolate(f - startF, [0, 8], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  const sx = shake * 10 * Math.sin(f * 2.3), sy = shake * 8 * Math.cos(f * 3.1);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 70px', top: 120}}>
      <div style={{transform: `translate(${sx}px, ${sy}px) scale(${0.7 + 0.3 * pop})`, textAlign: 'center', lineHeight: 1.05}}>
        {g.map((w, i) => {
          const active = now >= w.s - 0.03;
          const clean = w.t.replace(/[*]/g, '');
          return (
            <span key={i} style={{
              fontFamily: ANTON, fontSize: w.emph ? 175 : 132, textTransform: 'uppercase', letterSpacing: 1,
              color: w.emph ? GOLD : active ? '#ffffff' : 'rgba(255,255,255,0.55)',
              WebkitTextStroke: '6px #000', paintOrder: 'stroke fill',
              textShadow: w.emph ? `0 0 40px ${GOLD}99, 0 8px 0 #000` : '0 8px 0 #000, 0 0 30px rgba(0,0,0,.7)',
              margin: '0 14px', display: 'inline-block',
            }}>{clean}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Overlay: React.FC<{series: string; durationSec: number; cuts: number[]}> = ({series, durationSec, cuts}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = f / (durationSec * fps);
  const flash = Math.max(0, ...cuts.map((c) => { const d = f - c * fps; return d >= 0 && d < 5 ? 1 - d / 5 : 0; }));
  const grain = random(`g${f}`);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,.75) 100%)'}} />
      <AbsoluteFill style={{opacity: 0.035, backgroundImage: `repeating-radial-gradient(circle at ${grain * 100}% ${random(`h${f}`) * 100}%, #fff 0 1px, transparent 1px 3px)`}} />
      <AbsoluteFill style={{background: '#fff', opacity: flash * 0.35}} />
      <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center'}}>
        <span style={{fontFamily: INTER, fontWeight: 800, fontSize: 44, letterSpacing: 8, color: GOLD, background: 'rgba(0,0,0,.55)', padding: '12px 28px', borderRadius: 40, border: `2px solid ${GOLD}66`}}>{series}</span>
      </div>
      <div style={{position: 'absolute', bottom: 0, left: 0, height: 12, width: `${p * 100}%`, background: GOLD, boxShadow: `0 0 20px ${GOLD}`}} />
    </AbsoluteFill>
  );
};

export const Short: React.FC<ShortProps> = (props) => {
  const cuts = props.scenes.slice(1).map((s) => s.s);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {props.scenes.map((sc, i) => (
        <Sequence key={i} from={Math.round(sc.s * FPS)} durationInFrames={Math.max(1, Math.round((sc.e - sc.s) * FPS))}>
          <SceneBg scene={sc} idx={i} />
        </Sequence>
      ))}
      <Overlay series={props.series} durationSec={props.durationSec} cuts={cuts} />
      <Captions words={props.words} />
      <Audio src={staticFile(props.voice)} />
      {props.sfx.map((x, i) => (
        <Sequence key={`fx${i}`} from={Math.round(x.at * FPS)}><Audio src={staticFile(x.src)} volume={x.vol} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
