export default class PlaybackInfo {
  constructor(player, root) {
    this.player = player;
    this.root = root;
    this.overlay = document.createElement('div');
    this.overlay.className = 'vp-playback-info';
    this.root.appendChild(this.overlay);
    this.interval = null;
  }

  start() {
    if (this.interval) return;
    this.overlay.classList.add('vp-info-show');
    this.interval = setInterval(() => this.update(), 1000);
    this.update();
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
    this.overlay.classList.remove('vp-info-show');
  }

  update() {
    const video = this.player.video;
    const codec = this.player.hlsEngine?.hls?.levels?.[this.player.hlsEngine.hls?.currentLevel]?.codecs || 'H.264 / AAC';
    const resolution = `${video.videoWidth || 0}×${video.videoHeight || 0}`;
    const bitrate = this.player.hlsEngine?.hls?.bandwidthEstimate
      ? `${(this.player.hlsEngine.hls.bandwidthEstimate / 1000000).toFixed(1)} Mbps`
      : '—';
    const buffer = video.buffered.length ? (video.buffered.end(0) - video.currentTime).toFixed(1) : '0.0';
    const fps = '30';
    this.overlay.textContent = `Codec:      ${codec}\nResolution: ${resolution}\nBitrate:    ${bitrate}\nBuffer:     ${buffer}s\nFPS:        ${fps}`;
  }

  destroy() {
    this.stop();
    this.overlay.remove();
  }
}
