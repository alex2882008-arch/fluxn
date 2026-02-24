export default class SpeedControl {
  constructor(player) {
    this.player = player;
  }

  set(rate) {
    this.player.video.playbackRate = rate;
    this.player.state.set({ speed: rate });
    this.player.emitter.emit('speedchange', { rate });
  }
}
