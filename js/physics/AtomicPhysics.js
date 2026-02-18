/**
 * ═══════════════════════════════════════════════════
 * ATOMIC PHYSICS — Physical Properties & Calculations
 * ═══════════════════════════════════════════════════
 *
 * Computes real atomic physics quantities:
 *   - Ionization energies
 *   - Orbital energies with Zeff (Slater's rules)
 *   - Atomic radii estimates
 *   - Electron velocity (Bohr model + relativistic)
 *   - Nuclear binding energy (semi-empirical mass formula)
 *   - Magnetic moment
 */

const AtomicPhysics = (function() {
  'use strict';

  const C = CONSTANTS;

  /**
   * Effective nuclear charge using Slater's rules
   * (Delegated to ELEMENTS.getZeff for consistency)
   *
   * @param {number} Z - Atomic number
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @returns {number} Zeff
   */
  function effectiveZ(Z, n, l) {
    return ELEMENTS.getZeff(Z, n, l);
  }

  /**
   * Hydrogen-like orbital energy
   * E_n = -13.6 × Z_eff² / n²  [eV]
   */
  function orbitalEnergy(Z, n, l) {
    const Zeff = effectiveZ(Z, n, l);
    return -C.RYDBERG_EV * Zeff * Zeff / (n * n);
  }

  /**
   * Orbital binding energy (approximate, negative = bound)
   * Same as orbitalEnergy for hydrogen-like atoms.
   */
  function bindingEnergy(Z, n, l) {
    return orbitalEnergy(Z, n, l);
  }

  /**
   * First ionization energy approximation
   * Uses energy of the outermost electron
   */
  function ionizationEnergy(element) {
    // Use experimental value if available
    if (element.ionE) return element.ionE;

    // Approximate: energy of outermost electron
    const electrons = element.electrons;
    if (!electrons || electrons.length === 0) return 0;
    const outermost = electrons[electrons.length - 1];
    return -orbitalEnergy(element.z, outermost.n, outermost.l);
  }

  /**
   * Electron velocity in Bohr orbit n (non-relativistic)
   * v_n = α × c / n  for hydrogen
   * v_n ≈ α × c × Z_eff / n  in general
   *
   * @returns {number} velocity in m/s
   */
  function electronVelocity(Z, n, l) {
    const Zeff = effectiveZ(Z, n, l);
    return C.ALPHA * C.C * Zeff / n;
  }

  /**
   * Relativistic factor γ for an electron in orbit (n, l)
   */
  function relativisticGamma(Z, n, l) {
    const v = electronVelocity(Z, n, l);
    const beta = v / C.C;
    return 1 / Math.sqrt(1 - beta * beta);
  }

  /**
   * Orbital period (classical, Bohr model)
   * T_n = 2π × n × a₀ / (Z_eff × α × c)
   */
  function orbitalPeriod(Z, n, l) {
    const Zeff = effectiveZ(Z, n, l);
    if (Zeff === 0) return Infinity;
    return 2 * Math.PI * n * C.BOHR_RADIUS / (Zeff * C.ALPHA * C.C);
  }

  /**
   * Most probable radius for orbital (n, l)
   * r_mp ≈ a₀ × n² / Z_eff  (for s-orbitals)
   *
   * Uses RadialFunctions for exact value.
   */
  function mostProbableRadius(Z, n, l) {
    const Zeff = effectiveZ(Z, n, l);
    return RadialFunctions.mostProbableRadius(n, l, Zeff);
  }

  /**
   * Expectation value of r: <r> = a₀/(2Z_eff) × [3n² - l(l+1)]
   */
  function expectationR(Z, n, l) {
    const Zeff = effectiveZ(Z, n, l);
    if (Zeff === 0) return Infinity;
    return (C.BOHR_RADIUS / (2 * Zeff)) * (3 * n * n - l * (l + 1));
  }

  /**
   * Nuclear binding energy using semi-empirical mass formula (Bethe–Weizsäcker)
   *
   * B(A,Z) = a_V×A - a_S×A^(2/3) - a_C×Z(Z-1)/A^(1/3) - a_A×(A-2Z)²/A + δ(A,Z)
   *
   * @param {number} A - Mass number
   * @param {number} Z - Atomic number
   * @returns {number} Binding energy in MeV
   */
  function nuclearBindingEnergy(A, Z) {
    if (A <= 0) return 0;
    const N = A - Z;

    // Coefficients (MeV)
    const aV = 15.56;   // Volume
    const aS = 17.23;   // Surface
    const aC = 0.697;   // Coulomb
    const aA = 23.285;  // Asymmetry
    const aP = 12.0;    // Pairing

    // Pairing term
    let delta = 0;
    if (Z % 2 === 0 && N % 2 === 0) delta = aP / Math.sqrt(A);
    else if (Z % 2 !== 0 && N % 2 !== 0) delta = -aP / Math.sqrt(A);

    const B = aV * A
            - aS * Math.pow(A, 2/3)
            - aC * Z * (Z - 1) / Math.pow(A, 1/3)
            - aA * Math.pow(A - 2 * Z, 2) / A
            + delta;

    return Math.max(B, 0);
  }

  /**
   * Binding energy per nucleon
   * @returns {number} B/A in MeV
   */
  function bindingEnergyPerNucleon(A, Z) {
    if (A <= 0) return 0;
    return nuclearBindingEnergy(A, Z) / A;
  }

  /**
   * Magnetic moment of electron in orbital (n, l, m_l)
   * μ = -g_L × μ_B × √(l(l+1))   (orbital contribution)
   * where g_L = 1 (orbital g-factor)
   *
   * @returns {number} In units of Bohr magnetons
   */
  function orbitalMagneticMoment(l) {
    return Math.sqrt(l * (l + 1));   // in μ_B
  }

  /**
   * Total angular momentum quantum number j
   * j = l + s  or  j = |l - s|  (s = ½)
   */
  function totalJ(l, s) {
    s = (s !== undefined) ? Math.abs(s) : 0.5;
    return [Math.abs(l - s), l + s];
  }

  /**
   * Get comprehensive orbital info for UI display
   */
  function getOrbitalSummary(Z, n, l, m) {
    const Zeff = effectiveZ(Z, n, l);
    const energy = orbitalEnergy(Z, n, l);
    const rMostProb = mostProbableRadius(Z, n, l);
    const rExpect = expectationR(Z, n, l);
    const v = electronVelocity(Z, n, l);
    const gamma = relativisticGamma(Z, n, l);
    const period = orbitalPeriod(Z, n, l);
    const nodesRadial = n - l - 1;
    const nodesAngular = l;
    const label = QuantumNumbers.orbitalLabel(n, l);

    return {
      label,
      n, l, m,
      Zeff: +Zeff.toFixed(3),
      energy_eV: +energy.toFixed(4),
      rMostProbable_pm: +(rMostProb * 1e12).toFixed(1),
      rExpectation_pm: +(rExpect * 1e12).toFixed(1),
      velocity_ms: +v.toExponential(3),
      gamma: +gamma.toFixed(6),
      period_s: +period.toExponential(3),
      radialNodes: nodesRadial,
      angularNodes: nodesAngular,
      totalNodes: nodesRadial + nodesAngular,
      jValues: totalJ(l, 0.5),
      magneticMoment_muB: +orbitalMagneticMoment(l).toFixed(3),
    };
  }

  return {
    effectiveZ,
    orbitalEnergy,
    bindingEnergy,
    ionizationEnergy,
    electronVelocity,
    relativisticGamma,
    orbitalPeriod,
    mostProbableRadius,
    expectationR,
    nuclearBindingEnergy,
    bindingEnergyPerNucleon,
    orbitalMagneticMoment,
    totalJ,
    getOrbitalSummary,
  };
})();

if (typeof window !== 'undefined') {
  window.AtomicPhysics = AtomicPhysics;
}
