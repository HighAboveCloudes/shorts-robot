import React from 'react';
import {AbsoluteFill} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/inter/800.css';

const GOLD = '#FFC93C';

const Rays: React.FC<{at: string}> = ({at}) => (
  <AbsoluteFill style={{opacity: 0.22, mixBlendMode: 'screen',
    background: `conic-gradient(from 190deg at ${at}, transparent 0deg, ${GOLD}55 7deg, transparent 15deg, transparent 28deg, ${GOLD}33 34deg, transparent 42deg, transparent 360deg)`}} />
);

// Profile picture: one bold mark that still reads as a tiny circle in a feed.
// variant 0: gold ring + three rising chevrons ("level up"); variant 1: gold ring + white U.
const Chevron: React.FC<{y: number; o: number}> = ({y, o}) => (
  <polygon points={`50,${y} 100,${y + 34} 100,${y + 58} 50,${y + 24} 0,${y + 58} 0,${y + 34}`} fill={GOLD} opacity={o} />
);
export const Avatar: React.FC<{variant?: number}> = ({variant = 0}) => (
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 42%, #2a1d0c 0%, #0b0906 58%, #000 100%)', justifyContent: 'center', alignItems: 'center'}}>
    <Rays at="50% -20%" />
    <div style={{position: 'absolute', width: 920, height: 920, borderRadius: '50%', border: `30px solid ${GOLD}`, boxShadow: `0 0 60px ${GOLD}66, inset 0 0 60px ${GOLD}44`}} />
    {variant === 0 ? (
      <svg width={470} height={500} viewBox="0 0 100 106" style={{filter: `drop-shadow(0 0 26px ${GOLD}aa)`, marginTop: 10}}>
        <Chevron y={0} o={1} /><Chevron y={24} o={0.8} /><Chevron y={48} o={0.55} />
      </svg>
    ) : (
      <div style={{fontFamily: 'Anton', fontSize: 600, lineHeight: 1, color: '#fff', textShadow: '0 12px 0 #000', marginTop: 20}}>U</div>
    )}
  </AbsoluteFill>
);

// YouTube banner 2560x1440. Everything important sits in the centre 1546x423 (safe on every device).
export const Banner: React.FC<{tagline?: string}> = ({tagline = 'ONE PUSH A DAY · NEW SHORTS DAILY'}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #2a1d0c 0%, #0b0906 45%, #000 85%)', justifyContent: 'center', alignItems: 'center'}}>
    <Rays at="50% -30%" />
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(0,0,0,.7) 100%)'}} />
    <div style={{textAlign: 'center', width: 1546}}>
      <div style={{fontFamily: 'Anton', fontSize: 150, lineHeight: 1, letterSpacing: 4, color: '#fff', textShadow: '0 10px 0 #000', whiteSpace: 'nowrap'}}>
        BECOMING <span style={{color: GOLD, textShadow: `0 0 40px ${GOLD}88, 0 10px 0 #000`}}>UNSTOPPABLE</span>
      </div>
      <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 46, letterSpacing: 14, color: '#ffffffcc', marginTop: 34}}>
        {tagline}
      </div>
    </div>
  </AbsoluteFill>
);
