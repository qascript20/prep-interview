import React from 'react';
import {Composition} from 'remotion';
import {AvatarClip, InterviewerClipState} from './AvatarClip';

const states: InterviewerClipState[] = ['idle', 'listening', 'thinking', 'speaking', 'welcome', 'completed'];

export const RemotionRoot: React.FC = () => <>
  {states.map((state) => <Composition
    key={state}
    id={`Nova${state[0].toUpperCase()}${state.slice(1)}`}
    component={AvatarClip}
    durationInFrames={120}
    fps={24}
    width={1280}
    height={720}
    defaultProps={{state}}
  />)}
</>;
