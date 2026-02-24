import { attachRipple } from './Animations.js';

export default class CCPanel {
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
