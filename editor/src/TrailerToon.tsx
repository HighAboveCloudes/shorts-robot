// Vertical trailer Short (1080x1920) cut from an illustrated long video. v3 (docs/GROWTH.md, Shorts first frame):
// short hook on top, a big 1:1 window of the scene that follows the characters, captions under it inside the
// Shorts safe zone, and the "full story" call to action only in the last seconds.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import type {Word} from './Short';
import {LongToon, LongToonProps, faceBox} from './LongToon';
import {HEAD, K} from './Toon';

const FPS = 30;
const RED = '#FF3348';
const GOLD = '#FFD23F';
export type TrailerProps = LongToonProps & {hook: string; cta?: string; full?: boolean};

const chunks = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const nx = words[i + 1];
    if (!nx || cur.length >= 3 || /[.,!?;:]$/.test(w.t) || nx.s - w.e > 0.35) { out.push(cur); cur = []; }
  });
  return out;
};

const BigSubs: React.FC<{words: Word[]; top?: number}> = ({words, top = 1452}) => {
  const f = useCurrentFrame(); const now = f / FPS;
  const gs = React.useMemo(() => chunks(words), [words]);
  const i = gs.findIndex((g, k) => now >= g[0].s - 0.05 && now < (gs[k + 1] ? gs[k + 1][0].s - 0.05 : g[g.length - 1].e + 0.6));
  if (i < 0) return null;
  const g = gs[i]; const p = spring({frame: f - Math.round(g[0].s * FPS), fps: FPS, config: {damping: 13, stiffness: 180}});
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', padding: '0 130px', transform: `scale(${0.85 + 0.15 * p})`}}>
      {g.map((w, k) => <span key={k} style={{fontFamily: 'Anton', fontSize: 96, lineHeight: 1.1, margin: '0 12px', display: 'inline-block', textTransform: 'uppercase',
        color: w.emph ? GOLD : now >= w.s - 0.03 ? '#fff' : 'rgba(255,255,255,.55)', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill',
        textShadow: '0 6px 18px rgba(0,0,0,.85)'}}>{w.t}</span>)}
    </div>
  );
};

// Shorts v4 (docs/GROWTH.md §7): one whole story in ~25 s. The scene fills the phone (no boxed window, no header bar),
// the shot size changes on every scene, the hook shows only at the start, and the last frame cuts straight into the first.
const FullToon: React.FC<TrailerProps> = (p) => {
  const f = useCurrentFrame(); const now = f / FPS;
  const i = Math.max(0, p.scenes.findIndex((s) => now >= s.s && now < s.e));
  const cur = p.scenes[i];
  const BASE = 1920 / 1080;
  const live = (cur.figs || []).filter((g) => !g.dim);
  const lead = live.length ? live.reduce((a, b) => ((b.size || 1) > (a.size || 1) ? b : a)) : null;
  const xs = live.map((g) => g.x), spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  const t = interpolate(now, [cur.s, cur.e], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const Z = (cur.z || (lead && spread < 250 && i % 2 ? 2.35 : BASE)) * (1 + 0.06 * t);
  const cx = lead ? (spread > 0 && spread < 450 ? (Math.max(...xs) + Math.min(...xs)) / 2 : lead.x) : 960;
  const cy = lead ? lead.y - (HEAD[lead.pose || 'stand'] ?? 60) * (lead.size || 1) * K : 540;
  const wx = Math.min(0, Math.max(1080 - Z * 1920, 540 - Z * cx)), wy = Math.min(0, Math.max(1920 - Z * 1080, 800 - Z * cy));
  const hookOut = interpolate(now, [2.6, 2.9], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const words = p.hook.split(' ');
  return (
    <AbsoluteFill style={{background: '#0b0b0d', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${wx}px, ${wy}px) scale(${Z})`, transformOrigin: '0 0'}}>
        <LongToon {...p} subs={false} />
      </div>
      {hookOut > 0 && <div style={{position: 'absolute', top: 230, width: '100%', textAlign: 'center', padding: '0 90px', opacity: hookOut}}>
        <div style={{fontFamily: 'Anton', fontSize: 124, lineHeight: 1.05, textTransform: 'uppercase', textWrap: 'balance' as React.CSSProperties['textWrap'], WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', textShadow: '0 8px 24px rgba(0,0,0,.8)'}}>
          {words.map((w, k) => <span key={k} style={{color: k >= words.length - 2 ? GOLD : '#fff'}}>{w} </span>)}
        </div>
      </div>}
      <BigSubs words={p.words} top={1330} />
    </AbsoluteFill>
  );
};

export const TrailerToon: React.FC<TrailerProps> = (p) => p.full ? <FullToon {...p} /> : <BoxedToon {...p} />;

const BoxedToon: React.FC<TrailerProps> = (p) => {
  const f = useCurrentFrame(); const now = f / FPS;
  const cur = p.scenes.find((s) => now >= s.s && now < s.e) || p.scenes[0];
  const pop = spring({frame: f, fps: FPS, config: {damping: 12}});
  const endIn = interpolate(now, [p.durationSec - 4.5, p.durationSec - 3.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pulse = 1 + 0.04 * Math.sin(f / 4);
  const words = p.hook.split(' ');
  const xs = (cur && cur.figs ? cur.figs : []).map((g) => (g as {x?: number}).x).filter((x): x is number => typeof x === 'number');
  const fb = cur && cur.cam === 'face' ? faceBox(cur, interpolate(now, [cur.s, cur.e], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})) : null;
  const cx = Math.min(1380, Math.max(540, fb ? fb.x : xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 960));
  // tighter framing: push in 1.3x on the characters (they were small in a full-height wide shot); not for maps, charts,
  // close-ups (already tight), wide groups, or falling/hanging figures whose height is unknown
  const live = (cur && cur.figs ? cur.figs : []).filter((g) => !g.dim);
  const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  const push = !fb && live.length > 0 && !cur.visual && !cur.map && spread <= 600 && !live.some((g) => ['hang', 'fall', 'climb'].includes(g.pose || 'stand'));
  const Zw = push ? 1.3 : 1;
  const cy = push ? live.reduce((a, g) => a + g.y - (HEAD[g.pose || 'stand'] ?? 80) * (g.size || 1) * K * 0.62, 0) / live.length : 540;
  const wx = Math.min(0, Math.max(1080 - Zw * 1920, 540 - Zw * cx)), wy = Math.min(0, Math.max(1080 - Zw * 1080, 540 - Zw * cy));
  return (
    <AbsoluteFill style={{background: '#0b0b0d'}}>
      {cur && cur.bg && <Img src={staticFile(cur.bg)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(.38)', transform: 'scale(1.15)'}} />}
      <div style={{position: 'absolute', top: 96, width: '100%', textAlign: 'center', padding: '0 46px', transform: `scale(${0.9 + 0.1 * pop})`}}>
        <div style={{display: 'inline-block', color: GOLD, fontFamily: 'Inter', fontWeight: 800, fontSize: 30, letterSpacing: 6, marginBottom: 10, textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>TRUE STORY</div>
        <div style={{fontFamily: 'Anton', fontSize: 92, lineHeight: 1.04, color: '#fff', textTransform: 'uppercase', textWrap: 'balance' as React.CSSProperties['textWrap'], WebkitTextStroke: '8px #000', paintOrder: 'stroke fill', textShadow: '0 6px 20px rgba(0,0,0,.8)'}}>
          {words.map((w, i) => <span key={i} style={{color: i >= words.length - 2 ? GOLD : '#fff'}}>{w} </span>)}
        </div>
      </div>
      <div style={{position: 'absolute', top: 356, left: 0, width: 1080, height: 1080, overflow: 'hidden', borderTop: '6px solid #000', borderBottom: '6px solid #000'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${wx}px, ${wy}px) scale(${Zw})`, transformOrigin: '0 0'}}>
          <LongToon {...p} subs={false} />
        </div>
      </div>
      <BigSubs words={p.words} />
      {endIn > 0 && <div style={{position: 'absolute', top: 1250, width: '100%', textAlign: 'center', opacity: endIn, transform: `scale(${(0.9 + 0.1 * endIn) * pulse})`}}>
        <span style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 50, color: '#fff', background: RED, padding: '18px 38px', borderRadius: 18, letterSpacing: 2, boxShadow: '0 8px 30px rgba(0,0,0,.6)'}}>▶ {p.cta || 'FULL STORY ON OUR CHANNEL'}</span>
      </div>}
    </AbsoluteFill>
  );
};
