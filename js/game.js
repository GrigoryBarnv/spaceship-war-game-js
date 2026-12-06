window.SG = window.SG || {};
(function (SG) {
  'use strict';

  const FIRE_RANGE = 95;
  const PLAYER_CONE = 0.2;
  const CENTER = new THREE.Vector3(0, 0, 0);
  const PLAYER_MODS = { health: 1, speed: 1, turn: 1, fireRate: 1, damage: 1, aimError: 0 };

  class Ship {
    constructor(def, scene, mods) {
      this.def = def;
      this.weapon = def.weapon;
      this.model = SG.buildShipMesh(def.id);
      this.obj = new THREE.Object3D();
      this.obj.add(this.model);
      scene.add(this.obj);
      this.maxHealth = Math.round(def.health * mods.health);
      this.health = this.maxHealth;
      this.baseSpeed = def.speed * mods.speed;
      this.turnMul = mods.turn;
      this.cooldownMul = 1 / mods.fireRate;
      this.damageMul = mods.damage;
      this.hitRadius = 2.4;
      this.alive = true;
      this.cooldown = 0;
      this.speedMul = 1;
      this.bank = 0;
      this.flash = 0;
      this.missileSide = 1;
      this.forward = new THREE.Vector3(0, 0, -1);
      this.velocity = new THREE.Vector3();
    }

    get position() {
      return this.obj.position;
    }

    get quaternion() {
      return this.obj.quaternion;
    }

    get speed() {
      return this.baseSpeed * this.speedMul;
    }

    setFlash(on) {
      const hex = on ? 0xbbbbbb : 0x000000;
      for (const m of this.model.userData.materials) m.emissive.setHex(hex);
    }

    destroy(scene) {
      scene.remove(this.obj);
    }
  }

  class Game {
    constructor(ctx) {
      this.scene = ctx.scene;
      this.camera = ctx.camera;
      this.world = ctx.world;
      this.particles = ctx.particles;
      this.particlesBig = ctx.particlesBig;
      this.debris = ctx.debris;
      this.projectiles = ctx.projectiles;
      this.onGameOver = ctx.onGameOver;

      this.state = 'menu';
      this.player = null;
      this.enemy = null;
      this.bot = null;
      this.keys = Object.create(null);
      this.mouse = { x: 0, y: 0 };
      this.steer = { x: 0, y: 0 };
      this.time = 0;
      this.overTimer = 0;
      this.result = null;
      this.shake = 0;
      this.hitFlash = 0;
      this.warnTimer = 0;

      this.el = {
        pName: document.getElementById('player-ship-name'),
        pWeapon: document.getElementById('player-weapon'),
        pHealth: document.getElementById('player-health'),
        pHealthText: document.getElementById('player-health-text'),
        eName: document.getElementById('enemy-ship-name'),
        eHealth: document.getElementById('enemy-health'),
        eHealthText: document.getElementById('enemy-health-text'),
        diff: document.getElementById('hud-difficulty'),
        warning: document.getElementById('hud-warning'),
        speed: document.getElementById('hud-speed'),
        hitFlash: document.getElementById('hit-flash'),
        marker: document.getElementById('target-marker'),
        markerDist: document.getElementById('target-dist'),
        arrow: document.getElementById('target-arrow')
      };

      this.tmpV = new THREE.Vector3();
      this.tmpV2 = new THREE.Vector3();
      this.tmpUp = new THREE.Vector3();
      this.tmpM = new THREE.Matrix4();
      this.tmpQ = new THREE.Quaternion();
    }

    start(shipId, diffId) {
      this.clear();
      const pdef = SG.SHIPS.find((s) => s.id === shipId);
      const others = SG.SHIPS.filter((s) => s.id !== shipId);
      const edef = others[Math.floor(Math.random() * others.length)];

      const spawnZ = this.world.radius * 0.5;
      this.player = new Ship(pdef, this.scene, PLAYER_MODS);
      this.player.position.set(0, 0, spawnZ);
      this.enemy = new Ship(edef, this.scene, SG.DIFFICULTIES[diffId]);
      this.enemy.position.set(0, 0, -spawnZ);
      this.enemy.obj.rotation.y = Math.PI;
      this.bot = new SG.BotController(this.enemy, diffId, this.world);
      this.difficulty = diffId;

      this.state = 'playing';
      this.time = 0;
      this.overTimer = 0;
      this.result = null;
      this.shake = 0;
      this.hitFlash = 0;
      this.warnTimer = 0;
      this.mouse.x = this.mouse.y = 0;
      this.steer.x = this.steer.y = 0;
      this.useMouse = true;

      this.camera.position.set(0, 2.4, spawnZ + 9.5);
      this.camera.quaternion.set(0, 0, 0, 1);

      this.el.pName.textContent = pdef.name;
      this.el.pWeapon.textContent = pdef.weapon.name;
      this.el.eName.textContent = edef.name;
      this.el.diff.textContent = this.diffLabel = 'Bot: ' + SG.DIFFICULTIES[diffId].label;
      this.updateHud(0);
    }

    clear() {
      if (this.player) this.player.destroy(this.scene);
      if (this.enemy) this.enemy.destroy(this.scene);
      this.player = this.enemy = this.bot = null;
      this.projectiles.clear();
      this.debris.clear();
      this.particles.clear();
      this.particlesBig.clear();
    }

    update(dt) {
      if (this.state === 'menu') return;
      this.time += dt;
      const p = this.player;
      const e = this.enemy;

      if (p.alive && this.state === 'playing') this.updatePlayer(dt);
      if (e.alive) this.bot.update(dt, p, this);
      if (p.alive) this.updateShip(p, dt);
      if (e.alive) this.updateShip(e, dt);
      this.separateShips();
      this.projectiles.update(dt, this);
      this.updateCamera(dt);
      this.updateHud(dt);

      if (this.result && this.state === 'playing') {
        this.overTimer -= dt;
        if (this.overTimer <= 0) {
          this.state = 'over';
          this.onGameOver(this.result, p.def, e.def, this.difficulty);
        }
      }
    }

    updatePlayer(dt) {
      const s = this.player;
      const k = this.keys;
      const dz = 0.05;
      const curve = (v) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      let mx;
      let my;
      if (this.useMouse) {
        mx = curve(this.mouse.x);
        my = curve(this.mouse.y);
      } else {
        mx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
        my = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0);
      }
      const ease = Math.min(1, dt * 10);
      this.steer.x += (clamp(mx) - this.steer.x) * ease;
      this.steer.y += (clamp(my) - this.steer.y) * ease;
      const roll = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
      const turn = s.def.turn;

      s.obj.rotateY(-this.steer.x * turn * dt);
      s.obj.rotateX(-this.steer.y * turn * dt);
      s.obj.rotateZ(-roll * 1.8 * dt);
      s.bank += (-this.steer.x * 0.6 - s.bank) * Math.min(1, dt * 5);
      s.speedMul = k.KeyW ? s.def.boost : k.KeyS ? 0.45 : 1;

      if (this.enemy.alive) this.fire(s, this.enemy, null, this.inCone(s, this.enemy, PLAYER_CONE, FIRE_RANGE));
    }

    updateShip(s, dt) {
      s.cooldown -= dt;
      s.forward.set(0, 0, -1).applyQuaternion(s.quaternion);
      s.velocity.copy(s.forward).multiplyScalar(s.speed);
      s.position.addScaledVector(s.velocity, dt);

      const R = this.world.radius;
      const len = s.position.length();
      if (len > R - 12) {
        if (len > R) s.position.setLength(R);
        const k = Math.min(1, (len - (R - 12)) / 12);
        this.tmpUp.set(0, 1, 0).applyQuaternion(s.quaternion);
        this.tmpM.lookAt(s.position, CENTER, this.tmpUp);
        this.tmpQ.setFromRotationMatrix(this.tmpM);
        s.quaternion.rotateTowards(this.tmpQ, 3.0 * k * dt);
        if (s === this.player && len > R - 3) this.warnTimer = 0.4;
      }

      for (const a of this.world.asteroids) {
        const min = a.r + 1.8;
        if (s.position.distanceToSquared(a.mesh.position) < min * min) {
          s.position.sub(a.mesh.position).setLength(min).add(a.mesh.position);
        }
      }

      s.model.rotation.z = s.bank;
      const boost = s.speedMul > 1 ? 1 : 0;
      const pulse = 1 + 0.12 * Math.sin(this.time * 45) + boost * 0.5;
      for (const g of s.model.userData.glows) {
        g.scale.setScalar(g.userData.base * pulse);
        g.getWorldPosition(this.tmpV);
        this.tmpV2
          .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .multiplyScalar(3)
          .addScaledVector(s.forward, -s.speed * 0.4);
        this.particles.emit(this.tmpV, this.tmpV2, s.def.engine, 0.22 + boost * 0.15, 0.9);
      }

      if (s.flash > 0) {
        s.flash -= dt;
        if (s.flash <= 0) s.setFlash(false);
      }
    }

    separateShips() {
      const p = this.player;
      const e = this.enemy;
      if (!p.alive || !e.alive) return;
      const d = this.tmpV.subVectors(p.position, e.position);
      const len = d.length();
      if (len < 5 && len > 1e-4) {
        d.setLength((5 - len) / 2);
        p.position.add(d);
        e.position.sub(d);
      }
    }

    inCone(shooter, target, cone, maxRange) {
      const toTarget = this.tmpV.subVectors(target.position, shooter.position);
      const range = maxRange === undefined ? FIRE_RANGE : maxRange;
      if (range && toTarget.lengthSq() > range * range) return false;
      return toTarget.normalize().dot(shooter.forward) > Math.cos(cone);
    }

    canFire(shooter, target, cone) {
      return shooter.cooldown <= 0 && this.inCone(shooter, target, cone);
    }

    fire(shooter, target, mods, aimed) {
      if (shooter.cooldown > 0) return;
      const w = shooter.weapon;
      shooter.cooldown = w.cooldown * shooter.cooldownMul;
      const aimError = mods ? mods.aimError : 0;
      const dir =
        aimed === false
          ? shooter.forward.clone()
          : SG.interceptPoint(shooter.position, target.position, target.velocity, w.speed)
              .sub(shooter.position)
              .normalize();
      const muzzle = (i) =>
        new THREE.Vector3(w.muzzles[i][0], w.muzzles[i][1], w.muzzles[i][2])
          .applyQuaternion(shooter.quaternion)
          .add(shooter.position);
      const spawn = (pos, d) =>
        this.projectiles.spawn({
          pos,
          dir: d,
          speed: w.speed,
          damage: w.damage * shooter.damageMul,
          color: w.color,
          size: w.size,
          life: w.life,
          homing: w.type === 'homing' && aimed !== false,
          turn: w.turn,
          splash: w.splash,
          target
        });

      switch (w.type) {
        case 'twin': {
          const err = Math.max(w.spread, aimError);
          spawn(muzzle(0), SG.jitterDir(dir, err));
          spawn(muzzle(1), SG.jitterDir(dir, err));
          break;
        }
        case 'spread': {
          const up = Math.abs(dir.y) > 0.98 ? this.tmpUp.set(1, 0, 0) : this.tmpUp.set(0, 1, 0);
          const right = this.tmpV.crossVectors(dir, up).normalize();
          const up2 = this.tmpV2.crossVectors(right, dir).normalize();
          const from = muzzle(0);
          for (let i = 0; i < w.count; i++) {
            const a = (i / (w.count - 1) - 0.5) * w.spread * 2 + (Math.random() - 0.5) * 0.03;
            const d = dir
              .clone()
              .addScaledVector(right, Math.tan(a))
              .addScaledVector(up2, (Math.random() - 0.5) * 0.06)
              .normalize();
            spawn(from, d);
          }
          break;
        }
        case 'homing': {
          shooter.missileSide *= -1;
          spawn(muzzle(shooter.missileSide > 0 ? 0 : 1), SG.jitterDir(dir, 0.08));
          break;
        }
        default:
          spawn(muzzle(0), SG.jitterDir(dir, aimError));
      }

      this.particles.burst(muzzle(0), 4, w.color, 6, 0.15, 0.9);
    }

    onHit(target, p, scale) {
      if (this.result) return;
      target.health -= p.damage * (scale === undefined ? 1 : scale);
      this.particles.burst(p.mesh.position, 10, p.color, 14, 0.45, 0.9);
      if (scale !== undefined) this.particlesBig.burst(p.mesh.position, 14, p.color, 12, 0.5, 0.92);
      target.flash = 0.08;
      target.setFlash(true);
      if (target === this.player) {
        this.hitFlash = 0.7;
        this.shake = Math.max(this.shake, 0.35);
      }
      if (target.health <= 0) this.kill(target);
    }

    kill(ship) {
      ship.alive = false;
      ship.health = 0;
      ship.model.visible = false;
      this.particlesBig.burst(ship.position, 90, 0xffa640, 26, 1.3, 0.96);
      this.particles.burst(ship.position, 60, 0xfff2c0, 34, 0.8, 0.95);
      this.debris.burst(ship.position, ship.def.color, 14, 18);
      this.shake = ship === this.player ? 1.2 : 0.8;
      this.result = ship === this.enemy ? 'win' : 'lose';
      this.overTimer = 2.2;
    }

    updateCamera(dt) {
      const cam = this.camera;
      const p = this.player;
      const pos = this.tmpV;
      const look = this.tmpV2;
      const up = this.tmpUp;

      if (p.alive) {
        up.set(0, 1, 0).applyQuaternion(p.quaternion);
        pos.set(0, 2.4, 9.5).applyQuaternion(p.quaternion).add(p.position);
        look.copy(p.position).addScaledVector(p.forward, 14).addScaledVector(up, 1.2);
      } else {
        up.set(0, 1, 0);
        pos.set(0, 7, 26).add(p.position);
        look.copy(p.position);
      }

      cam.position.lerp(pos, 1 - Math.exp(-dt * 10));
      this.tmpM.lookAt(cam.position, look, up);
      this.tmpQ.setFromRotationMatrix(this.tmpM);
      cam.quaternion.slerp(this.tmpQ, 1 - Math.exp(-dt * 12));

      if (this.shake > 0.001) {
        cam.position.x += (Math.random() - 0.5) * this.shake;
        cam.position.y += (Math.random() - 0.5) * this.shake;
        cam.position.z += (Math.random() - 0.5) * this.shake;
        this.shake *= Math.exp(-dt * 7);
      }
    }

    updateHud(dt) {
      const p = this.player;
      const e = this.enemy;
      const el = this.el;
      const set = (fill, text, s) => {
        const f = Math.max(0, s.health / s.maxHealth);
        fill.style.width = f * 100 + '%';
        fill.className = 'fill' + (s === e ? ' enemy' : '') + (f < 0.25 ? ' low' : f < 0.5 ? ' mid' : '');
        text.textContent = Math.ceil(Math.max(0, s.health)) + ' / ' + s.maxHealth;
      };
      set(el.pHealth, el.pHealthText, p);
      set(el.eHealth, el.eHealthText, e);
      el.speed.textContent = 'Speed ' + Math.round(p.speed);
      const secs = Math.floor(this.time);
      el.diff.textContent = this.diffLabel + ' \u00b7 ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
      this.updateMarker();

      this.hitFlash = Math.max(0, this.hitFlash - dt * 2.2);
      el.hitFlash.style.opacity = this.hitFlash;
      this.warnTimer = Math.max(0, this.warnTimer - dt);
      el.warning.classList.toggle('hidden', this.warnTimer <= 0);
    }

    updateMarker() {
      const e = this.enemy;
      const marker = this.el.marker;
      const arrow = this.el.arrow;
      if (!e.alive) {
        marker.style.opacity = 0;
        arrow.style.opacity = 0;
        return;
      }
      const cam = this.camera;
      cam.updateMatrixWorld();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const v = this.tmpV.copy(e.position).applyMatrix4(this.tmpM.copy(cam.matrixWorld).invert());
      const dist = Math.round(v.length());

      if (v.z < 0) {
        const fovT = Math.tan((cam.fov * Math.PI) / 360);
        const x = v.x / (-v.z * fovT * cam.aspect);
        const y = v.y / (-v.z * fovT);
        if (Math.abs(x) < 0.92 && Math.abs(y) < 0.88) {
          marker.style.opacity = 1;
          arrow.style.opacity = 0;
          marker.style.transform = `translate(${(x * 0.5 + 0.5) * w}px, ${(-y * 0.5 + 0.5) * h}px)`;
          this.el.markerDist.textContent = dist;
          return;
        }
      }

      const flip = v.z > 0 ? -1 : 1;
      const ang = Math.atan2(v.y * flip, v.x * flip);
      marker.style.opacity = 0;
      arrow.style.opacity = 1;
      arrow.style.transform = `translate(${w / 2 + Math.cos(ang) * w * 0.42}px, ${h / 2 - Math.sin(ang) * h * 0.4}px) rotate(${-ang}rad)`;
    }
  }

  SG.Game = Game;
})(window.SG);
