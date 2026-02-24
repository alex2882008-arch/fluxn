export default class LockScreen {
  constructor(player, root) {
    this.player = player;
    this.root = root;
    this.overlay = document.createElement('div');
    this.overlay.className = 'vp-lock-overlay';
    this.unlockButton = document.createElement('button');
    this.unlockButton.type = 'button';
    this.unlockButton.className = 'vp-unlock-btn';
    this.unlockButton.textContent = 'Unlock';
    this.overlay.appendChild(this.unlockButton);
    this.root.appendChild(this.overlay);

    this.unlockButton.addEventListener('click', () => this.player.unlock());
    this.overlay.addEventListener('click', (event) => {
      if (event.target !== this.unlockButton) this.player.toast.show('🔒 Player Locked');
    });
  }

  lock() {
    this.overlay.classList.add('vp-lock-active');
  }

  unlock() {
    this.overlay.classList.remove('vp-lock-active');
  }

  destroy() {
    this.overlay.remove();
  }
}
