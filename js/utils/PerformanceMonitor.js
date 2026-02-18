/**
 * ═══════════════════════════════════════════════════
 * PERFORMANCE MONITOR — FPS & Diagnostics
 * ═══════════════════════════════════════════════════
 *
 * Tracks frame timing, particle counts, GPU usage.
 * Provides adaptive quality reduction when FPS drops.
 */

const PerformanceMonitor = (function() {
  'use strict';

  let fps = 60;
  let frameCount = 0;
  let lastSample = 0;
  let frameTimes = [];
  let overlay = null;
  let visible = false;
  let particleCount = 0;
  let qualityAutoAdjust = true;

  /**
   * Initialize - create DOM overlay
   */
  function init() {
    overlay = document.getElementById('perf-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'perf-overlay';
      overlay.style.cssText = 'position:fixed;top:8px;right:8px;padding:8px 12px;' +
        'background:rgba(0,0,0,0.75);color:#0f0;font-family:"JetBrains Mono",monospace;' +
        'font-size:11px;border-radius:4px;z-index:9999;pointer-events:none;display:none;' +
        'line-height:1.6;min-width:140px;';
      document.body.appendChild(overlay);
    }
    lastSample = performance.now();
  }

  /**
   * Call once per frame
   */
  function tick() {
    const now = performance.now();
    frameCount++;
    frameTimes.push(now);

    // Keep only last 60 frame timestamps
    if (frameTimes.length > 60) frameTimes.shift();

    // Update FPS every 500ms
    if (now - lastSample >= 500) {
      fps = Math.round(frameCount * 1000 / (now - lastSample));
      frameCount = 0;
      lastSample = now;

      if (visible && overlay) {
        updateDisplay();
      }

      // Auto-quality adjustment
      if (qualityAutoAdjust) {
        autoAdjust();
      }
    }
  }

  /**
   * Update the overlay DOM
   */
  function updateDisplay() {
    if (!overlay) return;
    const avgFrame = frameTimes.length > 1
      ? ((frameTimes[frameTimes.length - 1] - frameTimes[0]) / (frameTimes.length - 1))
      : 16.67;

    overlay.innerHTML =
      '<b>FPS:</b> ' + fps +
      '<br><b>Frame:</b> ' + avgFrame.toFixed(1) + 'ms' +
      '<br><b>Particles:</b> ' + (particleCount / 1000).toFixed(0) + 'K' +
      '<br><b>Memory:</b> ' + getMemoryInfo();
  }

  /**
   * Get memory info (if available)
   */
  function getMemoryInfo() {
    if (performance.memory) {
      const used = (performance.memory.usedJSHeapSize / 1048576).toFixed(0);
      const total = (performance.memory.totalJSHeapSize / 1048576).toFixed(0);
      return used + '/' + total + ' MB';
    }
    return 'N/A';
  }

  /**
   * Auto-adjust quality when FPS drops
   */
  function autoAdjust() {
    if (fps < 20 && fps > 0) {
      // Critical: drop quality significantly
      EventBus && EventBus.emit && EventBus.emit('quality:auto', { reason: 'fps_critical', fps });
    } else if (fps < 35 && fps > 0) {
      // Low: nudge quality down
      EventBus && EventBus.emit && EventBus.emit('quality:auto', { reason: 'fps_low', fps });
    }
  }

  /**
   * Toggle overlay visibility
   */
  function toggle() {
    visible = !visible;
    if (overlay) overlay.style.display = visible ? 'block' : 'none';
  }

  function show() {
    visible = true;
    if (overlay) overlay.style.display = 'block';
  }

  function hide() {
    visible = false;
    if (overlay) overlay.style.display = 'none';
  }

  /**
   * Set particle count for display
   */
  function setParticleCount(count) {
    particleCount = count;
  }

  /**
   * Get current FPS
   */
  function getFPS() { return fps; }

  /**
   * Enable/disable auto quality adjustment
   */
  function setAutoAdjust(enabled) {
    qualityAutoAdjust = enabled;
  }

  return {
    init,
    tick,
    toggle,
    show,
    hide,
    setParticleCount,
    getFPS,
    setAutoAdjust,
  };
})();

if (typeof window !== 'undefined') {
  window.PerformanceMonitor = PerformanceMonitor;
}
