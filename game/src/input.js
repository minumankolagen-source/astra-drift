// Input: one job — keyboard + mouse state, in screen and world coords.
export function createInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    mouseDown: false, mouseX: 0, mouseY: 0, mouseWorld: null,
    pressedScan: false, pressedStart: false, pressedRestart: false,
  };
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'e' || e.key === 'E' || e.key === ' ') input.pressedScan = true;
    if (e.key === 'Enter') input.pressedStart = true;
    if (e.key === 'r' || e.key === 'R') input.pressedRestart = true;
    sync();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; sync(); });
  function sync() {
    input.left = !!(keys.arrowleft || keys.a);
    input.right = !!(keys.arrowright || keys.d);
    input.up = !!(keys.arrowup || keys.w);
    input.down = !!(keys.arrowdown || keys.s);
  }
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.mouseX = e.clientX; input.mouseY = e.clientY;
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  window.addEventListener('pointermove', (e) => { input.mouseX = e.clientX; input.mouseY = e.clientY; });
  return input;
}
export function consumeScan(input) { const v = input.pressedScan; input.pressedScan = false; return v; }
export function consumeStart(input) { const v = input.pressedStart; input.pressedStart = false; return v; }
export function consumeRestart(input) { const v = input.pressedRestart; input.pressedRestart = false; return v; }
