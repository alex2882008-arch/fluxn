# Fluxn VPlayer Build Plan

## Goals
- Build a production-grade, embeddable HTML5 video player with a clean JS API and zero required dependencies.
- Match the specified minimal light-gray visual design and interaction behavior.
- Provide UMD/ESM builds plus CSS and a working demo page.

## Implementation Phases
1. Project scaffolding and entry points
   - Create core modules (Player, HLSEngine, EventEmitter, StateManager).
   - Create UI modules (Controls, ProgressBar, SettingsPanel, EpisodeDrawer, CCPanel, Animations, Toast).
   - Create feature modules (Speed, Audio, Sleep, Quality, DoubleTapSeek, Keyboard, PlaybackInfo, LockScreen, Zoom).
   - Add base CSS in `src/styles/player.css`.
2. Core playback and state
   - Implement VPlayer class lifecycle, DOM mounting, API methods, and events.
   - Implement reactive state and event emitter.
   - Implement HLS engine with lazy-load of hls.js.
3. UI rendering and interactions
   - Build the main player shell and layout.
   - Build controls, progress bar, and buttons with ripple effects.
   - Implement lock overlay and zoom control.
4. Settings and panels
   - Build liquid-glass settings panel with smart open direction.
   - Implement all settings items (speed, audio, sleep timer, quality, double-tap seek, shortcuts, playback info, CC).
   - Implement the “More Options” section (loop, brightness/contrast, PiP, download).
5. Advanced behaviors
   - Episode drawer with slide animation.
   - Seek preview thumbnail and timestamp.
   - Double-tap seek animation and keyboard shortcuts.
6. Packaging and demo
   - Add Rollup config and package.json.
   - Create demo page with HLS test stream and theme toggle.
   - Write README with API and usage docs.

## Build Order (work begins after this plan)
1. Implement core modules and `src/index.js`.
2. Implement base UI shell and CSS.
3. Implement controls, progress bar, and settings panel.
4. Implement feature modules and wire to state/events.
5. Add demo page and docs.
