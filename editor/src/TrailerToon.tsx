// Vertical trailer Short (1080x1920) cut from an illustrated long video: the hook on top, the 16:9 scene cropped
// to 4:3 in the middle, big captions under it, and a "full story" call to action. Funnel rules: docs/YOUTUBE.md.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import type {Word} from './Short';
import {LongToon, LongToonProps} from './LongToon';

const FPS = 30;
const RED = '#FF3348';
const GOLD = '#FFD23F';
export type TrailerProps = LongToonProps & {hook: string; cta?: string};

const chunks = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const nx = words[i + 1];
    if (!nx || cur.length >= 3 || /[.,!?;:]$/.test(w.t) || nx.s - w.e > 0.35) { out.push(cur); cur = []; }
  });
  return out;
};

const BigSubs: React.FC<{words: Word[]}> = ({words}) => {
  const f = useCurrentFrame(); const now = f / FPS;
  const gs = React.useMemo(() => chunks(words), [words]);
  const i = gs.findIndex((g, k) => now >= g[0].s - 0.05 && now < (gs[k + 1] ? gs[k + 1][0].s - 0.05 : g[g.length - 1].e + 0.6));
  if (i < 0) return null;
  const g = gs[i]; const p = spring({frame: f - Math.round(g[0].s * FPS), fps: FPS, config: {damping: 13, stiffness: 180}});
  return (
    <div style={{position: 'absolute', top: 1430, width: '100%', textAlign: 'center', padding: '0 60px', transform: `scale(${0.85 + 0.15 * p})`}}>
      {g.map((w, k) => <span key={k} style={{fontFamily: 'Anton', fontSize: 104, lineHeight: 1.1, margin: '0 14px', display: 'inline-block', textTransform: 'uppercase',
        color: w.emph ? GOLD : now >= w.s - 0.03 ? '#fff' : 'rgba(255,255,255,.55)', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill',
        textShadow: '0 6px 18px rgba(0,0,0,.85)'}}>{w.t}</span>)}
    </div>
  );
};

export const TrailerToon: React.FC<TrailerProps> = (p) => {
  const f = useCurrentFrame(); const now = f / FPS;
  const cur = p.scenes.find((s) => now >= s.s && now < s.e) || p.scenes[0];
  const pop = spring({frame: f, fps: FPS, config: {damping: 12}});
  const endIn = interpolate(now, [p.durationSec - 4.5, p.durationSec - 3.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pulse = 1 + 0.04 * Math.sin(f / 4);
  const words = p.hook.split(' ');
  return (
    <AbsoluteFill style={{background: '#0b0b0d'}}>
      {cur && cur.bg && <Img src={staticFile(cur.bg)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(.38)', transform: 'scale(1.15)'}} />}
      <div style={{position: 'absolute', top: 170, width: '100%', textAlign: 'center', padding: '0 40px', transform: `scale(${0.9 + 0.1 * pop})`}}>
        <div style={{display: 'inline-block', background: RED, color: '#fff', fontFamily: 'Inter', fontWeight: 800, fontSize: 38, letterSpacing: 4, padding: '8px 22px', borderRadius: 10, marginBottom: 26}}>TRUE STORY</div>
        <div style={{fontFamily: 'Anton', fontSize: 112, lineHeight: 1.05, color: '#fff', textTransform: 'uppercase', textWrap: 'balance' as React.CSSProperties['textWrap'], WebkitTextStroke: '8px #000', paintOrder: 'stroke fill', textShadow: '0 6px 20px rgba(0,0,0,.8)'}}>
          {words.map((w, i) => <span key={i} style={{color: i >= words.length - 2 ? GOLD : '#fff'}}>{w} </span>)}
        </div>
      </div>
      <div style={{position: 'absolute', top: 590, left: 0, width: 1080, height: 810, overflow: 'hidden', borderTop: '6px solid #000', borderBottom: '6px solid #000'}}>
        <div style={{position: 'absolute', left: -240, top: 0, width: 1920, height: 1080, transform: 'scale(0.75)', transformOrigin: '240px 0'}}>
          <LongToon {...p} subs={false} />
        </div>
      </div>
      <BigSubs words={p.words} />
      <div style={{position: 'absolute', bottom: 150, width: '100%', textAlign: 'center', opacity: 0.35 + 0.65 * endIn, transform: `scale(${(1 + 0.12 * endIn) * (endIn > 0 ? pulse : 1)})`}}>
        <span style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 46, color: '#fff', background: endIn > 0 ? RED : 'rgba(0,0,0,.55)', padding: '16px 34px', borderRadius: 16, letterSpacing: 2}}>▶ {p.cta || 'FULL STORY ON OUR CHANNEL'}</span>
      </div>
    </AbsoluteFill>
  );
};
