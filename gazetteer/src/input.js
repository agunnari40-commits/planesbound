const BLOCKED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas) {
  const held = new Set();
  const tapped = new Set();
  let lookX = 0;
  let lookY = 0;
  let wheel = 0;
  let primary = false;

  const onKeyDown = (event) => {
    if (event.repeat) return;
    held.add(event.code);
    tapped.add(event.code);
    if (BLOCKED.has(event.code)) event.preventDefault();
  };
  const onKeyUp = (event) => {
    held.delete(event.code);
  };
  const onBlur = () => {
    held.clear();
  };
  const onMouseMove = (event) => {
    if (document.pointerLockElement !== canvas) return;
    lookX += event.movementX;
    lookY += event.movementY;
  };
  const onMouseDown = (event) => {
    if (event.button !== 0) return;
    primary = true;
  };
  const onWheel = (event) => {
    wheel += event.deltaY;
    event.preventDefault();
  };
  const onContext = (event) => {
    event.preventDefault();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContext);

  return {
    held: (code) => held.has(code),
    consumeTaps() {
      const taps = new Set(tapped);
      tapped.clear();
      return taps;
    },
    sprint() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    consumePointer() {
      const pointer = { x: lookX, y: lookY, wheel, primary };
      lookX = 0;
      lookY = 0;
      wheel = 0;
      primary = false;
      return pointer;
    },
    lock() {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      }
    },
    locked() {
      return document.pointerLockElement === canvas;
    },
  };
}
