import { formatTime } from '../utils/time.js';

export default class ProgressBar {
  constructor(root, player) {
    this.root = root;
    this.player = player;
    this.duration = 0;

    this.element = document.createElement('div');
    this.element.className = 'vp-progress-row';

    this.currentLabel = document.createElement('span');
    this.currentLabel.className = 'vp-time vp-current-time';
    this.currentLabel.textContent = '0:00';

    this.totalLabel = document.createElement('span');
    this.totalLabel.className = 'vp-time vp-total-time';
    this.totalLabel.textContent = '0:00';

    this.bar = document.createElement('div');
    this.bar.className = 'vp-progress-bar';

    this.track = document.createElement('div');
    this.track.className = 'vp-progress-track';

    this.fill = document.createElement('div');
    this.fill.className = 'vp-progress-fill';

    this.thumb = document.createElement('div');
    this.thumb.className = 'vp-progress-thumb';

    this.preview = document.createElement('div');
    this.preview.className = 'vp-preview';
    this.previewCanvas = document.createElement('canvas');
    this.previewCanvas.width = 160;
    this.previewCanvas.height = 90;
    this.previewLabel = document.createElement('div');
    this.previewLabel.className = 'vp-preview-time';
    this.preview.append(this.previewCanvas, this.previewLabel);

    this.track.append(this.fill, this.thumb);
    this.bar.append(this.track, this.preview);
    this.element.append(this.currentLabel, this.bar, this.totalLabel);
    this.root.appendChild(this.element);

    this.isDragging = false;
    this.attachEvents();
  }

  attachEvents() {
    const onPointerDown = (event) => {
      this.isDragging = true;
      this.scrubToEvent(event);
      this.bar.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (this.isDragging) this.scrubToEvent(event);
      this.updatePreview(event);
    };
    const onPointerUp = (event) => {
      if (this.isDragging) {
        this.scrubToEvent(event);
        this.isDragging = false;
      }
      this.preview.classList.remove('vp-preview-show');
      this.bar.releasePointerCapture(event.pointerId);
    };

    this.bar.addEventListener('pointerdown', onPointerDown);
    this.bar.addEventListener('pointermove', onPointerMove);
    this.bar.addEventListener('pointerleave', () => this.preview.classList.remove('vp-preview-show'));
    this.bar.addEventListener('pointerup', onPointerUp);
  }

  scrubToEvent(event) {
    const rect = this.bar.getBoundingClientRect();
    const ratio = Math.min(Math.max(0, (event.clientX - rect.left) / rect.width), 1);
    const time = ratio * this.duration;
    this.player.seek(time);
  }

  updatePreview(event) {
    if (!this.duration) return;
    const rect = this.bar.getBoundingClientRect();
    const ratio = Math.min(Math.max(0, (event.clientX - rect.left) / rect.width), 1);
    const time = ratio * this.duration;
    this.previewLabel.textContent = formatTime(time);
    this.preview.classList.add('vp-preview-show');

    const previewWidth = 160;
    const offsetX = Math.min(Math.max(0, ratio * rect.width - previewWidth / 2), rect.width - previewWidth);
    this.preview.style.transform = `translateX(${offsetX}px)`;

    try {
      const ctx = this.previewCanvas.getContext('2d');
      const video = this.player.previewVideo || this.player.video;
      if (video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, this.previewCanvas.width, this.previewCanvas.height);
      }
    } catch (error) {
      this.previewCanvas.style.display = 'none';
    }
  }

  setDuration(duration) {
    this.duration = duration || 0;
    this.totalLabel.textContent = formatTime(this.duration);
  }

  setTime(currentTime) {
    if (!this.duration) return;
    const ratio = Math.min(Math.max(0, currentTime / this.duration), 1);
    this.fill.style.transform = `scaleX(${ratio})`;
    this.thumb.style.left = `${ratio * 100}%`;
    this.currentLabel.textContent = formatTime(currentTime);
  }
}
