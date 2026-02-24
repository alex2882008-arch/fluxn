export default class SleepTimer {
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
