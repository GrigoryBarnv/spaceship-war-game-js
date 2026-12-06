(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a14);
  scene.fog = new THREE.FogExp2(0x070a14, 0.0016);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 2500);

  const world = SG.createWorld(scene, 200);
  const particles = new SG.Particles(scene, 700, 0.8);
  const particlesBig = new SG.Particles(scene, 300, 2.2);
  const debris = new SG.Debris(scene);
  const projectiles = new SG.Projectiles(scene, particles);

  let selectedShip = 'falcon';
  let difficulty = 'medium';
  let preview = null;
  let menuTime = 0;

  const game = new SG.Game({ scene, camera, world, particles, particlesBig, debris, projectiles, onGameOver });

  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const dps = (s) => {
    const w = s.weapon;
    return (w.damage * (w.count || 1) * (w.type === 'twin' ? 2 : 1)) / w.cooldown;
  };

  const shipList = $('ship-list');
  const detail = $('ship-detail');
  SG.SHIPS.forEach((s) => {
    const card = document.createElement('button');
    card.className = 'ship-card';
    card.dataset.id = s.id;
    card.textContent = s.name;
    card.addEventListener('click', () => selectShip(s.id));
    shipList.appendChild(card);
  });

  function selectShip(id) {
    selectedShip = id;
    const s = SG.SHIPS.find((x) => x.id === id);
    for (const card of shipList.children) card.classList.toggle('active', card.dataset.id === id);
    detail.style.setProperty('--ship', hex(s.color));
    $('ship-name').textContent = s.name;
    $('ship-weapon').textContent = s.role + ' \u00b7 ' + s.weapon.name;
    $('ship-desc').textContent = s.desc;
    const stats = [
      ['Hull', s.health / 140],
      ['Speed', s.speed / 42],
      ['Agility', s.turn / 2.2],
      ['Firepower', dps(s) / 40]
    ];
    $('ship-stats').innerHTML = stats
      .map(([label, v]) => `<div class="stat"><span>${label}</span><div class="bar"><i style="width: ${Math.round(v * 100)}%"></i></div></div>`)
      .join('');
    showPreview();
  }

  function setDifficulty(id) {
    difficulty = id;
    for (const b of $('difficulty').children) b.classList.toggle('active', b.dataset.diff === id);
  }

  function showPreview() {
    if (preview) scene.remove(preview);
    preview = SG.buildShipMesh(selectedShip);
    scene.add(preview);
  }

  function launch() {
    if (game.state === 'playing') return;
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    document.body.classList.add('playing');
    const fade = $('fade');
    fade.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => fade.classList.remove('on')));
    if (preview) {
      scene.remove(preview);
      preview = null;
    }
    game.start(selectedShip, difficulty);
    lastMouse = null;
    setMouseSteering(true);
  }

  let lastMouse = null;

  function setMouseSteering(on) {
    game.useMouse = on;
    $('reticle').classList.toggle('hidden', !on);
    $('hint-mouse').classList.toggle('hidden', !on);
    $('hint-keys').classList.toggle('hidden', on);
  }

  function onGameOver(result, pdef, edef, diff) {
    const title = $('result-title');
    const bot = SG.DIFFICULTIES[diff].label + ' bot';
    title.textContent = result === 'win' ? 'Victory' : 'Defeat';
    title.className = result;
    $('result-subtitle').textContent =
      result === 'win'
        ? `Your ${pdef.name} destroyed the enemy ${edef.name} (${bot}).`
        : `Your ${pdef.name} was destroyed by the enemy ${edef.name} (${bot}).`;
    $('hud').classList.add('hidden');
    document.body.classList.remove('playing');
    $('gameover').classList.remove('hidden');
    $('again-btn').focus();
  }

  function backToMenu() {
    if (game.state === 'menu') return;
    $('gameover').classList.add('hidden');
    game.clear();
    game.state = 'menu';
    showPreview();
    $('menu').classList.remove('hidden');
  }

  $('difficulty').addEventListener('click', (e) => {
    const id = e.target.dataset && e.target.dataset.diff;
    if (id) setDifficulty(id);
  });
  $('launch-btn').addEventListener('click', launch);
  $('again-btn').addEventListener('click', backToMenu);

  window.addEventListener('keydown', (e) => {
    game.keys[e.code] = true;
    if (e.code.startsWith('Arrow')) {
      e.preventDefault();
      if (game.useMouse) setMouseSteering(false);
    }
    if (e.code === 'Enter') {
      if (!$('menu').classList.contains('hidden')) launch();
      else if (!$('gameover').classList.contains('hidden')) backToMenu();
    }
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    game.keys[e.code] = false;
  });
  window.addEventListener('blur', () => {
    game.keys = Object.create(null);
  });
  window.addEventListener('mousemove', (e) => {
    if (lastMouse && !game.useMouse) {
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      if (dx * dx + dy * dy > 100) setMouseSteering(true);
    }
    lastMouse = { x: e.clientX, y: e.clientY };
    game.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    game.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    $('reticle').style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  const camPos = new THREE.Vector3(4.8, 2.3, 9.8);
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const look = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (game.state === 'menu' && preview) {
      menuTime += dt;
      preview.rotation.y += dt * 0.45;
      preview.position.y = Math.sin(menuTime * 1.2) * 0.35;
      camera.position.copy(camPos);
      fwd.copy(preview.position).sub(camPos).normalize();
      right.crossVectors(fwd, UP).normalize();
      look.copy(preview.position).addScaledVector(right, -4.5);
      camera.lookAt(look);
    } else {
      game.update(dt);
    }

    particles.update(dt);
    particlesBig.update(dt);
    debris.update(dt);
    world.update(dt);
    renderer.render(scene, camera);
  }

  selectShip(selectedShip);
  frame();
})();
