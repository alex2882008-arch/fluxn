export default class ZoomControl {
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
