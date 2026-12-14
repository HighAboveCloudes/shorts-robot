// Thumbnails that earn the click (docs/GROWTH.md §5): one huge character with a readable emotion, 2-4 huge words,
// one accent colour, and a light edge so the drawn character pops off the painted background.
// ThumbToon: 1280x720 for long videos. ShortCover: 1080x1920, the custom thumbnail of a Short.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';
import {HEAD, K, Toon, ToonFig} from './Toon';

export type PosterProps = {bg: string; hero: ToonFig; text: string; accent?: string; side?: 'left' | 'right'; light?: number[];
  tag?: string; bgx?: number; pos?: 'left' | 'center' | 'right'};
// feet position that puts the head centre at headY for this pose
const feet = (headY: number, pose: string | undefined, s: number) => headY + (HEAD[pose || 'stand'] ?? 314) * s;

const GOLD = '#FFD400';
const RED = '#FF3348';
const norm = (w: string) => w.toUpperCase().replace(/[^A-Z0-9$%]/g, '');

const Words: React.FC<{text: string; accent?: string; size: number; align: 'left' | 'center'}> = ({text, accent, size, align}) => {
  const acc = (accent || '').split(' ').map(norm).filter(Boolean);
  return (
    <div style={{fontFamily: 'Anton', fontSize: size, lineHeight: 1.0, textTransform: 'uppercase', textAlign: align, color: '#fff',
      WebkitTextStroke: `${Math.round(size / 16)}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 30px rgba(0,0,0,.85)',
      textWrap: 'balance' as React.CSSProperties['textWrap']}}>
      {text.split(' ').map((w, i) => <span key={i} style={{color: acc.includes(norm(w)) ? GOLD : '#fff'}}>{w} </span>)}
    </div>
  );
};

// the character in close-up: scene light, then a white edge and a soft drop shadow (sticker look)
const Hero: React.FC<{fig: ToonFig; light?: number[]}> = ({fig, light}) => (
  <>
    <defs>
      <filter id="edge" x="-25%" y="-25%" width="150%" height="150%">
        <feMorphology in="SourceAlpha" operator="dilate" radius={7} result="d" />
        <feFlood floodColor="#ffffff" result="w" />
        <feComposite in="w" in2="d" operator="in" result="o" />
        <feGaussianBlur in="SourceAlpha" stdDeviation={18} result="b" />
        <feOffset in="b" dy={14} result="b2" />
        <feFlood floodColor="#000000" floodOpacity={0.6} result="k" />
        <feComposite in="k" in2="b2" operator="in" result="shadow" />
        <feMerge><feMergeNode in="shadow" /><feMergeNode in="o" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      {light && light.length === 3 && <filter id="lit" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={`${light[0]} 0 0 0 0 0 ${light[1]} 0 0 0 0 0 ${light[2]} 0 0 0 0 0 1 0`} />
      </filter>}
    </defs>
    <g filter="url(#edge)"><g filter={light && light.length === 3 ? 'url(#lit)' : undefined}><Toon f={{...fig, still: true}} /></g></g>
  </>
);

const BG: React.FC<{bg: string; pos?: string}> = ({bg, pos}) => bg
  ? <Img src={staticFile(bg)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos || '50% 50%',
      filter: 'contrast(1.12) saturate(1.35) brightness(.93)'}} />
  : <AbsoluteFill style={{background: '#101014'}} />;

// side = where the words go; the character is on the other side, head about half the frame height (bust shot)
export const ThumbToon: React.FC<PosterProps> = ({bg, hero, text, accent, side = 'left', light}) => {
  const s = 4.0;
  const fig: ToonFig = {...hero, x: side === 'left' ? 1450 : 470, y: feet(410, hero.pose, s), size: s / K, flip: hero.flip ?? side === 'left'};
  const n = text.split(' ').length;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <BG bg={bg} />
      <AbsoluteFill style={{background: `linear-gradient(${side === 'left' ? 90 : 270}deg, rgba(0,0,0,.8) 0%, rgba(0,0,0,.45) 40%, transparent 62%)`}} />
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{position: 'absolute'}}><Hero fig={fig} light={light} /></svg>
      <div style={{position: 'absolute', top: 30, bottom: 30, [side]: 40, width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <Words text={text} accent={accent} size={n > 3 ? 128 : 152} align="left" />
      </div>
    </AbsoluteFill>
  );
};

// Shorts cover: TRUE STORY tag + 2-4 huge words on top, the character's face in the middle, nothing important in the bottom 20%
export const ShortCover: React.FC<PosterProps> = ({bg, hero, text, accent, light, tag = 'TRUE STORY', bgx = 50, pos = 'center'}) => {
  const s = 4.4;
  const fig: ToonFig = {...hero, x: pos === 'left' ? 470 : pos === 'right' ? 610 : 540, y: feet(1070, hero.pose, s), size: s / K};
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <BG bg={bg} pos={`${Math.round(bgx)}% 50%`} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.85) 0%, rgba(0,0,0,.5) 30%, transparent 50%, transparent 82%, rgba(0,0,0,.35) 100%)'}} />
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: 'absolute'}}><Hero fig={fig} light={light} /></svg>
      <div style={{position: 'absolute', top: 140, left: 50, right: 50, textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: RED, color: '#fff', fontFamily: 'Inter', fontWeight: 800, fontSize: 40, letterSpacing: 6,
          padding: '8px 24px', borderRadius: 10, marginBottom: 24}}>{tag}</div>
        <Words text={text} accent={accent} size={text.length > 15 ? 148 : 172} align="center" />
      </div>
    </AbsoluteFill>
  );
};
