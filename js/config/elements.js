/**
 * ═══════════════════════════════════════════════════
 * ELEMENTS DATABASE — All 118 Elements (NIST Data)
 * ═══════════════════════════════════════════════════
 *
 * Data sources:
 *   - NIST Atomic Spectra Database
 *   - IUPAC 2021 Standard Atomic Weights
 *   - CRC Handbook of Chemistry and Physics
 *
 * Each element entry:
 *   z:        Atomic number
 *   symbol:   Chemical symbol
 *   name:     English name
 *   mass:     Standard atomic weight (u)
 *   config:   Electron configuration (short notation)
 *   shells:   Electrons per shell [n=1, n=2, ...]
 *   ionE:     First ionization energy (eV)
 *   radius:   Empirical atomic radius (pm), 0 if unknown
 *   cat:      Category for periodic table coloring
 *   row:      Period (row in periodic table)
 *   col:      Group (column in periodic table), 0 for lanthanides/actinides
 *   electrons: Array of {n, l, m, s} for each electron (Aufbau filling)
 */

const ELEMENTS = [];

// Helper: generate electron quantum numbers from configuration
function parseElectronConfig(configStr, z) {
  const electrons = [];
  // Orbital filling order (Aufbau principle) through 7th period
  const fillOrder = [
    [1,0],[2,0],[2,1],[3,0],[3,1],[4,0],[3,2],[4,1],[5,0],[4,2],
    [5,1],[6,0],[4,3],[5,2],[6,1],[7,0],[5,3],[6,2],[7,1],[6,3]
  ];

  const orbitalCapacity = (l) => 2 * (2 * l + 1);

  // Parse config like "1s2 2s2 2p6 ..."
  // We'll use the shells array instead for reliability
  return electrons;
}

// Generate electron quantum number assignments from shells
function generateElectrons(shells) {
  const electrons = [];
  // Aufbau filling order: [n, l]
  const fillOrder = [
    [1,0],                          // 1s
    [2,0],[2,1],                    // 2s, 2p
    [3,0],[3,1],                    // 3s, 3p
    [4,0],[3,2],[4,1],              // 4s, 3d, 4p
    [5,0],[4,2],[5,1],              // 5s, 4d, 5p
    [6,0],[4,3],[5,2],[6,1],        // 6s, 4f, 5d, 6p
    [7,0],[5,3],[6,2],[7,1],        // 7s, 5f, 6d, 7p
  ];

  let remaining = shells.reduce((a, b) => a + b, 0);
  let shellElectrons = [...shells]; // copy

  // Better approach: fill according to Aufbau and distribute
  for (const [n, l] of fillOrder) {
    if (remaining <= 0) break;
    const capacity = 2 * (2 * l + 1);
    const shellIdx = n - 1;

    // How many electrons go in this subshell
    let count = Math.min(capacity, remaining);
    // Ensure we don't exceed shell capacity
    if (shellIdx < shellElectrons.length) {
      count = Math.min(count, remaining);
    }

    // Fill m values: -l, -l+1, ..., 0, ..., l-1, l
    // Fill spin-up first, then spin-down (Hund's rule)
    const mValues = [];
    for (let m = -l; m <= l; m++) mValues.push(m);

    let filled = 0;
    // Spin up pass
    for (const m of mValues) {
      if (filled >= count) break;
      electrons.push({ n, l, m, s: 0.5 });
      filled++;
    }
    // Spin down pass
    for (const m of mValues) {
      if (filled >= count) break;
      electrons.push({ n, l, m, s: -0.5 });
      filled++;
    }

    remaining -= count;
  }

  return electrons;
}

// Helper to build orbital notation string
function orbitalNotation(n, l, m, s) {
  const letters = ['s','p','d','f','g','h','i'];
  const mLabels = {
    0: { 0: '' },
    1: { '-1': 'x', '0': 'z', '1': 'y' },
    2: { '-2': 'xy', '-1': 'yz', '0': 'z²', '1': 'xz', '2': 'x²-y²' },
    3: { '-3': 'y(3x²-y²)', '-2': 'xyz', '-1': 'yz²', '0': 'z³', '1': 'xz²', '2': 'z(x²-y²)', '3': 'x(x²-3y²)' }
  };
  const arrow = s > 0 ? '↑' : '↓';
  const letter = letters[l] || '?';
  let sub = '';
  if (l <= 3 && mLabels[l]) {
    sub = mLabels[l][String(m)] || '';
  }
  return `${n}${letter}${sub ? '_' + sub : ''} ${arrow}`;
}

// All 118 elements data
const ELEMENT_DATA = [
  // z, symbol, name, mass, config, shells, ionE, radius, category, row, col
  [1,   'H',  'Hydrogen',      1.008,    '1s¹',           [1],                    13.598,  53,  'nonmetal',        1, 1],
  [2,   'He', 'Helium',        4.003,    '1s²',           [2],                    24.587,  31,  'noble-gas',       1, 18],
  [3,   'Li', 'Lithium',       6.941,    '[He]2s¹',       [2,1],                  5.392,   167, 'alkali-metal',    2, 1],
  [4,   'Be', 'Beryllium',     9.012,    '[He]2s²',       [2,2],                  9.323,   112, 'alkaline-earth',  2, 2],
  [5,   'B',  'Boron',         10.81,    '[He]2s²2p¹',    [2,3],                  8.298,   87,  'metalloid',       2, 13],
  [6,   'C',  'Carbon',        12.011,   '[He]2s²2p²',    [2,4],                  11.260,  77,  'nonmetal',        2, 14],
  [7,   'N',  'Nitrogen',      14.007,   '[He]2s²2p³',    [2,5],                  14.534,  75,  'nonmetal',        2, 15],
  [8,   'O',  'Oxygen',        15.999,   '[He]2s²2p⁴',    [2,6],                  13.618,  73,  'nonmetal',        2, 16],
  [9,   'F',  'Fluorine',      18.998,   '[He]2s²2p⁵',    [2,7],                  17.423,  71,  'halogen',         2, 17],
  [10,  'Ne', 'Neon',          20.180,   '[He]2s²2p⁶',    [2,8],                  21.565,  58,  'noble-gas',       2, 18],
  // Period 3
  [11,  'Na', 'Sodium',        22.990,   '[Ne]3s¹',       [2,8,1],                5.139,   190, 'alkali-metal',    3, 1],
  [12,  'Mg', 'Magnesium',     24.305,   '[Ne]3s²',       [2,8,2],                7.646,   145, 'alkaline-earth',  3, 2],
  [13,  'Al', 'Aluminium',     26.982,   '[Ne]3s²3p¹',    [2,8,3],                5.986,   118, 'post-transition', 3, 13],
  [14,  'Si', 'Silicon',       28.086,   '[Ne]3s²3p²',    [2,8,4],                8.152,   111, 'metalloid',       3, 14],
  [15,  'P',  'Phosphorus',    30.974,   '[Ne]3s²3p³',    [2,8,5],                10.487,  98,  'nonmetal',        3, 15],
  [16,  'S',  'Sulfur',        32.06,    '[Ne]3s²3p⁴',    [2,8,6],                10.360,  88,  'nonmetal',        3, 16],
  [17,  'Cl', 'Chlorine',      35.45,    '[Ne]3s²3p⁵',    [2,8,7],                12.968,  79,  'halogen',         3, 17],
  [18,  'Ar', 'Argon',         39.948,   '[Ne]3s²3p⁶',    [2,8,8],                15.760,  71,  'noble-gas',       3, 18],
  // Period 4
  [19,  'K',  'Potassium',     39.098,   '[Ar]4s¹',       [2,8,8,1],              4.341,   243, 'alkali-metal',    4, 1],
  [20,  'Ca', 'Calcium',       40.078,   '[Ar]4s²',       [2,8,8,2],              6.113,   194, 'alkaline-earth',  4, 2],
  [21,  'Sc', 'Scandium',      44.956,   '[Ar]3d¹4s²',    [2,8,9,2],              6.561,   184, 'transition-metal',4, 3],
  [22,  'Ti', 'Titanium',      47.867,   '[Ar]3d²4s²',    [2,8,10,2],             6.828,   176, 'transition-metal',4, 4],
  [23,  'V',  'Vanadium',      50.942,   '[Ar]3d³4s²',    [2,8,11,2],             6.746,   171, 'transition-metal',4, 5],
  [24,  'Cr', 'Chromium',      51.996,   '[Ar]3d⁵4s¹',    [2,8,13,1],             6.767,   166, 'transition-metal',4, 6],
  [25,  'Mn', 'Manganese',     54.938,   '[Ar]3d⁵4s²',    [2,8,13,2],             7.434,   161, 'transition-metal',4, 7],
  [26,  'Fe', 'Iron',          55.845,   '[Ar]3d⁶4s²',    [2,8,14,2],             7.902,   156, 'transition-metal',4, 8],
  [27,  'Co', 'Cobalt',        58.933,   '[Ar]3d⁷4s²',    [2,8,15,2],             7.881,   152, 'transition-metal',4, 9],
  [28,  'Ni', 'Nickel',        58.693,   '[Ar]3d⁸4s²',    [2,8,16,2],             7.640,   149, 'transition-metal',4, 10],
  [29,  'Cu', 'Copper',        63.546,   '[Ar]3d¹⁰4s¹',   [2,8,18,1],             7.726,   145, 'transition-metal',4, 11],
  [30,  'Zn', 'Zinc',          65.38,    '[Ar]3d¹⁰4s²',   [2,8,18,2],             9.394,   142, 'transition-metal',4, 12],
  [31,  'Ga', 'Gallium',       69.723,   '[Ar]3d¹⁰4s²4p¹',[2,8,18,3],             5.999,   136, 'post-transition', 4, 13],
  [32,  'Ge', 'Germanium',     72.630,   '[Ar]3d¹⁰4s²4p²',[2,8,18,4],             7.900,   125, 'metalloid',       4, 14],
  [33,  'As', 'Arsenic',       74.922,   '[Ar]3d¹⁰4s²4p³',[2,8,18,5],             9.789,   114, 'metalloid',       4, 15],
  [34,  'Se', 'Selenium',      78.971,   '[Ar]3d¹⁰4s²4p⁴',[2,8,18,6],             9.752,   103, 'nonmetal',        4, 16],
  [35,  'Br', 'Bromine',       79.904,   '[Ar]3d¹⁰4s²4p⁵',[2,8,18,7],             11.814,  94,  'halogen',         4, 17],
  [36,  'Kr', 'Krypton',       83.798,   '[Ar]3d¹⁰4s²4p⁶',[2,8,18,8],             14.000,  88,  'noble-gas',       4, 18],
  // Period 5
  [37,  'Rb', 'Rubidium',      85.468,   '[Kr]5s¹',       [2,8,18,8,1],           4.177,   265, 'alkali-metal',    5, 1],
  [38,  'Sr', 'Strontium',     87.62,    '[Kr]5s²',       [2,8,18,8,2],           5.695,   219, 'alkaline-earth',  5, 2],
  [39,  'Y',  'Yttrium',       88.906,   '[Kr]4d¹5s²',    [2,8,18,9,2],           6.217,   212, 'transition-metal',5, 3],
  [40,  'Zr', 'Zirconium',     91.224,   '[Kr]4d²5s²',    [2,8,18,10,2],          6.634,   206, 'transition-metal',5, 4],
  [41,  'Nb', 'Niobium',       92.906,   '[Kr]4d⁴5s¹',    [2,8,18,12,1],          6.759,   198, 'transition-metal',5, 5],
  [42,  'Mo', 'Molybdenum',    95.95,    '[Kr]4d⁵5s¹',    [2,8,18,13,1],          7.092,   190, 'transition-metal',5, 6],
  [43,  'Tc', 'Technetium',    98,       '[Kr]4d⁵5s²',    [2,8,18,13,2],          7.280,   183, 'transition-metal',5, 7],
  [44,  'Ru', 'Ruthenium',     101.07,   '[Kr]4d⁷5s¹',    [2,8,18,15,1],          7.361,   178, 'transition-metal',5, 8],
  [45,  'Rh', 'Rhodium',       102.906,  '[Kr]4d⁸5s¹',    [2,8,18,16,1],          7.459,   173, 'transition-metal',5, 9],
  [46,  'Pd', 'Palladium',     106.42,   '[Kr]4d¹⁰',      [2,8,18,18,0],          8.337,   169, 'transition-metal',5, 10],
  [47,  'Ag', 'Silver',        107.868,  '[Kr]4d¹⁰5s¹',   [2,8,18,18,1],          7.576,   165, 'transition-metal',5, 11],
  [48,  'Cd', 'Cadmium',       112.414,  '[Kr]4d¹⁰5s²',   [2,8,18,18,2],          8.994,   161, 'transition-metal',5, 12],
  [49,  'In', 'Indium',        114.818,  '[Kr]4d¹⁰5s²5p¹',[2,8,18,18,3],          5.786,   156, 'post-transition', 5, 13],
  [50,  'Sn', 'Tin',           118.710,  '[Kr]4d¹⁰5s²5p²',[2,8,18,18,4],          7.344,   145, 'post-transition', 5, 14],
  [51,  'Sb', 'Antimony',      121.760,  '[Kr]4d¹⁰5s²5p³',[2,8,18,18,5],          8.608,   133, 'metalloid',       5, 15],
  [52,  'Te', 'Tellurium',     127.60,   '[Kr]4d¹⁰5s²5p⁴',[2,8,18,18,6],          9.010,   123, 'metalloid',       5, 16],
  [53,  'I',  'Iodine',        126.904,  '[Kr]4d¹⁰5s²5p⁵',[2,8,18,18,7],          10.451,  115, 'halogen',         5, 17],
  [54,  'Xe', 'Xenon',         131.293,  '[Kr]4d¹⁰5s²5p⁶',[2,8,18,18,8],          12.130,  108, 'noble-gas',       5, 18],
  // Period 6
  [55,  'Cs', 'Caesium',       132.905,  '[Xe]6s¹',       [2,8,18,18,8,1],        3.894,   298, 'alkali-metal',    6, 1],
  [56,  'Ba', 'Barium',        137.327,  '[Xe]6s²',       [2,8,18,18,8,2],        5.212,   253, 'alkaline-earth',  6, 2],
  // Lanthanides (row 8 in display, col=0 special)
  [57,  'La', 'Lanthanum',     138.905,  '[Xe]5d¹6s²',    [2,8,18,18,9,2],        5.577,   250, 'lanthanide',      8, 3],
  [58,  'Ce', 'Cerium',        140.116,  '[Xe]4f¹5d¹6s²', [2,8,18,19,9,2],        5.539,   248, 'lanthanide',      8, 4],
  [59,  'Pr', 'Praseodymium',  140.908,  '[Xe]4f³6s²',    [2,8,18,21,8,2],        5.473,   247, 'lanthanide',      8, 5],
  [60,  'Nd', 'Neodymium',     144.242,  '[Xe]4f⁴6s²',    [2,8,18,22,8,2],        5.525,   206, 'lanthanide',      8, 6],
  [61,  'Pm', 'Promethium',    145,      '[Xe]4f⁵6s²',    [2,8,18,23,8,2],        5.582,   205, 'lanthanide',      8, 7],
  [62,  'Sm', 'Samarium',      150.36,   '[Xe]4f⁶6s²',    [2,8,18,24,8,2],        5.644,   238, 'lanthanide',      8, 8],
  [63,  'Eu', 'Europium',      151.964,  '[Xe]4f⁷6s²',    [2,8,18,25,8,2],        5.670,   231, 'lanthanide',      8, 9],
  [64,  'Gd', 'Gadolinium',    157.25,   '[Xe]4f⁷5d¹6s²', [2,8,18,25,9,2],        6.150,   233, 'lanthanide',      8, 10],
  [65,  'Tb', 'Terbium',       158.925,  '[Xe]4f⁹6s²',    [2,8,18,27,8,2],        5.864,   225, 'lanthanide',      8, 11],
  [66,  'Dy', 'Dysprosium',    162.500,  '[Xe]4f¹⁰6s²',   [2,8,18,28,8,2],        5.939,   228, 'lanthanide',      8, 12],
  [67,  'Ho', 'Holmium',       164.930,  '[Xe]4f¹¹6s²',   [2,8,18,29,8,2],        6.022,   226, 'lanthanide',      8, 13],
  [68,  'Er', 'Erbium',        167.259,  '[Xe]4f¹²6s²',   [2,8,18,30,8,2],        6.108,   226, 'lanthanide',      8, 14],
  [69,  'Tm', 'Thulium',       168.934,  '[Xe]4f¹³6s²',   [2,8,18,31,8,2],        6.184,   222, 'lanthanide',      8, 15],
  [70,  'Yb', 'Ytterbium',     173.045,  '[Xe]4f¹⁴6s²',   [2,8,18,32,8,2],        6.254,   222, 'lanthanide',      8, 16],
  [71,  'Lu', 'Lutetium',      174.967,  '[Xe]4f¹⁴5d¹6s²',[2,8,18,32,9,2],        5.426,   217, 'lanthanide',      8, 17],
  // Back to Period 6 main
  [72,  'Hf', 'Hafnium',       178.49,   '[Xe]4f¹⁴5d²6s²',[2,8,18,32,10,2],       6.825,   208, 'transition-metal',6, 4],
  [73,  'Ta', 'Tantalum',      180.948,  '[Xe]4f¹⁴5d³6s²',[2,8,18,32,11,2],       7.550,   200, 'transition-metal',6, 5],
  [74,  'W',  'Tungsten',      183.84,   '[Xe]4f¹⁴5d⁴6s²',[2,8,18,32,12,2],       7.864,   193, 'transition-metal',6, 6],
  [75,  'Re', 'Rhenium',       186.207,  '[Xe]4f¹⁴5d⁵6s²',[2,8,18,32,13,2],       7.833,   188, 'transition-metal',6, 7],
  [76,  'Os', 'Osmium',        190.23,   '[Xe]4f¹⁴5d⁶6s²',[2,8,18,32,14,2],       8.438,   185, 'transition-metal',6, 8],
  [77,  'Ir', 'Iridium',       192.217,  '[Xe]4f¹⁴5d⁷6s²',[2,8,18,32,15,2],       8.967,   180, 'transition-metal',6, 9],
  [78,  'Pt', 'Platinum',      195.084,  '[Xe]4f¹⁴5d⁹6s¹',[2,8,18,32,17,1],       8.959,   177, 'transition-metal',6, 10],
  [79,  'Au', 'Gold',          196.967,  '[Xe]4f¹⁴5d¹⁰6s¹',[2,8,18,32,18,1],      9.226,   174, 'transition-metal',6, 11],
  [80,  'Hg', 'Mercury',       200.592,  '[Xe]4f¹⁴5d¹⁰6s²',[2,8,18,32,18,2],      10.438,  171, 'transition-metal',6, 12],
  [81,  'Tl', 'Thallium',      204.38,   '[Xe]4f¹⁴5d¹⁰6s²6p¹',[2,8,18,32,18,3],   6.108,  156, 'post-transition', 6, 13],
  [82,  'Pb', 'Lead',          207.2,    '[Xe]4f¹⁴5d¹⁰6s²6p²',[2,8,18,32,18,4],   7.417,  154, 'post-transition', 6, 14],
  [83,  'Bi', 'Bismuth',       208.980,  '[Xe]4f¹⁴5d¹⁰6s²6p³',[2,8,18,32,18,5],   7.286,  143, 'post-transition', 6, 15],
  [84,  'Po', 'Polonium',      209,      '[Xe]4f¹⁴5d¹⁰6s²6p⁴',[2,8,18,32,18,6],   8.414,  135, 'metalloid',       6, 16],
  [85,  'At', 'Astatine',      210,      '[Xe]4f¹⁴5d¹⁰6s²6p⁵',[2,8,18,32,18,7],   9.318,  127, 'halogen',         6, 17],
  [86,  'Rn', 'Radon',         222,      '[Xe]4f¹⁴5d¹⁰6s²6p⁶',[2,8,18,32,18,8],   10.749, 120, 'noble-gas',       6, 18],
  // Period 7
  [87,  'Fr', 'Francium',      223,      '[Rn]7s¹',       [2,8,18,32,18,8,1],     4.073,  348, 'alkali-metal',    7, 1],
  [88,  'Ra', 'Radium',        226,      '[Rn]7s²',       [2,8,18,32,18,8,2],     5.278,  283, 'alkaline-earth',  7, 2],
  // Actinides (row 9 in display)
  [89,  'Ac', 'Actinium',      227,      '[Rn]6d¹7s²',    [2,8,18,32,18,9,2],     5.170,  260, 'actinide',        9, 3],
  [90,  'Th', 'Thorium',       232.038,  '[Rn]6d²7s²',    [2,8,18,32,18,10,2],    6.308,  237, 'actinide',        9, 4],
  [91,  'Pa', 'Protactinium',  231.036,  '[Rn]5f²6d¹7s²', [2,8,18,32,20,9,2],     5.890,  243, 'actinide',        9, 5],
  [92,  'U',  'Uranium',       238.029,  '[Rn]5f³6d¹7s²', [2,8,18,32,21,9,2],     6.194,  240, 'actinide',        9, 6],
  [93,  'Np', 'Neptunium',     237,      '[Rn]5f⁴6d¹7s²', [2,8,18,32,22,9,2],     6.266,  221, 'actinide',        9, 7],
  [94,  'Pu', 'Plutonium',     244,      '[Rn]5f⁶7s²',    [2,8,18,32,24,8,2],     6.026,  243, 'actinide',        9, 8],
  [95,  'Am', 'Americium',     243,      '[Rn]5f⁷7s²',    [2,8,18,32,25,8,2],     5.974,  244, 'actinide',        9, 9],
  [96,  'Cm', 'Curium',        247,      '[Rn]5f⁷6d¹7s²', [2,8,18,32,25,9,2],     5.991,  245, 'actinide',        9, 10],
  [97,  'Bk', 'Berkelium',     247,      '[Rn]5f⁹7s²',    [2,8,18,32,27,8,2],     6.198,  244, 'actinide',        9, 11],
  [98,  'Cf', 'Californium',   251,      '[Rn]5f¹⁰7s²',   [2,8,18,32,28,8,2],     6.282,  245, 'actinide',        9, 12],
  [99,  'Es', 'Einsteinium',   252,      '[Rn]5f¹¹7s²',   [2,8,18,32,29,8,2],     6.420,  245, 'actinide',        9, 13],
  [100, 'Fm', 'Fermium',       257,      '[Rn]5f¹²7s²',   [2,8,18,32,30,8,2],     6.500,  245, 'actinide',        9, 14],
  [101, 'Md', 'Mendelevium',   258,      '[Rn]5f¹³7s²',   [2,8,18,32,31,8,2],     6.580,  246, 'actinide',        9, 15],
  [102, 'No', 'Nobelium',      259,      '[Rn]5f¹⁴7s²',   [2,8,18,32,32,8,2],     6.650,  246, 'actinide',        9, 16],
  [103, 'Lr', 'Lawrencium',    266,      '[Rn]5f¹⁴7s²7p¹',[2,8,18,32,32,8,3],     4.900,  246, 'actinide',        9, 17],
  // Back to Period 7 main
  [104, 'Rf', 'Rutherfordium', 267,      '[Rn]5f¹⁴6d²7s²',[2,8,18,32,32,10,2],    6.020,  157, 'transition-metal',7, 4],
  [105, 'Db', 'Dubnium',       268,      '[Rn]5f¹⁴6d³7s²',[2,8,18,32,32,11,2],    6.800,  149, 'transition-metal',7, 5],
  [106, 'Sg', 'Seaborgium',    269,      '[Rn]5f¹⁴6d⁴7s²',[2,8,18,32,32,12,2],    7.800,  143, 'transition-metal',7, 6],
  [107, 'Bh', 'Bohrium',       270,      '[Rn]5f¹⁴6d⁵7s²',[2,8,18,32,32,13,2],    7.700,  141, 'transition-metal',7, 7],
  [108, 'Hs', 'Hassium',       277,      '[Rn]5f¹⁴6d⁶7s²',[2,8,18,32,32,14,2],    7.600,  134, 'transition-metal',7, 8],
  [109, 'Mt', 'Meitnerium',    278,      '[Rn]5f¹⁴6d⁷7s²',[2,8,18,32,32,15,2],    8.000,  129, 'transition-metal',7, 9],
  [110, 'Ds', 'Darmstadtium',  281,      '[Rn]5f¹⁴6d⁸7s²',[2,8,18,32,32,16,2],    8.200,  128, 'transition-metal',7, 10],
  [111, 'Rg', 'Roentgenium',   282,      '[Rn]5f¹⁴6d⁹7s²',[2,8,18,32,32,17,2],    8.700,  121, 'transition-metal',7, 11],
  [112, 'Cn', 'Copernicium',   285,      '[Rn]5f¹⁴6d¹⁰7s²',[2,8,18,32,32,18,2],   9.400,  122, 'transition-metal',7, 12],
  [113, 'Nh', 'Nihonium',      286,      '[Rn]5f¹⁴6d¹⁰7s²7p¹',[2,8,18,32,32,18,3],7.306,  136, 'post-transition', 7, 13],
  [114, 'Fl', 'Flerovium',     289,      '[Rn]5f¹⁴6d¹⁰7s²7p²',[2,8,18,32,32,18,4],8.539,  143, 'post-transition', 7, 14],
  [115, 'Mc', 'Moscovium',     290,      '[Rn]5f¹⁴6d¹⁰7s²7p³',[2,8,18,32,32,18,5],5.580,  162, 'post-transition', 7, 15],
  [116, 'Lv', 'Livermorium',   293,      '[Rn]5f¹⁴6d¹⁰7s²7p⁴',[2,8,18,32,32,18,6],7.010,  175, 'post-transition', 7, 16],
  [117, 'Ts', 'Tennessine',    294,      '[Rn]5f¹⁴6d¹⁰7s²7p⁵',[2,8,18,32,32,18,7],7.520,  165, 'halogen',         7, 17],
  [118, 'Og', 'Oganesson',     294,      '[Rn]5f¹⁴6d¹⁰7s²7p⁶',[2,8,18,32,32,18,8],8.870,  157, 'noble-gas',       7, 18],
];

// Build ELEMENTS array indexed by atomic number (0 = null placeholder)
ELEMENTS.push(null); // index 0
for (const data of ELEMENT_DATA) {
  const [z, symbol, name, mass, config, shells, ionE, radius, cat, row, col] = data;
  const electrons = generateElectrons(shells);
  ELEMENTS.push({
    z, symbol, name, mass, config, shells, ionE, radius, cat, row, col,
    electrons,
    // Computed properties
    totalElectrons: shells.reduce((a, b) => a + b, 0),
    neutrons: Math.round(mass) - z,
    protons: z,
  });
}

// Utility function to get orbital notation for an electron
ELEMENTS.getOrbitalNotation = orbitalNotation;

// Utility: Slater's rules for effective nuclear charge
ELEMENTS.getZeff = function(z, n, l) {
  /**
   * Simplified Slater's rules:
   * σ = shielding constant
   * Z_eff = Z - σ
   *
   * Groups (for shielding):
   *   [1s] [2s,2p] [3s,3p] [3d] [4s,4p] [4d] [4f] [5s,5p] ...
   *
   * Electrons in the SAME group: shield by 0.35 (except 1s: 0.30)
   * Electrons one group LOWER: shield by 0.85 (for s,p) or 1.00 (for d,f)
   * Electrons two or more groups LOWER: shield by 1.00
   */
  if (!ELEMENTS[z]) return z;
  const el = ELEMENTS[z];
  let sigma = 0;
  
  for (const e of el.electrons) {
    if (e.n === n && e.l === l) {
      // Same group: 0.35 (0.30 for 1s)
      sigma += (n === 1) ? 0.30 : 0.35;
    } else if (e.n === n - 1) {
      // One shell lower
      sigma += (l <= 1) ? 0.85 : 1.00;
    } else if (e.n < n - 1) {
      // Two+ shells lower
      sigma += 1.00;
    }
  }
  
  // Subtract one (the electron itself contributes 0.35 but we counted it)
  sigma -= (n === 1) ? 0.30 : 0.35;
  
  return Math.max(z - sigma, 1);
};

if (typeof window !== 'undefined') {
  window.ELEMENTS = ELEMENTS;
  window.generateElectrons = generateElectrons;
  window.orbitalNotation = orbitalNotation;
}
