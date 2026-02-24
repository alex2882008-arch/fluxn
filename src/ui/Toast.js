export default class Toast {
  constructor(root) {
    this.root = root;
    this.container = document.createElement('div');
    this.container.className = 'vp-toast-container';
    this.root.appendChild(this.container);
  }

  show(message, duration = 1800) {
    const toast = document.createElement('div');
    toast.className = 'vp-toast';
    toast.textContent = message;
    this.container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('vp-toast-show'));
    setTimeout(() => {
      toast.classList.remove('vp-toast-show');
      toast.addEventListener('transitionend', () => toast.remove());
    }, duration);
  }

  destroy() {
    this.container.remove();
  }
}
