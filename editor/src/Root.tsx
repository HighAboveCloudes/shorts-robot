import React from 'react';
import {Composition} from 'remotion';
import {Short, ShortProps, FPS} from './Short';

const defaults: ShortProps = {
  durationSec: 5, series: 'DAY 1', voice: 'voice.wav', music: 'music.wav', sfx: [],
  words: [{t: 'Test', s: 0, e: 1, emph: false}], scenes: [{s: 0, e: 5, bg: {kind: 'procedural', palette: 0}}],
};

export const Root: React.FC = () => (
  <Composition
    id="Short"
    component={Short}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={150}
    defaultProps={defaults}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})}
  />
);
