'use strict';
window.InterviewStudio=(()=>{
  let availability=null,loadedWorkspace=null,loading=false,loadError=false,generation=0,run=null,setupDraft=null,setupWorkspace=null;
  const isRoute=()=>['home','studio'].includes(route().path);
  const micIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg>';
  const options=(values,selected)=>values.map(([value,label])=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`).join('');
  const catalogue=window.INTERVIEW_OPTIONS||{roles:roleConfig,domains};
  const normaliseDomain=value=>typeof value==='string'?(catalogue.legacyDomainAliases?.[value]??value):value;
  const interviewerName=catalogue.interviewer?.name||'Nova';
  const portrait=variant=>`<img class="nova-avatar ${variant}" src="/nova-digital-interviewer.jpg?v=navy-20261124" width="160" height="160" alt="${esc(interviewerName)}, your AI interviewer">`;

  function roleOptions(selected){return [...new Set(roleConfig.map(role=>role.group||'IT roles'))].map(group=>`<optgroup label="${esc(group)}">${options(roleConfig.filter(role=>(role.group||'IT roles')===group).map(role=>[role.id,role.name]),selected)}</optgroup>`).join('');}
  function domainOptions(selected){return catalogue.domainGroups?.length?catalogue.domainGroups.map(group=>`<optgroup label="${esc(group.name)}">${options(group.domains.map(domain=>[domain,domain]),selected)}</optgroup>`).join(''):options(domains.map(domain=>[domain,domain]),selected);}

  function defaults(){
    const old={...(state.studioSetup||{}),...(setupDraft||{})},journey=state.learningJourney||{};const requested=Object.fromEntries(route().query);if(!setupDraft)for(const key of ['role','domain','language','company','focus'])if(requested[key])old[key]=requested[key];
    old.domain=normaliseDomain(old.domain);const previousDomain=normaliseDomain(journey.domain);
    return {role:roleConfig.some(role=>role.id===old.role)?old.role:roleConfig.some(role=>role.id===journey.role)?journey.role:'software-engineer',round:'technical',domain:domains.includes(old.domain)?old.domain:domains.includes(previousDomain)?previousDomain:'General / Cross-industry',language:Object.hasOwn(languageConfig,old.language)?old.language:currentLanguage,level:['intermediate','senior','lead'].includes(old.level)?old.level:'senior',minutes:5,mode:old.mode==='voice'?'voice':'text',company:typeof (old.company??journey.company)==='string'?(old.company??journey.company).slice(0,120):'',focus:typeof old.focus==='string'?old.focus.slice(0,400):''};
  }
  function notice(){
    if(loadError)return {title:'Connection unavailable',text:'We could not check the interview service. Your practice materials are still available. Reload the page to try again.'};
    if(!availability)return {title:'Checking the connection',text:'Choose your interview settings while we check the AI interviewer.'};
    if(!availability.enabled)return {title:'Live interviews are not connected yet',text:'You can choose your interview settings. Starting a session becomes available once the site’s Gemini connection is enabled.'};
    if(!availability.eligible)return {title:'Sign in to start',text:'Sign in to your account, then reload this page. The free preview requires an account.'};
    if(!availability.capacityAvailable)return {title:'Interviews are temporarily unavailable',text:'Please try again later. You will not be charged to start the free session.'};
    if(availability.subscribed)return {title:'Your subscription is active',text:'Unlimited AI interview practice, with access to the learning and coding resources.'};
    if(availability.remaining===0)return {title:'Your free AI-powered job interview is complete',text:'Get Pro with a monthly subscription.'};
    return {title:'1 AI-powered job interview, free',text:'Practise with Nova in one free interview. Subscribe only when you choose.'};
  }
  const canStart=()=>!!availability?.enabled&&availability.eligible&&availability.capacityAvailable&&(availability.subscribed||availability.remaining>0);
  function setupForm(){const p=defaults();return `<form id="studio-setup" class="studio-setup" aria-labelledby="studio-setup-heading"><h2 id="studio-setup-heading">Your technical interview setup</h2><div class="studio-fields"><label>Which role are you preparing for?<select name="role">${roleOptions(p.role)}</select></label><label>Business domain<select name="domain">${domainOptions(p.domain)}</select></label><label>Programming language<select name="language">${options(Object.entries(languageConfig).map(([id,value])=>[id,value.name]),p.language)}</select></label><div class="company-field"><label for="studio-company">Target company</label><input id="studio-company" name="company" maxlength="120" value="${esc(p.company)}" placeholder="Search or enter a company · optional" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="company-results" aria-describedby="company-search-status"><div id="company-results" class="company-results" role="listbox" aria-label="Company suggestions" hidden></div><span id="company-search-status" class="company-search-status" role="status"></span></div><input type="hidden" name="round" value="technical"><label>Experience level<select name="level">${options([['intermediate','Intermediate'],['senior','Senior'],['lead','Lead / Director']],p.level)}</select></label></div><label class="studio-focus">Topic focus (optional)<input name="focus" maxlength="400" value="${esc(p.focus)}" placeholder="For example: collections, APIs or system design"></label><fieldset class="studio-mode"><legend>How would you like to answer?</legend><label><input type="radio" name="mode" value="text" ${p.mode==='text'?'checked':''}><span><strong>By text</strong><small>Listen or read, then type your answer.</small></span></label><label><input type="radio" name="mode" value="voice" ${p.mode==='voice'?'checked':''}><span><strong>By voice</strong><small>Dictate on-device, review the text, then send.</small></span></label></fieldset><label class="studio-consent"><input type="checkbox" name="consent" required ${setupDraft?.consent?'checked':''}><span>I agree to the processing of my answers, and audio when I choose to speak, as described on the <a href="/privacy.html" target="_blank" rel="noopener noreferrer">Privacy page</a>.</span></label><p class="studio-data-note">Use fictional examples. Abusive language and detected confidential data are blocked before interview processing. Voice dictation requires on-device transcription. Your free access includes one AI-powered job interview. No card needed. Your settings, question progress and latest feedback are saved privately so you can resume; submitted answers and audio are not stored. Avoid confidential information. <a href="/privacy.html" target="_blank" rel="noopener noreferrer">Privacy page</a></p></form>`;}
  function sessionActions(){
    if(availability?.subscribed)return `<button class="button primary large" type="submit" form="studio-setup" ${!canStart()?'disabled':''}>Start AI mock interview<span class="session-button-detail">Pro · Unlimited monthly interviews</span></button>`;
    const used=availability?.remaining===0,resuming=availability?.started&&!used;
    return `<div class="session-options" aria-label="Choose your AI mock interview session"><section class="session-option session-option-free"><span class="session-option-label">BASIC</span><h3>1 AI-powered job interview</h3><p>One AI interview, 3 ATS resume reviews and the common question bank. No card needed.</p><button class="button primary session-start" type="submit" form="studio-setup" ${!canStart()?'disabled':''}>${used?'Free interview completed':resuming?'Resume free AI mock interview':'Start free AI mock interview'}<span class="session-button-detail">${used?'Free interview used':resuming?'Continue your interview':'1 interview · £0'}</span></button></section><section class="session-option session-option-paid"><span class="session-option-label">PRO</span><h3>Prepare with Pro.</h3><p>Unlimited AI-based voice job interviews, ATS resume reviews and full access to resources, including the coding lab, common question bank and company-specific question bank.</p><button class="button session-upgrade" type="button" data-studio-continue>Get Pro<span class="session-button-detail">£9.99 / month · Cancel anytime</span></button></section></div><a class="session-compare" href="#/plans">Compare plans</a>`;
  }
  const answerCount=target=>target.messages.filter(message=>message.role==='user'&&message.kind==='answer'&&!message.failed&&message.text.trim()).length;
  const hasQuestion=target=>target.messages.some(message=>message.role==='assistant'&&message.kind!=='summary'&&message.text.trim());
  const canResumeFree=target=>target.preview&&!target.subscribed&&!target.summaryText&&!target.expired&&Date.now()<target.expiresAt;
  function reviewForm(){return `<section class="flow-end-step"><div class="flow-end-heading"><span class="studio-eyebrow">YOUR NEXT STEP</span><h3>Keep the conversation going?</h3><p>${run.subscribed?'Your subscription is active. Continue this conversation or start another interview.':canResumeFree(run)?'Your free interview is paused. Resume within its current session or subscribe for unlimited AI interviews.':'Your free AI-powered job interview is complete. Subscribe for £9.99/month for unlimited AI mock interviews and all resources.'}</p>${canResumeFree(run)?'<button class="button primary" data-studio-resume-free>Resume free AI mock interview</button>':''}<button class="button ${canResumeFree(run)?'':'primary'}" data-studio-continue>${run.subscribed?'Continue AI mock interview':'Get Pro'}</button><button class="button" data-studio-new>Choose another interview</button></div>${run.summaryText?`<details class="flow-feedback" open><summary>Your practice feedback</summary><p>${esc(run.summaryText)}</p></details>`:''}<label class="flow-reflection-label" for="flow-reflection">One thing you want to improve (optional)</label><textarea id="flow-reflection" rows="3" maxlength="3000" placeholder="Keep a short note for your next attempt…">${esc(run.reflection||'')}</textarea><p class="studio-data-note">Your note stays on this page. Download the transcript to keep a copy.</p></section>`;}
  function sessionPanel(){
    if(!run)return `<section class="studio-room studio-room-empty"><div class="studio-interviewer">${portrait('nova-avatar-hero')}<span>${esc(interviewerName)} · AI INTERVIEWER</span><h2>A conversation that starts with your role.</h2><p>Your interviewer asks the first question, listens to your answer and follows up. You can switch between text and voice during the session.</p></div><div class="studio-empty-steps"><p><strong>Choose your setting.</strong> Pick a role, domain and experience level.</p><p><strong>Answer one question at a time.</strong> Clarify, think aloud and give a concrete example.</p><p><strong>Reflect at the end.</strong> Ask for an AI-generated practice summary and next steps.</p></div><p class="studio-feedback-note">Practice feedback is advisory. It does not certify readiness or predict a hiring decision.</p></section>`;
    const p=run.selection,role=roleConfig.find(role=>role.id===p.role);
    return `<section class="studio-room studio-live-room"><header class="studio-session-heading"><div class="nova-session-identity">${portrait('nova-avatar-session')}<div><span class="studio-eyebrow">${esc(interviewerName.toUpperCase())} · AI INTERVIEWER</span><h2>${esc(role.name)}</h2><p>Technical & coding practice · ${esc(p.domain)}${p.company?' · '+esc(p.company):''} · ${run.subscribed?'Pro interview':'Free AI-powered job interview'}</p><output id="studio-time-output" class="flow-session-time" aria-label="Interview question progress"></output></div></div><span class="studio-session-badge" data-studio-status></span></header><p class="studio-session-message" data-studio-message role="status"></p><div class="studio-transcript" data-studio-transcript role="log" aria-label="Interview transcript" aria-relevant="additions text"></div><div class="studio-response"><div class="studio-response-tools"><button class="button small" data-studio-mic>${micIcon}<span>Start speaking</span></button><button class="button small" data-studio-explain>Provide Explanation</button><button class="button small" data-studio-answer>Provide Answer</button><button class="button small" data-studio-stop-voice hidden>Stop voice</button><button class="button small" data-studio-retry hidden>Retry voice answer</button></div>${voiceSignal(run)}<form id="studio-answer-form"><label for="studio-answer">Your answer</label><textarea id="studio-answer" rows="4" maxlength="6000" placeholder="Type your answer, or choose Start speaking…">${esc(run.draft||'')}</textarea><div class="studio-send-row"><small data-studio-answer-help>Use fictional examples and placeholders. Review your answer before sending.</small><button class="button primary" type="submit" data-studio-send>Send answer</button></div></form></div><footer class="studio-session-footer"><button class="button" data-studio-finish>Finish & get feedback</button><button class="button quiet" data-studio-stop>Pause interview</button><button class="button quiet" data-studio-download>Download transcript</button>${run.closed?'<button class="button primary" data-studio-new>Set up another interview</button>':''}</footer>${run.closed?reviewForm():''}<p class="studio-feedback-note">AI feedback may be incomplete or mistaken. It should refer to your actual answers; it is not an automated grade or hiring prediction.</p></section>`;
  }
  function page(){const status=notice(),showStatus=loadError||!availability?.enabled||!availability?.eligible||!availability?.capacityAvailable,step=!run?0:run.closed?2:1;return `<div class="interview-studio interview-flow"><nav class="flow-steps" aria-label="Interview steps">${['Set up','Conversation','Next step'].map((label,index)=>`<span ${index===step?'aria-current="step"':''} data-step="${index}" class="${index===step?'is-current':index<step?'is-done':''}"><b>${index<step?'✓':index+1}</b>${label}</span>`).join('')}</nav>${!run?`<header class="flow-intro"><div class="nova-introduction">${portrait('nova-avatar-mobile')}<span class="studio-eyebrow">INTERVIEW PRACTICE WITH ${esc(interviewerName.toUpperCase())}</span></div><h1>Practise your<br><em>technical interview.</em></h1><p>Choose your role, domain and language. ${esc(interviewerName)} will lead a technical and coding conversation.</p><span class="flow-free-badge">${availability?.subscribed?'Pro · Unlimited monthly interviews':'1 AI-powered job interview free · No card needed'}</span></header><div class="flow-setup-layout">${setupForm()}<aside class="flow-what-to-expect"><div class="nova-profile">${portrait('nova-avatar-hero')}<span class="nova-name">Meet ${esc(interviewerName)}.</span><span class="nova-role">Your AI interviewer</span></div><h2>Choose your AI mock.</h2><p>Questions tailored to your role. Answer by text or voice, then reflect on your feedback.</p>${sessionActions()}<small>Representative practice for your target company. Feedback is AI-generated, not a hiring decision.</small></aside></div>`:`<header class="flow-session-intro"><span class="studio-eyebrow">${run.closed?'INTERVIEW PAUSED':'YOUR INTERVIEW'}</span><h1>${run.closed?'Your next step.':'You’re in the conversation.'}</h1></header>${sessionPanel()}`}${showStatus||availability?.subscribed?`<section class="flow-service-notice">${showStatus?`<div role="status"><strong>${esc(status.title)}</strong><p>${esc(status.text)}</p></div>`:''}${availability?.subscribed?'<a class="button small" href="/library.html#/learning?language=java">Learning & coding resources ↗</a><a class="button small" href="#/checkout">Subscription</a>':''}</section>`:''}</div>`;}
  async function api(path,body,signal,workspace=state.pilotWorkspaceKey){
    const response=await fetch('/api/studio/'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(workspace?{'X-PrepSpace-Workspace':workspace}:{})},...(body?{body:JSON.stringify(body)}:{}),signal,cache:'no-store'});
    const value=await response.json();if(!response.ok)throw Object.assign(new Error(value.error||'The interview service is unavailable.'),{code:value.code});return value;
  }
  async function mount(){
    if(!isRoute())return;
    await window.PrepPilotUI.ensureWorkspace();
    if(!isRoute())return;
    const key=state.pilotWorkspaceKey;if(setupWorkspace&&setupWorkspace!==key)setupDraft=null;setupWorkspace=key;
    if(loadedWorkspace===key||loading){paint();return;}
    const token=++generation;loading=true;loadError=false;loadedWorkspace=key;
    try{const result=await api('status');if(token===generation&&key===state.pilotWorkspaceKey)availability=result;}
    catch{if(token===generation){loadError=true;availability=null;}}
    finally{loading=false;if(token===generation&&isRoute())render();}
  }
  function transcriptHtml(){return run.messages.filter(message=>message.kind!=='request').map(message=>`<article class="studio-message" data-speaker="${message.role}"><span>${message.role==='assistant'?esc(interviewerName)+(message.kind?.startsWith('help-')?' · '+(message.kind==='help-answer'?'Illustrative answer':'Explanation')+' · AI assistance':' · AI interviewer'):'You'}${message.interrupted?' · interrupted':''}${message.failed?' · not sent':''}</span><p>${esc(message.text)}</p></article>`).join('')||'<div class="studio-waiting">Connecting to your interviewer. The first question will appear here after Gemini responds.</div>';}
  function voiceSignal(target){return `<div class="studio-voice-signal" data-voice-signal ${!target.listening||target.capturePending||target.closed?'hidden':''}><div class="voice-signal-bars" data-voice-bars role="img" aria-label="Speech activity">${Array.from({length:9},()=>'<i aria-hidden="true"></i>').join('')}</div><span>Listening<span class="voice-signal-dots" aria-hidden="true">…</span></span></div>`;}
  function paintVoiceSignal(target){const signal=document.querySelector('[data-voice-signal]');if(!signal||run!==target)return;const visible=target.listening&&!target.capturePending&&!target.stoppingCapture&&!target.closed;signal.hidden=!visible;const level=visible?target.voiceLevel||0:0;signal.dataset.speaking=String(level>.02);signal.querySelectorAll('i').forEach((bar,i)=>{bar.style.height=(4+level*[10,18,26,16,30,20,26,16,10][i])+'px';});}
  function paint(){
    if(!run)return;
    paintVoiceSignal(run);
    const root=document.querySelector('.studio-live-room');if(!root)return;
    const text=(selector,value)=>{const element=root.querySelector(selector);if(element)element.textContent=value;};
    text('[data-studio-status]',run.closed?'Session ended':run.listening?'Listening':run.finishRequested?'Wrapping up':run.ready?'Connected':'Connecting');
    text('[data-studio-message]',run.message||'');
    const transcript=root.querySelector('[data-studio-transcript]');
    if(transcript){const nearBottom=transcript.scrollHeight-transcript.scrollTop-transcript.clientHeight<80;transcript.innerHTML=transcriptHtml();if(nearBottom)transcript.scrollTop=transcript.scrollHeight;}
    const unavailable=!run.ready||run.closed||run.finishRequested||run.helpPending;const retry=root.querySelector('[data-studio-retry]');if(retry){retry.hidden=!run.pendingVoice;retry.disabled=unavailable||run.awaitingTurn;}
    for(const selector of ['[data-studio-send]','[data-studio-explain]','[data-studio-answer]']){const button=root.querySelector(selector);if(button)button.disabled=unavailable||run.awaitingTurn||run.listening||run.capturePending||run.stoppingCapture;}
    const microphone=root.querySelector('[data-studio-mic]');if(microphone){microphone.disabled=unavailable||run.awaitingTurn||run.capturePending||run.stoppingCapture;microphone.querySelector('span').textContent=run.listening?'Finish voice answer':run.capturePending?'Opening microphone…':'Start speaking';microphone.classList.toggle('is-listening',run.listening);microphone.setAttribute('aria-pressed',String(run.listening));}
    const stopVoiceButton=root.querySelector('[data-studio-stop-voice]');if(stopVoiceButton)stopVoiceButton.hidden=!run.voicing;
    for(const selector of ['[data-studio-finish]','[data-studio-stop]']){const button=root.querySelector(selector);if(button)button.disabled=run.closed||(selector.includes('finish')&&unavailable);}
    text('[data-studio-answer-help]',run.closed?'The session has ended. Download the transcript before leaving.':run.awaitingTurn?'You can draft your answer while the interviewer finishes. Send it when the question is complete.':run.listening?'Finish your voice answer before sending a typed answer.':'Take a moment to think. Send your answer when you’re ready.');
  }
  function mergeText(previous,delta){return previous&&delta.startsWith(previous)?delta:previous+delta;}
  function appendReply(target,text,role){
    if(!text)return;
    const field=role==='assistant'?'reply':'voiceReply';
    target[field]??={role,kind:role==='user'?'answer':target.ending?'summary':target.helpKind?'help-'+target.helpKind:'question',text:''};
    if(!target.messages.includes(target[field]))target.messages.push(target[field]);
    target[field].text=mergeText(target[field].text,String(text));
    if(role==='assistant'&&target.ending)target.summaryText=target[field].text;
    if(target.messages.reduce((n,item)=>n+item.text.length,0)>60000)terminate(target,'The transcript limit was reached. You can download the recorded conversation.');
  }
  function kickoff(target){
    if(target.closed||target.started||!target.live||!target.ready)return;
    target.started=true;target.awaitingTurn=true;target.message='Your AI interviewer is preparing the first question.';
    const history=target.messages.filter(m=>m.kind!=='request'&&!m.failed).slice(-12).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:(m.kind?.startsWith('help-')?'AI learning assistance, not independent candidate work: ':'')+m.text.slice(-6000)}]}));const instruction=history.length?'Continue this practice interview from the preceding conversation. Do not reintroduce yourself or repeat answered questions. Ask one relevant follow-up, then wait for my answer.':'Start the selected practice interview now. Greet me briefly, ask your first relevant question, then wait for my answer.';try{target.live.sendClientContent({turns:[...history,{role:'user',parts:[{text:instruction}]}],turnComplete:true});}catch{terminate(target,'The interview connection closed before the first question.');}paint();
  }
  function onMessage(target,message){
    if(run!==target||target.closed)return;
    if(message.setupComplete){clearTimeout(target.handshake);target.ready=true;kickoff(target);}
    if(message.goAway){terminate(target,'The provider session is ending. Download your transcript; start a fresh session if your allowance permits.');return;}
    const content=message.serverContent;
    if(!content){paint();return;}
    if(content.interrupted){target.audio.stopPlayback();if(target.reply)target.reply.interrupted=true;target.reply=null;}
    if(content.inputTranscription?.text)appendReply(target,content.inputTranscription.text,'user');
    const transcript=content.outputTranscription?.text;
    if(transcript)appendReply(target,transcript,'assistant');
    for(const part of content.modelTurn?.parts||[]){
      if(!transcript&&part.text&&!part.thought)appendReply(target,part.text,'assistant');
      if(target.sound&&!target.muteCurrentTurn&&part.inlineData?.data)try{target.audio.play(part.inlineData.data,part.inlineData.mimeType);}catch{target.message='Spoken playback is unavailable. Continue with the written transcript.';}
    }
    if(transcript||content.modelTurn)target.message=target.ending?'Receiving your practice summary.':target.finishRequested?'Finishing the current reply before requesting your summary.':'Read or listen, then answer when you are ready.';
    if(content.generationComplete)target.generationComplete=true;
    if(content.turnComplete){
      target.awaitingTurn=false;target.reply=null;target.voiceReply=null;target.helpKind=null;target.muteCurrentTurn=false;
      if(target.ending){target.summaryStatus=target.summaryText?.trim()?'complete':'not_received';terminate(target,target.summaryStatus==='complete'?'Interview finished. Review the AI practice summary and download your transcript.':'The interviewer ended without a written summary. You can still record your own reflection.');return;}
      if(target.finishRequested){requestSummary(target);return;}
    }
    paint();
  }
  async function start(form){
    if(run&&!run.closed)return;
    const data=Object.fromEntries(new FormData(form));data.minutes=30;data.consent=data.consent==='on';
    if(!canStart()){toast(notice().text);return;}
    state.studioSetup={...data};delete state.studioSetup.consent;persist();
    await startSelection(data);
  }
  async function startSelection(data,messages=[]){
    const target={selection:{...data,minutes:30},workspace:state.pilotWorkspaceKey,sessionId:crypto.randomUUID(),messages:messages.filter(m=>['user','assistant'].includes(m.role)&&typeof m.text==='string').slice(-20).map(m=>({...m})),draft:'',audio:new window.PrepStudioAudio(),sound:true,ready:false,closed:false,ending:false,finishRequested:false,awaitingTurn:false,summaryStatus:'not_received',listening:false,capturePending:false,stoppingCapture:false,abort:new AbortController(),leaseEpoch:0,message:'Connecting to your AI interviewer…'};run=target;target.audio.onPlaybackChange=active=>{if(run===target&&!target.closed){target.voicing=active;paint();}};
    if(target.sound)try{await target.audio.preparePlayback();}catch{target.sound=false;}
    render();await connectLease(target);
  }
  async function connectLease(target){
    const epoch=++target.leaseEpoch;target.started=false;target.ready=false;target.awaitingTurn=false;target.reply=null;target.voiceReply=null;target.helpKind=null;target.muteCurrentTurn=false;
    try{
      const details=await api('session',{...target.selection,requestId:target.sessionId},target.abort.signal,target.workspace);
      if(run!==target||target.closed){api('end',{sessionId:details.sessionId},undefined,target.workspace).catch(()=>{});return;}
      if(details.transport==='questions'&&details.moderated===true){applyQuestionTurn(target,details);return;}
      throw new Error('A moderated interview connection is required.');
    }catch(error){if(error.code==='content_blocked'&&!target.closed){target.closed=true;target.abort.abort();target.audio.close().catch(()=>{});setupDraft={...target.selection};if(run===target){run=null;render();toast(error.message);}return;}if(!target.closed)terminate(target,error.name==='AbortError'?'Interview cancelled.':error.message||'The AI interview could not connect. Your existing subscription or payment status has not been changed.');}
  }
  function stopSpeaking(target){target.voiceEpoch=(target.voiceEpoch||0)+1;target.voicing=false;target.audio.stopPlayback();paint();}
  async function speakQuestion(target,text,kind='question'){
    if(!target.sound||target.closed||target.listening||!text)return;
    if(!target.preview)return;
    const epoch=(target.voiceEpoch||0)+1;target.voiceEpoch=epoch;target.voicing=true;paint();let localFallback=false;const key=target.questionNumber+':'+kind;
    try{target.speechCache??=new Map();let audio=target.speechCache.get(key);if(!audio){const response=await api('preview/speech',{sessionId:target.sessionId,questionNumber:target.questionNumber,kind,requestId:crypto.randomUUID()},target.abort.signal,target.workspace);audio=response.audio;if(!audio)throw new Error('AI voice unavailable');target.speechCache.set(key,audio);if(target.speechCache.size>6)target.speechCache.delete(target.speechCache.keys().next().value);}
      if(target.closed||run!==target||epoch!==target.voiceEpoch)return;await target.audio.playEncoded(audio);
    }catch(error){if(error.code==='interview_expired'){expireFreeInterview(target);return;}if(error.code==='content_blocked'){target.message=error.message;return;}if(!target.closed&&epoch===target.voiceEpoch){let fallback=false;try{fallback=target.audio.speak?.(text,()=>{if(epoch===target.voiceEpoch){target.voicing=false;paint();}});}catch{}localFallback=!!fallback;target.message=fallback?'AI voice is unavailable; using a local browser voice.':'AI voice is unavailable. The written text is ready.';}}
    finally{if(epoch===target.voiceEpoch&&!localFallback){target.voicing=false;paint();}}
  }
  async function provideHelp(kind){
    const target=run;if(!target||target.closed||!target.ready||target.awaitingTurn||target.helpPending||target.listening||target.capturePending)return;
    stopSpeaking(target);
    if(!target.preview){target.helpKind=kind;send(kind==='answer'?'Provide an illustrative worked answer to your current question, with the key reasoning. Label this as AI assistance, not my answer. Do not ask another question; wait for my own attempt.':'Explain your current question and a useful approach without giving the full worked answer. Label this as AI assistance, not my answer. Do not ask another question; wait for my own attempt.',true);return;}
    target.helpPending=true;target.message=kind==='answer'?'Preparing an illustrative answer…':'Preparing an explanation…';paint();
    try{target.helpCache??=new Map();const key=target.questionNumber+':'+kind;let text=target.helpCache.get(key);if(!text){const response=await api('preview/help',{sessionId:target.sessionId,questionNumber:target.questionNumber,kind,requestId:crypto.randomUUID()},target.abort.signal,target.workspace);text=response.text;if(!text)throw new Error('Help unavailable');target.helpCache.set(key,text);}
      if(target.closed||run!==target)return;if(!target.messages.some(m=>m.kind==='help-'+kind&&m.number===target.questionNumber&&m.text===text))target.messages.push({role:'assistant',kind:'help-'+kind,text,number:target.questionNumber});target.message='AI assistance shown. The current question is unchanged; try your own answer when ready.';speakQuestion(target,text,kind);
    }catch(error){if(!target.closed)target.message=error.message||'Help is unavailable. Your question is unchanged.';}
    finally{target.helpPending=false;paint();if(target.expiryPending||!target.subscribed&&target.expiresAt&&Date.now()>=target.expiresAt)expireFreeInterview(target);}
  }

  function applyQuestionTurn(target,details){
    target.preview=true;target.subscribed=details.subscribed===true;target.sessionId=details.sessionId;target.selection={...details.selection,consent:target.selection.consent};target.questionNumber=details.questionNumber;target.questionsAnswered=details.questionsAnswered;target.ready=true;target.awaitingTurn=false;target.expired=details.expired===true;target.expiresAt=details.expiresAt?Date.parse(details.expiresAt):null;
    clearTimeout(target.deadline);
    if(details.completed){target.summaryText=details.summary||'';target.summaryStatus=target.summaryText?'complete':'not_received';if(target.summaryText)target.messages.push({role:'assistant',kind:'summary',text:target.summaryText});terminate(target,target.subscribed?'Your interview is complete. Review your feedback or start another session.':'Your free AI-powered job interview has ended. Subscribe for unlimited interviews.');return;}
    if(!target.subscribed&&Number.isFinite(target.expiresAt))target.deadline=setTimeout(()=>expireFreeInterview(target),Math.max(0,target.expiresAt-Date.now()));
    if(target.messages.at(-1)?.text!==details.question)target.messages.push({role:'assistant',kind:'question',text:details.question,number:details.questionNumber});
    target.message='Answer when you are ready.';if(run===target&&isRoute())render();paint();speakQuestion(target,details.question);
  }
  async function expireFreeInterview(target){
    if(target.closed||target.subscribed||target.expiring)return;
    target.expired=true;target.dictation?.abort();target.listening=false;target.capturePending=false;stopSpeaking(target);
    if(target.awaitingTurn||target.helpPending){target.expiryPending=true;target.message='Your free interview is ending. Finishing the current request…';paint();return;}
    target.expiring=true;await finishModerated(target,true);
  }
  async function sendQuestionAnswer(target,payload){
    if(target.closed||target.awaitingTurn)return;
    target.awaitingTurn=true;stopSpeaking(target);target.pendingVoice=payload.audio?payload:null;target.message='Nova is considering your answer…';paint();
    const text=payload.answer||'',number=target.questionNumber;
    try{
      const details=await api('preview/answer',{sessionId:target.sessionId,requestId:crypto.randomUUID(),questionNumber:number,history:target.messages.filter(m=>m.kind!=='request'&&!m.failed).slice(-20).map(m=>({role:m.role,text:(m.kind?.startsWith('help-')?'AI learning assistance, not independent candidate work: ':'')+m.text})),...payload},target.abort.signal,target.workspace);
      if(run!==target||target.closed)return;
      target.pendingVoice=null;target.messages.push({role:'user',kind:'answer',text:text||details.transcript||'Voice answer received; transcription unavailable after reconnection.',number});
      const field=document.getElementById('studio-answer');if(text&&field?.value===text){field.value='';target.draft='';}
      applyQuestionTurn(target,details);
    }catch(error){if(!target.closed){target.awaitingTurn=false;if(error.code==='interview_expired'||!target.subscribed&&target.expiresAt&&Date.now()>=target.expiresAt){await expireFreeInterview(target);return;}target.message=error.message||'Your answer could not be processed. Your interview is unchanged; retry when ready.';paint();}}
  }
  async function renew(target){
    if(target.closed||target.finishRequested)return terminate(target,'This interview connection ended. You can continue with your active subscription.');
    target.message='Reconnecting your conversation. Your answers are kept.';target.ready=false;target.leaseEpoch++;paint();
    try{await stopVoice(target);}catch{}target.audio.stopPlayback();try{target.live?.close();}catch{}
    clearTimeout(target.handshake);clearTimeout(target.expiry);
    try{await api('end',{sessionId:target.sessionId},undefined,target.workspace);if(target.closed)return;target.sessionId=crypto.randomUUID();await connectLease(target);}catch{terminate(target,'The conversation could not reconnect. You can resume it with your subscription when the connection is available.');}
  }
  async function resume(context){
    try{await window.PrepPilotUI.ensureWorkspace();const status=await api('status');availability=status;if(!status.subscribed)throw new Error('A verified active subscription is required.');if(!context?.selection?.consent){run=null;render();return;}await startSelection({...context.selection,consent:true},context.messages||[]);}catch(error){toast(error.message||'The interview could not resume.');}
  }
  async function stopVoice(target,flush=true){
    clearTimeout(target.voiceDeadline);
    target.stoppingCapture=true;paint();
    if(flush)await target.dictation?.stop();else target.dictation?.abort();
    target.listening=false;target.capturePending=false;target.stoppingCapture=false;target.voiceLevel=0;paint();
  }
  async function microphone(){
    const target=run;if(!target||!target.ready||target.closed||target.finishRequested||target.awaitingTurn||target.helpPending)return;
    if(target.listening){await stopVoice(target);return;}
    target.capturePending=true;stopSpeaking(target);paint();
    try{
      if(!window.PrepLocalDictation)throw new Error('On-device voice transcription is unavailable. Please type your answer.');
      const dictation=new window.PrepLocalDictation();target.dictation=dictation;
      const opened=await dictation.start(text=>{if(target.closed||run!==target)return;const field=document.getElementById('studio-answer');target.draft=((field?.value||target.draft||'')+' '+text).trim().slice(0,6000);if(field)field.value=target.draft;},speaking=>{target.voiceLevel=speaking?.6:0;paintVoiceSignal(target);},message=>{if(target.closed)return;target.listening=false;target.voiceLevel=0;target.message=message;paint();});
      if(!opened||target.closed){dictation.abort();return;}
      target.listening=true;target.voiceDeadline=setTimeout(()=>stopVoice(target).catch(()=>{}),90000);
      target.message='Dictating on your device. Stop speaking, review the text, then choose Send answer. No audio is uploaded.';
    }catch(error){target.dictation?.abort();target.listening=false;target.message=error.message||'Local voice transcription is unavailable. Please type your answer.';}
    finally{target.capturePending=false;paint();}
  }
  function send(text){
    const target=run;if(!target||target.closed||!target.ready||target.finishRequested||target.awaitingTurn||target.helpPending||target.listening||target.capturePending||!target.preview)return false;
    sendQuestionAnswer(target,{answer:text});return false;
  }
  async function finishModerated(target,expired=false){
    if(target.closed||target.awaitingTurn||target.helpPending||target.listening)return;
    target.awaitingTurn=true;stopSpeaking(target);target.message='Preparing your practice feedback…';paint();
    try{const details=await api('preview/finish',{sessionId:target.sessionId,requestId:crypto.randomUUID(),questionNumber:target.questionNumber,history:target.messages.filter(m=>m.kind!=='request'&&!m.failed).slice(-20).map(m=>({role:m.role,text:m.text}))},target.abort.signal,target.workspace);if(run===target&&!target.closed)applyQuestionTurn(target,details);}
    catch(error){target.awaitingTurn=false;if(expired){terminate(target,'Your free AI-powered job interview has ended. Feedback could not be prepared; your transcript remains available.');return;}target.message=error.message||'Feedback could not be prepared. Try again.';paint();}
  }
  async function finish(target=run){
    if(!target||target.closed||target.awaitingTurn||target.helpPending)return;
    if(!target.ready){terminate(target,'Interview ended before connecting.');return;}
    await stopVoice(target);
    if(target.preview)await finishModerated(target,!target.subscribed&&Date.now()>=target.expiresAt);
  }
  function requestSummary(target){
    if(target.closed||target.ending)return;
    clearTimeout(target.finishWait);target.ending=true;target.awaitingTurn=true;target.generationComplete=false;target.audio.stopPlayback();target.reply=null;target.summaryText='';
    try{target.live.sendClientContent({turns:[{role:'user',parts:[{text:'Finish this practice interview now. Do not ask another question. Give the brief evidence-based practice summary described in your instructions, and identify anything we did not cover. Keep the summary under 100 words.'}]}],turnComplete:true});}catch{terminate(target,'The connection ended before a summary could be requested. Download the available transcript.');return;}
    target.message='Your interviewer is preparing a practice summary.';target.finishTimeout=setTimeout(()=>terminate(target,'The session ended before the complete summary arrived. Download the available transcript.'),40000);paint();
  }
  function terminate(target,message){
    if(!target||target.closed)return;
    target.closed=true;target.ready=false;target.message=message;if(target.summaryStatus!=='complete'&&target.summaryText?.trim())target.summaryStatus='partial';target.abort?.abort();
    for(const name of ['deadline','expiry','handshake','finishTimeout','finishWait','voiceDeadline'])clearTimeout(target[name]);
    target.dictation?.abort();target.audio.close().catch(()=>{});try{target.live?.close();}catch{}
    api('end',{sessionId:target.sessionId},undefined,target.workspace).catch(()=>{});
    if(run===target){loadedWorkspace=null;paint();if(isRoute())render();}
  }
  function beforeRender(){if(setupWorkspace&&setupWorkspace!==state.pilotWorkspaceKey)setupDraft=null;if(run&&run.workspace!==state.pilotWorkspaceKey){const old=run;run=null;terminate(old,'Session closed.');}else if(run&&!isRoute()&&route().path!=='checkout'){const old=run;run=null;terminate(old,'Session closed.');}else if(run&&route().path==='checkout'&&!run.closed)terminate(run,'Interview paused while you review continuation options.');}
  document.addEventListener('submit',event=>{
    if(event.target.id==='studio-setup'){event.preventDefault();start(event.target);}
    if(event.target.id==='studio-answer-form'){event.preventDefault();const field=document.getElementById('studio-answer'),text=field.value.trim();if(text&&text.length<=6000&&send(text)){run.draft='';field.value='';}}
  });
  function captureSetup(event){if(!event.target.closest?.('#studio-setup'))return;const values=Object.fromEntries(new FormData(document.getElementById('studio-setup')));setupDraft={...values,consent:values.consent==='on',minutes:5};state.studioSetup={...setupDraft};delete state.studioSetup.consent;persist();}
  document.addEventListener('change',captureSetup);
  document.addEventListener('input',event=>{captureSetup(event);if(event.target.id==='studio-answer'&&run)run.draft=event.target.value.slice(0,6000);if(event.target.id==='flow-reflection'&&run)run.reflection=event.target.value.slice(0,3000);});
  document.addEventListener('click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.matches('[data-studio-mic]'))await microphone();
    if(button.matches('[data-studio-explain]'))await provideHelp('explanation');
    if(button.matches('[data-studio-answer]'))await provideHelp('answer');
    if(button.matches('[data-studio-stop-voice]')&&run){run.muteCurrentTurn=true;stopSpeaking(run);}
    if(button.matches('[data-studio-retry]')&&run?.pendingVoice)await sendQuestionAnswer(run,run.pendingVoice);
    if(button.matches('[data-studio-resume-free]')&&run){const data={...run.selection},messages=run.messages.filter(m=>m.kind!=='summary');await startSelection(data,messages);}
    if(button.matches('[data-studio-finish]'))finish();
    if(button.matches('[data-studio-stop]'))terminate(run,'Your interview is paused. Download the transcript before leaving this page.');
    if(button.matches('[data-studio-new]')){setupDraft=null;window.PrepCheckout?.discard();run=null;loadedWorkspace=null;render();}
    if(button.matches('[data-studio-continue]')){const form=document.getElementById('studio-setup');if(form){const selected=Object.fromEntries(new FormData(form));state.studioSetup={...selected,minutes:30};delete state.studioSetup.consent;persist();}window.PrepCheckout?.prepare(run);go('checkout');}
    if(button.matches('[data-studio-download]')&&run){const transcript={title:'InterviewSpace AI Interview Studio',interviewer:interviewerName,provider:'Google Gemini',selection:{...run.selection,consent:undefined,requestId:undefined},note:'AI-generated practice conversation, not a verified grade or hiring prediction.',messages:run.messages,reflection:run.reflection||''};const blob=new Blob([JSON.stringify(transcript,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='prepspace-interview-transcript.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&run&&!run.closed){run.audio.stopPlayback();if(run.listening||run.capturePending){run.message='The microphone was paused when you left the tab.';stopVoice(run,false).catch(()=>{});}}});
  window.addEventListener('pagehide',()=>{if(run&&!run.closed){run.dictation?.abort();run.audio.close();try{run.live?.close();}catch{}}});
  setInterval(()=>{const output=document.getElementById('studio-time-output');if(!output||!run)return;if(run.subscribed){output.textContent='Pro · Unlimited monthly interviews';return;}output.textContent=run.closed?'Free interview paused or complete':'Free AI-powered job interview';if(!run.closed&&run.expiresAt&&Date.now()>=run.expiresAt)expireFreeInterview(run);},500);
  return {page,mount,beforeRender,mergeText,resume};
})();
