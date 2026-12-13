// Long-form documentary style, 16:9. Stock footage / AI stills with slow camera moves, a film grade,
// chapter title cards, big-number and quote cards, and short subtitles at the bottom.
import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, random} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import type {Word} from './Short';

const FPS = 30;
const RED = '#FF3348';
const GOLD = '#FFC93C';

export type LBg = {kind: 'image' | 'video'; src: string; rate?: number} | {kind: 'none'};
export type LScene = {
  s: number; e: number; bg: LBg;
  chapter?: {n: number; title: string};
  card?: {big: string; small?: string; red?: boolean};
};
export type LongProps = {durationSec: number; series: string; voice: string; words: Word[]; scenes: LScene[]};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: 0.07, mixBlendMode: 'overlay',
    backgroundImage: `radial-gradient(rgba(255,255,255,.9) 1px, transparent 1px)`, backgroundSize: '3px 3px',
    transform: `translate(${(random(`g${f}`) - 0.5) * 6}px, ${(random(`h${f}`) - 0.5) * 6}px)`}} />;
};

const Footage: React.FC<{bg: LBg; idx: number; len: number}> = ({bg, idx, len}) => {
  const f = useCurrentFrame();
  if (bg.kind === 'none') return null;
  const dir = idx % 4;
  const z = dir < 2 ? interpolate(f, [0, len], [1.04, 1.16]) : interpolate(f, [0, len], [1.16, 1.04]);
  const px = (dir % 2 ? -1 : 1) * interpolate(f, [0, len], [-1.5, 1.5]);
  const fade = interpolate(f, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  const style: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover'};
  return (
    <AbsoluteFill style={{opacity: fade, transform: `scale(${z}) translateX(${px}%)`, filter: 'contrast(1.1) saturate(0.85) brightness(0.9) sepia(0.12)'}}>
      {bg.kind === 'image' ? <Img src={staticFile(bg.src)} style={style} /> : <OffthreadVideo src={staticFile(bg.src)} muted playbackRate={bg.rate || 1} style={style} />}
    </AbsoluteFill>
  );
};

export const Chapter: React.FC<{n: number; title: string}> = ({n, title}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const inn = spring({frame: f, fps, config: {damping: 16, stiffness: 120}});
  const out = interpolate(f, [70, 84], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.82 * out})`, justifyContent: 'center', alignItems: 'center', opacity: out}}>
      <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 34, letterSpacing: 14, color: RED, opacity: inn}}>CHAPTER {n}</div>
      <div style={{width: 140 * inn, height: 4, background: RED, margin: '22px 0 26px'}} />
      <div style={{fontFamily: 'Anton', fontSize: 120, color: '#fff', textTransform: 'uppercase', letterSpacing: 2,
        transform: `translateY(${(1 - inn) * 40}px)`, textAlign: 'center', padding: '0 160px', lineHeight: 1.05}}>{title}</div>
    </AbsoluteFill>
  );
};

export const Card: React.FC<{big: string; small?: string; red?: boolean}> = ({big, small, red}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 13, stiffness: 160}});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(20,20,20,.75), rgba(0,0,0,.92))', justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: 'Anton', fontSize: big.length > 14 ? 120 : 200, color: red ? RED : '#fff', transform: `scale(${0.85 + 0.15 * pop})`,
        textShadow: red ? `0 0 60px ${RED}88` : '0 0 40px rgba(255,255,255,.25)', textAlign: 'center', padding: '0 140px', lineHeight: 1.05}}>{big}</div>
      {small && <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 44, color: '#fff', opacity: 0.85 * pop, marginTop: 18, letterSpacing: 4, textTransform: 'uppercase', textAlign: 'center', padding: '0 200px'}}>{small}</div>}
    </AbsoluteFill>
  );
};

// Subtitles: up to ~6 words, cut at punctuation and pauses
const groups = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const nx = words[i + 1];
    if (/[.!?,;:]$/.test(w.t) || cur.length >= 6 || !nx || nx.s - w.e > 0.3) { out.push(cur); cur = []; }
  });
  return out;
};

export const Subs: React.FC<{words: Word[]}> = ({words}) => {
  const f = useCurrentFrame();
  const now = f / FPS;
  const gs = React.useMemo(() => groups(words), [words]);
  const g = gs.find((grp, i) => now >= grp[0].s - 0.05 && now < (gs[i + 1] ? Math.min(gs[i + 1][0].s - 0.05, grp[grp.length - 1].e + 0.8) : grp[grp.length - 1].e + 0.8));
  if (!g) return null;
  return (
    <div style={{position: 'absolute', bottom: 90, width: '100%', textAlign: 'center', padding: '0 200px'}}>
      {g.map((w, i) => (
        <span key={i} style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 52, margin: '0 9px', display: 'inline-block',
          color: w.emph ? GOLD : now >= w.s - 0.03 ? '#fff' : 'rgba(255,255,255,.6)', WebkitTextStroke: '5px #000', paintOrder: 'stroke fill',
          textShadow: '0 4px 14px rgba(0,0,0,.8)'}}>{w.t}</span>
      ))}
    </div>
  );
};

export const Long: React.FC<LongProps> = (p) => {
  const f = useCurrentFrame();
  const hideSubs = (t: number) => p.scenes.some((s) => (s.card && t >= s.s && t < s.e) || (s.chapter && t >= s.s && t < s.s + 2.8));
  const now = f / FPS;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {p.scenes.map((sc, i) => {
        const len = Math.max(1, Math.round((sc.e - sc.s) * FPS));
        return (
          <Sequence key={i} from={Math.round(sc.s * FPS)} durationInFrames={len}>
            <Footage bg={sc.bg} idx={i} len={len} />
            {sc.card && <Card {...sc.card} />}
            {sc.chapter && <Sequence durationInFrames={Math.min(len, 84)}><Chapter {...sc.chapter} /></Sequence>}
          </Sequence>
        );
      })}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.75) 100%)'}} />
      <Grain />
      {!hideSubs(now) && <Subs words={p.words} />}
      <div style={{position: 'absolute', top: 40, right: 56, fontFamily: 'Inter', fontWeight: 800, fontSize: 22, letterSpacing: 6, color: '#fff', opacity: 0.4}}>{p.series}</div>
      <Audio src={staticFile(p.voice)} />
    </AbsoluteFill>
  );
};
