import * as THREE from 'three';

export interface LightEmitter {
  light: THREE.PointLight;
  emissiveMesh?: THREE.Mesh;
  maxIntensity: number;
}

export class DayNightSystem {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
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
    const d = 70;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#2c6fb8') },
      uHorizonColor: { value: new THREE.Color('#f4e2c2') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) }
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 1.15, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.85, 0.55) * pow(sunDot, 28.0) * 0.65;
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.997, 0.9995, sunDot);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), skyMat);
    scene.add(this.skyMesh);
  }

  public registerStreetLight(light: THREE.PointLight, emissiveMesh?: THREE.Mesh, maxIntensity = 6.5): void {
    this.streetLights.push({ light, emissiveMesh, maxIntensity });
  }

  public update(timeMinutes: number, playerPos: THREE.Vector3, isIndoors: boolean): boolean {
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
      return hour >= 6 && hour < 19;
    }

    // Sun angle from 06:00 sunrise -> 12:30 zenith -> 18:45 sunset
    const sunAngle = ((hour - 6) / 13) * Math.PI;
    const elevation = Math.sin(sunAngle);
    const azimuthX = Math.cos(sunAngle) * 80;
    const sunY = Math.max(-25, elevation * 95);
    const sunZ = 38;

    this.sunLight.position.set(playerPos.x + azimuthX, sunY, playerPos.z + sunZ);
    this.sunLight.target.position.copy(playerPos);
    this.skyUniforms.uSunDir.value.set(azimuthX, sunY, sunZ).normalize();

    const isDay = hour >= 6 && hour < 19;
    let topHex = '#2a6bb8';
    let horHex = '#f5e2c4';
    let fogHex = '#ecdec8';
    let fogDensity = 0.0042;
    let sunIntensity = 2.05;
    let hemiIntensity = 0.95;
    let neonFactor = 0.08;

    if (hour >= 16.8 && hour < 19.3) {
      // Iconic Steins;Gate golden-crimson Tokyo summer dusk
      const t = (hour - 16.8) / 2.5;
      topHex = t < 0.5 ? '#354580' : '#181c3f';
      horHex = t < 0.5 ? '#f2854b' : '#b8494c';
      fogHex = t < 0.5 ? '#e0895c' : '#53354a';
      fogDensity = 0.005;
      sunIntensity = Math.max(0.35, 1.8 * (1 - t));
      hemiIntensity = 0.65;
      neonFactor = Math.min(1, t * 1.2);
    } else if (hour >= 19.3 || hour < 5.5) {
      // Neon Akihabara night
      topHex = '#070a18';
      horHex = '#141d3b';
      fogHex = '#0b1024';
      fogDensity = 0.0055;
      sunIntensity = 0.25;
      this.sunLight.color.set('#7fa2ff');
      hemiIntensity = 0.36;
      neonFactor = 1.0;
    } else if (hour >= 5.5 && hour < 7.5) {
      // Early summer morning
      const t = (hour - 5.5) / 2.0;
      topHex = '#295799';
      horHex = '#f4c7a4';
      fogHex = '#ebd1be';
      sunIntensity = 0.7 + t * 1.2;
      hemiIntensity = 0.6 + t * 0.3;
      neonFactor = Math.max(0.1, 1 - t);
    } else {
      // High summer sun-bleached Akihabara noon
      this.sunLight.color.set('#fff3d9');
    }

    this.skyUniforms.uTopColor.value.set(topHex);
    this.skyUniforms.uHorizonColor.value.set(horHex);
    this.fog.color.set(fogHex);
    this.fog.density = fogDensity;
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.intensity = hemiIntensity;

    for (const item of this.streetLights) {
      item.light.intensity = neonFactor * item.maxIntensity;
      if (item.emissiveMesh) {
        const mat = item.emissiveMesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.25 + neonFactor * 1.65;
      }
    }

    return isDay;
  }
}

