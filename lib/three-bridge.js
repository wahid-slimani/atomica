/**
 * Three.js Bridge Module
 * 
 * Imports Three.js r158 and its addons as ES modules,
 * then exposes everything on window.THREE for compatibility
 * with IIFE-based application modules.
 */

import * as THREE from 'three';
import { OrbitControls } from './controls/OrbitControls.js';
import { EffectComposer } from './postprocessing/EffectComposer.js';
import { RenderPass } from './postprocessing/RenderPass.js';
import { UnrealBloomPass } from './postprocessing/UnrealBloomPass.js';
import { ShaderPass } from './postprocessing/ShaderPass.js';
import { CopyShader } from './shaders/CopyShader.js';
import { LuminosityHighPassShader } from './shaders/LuminosityHighPassShader.js';
import { FXAAShader } from './shaders/FXAAShader.js';

// Spread frozen module namespace into a mutable object, then attach addons
const ThreeBundle = Object.assign({}, THREE, {
  OrbitControls,
  EffectComposer,
  RenderPass,
  UnrealBloomPass,
  ShaderPass,
  CopyShader,
  LuminosityHighPassShader,
  FXAAShader
});

// Expose on window for IIFE-based app modules
window.THREE = ThreeBundle;

// Signal readiness to bootstrap loader
window.__THREE_READY__ = true;
window.dispatchEvent(new CustomEvent('three-ready'));

console.log(`[Three.js Bridge] r${ThreeBundle.REVISION} loaded with ${Object.keys(ThreeBundle).length} exports (core + 8 addons)`);
