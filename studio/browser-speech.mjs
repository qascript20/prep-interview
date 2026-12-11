export const speechLanguage = (preferred = globalThis.navigator?.language || 'en-GB') => {
  const language = String(preferred).toLowerCase();
  if (language === 'en-us' || language.startsWith('en-us-')) return 'en-US';
  if (language === 'en-gb' || language.startsWith('en-gb-')) return 'en-GB';
  return 'en-GB';
};

export class BrowserSpeechProvider {
  constructor({synthesis = globalThis.window?.speechSynthesis, Utterance = globalThis.window?.SpeechSynthesisUtterance, language, rate = 0.97, pitch = 1, volume = 1} = {}) {
    this.synthesis = synthesis;
    this.Utterance = Utterance;
    this.language = speechLanguage(language);
    this.rate = rate;
    this.pitch = pitch;
    this.volume = volume;
    this.current = null;
    this.voices = [];
    this.voicePromise = null;
    this.voiceLoadResolve = null;
    this.voiceLoadTimer = null;
    this.paused = false;
    this.epoch = 0;
    this.startTimer = null;
  }

  supported() { return !!(this.synthesis && this.Utterance); }

  async loadVoices() {
    if (!this.supported()) return [];
    const existing = this.synthesis.getVoices?.() || [];
    if (existing.length) { this.voices = existing; return existing; }
    if (!this.voicePromise) this.voicePromise = new Promise(resolve => {
      let done = false;
      const finish = voices => {
        if (done) return;
        done = true;
        clearTimeout(this.voiceLoadTimer);
        this.voiceLoadTimer = null;
        this.voiceLoadResolve = null;
        this.voices = voices || [];
        this.synthesis.removeEventListener?.('voiceschanged', changed);
        resolve(this.voices);
      };
      const changed = () => finish(this.synthesis.getVoices?.() || []);
      this.voiceLoadResolve = finish;
      this.synthesis.addEventListener?.('voiceschanged', changed, {once: true});
      this.voiceLoadTimer = setTimeout(() => finish(this.synthesis.getVoices?.() || []), 700);
    });
    return this.voicePromise;
  }

  chooseVoice(voices) {
    const exact = voices.find(voice => voice.lang?.toLowerCase() === this.language.toLowerCase());
    if (exact) return exact;
    const english = voices.find(voice => /^en(?:-|$)/i.test(voice.lang || ''));
    return english || null;
  }

  async speak(text, {onStart = () => {}, onEnd = () => {}, onError = () => {}} = {}) {
    if (!this.supported() || typeof text !== 'string' || !text.trim()) return false;
    this.cancel();
    const epoch = this.epoch;
    const voices = await this.loadVoices();
    if (!this.supported() || epoch !== this.epoch) return false;
    const utterance = new this.Utterance(text.trim());
    utterance.lang = this.language;
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    utterance.volume = this.volume;
    const voice = this.chooseVoice(voices);
    if (voice) utterance.voice = voice;
    this.current = utterance;
    this.paused = false;
    utterance.onstart = () => { if (this.current === utterance) { clearTimeout(this.startTimer); this.startTimer = null; onStart(); } };
    utterance.onend = () => { if (this.current === utterance) { clearTimeout(this.startTimer); this.startTimer = null; this.current = null; this.paused = false; onEnd(); } };
    utterance.onerror = event => { if (this.current === utterance) { clearTimeout(this.startTimer); this.startTimer = null; this.current = null; this.paused = false; onError(event?.error || 'speech_error'); } };
    this.startTimer = setTimeout(() => { if (this.current === utterance && !this.synthesis.speaking) { this.cancel(); onError('speech_start_timeout'); } }, 5000);
    try { this.synthesis.speak(utterance); return true; }
    catch (error) { this.current = null; onError(error); return false; }
  }

  pause() { if (this.current && !this.paused) { this.synthesis.pause(); this.paused = true; } }
  resume() { if (this.current && this.paused) { this.synthesis.resume(); this.paused = false; } }
  cancel() { this.epoch += 1; clearTimeout(this.startTimer); this.startTimer = null; if (this.current || this.synthesis?.speaking) this.synthesis?.cancel?.(); this.current = null; this.paused = false; this.voiceLoadResolve?.([]); this.voicePromise = null; }
}

if (typeof window !== 'undefined') window.PrepStudioSpeech = {BrowserSpeechProvider, speechLanguage};
