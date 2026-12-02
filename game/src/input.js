// Keyboard state for the live game: arrows / WASD to steer, Space for
// the bell, Enter to start or restart. The world only ever sees a
// direction (-1, 0, 1) and two edge-triggered booleans.

export class Input {
  constructor(target) {
    this.left = false;
    this.right = false;
    this.burstEdge = false;
    this.startEdge = false;
    target.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = true;
      if (e.code === 'Space') {
        this.burstEdge = true;
        e.preventDefault();
      }
      if (e.code === 'Enter') this.startEdge = true;
    });
    target.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = false;
    });
  }

  direction() {
    if (this.left && !this.right) return -1;
    if (this.right && !this.left) return 1;
    return 0;
  }

  takeBurst() {
    const v = this.burstEdge;
    this.burstEdge = false;
    return v;
  }

  takeStart() {
    const v = this.startEdge;
    this.startEdge = false;
    return v;
  }
}
