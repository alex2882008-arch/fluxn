export default class AudioSelection {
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
