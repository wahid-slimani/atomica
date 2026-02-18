/**
 * ═══════════════════════════════════════════════════
 * POST-PROCESSING — Bloom, FXAA, Film Grain
 * ═══════════════════════════════════════════════════
 *
 * Uses Three.js post-processing stack:
 *   - UnrealBloomPass for volumetric glow
 *   - FXAA anti-aliasing  
 *   - Film grain for photorealism
 *   - Chromatic aberration (subtle)
 */

const PostProcessing = (function() {
  'use strict';

  let composer = null;
  let bloomPass = null;
  let fxaaPass = null;
  let filmGrainPass = null;

  // Film grain shader
  const FilmGrainShader = {
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      intensity: { value: 0.06 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float time;
      uniform float intensity;
      varying vec2 vUv;
      
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      
      void main() {
        vec4 color = texture2D(tDiffuse, vUv);
        
        // Animated grain
        float grain = hash(vUv * 1000.0 + time) * 2.0 - 1.0;
        color.rgb += grain * intensity;
        
        gl_FragColor = color;
      }
    `
  };

  // Chromatic Aberration shader (subtle)
  const ChromaticShader = {
    uniforms: {
      tDiffuse: { value: null },
      amount: { value: 0.0008 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float amount;
      varying vec2 vUv;
      
      void main() {
        vec2 dir = vUv - vec2(0.5);
        float dist = length(dir);
        vec2 offset = dir * dist * amount;
        
        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `
  };

  /**
   * Initialize post-processing stack
   *
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.Scene} scene
   * @param {THREE.Camera} camera
   * @param {number} width
   * @param {number} height
   */
  function init(renderer, scene, camera, width, height) {
    composer = new THREE.EffectComposer(renderer);

    // Render pass
    const renderPass = new THREE.RenderPass(scene, camera);
    composer.addPass(renderPass);

    // Bloom — key for volumetric glow
    bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.7,   // strength
      0.4,   // radius
      0.85,  // threshold
    );
    composer.addPass(bloomPass);

    // Chromatic Aberration
    const chromaPass = new THREE.ShaderPass(ChromaticShader);
    composer.addPass(chromaPass);

    // Film Grain
    filmGrainPass = new THREE.ShaderPass(FilmGrainShader);
    composer.addPass(filmGrainPass);

    // FXAA — final anti-aliasing pass
    fxaaPass = new THREE.ShaderPass(THREE.FXAAShader);
    const pixelRatio = renderer.getPixelRatio();
    fxaaPass.material.uniforms['resolution'].value.set(
      1 / (width * pixelRatio),
      1 / (height * pixelRatio)
    );
    composer.addPass(fxaaPass);
  }

  /**
   * Update per-frame uniforms
   * @param {number} deltaTime
   */
  function update(deltaTime) {
    if (filmGrainPass) {
      filmGrainPass.uniforms.time.value += deltaTime;
    }
  }

  /**
   * Render the post-processed frame
   */
  function render() {
    if (composer) {
      composer.render();
    }
  }

  /**
   * Handle window resize
   */
  function resize(width, height, pixelRatio) {
    if (!composer) return;

    composer.setSize(width, height);

    if (fxaaPass) {
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / (width * pixelRatio),
        1 / (height * pixelRatio)
      );
    }

    if (bloomPass) {
      bloomPass.resolution.set(width, height);
    }
  }

  /**
   * Adjust bloom for different elements / states
   */
  function setBloom(strength, radius, threshold) {
    if (!bloomPass) return;
    if (strength !== undefined) bloomPass.strength = strength;
    if (radius !== undefined) bloomPass.radius = radius;
    if (threshold !== undefined) bloomPass.threshold = threshold;
  }

  /**
   * Set film grain intensity (0 = off, 0.1 = heavy)
   */
  function setGrainIntensity(val) {
    if (filmGrainPass) {
      filmGrainPass.uniforms.intensity.value = val;
    }
  }

  /**
   * Get the EffectComposer (for external passes)
   */
  function getComposer() {
    return composer;
  }

  /**
   * Dispose
   */
  function dispose() {
    if (composer) {
      composer.passes.forEach(p => {
        if (p.dispose) p.dispose();
      });
    }
    composer = null;
    bloomPass = null;
    fxaaPass = null;
    filmGrainPass = null;
  }

  return {
    init,
    update,
    render,
    resize,
    setBloom,
    setGrainIntensity,
    getComposer,
    dispose,
  };
})();

if (typeof window !== 'undefined') {
  window.PostProcessing = PostProcessing;
}
