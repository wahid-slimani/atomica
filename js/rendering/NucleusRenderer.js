/**
 * ═══════════════════════════════════════════════════
 * NUCLEUS RENDERER — Photorealistic Nucleus
 * ═══════════════════════════════════════════════════
 *
 * Renders protons and neutrons using:
 *   - Fibonacci sphere packing for uniform distribution
 *   - InstancedMesh for high-A nuclei (>50 nucleons)
 *   - PBR materials with emissive glow
 *   - Volumetric glow sphere for strong force
 *   - Zero-point motion jitter
 */

const NucleusRenderer = (function() {
  'use strict';

  let nucleusGroup = null;
  let glowMesh = null;
  let protonMeshes = [];
  let neutronMeshes = [];
  let nucleonPositions = [];
  let isAnimating = true;
  let pulseTime = 0;

  // Nuclear radius: R = r₀ × A^(1/3)
  const R0 = CONSTANTS.NUCLEAR_SCALE; // Scene-space scaling

  /**
   * Fibonacci sphere point distribution
   * Gives approximately uniform distribution on a sphere
   *
   * @param {number} n - Number of points
   * @param {number} radius - Sphere radius
   * @returns {Array} Array of THREE.Vector3 positions
   */
  function fibonacciSphere(n, radius) {
    const points = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~2.4 radians

    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * i) / (n - 1 || 1); // y goes from 1 to -1
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;

      points.push(new THREE.Vector3(
        radiusAtY * Math.cos(theta) * radius,
        y * radius,
        radiusAtY * Math.sin(theta) * radius
      ));
    }
    return points;
  }

  /**
   * Create nucleus for an element
   *
   * @param {THREE.Scene} scene
   * @param {Object} element - Element data from ELEMENTS
   * @param {number} detail - Geometry detail level
   */
  function create(scene, element, detail) {
    dispose(scene);

    if (!element) return;

    detail = detail || 16;
    nucleusGroup = new THREE.Group();
    nucleusGroup.name = 'nucleus';

    const A = element.protons + element.neutrons; // Mass number
    const Z = element.protons;
    const N = element.neutrons;

    // Nuclear radius in scene units
    const nuclearR = R0 * Math.pow(A, 1 / 3);

    // Nucleon radius (individual proton/neutron sphere)
    const nucleonR = nuclearR * 0.35;

    // Get positions using Fibonacci sphere distribution
    const allPositions = fibonacciSphere(A, nuclearR * 0.7);

    // Create shared geometries
    const sphereGeo = new THREE.SphereGeometry(nucleonR, detail, detail);

    // Create materials
    const protonMat = MaterialLibrary.createProtonMaterial();
    const neutronMat = MaterialLibrary.createNeutronMaterial();

    protonMeshes = [];
    neutronMeshes = [];
    nucleonPositions = allPositions;

    if (A <= 80) {
      // Individual meshes for light nuclei
      // Assign positions: alternate protons and neutrons
      let pCount = 0, nCount = 0;

      for (let i = 0; i < A; i++) {
        const isProton = (pCount < Z && (nCount >= N || i % 2 === 0));

        const mesh = new THREE.Mesh(sphereGeo, isProton ? protonMat : neutronMat);
        mesh.position.copy(allPositions[i]);

        if (isProton) {
          protonMeshes.push(mesh);
          pCount++;
        } else {
          neutronMeshes.push(mesh);
          nCount++;
        }

        nucleusGroup.add(mesh);
      }
    } else {
      // InstancedMesh for heavy nuclei
      const protonInstanceMesh = new THREE.InstancedMesh(sphereGeo, protonMat, Z);
      const neutronInstanceMesh = new THREE.InstancedMesh(sphereGeo, neutronMat, N);

      const dummy = new THREE.Object3D();
      let pIdx = 0, nIdx = 0;

      for (let i = 0; i < A; i++) {
        dummy.position.copy(allPositions[i]);
        dummy.updateMatrix();

        if (pIdx < Z && (nIdx >= N || i % 2 === 0)) {
          protonInstanceMesh.setMatrixAt(pIdx, dummy.matrix);
          pIdx++;
        } else if (nIdx < N) {
          neutronInstanceMesh.setMatrixAt(nIdx, dummy.matrix);
          nIdx++;
        }
      }

      protonInstanceMesh.instanceMatrix.needsUpdate = true;
      neutronInstanceMesh.instanceMatrix.needsUpdate = true;

      nucleusGroup.add(protonInstanceMesh);
      nucleusGroup.add(neutronInstanceMesh);
    }

    // ── Nuclear Glow (strong force visualization) ──
    // Binding energy per nucleon peaks around Fe56 (~8.8 MeV)
    const beFraction = Math.min(A / 56, 1); // Rough scaling

    const glowGeo = new THREE.SphereGeometry(nuclearR * 2.5, 24, 24);
    const glowMat = MaterialLibrary.createNuclearGlowMaterial(beFraction);
    glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.name = 'nuclearGlow';
    nucleusGroup.add(glowMesh);

    // Inner brighter glow
    const innerGlowGeo = new THREE.SphereGeometry(nuclearR * 1.5, 16, 16);
    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0xFFFF88,
      transparent: true,
      opacity: 0.04 * beFraction,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerGlow = new THREE.Mesh(innerGlowGeo, innerGlowMat);
    nucleusGroup.add(innerGlow);

    scene.add(nucleusGroup);

    // Update nucleus light
    LightingRig.setNucleusGlow(0xffaa44, 0.3 + beFraction * 0.5);
  }

  /**
   * Animate nucleus (zero-point motion + pulsation)
   * @param {number} deltaTime - Frame delta in seconds
   */
  function update(deltaTime) {
    if (!nucleusGroup || !isAnimating) return;

    pulseTime += deltaTime;

    // Subtle pulsation: scale ±2% at 0.5 Hz
    const pulseFactor = 1.0 + 0.02 * Math.sin(pulseTime * Math.PI);
    nucleusGroup.scale.setScalar(pulseFactor);

    // Zero-point motion jitter for individual nucleons
    if (protonMeshes.length > 0) {
      const jitterAmount = 0.003;
      for (let i = 0; i < protonMeshes.length; i++) {
        const base = nucleonPositions[i];
        if (base) {
          protonMeshes[i].position.set(
            base.x + (Math.random() - 0.5) * jitterAmount,
            base.y + (Math.random() - 0.5) * jitterAmount,
            base.z + (Math.random() - 0.5) * jitterAmount,
          );
        }
      }
      const offset = protonMeshes.length;
      for (let i = 0; i < neutronMeshes.length; i++) {
        const base = nucleonPositions[offset + i];
        if (base) {
          neutronMeshes[i].position.set(
            base.x + (Math.random() - 0.5) * jitterAmount,
            base.y + (Math.random() - 0.5) * jitterAmount,
            base.z + (Math.random() - 0.5) * jitterAmount,
          );
        }
      }
    }
  }

  /**
   * Set nucleus visibility
   */
  function setVisible(visible) {
    if (nucleusGroup) nucleusGroup.visible = visible;
  }

  /**
   * Dispose nucleus resources
   */
  function dispose(scene) {
    if (nucleusGroup && scene) {
      scene.remove(nucleusGroup);
      nucleusGroup.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
    nucleusGroup = null;
    glowMesh = null;
    protonMeshes = [];
    neutronMeshes = [];
    nucleonPositions = [];
  }

  // ── Public API ──
  return {
    create,
    update,
    setVisible,
    dispose,
  };
})();

if (typeof window !== 'undefined') {
  window.NucleusRenderer = NucleusRenderer;
}
