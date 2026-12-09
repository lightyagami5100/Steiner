export class InputManager {
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  public mouseDeltaX = 0;
  public mouseDeltaY = 0;
  public wheelDelta = 0;
  public pointerLocked = false;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  public modalOpen = false;
  private canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) && !this.modalOpen) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.dragging = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });

    this.canvas.addEventListener('click', () => {
      if (!this.modalOpen && !this.pointerLocked && document.pointerLockElement !== this.canvas) {
        try {
          this.canvas.requestPointerLock?.();
        } catch {
          // ignore if blocked
        }
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.modalOpen) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.modalOpen) return;
      if (this.pointerLocked) {
        this.mouseDeltaX += e.movementX;
        this.mouseDeltaY += e.movementY;
      } else if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.mouseDeltaX += dx;
        this.mouseDeltaY += dy;
      }
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (this.modalOpen) return;
        this.wheelDelta += e.deltaY;
      },
      { passive: true }
    );
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open && this.pointerLocked) {
      document.exitPointerLock?.();
    }
    if (open) {
      this.keys.clear();
      this.dragging = false;
    }
  }

  public isDown(code: string): boolean {
    if (this.modalOpen) return false;
    return this.keys.has(code);
  }

  public consumePress(code: string): boolean {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  public clearPresses(): void {
    this.justPressed.clear();
  }

  public consumeMouse(): { dx: number; dy: number; wheel: number } {
    const res = {
      dx: this.mouseDeltaX,
      dy: this.mouseDeltaY,
      wheel: this.wheelDelta
    };
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    return res;
  }
}

