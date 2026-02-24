import EventEmitter from './EventEmitter.js';
import StateManager from './StateManager.js';
import HLSEngine from './HLSEngine.js';
import Controls from '../ui/Controls.js';
import ProgressBar from '../ui/ProgressBar.js';
import SettingsPanel from '../ui/SettingsPanel.js';
import EpisodeDrawer from '../ui/EpisodeDrawer.js';
import CCPanel from '../ui/CCPanel.js';
import Toast from '../ui/Toast.js';
import SpeedControl from '../features/SpeedControl.js';
import AudioSelection from '../features/AudioSelection.js';
import SleepTimer from '../features/SleepTimer.js';
import QualitySelector from '../features/QualitySelector.js';
import DoubleTapSeek from '../features/DoubleTapSeek.js';
import KeyboardShortcuts from '../features/KeyboardShortcuts.js';
import PlaybackInfo from '../features/PlaybackInfo.js';
import LockScreen from '../features/LockScreen.js';
import ZoomControl from '../features/ZoomControl.js';

const defaultOptions = {
  src: '',
  poster: '',
  autoplay: false,
  muted: false,
  episodes: [],
  currentEpisode: null,
  audioTracks: [],
  subtitles: [],
  seek: { forward: 5, backward: 5 },
  keyboard: true,
  lock: false,
  theme: 'light',
  downloadable: false,
};

export default class VPlayer {
  constructor(selector, options = {}) {
    this.options = { ...defaultOptions, ...options };
    this.container = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!this.container) {
      throw new Error('VPlayer: container not found');
    }

    this.emitter = new EventEmitter();
    this.state = new StateManager({
      playing: false,
      duration: 0,
      currentTime: 0,
      volume: this.options.muted ? 0 : 1,
      muted: this.options.muted,
      seek: { ...this.options.seek },
      speed: 1,
      quality: 'auto',
      audioTrack: null,
      subtitle: null,
      locked: this.options.lock,
      zoom: 'fit',
      sleepActive: false,
    });

    this.root = document.createElement('div');
    this.root.className = `vp-root vp-theme-${this.options.theme}`;
    this.container.appendChild(this.root);

    this.video = document.createElement('video');
    this.video.className = 'vp-video';
    this.video.playsInline = true;
    this.video.autoplay = this.options.autoplay;
    this.video.muted = this.options.muted;
    this.video.controls = false;
    if (this.options.poster) this.video.poster = this.options.poster;
    this.root.appendChild(this.video);

    this.overlay = document.createElement('div');
    this.overlay.className = 'vp-overlay';
    this.root.appendChild(this.overlay);

    this.gestureLayer = document.createElement('div');
    this.gestureLayer.className = 'vp-gesture-layer';
    this.overlay.appendChild(this.gestureLayer);

    this.controls = new Controls(this.overlay);
    this.progressBar = new ProgressBar(this.overlay, this);
    this.settingsPanel = new SettingsPanel(this.overlay, this);
    this.episodeDrawer = new EpisodeDrawer(this.root, this);
    this.ccPanel = new CCPanel(this.overlay, this);
    this.toast = new Toast(this.root);

    this.hlsEngine = new HLSEngine(this.video, this.emitter);
    this.speedControl = new SpeedControl(this);
    this.audioSelection = new AudioSelection(this);
    this.sleepTimer = new SleepTimer(this);
    this.qualitySelector = new QualitySelector(this);
    this.doubleTapSeek = new DoubleTapSeek(this, this.gestureLayer);
    this.playbackInfo = new PlaybackInfo(this, this.root);
    this.lockScreen = new LockScreen(this, this.root);
    this.zoomControl = new ZoomControl(this);
    this.keyboard = this.options.keyboard ? new KeyboardShortcuts(this) : null;

    this.loopMode = 'off';
    this.destroyed = false;

    this.bindUI();
    this.bindVideo();
    const initialEpisode = this.options.currentEpisode
      ? this.options.episodes.find((ep) => ep.id === this.options.currentEpisode)
      : null;
    this.loadSource(initialEpisode?.src || this.options.src);
    this.applySubtitles(this.options.subtitles);
    this.settingsPanel.updateAudioList(this.options.audioTracks);
    this.settingsPanel.updateSubtitles(this.options.subtitles);
    this.episodeDrawer.setEpisodes(this.options.episodes);
    this.controls.setPlaying(false);
    this.settingsPanel.updateSeekDurations(this.options.seek.forward, this.options.seek.backward);

    if (this.options.lock) this.lock();
  }

  bindUI() {
    this.controls.playButton.addEventListener('click', () => this.play());
    this.controls.pauseButton.addEventListener('click', () => this.pause());
    this.controls.rewindButton.addEventListener('click', () => this.seekBy(-this.state.get('seek').backward));
    this.controls.forwardButton.addEventListener('click', () => this.seekBy(this.state.get('seek').forward));
    this.controls.settingsButton.addEventListener('click', () => this.toggleSettings());
    this.controls.ccButton.addEventListener('click', () => this.ccPanel.toggle());
    this.controls.episodesButton.addEventListener('click', () => this.episodeDrawer.toggle());
    this.controls.nextButton.addEventListener('click', () => this.nextEpisode());
    this.controls.backButton.addEventListener('click', () => this.prevEpisode());
    this.controls.lockButton.addEventListener('click', () => this.lock());
    this.controls.zoomButton.addEventListener('click', () => this.setZoom());

    this.onDocumentClick = (event) => {
      if (!this.settingsPanel.panel.contains(event.target) && !this.controls.settingsButton.contains(event.target)) {
        this.settingsPanel.close();
        this.controls.settingsButton.classList.remove('vp-settings-open');
      }
      if (!this.ccPanel.panel.contains(event.target) && !this.controls.ccButton.contains(event.target)) {
        this.ccPanel.close();
      }
    };
    document.addEventListener('click', this.onDocumentClick);
  }

  bindVideo() {
    this.video.addEventListener('loadedmetadata', () => {
      this.progressBar.setDuration(this.video.duration);
      this.state.set({ duration: this.video.duration });
    });
    this.video.addEventListener('timeupdate', () => {
      this.progressBar.setTime(this.video.currentTime);
      this.state.set({ currentTime: this.video.currentTime });
      this.emitter.emit('timeupdate', { currentTime: this.video.currentTime, duration: this.video.duration });
    });
    this.video.addEventListener('play', () => {
      this.controls.setPlaying(true);
      this.state.set({ playing: true });
      this.emitter.emit('play');
    });
    this.video.addEventListener('pause', () => {
      this.controls.setPlaying(false);
      this.state.set({ playing: false });
      this.emitter.emit('pause');
    });
    this.video.addEventListener('ended', () => {
      this.emitter.emit('ended');
      if (this.loopMode === 'one') {
        this.video.currentTime = 0;
        this.play();
      } else if (this.loopMode === 'all') {
        this.nextEpisode(true);
      }
    });
    this.video.addEventListener('volumechange', () => {
      this.state.set({ muted: this.video.muted, volume: this.video.volume });
    });

    this.emitter.on('manifestparsed', () => {
      const qualities = this.qualitySelector.getQualities();
      this.settingsPanel.updateQualityList(qualities);
    });
  }

  async loadSource(src) {
    if (!src) return;
    try {
      await this.hlsEngine.load(src);
      if (!HLSEngine.isHlsUrl(src)) this.video.src = src;
      this.settingsPanel.updateQualityList(this.qualitySelector.getQualities());
      if (this.options.autoplay) this.play();
    } catch (error) {
      this.emitter.emit('error', { message: error.message, code: 'load_error' });
    }
  }

  applySubtitles(subtitles = []) {
    this.video.querySelectorAll('track').forEach((track) => track.remove());
    subtitles.forEach((subtitle) => {
      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = subtitle.label || subtitle.language;
      track.srclang = subtitle.language;
      track.src = subtitle.src;
      this.video.appendChild(track);
    });
  }

  toggleSettings() {
    if (this.settingsPanel.isOpen) {
      this.settingsPanel.close();
      this.controls.settingsButton.classList.remove('vp-settings-open');
      return;
    }
    const rect = this.root.getBoundingClientRect();
    const direction = rect.top + rect.height / 2 > window.innerHeight / 2 ? 'up' : 'down';
    this.settingsPanel.open(direction);
    this.controls.settingsButton.classList.add('vp-settings-open');
  }

  on(event, handler) { this.emitter.on(event, handler); }
  off(event, handler) { this.emitter.off(event, handler); }
  once(event, handler) { this.emitter.once(event, handler); }

  play() { this.video.play(); }
  pause() { this.video.pause(); }
  toggle() { this.video.paused ? this.play() : this.pause(); }
  seek(seconds) {
    this.video.currentTime = Math.max(0, Math.min(seconds, this.video.duration || seconds));
    this.emitter.emit('seeked', { to: this.video.currentTime });
  }
  seekBy(seconds) {
    this.seek(this.video.currentTime + seconds);
  }
  setVolume(value) { this.video.volume = value; }
  mute() { this.video.muted = true; }
  unmute() { this.video.muted = false; }
  toggleMute() { this.video.muted = !this.video.muted; }

  setSpeed(rate) { this.speedControl.set(rate); this.settingsPanel.updateSpeed(rate); }
  setQuality(level) { this.qualitySelector.setQuality(level); }
  setAudioTrack(id) { this.audioSelection.setTrack(id); }
  setSubtitle(language) {
    const tracks = this.video.textTracks;
    for (const track of Array.from(tracks)) {
      track.mode = track.language === language ? 'showing' : 'disabled';
    }
    this.state.set({ subtitle: language });
    this.emitter.emit('subtitlechange', { language });
  }
  setZoom(mode) {
    if (mode) this.zoomControl.set(mode);
    else this.zoomControl.toggle();
  }
  lock() {
    this.state.set({ locked: true });
    this.root.classList.add('vp-locked');
    this.lockScreen.lock();
    this.emitter.emit('locked');
  }
  unlock() {
    this.state.set({ locked: false });
    this.root.classList.remove('vp-locked');
    this.lockScreen.unlock();
    this.emitter.emit('unlocked');
  }

  setSleepTimer(minutes) {
    this.sleepTimer.start(minutes);
    this.settingsPanel.updateSleepState(true);
  }
  clearSleepTimer() {
    this.sleepTimer.clear();
    this.settingsPanel.updateSleepState(false);
  }

  setSeekDurations(forward, backward) {
    const current = this.state.get('seek');
    const next = {
      forward: forward ?? current.forward,
      backward: backward ?? current.backward,
    };
    this.state.set({ seek: next });
    this.settingsPanel.updateSeekDurations(next.forward, next.backward);
  }

  togglePlaybackInfo(enabled) {
    if (enabled) this.playbackInfo.start();
    else this.playbackInfo.stop();
  }

  getLoopModeLabel() {
    if (this.loopMode === 'one') return 'Loop One';
    if (this.loopMode === 'all') return 'Loop All';
    return 'Off';
  }

  cycleLoopMode() {
    if (this.loopMode === 'off') this.loopMode = 'one';
    else if (this.loopMode === 'one') this.loopMode = 'all';
    else this.loopMode = 'off';
    this.video.loop = this.loopMode === 'one';
  }

  setBrightness(value) {
    this.brightness = value;
    this.applyFilters();
  }

  setContrast(value) {
    this.contrast = value;
    this.applyFilters();
  }

  applyFilters() {
    const brightness = this.brightness || 100;
    const contrast = this.contrast || 100;
    this.video.style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
  }

  async togglePiP() {
    if (!document.pictureInPictureEnabled) {
      this.toast.show('PiP not supported');
      return;
    }
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else {
      await this.video.requestPictureInPicture();
      this.toast.show('PiP active');
    }
  }

  download() {
    if (!this.options.downloadable) return;
    if (HLSEngine.isHlsUrl(this.options.src)) {
      this.toast.show('Download not available for HLS');
      return;
    }
    const link = document.createElement('a');
    link.href = this.options.src;
    link.download = '';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  nextEpisode(loopAll = false) {
    const episodes = this.options.episodes;
    if (!episodes.length) return;
    const currentId = this.options.currentEpisode;
    const index = episodes.findIndex((ep) => ep.id === currentId);
    const nextIndex = index + 1;
    if (nextIndex < episodes.length) {
      this.goToEpisode(episodes[nextIndex].id);
    } else if (loopAll) {
      this.goToEpisode(episodes[0].id);
    }
  }

  prevEpisode() {
    const episodes = this.options.episodes;
    if (!episodes.length) return;
    const currentId = this.options.currentEpisode;
    const index = episodes.findIndex((ep) => ep.id === currentId);
    const prevIndex = Math.max(index - 1, 0);
    this.goToEpisode(episodes[prevIndex].id);
  }

  goToEpisode(id) {
    const episode = this.options.episodes.find((ep) => ep.id === id);
    if (!episode) return;
    this.options.currentEpisode = id;
    this.loadSource(episode.src);
    this.emitter.emit('episodechange', { episode });
  }

  toggleEpisodeDrawer() { this.episodeDrawer.toggle(); }

  toggleFullscreen() {
    if (!document.fullscreenElement) this.root.requestFullscreen();
    else this.exitFullscreen();
  }

  exitFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
  }

  getCurrentTime() { return this.video.currentTime; }
  getDuration() { return this.video.duration; }
  getState() { return this.state.get(); }
  isPlaying() { return !this.video.paused; }
  isLocked() { return this.state.get('locked'); }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    document.removeEventListener('click', this.onDocumentClick);
    this.hlsEngine.destroy();
    this.sleepTimer.destroy();
    this.playbackInfo.destroy();
    this.lockScreen.destroy();
    this.toast.destroy();
    this.keyboard?.destroy();
    this.root.remove();
  }
}
