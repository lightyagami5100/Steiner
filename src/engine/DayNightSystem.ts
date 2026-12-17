import * as THREE from 'three';
import { disableOutline } from './AnimeMaterials';
import { loadWorldTexture } from './AssetTextures';

export interface LightEmitter {
  light: THREE.PointLight;
  emissiveMesh?: THREE.Mesh;
  maxIntensity: number;
}

export interface WeatherLightInput {
  overcast: number;
  rainIntensity: number;
  thunderFlash: number;
}

export class DayNightSystem {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSkyTex: { value: THREE.Texture };
    uCloudMix: { value: number };
    uOvercast: { value: number };
  };
  private streetLights: LightEmitter[] = [];
  private fog: THREE.FogExp2;

  constructor(scene: THREE.Scene) {
    this.fog = new THREE.FogExp2('#e8dec9', 0.0042);
    scene.fog = this.fog;

    this.hemiLight = new THREE.HemisphereLight('#fff4de', '#5f687a', 0.95);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d4', 2.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 220;
    const d = 74;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    const cloudTex = loadWorldTexture('tex_sky_clouds.jpg', { repeatX: 2, repeatY: 1 });
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#2c6fb8') },
      uHorizonColor: { value: new THREE.Color('#f4e2c2') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
      uSkyTex: { value: cloudTex },
      uCloudMix: { value: 0.72 },
      uOvercast: { value: 0.0 }
    };

    const skyMat = disableOutline(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: `
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
        fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform sampler2D uSkyTex;
        uniform float uCloudMix;
        uniform float uOvercast;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 1.15, 0.0, 1.0);
          vec3 baseSky = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          vec3 paintedClouds = texture2D(uSkyTex, vec2(vUv.x * 2.0, clamp(vUv.y * 1.1, 0.05, 0.95))).rgb;
          vec3 tintedClouds = paintedClouds * mix(vec3(1.0), uHorizonColor * 1.15, 0.45);
          float cloudBand = smoothstep(0.02, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.92, dir.y));
          vec3 col = mix(baseSky, tintedClouds, cloudBand * uCloudMix);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float clearFactor = 1.0 - clamp(uOvercast, 0.0, 0.95);
          col += vec3(1.0, 0.85, 0.55) * pow(sunDot, 28.0) * 0.65 * clearFactor;
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.997, 0.9995, sunDot) * clearFactor;
          vec3 stormSky = mix(vec3(0.32, 0.36, 0.43), vec3(0.18, 0.21, 0.28), h);
          col = mix(col, stormSky, uOvercast * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `
      })
    );
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), skyMat);
    scene.add(this.skyMesh);
  }

  public registerStreetLight(light: THREE.PointLight, emissiveMesh?: THREE.Mesh, maxIntensity = 6.5): void {
    this.streetLights.push({ light, emissiveMesh, maxIntensity });
  }

  public update(
    timeMinutes: number,
    playerPos: THREE.Vector3,
    isIndoors: boolean,
    weather: WeatherLightInput = { overcast: 0, rainIntensity: 0, thunderFlash: 0 }
  ): { isDay: boolean; neonFactor: number } {
    const hour = (timeMinutes / 60) % 24;
    this.skyMesh.visible = !isIndoors;
    this.skyMesh.position.copy(playerPos);

    if (isIndoors) {
      this.fog.density = 0.0;
      this.sunLight.intensity = 0.85;
      this.sunLight.position.set(playerPos.x + 4, 14, playerPos.z + 4);
      this.sunLight.target.position.copy(playerPos);
      this.hemiLight.intensity = 1.05;
      this.hemiLight.color.set('#fff1db');
      this.hemiLight.groundColor.set('#3e352d');
      return { isDay: hour >= 6 && hour < 19, neonFactor: 0.45 };
    }

    const sunAngle = ((hour - 6) / 13) * Math.PI;
    const elevation = Math.sin(sunAngle);
    const azimuthX = Math.cos(sunAngle) * 80;
    const sunY = Math.max(-25, elevation * 95);
    const sunZ = 38;

    this.sunLight.position.set(playerPos.x + azimuthX, sunY, playerPos.z + sunZ);
    this.sunLight.target.position.copy(playerPos);
    this.skyUniforms.uSunDir.value.set(azimuthX, sunY, sunZ).normalize();

    const isDay = hour >= 6 && hour < 19;
    let topHex = '#5686b8';
    let horHex = '#f5ead6';
    let fogHex = '#ebe2d0';
    let fogDensity = 0.0044;
    let sunIntensity = 2.05;
    let hemiIntensity = 0.98;
    let neonFactor = 0.08;

    if (hour >= 16.5 && hour < 19.3) {
      const t = (hour - 16.5) / 2.8;
      topHex = t < 0.5 ? '#5c4b6e' : '#241f3b';
      horHex = t < 0.5 ? '#f09c60' : '#c25b4e';
      fogHex = t < 0.5 ? '#e39e6d' : '#5c3c48';
      fogDensity = 0.0048;
      sunIntensity = Math.max(0.45, 1.85 * (1 - t * 0.85));
      this.sunLight.color.set('#ffbd80');
      hemiIntensity = 0.72;
      neonFactor = Math.min(1, t * 1.2);
    } else if (hour >= 19.3 || hour < 5.5) {
      topHex = '#070a18';
      horHex = '#141d3b';
      fogHex = '#0b1024';
      fogDensity = 0.0055;
      sunIntensity = 0.25;
      this.sunLight.color.set('#7fa2ff');
      hemiIntensity = 0.36;
      neonFactor = 1.0;
    } else if (hour >= 5.5 && hour < 7.5) {
      const t = (hour - 5.5) / 2.0;
      topHex = '#4874a8';
      horHex = '#f4d3b4';
      fogHex = '#ebd8c8';
      sunIntensity = 0.75 + t * 1.2;
      hemiIntensity = 0.65 + t * 0.3;
      neonFactor = Math.max(0.1, 1 - t);
    } else {
      this.sunLight.color.set('#fff4dc');
    }

    // Apply atmospheric haze & summer storm modulation
    const oc = weather.overcast;
    sunIntensity = sunIntensity * (1 - oc * 0.58) + weather.thunderFlash * 1.5;
    hemiIntensity = hemiIntensity * (1 - oc * 0.25) + weather.thunderFlash * 0.65;
    fogDensity += oc * 0.0022 + weather.rainIntensity * 0.0028;
    neonFactor = Math.min(1, neonFactor + weather.rainIntensity * 0.48);

    const fogColor = new THREE.Color(fogHex);
    const stormFog = new THREE.Color(isDay ? '#768292' : '#121826');
    fogColor.lerp(stormFog, oc * 0.68);
    if (weather.thunderFlash > 0.1) {
      fogColor.lerp(new THREE.Color('#cad8f0'), weather.thunderFlash * 0.35);
    }

    this.skyUniforms.uTopColor.value.set(topHex);
    this.skyUniforms.uHorizonColor.value.set(horHex);
    this.skyUniforms.uCloudMix.value = hour >= 19.3 || hour < 5.5 ? 0.12 : 0.72;
    this.skyUniforms.uOvercast.value = oc;

    this.fog.color.copy(fogColor);
    this.fog.density = fogDensity;
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.intensity = hemiIntensity;

    for (const item of this.streetLights) {
      item.light.intensity = neonFactor * item.maxIntensity;
      if (item.emissiveMesh) {
        const mat = item.emissiveMesh.material as THREE.MeshToonMaterial | THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.25 + neonFactor * 1.65;
      }
    }

    return { isDay, neonFactor };
  }
}
