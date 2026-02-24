export default class StateManager {
  constructor(initialState = {}) {
    this.state = { ...initialState };
    this.listeners = new Set();
  }

  get(key) {
    if (!key) return { ...this.state };
    return this.state[key];
  }

  set(partial) {
    this.state = { ...this.state, ...partial };
    for (const listener of Array.from(this.listeners)) {
      listener(this.get());
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
