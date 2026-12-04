import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FLAVOR_PALETTE, FILLING_COLORS } from './svg.js';

function createMarbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#faf5f0';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(195, 175, 162, 0.35)';
  for (let i = 0; i < 16; i++) {
    ctx.lineWidth = 0.8 + Math.random() * 2.2;
    ctx.beginPath();
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 90;
      y += (Math.random() - 0.5) * 90;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPiedGeometry(radius = 0.72, tube = 0.1) {
  const geo = new THREE.TorusGeometry(radius, tube, 14, 48);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(y, x);
    const ruffle = Math.sin(angle * 22) * 0.025 + Math.cos(angle * 35) * 0.015;
    pos.setXYZ(i, x + Math.cos(angle) * ruffle, y + Math.sin(angle) * ruffle, z + Math.sin(angle * 18) * 0.014);
  }
  geo.computeVertexNormals();
  return geo;
}

export class MacaronScene3D {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 4 / 3, 0.1, 40);
    this.camera.position.set(0, 4.2, 4.4);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 6.5;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.enabled = false;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    this.camTargetPos = new THREE.Vector3(0, 4.2, 4.4);
    this.camTargetLook = new THREE.Vector3(0, 0.4, 0);
    this.currentLook = new THREE.Vector3(0, 0.4, 0);
    this.lastStep = -1;

    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.trayBounce = 0;
    this.trayVel = 0;
    this.capAnim = 0;
    this.smokeParticles = [];
    this.windParticles = [];

    this._setupLights();
    this._setupBench();
    this._setupMixStage();
    this._setupMatStage();
    this._setupOvenStage();
    this._setupServeStage();

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xfff9f2, 0xd8b49c, 1.15);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e6, 1.85);
    key.position.set(3.2, 6.2, 3.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0008;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffd2de, 0.6);
    rim.position.set(-4, 3, -3);
    this.scene.add(rim);
  }

  _setupBench() {
    const benchGeo = new THREE.CylinderGeometry(8, 8, 0.4, 48);
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xf4e3d3, roughness: 0.85, metalness: 0.02 });
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.y = -0.2;
    bench.receiveShadow = true;
    this.scene.add(bench);
  }

  _setupMixStage() {
    this.mixGroup = new THREE.Group();
    this.scene.add(this.mixGroup);

    // Copper bowl lathe profile
    const pts = [
      new THREE.Vector2(0.0, 0.05),
      new THREE.Vector2(0.85, 0.08),
      new THREE.Vector2(1.42, 0.65),
      new THREE.Vector2(1.58, 1.25),
      new THREE.Vector2(1.66, 1.28),
      new THREE.Vector2(1.55, 1.28),
      new THREE.Vector2(1.36, 0.68),
      new THREE.Vector2(0.78, 0.16),
      new THREE.Vector2(0.0, 0.14)
    ];
    const bowlGeo = new THREE.LatheGeometry(pts, 48);
    const bowlMat = new THREE.MeshStandardMaterial({
      color: 0xd98555,
      metalness: 0.82,
      roughness: 0.25
    });
    const bowl = new THREE.Mesh(bowlGeo, bowlMat);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    this.mixGroup.add(bowl);

    // Batter pool
    const batterGeo = new THREE.CylinderGeometry(1.26, 1.05, 0.28, 40);
    this.batterMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7a6ba,
      roughness: 0.55,
      clearcoat: 0.2,
      clearcoatRoughness: 0.35
    });
    this.batterMesh = new THREE.Mesh(batterGeo, this.batterMat);
    this.batterMesh.position.y = 0.42;
    this.batterMesh.receiveShadow = true;
    this.mixGroup.add(this.batterMesh);

    // Swirl ring on batter
    const swirlGeo = new THREE.TorusGeometry(0.65, 0.055, 10, 32, Math.PI * 1.35);
    this.swirlMat = new THREE.MeshPhysicalMaterial({ color: 0xffd0dc, roughness: 0.3, clearcoat: 0.4 });
    this.swirlMesh = new THREE.Mesh(swirlGeo, this.swirlMat);
    this.swirlMesh.rotation.x = Math.PI / 2;
    this.swirlMesh.position.y = 0.56;
    this.mixGroup.add(this.swirlMesh);

    // Mix-in flecks container
    this.mixinGroup = new THREE.Group();
    this.mixinGroup.position.y = 0.57;
    this.mixGroup.add(this.mixinGroup);

    // Spatula
    this.spatulaPivot = new THREE.Group();
    this.spatulaPivot.position.y = 0.58;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.075, 1.55, 16),
      new THREE.MeshStandardMaterial({ color: 0xe8c39e, roughness: 0.55 })
    );
    handle.position.set(0.45, 0.72, 0);
    handle.rotation.z = -0.35;
    handle.castShadow = true;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.48, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf27d96, roughness: 0.35 })
    );
    blade.position.set(0.18, 0.14, 0);
    blade.rotation.z = -0.35;
    blade.castShadow = true;
    this.spatulaPivot.add(handle, blade);
    this.mixGroup.add(this.spatulaPivot);
  }

  _setupMatStage() {
    this.matGroup = new THREE.Group();
    this.scene.add(this.matGroup);

    this.trayGroup = new THREE.Group();
    this.matGroup.add(this.trayGroup);

    // Aluminum tray
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.12, 2.7),
      new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 0.72, roughness: 0.32 })
    );
    tray.position.y = 0.06;
    tray.castShadow = true;
    tray.receiveShadow = true;
    tray.userData.hitRole = 'tray';
    this.trayGroup.add(tray);

    // Silicone mat
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.04, 2.35),
      new THREE.MeshStandardMaterial({ color: 0xfbe8ee, roughness: 0.75 })
    );
    mat.position.y = 0.14;
    mat.receiveShadow = true;
    mat.userData.hitRole = 'tray';
    this.trayGroup.add(mat);

    // Target zones (left = shell0, right = shell1)
    this.matHitTargets = [tray, mat];
    const ringGeo = new THREE.RingGeometry(0.62, 0.7, 36);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd89aa9, side: THREE.DoubleSide });
    [-1.02, 1.02].forEach((x, idx) => {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.165, 0);
      this.trayGroup.add(ring);

      const hitDisk = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 24),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitDisk.rotation.x = -Math.PI / 2;
      hitDisk.position.set(x, 0.17, 0);
      hitDisk.userData.hitRole = `shell${idx}`;
      this.trayGroup.add(hitDisk);
      this.matHitTargets.push(hitDisk);
    });

    // Two piped shell domes
    this.pipeShells = [];
    this.bubbleMeshes = [];
    const domeGeo = new THREE.SphereGeometry(0.68, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    [-1.02, 1.02].forEach((x) => {
      const matShell = new THREE.MeshPhysicalMaterial({
        color: 0xf7a6ba,
        roughness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1
      });
      const mesh = new THREE.Mesh(domeGeo, matShell);
      mesh.position.set(x, 0.16, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.trayGroup.add(mesh);
      this.pipeShells.push(mesh);

      const bGroup = new THREE.Group();
      bGroup.position.set(x, 0.16, 0);
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 12, 12),
          new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.5, opacity: 0.75, transparent: true })
        );
        const ang = i * 1.35;
        b.position.set(Math.cos(ang) * 0.28, 0.32, Math.sin(ang) * 0.22);
        bGroup.add(b);
      }
      this.trayGroup.add(bGroup);
      this.bubbleMeshes.push(bGroup);
    });

    // 3D Piping Bag
    this.pipingBag = new THREE.Group();
    const bagCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.35, 24),
      new THREE.MeshStandardMaterial({ color: 0xfffaf5, roughness: 0.65 })
    );
    bagCone.rotation.x = Math.PI;
    bagCone.position.y = 0.72;
    bagCone.castShadow = true;
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.035, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: 0xd0d6dc, metalness: 0.85, roughness: 0.2 })
    );
    tip.position.y = 0.02;
    this.pipingBag.add(bagCone, tip);
    this.pipingBag.position.set(-1.02, 0.85, 0);
    this.matGroup.add(this.pipingBag);

    // Wind streaks for resting stage
    this.windGroup = new THREE.Group();
    const windMat = new THREE.MeshBasicMaterial({ color: 0x99d0f2, transparent: true, opacity: 0.65 });
    for (let i = 0; i < 6; i++) {
      const streak = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.02), windMat);
      streak.position.set(-2 + i * 0.75, 0.85 + (i % 2) * 0.22, (i % 3 - 1) * 0.45);
      this.windGroup.add(streak);
      this.windParticles.push(streak);
    }
    this.matGroup.add(this.windGroup);
  }

  _setupOvenStage() {
    this.ovenGroup = new THREE.Group();
    this.scene.add(this.ovenGroup);

    // Oven shell
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 3.0, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x3b2a24, roughness: 0.75 })
    );
    back.position.set(0, 1.4, -1.4);
    this.ovenGroup.add(back);

    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.1, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x9aa2ac, metalness: 0.7, roughness: 0.35 })
    );
    sheet.position.y = 0.25;
    sheet.receiveShadow = true;
    this.ovenGroup.add(sheet);

    // Heating coil + glow light
    this.coilMat = new THREE.MeshStandardMaterial({
      color: 0x552211,
      emissive: 0xff6b2b,
      emissiveIntensity: 1.0,
      roughness: 0.4
    });
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 16), this.coilMat);
    coil.rotation.z = Math.PI / 2;
    coil.position.set(0, 2.35, -0.2);
    this.ovenGroup.add(coil);

    this.ovenLight = new THREE.PointLight(0xff7b33, 2.5, 7);
    this.ovenLight.position.set(0, 2.1, 0.2);
    this.ovenGroup.add(this.ovenLight);

    // Two baking shells + 3D ruffled Pied
    const domeGeo = new THREE.SphereGeometry(0.7, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const piedGeo = createPiedGeometry(0.66, 0.09);
    this.ovenShells = [];
    this.ovenPieds = [];
    this.ovenCracks = [];

    [-0.95, 0.95].forEach((x) => {
      const sMat = new THREE.MeshPhysicalMaterial({ color: 0xf7a6ba, roughness: 0.42, clearcoat: 0.2 });
      const dome = new THREE.Mesh(domeGeo, sMat);
      dome.position.set(x, 0.3, 0);
      dome.castShadow = true;
      this.ovenGroup.add(dome);
      this.ovenShells.push(dome);

      const pMat = new THREE.MeshStandardMaterial({ color: 0xf393ab, roughness: 0.78 });
      const pied = new THREE.Mesh(piedGeo, pMat);
      pied.rotation.x = Math.PI / 2;
      pied.position.set(x, 0.36, 0);
      pied.castShadow = true;
      this.ovenGroup.add(pied);
      this.ovenPieds.push(pied);

      const crack = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.04, 0.045),
        new THREE.MeshBasicMaterial({ color: 0x3b1f16 })
      );
      crack.position.set(x, 0.72, 0.15);
      crack.rotation.z = 0.25;
      crack.visible = false;
      this.ovenGroup.add(crack);
      this.ovenCracks.push(crack);
    });

    // Smoke spheres pool
    const smokeGeo = new THREE.SphereGeometry(0.14, 10, 10);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0x453a36, transparent: true, opacity: 0 });
      const s = new THREE.Mesh(smokeGeo, m);
      s.position.set((Math.random() - 0.5) * 2.2, 0.8 + i * 0.18, 0);
      this.ovenGroup.add(s);
      this.smokeParticles.push({ mesh: s, phase: Math.random() * 10 });
    }
  }

  _setupServeStage() {
    this.serveGroup = new THREE.Group();
    this.scene.add(this.serveGroup);

    // Marble plate
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.5, 0.12, 48),
      new THREE.MeshStandardMaterial({ map: createMarbleTexture(), roughness: 0.25, metalness: 0.05 })
    );
    plate.position.y = 0.06;
    plate.receiveShadow = true;
    plate.castShadow = true;
    this.serveGroup.add(plate);

    this.macaronRoot = new THREE.Group();
    this.macaronRoot.position.y = 0.12;
    this.serveGroup.add(this.macaronRoot);

    const domeGeo = new THREE.SphereGeometry(0.82, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const piedGeo = createPiedGeometry(0.78, 0.095);

    this.serveShellMat = new THREE.MeshPhysicalMaterial({ color: 0xf7a6ba, roughness: 0.4, clearcoat: 0.25 });
    this.servePiedMat = new THREE.MeshStandardMaterial({ color: 0xf393ab, roughness: 0.76 });

    // Bottom shell (flipped)
    this.bottomShell = new THREE.Mesh(domeGeo, this.serveShellMat);
    this.bottomShell.rotation.x = Math.PI;
    this.bottomShell.position.y = 0.38;
    this.bottomShell.scale.y = 0.48;
    this.bottomShell.castShadow = true;
    this.macaronRoot.add(this.bottomShell);

    this.bottomPied = new THREE.Mesh(piedGeo, this.servePiedMat);
    this.bottomPied.rotation.x = Math.PI / 2;
    this.bottomPied.position.y = 0.41;
    this.macaronRoot.add(this.bottomPied);

    // Filling cylinder
    this.fillingMat = new THREE.MeshPhysicalMaterial({ color: 0x47281e, roughness: 0.28, clearcoat: 0.4 });
    this.fillingMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.34, 36), this.fillingMat);
    this.fillingMesh.castShadow = true;
    this.macaronRoot.add(this.fillingMesh);

    // Overflow drips
    this.oozeGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), this.fillingMat);
      drip.position.set(Math.cos(ang) * 0.78, 0.48, Math.sin(ang) * 0.78);
      this.oozeGroup.add(drip);
    }
    this.macaronRoot.add(this.oozeGroup);

    // Top shell group
    this.topShellGroup = new THREE.Group();
    this.topShell = new THREE.Mesh(domeGeo, this.serveShellMat);
    this.topShell.scale.y = 0.56;
    this.topShell.castShadow = true;
    this.topPied = new THREE.Mesh(piedGeo, this.servePiedMat);
    this.topPied.rotation.x = Math.PI / 2;
    this.topPied.position.y = -0.02;

    this.serveCrack = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.04, 0.045),
      new THREE.MeshBasicMaterial({ color: 0x3b1f16 })
    );
    this.serveCrack.position.set(0, 0.36, 0.25);
    this.serveCrack.visible = false;

    this.topShellGroup.add(this.topShell, this.topPied, this.serveCrack);
    this.macaronRoot.add(this.topShellGroup);

    // Garnishes group attached to topShellGroup
    this.garnishGroup = new THREE.Group();
    this.topShellGroup.add(this.garnishGroup);
    this._buildGarnishes();
  }

  _buildGarnishes() {
    // Gold leaf
    this.goldMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({ color: 0xffd54a, metalness: 0.95, roughness: 0.15 })
    );
    this.goldMesh.scale.set(1.3, 0.2, 0.9);
    this.goldMesh.position.set(0.1, 0.46, 0.05);

    // Sprinkles
    this.sprinklesGroup = new THREE.Group();
    const spColors = [0xff6b9d, 0xffd166, 0x6ec6ff, 0x95e06c];
    for (let i = 0; i < 12; i++) {
      const ang = i * 0.55;
      const rad = 0.22 + (i % 3) * 0.16;
      const cap = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.025, 0.08, 4, 8),
        new THREE.MeshStandardMaterial({ color: spColors[i % spColors.length], roughness: 0.3 })
      );
      cap.position.set(Math.cos(ang) * rad, 0.44 - rad * 0.15, Math.sin(ang) * rad);
      cap.rotation.set(Math.PI / 2, ang, 0.4);
      this.sprinklesGroup.add(cap);
    }

    // Berry crunch
    this.berryGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const ang = i * 0.82;
      const rad = 0.2 + (i % 2) * 0.22;
      const chunk = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.045, 0),
        new THREE.MeshStandardMaterial({ color: 0xc91e4a, roughness: 0.65 })
      );
      chunk.position.set(Math.cos(ang) * rad, 0.44 - rad * 0.14, Math.sin(ang) * rad);
      this.berryGroup.add(chunk);
    }

    // Powdered sugar
    this.sugarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.015, 28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, roughness: 0.95 })
    );
    this.sugarMesh.position.y = 0.44;

    // Icing drizzle tube
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 0.36, -0.15),
      new THREE.Vector3(-0.2, 0.45, 0.22),
      new THREE.Vector3(0.08, 0.47, -0.18),
      new THREE.Vector3(0.32, 0.43, 0.2),
      new THREE.Vector3(0.5, 0.34, -0.05)
    ]);
    this.icingMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.024, 8, false),
      new THREE.MeshPhysicalMaterial({ color: 0xfff8fc, roughness: 0.2, clearcoat: 0.6 })
    );

    this.garnishGroup.add(this.goldMesh, this.sprinklesGroup, this.berryGroup, this.sugarMesh, this.icingMesh);
  }

  triggerShake(intensity = 0.08) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = 0.24;
  }

  triggerTrayBounce() {
    this.trayVel = 0.22;
    this.triggerShake(0.05);
  }

  hitTestMat(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.matHitTargets, false);
    if (!hits.length) return null;
    for (const h of hits) {
      if (h.object.userData.hitRole === 'shell0' || h.object.userData.hitRole === 'shell1') {
        return h.object.userData.hitRole;
      }
    }
    return hits[0].object.userData.hitRole || null;
  }

  _getBakedColor(state) {
    const pal = FLAVOR_PALETTE[state.flavor] || FLAVOR_PALETTE.vanilla;
    const base = new THREE.Color(pal.base);
    const pied = new THREE.Color(pal.pied);
    const b = state.bakeProgress;
    if (b > 62 && b <= 85) {
      const t = ((b - 62) / 23) * 0.55;
      base.lerp(new THREE.Color('#b9783e'), t);
      pied.lerp(new THREE.Color('#a66832'), t);
    } else if (b > 85) {
      const t = Math.min(1, (b - 85) / 25);
      base.lerp(new THREE.Color('#b9783e'), 0.55).lerp(new THREE.Color('#221c1a'), t);
      pied.lerp(new THREE.Color('#a66832'), 0.55).lerp(new THREE.Color('#1a1514'), t);
    }
    return { base, pied };
  }

  update(dt, state) {
    // Switch visible stage & camera preset on step change
    if (state.step !== this.lastStep) {
      if (this.lastStep === 4 && state.step !== 4) {
        this.currentLook.copy(this.controls.target);
      }
      this.lastStep = state.step;
      this.mixGroup.visible = state.step === 0;
      this.matGroup.visible = state.step === 1 || state.step === 2;
      this.ovenGroup.visible = state.step === 3;
      this.serveGroup.visible = state.step === 4;

      this.controls.enabled = state.step === 4;
      this.container.classList.toggle('is-orbit', state.step === 4);

      if (state.step === 0) {
        this.camTargetPos.set(0, 3.8, 3.6);
        this.camTargetLook.set(0, 0.45, 0);
      } else if (state.step === 1 || state.step === 2) {
        this.camTargetPos.set(0, 3.9, 3.9);
        this.camTargetLook.set(0, 0.25, 0);
      } else if (state.step === 3) {
        this.camTargetPos.set(0, 1.85, 4.4);
        this.camTargetLook.set(0, 0.85, 0);
      } else {
        this.capAnim = state.capped ? 1 : 0;
        this.camTargetPos.set(0, 2.25, 3.55);
        this.camTargetLook.set(0, 0.55, 0);
        this.controls.target.set(0, 0.55, 0);
        this.camera.position.set(0, 2.25, 3.55);
      }
    }

    // Smooth camera lerp when OrbitControls is inactive
    if (!this.controls.enabled) {
      const lerpAlpha = Math.min(1, dt * 6);
      this.camera.position.lerp(this.camTargetPos, lerpAlpha);
      this.currentLook.lerp(this.camTargetLook, lerpAlpha);
      this.camera.lookAt(this.currentLook);
    } else {
      this.controls.update();
    }

    // Camera micro-shake
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const s = this.shakeIntensity * (this.shakeTime / 0.24);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    const pal = FLAVOR_PALETTE[state.flavor] || FLAVOR_PALETTE.vanilla;

    // Stage 0 update
    if (state.step === 0) {
      this.batterMat.color.set(pal.base);
      this.swirlMat.color.set(pal.hi);
      const smooth = Math.min(1, state.mixProgress / 65);
      this.batterMat.roughness = 0.65 - smooth * 0.45;
      this.batterMat.clearcoat = 0.15 + smooth * 0.65;
      this.spatulaPivot.rotation.y = (state.stirAngle * Math.PI) / 180;
      this.swirlMesh.rotation.z = (state.stirAngle * Math.PI) / 180;

      // Sync mix-in flecks using shared geometry & cached materials
      const key = state.mixins.join(',');
      if (this._lastMixinKey !== key) {
        this._lastMixinKey = key;
        this.mixinGroup.clear();
        if (!this._fleckGeo) {
          this._fleckGeo = new THREE.BoxGeometry(0.06, 0.03, 0.06);
          this._fleckMats = {
            chili: new THREE.MeshStandardMaterial({ color: 0xd92b2b, roughness: 0.3 }),
            goldDust: new THREE.MeshStandardMaterial({ color: 0xf7cf46, roughness: 0.2, metalness: 0.8 }),
            seaSalt: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
            poppingCandy: new THREE.MeshStandardMaterial({ color: 0x5cc8ff, roughness: 0.3 })
          };
        }
        state.mixins.forEach((m, idx) => {
          const mat = this._fleckMats[m] || this._fleckMats.seaSalt;
          for (let j = 0; j < 6; j++) {
            const fleck = new THREE.Mesh(this._fleckGeo, mat);
            const ang = idx * 1.4 + j * 1.05;
            const rad = 0.25 + (j % 3) * 0.28;
            fleck.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
            this.mixinGroup.add(fleck);
          }
        });
      }
      this.mixinGroup.rotation.y = this.swirlMesh.rotation.z * 0.6;
    }

    // Stage 1 & 2 update
    if (state.step === 1 || state.step === 2) {
      // Tray bounce physics
      this.trayVel -= this.trayBounce * 180 * dt;
      this.trayVel *= Math.exp(-12 * dt);
      this.trayBounce += this.trayVel * dt * 10;
      this.trayGroup.position.y = Math.max(0, this.trayBounce);

      const spread = state.mixProgress > 75 ? 1.2 : 1;
      const flat = state.mixProgress > 75 ? 0.55 : 1;
      const skinT = state.step === 2 ? state.skinProgress / 100 : 0;

      this.pipeShells.forEach((mesh, idx) => {
        const sz = state.shellSizes[idx];
        mesh.visible = sz > 1;
        const s = (0.25 + (sz / 100) * 0.95) * spread;
        mesh.scale.set(s, (0.22 + (sz / 100) * 0.42) * flat, s);
        mesh.material.color.set(pal.base);
        mesh.material.roughness = 0.1 + skinT * 0.36;
        mesh.material.clearcoat = 0.92 - skinT * 0.65;

        const bGrp = this.bubbleMeshes[idx];
        bGrp.visible = sz >= 10 && state.bubbles > 0;
        bGrp.children.forEach((b, bIdx) => {
          b.visible = bIdx < state.bubbles;
        });
      });

      this.pipingBag.visible = state.step === 1;
      if (state.step === 1) {
        const targetX = state.activeShell === 0 ? -1.02 : 1.02;
        this.pipingBag.position.x += (targetX - this.pipingBag.position.x) * Math.min(1, dt * 14);
        const targetY = state.isPiping ? 0.52 : 0.92;
        this.pipingBag.position.y += (targetY - this.pipingBag.position.y) * Math.min(1, dt * 14);
      }

      this.windGroup.visible = state.step === 2 && state.isFanning;
      if (this.windGroup.visible) {
        this.windParticles.forEach((w) => {
          w.position.x += dt * 4.5;
          if (w.position.x > 2.2) w.position.x = -2.2;
        });
      }
    }

    // Stage 3 update (Oven)
    if (state.step === 3) {
      const { base, pied } = this._getBakedColor(state);
      const puff = 0.45 + Math.min(0.28, (state.bakeProgress / 65) * 0.24);
      const flat = state.mixProgress > 75 ? 0.55 : 1;
      const piedScale = Math.min(1.4, (state.piedGrowth / 100) * 1.4);

      this.coilMat.emissiveIntensity = state.heat === 'hi' ? 2.4 : state.heat === 'mid' ? 1.2 : 0.55;
      this.ovenLight.intensity = state.heat === 'hi' ? 4.2 : state.heat === 'mid' ? 2.5 : 1.3;

      this.ovenShells.forEach((dome, i) => {
        const sz = (0.45 + (state.shellSizes[i] / 100) * 0.72);
        dome.scale.set(sz, puff * flat * sz, sz);
        dome.position.y = 0.3 + piedScale * 0.14;
        dome.material.color.copy(base);

        const pMesh = this.ovenPieds[i];
        pMesh.visible = piedScale > 0.08;
        pMesh.scale.set(sz, sz, Math.max(0.2, piedScale));
        pMesh.material.color.copy(pied);

        this.ovenCracks[i].visible = state.cracked;
        this.ovenCracks[i].scale.setScalar(sz);
        this.ovenCracks[i].position.y = dome.position.y + puff * flat * sz * 0.52;
      });

      this.smokeParticles.forEach((sp) => {
        if (state.bakeProgress > 70) {
          sp.phase += dt * 2.2;
          sp.mesh.position.y = 0.7 + (sp.phase % 2.1);
          sp.mesh.material.opacity = Math.sin(((sp.phase % 2.1) / 2.1) * Math.PI) * 0.45;
        } else {
          sp.mesh.material.opacity = 0;
        }
      });
    }

    // Stage 4 update (Serve & 360° Orbit)
    if (state.step === 4) {
      const { base, pied } = this._getBakedColor(state);
      this.serveShellMat.color.copy(base);
      this.servePiedMat.color.copy(pied);

      const avgSize = (state.shellSizes[0] + state.shellSizes[1]) / 2 || 55;
      const macScale = avgSize < 34 ? 0.72 : avgSize > 78 ? 1.24 : 1;
      this.macaronRoot.scale.setScalar(macScale);

      const piedH = (state.piedGrowth / 100) * 1.1;
      this.bottomPied.visible = piedH > 0.08;
      this.bottomPied.scale.z = Math.max(0.2, piedH);
      this.topPied.visible = piedH > 0.08;
      this.topPied.scale.z = Math.max(0.2, piedH);

      const fillCol = FILLING_COLORS[state.filling] || FILLING_COLORS.ganache;
      this.fillingMat.color.set(fillCol);
      const fillH = Math.max(0.02, (state.fillingAmount / 100) * 0.36);
      this.fillingMesh.visible = state.fillingAmount > 4;
      this.fillingMesh.scale.y = fillH / 0.34;
      this.fillingMesh.position.y = 0.42 + fillH * 0.5;
      this.oozeGroup.visible = state.fillingAmount > 82;

      const targetCap = state.capped ? 1 : 0;
      this.capAnim += (targetCap - this.capAnim) * Math.min(1, dt * 10);
      const closedY = 0.44 + (state.fillingAmount > 4 ? fillH : 0.02);
      const openY = 1.38;
      this.topShellGroup.position.y = openY + (closedY - openY) * this.capAnim;
      this.serveCrack.visible = state.cracked;

      this.goldMesh.visible = state.garnishes.includes('goldLeaf');
      this.sprinklesGroup.visible = state.garnishes.includes('sprinkles');
      this.berryGroup.visible = state.garnishes.includes('berryCrunch');
      this.sugarMesh.visible = state.garnishes.includes('powderedSugar');
      this.icingMesh.visible = state.garnishes.includes('icing');
    }

    this.renderer.render(this.scene, this.camera);
  }
}
