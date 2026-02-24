export default class DoubleTapSeek {
  constructor(player, overlay) {
    this.player = player;
    this.overlay = overlay;
    this.lastTap = 0;
    this.timeout = null;
    this.attach();
  }

  attach() {
    this.overlay.addEventListener('pointerup', (event) => {
      const now = Date.now();
      const delta = now - this.lastTap;
      if (delta < 280) {
        const rect = this.overlay.getBoundingClientRect();
        const isLeft = event.clientX < rect.left + rect.width / 2;
        const seconds = isLeft ? -this.player.state.get('seek').backward : this.player.state.get('seek').forward;
        this.player.seekBy(seconds);
        this.animate(event.clientX - rect.left, event.clientY - rect.top, seconds);
        this.lastTap = 0;
        clearTimeout(this.timeout);
      } else {
        this.lastTap = now;
        this.timeout = setTimeout(() => {
          this.lastTap = 0;
        }, 320);
      }
    });
  }

  animate(x, y, seconds) {
    const ripple = document.createElement('div');
    ripple.className = 'vp-doubletap';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.textContent = seconds > 0 ? `+${seconds}s` : `${seconds}s`;
    this.overlay.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  destroy() {
    if (this.timeout) clearTimeout(this.timeout);
  }
}
