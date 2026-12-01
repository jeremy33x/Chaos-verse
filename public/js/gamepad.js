// Chaos Verse — Standard Xbox / Bluetooth Gamepad Controller Manager (macOS, Windows, Android, iOS)

export class GamepadManager {
  constructor() {
    this.connected = false;
    this.connectedCount = 0;
    this.gamepadName = '';
    this.prevButtonsByPad = [[], [], [], []];
    this.listeners = new Set();

    const emptyState = () => ({
      lx: 0,
      ly: 0,
      rx: 0,
      ry: 0,
      lt: 0,
      rt: 0,
      aHeld: false,
      dpadX: 0,
      dpadY: 0
    });

    // Live polled state (60fps): this.state = primary pad (slot 0); padStates = slots 0..3
    this.padStates = [emptyState(), emptyState(), emptyState(), emptyState()];
    this.state = this.padStates[0];

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('gamepadconnected', (e) => {
        const pads = this._getActivePads();
        this.connected = true;
        this.connectedCount = pads.length;
        this.gamepadName = e.gamepad.id || 'Xbox Controller';
        this._emit({ type: 'status', connected: true, count: this.connectedCount, name: this.gamepadName });
        this.rumble(120, 0.25, 0.4);
      });

      window.addEventListener('gamepaddisconnected', () => {
        const pads = this._getActivePads();
        this.connected = pads.length > 0;
        this.connectedCount = pads.length;
        this.gamepadName = pads[0]?.id || '';
        this._emit({ type: 'status', connected: this.connected, count: this.connectedCount, name: this.gamepadName });
      });
    }

    if (typeof requestAnimationFrame === 'function') {
      this._loop();
    }
  }

  getPadState(slot = 0) {
    return this.padStates[slot] || this.padStates[0];
  }

  onEvent(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(evt) {
    this.listeners.forEach((fn) => fn(evt));
  }

  _getActivePads() {
    if (!navigator.getGamepads) return [];
    return Array.from(navigator.getGamepads()).filter(Boolean);
  }

  _applyDeadzone(val, dz = 0.16) {
    if (Math.abs(val) < dz) return 0;
    return (val - Math.sign(val) * dz) / (1 - dz);
  }

  rumble(durationMs = 140, strong = 0.45, weak = 0.35, padIndex = 0) {
    const pad = this._getActivePads()[padIndex] || this._getActivePads()[0];
    const act = pad?.vibrationActuator;
    if (!act || typeof act.playEffect !== 'function') return;
    act
      .playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.min(1, Math.max(0, weak)),
        strongMagnitude: Math.min(1, Math.max(0, strong))
      })
      .catch(() => {});
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const pads = this._getActivePads();
    if (pads.length === 0) {
      if (this.connected) {
        this.connected = false;
        this.connectedCount = 0;
        this.gamepadName = '';
        this._emit({ type: 'status', connected: false, count: 0, name: '' });
      }
      for (let s = 0; s < 4; s++) {
        const st = this.padStates[s];
        st.lx = st.ly = st.rx = st.ry = st.lt = st.rt = st.dpadX = st.dpadY = 0;
        st.aHeld = false;
      }
      return;
    }

    if (!this.connected || this.connectedCount !== pads.length) {
      this.connected = true;
      this.connectedCount = pads.length;
      this.gamepadName = pads[0]?.id || 'Xbox Controller';
      this._emit({ type: 'status', connected: true, count: pads.length, name: this.gamepadName });
    }

    const BUTTON_NAMES = {
      0: 'A',
      1: 'B',
      2: 'X',
      3: 'Y',
      4: 'LB',
      5: 'RB',
      6: 'LT',
      7: 'RT',
      8: 'VIEW',
      9: 'MENU',
      12: 'UP',
      13: 'DOWN',
      14: 'LEFT',
      15: 'RIGHT'
    };

    for (let slot = 0; slot < 4; slot++) {
      const pad = pads[slot];
      const st = this.padStates[slot];
      if (!pad) {
        st.lx = st.ly = st.rx = st.ry = st.lt = st.rt = st.dpadX = st.dpadY = 0;
        st.aHeld = false;
        continue;
      }
      const axes = pad.axes || [];
      const btns = pad.buttons || [];
      st.lx = this._applyDeadzone(axes[0] || 0);
      st.ly = this._applyDeadzone(axes[1] || 0);
      st.rx = this._applyDeadzone(axes[2] || 0, 0.18);
      st.ry = this._applyDeadzone(axes[3] || 0, 0.18);
      st.lt = btns[6]?.value || 0;
      st.rt = btns[7]?.value || 0;
      st.aHeld = Boolean(btns[0]?.pressed || (btns[7]?.value || 0) > 0.45);

      const up = Boolean(btns[12]?.pressed);
      const down = Boolean(btns[13]?.pressed);
      const left = Boolean(btns[14]?.pressed);
      const right = Boolean(btns[15]?.pressed);
      st.dpadX = (right ? 1 : 0) - (left ? 1 : 0);
      st.dpadY = (down ? 1 : 0) - (up ? 1 : 0);

      const prev = this.prevButtonsByPad[slot];
      for (let i = 0; i < btns.length; i++) {
        const pressed = Boolean(btns[i]?.pressed);
        const wasPressed = Boolean(prev[i]);
        if (pressed && !wasPressed && BUTTON_NAMES[i]) {
          this._emit({ type: 'press', button: BUTTON_NAMES[i], index: i, padIndex: slot });
        }
        prev[i] = pressed;
      }
    }
  }
}

export const gamepad = new GamepadManager();
