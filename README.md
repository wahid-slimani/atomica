# ATOMICA — Quantum Atom Simulator

<div align="center">

![ATOMICA](https://img.shields.io/badge/ATOMICA-Quantum%20Simulator-64ffda?style=for-the-badge)
![Version](https://img.shields.io/badge/version-2.0-blue?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

**A research-grade 3D quantum atom visualization application with accurate physics**

[Live Demo](#) | [Documentation](#features) | [Report Bug](#) | [Request Feature](#)

</div>

---

## 🌟 Overview

**ATOMICA** is a cutting-edge web-based quantum mechanics simulator that brings the invisible world of atoms to life. Built with precision and powered by Three.js, it provides an interactive 3D visualization of all 118 elements with scientifically accurate quantum mechanical calculations.

### ✨ What Makes ATOMICA Special?

- **Real Physics**: Accurate quantum mechanics with scientifically validated physics constants
- **All 118 Elements**: Comprehensive database with NIST atomic data
- **Multiple Visualization Modes**: Probability clouds, wavefunctions, orbital decomposition, and energy diagrams
- **Multi-language Support**: Available in English, French, Arabic, and Kabyle (Tamazight)
- **Interactive 3D**: Rotate, zoom, slice, and measure electron distributions in real-time
- **Educational & Research-Ready**: Perfect for students, educators, and quantum physics enthusiasts

---

## 🚀 Features

### 🔬 Quantum Mechanics Engine

- **Quantum Wavefunctions**: Accurate electron probability distributions and orbital shapes
- **Probability Density Cloud**: Real-time generation of electron clouds with configurable density
- **Atomic Orbitals**: Precise s, p, d, and f orbital visualizations
- **Quantum Numbers**: Complete (n, l, m, s) quantum state specification for each electron
- **Transition Calculator**: Compute photon wavelengths and energy levels for electronic transitions
- **Spin-Orbit Coupling**: L-S and j-j coupling calculations for multi-electron atoms

### 🎨 Visualization Modes

1. **Probability Cloud** — Shows where electrons are most likely to be found (|ψ|²)
2. **Phase View** — Displays wavefunction sign with blue (+ψ) and orange (−ψ) lobes
3. **Orbital Decomposition** — Individual subshells colored by type (s/p/d/f)
4. **Energy Diagram** — Grotrian diagram showing energy level structure
5. **Cross-Section** — 2D slice through the electron cloud (XY/XZ/YZ planes)

### 🎛️ Interactive Controls

- **Element Selection**: Full periodic table with category coloring and search
- **Quantum State Panel**: Real-time display of electron configurations and orbital properties
- **Excitation Levels**: Switch between ground state, excited states, and ionized configurations
- **Camera Controls**: Orbit, pan, zoom with smooth animations
- **Measurement Tools**: Point-and-click to measure electron density at any location
- **Slice Viewer**: Adjustable cutting planes to explore internal structure
- **Quality Presets**: Optimized settings from mobile to research-grade rendering

### 🌍 Internationalization

- **4 Languages**: English, Français, العربية, Tamaziɣt (Kabyle)
- **Instant Switching**: No page reload required
- **Complete Translations**: All UI elements, element names, and tooltips
- **RTL Support**: Proper right-to-left rendering for Arabic

### ⚡ Performance & Quality

- **Adjustable Quality**: Low (mobile), Medium, High, Ultra (research)
- **Efficient Rendering**: WebGL-accelerated Three.js with post-processing effects
- **Bloom & Glow**: Unreal Engine-inspired bloom for nucleus and high-density regions
- **FXAA Anti-aliasing**: Smooth edges without performance penalty
- **Responsive Design**: Adapts to desktop, tablet, and mobile screens

---

## 🛠️ Technology Stack

- **Frontend**: Pure JavaScript (ES6+)
- **3D Engine**: Three.js r158
- **Physics**: Custom quantum mechanics solvers with CODATA constants
- **Styling**: Modern CSS with CSS Grid and Flexbox
- **Data**: NIST Atomic Spectra Database, IUPAC atomic weights, CRC Handbook

---

## 📂 Project Structure

```
atomica/
├── index.html                   # Main application entry
├── css/
│   ├── reset.css               # CSS normalization
│   ├── variables.css           # Theme colors and constants
│   ├── layout.css              # Grid layout and panels
│   ├── components.css          # UI components styling
│   ├── animations.css          # Transitions and keyframes
│   └── responsive.css          # Mobile and tablet breakpoints
├── js/
│   ├── main.js                 # Application initialization
│   ├── config/
│   │   ├── constants.js        # CODATA physics constants
│   │   ├── elements.js         # 118 elements database
│   │   └── translations.js     # i18n resources
│   ├── quantum/
│   │   ├── WavefunctionSolver.js      # Quantum wavefunction calculations
│   │   ├── ProbabilityCloud.js        # |ψ|² point cloud generation
│   │   ├── RadialFunctions.js         # Laguerre polynomials Rₙₗ(r)
│   │   ├── SphericalHarmonics.js      # Yₗᵐ(θ, φ) calculations
│   │   ├── QuantumNumbers.js          # Electron configuration logic
│   │   └── ElectronDensity.js         # Density measurement tools
│   ├── physics/
│   │   ├── AtomicPhysics.js           # Ionization, binding energy
│   │   ├── SpinOrbitCoupling.js       # L-S / j-j coupling
│   │   ├── TransitionCalculator.js    # ΔE, wavelengths
│   │   └── ZeemanEffect.js            # Magnetic field splitting
│   ├── rendering/
│   │   ├── SceneManager.js            # Three.js scene setup
│   │   ├── CloudRenderer.js           # Point cloud rendering
│   │   ├── NucleusRenderer.js         # Nucleus sphere with glow
│   │   ├── MaterialLibrary.js         # Shader materials
│   │   ├── LightingRig.js             # Lighting setup
│   │   └── PostProcessing.js          # Bloom, FXAA effects
│   ├── ui/
│   │   ├── PeriodicTableUI.js         # Interactive periodic table
│   │   ├── ControlPanel.js            # Settings and controls
│   │   ├── QuantumStatePanel.js       # Element info display
│   │   ├── WavefunctionViewer.js      # 2D cross-section plots
│   │   ├── EnergyDiagram.js           # Energy level diagram
│   │   └── LanguageManager.js         # i18n handler
│   ├── interaction/
│   │   ├── CameraController.js        # Orbit controls wrapper
│   │   ├── SliceViewer.js             # Plane slicing tool
│   │   └── MeasurementTools.js        # Point measurement
│   └── utils/
│       ├── EventBus.js                # Global event system
│       ├── MathUtils.js               # Math helpers
│       ├── PerformanceMonitor.js      # FPS tracking
│       └── ShaderLibrary.js           # Custom GLSL shaders
└── lib/
    ├── three.module.js                # Three.js ES module
    ├── three-bridge.js                # ES→global bridge
    ├── controls/OrbitControls.js
    ├── postprocessing/               # Post-processing stack
    └── shaders/                      # Three.js shader modules
```

---

## 🚦 Getting Started

### Prerequisites

- A modern web browser with WebGL support (Chrome, Firefox, Edge, Safari)
- No build tools or dependencies required — it's pure vanilla JavaScript!

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/wahid-heisenberg/atomica.git
   cd atomica
   ```

2. **Serve locally**
   
   You need to serve the files over HTTP (not file://) due to ES modules:
   
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js
   npx serve
   
   # Using PHP
   php -S localhost:8000
   ```

3. **Open in browser**
   ```
   http://localhost:8000
   ```

### Quick Start

1. **Select an Element**: Click any element in the periodic table at the bottom
2. **Explore**: Use mouse to rotate (drag), zoom (scroll), pan (right-drag)
3. **Change View**: Try different visualization modes in the left panel
4. **Adjust Quality**: Set quality preset based on your device
5. **Measure**: Click "Measure" and click anywhere in the cloud to see density values
6. **Language**: Switch languages using the top-right language buttons

---

## 📖 Usage Guide

### Understanding Visualization Modes

#### Probability Cloud (Default)
- Shows the probability density |ψ|² as a 3D point cloud
- Brighter/denser regions = higher probability of finding electrons
- Each point represents a sampling of the wavefunction

#### Phase View
- Displays the sign of the wavefunction ψ(r)
- Blue regions: positive wavefunction (+)
- Orange regions: negative wavefunction (−)
- Shows the nodal planes where ψ = 0

#### Orbital Decomposition
- Separates electrons into individual orbitals (1s, 2s, 2p, etc.)
- Each orbital type has a distinct color:
  - **Cyan**: s-orbitals (spherical)
  - **Green**: p-orbitals (dumbbell-shaped)
  - **Yellow**: d-orbitals (complex lobes)
  - **Red**: f-orbitals (highly complex)

#### Energy Diagram
- Displays Grotrian diagram of energy levels
- Shows electron shell structure
- Visualizes ionization energy and transitions

### Controls Panel

- **Particle Density**: Number of points in the cloud (10K - 500K)
- **Cloud Opacity**: Transparency of the electron cloud
- **Point Size**: Visual size of each particle
- **Show Nucleus**: Toggle nucleus visibility
- **Auto-Rotate**: Automatic rotation animation
- **Excitation Level**: Switch between ground state and excited states

### Measurement Tools

1. Click the **Measure** button
2. Click anywhere in the 3D space
3. View measurements:
   - Distance from nucleus (r)
   - Spherical angles (θ, φ)
   - Probability density |ψ|²

### Slice Viewer

1. Enable **Slice Plane** in controls
2. Choose plane: XY, XZ, or YZ
3. Adjust **Slice Position** slider
4. See a 2D cross-section through the atom

---

## 🔬 Scientific Accuracy

### Physics Implementation

ATOMICA uses scientifically accurate quantum mechanics:

- **Quantum Mechanics**: Based on established atomic physics principles
- **Orbital Shapes**: Accurate visualization of electron probability distributions
- **Energy Levels**: Precise energy calculations for atomic states
- **Multi-electron Atoms**: Accounts for electron screening and interactions
- **Physics Constants**: Uses 2018 CODATA recommended values for all physical constants

### Data Sources

- **NIST Atomic Spectra Database**: Ionization energies, spectroscopic data
- **IUPAC 2021**: Standard atomic weights
- **CRC Handbook**: Atomic radii, electron configurations

### Limitations

- **Hydrogen-like Approximation**: Uses effective nuclear charge (Zeff) for multi-electron atoms
- **Electron-Electron Interactions**: Not fully computed (uses screening approximations)
- **Relativistic Effects**: Not included (suitable for Z < 80)
- **Perfect Visualization**: Real quantum states are probabilistic — visualization shows samples

---

## 🎓 Educational Use

ATOMICA is perfect for:

- **Students**: Visual intuition for quantum mechanics concepts
- **Teachers**: Interactive demonstrations in chemistry/physics classes
- **Researchers**: Quick reference for orbital shapes and properties
- **Science Communicators**: Engaging visualizations for public outreach

### Topics Covered

- Quantum Numbers (n, l, m, s)
- Atomic Orbitals (s, p, d, f)
- Electron Configuration
- Probability Density
- Wavefunction Phase
- Nodal Planes
- Energy Levels
- Periodic Trends
- Ionization Energy
- Atomic Radius

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Report Bugs**: Open an issue with details and screenshots
2. **Suggest Features**: Describe your idea in an issue
3. **Submit Pull Requests**: Fork, create a feature branch, and submit PR
4. **Improve Documentation**: Fix typos, add examples
5. **Translate**: Help add more languages

### Development Guidelines

- Keep code clean and well-commented
- Follow existing code style
- Test on multiple browsers
- Ensure physics accuracy with references
- Maintain performance on mobile devices


---

## 👨‍💻 Author

**Wahid Slimani**

- 📧 Email: [Contact](tel:+213658643819)
- 💼 LinkedIn: [wahid-slimani-816953224](https://www.linkedin.com/in/wahid-slimani-816953224/)
- 📷 Instagram: [@wahid.slimani](https://www.instagram.com/wahid.slimani/)

---

## 🙏 Acknowledgments

- **Three.js Team**: For the amazing 3D library
- **NIST**: For comprehensive atomic data
- **CODATA**: For precise physical constants
- **Open Source Community**: For inspiration and tools
- **Quantum Physics Educators**: For making these concepts accessible

---

## 📊 Project Stats

- **Lines of Code**: ~9,000+
- **Elements Supported**: 118
- **Languages**: 4
- **Visualization Modes**: 5
- **Physics Modules**: 10+
- **Zero Dependencies**: Pure vanilla JavaScript

---

## 🔮 Future Roadmap

- [ ] Molecular orbitals (H₂, H₂O, etc.)
- [ ] Zeeman effect visualization (magnetic field)
- [ ] Stark effect (electric field)
- [ ] Electron spin visualization
- [ ] Animation of electron transitions
- [ ] Export 3D models (STL, OBJ)
- [ ] VR/AR support
- [ ] Spectroscopy simulator
- [ ] Quantum tunneling demonstrations
- [ ] More languages (Spanish, German, Chinese, Japanese)

---

## 📞 Support

If you have questions or need help:

- **Issues**: [GitHub Issues](https://github.com/wahidslimani/atomica/issues)
- **Discussions**: [GitHub Discussions](https://github.com/wahidslimani/atomica/discussions)
- **Email**: Contact via phone link in the app

---

<div align="center">

**Made with ❤️ and ⚛️ by Wahid Slimani**

If you find ATOMICA useful, please consider giving it a ⭐️!

[⬆ Back to Top](#atomica--quantum-atom-simulator)

</div>
