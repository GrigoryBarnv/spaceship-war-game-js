window.SG = window.SG || {};
(function (SG) {
  'use strict';

  function randomDirection(out) {
    const u = Math.random() * 2 - 1;
    const a = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return out.set(s * Math.cos(a), u, s * Math.sin(a));
  }

  SG.createWorld = function (scene, radius) {
    scene.add(new THREE.HemisphereLight(0xaab8ff, 0x1c1c2c, 0.75));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.0);
    sun.position.set(120, 200, 80);
    scene.add(sun);

    const v = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const c = new THREE.Color();

    const stars = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({
        size: 1.7,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        fog: false
      })
    );
    const starCount = 1800;
    const sp = new Float32Array(starCount * 3);
    const sc = new Float32Array(starCount * 3);
    const palette = [0xffffff, 0xbfd4ff, 0xffe2bf, 0x9fb6ff];
    for (let i = 0; i < starCount; i++) {
      randomDirection(v).multiplyScalar(600 + Math.random() * 500);
      sp[i * 3] = v.x;
      sp[i * 3 + 1] = v.y;
      sp[i * 3 + 2] = v.z;
      c.setHex(palette[Math.floor(Math.random() * palette.length)]).multiplyScalar(0.45 + Math.random() * 0.55);
      sc[i * 3] = c.r;
      sc[i * 3 + 1] = c.g;
      sc[i * 3 + 2] = c.b;
    }
    stars.geometry.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    stars.geometry.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    stars.frustumCulled = false;
    scene.add(stars);

    const nebula = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({
        size: 110,
        map: SG.getSoftTexture(),
        vertexColors: true,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        sizeAttenuation: true
      })
    );
    const clusters = [
      { c: new THREE.Vector3(500, 150, -650), color: 0x5a2a8a },
      { c: new THREE.Vector3(-600, -200, 500), color: 0x1a6a7a },
      { c: new THREE.Vector3(200, 500, 600), color: 0x8a2a5a }
    ];
    const nebCount = 320;
    const np = new Float32Array(nebCount * 3);
    const nc = new Float32Array(nebCount * 3);
    for (let i = 0; i < nebCount; i++) {
      const cl = clusters[i % clusters.length];
      randomDirection(v2).multiplyScalar(Math.random() * 260);
      v.copy(cl.c).add(v2);
      np[i * 3] = v.x;
      np[i * 3 + 1] = v.y;
      np[i * 3 + 2] = v.z;
      c.setHex(cl.color).multiplyScalar(0.4 + Math.random() * 0.4);
      nc[i * 3] = c.r;
      nc[i * 3 + 1] = c.g;
      nc[i * 3 + 2] = c.b;
    }
    nebula.geometry.setAttribute('position', new THREE.BufferAttribute(np, 3));
    nebula.geometry.setAttribute('color', new THREE.BufferAttribute(nc, 3));
    nebula.frustumCulled = false;
    scene.add(nebula);

    const boundary = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 36, 24),
      new THREE.MeshBasicMaterial({ color: 0x3d6bff, wireframe: true, transparent: true, opacity: 0.08, depthWrite: false })
    );
    scene.add(boundary);

    const planet = (r, color, x, y, z, detail) => {
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, detail),
        new THREE.MeshPhongMaterial({ color, flatShading: true, shininess: 5 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
    const planets = [
      planet(70, 0x3f7fb8, 330, -90, -280, 3),
      planet(26, 0x8c7f72, -380, 150, -430, 2),
      planet(44, 0xb8723f, -260, -230, 390, 2)
    ];

    const asteroids = [];
    const rockMat = new THREE.MeshPhongMaterial({ color: 0x707585, flatShading: true, shininess: 4 });
    const asteroidCount = Math.min(80, Math.round(48 * Math.pow(radius / 140, 3)));
    for (let i = 0; i < asteroidCount; i++) {
      const r = 2 + Math.random() * 4.5;
      const pos = new THREE.Vector3();
      do {
        randomDirection(pos).multiplyScalar(radius * 0.34 + Math.random() * (radius * 0.5));
      } while (Math.abs(pos.x) < 16 && Math.abs(pos.y) < 16);

      const seed = Math.random() * 10;
      const geo = new THREE.IcosahedronGeometry(r, 1);
      const pa = geo.attributes.position;
      for (let j = 0; j < pa.count; j++) {
        v.set(pa.getX(j), pa.getY(j), pa.getZ(j));
        const n = v.clone().normalize();
        const d =
          1 +
          0.22 * Math.sin(n.x * 3.3 + seed) * Math.cos(n.y * 2.7 + seed * 1.3) +
          0.1 * Math.sin(n.z * 4.1 + seed * 0.7);
        v.multiplyScalar(d);
        pa.setXYZ(j, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, rockMat);
      mesh.position.copy(pos);
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      scene.add(mesh);
      asteroids.push({
        mesh,
        r: r * 1.3,
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.3)
      });
    }

    return {
      radius,
      asteroids,
      update(dt) {
        for (const a of asteroids) {
          a.mesh.rotation.x += a.spin.x * dt;
          a.mesh.rotation.y += a.spin.y * dt;
          a.mesh.rotation.z += a.spin.z * dt;
        }
        for (const p of planets) p.rotation.y += dt * 0.02;
      }
    };
  };
})(window.SG);
