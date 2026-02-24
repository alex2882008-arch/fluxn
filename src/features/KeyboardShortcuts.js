export default class KeyboardShortcuts {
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
      default: break;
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
