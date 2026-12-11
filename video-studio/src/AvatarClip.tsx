import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type InterviewerClipState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'welcome' | 'completed';

const framing: Record<InterviewerClipState, {zoom: number; drift: number; phase: number}> = {
  idle: {zoom: 0.018, drift: 2.5, phase: 0},
  listening: {zoom: 0.014, drift: 2, phase: Math.PI / 3},
  thinking: {zoom: 0.012, drift: 1.5, phase: Math.PI / 2},
  speaking: {zoom: 0.01, drift: 1, phase: Math.PI},
  welcome: {zoom: 0.016, drift: 2, phase: Math.PI / 4},
  completed: {zoom: 0.012, drift: 1.5, phase: Math.PI * 1.5},
};

export const AvatarClip: React.FC<{state: InterviewerClipState}> = ({state}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const config = framing[state];
  const angle = (frame / durationInFrames) * Math.PI * 2 + config.phase;
  const zoom = 1.025 + (1 - Math.cos(angle)) * config.zoom / 2;
  const x = Math.sin(angle) * config.drift;
  const y = Math.sin(angle + Math.PI / 2) * config.drift * 0.25;
  const fade = interpolate(frame, [0, Math.min(8, durationInFrames / 4)], [0.985, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{backgroundColor: '#101a2b', overflow: 'hidden'}}>
    <Img src={staticFile('nova-interview-room-demo-v2.png')} alt="" style={{
      width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 40%',
      transform: `translate(${x}px, ${y}px) scale(${zoom})`, opacity: fade,
    }}/>
  </AbsoluteFill>;
};
