/**
 * ═══════════════════════════════════════════════════
 * PERIODIC TABLE UI — Interactive 18-Column Grid
 * ═══════════════════════════════════════════════════
 *
 * Renders the full 118-element periodic table with:
 *   - Category-coloured cells (alkali, transition, noble gas, etc.)
 *   - Hover preview (element info tooltip)
 *   - Click to select → triggers element:select event
 *   - Currently-selected highlight
 *   - Collapse/expand toggle
 *   - Search by name/symbol/Z
 */

const PeriodicTableUI = (function() {
  'use strict';

  let container = null;
  let selectedZ = 1;
  let searchInput = null;

  /**
   * Initialize the periodic table
   */
  function init() {
    container = document.getElementById('periodic-table');
    if (!container) return;

    buildTable();
    setupSearch();
    setupCollapse();

    // Listen for element selection from other modules
    EventBus.on('element:select', function(data) {
      highlightElement(data.z);
    });
  }

  /**
   * Build the periodic table grid — standard physics layout
   * 7 periods × 18 groups, with lanthanides/actinides below
   */
  function buildTable() {
    const grid = document.createElement('div');
    grid.className = 'pt-grid';

    // Category legend
    const legend = document.createElement('div');
    legend.className = 'pt-legend';
    const categories = [
      ['alkali-metal',     'Alkali Metal'],
      ['alkaline-earth',   'Alkaline Earth'],
      ['transition-metal', 'Transition Metal'],
      ['post-transition',  'Post-Transition'],
      ['metalloid',        'Metalloid'],
      ['nonmetal',         'Nonmetal'],
      ['halogen',          'Halogen'],
      ['noble-gas',        'Noble Gas'],
      ['lanthanide',       'Lanthanide'],
      ['actinide',         'Actinide'],
    ];
    categories.forEach(function(c) {
      var item = document.createElement('span');
      item.className = 'pt-legend-item cat-' + c[0];
      item.textContent = c[1];
      legend.appendChild(item);
    });
    container.appendChild(legend);

    // Build cells indexed by actual position
    for (let i = 0; i < ELEMENTS.length; i++) {
      const el = ELEMENTS[i];
      if (!el) continue;
      const cell = createCell(el);
      grid.appendChild(cell);
    }

    // Add lanthanide/actinide indicator cells in main table
    var laInd = document.createElement('div');
    laInd.className = 'pt-element pt-indicator';
    laInd.style.gridRow = '6';
    laInd.style.gridColumn = '3';
    laInd.innerHTML = '<span class="pt-sym" style="font-size:8px;color:var(--cat-lanthanide)">La-Lu</span>';
    grid.appendChild(laInd);

    var acInd = document.createElement('div');
    acInd.className = 'pt-element pt-indicator';
    acInd.style.gridRow = '7';
    acInd.style.gridColumn = '3';
    acInd.innerHTML = '<span class="pt-sym" style="font-size:8px;color:var(--cat-actinide)">Ac-Lr</span>';
    grid.appendChild(acInd);

    container.appendChild(grid);
  }

  /**
   * Create a single element cell
   * Row mapping:
   *   row 1-7 → grid rows 1-7 (main table)
   *   row 8 (lanthanides) → grid row 9 (separated below)
   *   row 9 (actinides) → grid row 10
   */
  function createCell(el) {
    const cell = document.createElement('div');
    cell.className = 'pt-element cat-' + el.cat;
    cell.setAttribute('data-z', el.z);

    // Map row: lanthanides (row 8) → grid row 9, actinides (row 9) → grid row 10
    var gridRow = el.row;
    if (el.row === 8) gridRow = 9;
    else if (el.row === 9) gridRow = 10;

    cell.style.gridRow = gridRow;
    cell.style.gridColumn = el.col;

    cell.innerHTML =
      '<span class="pt-z">' + el.z + '</span>' +
      '<span class="pt-sym">' + el.symbol + '</span>';

    // Click handler
    cell.addEventListener('click', function() {
      selectElement(el.z);
    });

    // Hover tooltip
    cell.addEventListener('mouseenter', function(e) {
      showTooltip(el, e);
    });
    cell.addEventListener('mouseleave', hideTooltip);

    return cell;
  }

  /**
   * Select an element
   */
  function selectElement(z) {
    selectedZ = z;
    highlightElement(z);
    EventBus.emit('element:select', { z });
    
    // Auto-collapse periodic table after selection
    const section = document.getElementById('periodic-table-container');
    const toggle = document.getElementById('btn-toggle-periodic');
    if (section && !section.classList.contains('collapsed')) {
      section.classList.add('collapsed');
      if (toggle) {
        toggle.textContent = LanguageManager.t('periodic.show');
      }
    }
  }

  /**
   * Highlight the selected element cell
   */
  function highlightElement(z) {
    selectedZ = z;
    // Remove old highlight
    const prev = container.querySelector('.pt-element.selected');
    if (prev) prev.classList.remove('selected');

    // Add new highlight
    const cell = container.querySelector('[data-z="' + z + '"]');
    if (cell) cell.classList.add('selected');
  }

  // ── Tooltip ──

  let tooltipEl = null;

  /**
   * Determine the block (s, p, d, f) of an element based on its position
   */
  function getElementBlock(el) {
    // Groups 1-2 (cols 1-2) → s-block
    // Groups 13-18 (cols 13-18) → p-block (except He which is s-block)
    // Groups 3-12 (cols 3-12) → d-block 
    // Lanthanides/Actinides (rows 8-9) → f-block
    if (el.row === 8 || el.row === 9) return 'f';
    if (el.col >= 3 && el.col <= 12) return 'd';
    if (el.col >= 13 || el.z === 2) {
      // He (Z=2) is s-block despite being in col 18
      if (el.z === 2) return 's';
      return 'p';
    }
    return 's'; // cols 1-2
  }

  function showTooltip(el, event) {
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.className = 'pt-tooltip';
      tooltipEl.style.cssText = 'position:fixed;padding:10px 14px;background:rgba(10,10,20,0.95);' +
        'color:#e0e0e0;border:1px solid rgba(100,255,218,0.3);border-radius:6px;pointer-events:none;' +
        'z-index:10000;font-size:12px;line-height:1.5;max-width:260px;backdrop-filter:blur(10px);' +
        'transition:opacity 0.1s ease;';
      document.body.appendChild(tooltipEl);
    }

    var block = getElementBlock(el);
    var blockLabel = { s: 's-block', p: 'p-block', d: 'd-block', f: 'f-block' }[block] || '';
    var blockColor = { s: '#4dabf7', p: '#51cf66', d: '#ffd43b', f: '#ff8787' }[block] || '#888';

    const name = LanguageManager.elementName(el.z);
    var lblMass = LanguageManager.t('tooltip.mass');
    var lblIE = LanguageManager.t('tooltip.ie1');
    var lblRadius = LanguageManager.t('tooltip.radius');
    tooltipEl.innerHTML =
      '<strong style="font-size:16px;color:#64ffda">' + el.symbol + ' — ' + name + '</strong><br>' +
      '<span style="color:#888">Z = ' + el.z + ' | ' + el.config + '</span><br>' +
      '<span style="color:' + blockColor + ';font-weight:600">' + blockLabel + '</span><br>' +
      lblMass + ': ' + el.mass.toFixed(3) + ' u<br>' +
      lblIE + ': ' + el.ionE.toFixed(2) + ' eV<br>' +
      lblRadius + ': ' + el.radius + ' pm';

    tooltipEl.style.display = 'block';
    positionTooltip(event);
  }

  function positionTooltip(event) {
    if (!tooltipEl) return;

    // First, make tooltip visible to measure its size
    tooltipEl.style.left = '-9999px';
    tooltipEl.style.top = '-9999px';

    var ttW = tooltipEl.offsetWidth;
    var ttH = tooltipEl.offsetHeight;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var margin = 12;

    // Default: tooltip to the right and slightly above cursor
    var x = event.clientX + 15;
    var y = event.clientY - 10;

    // Clamp right edge
    if (x + ttW + margin > vw) {
      x = event.clientX - ttW - 15;
    }
    // Clamp left edge
    if (x < margin) {
      x = margin;
    }
    // Clamp bottom edge
    if (y + ttH + margin > vh) {
      y = event.clientY - ttH - 10;
    }
    // Clamp top edge
    if (y < margin) {
      y = margin;
    }

    tooltipEl.style.left = x + 'px';
    tooltipEl.style.top = y + 'px';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.style.display = 'none';
  }

  // ── Search ──

  function setupSearch() {
    searchInput = document.getElementById('element-search');
    if (!searchInput) return;

    searchInput.addEventListener('input', function() {
      const query = this.value.trim().toLowerCase();
      filterElements(query);
    });
  }

  function filterElements(query) {
    if (!container) return;
    const cells = container.querySelectorAll('.pt-element');

    cells.forEach(cell => {
      if (!query) {
        cell.style.opacity = '1';
        return;
      }

      const z = parseInt(cell.getAttribute('data-z'));
      const el = ELEMENTS[z];
      if (!el) return;

      const match =
        el.symbol.toLowerCase().includes(query) ||
        el.name.toLowerCase().includes(query) ||
        String(el.z) === query;

      cell.style.opacity = match ? '1' : '0.15';
    });
  }

  // ── Collapse Toggle ──

  function setupCollapse() {
    const toggle = document.getElementById('btn-toggle-periodic');
    const section = document.getElementById('periodic-table-container');
    const header = document.querySelector('.periodic-table-header');
    
    if (!toggle || !section) return;

    // Function to toggle periodic table
    function togglePeriodicTable(e) {
      // Only target clicks on toggle button or header when collapsed (for mobile)
      const isCollapsed = section.classList.contains('collapsed');
      const isHeaderClick = e && e.target.closest('.periodic-table-header') && e.target.closest('.periodic-table-header') === header;
      const isToggleClick = e && e.target.closest('#btn-toggle-periodic');
      
      // On mobile (width < 768), allow clicking anywhere on header when collapsed
      const isMobile = window.innerWidth < 768;
      
      if (!isToggleClick && !isCollapsed) {
        // If not toggle button and not collapsed, ignore (unless it's the toggle button)
        if (!e.target.closest('#btn-toggle-periodic')) return;
      }
      
      if (isCollapsed && isMobile && isHeaderClick && !isToggleClick) {
        // Allow header click on mobile when collapsed
        e.preventDefault();
        e.stopPropagation();
      }
      
      var newCollapsed = section.classList.toggle('collapsed');
      toggle.textContent = newCollapsed
        ? LanguageManager.t('periodic.show')
        : LanguageManager.t('periodic.toggle');
    }

    // Toggle button click
    toggle.addEventListener('click', function(e) {
      e.stopPropagation();
      const newCollapsed = section.classList.toggle('collapsed');
      this.textContent = newCollapsed
        ? LanguageManager.t('periodic.show')
        : LanguageManager.t('periodic.toggle');
    });
    
    // Make header clickable on mobile when collapsed
    if (header) {
      header.addEventListener('click', function(e) {
        const isCollapsed = section.classList.contains('collapsed');
        const isMobile = window.innerWidth < 768;
        const isToggleButton = e.target.closest('#btn-toggle-periodic');
        
        // Only toggle on header click when collapsed and on mobile (and not clicking the button itself)
        if (isCollapsed && isMobile && !isToggleButton) {
          section.classList.remove('collapsed');
          toggle.textContent = LanguageManager.t('periodic.toggle');
        }
      });
    }
  }

  /**
   * Get currently selected Z
   */
  function getSelectedZ() {
    return selectedZ;
  }

  return {
    init,
    selectElement,
    highlightElement,
    getSelectedZ,
  };
})();

if (typeof window !== 'undefined') {
  window.PeriodicTableUI = PeriodicTableUI;
}
