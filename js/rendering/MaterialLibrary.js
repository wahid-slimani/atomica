/**
 * ═══════════════════════════════════════════════════
 * MATERIAL LIBRARY — PBR Materials & Shader Definitions
 * ═══════════════════════════════════════════════════
 */

const MaterialLibrary = (function() {
  'use strict';

  /**
   * Proton material — orange-red with subsurface-like glow
   */
  function createProtonMaterial() {
    return new THREE.MeshStandardMaterial({
      color: 0xFF4500,
      emissive: 0xFF2200,
      emissiveIntensity: 0.3,
      metalness: 0.3,
      roughness: 0.4,
      envMapIntensity: 0.5,
    });
  }

  /**
   * Neutron material — steel blue with subtle glow
   */
  function createNeutronMaterial() {
    return new THREE.MeshStandardMaterial({
      color: 0x4682B4,
      emissive: 0x1E4D7B,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.5,
      envMapIntensity: 0.5,
    });
  }

  /**
   * Nuclear glow material — volumetric-looking
   */
  function createNuclearGlowMaterial(bindingEnergyFraction) {
    const intensity = 0.3 + 0.7 * (bindingEnergyFraction || 0.5);
    return new THREE.MeshBasicMaterial({
      color: 0xFFAA44,
      transparent: true,
      opacity: 0.08 * intensity,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  /**
   * Starfield point material
   */
  function createStarMaterial() {
    return new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.05,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  /**
   * Slice plane material (for cross-section heatmap)
   */
  function createSliceMaterial(texture) {
    return new THREE.MeshBasicMaterial({
      map: texture || null,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  /**
   * Energy level plane material
   */
  function createEnergyPlaneMaterial(color) {
    return new THREE.MeshBasicMaterial({
      color: color || 0x4444ff,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  /**
   * Photon particle material
   */
  function createPhotonMaterial(wavelengthNm) {
    const color = wavelengthToColor(wavelengthNm);
    return new THREE.PointsMaterial({
      color: color,
      size: 0.3,
      transparent: true,
      opacity: 1.0,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  /**
   * Convert wavelength (nm) to approximate hex color
   */
  function wavelengthToColor(nm) {
    let r = 0, g = 0, b = 0;

    if (nm >= 380 && nm < 440) {
      r = -(nm - 440) / (440 - 380);
      b = 1.0;
    } else if (nm >= 440 && nm < 490) {
      g = (nm - 440) / (490 - 440);
      b = 1.0;
    } else if (nm >= 490 && nm < 510) {
      g = 1.0;
      b = -(nm - 510) / (510 - 490);
    } else if (nm >= 510 && nm < 580) {
      r = (nm - 510) / (580 - 510);
      g = 1.0;
    } else if (nm >= 580 && nm < 645) {
      r = 1.0;
      g = -(nm - 645) / (645 - 580);
    } else if (nm >= 645 && nm <= 780) {
      r = 1.0;
    } else {
      // UV or IR — show as dim white
      r = 0.3; g = 0.3; b = 0.3;
    }

    // Intensity falloff at edges of visible spectrum
    let factor = 1.0;
    if (nm >= 380 && nm < 420) {
      factor = 0.3 + 0.7 * (nm - 380) / (420 - 380);
    } else if (nm >= 645 && nm <= 780) {
      factor = 0.3 + 0.7 * (780 - nm) / (780 - 645);
    }

    r = Math.round(255 * Math.pow(r * factor, 0.8));
    g = Math.round(255 * Math.pow(g * factor, 0.8));
    b = Math.round(255 * Math.pow(b * factor, 0.8));

    return (r << 16) | (g << 8) | b;
  }

  /**
   * Get CSS color string from wavelength
   */
  function wavelengthToCSSColor(nm) {
    const hex = wavelengthToColor(nm);
    return '#' + hex.toString(16).padStart(6, '0');
  }

  // ── Public API ──
  return {
    createProtonMaterial,
    createNeutronMaterial,
    createNuclearGlowMaterial,
    createStarMaterial,
    createSliceMaterial,
    createEnergyPlaneMaterial,
    createPhotonMaterial,
    wavelengthToColor,
    wavelengthToCSSColor,
  };
})();

if (typeof window !== 'undefined') {
  window.MaterialLibrary = MaterialLibrary;
}
