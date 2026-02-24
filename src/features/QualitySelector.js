export default class QualitySelector {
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
