/**
 * ═══════════════════════════════════════════════════
 * CLOUD RENDERER — Volumetric Point Cloud with Custom Shaders
 * ═══════════════════════════════════════════════════
 *
 * Renders electron probability clouds using additive-blended
 * point sprites with custom GLSL shaders for:
 *   - Radial gradient particles (bright center, soft edges)
 *   - Density-based opacity
 *   - Distance attenuation
 *   - Depth fade for volumetric appearance
 */

const CloudRenderer = (function() {
  'use strict';

  let cloudMesh = null;
  let cloudGeometry = null;
  let cloudMaterial = null;

  // ── Custom vertex shader ──
  const vertexShader = `
    attribute float aDensity;
    attribute float aSize;
    attribute vec3 aColor;

    varying float vDensity;
    varying vec3 vColor;
    varying float vDepth;

    uniform float uPointSize;
    uniform float uOpacity;
    uniform float uTime;

    void main() {
      vDensity = aDensity;
      vColor = aColor;

      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vDepth = -mvPosition.z;

      // Size attenuation (closer = larger)
      float sizeAtten = uPointSize * aSize * (300.0 / -mvPosition.z);

      // Subtle jitter for quantum uncertainty feel
      float jitter = sin(uTime * 0.5 + position.x * 10.0) * 0.002;
      mvPosition.xyz += vec3(jitter, jitter * 0.7, jitter * 1.3);

      gl_PointSize = clamp(sizeAtten, 0.5, 20.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  // ── Custom fragment shader ──
  const fragmentShader = `
    varying float vDensity;
    varying vec3 vColor;
    varying float vDepth;

    uniform float uOpacity;
    uniform float uGlobalDensity;

    void main() {
      // Radial gradient: bright center, fade to edges
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);

      // Soft disc with smooth falloff
      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      alpha *= alpha; // Quadratic falloff for Gaussian-like profile

      // Density-based opacity
      float densityAlpha = mix(0.1, 1.0, vDensity);
      alpha *= densityAlpha * uOpacity;

      // Depth-based fade (distant particles more transparent)
      float depthFade = clamp(1.0 / (1.0 + vDepth * 0.02), 0.1, 1.0);
      alpha *= depthFade;

      // Global density multiplier
      alpha *= uGlobalDensity;

      // Emission: denser regions glow brighter
      vec3 emission = vColor * (0.5 + 0.5 * vDensity);

      // Discard nearly invisible fragments for performance
      if (alpha < 0.005) discard;

      gl_FragColor = vec4(emission, alpha);
    }
  `;

  /**
   * Create the cloud rendering mesh
   *
   * @param {THREE.Scene} scene
   * @returns {THREE.Points} The cloud points mesh
   */
  function create(scene) {
    cloudGeometry = new THREE.BufferGeometry();

    // Initialize with empty buffers (will be updated later)
    const emptyPos = new Float32Array(3);
    const emptyCol = new Float32Array(3);
    const emptyDen = new Float32Array(1);
    const emptySize = new Float32Array(1);

    cloudGeometry.setAttribute('position', new THREE.BufferAttribute(emptyPos, 3));
    cloudGeometry.setAttribute('aColor', new THREE.BufferAttribute(emptyCol, 3));
    cloudGeometry.setAttribute('aDensity', new THREE.BufferAttribute(emptyDen, 1));
    cloudGeometry.setAttribute('aSize', new THREE.BufferAttribute(emptySize, 1));

    cloudMaterial = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uPointSize: { value: 2.5 },
        uOpacity: { value: 0.7 },
        uTime: { value: 0 },
        uGlobalDensity: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    cloudMesh = new THREE.Points(cloudGeometry, cloudMaterial);
    cloudMesh.name = 'electronCloud';
    cloudMesh.frustumCulled = false;
    scene.add(cloudMesh);

    return cloudMesh;
  }

  /**
   * Update cloud data with new merged cloud output
   *
   * @param {Object} mergedData - From ElectronDensity.mergeCloudData()
   */
  function updateCloudData(mergedData) {
    if (!cloudGeometry || !mergedData) return;

    const { positions, colors, densities, sizes, count } = mergedData;

    if (count === 0) {
      cloudGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
      cloudGeometry.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(3), 3));
      cloudGeometry.setAttribute('aDensity', new THREE.BufferAttribute(new Float32Array(1), 1));
      cloudGeometry.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(1), 1));
      cloudGeometry.setDrawRange(0, 0);
      return;
    }

    cloudGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    cloudGeometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    cloudGeometry.setAttribute('aDensity', new THREE.BufferAttribute(densities, 1));
    cloudGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    cloudGeometry.setDrawRange(0, count);
    cloudGeometry.computeBoundingSphere();

    // Flag for GPU update
    cloudGeometry.attributes.position.needsUpdate = true;
    cloudGeometry.attributes.aColor.needsUpdate = true;
    cloudGeometry.attributes.aDensity.needsUpdate = true;
    cloudGeometry.attributes.aSize.needsUpdate = true;
  }

  /**
   * Set cloud rendering parameters
   */
  function setPointSize(size) {
    if (cloudMaterial) cloudMaterial.uniforms.uPointSize.value = size;
  }

  function setOpacity(opacity) {
    if (cloudMaterial) cloudMaterial.uniforms.uOpacity.value = opacity;
  }

  function setGlobalDensity(density) {
    if (cloudMaterial) cloudMaterial.uniforms.uGlobalDensity.value = density;
  }

  /**
   * Update time uniform for subtle animation
   */
  function update(deltaTime) {
    if (cloudMaterial) {
      cloudMaterial.uniforms.uTime.value += deltaTime;
    }
  }

  /**
   * Show/hide cloud
   */
  function setVisible(visible) {
    if (cloudMesh) cloudMesh.visible = visible;
  }

  /**
   * Get current point count
   */
  function getPointCount() {
    if (!cloudGeometry) return 0;
    return cloudGeometry.drawRange.count;
  }

  /**
   * Dispose resources
   */
  function dispose() {
    if (cloudGeometry) cloudGeometry.dispose();
    if (cloudMaterial) cloudMaterial.dispose();
  }

  // ── Public API ──
  return {
    create,
    updateCloudData,
    setPointSize,
    setOpacity,
    setGlobalDensity,
    update,
    setVisible,
    getPointCount,
    dispose,
  };
})();

if (typeof window !== 'undefined') {
  window.CloudRenderer = CloudRenderer;
}
