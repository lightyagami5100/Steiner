import * as THREE from 'three';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import { GameSettings } from '../types/game';

// Register global three-mesh-bvh acceleration for fast third-person camera & world raycasting
(THREE.BufferGeometry.prototype as THREE.BufferGeometry & { computeBoundsTree: typeof computeBoundsTree }).computeBoundsTree =
  computeBoundsTree;
(THREE.BufferGeometry.prototype as THREE.BufferGeometry & { disposeBoundsTree: typeof disposeBoundsTree }).disposeBoundsTree =
  disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

export type GraphicsStyle = 'huke_vn' | 'clean_anime';

const SteinsGateAnimeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uGrainIntensity: { value: 0.0 },
    uTintStrength: { value: 0.25 },
    uTime: { value: 0.0 }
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
    uniform float uGrainIntensity;
    uniform float uTintStrength;
    uniform float uTime;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shadowTint = vec3(0.118, 0.133, 0.125);
      vec3 highlightLift = vec3(1.03, 0.99, 0.92);

      vec3 graded = mix(col, mix(col, shadowTint * 1.45 + col * 0.65, 0.22), (1.0 - smoothstep(0.05, 0.55, lum)) * uTintStrength);
      graded = mix(graded, graded * highlightLift, smoothstep(0.45, 0.95, lum) * 0.45 * uTintStrength);

      vec3 muted = mix(vec3(lum), graded, mix(1.0, 0.91, uTintStrength));
      col = mix(col, muted, 0.85 * uTintStrength);

      float grain = (hash12(vUv * 950.0 + fract(uTime * 0.13) * 17.0) - 0.5) * uGrainIntensity;
      col += grain;

      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * 0.36 * uTintStrength;
      col *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `
};

class OutlinePassAdapter extends Pass {
  constructor(
    private outlineEffect: OutlineEffect,
    private scene: THREE.Scene,
    private camera: THREE.Camera
  ) {
    super();
    this.needsSwap = false;
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.outlineEffect.renderOutline(this.scene, this.camera);
  }
}

export class GameRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly outlineEffect: OutlineEffect;
  private composer: EffectComposer | null = null;
  private outlinePass: OutlinePassAdapter | null = null;
  private animeShaderPass: ShaderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private pmremGenerator: THREE.PMREMGenerator;
  private envInitialized = false;
  private sunsetEnv: THREE.Texture | null = null;
  private nightEnv: THREE.Texture | null = null;
  private activeNightEnv = false;
  private renderScale = 1.0;
  private pendingSettings: GameSettings | null = null;
  public style: GraphicsStyle = 'clean_anime';

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.outlineEffect = new OutlineEffect(this.renderer, {
      defaultThickness: 0.0024,
      defaultColor: [0.11, 0.09, 0.1],
      defaultAlpha: 1.0,
      defaultKeepAlive: true
    });
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();

    container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setSize(w, h);
      this.outlineEffect.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.setSize(w, h);
      this.smaaPass?.setSize(w, h);
    });
  }

  private ensureComposer(scene: THREE.Scene, camera: THREE.PerspectiveCamera): EffectComposer {
    if (this.composer) return this.composer;

    const composer = new EffectComposer(this.renderer);
    const pr = Math.min(window.devicePixelRatio || 1, 2) * this.renderScale;
    composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(scene, camera);
    this.outlinePass = new OutlinePassAdapter(this.outlineEffect, scene, camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.24,
      0.35,
      0.86
    );
    const outputPass = new OutputPass();
    this.animeShaderPass = new ShaderPass(SteinsGateAnimeShader);
    this.smaaPass = new SMAAPass(window.innerWidth * pr, window.innerHeight * pr);

    composer.addPass(renderPass);
    composer.addPass(this.outlinePass);
    composer.addPass(this.bloomPass);
    composer.addPass(outputPass);
    composer.addPass(this.animeShaderPass);
    composer.addPass(this.smaaPass);

    this.composer = composer;
    if (this.pendingSettings) {
      this.applySettings(this.pendingSettings);
    }
    return composer;
  }

  public setNightHdri(scene: THREE.Scene, isNight: boolean): void {
    if (this.activeNightEnv === isNight) return;
    this.activeNightEnv = isNight;
    const chosen = isNight ? this.nightEnv : this.sunsetEnv;
    if (chosen) {
      scene.environment = chosen;
      scene.environmentIntensity = isNight ? 0.42 : 0.65;
    }
  }

  public applySettings(s: GameSettings): void {
    this.pendingSettings = s;
    this.renderScale = Math.max(0.6, Math.min(1.5, s.renderScale));
    const pr = Math.min(window.devicePixelRatio || 1, 2) * this.renderScale;
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = s.shadows;
    if (this.composer) {
      this.composer.setPixelRatio(pr);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = s.bloom;
    }
    if (this.outlinePass) {
      this.outlinePass.enabled = s.outlines;
    }
  }

  public toggleGraphicsStyle(): GraphicsStyle {
    this.style = this.style === 'huke_vn' ? 'clean_anime' : 'huke_vn';
    if (this.animeShaderPass) {
      this.animeShaderPass.uniforms.uGrainIntensity.value = this.style === 'huke_vn' ? 0.032 : 0.0;
      this.animeShaderPass.uniforms.uTintStrength.value = this.style === 'huke_vn' ? 1.0 : 0.25;
    }
    return this.style;
  }

  public captureScreenshot(): string {
    return this.renderer.domElement.toDataURL('image/png');
  }

  public render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, elapsed = 0): void {
    if (!this.envInitialized) {
      this.envInitialized = true;
      const envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.55;

      const rgbe = new RGBELoader();
      rgbe.load('/assets/hdri/sunset.hdr', (hdr) => {
        this.sunsetEnv = this.pmremGenerator.fromEquirectangular(hdr).texture;
        hdr.dispose();
        if (!this.activeNightEnv) {
          scene.environment = this.sunsetEnv;
          scene.environmentIntensity = 0.65;
        }
      });
      rgbe.load('/assets/hdri/night.hdr', (hdr) => {
        this.nightEnv = this.pmremGenerator.fromEquirectangular(hdr).texture;
        hdr.dispose();
        if (this.activeNightEnv) {
          scene.environment = this.nightEnv;
          scene.environmentIntensity = 0.42;
        }
      });
    }
    const composer = this.ensureComposer(scene, camera);
    if (this.animeShaderPass) {
      this.animeShaderPass.uniforms.uTime.value = elapsed;
    }
    composer.render();
  }
}
