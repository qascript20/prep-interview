import {mkdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(root, '../dist/assets/interviewer/nova');
await mkdir(output, {recursive: true});
const states = ['idle', 'listening', 'thinking', 'speaking', 'welcome', 'completed'];
const renderWithNativeFallback = () => {
  if (process.platform !== 'darwin') throw new Error('The native fallback encoder requires macOS.');
  console.warn('Using the local AVFoundation encoder fallback. Remotion assets remain available from the preview/render project.');
  execFileSync('swift', ['scripts/render-fallback.swift', path.join(root, 'public/nova-interview-room-demo-v2.png'), output], {cwd: root, stdio: 'inherit'});
};

try {
  if (process.env.REMOTION_SKIP_BROWSER === '1') {
    renderWithNativeFallback();
  } else {
  for (const state of states) {
    const id = `Nova${state[0].toUpperCase()}${state.slice(1)}`;
    execFileSync('npx', ['remotion', 'render', 'src/index.ts', id, path.join(output, `${state}.mp4`), '--codec', 'h264', '--crf', '27'], {cwd: root, stdio: 'inherit'});
  }
  }
} catch (error) {
  if (process.platform !== 'darwin') throw error;
  console.warn('Remotion could not load its headless composition in this macOS environment. Encoding the same image-based clips locally with AVFoundation as a fallback.');
  renderWithNativeFallback();
}
await writeFile(path.join(output, 'manifest.json'), JSON.stringify({
  version: 1,
  persona: 'Nova',
  disclosure: 'AI-generated interviewer. The prototype uses a generated still with subtle camera movement; it does not create facial animation or lip synchronization.',
  resolution: {width: 1280, height: 720, fps: 24, durationSeconds: 5},
  fallback: '/nova-interview-room-demo-v2.png',
  states: Object.fromEntries(states.map(state => [state, `/assets/interviewer/nova/${state}.mp4`])),
}, null, 2) + '\n');
console.log(`Rendered ${states.length} reusable clips into ${output}`);
