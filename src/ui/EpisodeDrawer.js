import { attachRipple } from './Animations.js';

export default class EpisodeDrawer {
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
