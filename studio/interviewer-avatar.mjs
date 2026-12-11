export const AVATAR_STATES = ['idle', 'welcome', 'listening', 'thinking', 'speaking', 'completed', 'error'];
export const AVATAR_ASSET_BASE = '/assets/interviewer/nova/';
export const AVATAR_POSTER = '/nova-interview-room-demo-v2.png';

export function interviewerState(run) {
  if (!run) return 'idle';
  if (run.avatarError) return 'error';
  if (run.closed) return 'completed';
  if (run.voicing) return 'speaking';
  if (run.listening) return 'listening';
  if (run.awaitingTurn || run.helpPending || run.capturePending || run.stoppingCapture) return 'thinking';
  if (!run.ready && !run.questionNumber) return 'welcome';
  return 'idle';
}

const labelFor = state => ({
  idle: 'Ready for your answer', welcome: 'Starting interview', listening: 'Listening to your answer',
  thinking: 'Thinking', speaking: 'Speaking', completed: 'Interview complete', error: 'Video unavailable',
}[state] || 'Ready');

export class PreRenderedVideoProvider {
  constructor({base = AVATAR_ASSET_BASE} = {}) { this.base = base; }
  source(state) { return `${this.base}${AVATAR_STATES.includes(state) && state !== 'error' ? state : 'idle'}.mp4`; }
}

export class StaticImageProvider {
  constructor({poster = AVATAR_POSTER} = {}) { this.poster = poster; }
  source() { return this.poster; }
}

export class InterviewerAvatar {
  constructor(root, {videoEnabled, captionsEnabled = true, provider} = {}) {
    this.root = root;
    this.provider = provider || new PreRenderedVideoProvider();
    this.staticProvider = new StaticImageProvider();
    this.captionEnabled = captionsEnabled;
    this.videoEnabled = videoEnabled ?? !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.state = 'idle';
    root.classList.add('interviewer-avatar');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Nova, AI-generated interviewer');
    root.innerHTML = `<img class="interviewer-avatar-poster" src="${AVATAR_POSTER}" alt="Nova, the AI-generated interviewer" decoding="async"><video class="interviewer-avatar-video" muted playsinline loop preload="none" poster="${AVATAR_POSTER}" aria-hidden="true"></video><div class="interviewer-avatar-scrim" aria-hidden="true"></div><div class="interviewer-avatar-brand"><strong>Nova</strong><span>AI-generated interviewer</span></div><span class="interviewer-avatar-status" data-avatar-status role="status" aria-live="polite"></span><p class="interviewer-avatar-caption" data-avatar-caption aria-hidden="true"></p>`;
    this.video = root.querySelector('video');
    this.poster = root.querySelector('img');
    this.status = root.querySelector('[data-avatar-status]');
    this.caption = root.querySelector('[data-avatar-caption]');
    this.video.addEventListener('canplay', () => this.showVideo());
    this.video.addEventListener('error', () => this.showFallback());
    this.poster.addEventListener('error', () => { this.poster.hidden = true; });
  }

  showVideo() {
    if (!this.videoEnabled || !this.video.videoWidth) return;
    this.video.classList.add('is-ready');
    this.poster.classList.add('is-covered');
  }

  showFallback() {
    this.poster.src = this.staticProvider.source();
    this.video.pause();
    this.video.classList.remove('is-ready');
    this.poster.classList.remove('is-covered');
    this.root.dataset.videoError = 'true';
    this.failedSource = this.video.getAttribute('src') || this.video.currentSrc;
  }

  setState(state, {caption = '', captionsEnabled = this.captionEnabled, videoEnabled = this.videoEnabled} = {}) {
    if (!AVATAR_STATES.includes(state)) state = 'idle';
    const prior = this.state;
    this.state = state;
    this.captionEnabled = captionsEnabled;
    this.videoEnabled = videoEnabled;
    this.root.dataset.avatarState = state;
    this.status.textContent = `${labelFor(state)} · Nova is an AI interviewer`;
    this.caption.textContent = caption || '';
    this.caption.hidden = !caption || !captionsEnabled || state !== 'speaking';

    if (!videoEnabled) {
      this.video.pause();
      this.video.classList.remove('is-ready');
      this.poster.classList.remove('is-covered');
      return;
    }
    const src = this.provider.source(state);
    if (!src) { this.showFallback(); return; }
    if (this.failedSource === src) return;
    if (src !== this.video.currentSrc && this.video.getAttribute('src') !== src) {
      this.root.dataset.videoError = 'false';
      this.video.classList.remove('is-ready');
      this.poster.classList.remove('is-covered');
      this.video.src = src;
      this.video.load();
    } else if (prior !== state && this.video.readyState >= 2) {
      this.video.currentTime = 0;
    }
    this.video.play().then(() => this.showVideo()).catch(() => this.showFallback());
  }

  toggleVideo() { this.setState(this.state, {videoEnabled: !this.videoEnabled}); return this.videoEnabled; }
  setCaptions(enabled) { this.captionEnabled = !!enabled; this.setState(this.state, {captionsEnabled: this.captionEnabled}); return this.captionEnabled; }
  destroy() { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); }
}

if (typeof window !== 'undefined') window.PrepStudioAvatar = {InterviewerAvatar, PreRenderedVideoProvider, StaticImageProvider, interviewerState};
