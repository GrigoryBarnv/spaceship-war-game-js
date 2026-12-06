window.SG = window.SG || {};
(function (SG) {
  'use strict';

  const UP = new THREE.Vector3(0, 1, 0);
  const X = new THREE.Vector3(1, 0, 0);

  class BotController {
    constructor(ship, diffId, world) {
      this.ship = ship;
      this.cfg = SG.DIFFICULTIES[diffId];
      this.world = world;
      this.state = 'pursue';
      this.timer = 0;
      this.lock = 0;
      this.time = Math.random() * 100;
      this.evadeDir = new THREE.Vector3(0, 1, 0);
      this.side = new THREE.Vector3(0, 1, 0);
      this.sideTimer = 0;
      this.target = new THREE.Vector3();
      this.rel = new THREE.Vector3();
      this.perp = new THREE.Vector3();
      this.m = new THREE.Matrix4();
      this.q = new THREE.Quaternion();
      this.up = new THREE.Vector3();
      this.right = new THREE.Vector3();
    }

    update(dt, player, game) {
      const s = this.ship;
      const c = this.cfg;
      const pos = s.position;
      this.time += dt;
      const dist = player.alive ? pos.distanceTo(player.position) : 999;
      const ahead = player.alive ? this.rel.subVectors(pos, player.position).dot(player.forward) : 1;

      if (this.state === 'pursue') {
        if (ahead > 0 && dist < 16) {
          this.state = 'evade';
          this.timer = 0.6 + Math.random() * 0.6;
          this.perp.crossVectors(player.forward, Math.abs(player.forward.y) > 0.9 ? X : UP).normalize();
          this.right.crossVectors(player.forward, this.perp).normalize();
          this.evadeDir
            .copy(player.forward)
            .multiplyScalar(-1)
            .addScaledVector(this.perp, (Math.random() - 0.5) * 2.4)
            .addScaledVector(this.right, (Math.random() - 0.5) * 1.6)
            .normalize();
        }
      } else {
        this.timer -= dt;
        if (this.timer <= 0) this.state = 'pursue';
      }

      const t = this.target;
      if (this.state === 'evade' || !player.alive) {
        t.copy(pos).addScaledVector(this.evadeDir, 60);
      } else {
        if (c.offset > 0 && ahead > 0 && dist >= 60) {
          this.sideTimer -= dt;
          if (this.sideTimer <= 0) {
            this.sideTimer = 3;
            this.pickSide(player);
          }
          t.copy(player.position).addScaledVector(player.forward, -30).addScaledVector(this.side, c.offset);
        } else {
          t.copy(player.position).addScaledVector(player.forward, dist < 45 ? -14 : -2);
        }
        const amp = c.jink * 7;
        if (amp > 0 && ahead > 0 && dist > 45) {
          this.right.set(1, 0, 0).applyQuaternion(s.quaternion);
          this.up.set(0, 1, 0).applyQuaternion(s.quaternion);
          t.addScaledVector(this.right, Math.sin(this.time * 2.3) * amp);
          t.addScaledVector(this.up, Math.cos(this.time * 1.7) * amp * 0.6);
        }
      }

      if (pos.length() > this.world.radius - 18) t.copy(pos).multiplyScalar(-0.3);

      this.up.set(0, 1, 0).applyQuaternion(s.quaternion);
      this.m.lookAt(pos, t, this.up);
      this.q.setFromRotationMatrix(this.m);
      s.quaternion.rotateTowards(this.q, c.turn * s.def.turn * dt);

      if (this.state === 'evade') s.speedMul = 1.1;
      else if (ahead < 0 && dist < 22) s.speedMul = 0.55;
      else if (ahead < 0 && dist < 35) s.speedMul = 0.85;
      else s.speedMul = c.boost && dist > 50 ? 1.3 : 1;

      if (player.alive && game.inCone(s, player, 0.22)) {
        this.lock += dt;
        if (this.lock >= c.lock) game.fire(s, player, c);
      } else {
        this.lock = 0;
      }
    }
    pickSide(player) {
      const f = player.forward;
      this.perp.crossVectors(f, Math.abs(f.y) > 0.9 ? X : UP).normalize();
      this.right.crossVectors(f, this.perp).normalize();
      this.side
        .copy(this.perp)
        .multiplyScalar(Math.random() - 0.5)
        .addScaledVector(this.right, Math.random() - 0.5)
        .normalize();
    }
  }

  SG.BotController = BotController;
})(window.SG);
