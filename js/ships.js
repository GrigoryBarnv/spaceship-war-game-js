window.SG = window.SG || {};
(function (SG) {
  'use strict';

  SG.SHIPS = [
    {
      id: 'falcon',
      name: 'Falcon',
      role: 'Balanced fighter',
      color: 0xf2a93b,
      engine: 0xffb347,
      health: 100,
      speed: 32,
      turn: 1.7,
      boost: 1.6,
      weapon: {
        type: 'single', name: 'Autocannon', cooldown: 0.2, damage: 6, speed: 95,
        size: 0.35, spread: 0, life: 1.1, color: 0xffe066, muzzles: [[0, -0.1, -4.1]]
      },
      desc: 'A steady single-shot autocannon with reliable damage at any range. The all-rounder.'
    },
    {
      id: 'viper',
      name: 'Viper',
      role: 'Interceptor',
      color: 0x3ee6c0,
      engine: 0x8affff,
      health: 70,
      speed: 42,
      turn: 2.2,
      boost: 1.5,
      weapon: {
        type: 'twin', name: 'Twin blasters', cooldown: 0.1, damage: 1.6, speed: 105,
        size: 0.28, spread: 0.03, life: 1, color: 0x66ffd0, muzzles: [[0.6, -0.1, -2.6], [-0.6, -0.1, -2.6]]
      },
      desc: 'Two rapid-fire blasters with a slight spread. Fast and agile, but a thin hull.'
    },
    {
      id: 'tempest',
      name: 'Tempest',
      role: 'Scatter gunner',
      color: 0xc45cff,
      engine: 0xe2a6ff,
      health: 90,
      speed: 30,
      turn: 1.5,
      boost: 1.6,
      weapon: {
        type: 'spread', name: 'Scatter cannon', cooldown: 0.6, damage: 5, speed: 95,
        size: 0.3, spread: 0.1, count: 5, life: 1.1, color: 0xd58cff, muzzles: [[0, 0, -3.5]]
      },
      desc: 'Fires a wide fan of five bolts. Devastating up close, weak at long range.'
    },
    {
      id: 'ravager',
      name: 'Ravager',
      role: 'Heavy gunship',
      color: 0xff5544,
      engine: 0xffa070,
      health: 140,
      speed: 26,
      turn: 1.2,
      boost: 1.5,
      weapon: {
        type: 'heavy', name: 'Plasma mortar', cooldown: 0.95, damage: 22, speed: 70,
        size: 0.9, spread: 0, splash: 5, life: 1.5, color: 0xff7a5c, muzzles: [[0, 0.2, -4.6]]
      },
      desc: 'Slow plasma bolts that blast anything near the impact. The toughest hull in the fleet.'
    },
    {
      id: 'wraith',
      name: 'Wraith',
      role: 'Missile boat',
      color: 0x5c9dff,
      engine: 0xbfe0ff,
      health: 85,
      speed: 38,
      turn: 1.9,
      boost: 1.5,
      weapon: {
        type: 'homing', name: 'Homing missiles', cooldown: 0.5, damage: 13, speed: 42,
        size: 0.4, turn: 2.4, life: 5, color: 0xffc27a, muzzles: [[0.7, 0.5, -1.1], [-0.7, 0.5, -1.1]]
      },
      desc: 'Launches seeker missiles that chase the target. Hard to shake, but slow to land.'
    }
  ];

  SG.DIFFICULTIES = {
    easy: { label: 'Easy', aimError: 0.09, fireRate: 0.75, damage: 0.7, health: 0.85, turn: 0.75, speed: 0.9, jink: 0.15, lock: 0.9, boost: false, offset: 0 },
    medium: { label: 'Medium', aimError: 0.04, fireRate: 1, damage: 1, health: 1, turn: 1, speed: 1, jink: 0.5, lock: 0.45, boost: true, offset: 35 },
    hard: { label: 'Hard', aimError: 0.012, fireRate: 1.25, damage: 1.2, health: 1.15, turn: 1.25, speed: 1.08, jink: 1, lock: 0.12, boost: true, offset: 45 }
  };

  const HPI = Math.PI / 2;
  const GEO = {
    box: new THREE.BoxGeometry(1, 1, 1),
    pyramid: new THREE.ConeGeometry(0.5, 1, 4),
    cone: new THREE.ConeGeometry(0.5, 1, 6),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    sphere: new THREE.SphereGeometry(0.5, 10, 7),
    octa: new THREE.OctahedronGeometry(0.5, 0)
  };

  SG.buildShipMesh = function (id) {
    const def = SG.SHIPS.find((s) => s.id === id);
    const group = new THREE.Group();
    const materials = [];
    const glows = [];
    const mat = (color) => {
      const m = new THREE.MeshPhongMaterial({ color, flatShading: true, shininess: 30, specular: 0x444444 });
      materials.push(m);
      return m;
    };
    const body = mat(def.color);
    const dark = mat(0x2b3140);
    const trim = mat(0xd9dee8);
    const cockpit = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
    const glowMat = new THREE.MeshBasicMaterial({ color: def.engine });

    const add = (geo, material, x, y, z, sx, sy, sz, rx, ry, rz) => {
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.set(rx || 0, ry || 0, rz || 0);
      group.add(mesh);
      return mesh;
    };
    const glow = (x, y, z, r) => {
      const mesh = add(GEO.sphere, glowMat, x, y, z, r * 2, r * 2, r * 2);
      mesh.userData.base = r * 2;
      glows.push(mesh);
      return mesh;
    };

    switch (def.id) {
      case 'falcon':
        add(GEO.box, body, 0, 0, 0, 1.2, 0.9, 4.4);
        add(GEO.cone, body, 0, 0, -3.1, 1.2, 1.8, 1.2, -HPI, 0, 0);
        add(GEO.box, body, 2.0, -0.1, 0.9, 3.2, 0.14, 1.7, 0, -0.45, 0);
        add(GEO.box, body, -2.0, -0.1, 0.9, 3.2, 0.14, 1.7, 0, 0.45, 0);
        add(GEO.box, dark, 3.5, 0.05, 1.5, 0.3, 0.5, 1.3);
        add(GEO.box, dark, -3.5, 0.05, 1.5, 0.3, 0.5, 1.3);
        add(GEO.sphere, cockpit, 0, 0.5, -0.7, 0.9, 0.6, 1.5);
        add(GEO.cyl, dark, 0.45, -0.15, 2.4, 0.7, 1.2, 0.7, HPI, 0, 0);
        add(GEO.cyl, dark, -0.45, -0.15, 2.4, 0.7, 1.2, 0.7, HPI, 0, 0);
        glow(0.45, -0.15, 3.05, 0.3);
        glow(-0.45, -0.15, 3.05, 0.3);
        break;

      case 'viper':
        add(GEO.box, body, 0, 0, 0.6, 0.8, 0.6, 3.4);
        add(GEO.cone, body, 0, 0, -2.2, 1.0, 2.2, 1.0, -HPI, 0, 0);
        add(GEO.box, body, 1.25, -0.1, 1.3, 2.6, 0.12, 1.1, 0, -0.6, 0);
        add(GEO.box, body, -1.25, -0.1, 1.3, 2.6, 0.12, 1.1, 0, 0.6, 0);
        add(GEO.box, dark, 0.5, 0.45, 1.7, 0.1, 0.9, 1.0, 0, 0, -0.35);
        add(GEO.box, dark, -0.5, 0.45, 1.7, 0.1, 0.9, 1.0, 0, 0, 0.35);
        add(GEO.sphere, cockpit, 0, 0.38, -0.4, 0.7, 0.5, 1.4);
        add(GEO.cyl, dark, 0, 0, 2.8, 0.9, 1.0, 0.9, HPI, 0, 0);
        glow(0, 0, 3.4, 0.35);
        break;

      case 'tempest':
        add(GEO.box, body, 0, 0, 0, 1.4, 1.0, 4.0);
        add(GEO.pyramid, body, 0, 0, -2.7, 1.3, 1.4, 1.3, -HPI, 0, Math.PI / 4);
        add(GEO.box, body, 0, -0.2, 0.4, 5.0, 0.18, 1.8);
        add(GEO.cyl, body, 2.3, -0.2, 0.2, 0.9, 2.8, 0.9, HPI, 0, 0);
        add(GEO.cyl, body, -2.3, -0.2, 0.2, 0.9, 2.8, 0.9, HPI, 0, 0);
        add(GEO.cone, dark, 2.3, -0.2, -1.5, 0.9, 0.6, 0.9, -HPI, 0, 0);
        add(GEO.cone, dark, -2.3, -0.2, -1.5, 0.9, 0.6, 0.9, -HPI, 0, 0);
        add(GEO.box, cockpit, 0, 0.68, -0.5, 0.8, 0.4, 1.1);
        add(GEO.cyl, dark, 0.45, 0.1, 2.2, 0.6, 0.6, 0.6, HPI, 0, 0);
        add(GEO.cyl, dark, -0.45, 0.1, 2.2, 0.6, 0.6, 0.6, HPI, 0, 0);
        glow(2.3, -0.2, 1.7, 0.28);
        glow(-2.3, -0.2, 1.7, 0.28);
        glow(0.45, 0.1, 2.55, 0.22);
        glow(-0.45, 0.1, 2.55, 0.22);
        break;

      case 'ravager':
        add(GEO.box, body, 0, 0, 0.3, 2.2, 1.3, 4.6);
        add(GEO.box, dark, 0, 0.85, 0.5, 2.5, 0.3, 2.2);
        add(GEO.box, dark, 0, 0, -2.6, 1.6, 1.5, 1.2);
        add(GEO.cyl, dark, 0, 0.2, -3.5, 0.6, 1.8, 0.6, HPI, 0, 0);
        add(GEO.cyl, trim, 0, 0.2, -4.3, 0.9, 0.3, 0.9, HPI, 0, 0);
        add(GEO.box, body, 2.5, -0.35, 0.9, 3.0, 0.28, 2.4, 0, -0.25, 0);
        add(GEO.box, body, -2.5, -0.35, 0.9, 3.0, 0.28, 2.4, 0, 0.25, 0);
        add(GEO.sphere, cockpit, 0, 1.0, -1.3, 1.0, 0.55, 1.1);
        [-0.7, 0.7].forEach((sx) => {
          [0.45, -0.45].forEach((sy) => {
            add(GEO.cyl, dark, sx, sy, 2.9, 0.8, 1.4, 0.8, HPI, 0, 0);
            glow(sx, sy, 3.65, 0.26);
          });
        });
        break;

      case 'wraith':
        add(GEO.octa, body, 0, 0, -0.3, 2.0, 0.9, 5.6);
        add(GEO.box, body, 2.0, 0.1, 1.0, 2.8, 0.12, 1.5, 0, -0.3, 0.12);
        add(GEO.box, body, -2.0, 0.1, 1.0, 2.8, 0.12, 1.5, 0, 0.3, -0.12);
        add(GEO.box, dark, 0.7, 0.5, 0.2, 0.5, 0.45, 1.8);
        add(GEO.box, dark, -0.7, 0.5, 0.2, 0.5, 0.45, 1.8);
        add(GEO.cone, trim, 0.7, 0.5, -0.8, 0.4, 0.5, 0.4, -HPI, 0, 0);
        add(GEO.cone, trim, -0.7, 0.5, -0.8, 0.4, 0.5, 0.4, -HPI, 0, 0);
        add(GEO.sphere, cockpit, 0, 0.3, -1.3, 0.6, 0.4, 1.1);
        add(GEO.cyl, dark, 0.35, 0, 2.5, 0.6, 0.9, 0.6, HPI, 0, 0);
        add(GEO.cyl, dark, -0.35, 0, 2.5, 0.6, 0.9, 0.6, HPI, 0, 0);
        glow(0.35, 0, 3.0, 0.24);
        glow(-0.35, 0, 3.0, 0.24);
        break;
    }

    group.userData.materials = materials;
    group.userData.glows = glows;
    return group;
  };
})(window.SG);
