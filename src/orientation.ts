// Landscape everywhere (decision 23, open question 1). Android Home Screen apps honour the manifest's landscape lock;
// iPhone web apps cannot lock orientation. So when the window is portrait (phone upright, or Rotation Lock on),
// the whole app is drawn turned 90° clockwise: hold the phone sideways (top to the left) and it reads as landscape.
//
// Layout space is the unturned landscape box (W × H). The screen shows it via translateX(innerWidth) rotate(90deg),
// which maps a layout point (lx, ly) to the screen point (innerWidth − ly, lx). Taps go the other way.
import Phaser from 'phaser';

let turned = false;

export const isTurned = () => turned;

/** Screen (page) coordinates → layout coordinates of the unturned app. */
export function toLayout(pageX: number, pageY: number): [number, number] {
  return turned ? [pageY, window.innerWidth - pageX] : [pageX, pageY];
}

/** The size the app can draw in. A Home Screen app on iPhone (status bar drawn over it) reports a window shorter
 *  than the screen by the status bar's height; there the app takes the whole screen so nothing is left blank below. */
let probe: HTMLDivElement | null = null;
export function viewSize() {
  const w = window.innerWidth;
  let h = window.innerHeight;
  const homeScreen = (navigator as unknown as { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (homeScreen) {
    // The large viewport height (CSS 100lvh) is the full screen there; innerHeight is a status bar short.
    if (!probe) {
      probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
    }
    h = Math.max(h, probe.offsetHeight);
  }
  return { w, h };
}

/** Sizes and turns the app root. Returns the layout size. */
export function layoutRoot(root: HTMLElement) {
  turned = false; // Version 2 is portrait everywhere (decision 65): the app is never drawn turned
  const v = viewSize();
  const w = v.w, h = v.h;
  root.style.width = `${w}px`;
  root.style.height = `${h}px`;
  root.style.transform = turned ? `translateX(${window.innerWidth}px) rotate(90deg)` : 'none';
  root.classList.toggle('turned', turned);
  return { w, h };
}

/**
 * Phaser measures its container and taps by their on-screen boxes, which are swapped once turned.
 * Size it from the container's layout size instead, and map taps through the turn.
 */
export function patchGame(game: Phaser.Game) {
  const scale = game.scale as unknown as {
    parent: HTMLElement | null;
    parentSize: Phaser.Structs.Size;
    canvas: HTMLCanvasElement;
    getParentBounds: () => boolean;
    updateCenter: () => void;
  };
  scale.updateCenter = function () {
    // Centre with the canvas's layout size (offsetWidth/Height ignore the turn).
    const c = this.canvas;
    c.style.marginLeft = `${Math.floor((this.parentSize.width - c.offsetWidth) / 2)}px`;
    c.style.marginTop = `${Math.floor((this.parentSize.height - c.offsetHeight) / 2)}px`;
  };
  scale.getParentBounds = function () {
    if (!this.parent) return false;
    const w = this.parent.clientWidth, h = this.parent.clientHeight; // layout size: unaffected by the turn
    if (this.parentSize.width === w && this.parentSize.height === h) return false;
    this.parentSize.setSize(w, h);
    return true;
  };
  game.scale.refresh();

  const input = game.input as unknown as {
    transformPointer: (pointer: Phaser.Input.Pointer, pageX: number, pageY: number, wasMove: boolean) => void;
  };
  const original = input.transformPointer.bind(input);
  input.transformPointer = (pointer, pageX, pageY, wasMove) => {
    if (!turned) return original(pointer, pageX, pageY, wasMove);
    const [lx, ly] = toLayout(pageX - window.scrollX, pageY - window.scrollY);
    const canvas = game.canvas;
    const scale = game.scale.displayScale;
    const x = (lx - canvas.offsetLeft) * scale.x;
    const y = (ly - canvas.offsetTop) * scale.y;
    const p0 = pointer.position, p1 = pointer.prevPosition;
    p1.x = p0.x;
    p1.y = p0.y;
    const a = pointer.smoothFactor;
    if (!wasMove || a === 0) { p0.x = x; p0.y = y; }
    else { p0.x = x * a + p1.x * (1 - a); p0.y = y * a + p1.y * (1 - a); }
  };
}
