# 🎬 Fluxn [the name of this Video player] — CDN/API-Ready Embeddable Video Player

---

## 🎯 GOAL

Build a **production-grade, embeddable HTML5 Video Player library** that anyone can drop into their website via a single `<script>` tag (CDN) or `npm install`. The player must be a **self-contained JavaScript class** with zero required dependencies (hls.js loaded on-demand internally), fully configurable via a clean JavaScript API, and visually match the reference design: minimalist light-gray aesthetic.

---

## 📁 PROJECT STRUCTURE

```
vplayer/
├── src/
│   ├── core/
│   │   ├── Player.js           # Main class
│   │   ├── HLSEngine.js        # HLS.js wrapper + auto-load
│   │   ├── EventEmitter.js     # Internal pub/sub
│   │   └── StateManager.js     # Reactive state
│   ├── ui/
│   │   ├── Controls.js         # All control buttons
│   │   ├── ProgressBar.js      # Scrubber + thumbnail preview
│   │   ├── SettingsPanel.js    # iOS liquid-glass dropdown
│   │   ├── EpisodeDrawer.js    # Side drawer
│   │   ├── CCPanel.js          # Subtitle/caption panel
│   │   ├── Animations.js       # All micro-interactions
│   │   └── Toast.js            # Notification toasts
│   ├── features/
│   │   ├── SpeedControl.js
│   │   ├── AudioSelection.js
│   │   ├── SleepTimer.js
│   │   ├── QualitySelector.js
│   │   ├── DoubleTapSeek.js
│   │   ├── KeyboardShortcuts.js
│   │   ├── PlaybackInfo.js
│   │   ├── LockScreen.js
│   │   └── ZoomControl.js
│   ├── styles/
│   │   └── player.css          # All styles (injected via JS or separate file)
│   └── index.js                # Entry point, exports VPlayer
├── dist/
│   ├── vplayer.js              # UMD bundle (unminified)
│   ├── vplayer.min.js          # Minified production build
│   ├── vplayer.esm.js          # ES Module build
│   └── vplayer.css             # Standalone CSS (optional external)
├── demo/
│   └── index.html              # Full demo page
├── package.json
├── rollup.config.js            # Build config
└── README.md
```

---

## 🔌 PUBLIC API DESIGN

### Basic Usage (CDN)
```html
<!-- CSS (optional if using JS-injected styles) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/USERNAME/vplayer@1.0.0/dist/vplayer.css">

<!-- JS -->
<script src="https://cdn.jsdelivr.net/gh/USERNAME/vplayer@1.0.0/dist/vplayer.min.js"></script>

<!-- Player Container -->
<div id="player"></div>

<script>
const player = new VPlayer('#player', {
  src: 'https://example.com/video.m3u8',  // HLS or MP4
  poster: 'thumbnail.jpg',
  autoplay: false,
  muted: false,

  episodes: [
    { id: 1, title: 'Episode 1', src: 'ep1.m3u8', thumbnail: 'ep1.jpg', duration: '45:00' },
    { id: 2, title: 'Episode 2', src: 'ep2.m3u8', thumbnail: 'ep2.jpg', duration: '42:30' },
  ],
  currentEpisode: 1,

  audioTracks: [
    { id: 'en', label: '🇺🇸 English', language: 'en' },
    { id: 'bn', label: '🇧🇩 Bengali', language: 'bn' },
    { id: 'hi', label: '🇮🇳 Hindi',   language: 'hi' },
  ],

  subtitles: [
    { language: 'en', label: '🇺🇸 English', src: 'subs/en.vtt' },
    { language: 'bn', label: '🇧🇩 Bengali', src: 'subs/bn.vtt' },
  ],

  seek: {
    forward: 10,   // seconds (default 5)
    backward: 10,  // seconds (default 5)
  },

  keyboard: true,   // enable keyboard shortcuts (default true)
  lock: false,      // start locked (default false)
  theme: 'light',   // 'light' | 'dark' (default 'light')
});
</script>
```

---

### npm Usage
```bash
npm install vplayer-js
```
```js
import VPlayer from 'vplayer-js';
import 'vplayer-js/dist/vplayer.css';  // optional

const player = new VPlayer('#player', { src: '...', ...options });
```

---

### JavaScript API Methods
```js
// Playback control
player.play()
player.pause()
player.toggle()
player.seek(seconds)         // seek to absolute position
player.seekBy(seconds)       // seek relative (+/-)
player.setVolume(0.0–1.0)
player.mute()
player.unmute()

// Episode control
player.nextEpisode()
player.prevEpisode()
player.goToEpisode(id)

// Settings
player.setSpeed(rate)        // 0.25 – 2.0
player.setQuality(level)     // 'auto' | '1080p' | '720p' etc.
player.setAudioTrack(id)
player.setSubtitle(language) // or null to disable
player.setZoom(mode)         // 'fit' | 'fill'
player.lock()
player.unlock()
player.setSleepTimer(minutes)
player.clearSleepTimer()

// State
player.getCurrentTime()      // number
player.getDuration()         // number
player.getState()            // full state object
player.isPlaying()           // boolean
player.isLocked()            // boolean

// Lifecycle
player.destroy()             // remove player, unbind all events
```

---

### Event System
```js
player.on('play',           (data) => {})
player.on('pause',          (data) => {})
player.on('ended',          (data) => {})
player.on('timeupdate',     ({ currentTime, duration }) => {})
player.on('seeked',         ({ to }) => {})
player.on('qualitychange',  ({ quality }) => {})
player.on('audiochange',    ({ track }) => {})
player.on('subtitlechange', ({ language }) => {})
player.on('speedchange',    ({ rate }) => {})
player.on('episodechange',  ({ episode }) => {})
player.on('locked',         () => {})
player.on('unlocked',       () => {})
player.on('sleeptimer',     ({ remaining }) => {})
player.on('sleeptimerend',  () => {})
player.on('error',          ({ message, code }) => {})

// Remove listener
player.off('play', handler)

// One-time listener
player.once('ended', () => console.log('video ended'))
```

---

## 🎨 DESIGN SPECIFICATION

### Visual Style (Match Reference Image)
- **Background**: `linear-gradient(135deg, #e8e8e8 0%, #f0f0f0 50%, #e5e5e5 100%)`
- Center soft white glow: `radial-gradient(ellipse at center, rgba(255,255,255,0.6) 0%, transparent 70%)`
- **All icons**: Pure black SVG, no colors, no shadows
- **Progress bar**: 
  - Track: `#333` (dark), height `3px`, expands to `6px` on hover
  - Fill: `#e74c3c` (red)
  - Thumb: Red circle `12px`, expands to `16px` on hover/drag
- **Font**: `'SF Pro Display', 'Helvetica Neue', -apple-system, sans-serif`
- **Timestamps**: Bold, monospace, black
- **Control area background**: Transparent (icons float over video)

### Layout (Exact from Reference Image)

**Top Bar:**
```
[← Back]                              [⏭ Next] [☰ Episodes] [CC] [⚙ Settings]
```

**Center Controls:**
```
              [↺ Rewind]    [▶/⏸ Play]    [↻ Forward]
```

**Bottom Right (above progress bar):**
```
                                        [🔒 Lock]  [⤢ Zoom]
```

**Progress Bar Row:**
```
[1:03:29] ════════════●──────────── [2:06:29]
```

---

## ⚙️ SETTINGS PANEL — iOS Liquid Glass

**Trigger**: ⚙ icon click  
**Direction**: Auto — if player bottom half → open upward; top half → open downward  
**Close**: Click outside, press Escape, or click ⚙ again

**Liquid Glass CSS:**
```css
.vp-settings-panel {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(24px) saturate(180%) brightness(1.1);
  -webkit-backdrop-filter: blur(24px) saturate(180%) brightness(1.1);
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 20px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.18),
    0 2px 8px rgba(0, 0, 0, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
  animation: settingsOpen 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes settingsOpen {
  from { opacity: 0; transform: scale(0.92) translateY(8px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}
```

**Each menu item**: Own SVG icon (left) + label + value/arrow (right) + ripple animation on click

---

### Settings Item 1: 🚀 Speed Control
- SVG icon: speedometer/gauge
- Opens inline sub-panel (slide down)
- Horizontal slider with snapping marks: `0.25 — 0.5 — 0.75 — 1× — 1.25 — 1.5 — 1.75 — 2×`
- Dragging snaps to marks with haptic-style bounce
- Current speed badge shown in settings row
- Applies `video.playbackRate = value` live

### Settings Item 2: 🌐 Audio / Dub Selection
- SVG icon: speaker waves
- List from `options.audioTracks` config
- Each item: flag emoji + language name
- Active track: checkmark ✓ + highlighted background
- Switches `hls.audioTrack` index (for HLS) or `video.audioTracks` (native)

### Settings Item 3: 😴 Sleep Timer
- SVG icon: crescent moon + zzz
- Two sliders side-by-side:
  - **Hours**: 0–12, step 1
  - **Minutes**: 0–59, step 5
- Live display: "Stops in **2h 15m**" or "Stops in **30m**"
- "Start Timer" button → activates countdown
- Active countdown shown: small badge in top-left corner of player
- On end: `video.pause()` + toast "😴 Sleep timer ended"
- Cancel button when active

### Settings Item 4: 📺 Quality Selector
- SVG icon: HD badge / layers
- Options dynamically built from HLS manifest:
  ```js
  hls.levels.map(l => `${l.height}p`)  // e.g., ['1080p', '720p', '480p', '360p']
  ```
- Plus "🤖 Auto" at top (default, `hls.currentLevel = -1`)
- For MP4: show only "Auto"
- Active quality: ✓ checkmark
- Current bitrate shown as subtitle text on active item

### Settings Item 5: ⏩ Double Tap Seek Duration
- SVG icon: double forward arrows
- Two separate rows with sliders:
  - **⏩ Forward**: 5s / 10s / 15s / 20s / 30s
  - **⏪ Backward**: 5s / 10s / 15s / 20s / 30s
- Each slider snaps to above values
- Value pill shows current selection
- Updates seek behavior instantly

### Settings Item 6: ⌨️ Keyboard Shortcuts
- SVG icon: keyboard
- Static info panel (no interaction needed)
- Shows styled shortcut table:

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `→` | Seek Forward |
| `←` | Seek Backward |
| `F` | Fullscreen |
| `M` | Mute Toggle |
| `Esc` | Exit Fullscreen |
| `Ctrl+N` | Next Episode |
| `Ctrl+P` | Previous Episode |
| `Ctrl+E` | Toggle Episode Drawer |
| `Ctrl+Hold+{n}` | Jump to Episode n |

### Settings Item 7: 📊 Playback Info Panel
- SVG icon: bar chart / signal bars
- Toggle to show/hide info overlay on player
- When enabled, small overlay appears on player (top-left, dark bg, monospace):
  ```
  Codec:      H.264 / AAC
  Resolution: 1920×1080
  Bitrate:    4.2 Mbps
  Buffer:     14.3s
  FPS:        30
  ```
- Updates every 1000ms via `setInterval`
- Data sources:
  - Codec: `MediaSource` / HLS level codecs
  - Resolution: `video.videoWidth × video.videoHeight`
  - Bitrate: `hls.bandwidthEstimate / 1000` kb/s
  - Buffer: `video.buffered.end(0) - video.currentTime`
  - FPS: estimated from `requestVideoFrameCallback` or fixed 30

### Settings Item 8: CC / Subtitles (from top bar button, mirrored here)
- SVG icon: CC badge
- List of subtitle tracks from `options.subtitles`
- "Off" option at top
- Each item: language flag + name
- Selecting loads VTT via `<track>` element or custom parser
- Active ✓ indicator

---

### ➕ MORE OPTIONS (Collapsible at bottom of Settings)

Click "More Options ›" → expand with slide animation:

#### 🔁 Loop Mode
- Icon: loop arrows
- Toggle: Off → Loop One → Loop All → Off
- `video.loop = true/false`

#### 🔆 Brightness & Contrast
- Icon: sun/half-circle
- Brightness slider: 50% – 150%
- Contrast slider: 50% – 150%
- CSS: `video.style.filter = 'brightness(X) contrast(Y)'`

#### 🖼️ Picture in Picture
- Icon: PiP window
- Button toggles `video.requestPictureInPicture()`
- Shows "PiP active" badge when in PiP mode
- Only shows if `document.pictureInPictureEnabled`

#### 📥 Download
- Icon: download arrow
- Only shows if `options.downloadable: true`
- Creates `<a href=src download>` and clicks programmatically
- Works for MP4; shows warning for HLS streams

---

## 🎯 ANIMATIONS & MICRO-INTERACTIONS

Implement ALL of these:

```js
// Lock button
// LOCK:   padlock body drops, shackle clicks shut — spring bounce
// UNLOCK: shackle lifts, padlock opens — spring animation
// Use SVG path animation + CSS transform

// Settings icon
// OPEN:  rotate 90° clockwise, color shift
// CLOSE: rotate back 90° counter-clockwise

// Play/Pause
// Morph between ▶ and ⏸ via SVG path interpolation or crossfade
// Scale: 1 → 1.15 → 1 on press (spring)

// Zoom button  
// FIT→FILL: arrows expand outward with rotation
// FILL→FIT: arrows compress inward

// All buttons
// Ripple effect: circular wave from click point, rgba(0,0,0,0.1), 0.4s

// Double tap seek
// Ripple + arc + text animation:
//   1. Circular ripple from tap point
//   2. Arc of triangles pointing direction (YouTube style)
//   3. "+Xs" or "-Xs" text fades in, floats up, fades out
//   4. Total duration: 0.8s

// Progress bar scrubber
// Hover: track height 3px → 6px (transition 0.2s)
// Hover: thumb 12px → 16px
// Drag: thumb scale up to 18px

// Episode drawer
// Slide from translateX(100%) → translateX(0)
// Ease: cubic-bezier(0.32, 0.72, 0, 1)
// Duration: 0.35s
// Backdrop: fade in rgba(0,0,0,0.4)

// Seek preview thumbnail
// Fade in on hover, fade out when leaving progress bar
// Card: thumbnail + timestamp label, appears above cursor
// Clamp to player edges so it never overflows

// Sleep timer countdown badge
// Pulse animation every second when < 60s remaining
```

---

## 🔒 LOCK SCREEN

- Lock button in bottom-right of player
- On LOCK:
  1. SVG padlock animates shut (shackle closes with spring)
  2. Translucent overlay covers entire player controls area
  3. All buttons become non-interactive (pointer-events: none)
  4. Only unlock button remains visible (center of screen or bottom-right)
  5. Touch/click on locked area shows brief "🔒 Player Locked" toast
- On UNLOCK:
  1. SVG padlock animates open (shackle lifts)
  2. Overlay fades out
  3. Controls restored

---

## ⤢ ZOOM CONTROL

- Toggle between:
  - `object-fit: contain` — fit within player (letterbox/pillarbox)
  - `object-fit: cover` — fill player (crop edges)
- Icon morphs between expand (⤢) and compress (⤡) with rotation
- Current mode shown in tooltip on hover

---

## 🎬 SEEK PREVIEW THUMBNAILS

```js
// On progress bar mousemove:
// 1. Calculate hovered time: (mouseX / barWidth) * duration
// 2. Seek video to that time on hidden <video> element (previewVideo)
//    OR use canvas snapshot if same-origin
// 3. Draw frame to canvas (160×90)
// 4. Show as thumbnail above cursor position
// 5. Display timestamp label below thumbnail
// 6. Clamp thumbnail X position to stay within player bounds

// Fallback for cross-origin: show timestamp only (no thumbnail)
```

---

## ⌨️ KEYBOARD SHORTCUTS IMPLEMENTATION

```js
class KeyboardShortcuts {
  constructor(player) {
    this.player = player;
    this.episodeBuffer = '';
    this.episodeTimer = null;
    this.ctrlHeld = false;

    document.addEventListener('keydown', this.onKeyDown.bind(this));
    document.addEventListener('keyup',   this.onKeyUp.bind(this));
  }

  onKeyDown(e) {
    if (e.target.tagName === 'INPUT') return; // don't intercept input fields
    
    if (e.key === 'Control') { this.ctrlHeld = true; return; }

    if (this.ctrlHeld) {
      if (e.key === 'n') { e.preventDefault(); this.player.nextEpisode(); }
      if (e.key === 'p') { e.preventDefault(); this.player.prevEpisode(); }
      if (e.key === 'e') { e.preventDefault(); this.player.toggleEpisodeDrawer(); }
      
      // Ctrl + Hold + number → episode jump
      if (/^\d$/.test(e.key)) {
        this.episodeBuffer += e.key;
        clearTimeout(this.episodeTimer);
        this.episodeTimer = setTimeout(() => {
          this.player.goToEpisode(parseInt(this.episodeBuffer));
          this.episodeBuffer = '';
        }, 800); // 800ms hold window
      }
      return;
    }

    switch (e.key) {
      case ' ':          e.preventDefault(); this.player.toggle();         break;
      case 'ArrowRight': e.preventDefault(); this.player.seekBy(this.player.state.seek.forward);  break;
      case 'ArrowLeft':  e.preventDefault(); this.player.seekBy(-this.player.state.seek.backward); break;
      case 'f': case 'F': this.player.toggleFullscreen(); break;
      case 'm': case 'M': this.player.toggleMute();       break;
      case 'Escape':      this.player.exitFullscreen();    break;
    }
  }

  onKeyUp(e) {
    if (e.key === 'Control') this.ctrlHeld = false;
  }

  destroy() {
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup',   this.onKeyUp);
  }
}
```

---

## 📦 BUILD CONFIGURATION (rollup.config.js)

```js
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';
import css from 'rollup-plugin-css-only';

export default [
  // UMD build (CDN / browser script tag)
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.js',
      format: 'umd',
      name: 'VPlayer',
      sourcemap: true,
    },
    plugins: [resolve(), commonjs(), css({ output: 'vplayer.css' })],
  },
  // Minified UMD
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.min.js',
      format: 'umd',
      name: 'VPlayer',
    },
    plugins: [resolve(), commonjs(), css({ output: false }), terser()],
  },
  // ESM build (npm / bundlers)
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.esm.js',
      format: 'es',
      sourcemap: true,
    },
    plugins: [resolve(), commonjs(), css({ output: false })],
  },
];
```

---

## 📄 package.json

```json
{
  "name": "vplayer-js",
  "version": "1.0.0",
  "description": "A production-grade embeddable HTML5 video player",
  "main": "dist/vplayer.js",
  "module": "dist/vplayer.esm.js",
  "browser": "dist/vplayer.min.js",
  "files": ["dist/", "src/"],
  "scripts": {
    "build": "rollup -c",
    "dev": "rollup -c -w",
    "demo": "npx serve demo"
  },
  "keywords": ["video", "player", "hls", "streaming", "embeddable"],
  "license": "MIT"
}
```

---

## 🌐 DEMO PAGE (demo/index.html)

Create a complete demo page that:
1. Loads player from `../dist/vplayer.min.js`
2. Shows all features working with a real HLS test stream
3. Has a code snippet section showing integration examples
4. Dark + light theme toggle demo
5. Mobile-responsive layout

Use this free HLS test stream:
```
https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8
```

---

## 📋 README.md — Include These Sections

```markdown
## CDN Usage
<script src="https://cdn.jsdelivr.net/gh/USERNAME/vplayer@1.0.0/dist/vplayer.min.js"></script>

## npm
npm install vplayer-js

## Quick Start
## Full Options Reference
## API Methods
## Events
## Keyboard Shortcuts
## Building from Source
## License
```

---

## ✅ DELIVERABLE CHECKLIST

Build everything so that when done:

- [ ] `npm run build` produces all 3 dist files (UMD, min, ESM) + CSS
- [ ] `demo/index.html` works with a real HLS stream, all features functional
- [ ] CDN usage works with just 2 tags (link + script)
- [ ] npm ESM import works in Vite/Webpack projects
- [ ] All settings panel items fully functional (not placeholder)
- [ ] iOS liquid glass settings dropdown with smart open direction
- [ ] Episode side drawer slides from right
- [ ] Seek preview thumbnails on progress bar hover
- [ ] Lock/unlock with SVG padlock animation
- [ ] Double-tap seek with YouTube-style arc+text animation
- [ ] All keyboard shortcuts implemented
- [ ] Playback info panel updates every second
- [ ] Sleep timer with dual sliders (hours + minutes)
- [ ] Quality selector driven by HLS manifest
- [ ] Audio track switching via HLS.js API
- [ ] All button click animations (ripple + icon-specific)
- [ ] Settings icon rotates on open/close
- [ ] `player.destroy()` removes all DOM + unbinds all events
- [ ] Zero memory leaks (all intervals/listeners cleaned up on destroy)
- [ ] Works on Chrome, Firefox, Safari, Edge
- [ ] Mobile touch events supported (swipe, pinch, double-tap)
- [ ] No console errors on load

---

*Build this completely. No placeholders. No TODO comments. Every feature fully implemented.*
*The public API must be clean, documented, and usable by developers with zero knowledge of the internals.*