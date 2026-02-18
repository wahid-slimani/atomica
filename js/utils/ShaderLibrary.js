/**
 * ═══════════════════════════════════════════════════
 * SHADER LIBRARY — Reusable GLSL Code Snippets
 * ═══════════════════════════════════════════════════
 *
 * Provides shared shader utilities for:
 *   - Color space conversions (HSL → RGB, wavelength → RGB)
 *   - Noise functions (simplex, value noise)
 *   - Common uniforms and varyings
 */

const ShaderLibrary = (function() {
  'use strict';

  // HSL to RGB conversion (used in multiple shaders)
  const HSL_TO_RGB = `
    vec3 hsl2rgb(vec3 c) {
      vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
    }
  `;

  // Simple 3D noise (for quantum fluctuation effects)
  const NOISE_3D = `
    float hash31(vec3 p) {
      p = fract(p * vec3(443.8975, 397.2973, 491.1871));
      p += dot(p.zxy, p.yxz + 19.19);
      return fract(p.x * p.y * p.z);
    }
    
    float noise3D(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      
      return mix(
        mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
        f.z
      );
    }
  `;

  // Wavelength to RGB (approximate, GLSL version)
  const WAVELENGTH_TO_RGB = `
    vec3 wavelengthToRGB(float lambda) {
      // lambda in nm (380-780)
      float t;
      vec3 rgb = vec3(0.0);
      
      if (lambda >= 380.0 && lambda < 440.0) {
        t = (lambda - 380.0) / (440.0 - 380.0);
        rgb = vec3(-(lambda - 440.0) / (440.0 - 380.0), 0.0, 1.0);
      } else if (lambda >= 440.0 && lambda < 490.0) {
        rgb = vec3(0.0, (lambda - 440.0) / (490.0 - 440.0), 1.0);
      } else if (lambda >= 490.0 && lambda < 510.0) {
        rgb = vec3(0.0, 1.0, -(lambda - 510.0) / (510.0 - 490.0));
      } else if (lambda >= 510.0 && lambda < 580.0) {
        rgb = vec3((lambda - 510.0) / (580.0 - 510.0), 1.0, 0.0);
      } else if (lambda >= 580.0 && lambda < 645.0) {
        rgb = vec3(1.0, -(lambda - 645.0) / (645.0 - 580.0), 0.0);
      } else if (lambda >= 645.0 && lambda <= 780.0) {
        rgb = vec3(1.0, 0.0, 0.0);
      }
      
      // Intensity fall-off at edges
      float factor = 1.0;
      if (lambda >= 380.0 && lambda < 420.0) factor = 0.3 + 0.7 * (lambda - 380.0) / (420.0 - 380.0);
      else if (lambda >= 700.0 && lambda <= 780.0) factor = 0.3 + 0.7 * (780.0 - lambda) / (780.0 - 700.0);
      
      return rgb * factor;
    }
  `;

  // Fresnel approximation (for translucent surfaces)
  const FRESNEL = `
    float fresnel(vec3 viewDir, vec3 normal, float power) {
      return pow(1.0 - max(dot(viewDir, normal), 0.0), power);
    }
  `;

  // ────────────────────────────────────────────────
  // Pre-built shader materials
  // ────────────────────────────────────────────────

  /**
   * Create a glow billboard shader material
   * Used for photon emission effects
   */
  function createGlowMaterial(color, opacity) {
    return new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(color || 0xffffff) },
        opacity: { value: opacity || 0.5 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        uniform float opacity;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        
        void main() {
          float intensity = pow(0.65 - dot(normalize(vNormal), normalize(vViewPosition)), 3.0);
          gl_FragColor = vec4(glowColor, intensity * opacity);
        }
      `,
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  /**
   * Create energy ring shader for excited states
   */
  function createEnergyRingMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(color || 0x00ffff) },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float time;
        varying vec2 vUv;
        
        void main() {
          float dist = length(vUv - 0.5) * 2.0;
          float ring = smoothstep(0.8, 0.85, dist) * smoothstep(1.0, 0.95, dist);
          float pulse = 0.5 + 0.5 * sin(time * 3.0 + vUv.x * 6.28);
          float alpha = ring * pulse * 0.6;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  return {
    // GLSL snippets
    HSL_TO_RGB,
    NOISE_3D,
    WAVELENGTH_TO_RGB,
    FRESNEL,
    // Material factories
    createGlowMaterial,
    createEnergyRingMaterial,
  };
})();

if (typeof window !== 'undefined') {
  window.ShaderLibrary = ShaderLibrary;
}
