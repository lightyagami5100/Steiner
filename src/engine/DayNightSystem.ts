import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { disableOutline } from './AnimeMaterials';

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
  public readonly sunDirection = new THREE.Vector3(0.4, 0.7, 0.3);
  private sky: Sky;
  private starPoints: THREE.Points;
  private starMat: THREE.PointsMaterial;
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

    // Three.js Preetham physical atmospheric scattering Sky dome
    this.sky = new Sky();
    this.sky.scale.setScalar(650);
    disableOutline(this.sky.material);
    scene.add(this.sky);

    // Crisp night starfield dome
    const starCount = 360;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 260;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = disableOutline(
      new THREE.PointsMaterial({ color: '#e6f0ff', size: 1.4, transparent: true, opacity: 0, depthWrite: false })
    );
    this.starPoints = new THREE.Points(starGeo, this.starMat);
    scene.add(this.starPoints);
  }

  public registerStreetLight(light: THREE.PointLight, emissiveMesh?: THREE.Mesh, maxIntensity = 6.5): void {
    this.streetLights.push({ light, emissiveMesh, maxIntensity });
  }

  public update(
    timeMinutes: number,
    playerPos: THREE.Vector3,
    isIndoors: boolean,
    weather: WeatherLightInput = { overcast: 0, rainIntensity: 0, thunderFlash: 0 }
  ): { isDay: boolean; neonFactor: number; isNight: boolean } {
    const hour = (timeMinutes / 60) % 24;
    this.sky.visible = !isIndoors;
    this.starPoints.visible = !isIndoors;
    this.sky.position.copy(playerPos);
    this.starPoints.position.copy(playerPos);

    const isDay = hour >= 6 && hour < 19;
    const isNight = hour >= 19.3 || hour < 5.5;

    if (isIndoors) {
      this.fog.density = 0.0;
      this.sunLight.intensity = 0.85;
      this.sunLight.position.set(playerPos.x + 4, 14, playerPos.z + 4);
      this.sunLight.target.position.copy(playerPos);
      this.hemiLight.intensity = 1.05;
      this.hemiLight.color.set('#fff1db');
      this.hemiLight.groundColor.set('#3e352d');
      return { isDay, neonFactor: 0.45, isNight };
    }

    const sunAngle = ((hour - 6) / 13) * Math.PI;
    const elevation = Math.sin(sunAngle);
    const azimuthX = Math.cos(sunAngle) * 80;
    const sunY = Math.max(-18, elevation * 95);
    const sunZ = 38;

    this.sunLight.position.set(playerPos.x + azimuthX, sunY, playerPos.z + sunZ);
    this.sunLight.target.position.copy(playerPos);
    this.sunDirection.set(azimuthX, Math.max(-4, sunY), sunZ).normalize();

    const skyUniforms = this.sky.material.uniforms;
    skyUniforms['sunPosition'].value.copy(this.sunDirection);
    skyUniforms['turbidity'].value = 4.5 + weather.overcast * 10.0;
    skyUniforms['rayleigh'].value = isNight ? 0.25 : hour >= 16.5 ? 2.6 : 1.55;
    skyUniforms['mieCoefficient'].value = 0.005 + weather.overcast * 0.025;
    skyUniforms['mieDirectionalG'].value = 0.82;

    let fogHex = '#ebe2d0';
    let fogDensity = 0.0042;
    let sunIntensity = 2.05;
    let hemiIntensity = 0.98;
    let neonFactor = 0.08;

    if (hour >= 16.5 && hour < 19.3) {
      const t = (hour - 16.5) / 2.8;
      fogHex = t < 0.5 ? '#e39e6d' : '#5c3c48';
      fogDensity = 0.0048;
      sunIntensity = Math.max(0.45, 1.85 * (1 - t * 0.85));
      this.sunLight.color.set('#ffbd80');
      hemiIntensity = 0.72;
      neonFactor = Math.min(1, t * 1.2);
    } else if (isNight) {
      fogHex = '#0b1024';
      fogDensity = 0.0055;
      sunIntensity = 0.28;
      this.sunLight.color.set('#7fa2ff');
      hemiIntensity = 0.38;
      neonFactor = 1.0;
    } else if (hour >= 5.5 && hour < 7.5) {
      const t = (hour - 5.5) / 2.0;
      fogHex = '#ebd8c8';
      sunIntensity = 0.75 + t * 1.2;
      hemiIntensity = 0.65 + t * 0.3;
      neonFactor = Math.max(0.1, 1 - t);
    } else {
      this.sunLight.color.set('#fff4dc');
    }

    this.starMat.opacity = isNight && weather.overcast < 0.4 ? 0.85 : 0;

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

    return { isDay, neonFactor, isNight };
  }
}
