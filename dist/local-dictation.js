// Public on-device dictation module; no cloud recognition fallback.
'use strict';
// Never fall back to browser/cloud recognition: processLocally is mandatory.
window.PrepLocalDictation=class{
 async start(onText,onState,onEnd){
  const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Engine||typeof Engine.available!=='function')throw new Error('On-device voice transcription is unavailable in this browser. Please type your answer.');
  const recognition=new Engine();this.engine=recognition;
  if(!('processLocally' in recognition))throw new Error('On-device voice transcription is unavailable in this browser. Please type your answer.');
  const availability=await Engine.available({langs:['en-GB'],processLocally:true});
  if(this.cancelled)return false;
  if(availability!=='available')throw new Error('On-device English voice transcription is not installed. Please type your answer; audio will not be sent to a cloud recogniser.');
  recognition.processLocally=true;recognition.lang='en-GB';recognition.continuous=true;recognition.interimResults=false;
  recognition.onresult=event=>{if(this.cancelled)return;let text='';for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal)text+=event.results[i][0].transcript+' ';if(text.trim())onText(text.trim());};
  recognition.onspeechstart=()=>onState(true);recognition.onspeechend=()=>onState(false);
  recognition.onerror=()=>{this.abort();onEnd('Local voice transcription stopped. You can review the text or type your answer.');};
  recognition.onend=()=>{clearTimeout(this.stopTimer);onEnd('Review your transcribed answer, remove confidential details, then choose Send answer.');this.resolveStop?.();this.resolveStop=null;};
  recognition.start();return true;
 }
 stop(){if(!this.engine||this.cancelled)return Promise.resolve();return new Promise(resolve=>{this.resolveStop=resolve;this.stopTimer=setTimeout(()=>{this.abort();resolve();},2000);this.engine.stop();});}
 abort(){this.cancelled=true;clearTimeout(this.stopTimer);this.resolveStop?.();this.resolveStop=null;if(this.engine){this.engine.onresult=null;this.engine.onend=null;this.engine.onerror=null;this.engine.abort();}}
};
