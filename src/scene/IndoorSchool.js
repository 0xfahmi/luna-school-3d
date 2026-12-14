import * as THREE from 'three';
import {
  createWoodFloorTexture,
  createTileFloorTexture,
  createWallTexture,
  createChalkboardTexture,
} from './ProceduralTextures.js';

export class IndoorSchool {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.sunShafts = [];
    this.ledPanels = [];
    this.ceilingLights = [];
    this.timePreset = 'morning';
    this._buildIndoorCampus();
  }

  _box(w, h, d, x, y, z, mat, collide = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (collide) {
      this.colliders.push({
        minX: x - w / 2 - 0.32,
        maxX: x + w / 2 + 0.32,
        minZ: z - d / 2 - 0.32,
        maxZ: z + d / 2 + 0.32,
      });
    }
    return mesh;
  }

  _buildIndoorCampus() {
    const woodTex = createWoodFloorTexture(6, 5);
    const tileTex = createTileFloorTexture(10, 6);
    const wallTex = createWallTexture(4);
    const boardTex = createChalkboardTexture();

    const woodFloorMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82, metalness: 0.0 });
    const tileFloorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.78, metalness: 0.0 });
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
    const woodDeskMat = new THREE.MeshStandardMaterial({ color: 0xc2864f, roughness: 0.55 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
    const lockerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.55 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.5,
    });
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff7ed,
      emissiveIntensity: 1.5,
    });

    // === FLOORS ===
    // Classroom 10-A (left/center-left: x -9 to 2, z -10 to 4)
    this._box(11.5, 0.2, 14.5, -3.25, -0.1, -3, woodFloorMat, false);
    // Corridor & Indoor Lounge/Canteen (x 2.5 to 13, z -10 to 4)
    this._box(11.5, 0.2, 14.5, 8.25, -0.1, -3, tileFloorMat, false);

    // === CEILING & LED PANELS ===
    this._box(23.5, 0.25, 15, 2.5, 4.1, -3, ceilingMat, false);
    [[-5, -6], [-5, 0], [0, -6], [0, 0], [7, -6], [7, 0]].forEach(([lx, lz]) => {
      const panel = this._box(1.8, 0.06, 0.7, lx, 3.96, lz, ledMat, false);
      panel.castShadow = false;
      this.ledPanels.push(panel);

      const pl = new THREE.PointLight(0xfffbeb, 1.35, 11, 1.8);
      pl.position.set(lx, 3.7, lz);
      this.scene.add(pl);
      this.ceilingLights.push(pl);
    });

    // === PERIMETER WALLS ===
    this._box(23.5, 4.0, 0.35, 2.5, 2.0, -10.2, wallMat); // Back wall
    this._box(23.5, 4.0, 0.35, 2.5, 2.0, 4.2, wallMat);   // Front wall
    this._box(0.35, 4.0, 14.8, 14.0, 2.0, -3.0, wallMat); // Right wall

    // Left Window Wall (x = -9.0) with 3 tall glass windows
    this._box(0.35, 1.0, 14.8, -9.0, 0.5, -3.0, wallMat);  // Lower wall
    this._box(0.35, 0.8, 14.8, -9.0, 3.6, -3.0, wallMat, false); // Upper header
    [-9.8, -5.0, -0.5, 3.8].forEach((wz) => {
      this._box(0.4, 2.4, 0.7, -9.0, 2.0, wz, wallMat); // Window pillars
    });
    // Glass panes + Sunbeams streaming inside!
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    [-7.4, -2.7, 1.65].forEach((wz) => {
      this._box(0.06, 2.3, 3.8, -9.0, 2.0, wz, glassMat, false);
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.5), shaftMat);
      shaft.position.set(-5.8, 1.45, wz);
      shaft.rotation.order = 'YXZ';
      shaft.rotation.y = Math.PI / 2;
      shaft.rotation.x = -0.78;
      this.scene.add(shaft);
      this.sunShafts.push(shaft);
    });

    // Partition Wall between Classroom (x=2.5) and Corridor/Lounge (with wide open doorway)
    this._box(0.3, 4.0, 5.2, 2.5, 2.0, -7.6, wallMat);
    this._box(0.3, 4.0, 4.6, 2.5, 2.0, 1.9, wallMat);
    this._box(0.3, 1.1, 4.6, 2.5, 3.45, -2.7, wallMat, false);

    // === CLASSROOM FURNITURE ===
    // Chalkboard + Frame
    this._box(5.2, 1.8, 0.12, -3.2, 2.05, -9.95, darkMetalMat, false);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.9, 1.55),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.65 })
    );
    board.position.set(-3.2, 2.05, -9.88);
    this.scene.add(board);

    // Teacher Podium & Desk
    this._box(2.0, 0.82, 0.95, -3.2, 0.41, -7.8, woodDeskMat);
    this._box(0.45, 0.25, 0.05, -2.6, 0.98, -7.8, darkMetalMat, false); // Monitor

    // 6 Student Desks & Chairs
    [-5.6, -3.2, -0.8].forEach((dx) => {
      [-5.2, -2.5].forEach((dz) => {
        this._box(1.15, 0.72, 0.65, dx, 0.36, dz, woodDeskMat);
        this._box(0.52, 0.42, 0.48, dx, 0.21, dz + 0.68, darkMetalMat, false);
        this._box(0.52, 0.42, 0.06, dx, 0.62, dz + 0.9, woodDeskMat, false);
      });
    });

    // Bookshelf & Indoor Plant
    this._box(0.55, 2.2, 1.8, -8.5, 1.1, -8.5, woodDeskMat);
    this._box(0.45, 0.45, 0.45, -8.3, 0.22, 2.8, new THREE.MeshStandardMaterial({ color: 0xb45309 }));
    const leaves = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
    );
    leaves.position.set(-8.3, 0.85, 2.8);
    leaves.castShadow = true;
    this.scene.add(leaves);

    // === CORRIDOR LOCKERS & CANTEEN LOUNGE ===
    for (let i = 0; i < 5; i++) {
      this._box(0.65, 2.0, 0.75, 13.4, 1.0, -8.8 + i * 0.82, lockerMat);
    }

    // Glowing Vending Machine
    this._box(1.1, 2.1, 0.85, 13.3, 1.05, -3.2, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
    this._box(0.06, 1.1, 0.65, 12.73, 1.25, -3.2, new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
    }), false);

    // Canteen Counter & Café Tables
    this._box(4.0, 1.0, 1.1, 7.8, 0.5, -9.2, new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));
    [6.5, 9.8].forEach((tx) => {
      this._box(1.4, 0.74, 1.0, tx, 0.37, -4.5, woodDeskMat);
    });
  }

  setLightingPreset(preset, sunLight) {
    this.timePreset = preset;
    if (preset === 'morning') {
      sunLight.color.setHex(0xfffbeb);
      sunLight.intensity = 1.65;
      sunLight.position.set(-18, 12, -2);
      this.sunShafts.forEach((s) => { s.material.color.setHex(0xfef3c7); s.material.opacity = 0.11; });
      this.ceilingLights.forEach((l) => { l.intensity = 1.35; });
    } else if (preset === 'golden') {
      sunLight.color.setHex(0xfdba74);
      sunLight.intensity = 2.0;
      sunLight.position.set(-20, 6, 3);
      this.sunShafts.forEach((s) => { s.material.color.setHex(0xfb923c); s.material.opacity = 0.16; });
      this.ceilingLights.forEach((l) => { l.intensity = 1.1; });
    } else {
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.85;
      sunLight.position.set(-14, 10, -4);
      this.sunShafts.forEach((s) => { s.material.color.setHex(0x60a5fa); s.material.opacity = 0.06; });
      this.ceilingLights.forEach((l) => { l.intensity = 2.4; });
    }
  }

  resolveCollision(pos) {
    pos.x = THREE.MathUtils.clamp(pos.x, -8.4, 13.4);
    pos.z = THREE.MathUtils.clamp(pos.z, -9.6, 3.6);

    for (const c of this.colliders) {
      if (pos.x > c.minX && pos.x < c.maxX && pos.z > c.minZ && pos.z < c.maxZ) {
        const dL = Math.abs(pos.x - c.minX);
        const dR = Math.abs(c.maxX - pos.x);
        const dT = Math.abs(pos.z - c.minZ);
        const dB = Math.abs(c.maxZ - pos.z);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) pos.x = c.minX;
        else if (m === dR) pos.x = c.maxX;
        else if (m === dT) pos.z = c.minZ;
        else pos.z = c.maxZ;
      }
    }
  }
}
