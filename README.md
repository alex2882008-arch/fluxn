# Fluxn VPlayer

## CDN Usage
```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/USERNAME/vplayer@1.0.0/dist/vplayer.css">
<script src="https://cdn.jsdelivr.net/gh/USERNAME/vplayer@1.0.0/dist/vplayer.min.js"></script>
```

## npm
```bash
npm install vplayer-js
```

## Quick Start
```html
<div id="player"></div>
<script>
const player = new VPlayer('#player', {
  src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  poster: 'thumbnail.jpg',
});
</script>
```

## Full Options Reference
```js
new VPlayer('#player', {
  src: 'video.m3u8',
  poster: 'thumbnail.jpg',
  autoplay: false,
  muted: false,
  episodes: [],
  currentEpisode: 1,
  audioTracks: [],
  subtitles: [],
  seek: { forward: 10, backward: 10 },
  keyboard: true,
  lock: false,
  theme: 'light',
  downloadable: false,
});
```

## API Methods
```js
player.play();
player.pause();
player.toggle();
player.seek(120);
player.seekBy(10);
player.setVolume(0.5);
player.mute();
player.unmute();
player.nextEpisode();
player.prevEpisode();
player.goToEpisode(2);
player.setSpeed(1.5);
player.setQuality('720p');
player.setAudioTrack('en');
player.setSubtitle('en');
player.setZoom('fill');
player.lock();
player.unlock();
player.setSleepTimer(30);
player.clearSleepTimer();
player.getCurrentTime();
player.getDuration();
player.getState();
player.isPlaying();
player.isLocked();
player.destroy();
```

## Events
```js
player.on('play', () => {});
player.on('pause', () => {});
player.on('ended', () => {});
player.on('timeupdate', ({ currentTime, duration }) => {});
player.on('seeked', ({ to }) => {});
player.on('qualitychange', ({ quality }) => {});
player.on('audiochange', ({ track }) => {});
player.on('subtitlechange', ({ language }) => {});
player.on('speedchange', ({ rate }) => {});
player.on('episodechange', ({ episode }) => {});
player.on('locked', () => {});
player.on('unlocked', () => {});
player.on('sleeptimer', ({ remaining }) => {});
player.on('sleeptimerend', () => {});
player.on('error', ({ message, code }) => {});
```

## Keyboard Shortcuts
Space, ArrowLeft, ArrowRight, F, M, Esc, Ctrl+N, Ctrl+P, Ctrl+E, Ctrl+Hold+{n}

## Building from Source
```bash
npm install
npm run build
```

## License
MIT
