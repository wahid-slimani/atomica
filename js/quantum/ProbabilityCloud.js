/**
 * ═══════════════════════════════════════════════════
 * PROBABILITY CLOUD — Monte Carlo Point Cloud Generation
 * ═══════════════════════════════════════════════════
 *
 * Generates 3D point clouds representing |ψ|² probability density.
 * Uses acceptance-rejection Monte Carlo sampling in spherical coordinates.
 *
 * Algorithm:
 * 1. Sample random (r, θ, φ) with r weighted by r² volume element
 * 2. Compute ψ(r, θ, φ) = R_nl(r) × Y_lm(θ, φ)
 * 3. Accept point with probability |ψ|² / |ψ|²_max
 * 4. Convert accepted points to Cartesian (x, y, z)
 */

const ProbabilityCloud = (function() {
  'use strict';

  const a0 = CONSTANTS.BOHR_RADIUS_PM;
  const PI = Math.PI;
  const TWO_PI = 2 * PI;

  /**
   * Generate point cloud for a single orbital (n, l, m)
   *
   * @param {number} n - Principal quantum number
   * @param {number} l - Azimuthal quantum number
   * @param {number} m - Magnetic quantum number
   * @param {number} Z - Effective nuclear charge
   * @param {number} numPoints - Desired number of accepted points
   * @returns {Object} { positions: Float32Array, densities: Float32Array, count: number }
   */
  function generateOrbitalCloud(n, l, m, Z, numPoints) {
    Z = Z || 1;
    numPoints = numPoints || 50000;

    // Get orbital extent and max density for normalization
    const maxR_a0 = RadialFunctions.maxExtent(n, l, Z);
    const maxR_pm = maxR_a0 * a0;

    // Maximum probability density for acceptance-rejection
    const maxDensity = WavefunctionSolver.maxProbabilityDensity(n, l, m, Z);

    if (maxDensity === 0 || maxR_pm === 0) {
      return { positions: new Float32Array(0), densities: new Float32Array(0), count: 0 };
    }

    // Pre-allocate output arrays (3 components per point + 1 density + 1 phase)
    const positions = new Float32Array(numPoints * 3);
    const densities = new Float32Array(numPoints);
    const phases = new Float32Array(numPoints); // sign of ψ: +1 or -1

    let accepted = 0;
    let attempts = 0;
    const maxAttempts = numPoints * 50; // Safety limit

    while (accepted < numPoints && attempts < maxAttempts) {
      attempts++;

      // ── Sample radius with r² weighting ──
      // Use inverse transform: r = maxR × u^(1/3) for uniform volume sampling
      const u = Math.random();
      const r_pm = maxR_pm * Math.cbrt(u);

      // ── Sample angles uniformly on sphere ──
      const cosTheta = 2 * Math.random() - 1; // cos(θ) ∈ [-1, 1]
      const theta = Math.acos(cosTheta);
      const phi = TWO_PI * Math.random();

      // ── Compute probability density ──
      const Rnl = RadialFunctions.R(n, l, r_pm, Z);
      const Ylm = SphericalHarmonics.Y(l, m, theta, phi);
      const psi = Rnl * Ylm; // ψ (signed wavefunction)
      const psi2 = psi * psi; // |ψ|²

      // ── Acceptance-rejection step ──
      // The volume element r² sin(θ) is implicitly handled by
      // our uniform spherical sampling
      const acceptProb = psi2 / maxDensity;

      if (Math.random() < acceptProb) {
        // Convert spherical (r, θ, φ) → Cartesian (x, y, z) in scene units (a₀)
        const r_scene = r_pm / a0; // Convert pm to a₀ units
        const sinTheta = Math.sin(theta);

        const idx = accepted * 3;
        positions[idx]     = r_scene * sinTheta * Math.cos(phi); // x
        positions[idx + 1] = r_scene * sinTheta * Math.sin(phi); // y (up in scene)
        positions[idx + 2] = r_scene * cosTheta;                 // z

        densities[accepted] = psi2;
        phases[accepted] = psi >= 0 ? 1.0 : -1.0; // Store sign of ψ
        accepted++;
      }
    }

    // Trim arrays to actual accepted count
    return {
      positions: positions.subarray(0, accepted * 3),
      densities: densities.subarray(0, accepted),
      phases: phases.subarray(0, accepted),
      count: accepted,
    };
  }

  /**
   * Generate cloud for all electrons of an element
   *
   * @param {Object} element - Element from ELEMENTS array
   * @param {number} pointsPerElectron - Points per electron orbital
   * @param {number} excitationLevel - 0=ground, 1=first excited, etc.
   * @returns {Array} Array of cloud objects per unique orbital
   */
  function generateAtomCloud(element, pointsPerElectron, excitationLevel) {
    if (!element) return [];

    pointsPerElectron = pointsPerElectron || 10000;
    excitationLevel = excitationLevel || 0;

    console.log('[ProbabilityCloud] Generating cloud for', element.symbol, 'Z=' + element.z, 
                'excitation=' + excitationLevel, 'points=' + pointsPerElectron);

    // Get unique orbitals with electron counts
    const orbitals = QuantumNumbers.getOccupiedOrbitals(element);

    const clouds = [];

    // Find the highest n value (outermost shell) for excitation
    let maxN = 0;
    for (const orbital of orbitals) {
      if (orbital.n > maxN) maxN = orbital.n;
    }

    for (let i = 0; i < orbitals.length; i++) {
      const orbital = orbitals[i];
      let { n, l, count } = orbital;

      // Apply excitation: bump outermost shell electrons to higher n
      // Only apply to the highest n orbital
      if (excitationLevel > 0 && n === maxN) {
        // For ionization (level 3), reduce electron count
        if (excitationLevel === 3) {
          console.log('[ProbabilityCloud] Ionizing:', orbital.label, 'removing 1 electron');
          count = Math.max(0, count - 1); // Remove one electron
          if (count === 0) continue; // Skip this orbital if no electrons left
        } else {
          // For excitation (level 1 or 2), promote to higher n
          const newN = n + excitationLevel;
          const labels = ['s', 'p', 'd', 'f', 'g', 'h', 'i'];
          console.log('[ProbabilityCloud] Exciting:', orbital.label, '→', newN + labels[l]);
          n = newN;
          if (n > 10) n = 10; // Cap at reasonable orbital
        }
      }

      // Effective nuclear charge (Slater's rules)
      const Zeff = ELEMENTS.getZeff(element.z, n, l);

      // Scale points by electron count in this orbital
      const numPts = Math.floor(pointsPerElectron * count);

      // For each m value in this subshell, distribute points
      const mValues = [];
      for (let m = -l; m <= l; m++) mValues.push(m);

      // Count electrons per m,s combination
      const electronsPerM = {};
      for (const e of element.electrons) {
        if (e.n === orbital.n && e.l === orbital.l) {
          const key = e.m;
          electronsPerM[key] = (electronsPerM[key] || 0) + 1;
        }
      }

      for (const m of mValues) {
        const mCount = electronsPerM[m] || 0;
        if (mCount === 0) continue;

        const ptsForThisM = Math.floor(numPts * mCount / count);
        const cloud = generateOrbitalCloud(n, l, m, Zeff, ptsForThisM);

        if (cloud.count > 0) {
          clouds.push({
            n, l, m,
            Zeff,
            electronCount: mCount,
            label: QuantumNumbers.orbitalLabel(n, l),
            shellColor: CONSTANTS.SHELL_COLORS[Math.min(n - 1, 6)] || '#ffffff',
            ...cloud,
          });
        }
      }
    }

    return clouds;
  }

  /**
   * Regenerate cloud with different point count (for LOD)
   *
   * @param {Array} orbitals - Previously computed orbital metadata
   * @param {number} totalPoints - New total point count
   * @returns {Array} New cloud array
   */
  function regenerateWithLOD(element, totalPoints) {
    if (!element) return [];
    const pointsPerElectron = Math.floor(totalPoints / element.totalElectrons);
    return generateAtomCloud(element, pointsPerElectron);
  }

  // ── Public API ──
  return {
    generateOrbitalCloud,
    generateAtomCloud,
    regenerateWithLOD,
  };
})();

if (typeof window !== 'undefined') {
  window.ProbabilityCloud = ProbabilityCloud;
}
