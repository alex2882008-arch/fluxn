import { attachRipple } from './Animations.js';

function createButton(label, iconSvg) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'vp-btn';
  button.setAttribute('aria-label', label);
  button.innerHTML = iconSvg;
  attachRipple(button);
  return button;
}

const icons = {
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

export default class Controls {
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

    this.backButton = createButton('Back', icons.back);
    this.nextButton = createButton('Next', icons.next);
    this.episodesButton = createButton('Episodes', icons.episodes);
    this.ccButton = createButton('Subtitles', icons.cc);
    this.settingsButton = createButton('Settings', icons.settings);

    this.rewindButton = createButton('Rewind', icons.rewind);
    this.playButton = createButton('Play', icons.play);
    this.pauseButton = createButton('Pause', icons.pause);
    this.forwardButton = createButton('Forward', icons.forward);

    this.lockButton = createButton('Lock', icons.lock);
    this.zoomButton = createButton('Zoom', icons.zoom);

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
