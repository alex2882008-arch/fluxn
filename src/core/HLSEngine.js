const HLS_URL = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js';

export default class HLSEngine {
  constructor(video, emitter) {
    this.video = video;
    this.emitter = emitter;
    this.hls = null;
    this.scriptLoading = null;
  }

  static isHlsUrl(src) {
    return typeof src === 'string' && src.includes('.m3u8');
  }

  async ensureHls() {
    if (window.Hls) return window.Hls;
    if (this.scriptLoading) return this.scriptLoading;

    this.scriptLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = HLS_URL;
      script.async = true;
      script.onload = () => resolve(window.Hls);
      script.onerror = () => reject(new Error('Failed to load hls.js'));
      document.head.appendChild(script);
    });

    return this.scriptLoading;
  }

  async load(src) {
    if (!HLSEngine.isHlsUrl(src)) return null;

    if (this.video.canPlayType('application/vnd.apple.mpegurl')) {
      this.video.src = src;
      return null;
    }

    const Hls = await this.ensureHls();
    if (!Hls || !Hls.isSupported()) {
      throw new Error('HLS is not supported in this browser');
    }

    this.hls = new Hls({
      enableWorker: true,
      backBufferLength: 30,
    });

    this.hls.attachMedia(this.video);
    this.hls.on(Hls.Events.MEDIA_ATTACHED, () => {
      this.hls.loadSource(src);
    });
    this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
      this.emitter.emit('manifestparsed', { levels: this.hls.levels || [] });
    });
    this.hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
      this.emitter.emit('qualitychange', { quality: this.getCurrentQuality(), level: data.level });
    });
    this.hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_, data) => {
      this.emitter.emit('audiochange', { track: data.id });
    });
    this.hls.on(Hls.Events.ERROR, (_, data) => {
      this.emitter.emit('error', { message: data.details || 'HLS error', code: data.type });
    });

    return this.hls;
  }

  getLevels() {
    return this.hls?.levels || [];
  }

  setAutoQuality() {
    if (this.hls) this.hls.currentLevel = -1;
  }

  setQualityByLabel(label) {
    if (!this.hls) return;
    const levels = this.getLevels();
    const levelIndex = levels.findIndex((level) => `${level.height}p` === label);
    if (levelIndex >= 0) this.hls.currentLevel = levelIndex;
  }

  getCurrentQuality() {
    if (!this.hls) return 'auto';
    const level = this.hls.levels[this.hls.currentLevel];
    if (!level) return 'auto';
    return `${level.height}p`;
  }

  setAudioTrack(id) {
    if (!this.hls) return;
    const index = this.hls.audioTracks.findIndex((track) => track.id === id || track.lang === id);
    if (index >= 0) this.hls.audioTrack = index;
  }

  destroy() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }
}
