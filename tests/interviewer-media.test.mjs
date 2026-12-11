import test from 'node:test';
import assert from 'node:assert/strict';
import {BrowserSpeechProvider, speechLanguage} from '../studio/browser-speech.mjs';
import {AVATAR_STATES, AVATAR_ASSET_BASE, InterviewerAvatar, PreRenderedVideoProvider, StaticImageProvider, interviewerState} from '../studio/interviewer-avatar.mjs';

class FakeUtterance { constructor(text) { this.text = text; } }
function speechHarness(voices = [{lang:'en-GB',name:'UK voice'}]) {
  const utterances=[];
  const synthesis={speaking:false,paused:false,getVoices:()=>voices,speak(item){utterances.push(item);this.speaking=true;item.onstart?.();},cancel(){this.speaking=false;},pause(){this.paused=true;},resume(){this.paused=false;}};
  return {provider:new BrowserSpeechProvider({synthesis,Utterance:FakeUtterance,language:'en-GB'}),synthesis,utterances};
}

test('interviewer state derives from the live interview lifecycle',()=>{
  assert.equal(interviewerState(null),'idle');
  assert.equal(interviewerState({ready:false}),'welcome');
  assert.equal(interviewerState({ready:true,voicing:true}),'speaking');
  assert.equal(interviewerState({ready:true,listening:true}),'listening');
  assert.equal(interviewerState({ready:true,awaitingTurn:true}),'thinking');
  assert.equal(interviewerState({closed:true}),'completed');
  assert.equal(interviewerState({avatarError:true}),'error');
});

test('video provider maps known states and image provider is the fallback',()=>{
  const provider=new PreRenderedVideoProvider();
  for(const state of AVATAR_STATES.filter(s=>s!=='error')) assert.equal(provider.source(state),`${AVATAR_ASSET_BASE}${state}.mp4`);
  assert.equal(provider.source('unknown'),`${AVATAR_ASSET_BASE}idle.mp4`);
  assert.equal(new StaticImageProvider({poster:'/portrait.png'}).source(),'/portrait.png');
});

test('speech prefers selected English locale and reads a dynamic question',async()=>{
  const h=speechHarness(),events=[];
  assert.equal(speechLanguage('en-US'), 'en-US');
  assert.equal(speechLanguage('fr-FR'), 'en-GB');
  assert.equal(await h.provider.speak('How would you test a retry-safe payment API?',{onStart:()=>events.push('start'),onEnd:()=>events.push('end')}),true);
  assert.equal(h.utterances[0].text,'How would you test a retry-safe payment API?');
  assert.equal(h.utterances[0].lang,'en-GB');
  h.utterances[0].onend();
  assert.deepEqual(events,['start','end']);
});

test('speech can pause, resume and stop without leaving an active utterance',async()=>{
  const h=speechHarness();
  await h.provider.speak('Describe your automation strategy.');
  h.provider.pause(); assert.equal(h.provider.paused,true);
  h.provider.resume(); assert.equal(h.provider.paused,false);
  h.provider.cancel(); assert.equal(h.provider.current,null); assert.equal(h.synthesis.speaking,false);
});

test('unsupported Web Speech API returns false and keeps text available',async()=>{
  const provider=new BrowserSpeechProvider({synthesis:null,Utterance:null});
  assert.equal(provider.supported(),false);
  assert.equal(await provider.speak('The written question remains visible.'),false);
});

test('cancel while voices are loading prevents stale utterance from starting',async()=>{
  const h=speechHarness([]);let release;
  h.synthesis.getVoices=()=>[];
  h.synthesis.addEventListener=(_event,callback)=>{release=callback;};
  h.synthesis.removeEventListener=()=>{};
  const pending=h.provider.speak('A question still loading.');
  h.provider.cancel();
  await pending;
  release?.();
  assert.equal(h.utterances.length,0);
});

test('interviewer video controller falls back when browser blocks video playback',async()=>{
  const classList={add(){},remove(){}};
  const video={videoWidth:0,readyState:0,currentSrc:'',src:'',classList,addEventListener(){},getAttribute(){return this.src;},load(){},play(){return Promise.reject(new Error('blocked'));},pause(){},removeAttribute(){}};
  const poster={classList,addEventListener(){}};
  const status={textContent:''},caption={textContent:'',hidden:true};
  const root={dataset:{},classList,setAttribute(){},innerHTML:'',querySelector(selector){return selector==='video'?video:selector==='img'?poster:selector.includes('status')?status:caption;}};
  const avatar=new InterviewerAvatar(root,{videoEnabled:true,provider:{source:()=>'/idle.mp4'}});
  avatar.setState('idle',{caption:'Read me',captionsEnabled:true});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(root.dataset.avatarState,'idle');
  assert.equal(root.dataset.videoError,'true');
  assert.equal(caption.textContent,'Read me');
  avatar.setState('speaking',{caption:'Question subtitle',captionsEnabled:true});
  assert.equal(caption.hidden,false);
});
