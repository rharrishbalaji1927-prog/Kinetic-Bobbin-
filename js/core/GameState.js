(function (ns) {
  'use strict';

  /**
   * Manages the high-level game state machine: MENU, PLAYING, WIN, LOSE.
   */
  class GameState {
    /**
     * @param {object} statesEnum - Valid state constants from CONFIG.STATES.
     * @param {string} [initialState] - Starting state (defaults to MENU).
     */
    constructor(statesEnum, initialState) {
      this._states = statesEnum;
      this._validStates = new Set(Object.values(statesEnum));

      const start = initialState || statesEnum.MENU;
      if (!this._validStates.has(start)) {
        throw new Error(`Invalid initial state: ${start}`);
      }

      this._current = start;
      this._previous = null;
      this._stateTime = 0;
      this._listeners = new Set();
    }

    /**
     * @returns {string} Active state name.
     */
    get current() {
      return this._current;
    }

    /**
     * @returns {string|null} Previous state name.
     */
    get previous() {
      return this._previous;
    }

    /**
     * @returns {number} Seconds elapsed in the current state.
     */
    get stateTime() {
      return this._stateTime;
    }

    /**
     * Checks whether the current state matches the given state.
     * @param {string} state
     * @returns {boolean}
     */
    is(state) {
      return this._current === state;
    }

    /**
     * Transitions to a new valid state and notifies subscribers.
     * @param {string} nextState
     * @returns {boolean} True if a transition occurred.
     */
    setState(nextState) {
      if (!this._validStates.has(nextState)) {
        throw new Error(`Attempted transition to unknown state: ${nextState}`);
      }
      if (nextState === this._current) {
        return false;
      }

      this._previous = this._current;
      this._current = nextState;
      this._stateTime = 0;

      this._listeners.forEach((listener) => {
        listener(this._current, this._previous);
      });

      return true;
    }

    /**
     * Advances the time spent in the active state.
     * @param {number} dt - Delta time in seconds.
     */
    update(dt) {
      this._stateTime += dt;
    }

    /**
     * Registers a state change callback.
     * @param {(nextState: string, prevState: string|null) => void} callback
     * @returns {() => void} Unsubscribe function.
     */
    onChange(callback) {
      this._listeners.add(callback);
      return () => this._listeners.delete(callback);
    }
  }

  ns.GameState = GameState;
})(window.KineticBobbin = window.KineticBobbin || {});
