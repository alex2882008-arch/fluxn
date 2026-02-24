import { attachRipple } from './Animations.js';

const SPEED_MARKS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SEEK_MARKS = [5, 10, 15, 20, 30];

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

export default class SettingsPanel {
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
