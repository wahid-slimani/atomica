/**
 * ═══════════════════════════════════════════════════
 * PHYSICAL CONSTANTS — Exact CODATA 2018 values
 * ═══════════════════════════════════════════════════
 * Reference: NIST CODATA Internationally recommended values
 * https://physics.nist.gov/cuu/Constants/
 */

const CONSTANTS = Object.freeze({
  // ── Fundamental Constants ──
  HBAR:           1.054571817e-34,    // ℏ  Reduced Planck constant (J·s)
  H_PLANCK:       6.62607015e-34,     // h  Planck constant (J·s)
  H_EV:           4.135667696e-15,    // h  in eV·s
  C:              2.99792458e8,        // c  Speed of light (m/s)
  E_CHARGE:       1.602176634e-19,    // e  Elementary charge (C)
  M_ELECTRON:     9.1093837015e-31,   // mₑ Electron mass (kg)
  M_PROTON:       1.67262192369e-27,  // mₚ Proton mass (kg)
  M_NEUTRON:      1.67492749804e-27,  // mₙ Neutron mass (kg)
  EPSILON_0:      8.8541878128e-12,   // ε₀ Vacuum permittivity (F/m)
  K_COULOMB:      8.9875517923e9,     // kₑ Coulomb constant (N·m²/C²)
  K_BOLTZMANN:    1.380649e-23,       // kB Boltzmann constant (J/K)
  MU_BOHR:        9.2740100783e-24,   // μB Bohr magneton (J/T)
  ALPHA:          7.2973525693e-3,    // α  Fine-structure constant
  R_INFINITY:     1.0973731568160e7,  // R∞ Rydberg constant (1/m)

  // ── Atomic Units ──
  BOHR_RADIUS:    5.29177210903e-11,  // a₀ Bohr radius (m)
  BOHR_RADIUS_PM: 52.9177210903,      // a₀ in picometers
  BOHR_RADIUS_A:  0.529177210903,     // a₀ in Ångströms
  HARTREE:        4.3597447222071e-18, // Eₕ Hartree energy (J)
  HARTREE_EV:     27.211386245988,    // Eₕ in eV
  RYDBERG_EV:     13.605693122994,    // Ry in eV (= Eₕ/2)

  // ── Standard Ground State Energy ──
  // E_n = -13.6 Z²/n² eV (hydrogen-like)
  E_HYDROGEN:     -13.605693122994,   // Ground state energy of H (eV)

  // ── Nuclear physics ──
  R0_NUCLEAR:     1.2e-15,            // r₀ Nuclear radius parameter (m)
  R0_NUCLEAR_FM:  1.2,                // r₀ in femtometers

  // ── Conversion Factors ──
  EV_TO_J:        1.602176634e-19,
  J_TO_EV:        6.241509074e18,
  EV_TO_NM:       1239.84198,         // λ(nm) = 1239.84198 / E(eV)
  NM_TO_EV:       1239.84198,
  AMU_TO_KG:      1.66053906660e-27,
  DEG_TO_RAD:     Math.PI / 180,
  RAD_TO_DEG:     180 / Math.PI,

  // ── Visualization Scaling ──
  // Scale atomic dimensions to Three.js scene units
  SCALE_RADIUS:   1.0,                // 1 a₀ = 1 scene unit
  BOHR_SCALE:     1.0,                // 1 a₀ = 1 scene unit (alias)
  NUCLEAR_SCALE:  0.15,               // Nuclear radius scaling
  MAX_R_FACTOR:   4.0,                // Max radius = MAX_R_FACTOR * n² * a₀/Z

  // ── Shell Colors (n → color hex) ──
  SHELL_COLORS: [
    '#00e5ff',       // n=1: Cyan     (index 0)
    '#aa66ff',       // n=2: Violet
    '#ff4488',       // n=3: Magenta
    '#ffaa00',       // n=4: Amber
    '#44ff88',       // n=5: Green
    '#ff6644',       // n=6: Orange
    '#ff44aa',       // n=7: Pink
  ],

  // ── Orbital Names ──
  ORBITAL_LETTERS: ['s', 'p', 'd', 'f', 'g', 'h', 'i'],

  // ── Quality Presets ──
  QUALITY: {
    low:    { particles: 20000,  bloomStrength: 0.4, pointSize: 3.0, nucleonDetail: 8  },
    medium: { particles: 100000, bloomStrength: 0.8, pointSize: 2.5, nucleonDetail: 16 },
    high:   { particles: 250000, bloomStrength: 1.0, pointSize: 2.0, nucleonDetail: 24 },
    ultra:  { particles: 500000, bloomStrength: 1.2, pointSize: 1.5, nucleonDetail: 32 },
  },

  // ── Default Settings ──
  DEFAULTS: {
    element:        1,        // Hydrogen
    quality:        'medium',
    particleDensity: 100000,
    cloudOpacity:   0.7,
    pointSize:      2.5,
    showNucleus:    true,
    autoRotate:     true,
    vizMode:        'cloud',
    language:       'en',
    excitationLevel: 0,
  }
});

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.CONSTANTS = CONSTANTS;
}
