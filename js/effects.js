window.SG = window.SG || {};
(function (SG) {
  'use strict';

  const FORWARD = new THREE.Vector3(0, 0, -1);
  let softTexture = null;

  function getSoftTexture() {
    if (!softTexture) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      softTexture = new THREE.CanvasTexture(canvas);
    }
    return softTexture;
  }
  SG.getSoftTexture = getSoftTexture;

  SG.interceptPoint = function (from, targetPos, targetVel, projSpeed) {
    const d = new THREE.Vector3().subVectors(targetPos, from);
    const a = targetVel.lengthSq() - projSpeed * projSpeed;
    const b = 2 * d.dot(targetVel);
    const c = d.lengthSq();
    let t = -1;
    if (Math.abs(a) < 1e-6) {
      if (Math.abs(b) > 1e-6) t = -c / b;
    } else {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const s = Math.sqrt(disc);
        const t1 = (-b - s) / (2 * a);
        const t2 = (-b + s) / (2 * a);
        t = t1 > 0 && t2 > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
      }
    }
    if (!(t > 0) || !isFinite(t)) t = d.length() / projSpeed;
    return new THREE.Vector3().copy(targetPos).addScaledVector(targetVel, t);
  };

  SG.jitterDir = function (dir, maxAngle) {
    if (maxAngle <= 0) return dir.clone();
    const up = Math.abs(dir.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(dir, up).normalize();
    const up2 = new THREE.Vector3().crossVectors(right, dir).normalize();
    const ang = Math.random() * Math.PI * 2;
    const r = Math.tan(maxAngle * Math.sqrt(Math.random()));
    return dir
      .clone()
      .addScaledVector(right, Math.cos(ang) * r)
      .addScaledVector(up2, Math.sin(ang) * r)
      .normalize();
  };

  class Particles {
    constructor(scene, max, size) {
      this.max = max;
      this.pos = new Float32Array(max * 3);
      this.col = new Float32Array(max * 3);
      this.base = new Float32Array(max * 3);
      this.vel = new Float32Array(max * 3);
      this.life = new Float32Array(max);
      this.maxLife = new Float32Array(max);
      this.drag = new Float32Array(max);
      this.cursor = 0;
      for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -9999;

      const geo = new THREE.BufferGeometry();
      this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
      this.colAttr = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', this.posAttr);
      geo.setAttribute('color', this.colAttr);
      const mat = new THREE.PointsMaterial({
        size,
        map: getSoftTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
      });
      this.points = new THREE.Points(geo, mat);
      this.points.frustumCulled = false;
      scene.add(this.points);
      this.color = new THREE.Color();
    }

    emit(p, v, colorHex, life, drag) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const i3 = i * 3;
      this.pos[i3] = p.x;
      this.pos[i3 + 1] = p.y;
      this.pos[i3 + 2] = p.z;
      this.vel[i3] = v.x;
      this.vel[i3 + 1] = v.y;
      this.vel[i3 + 2] = v.z;
      this.color.setHex(colorHex);
      this.base[i3] = this.col[i3] = this.color.r;
      this.base[i3 + 1] = this.col[i3 + 1] = this.color.g;
      this.base[i3 + 2] = this.col[i3 + 2] = this.color.b;
      this.life[i] = this.maxLife[i] = life;
      this.drag[i] = drag;
    }

    burst(p, n, colorHex, speed, life, drag) {
      const v = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(speed * (0.25 + Math.random() * 0.75));
        this.emit(p, v, colorHex, life * (0.5 + Math.random() * 0.5), drag);
      }
    }

    update(dt) {
      for (let i = 0; i < this.max; i++) {
        if (this.life[i] <= 0) continue;
        this.life[i] -= dt;
        const i3 = i * 3;
        if (this.life[i] <= 0) {
          this.col[i3] = this.col[i3 + 1] = this.col[i3 + 2] = 0;
          this.pos[i3 + 1] = -9999;
          continue;
        }
        const d = Math.pow(this.drag[i], dt * 60);
        this.vel[i3] *= d;
        this.vel[i3 + 1] *= d;
        this.vel[i3 + 2] *= d;
        this.pos[i3] += this.vel[i3] * dt;
        this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
        this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
        const f = this.life[i] / this.maxLife[i];
        this.col[i3] = this.base[i3] * f;
        this.col[i3 + 1] = this.base[i3 + 1] * f;
        this.col[i3 + 2] = this.base[i3 + 2] * f;
      }
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
    }

    clear() {
      for (let i = 0; i < this.max; i++) {
        this.life[i] = 0;
        this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0;
        this.pos[i * 3 + 1] = -9999;
      }
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
    }
  }

  class Projectiles {
    constructor(scene, particles) {
      this.scene = scene;
      this.particles = particles;
      this.list = [];
      this.pool = [];
      this.mats = {};
      this.geoBolt = new THREE.SphereGeometry(0.5, 8, 6);
      this.geoMissile = new THREE.ConeGeometry(0.5, 1.6, 6);
      this.geoMissile.rotateX(-Math.PI / 2);
      this.tmpV = new THREE.Vector3();
      this.tmpJitter = new THREE.Vector3();
      this.tmpDesired = new THREE.Vector3();
    }

    material(color) {
      if (!this.mats[color]) this.mats[color] = new THREE.MeshBasicMaterial({ color });
      return this.mats[color];
    }

    spawn(o) {
      const mesh = this.pool.pop() || new THREE.Mesh();
      const homing = !!o.homing;
      mesh.geometry = homing ? this.geoMissile : this.geoBolt;
      mesh.material = this.material(o.color);
      mesh.position.copy(o.pos);
      mesh.quaternion.setFromUnitVectors(FORWARD, o.dir);
      mesh.scale.set(o.size * 2, o.size * 2, o.size * 2 * (homing ? 1 : 3));
      mesh.visible = true;
      this.scene.add(mesh);
      this.list.push({
        mesh,
        vel: o.dir.clone().multiplyScalar(o.speed),
        speed: o.speed,
        damage: o.damage,
        color: o.color,
        size: o.size,
        life: o.life || 2.2,
        homing,
        turn: o.turn || 0,
        splash: o.splash || 0,
        target: o.target
      });
    }

    update(dt, game) {
      const list = this.list;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt;
        const pos = p.mesh.position;

        if (p.homing && p.target && p.target.alive) {
          const desired = SG.interceptPoint(pos, p.target.position, p.target.velocity, p.speed)
            .sub(pos)
            .normalize();
          const cur = this.tmpV.copy(p.vel).normalize();
          const angle = cur.angleTo(desired);
          if (angle > 1e-5) {
            const k = Math.min(1, (p.turn * dt) / angle);
            cur.lerp(desired, k).normalize();
            p.vel.copy(cur).multiplyScalar(p.speed);
            p.mesh.quaternion.setFromUnitVectors(FORWARD, cur);
          }
          this.tmpJitter
            .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
            .multiplyScalar(2);
          this.particles.emit(pos, this.tmpJitter, 0xffa050, 0.35, 0.94);
        }

        pos.addScaledVector(p.vel, dt);

        const t = p.target;
        if (t && t.alive) {
          const r = t.hitRadius + p.size;
          const d2 = pos.distanceToSquared(t.position);
          if (d2 < r * r) {
            game.onHit(t, p);
            this.remove(i);
            continue;
          }
          if (p.splash && d2 < p.splash * p.splash) {
            const toTarget = this.tmpDesired.subVectors(t.position, pos);
            if (toTarget.dot(p.vel) <= 0) {
              game.onHit(t, p, 1 - (0.6 * Math.sqrt(d2)) / p.splash);
              this.remove(i);
              continue;
            }
          }
        }
        if (p.life <= 0 || pos.lengthSq() > game.world.radius * game.world.radius * 1.2) {
          this.remove(i);
        }
      }
    }

    remove(i) {
      const p = this.list[i];
      p.mesh.visible = false;
      this.scene.remove(p.mesh);
      this.pool.push(p.mesh);
      this.list.splice(i, 1);
    }

    clear() {
      while (this.list.length) this.remove(0);
    }
  }

  class Debris {
    constructor(scene) {
      this.scene = scene;
      this.list = [];
      this.pool = [];
      this.mats = {};
      this.geo = new THREE.BoxGeometry(1, 1, 1);
    }

    burst(pos, color, n, speed) {
      const mat = this.mats[color] || (this.mats[color] = new THREE.MeshLambertMaterial({ color }));
      for (let i = 0; i < n; i++) {
        const mesh = this.pool.pop() || new THREE.Mesh(this.geo, mat);
        mesh.geometry = this.geo;
        mesh.material = mat;
        mesh.position.copy(pos);
        mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        mesh.scale.setScalar(0.2 + Math.random() * 0.5);
        mesh.visible = true;
        this.scene.add(mesh);
        const vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .normalize()
          .multiplyScalar(speed * (0.4 + Math.random() * 0.6));
        this.list.push({
          mesh,
          vel,
          spin: new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3),
          life: 1.4 + Math.random()
        });
      }
    }

    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const d = this.list[i];
        d.life -= dt;
        const m = d.mesh;
        if (d.life <= 0) {
          m.visible = false;
          this.scene.remove(m);
          this.pool.push(m);
          this.list.splice(i, 1);
          continue;
        }
        m.position.addScaledVector(d.vel, dt);
        m.rotation.x += d.spin.x * dt;
        m.rotation.y += d.spin.y * dt;
        m.rotation.z += d.spin.z * dt;
        if (d.life < 0.6) m.scale.multiplyScalar(Math.pow(0.02, dt));
      }
    }

    clear() {
      while (this.list.length) {
        const m = this.list.pop().mesh;
        m.visible = false;
        this.scene.remove(m);
        this.pool.push(m);
      }
    }
  }

  SG.Particles = Particles;
  SG.Projectiles = Projectiles;
  SG.Debris = Debris;
})(window.SG);
