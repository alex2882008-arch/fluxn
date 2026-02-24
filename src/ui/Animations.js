export function attachRipple(element) {
  element.addEventListener('click', (event) => {
    const rect = element.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'vp-ripple';
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    element.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
}

export function pulse(element) {
  element.classList.remove('vp-pulse');
  void element.offsetWidth;
  element.classList.add('vp-pulse');
}
