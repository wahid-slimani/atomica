/**
 * ═══════════════════════════════════════════════════
 * EVENT BUS — Publish/Subscribe Communication
 * ═══════════════════════════════════════════════════
 *
 * Decoupled event-driven messaging between modules.
 * All modules communicate via events, not direct references.
 *
 * Events:
 *   'element:select'     { z }
 *   'element:loaded'     { z, element, clouds }
 *   'language:change'    { lang }
 *   'quality:change'     { preset }
 *   'orbital:select'     { n, l, m }
 *   'excitation:change'  { level }
 *   'visualization:mode' { mode }
 *   'slice:update'       { plane, position }
 *   'measurement:point'  { position, density }
 *   'transition:compute' { upper, lower }
 *   'ui:resize'          { width, height }
 */

const EventBus = (function() {
  'use strict';

  const listeners = {};

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} callback - Handler function
   * @returns {Function} Unsubscribe function
   */
  function on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);

    // Return unsubscribe function
    return function off() {
      const idx = listeners[event].indexOf(callback);
      if (idx !== -1) listeners[event].splice(idx, 1);
    };
  }

  /**
   * Subscribe once — automatically unsubscribes after first call
   */
  function once(event, callback) {
    const unsub = on(event, function handler() {
      unsub();
      callback.apply(null, arguments);
    });
    return unsub;
  }

  /**
   * Publish an event
   * @param {string} event - Event name
   * @param {*} data - Event payload
   */
  function emit(event, data) {
    const cbs = listeners[event];
    if (!cbs || cbs.length === 0) return;

    // Copy array to handle unsubscribes during iteration
    const copy = cbs.slice();
    for (let i = 0; i < copy.length; i++) {
      try {
        copy[i](data);
      } catch (err) {
        console.error('[EventBus] Error in handler for "' + event + '":', err);
      }
    }
  }

  /**
   * Remove all listeners for an event, or all events
   */
  function clear(event) {
    if (event) {
      delete listeners[event];
    } else {
      Object.keys(listeners).forEach(k => delete listeners[k]);
    }
  }

  /**
   * Get listener count for debugging
   */
  function listenerCount(event) {
    if (event) return (listeners[event] || []).length;
    let total = 0;
    Object.keys(listeners).forEach(k => total += listeners[k].length);
    return total;
  }

  return { on, once, emit, clear, listenerCount };
})();

if (typeof window !== 'undefined') {
  window.EventBus = EventBus;
}
