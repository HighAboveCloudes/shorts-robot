// YouTube thumbnail, 1280x720: one strong image, dark side gradient, 2-4 huge words, one accent word.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource/anton/400.css';

export type ThumbProps = {bg: string; text: string; accent?: string; side?: 'left' | 'right'};

export const Thumb: React.FC<ThumbProps> = ({bg, text, accent, side = 'left'}) => {
  const words = text.split(' ');
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {bg && <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.15) saturate(1.2) brightness(1.05)'}} />}
      <AbsoluteFill style={{background: `linear-gradient(${side === 'left' ? 90 : 270}deg, rgba(0,0,0,.88) 0%, rgba(0,0,0,.55) 42%, transparent 70%)`}} />
      <div style={{position: 'absolute', top: 60, bottom: 60, [side]: 56, width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontFamily: 'Anton', fontSize: words.length > 3 ? 118 : 140, lineHeight: 1.0, textTransform: 'uppercase', color: '#fff',
          WebkitTextStroke: '4px #000', paintOrder: 'stroke fill', textShadow: '0 8px 24px rgba(0,0,0,.9)'}}>
          {words.map((w, i) => (
            <span key={i} style={{color: accent && w.toUpperCase().replace(/[^A-Z0-9$%]/g, '') === accent.toUpperCase().replace(/[^A-Z0-9$%]/g, '') ? '#FFD400' : '#fff'}}>{w} </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
