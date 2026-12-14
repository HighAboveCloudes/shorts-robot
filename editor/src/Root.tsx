import React from 'react';
import {Composition, Still} from 'remotion';
import {Avatar, Banner} from './Brand';
import {Explainer, ExplainerProps} from './Explainer';
import {Short, ShortProps, FPS} from './Short';
import {Long, LongProps} from './Long';
import {LongStick, LongStickProps} from './LongStick';
import {LongToon, LongToonProps} from './LongToon';
import {Thumb, ThumbProps} from './Thumb';
import {PosterProps, ShortCover, ThumbToon} from './Poster';
import {TrailerToon, TrailerProps} from './TrailerToon';

const defaults: ShortProps = {
  durationSec: 5, series: 'DAY 1', voice: 'voice.wav', music: 'music.wav', sfx: [],
  words: [{t: 'Test', s: 0, e: 1, emph: false}], scenes: [{s: 0, e: 5, bg: {kind: 'procedural', palette: 0}}],
};

export const Root: React.FC = () => (
  <>
  <Composition id="Explainer" component={Explainer} width={1080} height={1920} fps={FPS} durationInFrames={150}
    defaultProps={{durationSec: 5, series: '', voice: 'mix.wav', scenes: []} as ExplainerProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})} />
  <Composition id="Long" component={Long} width={1920} height={1080} fps={FPS} durationInFrames={150}
    defaultProps={{durationSec: 5, series: '', voice: 'mix.wav', words: [], scenes: []} as LongProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})} />
  <Composition id="LongStick" component={LongStick} width={1920} height={1080} fps={FPS} durationInFrames={150}
    defaultProps={{durationSec: 5, series: '', voice: '', words: [], scenes: []} as LongStickProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})} />
  <Composition id="LongToon" component={LongToon} width={1920} height={1080} fps={FPS} durationInFrames={150}
    defaultProps={{durationSec: 5, voice: '', words: [], scenes: []} as LongToonProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})} />
  <Composition id="TrailerToon" component={TrailerToon} width={1080} height={1920} fps={FPS} durationInFrames={150}
    defaultProps={{durationSec: 5, voice: '', words: [], scenes: [], hook: 'TEST HOOK'} as TrailerProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil(props.durationSec * FPS)})} />
  <Still id="LongStickStill" component={LongStick} width={1920} height={1080} defaultProps={{durationSec: 5, series: '', voice: '', words: [], scenes: []} as LongStickProps} />
  <Still id="Thumb" component={Thumb} width={1280} height={720} defaultProps={{bg: '', text: 'THEY LAUGHED'} as ThumbProps} />
  <Still id="ThumbToon" component={ThumbToon} width={1280} height={720} defaultProps={{bg: '', hero: {who: 'juliane', x: 0, y: 0}, text: 'ONE SURVIVED'} as PosterProps} />
  <Still id="ShortCover" component={ShortCover} width={1080} height={1920} defaultProps={{bg: '', hero: {who: 'juliane', x: 0, y: 0}, text: 'ONE SURVIVED'} as PosterProps} />
  <Still id="Avatar" component={Avatar} width={1080} height={1080} defaultProps={{variant: 0}} />
  <Still id="Avatar2" component={Avatar} width={1080} height={1080} defaultProps={{variant: 1}} />
  <Still id="Banner" component={Banner} width={2560} height={1440} />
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
  </>
);
