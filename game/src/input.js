// input.js — keyboard state for the courier: WASD / arrows to move, Shift to
// sprint, E to interact, Enter to board or leave a vehicle, M for the full
// map, R to retry after dusk. Exposes a plain snapshot each frame.

export function createInput() {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, cleared by main each frame
  const bindings = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyE: 'interact',
    Enter: 'board',
    KeyM: 'map',
    KeyR: 'retry',
  };

  window.addEventListener('keydown', (ev) => {
    const action = bindings[ev.code];
    if (!action) return;
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      ev.preventDefault();
    }
  });
  window.addEventListener('keyup', (ev) => {
    const action = bindings[ev.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => keys.clear());

  return {
    snapshot() {
      let mx = 0;
      let my = 0;
      if (keys.has('left')) mx -= 1;
      if (keys.has('right')) mx += 1;
      if (keys.has('up')) my -= 1;
      if (keys.has('down')) my += 1;
      if (mx !== 0 && my !== 0) {
        mx *= Math.SQRT1_2;
        my *= Math.SQRT1_2;
      }
      return {
        mx, my,
        sprint: keys.has('sprint'),
        interactHeld: keys.has('interact'),
        interactPressed: pressed.has('interact'),
        boardPressed: pressed.has('board'),
        mapPressed: pressed.has('map'),
        retryPressed: pressed.has('retry'),
      };
    },
    clearPressed() {
      pressed.clear();
    },
  };
}
