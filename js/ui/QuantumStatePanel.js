/**
 * ═══════════════════════════════════════════════════
 * QUANTUM STATE PANEL — Right Sidebar Information
 * ═══════════════════════════════════════════════════
 *
 * Displays:
 *   - Element info card (Z, symbol, name, config)
 *   - Electron table (all electrons with n, l, m, s)
 *   - Selected orbital details (energy, nodes, Zeff)
 *   - Fine structure info
 *   - Nuclear properties
 */

const QuantumStatePanel = (function() {
  'use strict';

  let currentElement = null;
  let currentOrbital = null;

  /**
   * Initialize panel and listeners
   */
  function init() {
    EventBus.on('element:loaded', function(data) {
      currentElement = data.element;
      updateElementInfo(data.element);
      updateElectronTable(data.element);
      updateNuclearInfo(data.element);
    });

    EventBus.on('orbital:select', function(data) {
      currentOrbital = data;
      updateOrbitalDetail(data);
    });

    EventBus.on('language:change', function() {
      if (currentElement) {
        updateElementInfo(currentElement);
      }
    });
  }

  /**
   * Update the main element information card
   */
  function updateElementInfo(el) {
    if (!el) return;

    setTextContent('info-z', el.z);
    setTextContent('info-symbol', el.symbol);
    setTextContent('info-name', LanguageManager.elementName(el.z));
    setTextContent('info-mass', el.mass.toFixed(4) + ' u');
    setTextContent('info-config', el.config);
    setTextContent('info-category', el.cat);
    setTextContent('info-ionization', el.ionE.toFixed(3) + ' eV');
    setTextContent('info-radius', el.radius + ' pm');
    setTextContent('info-electrons', el.totalElectrons);
    setTextContent('info-protons', el.protons);
    setTextContent('info-neutrons', el.neutrons);
  }

  /**
   * Build the electron table showing all occupied orbitals
   */
  function updateElectronTable(el) {
    const tbody = document.getElementById('electron-table-body');
    if (!tbody || !el || !el.electrons) return;

    tbody.innerHTML = '';

    // Group electrons by orbital (n, l, m)
    const orbitals = {};
    el.electrons.forEach(e => {
      const key = e.n + ',' + e.l + ',' + e.m;
      if (!orbitals[key]) {
        orbitals[key] = { n: e.n, l: e.l, m: e.m, spins: [] };
      }
      orbitals[key].spins.push(e.s);
    });

    // Sort by energy (Aufbau order)
    const sorted = Object.values(orbitals).sort((a, b) => {
      const na = a.n + a.l, nb = b.n + b.l;
      if (na !== nb) return na - nb;
      if (a.n !== b.n) return a.n - b.n;
      return a.m - b.m;
    });

    sorted.forEach(orb => {
      const tr = document.createElement('tr');
      tr.className = 'electron-row';
      tr.setAttribute('data-n', orb.n);
      tr.setAttribute('data-l', orb.l);
      tr.setAttribute('data-m', orb.m);

      const label = QuantumNumbers.orbitalLabel(orb.n, orb.l);
      const mLabel = orb.m > 0 ? '+' + orb.m : String(orb.m);
      const spinStr = orb.spins.map(s => s > 0 ? '↑' : '↓').join(' ');
      const Zeff = ELEMENTS.getZeff(el.z, orb.n, orb.l);
      const energy = AtomicPhysics.orbitalEnergy(el.z, orb.n, orb.l);
      const shellColor = CONSTANTS.SHELL_COLORS[orb.n - 1] || '#888';

      tr.innerHTML =
        '<td><span class="shell-dot" style="background:' + shellColor + '"></span>' + label + '</td>' +
        '<td>' + orb.n + '</td>' +
        '<td>' + orb.l + '</td>' +
        '<td>' + mLabel + '</td>' +
        '<td>' + spinStr + '</td>' +
        '<td>' + energy.toFixed(2) + '</td>' +
        '<td>' + Zeff.toFixed(2) + '</td>';

      // Click to select orbital
      tr.addEventListener('click', function() {
        selectOrbital(orb.n, orb.l, orb.m);
      });

      tbody.appendChild(tr);
    });
  }

  /**
   * Select an orbital and emit event; click again to deselect (show all)
   */
  var _selectedKey = null;

  function selectOrbital(n, l, m) {
    var key = n + ',' + l + ',' + m;
    var rows = document.querySelectorAll('.electron-row');

    if (_selectedKey === key) {
      // Deselect: show all orbitals
      _selectedKey = null;
      rows.forEach(function(r) { r.classList.remove('selected'); });
      EventBus.emit('orbital:select', { n: null, l: null, m: null });
      return;
    }

    // Select this orbital
    _selectedKey = key;
    rows.forEach(function(r) { r.classList.remove('selected'); });
    var target = document.querySelector('.electron-row[data-n="' + n + '"][data-l="' + l + '"][data-m="' + m + '"]');
    if (target) target.classList.add('selected');

    EventBus.emit('orbital:select', { n, l, m, z: currentElement ? currentElement.z : 1 });
  }

  /**
   * Update detailed orbital information
   */
  function updateOrbitalDetail(data) {
    if (!currentElement) return;
    const { n, l, m } = data;
    const Z = currentElement.z;

    const summary = AtomicPhysics.getOrbitalSummary(Z, n, l, m);
    const fineStructure = SpinOrbitCoupling.getFineStructureInfo(Z, n, l);

    setTextContent('detail-orbital', summary.label);
    setTextContent('detail-energy', summary.energy_eV + ' eV');
    setTextContent('detail-zeff', summary.Zeff);
    setTextContent('detail-r-prob', summary.rMostProbable_pm + ' pm');
    setTextContent('detail-r-expect', summary.rExpectation_pm + ' pm');
    setTextContent('detail-nodes-radial', summary.radialNodes);
    setTextContent('detail-nodes-angular', summary.angularNodes);
    setTextContent('detail-velocity', summary.velocity_ms);
    setTextContent('detail-gamma', summary.gamma);

    // Fine structure
    if (fineStructure.hasCoupling) {
      setTextContent('detail-fine', fineStructure.splitting_meV.toFixed(3) + ' meV');
      setTextContent('detail-term-high', fineStructure.termHigh);
      setTextContent('detail-term-low', fineStructure.termLow);
    } else {
      setTextContent('detail-fine', 'N/A (l=0)');
      setTextContent('detail-term-high', '—');
      setTextContent('detail-term-low', '—');
    }
  }

  /**
   * Update nuclear properties section
   */
  function updateNuclearInfo(el) {
    if (!el) return;
    const A = el.protons + el.neutrons;
    const BE = AtomicPhysics.nuclearBindingEnergy(A, el.protons);
    const BEperA = AtomicPhysics.bindingEnergyPerNucleon(A, el.protons);

    setTextContent('nuclear-a', A);
    setTextContent('nuclear-be', BE.toFixed(2) + ' MeV');
    setTextContent('nuclear-be-a', BEperA.toFixed(3) + ' MeV');
  }

  /**
   * Helper: safely set text content
   */
  function setTextContent(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  return {
    init,
    updateElementInfo,
    updateElectronTable,
    selectOrbital,
  };
})();

if (typeof window !== 'undefined') {
  window.QuantumStatePanel = QuantumStatePanel;
}
