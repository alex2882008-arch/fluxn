(function (global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
  typeof define === 'function' && define.amd ? define(['exports'], factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.VPlayer = {}));
})(this, (function (exports) { 'use strict';

  class EventEmitter {
    constructor() {
      this.listeners = new Map();
    }

    on(event, handler) {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, new Set());
      }
      this.listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    once(event, handler) {
      const wrapper = (data) => {
        this.off(event, wrapper);
        handler(data);
      };
      return this.on(event, wrapper);
    }

    off(event, handler) {
      const set = this.listeners.get(event);
      if (!set) return;
      set.delete(handler);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }

    emit(event, data) {
      const set = this.listeners.get(event);
      if (!set) return;
      for (const handler of Array.from(set)) {
        handler(data);
      }
    }
  }

  class StateManager {
    constructor(initialState = {}) {
      this.state = { ...initialState };
      this.listeners = new Set();
    }

    get(key) {
      if (!key) return { ...this.state };
      return this.state[key];
    }

    set(partial) {
      this.state = { ...this.state, ...partial };
      for (const listener of Array.from(this.listeners)) {
        listener(this.get());
      }
    }

    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }
  }

  const HLS_URL = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js';

  class HLSEngine {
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

  function attachRipple(element) {
    element.addEventListener('click', (event) => {
      const rect = element.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'vp-ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      element.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  function createButton(label, iconSvg) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vp-btn';
    button.setAttribute('aria-label', label);
    button.innerHTML = iconSvg;
    attachRipple(button);
    return button;
  }

  const icons$1 = {
    back: '<svg viewBox="0 0 24 24"><path d="M15.5 5 7 12l8.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M8.5 5 17 12l-8.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 5v14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    episodes: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    cc: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" ry="2" stroke="currentColor" fill="none" stroke-width="2"/><path d="M9 14c-1.1 0-2-.9-2-2s.9-2 2-2h2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15 14c-1.1 0-2-.9-2-2s.9-2 2-2h2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    settings: '<svg class="vp-settings-icon" viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" stroke="currentColor" fill="none" stroke-width="2"/><path d="M19.4 15a7.9 7.9 0 0 0 .1-6l2-1.2-2-3.4-2.3.6a8 8 0 0 0-5.2-3L11.5 1h-4l-.5 2.9a8 8 0 0 0-5.2 3l-2.3-.6-2 3.4 2 1.2a8 8 0 0 0 0 6l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 5.2 3l.5 2.9h4l.5-2.9a8 8 0 0 0 5.2-3l2.3.6 2-3.4-2-1.2Z" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"/></svg>',
    rewind: '<svg viewBox="0 0 24 24"><path d="M11 6 3 12l8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 6 13 12l8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7Z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor"/></svg>',
    forward: '<svg viewBox="0 0 24 24"><path d="M13 6 21 12l-8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 6 11 12l-8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg class="vp-lock-icon" viewBox="0 0 24 24"><rect x="6" y="10" width="12" height="10" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><path class="vp-lock-shackle" d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    zoom: '<svg class="vp-zoom-icon" viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  };

  class Controls {
    constructor(root) {
      this.root = root;
      this.element = document.createElement('div');
      this.element.className = 'vp-controls';

      this.topBar = document.createElement('div');
      this.topBar.className = 'vp-topbar';

      this.center = document.createElement('div');
      this.center.className = 'vp-center-controls';

      this.bottomRight = document.createElement('div');
      this.bottomRight.className = 'vp-bottom-right';

      this.backButton = createButton('Back', icons$1.back);
      this.nextButton = createButton('Next', icons$1.next);
      this.episodesButton = createButton('Episodes', icons$1.episodes);
      this.ccButton = createButton('Subtitles', icons$1.cc);
      this.settingsButton = createButton('Settings', icons$1.settings);

      this.rewindButton = createButton('Rewind', icons$1.rewind);
      this.playButton = createButton('Play', icons$1.play);
      this.pauseButton = createButton('Pause', icons$1.pause);
      this.forwardButton = createButton('Forward', icons$1.forward);

      this.lockButton = createButton('Lock', icons$1.lock);
      this.zoomButton = createButton('Zoom', icons$1.zoom);

      this.playButton.classList.add('vp-play');
      this.pauseButton.classList.add('vp-pause');

      const topLeft = document.createElement('div');
      topLeft.className = 'vp-top-left';
      topLeft.append(this.backButton);

      const topRight = document.createElement('div');
      topRight.className = 'vp-top-right';
      topRight.append(this.nextButton, this.episodesButton, this.ccButton, this.settingsButton);

      this.topBar.append(topLeft, topRight);

      this.center.append(this.rewindButton, this.playButton, this.pauseButton, this.forwardButton);

      this.bottomRight.append(this.lockButton, this.zoomButton);

      this.element.append(this.topBar, this.center, this.bottomRight);
      this.root.appendChild(this.element);
    }

    setPlaying(isPlaying) {
      this.playButton.style.display = isPlaying ? 'none' : 'inline-flex';
      this.pauseButton.style.display = isPlaying ? 'inline-flex' : 'none';
    }
  }

  function formatTime(seconds = 0) {
    if (!Number.isFinite(seconds)) return '0:00';
    const total = Math.floor(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  class ProgressBar {
    constructor(root, player) {
      this.root = root;
      this.player = player;
      this.duration = 0;

      this.element = document.createElement('div');
      this.element.className = 'vp-progress-row';

      this.currentLabel = document.createElement('span');
      this.currentLabel.className = 'vp-time vp-current-time';
      this.currentLabel.textContent = '0:00';

      this.totalLabel = document.createElement('span');
      this.totalLabel.className = 'vp-time vp-total-time';
      this.totalLabel.textContent = '0:00';

      this.bar = document.createElement('div');
      this.bar.className = 'vp-progress-bar';

      this.track = document.createElement('div');
      this.track.className = 'vp-progress-track';

      this.fill = document.createElement('div');
      this.fill.className = 'vp-progress-fill';

      this.thumb = document.createElement('div');
      this.thumb.className = 'vp-progress-thumb';

      this.preview = document.createElement('div');
      this.preview.className = 'vp-preview';
      this.previewCanvas = document.createElement('canvas');
      this.previewCanvas.width = 160;
      this.previewCanvas.height = 90;
      this.previewLabel = document.createElement('div');
      this.previewLabel.className = 'vp-preview-time';
      this.preview.append(this.previewCanvas, this.previewLabel);

      this.track.append(this.fill, this.thumb);
      this.bar.append(this.track, this.preview);
      this.element.append(this.currentLabel, this.bar, this.totalLabel);
      this.root.appendChild(this.element);

      this.isDragging = false;
      this.attachEvents();
    }

    attachEvents() {
      const onPointerDown = (event) => {
        this.isDragging = true;
        this.scrubToEvent(event);
        this.bar.setPointerCapture(event.pointerId);
      };
      const onPointerMove = (event) => {
        if (this.isDragging) this.scrubToEvent(event);
        this.updatePreview(event);
      };
      const onPointerUp = (event) => {
        if (this.isDragging) {
          this.scrubToEvent(event);
          this.isDragging = false;
        }
        this.preview.classList.remove('vp-preview-show');
        this.bar.releasePointerCapture(event.pointerId);
      };

      this.bar.addEventListener('pointerdown', onPointerDown);
      this.bar.addEventListener('pointermove', onPointerMove);
      this.bar.addEventListener('pointerleave', () => this.preview.classList.remove('vp-preview-show'));
      this.bar.addEventListener('pointerup', onPointerUp);
    }

    scrubToEvent(event) {
      const rect = this.bar.getBoundingClientRect();
      const ratio = Math.min(Math.max(0, (event.clientX - rect.left) / rect.width), 1);
      const time = ratio * this.duration;
      this.player.seek(time);
    }

    updatePreview(event) {
      if (!this.duration) return;
      const rect = this.bar.getBoundingClientRect();
      const ratio = Math.min(Math.max(0, (event.clientX - rect.left) / rect.width), 1);
      const time = ratio * this.duration;
      this.previewLabel.textContent = formatTime(time);
      this.preview.classList.add('vp-preview-show');

      const previewWidth = 160;
      const offsetX = Math.min(Math.max(0, ratio * rect.width - previewWidth / 2), rect.width - previewWidth);
      this.preview.style.transform = `translateX(${offsetX}px)`;

      try {
        const ctx = this.previewCanvas.getContext('2d');
        const video = this.player.previewVideo || this.player.video;
        if (video.readyState >= 2) {
          ctx.drawImage(video, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
        }
      } catch (error) {
        this.previewCanvas.style.display = 'none';
      }
    }

    setDuration(duration) {
      this.duration = duration || 0;
      this.totalLabel.textContent = formatTime(this.duration);
    }

    setTime(currentTime) {
      if (!this.duration) return;
      const ratio = Math.min(Math.max(0, currentTime / this.duration), 1);
      this.fill.style.transform = `scaleX(${ratio})`;
      this.thumb.style.left = `${ratio * 100}%`;
      this.currentLabel.textContent = formatTime(currentTime);
    }
  }

  function createRow(label, iconSvg) {
    const row = document.createElement('div');
    row.className = 'vp-settings-row';
    row.innerHTML = `${iconSvg}<span class="vp-settings-label">${label}</span>`;
    attachRipple(row);
    return row;
  }

  function createSectionTitle(text) {
    const title = document.createElement('div');
    title.className = 'vp-settings-title';
    title.textContent = text;
    return title;
  }

  const icons = {
    speed: '<svg viewBox="0 0 24 24"><path d="M5 13a7 7 0 1 1 14 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 7v5l4 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    audio: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4H4Z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M16 9a4 4 0 0 1 0 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    sleep: '<svg viewBox="0 0 24 24"><path d="M14 3a7 7 0 1 0 7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M6 17h4m-2 2h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    quality: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><path d="M7 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 10h4v4h-4z" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
    seek: '<svg viewBox="0 0 24 24"><path d="M7 7v10l-4-5 4-5Zm10 0v10l-4-5 4-5Z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><path d="M7 11h2M11 11h2M15 11h2M7 14h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M4 18h3v-6H4zm6 0h3V6h-3zm6 0h3v-9h-3z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    cc: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><path d="M9 14c-1.1 0-2-.9-2-2s.9-2 2-2h2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15 14c-1.1 0-2-.9-2-2s.9-2 2-2h2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    loop: '<svg viewBox="0 0 24 24"><path d="M4 8h11l-2-2M20 16H9l2 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    brightness: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5l1.5 1.5M17 17l1.5 1.5M5.5 18.5 7 17M17 7l1.5-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    pip: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><rect x="13" y="11" width="6" height="4" stroke="currentColor" fill="none" stroke-width="2"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 4v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 10l4 4 4-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  class SettingsPanel {
    constructor(root, player) {
      this.root = root;
      this.player = player;
      this.isOpen = false;
      this.loopMode = 'off';

      this.panel = document.createElement('div');
      this.panel.className = 'vp-settings-panel';

      this.speedRow = createRow('Speed', icons.speed);
      this.speedValue = document.createElement('span');
      this.speedValue.className = 'vp-settings-value';
      this.speedRow.appendChild(this.speedValue);

      this.speedPanel = document.createElement('div');
      this.speedPanel.className = 'vp-settings-subpanel';
      this.speedInput = document.createElement('input');
      this.speedInput.type = 'range';
      this.speedInput.min = '0.25';
      this.speedInput.max = '2';
      this.speedInput.step = '0.25';
      this.speedInput.value = '1';
      this.speedPanel.appendChild(this.speedInput);

      this.audioRow = createRow('Audio / Dub', icons.audio);
      this.audioList = document.createElement('div');
      this.audioList.className = 'vp-settings-list';

      this.sleepRow = createRow('Sleep Timer', icons.sleep);
      this.sleepPanel = document.createElement('div');
      this.sleepPanel.className = 'vp-settings-subpanel';
      this.sleepInfo = document.createElement('div');
      this.sleepInfo.className = 'vp-sleep-info';
      this.sleepHours = document.createElement('input');
      this.sleepHours.type = 'range';
      this.sleepHours.min = '0';
      this.sleepHours.max = '12';
      this.sleepHours.step = '1';
      this.sleepMinutes = document.createElement('input');
      this.sleepMinutes.type = 'range';
      this.sleepMinutes.min = '0';
      this.sleepMinutes.max = '59';
      this.sleepMinutes.step = '5';
      this.sleepButton = document.createElement('button');
      this.sleepButton.type = 'button';
      this.sleepButton.className = 'vp-action-btn';
      this.sleepButton.textContent = 'Start Timer';
      this.sleepCancel = document.createElement('button');
      this.sleepCancel.type = 'button';
      this.sleepCancel.className = 'vp-action-btn';
      this.sleepCancel.textContent = 'Cancel';
      this.sleepCancel.style.display = 'none';
      this.sleepPanel.append(this.sleepInfo, this.sleepHours, this.sleepMinutes, this.sleepButton, this.sleepCancel);

      this.qualityRow = createRow('Quality', icons.quality);
      this.qualityList = document.createElement('div');
      this.qualityList.className = 'vp-settings-list';

      this.seekRow = createRow('Double Tap Seek', icons.seek);
      this.seekPanel = document.createElement('div');
      this.seekPanel.className = 'vp-settings-subpanel';
      this.seekForward = document.createElement('input');
      this.seekForward.type = 'range';
      this.seekForward.min = '5';
      this.seekForward.max = '30';
      this.seekForward.step = '5';
      this.seekBackward = document.createElement('input');
      this.seekBackward.type = 'range';
      this.seekBackward.min = '5';
      this.seekBackward.max = '30';
      this.seekBackward.step = '5';
      this.seekPanel.append(this.seekForward, this.seekBackward);

      this.keyboardRow = createRow('Keyboard Shortcuts', icons.keyboard);
      this.keyboardPanel = document.createElement('div');
      this.keyboardPanel.className = 'vp-settings-subpanel';
      this.keyboardPanel.innerHTML = `
      <table class="vp-shortcut-table">
        <tr><th>Key</th><th>Action</th></tr>
        <tr><td>Space</td><td>Play / Pause</td></tr>
        <tr><td>→</td><td>Seek Forward</td></tr>
        <tr><td>←</td><td>Seek Backward</td></tr>
        <tr><td>F</td><td>Fullscreen</td></tr>
        <tr><td>M</td><td>Mute Toggle</td></tr>
        <tr><td>Esc</td><td>Exit Fullscreen</td></tr>
        <tr><td>Ctrl+N</td><td>Next Episode</td></tr>
        <tr><td>Ctrl+P</td><td>Previous Episode</td></tr>
        <tr><td>Ctrl+E</td><td>Toggle Episode Drawer</td></tr>
        <tr><td>Ctrl+Hold+{n}</td><td>Jump to Episode n</td></tr>
      </table>
    `;

      this.infoRow = createRow('Playback Info', icons.info);
      this.infoToggle = document.createElement('input');
      this.infoToggle.type = 'checkbox';
      this.infoToggle.className = 'vp-toggle';
      this.infoRow.appendChild(this.infoToggle);

      this.ccRow = createRow('Subtitles', icons.cc);
      this.ccList = document.createElement('div');
      this.ccList.className = 'vp-settings-list';

      this.moreToggle = document.createElement('button');
      this.moreToggle.type = 'button';
      this.moreToggle.className = 'vp-more-toggle';
      this.moreToggle.textContent = 'More Options ›';

      this.morePanel = document.createElement('div');
      this.morePanel.className = 'vp-settings-subpanel';

      this.loopRow = createRow('Loop Mode', icons.loop);
      this.loopValue = document.createElement('span');
      this.loopValue.className = 'vp-settings-value';
      this.loopRow.appendChild(this.loopValue);

      this.brightnessRow = createRow('Brightness', icons.brightness);
      this.brightnessInput = document.createElement('input');
      this.brightnessInput.type = 'range';
      this.brightnessInput.min = '50';
      this.brightnessInput.max = '150';
      this.brightnessInput.step = '5';
      this.brightnessInput.value = '100';

      this.contrastRow = createRow('Contrast', icons.brightness);
      this.contrastInput = document.createElement('input');
      this.contrastInput.type = 'range';
      this.contrastInput.min = '50';
      this.contrastInput.max = '150';
      this.contrastInput.step = '5';
      this.contrastInput.value = '100';

      this.pipRow = createRow('Picture in Picture', icons.pip);
      this.pipButton = document.createElement('button');
      this.pipButton.type = 'button';
      this.pipButton.className = 'vp-action-btn';
      this.pipButton.textContent = 'Toggle PiP';
      this.pipRow.appendChild(this.pipButton);

      this.downloadRow = createRow('Download', icons.download);
      this.downloadButton = document.createElement('button');
      this.downloadButton.type = 'button';
      this.downloadButton.className = 'vp-action-btn';
      this.downloadButton.textContent = 'Download';
      this.downloadRow.appendChild(this.downloadButton);

      this.panel.append(
        this.speedRow,
        this.speedPanel,
        this.audioRow,
        this.audioList,
        this.sleepRow,
        this.sleepPanel,
        this.qualityRow,
        this.qualityList,
        this.seekRow,
        this.seekPanel,
        this.keyboardRow,
        this.keyboardPanel,
        this.infoRow,
        this.ccRow,
        this.ccList,
        this.moreToggle,
        this.morePanel,
      );

      this.morePanel.append(
        createSectionTitle('More Options'),
        this.loopRow,
        this.brightnessRow,
        this.brightnessInput,
        this.contrastRow,
        this.contrastInput,
        this.pipRow,
        this.downloadRow,
      );

      this.root.appendChild(this.panel);
      this.attachEvents();
      this.updateSpeed(1);
      this.updateLoopValue();
    }

    attachEvents() {
      this.speedRow.addEventListener('click', () => this.toggleSubpanel(this.speedPanel));
      this.speedInput.addEventListener('input', () => {
        const value = parseFloat(this.speedInput.value);
        this.updateSpeed(value);
        this.player.setSpeed(value);
      });

      this.audioRow.addEventListener('click', () => this.toggleSubpanel(this.audioList));

      this.sleepRow.addEventListener('click', () => this.toggleSubpanel(this.sleepPanel));
      const updateSleepInfo = () => {
        const hours = parseInt(this.sleepHours.value, 10);
        const mins = parseInt(this.sleepMinutes.value, 10);
        const total = hours * 60 + mins;
        if (total === 0) {
          this.sleepInfo.textContent = 'Stops in 0m';
        } else if (hours) {
          this.sleepInfo.textContent = `Stops in ${hours}h ${mins}m`;
        } else {
          this.sleepInfo.textContent = `Stops in ${mins}m`;
        }
      };
      this.sleepHours.addEventListener('input', updateSleepInfo);
      this.sleepMinutes.addEventListener('input', updateSleepInfo);
      updateSleepInfo();
      this.sleepButton.addEventListener('click', () => {
        const hours = parseInt(this.sleepHours.value, 10);
        const mins = parseInt(this.sleepMinutes.value, 10);
        const total = hours * 60 + mins;
        this.player.setSleepTimer(total);
      });
      this.sleepCancel.addEventListener('click', () => this.player.clearSleepTimer());

      this.qualityRow.addEventListener('click', () => this.toggleSubpanel(this.qualityList));

      this.seekRow.addEventListener('click', () => this.toggleSubpanel(this.seekPanel));
      this.seekForward.addEventListener('input', () => {
        this.player.setSeekDurations(parseInt(this.seekForward.value, 10), null);
      });
      this.seekBackward.addEventListener('input', () => {
        this.player.setSeekDurations(null, parseInt(this.seekBackward.value, 10));
      });

      this.keyboardRow.addEventListener('click', () => this.toggleSubpanel(this.keyboardPanel));
      this.ccRow.addEventListener('click', () => this.toggleSubpanel(this.ccList));

      this.infoToggle.addEventListener('change', () => {
        this.player.togglePlaybackInfo(this.infoToggle.checked);
      });

      this.moreToggle.addEventListener('click', () => {
        this.morePanel.classList.toggle('vp-subpanel-open');
        this.moreToggle.textContent = this.morePanel.classList.contains('vp-subpanel-open')
          ? 'More Options ˅'
          : 'More Options ›';
      });

      this.loopRow.addEventListener('click', () => {
        this.player.cycleLoopMode();
        this.updateLoopValue();
      });
      this.brightnessInput.addEventListener('input', () => {
        this.player.setBrightness(parseInt(this.brightnessInput.value, 10));
      });
      this.contrastInput.addEventListener('input', () => {
        this.player.setContrast(parseInt(this.contrastInput.value, 10));
      });
      this.pipButton.addEventListener('click', () => this.player.togglePiP());
      this.downloadButton.addEventListener('click', () => this.player.download());
    }

    toggleSubpanel(panel) {
      panel.classList.toggle('vp-subpanel-open');
    }

    updateSpeed(value) {
      this.speedInput.value = String(value);
      this.speedValue.textContent = `${value}×`;
    }

    updateAudioList(tracks = []) {
      this.audioList.innerHTML = '';
      tracks.forEach((track) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'vp-list-item';
        item.textContent = track.label || track.language || track.id;
        attachRipple(item);
        item.addEventListener('click', () => this.player.setAudioTrack(track.id));
        this.audioList.appendChild(item);
      });
    }

    updateQualityList(qualities = []) {
      this.qualityList.innerHTML = '';
      qualities.forEach((quality) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'vp-list-item';
        item.textContent = quality.label;
        attachRipple(item);
        item.addEventListener('click', () => this.player.setQuality(quality.value));
        this.qualityList.appendChild(item);
      });
    }

    updateSubtitles(subtitles = []) {
      this.ccList.innerHTML = '';
      const offItem = document.createElement('button');
      offItem.type = 'button';
      offItem.className = 'vp-list-item';
      offItem.textContent = 'Off';
      attachRipple(offItem);
      offItem.addEventListener('click', () => this.player.setSubtitle(null));
      this.ccList.appendChild(offItem);

      subtitles.forEach((subtitle) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'vp-list-item';
        item.textContent = subtitle.label || subtitle.language;
        attachRipple(item);
        item.addEventListener('click', () => this.player.setSubtitle(subtitle.language));
        this.ccList.appendChild(item);
      });
    }

    updateSeekDurations(forward, backward) {
      if (forward) this.seekForward.value = String(forward);
      if (backward) this.seekBackward.value = String(backward);
    }

    updateLoopValue() {
      this.loopValue.textContent = this.player.getLoopModeLabel();
    }

    updateSleepState(isActive) {
      this.sleepButton.style.display = isActive ? 'none' : 'inline-flex';
      this.sleepCancel.style.display = isActive ? 'inline-flex' : 'none';
    }

    open(direction = 'down') {
      this.panel.classList.add('vp-settings-open');
      this.panel.classList.toggle('vp-open-up', direction === 'up');
      this.panel.classList.toggle('vp-open-down', direction === 'down');
      this.isOpen = true;
    }

    close() {
      this.panel.classList.remove('vp-settings-open', 'vp-open-up', 'vp-open-down');
      this.isOpen = false;
    }
  }

  class EpisodeDrawer {
    constructor(root, player) {
      this.root = root;
      this.player = player;
      this.drawer = document.createElement('div');
      this.drawer.className = 'vp-episode-drawer';

      this.backdrop = document.createElement('div');
      this.backdrop.className = 'vp-episode-backdrop';

      this.list = document.createElement('div');
      this.list.className = 'vp-episode-list';

      this.drawer.appendChild(this.list);
      this.root.append(this.backdrop, this.drawer);

      this.backdrop.addEventListener('click', () => this.close());
    }

    setEpisodes(episodes = []) {
      this.list.innerHTML = '';
      episodes.forEach((episode) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'vp-episode-item';
        item.innerHTML = `
        <img src="${episode.thumbnail || ''}" alt="" />
        <div class="vp-episode-meta">
          <div class="vp-episode-title">${episode.title || 'Episode'}</div>
          <div class="vp-episode-duration">${episode.duration || ''}</div>
        </div>
      `;
        attachRipple(item);
        item.addEventListener('click', () => {
          this.player.goToEpisode(episode.id);
          this.close();
        });
        this.list.appendChild(item);
      });
    }

    open() {
      this.drawer.classList.add('vp-drawer-open');
      this.backdrop.classList.add('vp-backdrop-show');
    }

    close() {
      this.drawer.classList.remove('vp-drawer-open');
      this.backdrop.classList.remove('vp-backdrop-show');
    }

    toggle() {
      if (this.drawer.classList.contains('vp-drawer-open')) this.close();
      else this.open();
    }
  }

  class CCPanel {
    constructor(root, player) {
      this.root = root;
      this.player = player;
      this.panel = document.createElement('div');
      this.panel.className = 'vp-cc-panel';
      this.list = document.createElement('div');
      this.list.className = 'vp-settings-list';
      this.panel.appendChild(this.list);
      this.root.appendChild(this.panel);
      this.isOpen = false;
    }

    setSubtitles(subtitles = []) {
      this.list.innerHTML = '';
      const offItem = document.createElement('button');
      offItem.type = 'button';
      offItem.className = 'vp-list-item';
      offItem.textContent = 'Off';
      attachRipple(offItem);
      offItem.addEventListener('click', () => this.player.setSubtitle(null));
      this.list.appendChild(offItem);

      subtitles.forEach((subtitle) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'vp-list-item';
        item.textContent = subtitle.label || subtitle.language;
        attachRipple(item);
        item.addEventListener('click', () => this.player.setSubtitle(subtitle.language));
        this.list.appendChild(item);
      });
    }

    open() {
      this.panel.classList.add('vp-cc-open');
      this.isOpen = true;
    }

    close() {
      this.panel.classList.remove('vp-cc-open');
      this.isOpen = false;
    }

    toggle() {
      this.isOpen ? this.close() : this.open();
    }
  }

  class Toast {
    constructor(root) {
      this.root = root;
      this.container = document.createElement('div');
      this.container.className = 'vp-toast-container';
      this.root.appendChild(this.container);
    }

    show(message, duration = 1800) {
      const toast = document.createElement('div');
      toast.className = 'vp-toast';
      toast.textContent = message;
      this.container.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('vp-toast-show'));
      setTimeout(() => {
        toast.classList.remove('vp-toast-show');
        toast.addEventListener('transitionend', () => toast.remove());
      }, duration);
    }

    destroy() {
      this.container.remove();
    }
  }

  class SpeedControl {
    constructor(player) {
      this.player = player;
    }

    set(rate) {
      this.player.video.playbackRate = rate;
      this.player.state.set({ speed: rate });
      this.player.emitter.emit('speedchange', { rate });
    }
  }

  class AudioSelection {
    constructor(player) {
      this.player = player;
    }

    setTrack(id) {
      if (this.player.hls) {
        this.player.hlsEngine.setAudioTrack(id);
      } else if (this.player.video.audioTracks) {
        for (const track of Array.from(this.player.video.audioTracks)) {
          track.enabled = track.language === id || track.id === id;
        }
      }
      this.player.state.set({ audioTrack: id });
      this.player.emitter.emit('audiochange', { track: id });
    }
  }

  class SleepTimer {
    constructor(player) {
      this.player = player;
      this.remaining = 0;
      this.interval = null;
    }

    start(minutes) {
      this.clear();
      this.remaining = minutes * 60;
      if (this.remaining <= 0) return;
      this.player.emitter.emit('sleeptimer', { remaining: this.remaining });
      this.player.state.set({ sleepActive: true });
      this.player.settingsPanel.updateSleepState(true);
      this.interval = setInterval(() => {
        this.remaining -= 1;
        this.player.emitter.emit('sleeptimer', { remaining: this.remaining });
        if (this.remaining <= 0) {
          this.player.pause();
          this.player.toast.show('😴 Sleep timer ended');
          this.player.emitter.emit('sleeptimerend');
          this.clear();
        }
      }, 1000);
    }

    clear() {
      if (this.interval) {
        clearInterval(this.interval);
        this.interval = null;
      }
      this.remaining = 0;
      this.player.state.set({ sleepActive: false });
      this.player.settingsPanel.updateSleepState(false);
    }

    destroy() {
      this.clear();
    }
  }

  class QualitySelector {
    constructor(player) {
      this.player = player;
    }

    setQuality(quality) {
      if (quality === 'auto') {
        this.player.hlsEngine?.setAutoQuality();
      } else {
        this.player.hlsEngine?.setQualityByLabel(quality);
      }
      this.player.state.set({ quality });
      this.player.emitter.emit('qualitychange', { quality });
    }

    getQualities() {
      const levels = this.player.hlsEngine?.getLevels() || [];
      if (!levels.length) return [{ label: 'Auto', value: 'auto' }];
      const list = levels.map((level) => ({
        label: `${level.height}p`,
        value: `${level.height}p`,
        bitrate: level.bitrate,
      }));
      return [{ label: 'Auto', value: 'auto' }, ...list];
    }
  }

  class DoubleTapSeek {
    constructor(player, overlay) {
      this.player = player;
      this.overlay = overlay;
      this.lastTap = 0;
      this.timeout = null;
      this.attach();
    }

    attach() {
      this.overlay.addEventListener('pointerup', (event) => {
        const now = Date.now();
        const delta = now - this.lastTap;
        if (delta < 280) {
          const rect = this.overlay.getBoundingClientRect();
          const isLeft = event.clientX < rect.left + rect.width / 2;
          const seconds = isLeft ? -this.player.state.get('seek').backward : this.player.state.get('seek').forward;
          this.player.seekBy(seconds);
          this.animate(event.clientX - rect.left, event.clientY - rect.top, seconds);
          this.lastTap = 0;
          clearTimeout(this.timeout);
        } else {
          this.lastTap = now;
          this.timeout = setTimeout(() => {
            this.lastTap = 0;
          }, 320);
        }
      });
    }

    animate(x, y, seconds) {
      const ripple = document.createElement('div');
      ripple.className = 'vp-doubletap';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.textContent = seconds > 0 ? `+${seconds}s` : `${seconds}s`;
      this.overlay.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    }

    destroy() {
      if (this.timeout) clearTimeout(this.timeout);
    }
  }

  class KeyboardShortcuts {
    constructor(player) {
      this.player = player;
      this.episodeBuffer = '';
      this.episodeTimer = null;
      this.ctrlHeld = false;
      this.onKeyDown = this.onKeyDown.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      document.addEventListener('keydown', this.onKeyDown);
      document.addEventListener('keyup', this.onKeyUp);
    }

    onKeyDown(event) {
      if (event.target.tagName === 'INPUT') return;
      if (event.key === 'Control') {
        this.ctrlHeld = true;
        return;
      }

      if (this.ctrlHeld) {
        if (event.key === 'n') { event.preventDefault(); this.player.nextEpisode(); }
        if (event.key === 'p') { event.preventDefault(); this.player.prevEpisode(); }
        if (event.key === 'e') { event.preventDefault(); this.player.toggleEpisodeDrawer(); }
        if (/^\d$/.test(event.key)) {
          this.episodeBuffer += event.key;
          clearTimeout(this.episodeTimer);
          this.episodeTimer = setTimeout(() => {
            this.player.goToEpisode(parseInt(this.episodeBuffer, 10));
            this.episodeBuffer = '';
          }, 800);
        }
        return;
      }

      switch (event.key) {
        case ' ': event.preventDefault(); this.player.toggle(); break;
        case 'ArrowRight': event.preventDefault(); this.player.seekBy(this.player.state.get('seek').forward); break;
        case 'ArrowLeft': event.preventDefault(); this.player.seekBy(-this.player.state.get('seek').backward); break;
        case 'f':
        case 'F': this.player.toggleFullscreen(); break;
        case 'm':
        case 'M': this.player.toggleMute(); break;
        case 'Escape': this.player.exitFullscreen(); break;
      }
    }

    onKeyUp(event) {
      if (event.key === 'Control') this.ctrlHeld = false;
    }

    destroy() {
      document.removeEventListener('keydown', this.onKeyDown);
      document.removeEventListener('keyup', this.onKeyUp);
    }
  }

  class PlaybackInfo {
    constructor(player, root) {
      this.player = player;
      this.root = root;
      this.overlay = document.createElement('div');
      this.overlay.className = 'vp-playback-info';
      this.root.appendChild(this.overlay);
      this.interval = null;
    }

    start() {
      if (this.interval) return;
      this.overlay.classList.add('vp-info-show');
      this.interval = setInterval(() => this.update(), 1000);
      this.update();
    }

    stop() {
      if (this.interval) clearInterval(this.interval);
      this.interval = null;
      this.overlay.classList.remove('vp-info-show');
    }

    update() {
      const video = this.player.video;
      const codec = this.player.hlsEngine?.hls?.levels?.[this.player.hlsEngine.hls?.currentLevel]?.codecs || 'H.264 / AAC';
      const resolution = `${video.videoWidth || 0}×${video.videoHeight || 0}`;
      const bitrate = this.player.hlsEngine?.hls?.bandwidthEstimate
        ? `${(this.player.hlsEngine.hls.bandwidthEstimate / 1000000).toFixed(1)} Mbps`
        : '—';
      const buffer = video.buffered.length ? (video.buffered.end(0) - video.currentTime).toFixed(1) : '0.0';
      const fps = '30';
      this.overlay.textContent = `Codec:      ${codec}\nResolution: ${resolution}\nBitrate:    ${bitrate}\nBuffer:     ${buffer}s\nFPS:        ${fps}`;
    }

    destroy() {
      this.stop();
      this.overlay.remove();
    }
  }

  class LockScreen {
    constructor(player, root) {
      this.player = player;
      this.root = root;
      this.overlay = document.createElement('div');
      this.overlay.className = 'vp-lock-overlay';
      this.unlockButton = document.createElement('button');
      this.unlockButton.type = 'button';
      this.unlockButton.className = 'vp-unlock-btn';
      this.unlockButton.textContent = 'Unlock';
      this.overlay.appendChild(this.unlockButton);
      this.root.appendChild(this.overlay);

      this.unlockButton.addEventListener('click', () => this.player.unlock());
      this.overlay.addEventListener('click', (event) => {
        if (event.target !== this.unlockButton) this.player.toast.show('🔒 Player Locked');
      });
    }

    lock() {
      this.overlay.classList.add('vp-lock-active');
    }

    unlock() {
      this.overlay.classList.remove('vp-lock-active');
    }

    destroy() {
      this.overlay.remove();
    }
  }

  class ZoomControl {
    constructor(player) {
      this.player = player;
      this.mode = 'fit';
    }

    toggle() {
      this.set(this.mode === 'fit' ? 'fill' : 'fit');
    }

    set(mode) {
      this.mode = mode;
      this.player.video.style.objectFit = this.mode === 'fit' ? 'contain' : 'cover';
      this.player.state.set({ zoom: this.mode });
    }
  }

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

  class VPlayer {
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

  exports.VPlayer = VPlayer;
  exports.default = VPlayer;

  Object.defineProperty(exports, '__esModule', { value: true });

}));
//# sourceMappingURL=vplayer.js.map
