(() => {
  const container = document.getElementById('canvas-container');
  const status = document.getElementById('builder-status');
  if (!container) return;
  if (!window.THREE) {
    document.getElementById('scene-loading').textContent = 'The 3D engine could not load. Check your connection and refresh.';
    return;
  }

  const limit = 3;
  const maxHeight = 6;
  const key = (x, y, z) => `${x},${y},${z}`;
  let blocks = new Set([key(0, 0, 0)]);
  let undoStack = [];
  let redoStack = [];
  let mode = 'add';
  let pointerStart = null;
  let dragging = false;
  let azimuth = Math.PI / 4;
  let elevation = .62;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x15263a);
  scene.fog = new THREE.Fog(0x15263a, 16, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.prepend(renderer.domElement);
  document.getElementById('scene-loading').remove();

  scene.add(new THREE.HemisphereLight(0xeaf5ff, 0x41617e, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.05);
  sun.position.set(-4, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -10;
  sun.shadow.camera.right = sun.shadow.camera.top = 10;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshStandardMaterial({ color: 0x1d354c, roughness: 1, side: THREE.DoubleSide }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.015;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.add(new THREE.GridHelper(7, 7, 0x63829e, 0x46627d));
  const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
  const cubeMaterial = new THREE.MeshStandardMaterial({ color: 0x8868d3, roughness: .42, metalness: .04 });
  const edgeGeometry = new THREE.EdgesGeometry(cubeGeometry);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xdbcdf8, transparent: true, opacity: .65 });
  const ghostMaterial = new THREE.MeshBasicMaterial({ color: 0xcbb9ff, transparent: true, opacity: .38, depthWrite: false });
  const ghost = new THREE.Mesh(cubeGeometry, ghostMaterial);
  ghost.visible = false;
  scene.add(ghost);
  const meshes = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function say(message) { status.textContent = message; }
  function look() {
    const radius = 12.5;
    camera.position.set(radius * Math.sin(azimuth) * Math.cos(elevation), radius * Math.sin(elevation) + 1.2, radius * Math.cos(azimuth) * Math.cos(elevation));
    camera.lookAt(0, 1.1, 0);
  }
  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderViews();
  }
  function syncMeshes() {
    meshes.forEach(mesh => { scene.remove(mesh); mesh.geometry.dispose(); });
    meshes.length = 0;
    blocks.forEach(value => {
      const [x, y, z] = value.split(',').map(Number);
      const mesh = new THREE.Mesh(cubeGeometry.clone(), cubeMaterial);
      mesh.position.set(x, y + .5, z);
      mesh.userData.cell = [x, y, z];
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));
      scene.add(mesh);
      meshes.push(mesh);
    });
    document.getElementById('cube-count').textContent = blocks.size;
    document.getElementById('undo').disabled = undoStack.length === 0;
    document.getElementById('redo').disabled = redoStack.length === 0;
    renderViews();
  }
  function change(next, message) {
    const copy = new Set(next);
    if (copy.size === blocks.size && [...copy].every(item => blocks.has(item))) return;
    undoStack.push([...blocks]);
    if (undoStack.length > 50) undoStack.shift();
    redoStack = [];
    blocks = copy;
    ghost.visible = false;
    syncMeshes();
    say(message);
  }
  function inBounds(x, y, z) { return Math.abs(x) <= limit && Math.abs(z) <= limit && y >= 0 && y < maxHeight; }
  function cellAt(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length) {
      const hit = hits[0];
      const [x, y, z] = hit.object.userData.cell;
      const normal = hit.face.normal;
      return { remove: key(x, y, z), add: [x + Math.round(normal.x), y + Math.round(normal.y), z + Math.round(normal.z)] };
    }
    const ground = raycaster.intersectObject(floor, false)[0];
    if (ground) return { add: [Math.floor(ground.point.x + .5), 0, Math.floor(ground.point.z + .5)] };
    return null;
  }
  function canAdd(cell) {
    if (!cell) return false;
    const [x, y, z] = cell;
    return inBounds(x, y, z) && !blocks.has(key(x, y, z));
  }
  function pointerMove(event) {
    if (pointerStart) {
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      if (Math.hypot(dx, dy) > 5) dragging = true;
      if (dragging) {
        azimuth -= (event.clientX - pointerStart.lastX) * .008;
        elevation = Math.max(.12, Math.min(1.25, elevation + (event.clientY - pointerStart.lastY) * .006));
        look();
      }
      pointerStart.lastX = event.clientX;
      pointerStart.lastY = event.clientY;
    }
    if (dragging || mode === 'remove') { ghost.visible = false; return; }
    const target = cellAt(event);
    ghost.visible = canAdd(target?.add);
    if (ghost.visible) ghost.position.set(target.add[0], target.add[1] + .5, target.add[2]);
  }
  renderer.domElement.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    pointerStart = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY };
    dragging = false;
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', pointerMove);
  renderer.domElement.addEventListener('pointerup', event => {
    if (!pointerStart) return;
    pointerStart = null;
    if (dragging) { dragging = false; return; }
    const target = cellAt(event);
    if (mode === 'remove') {
      if (target?.remove) { const next = new Set(blocks); next.delete(target.remove); change(next, 'Cube removed. Check how the views changed.'); }
    } else if (canAdd(target?.add)) {
      const next = new Set(blocks);
      next.add(key(...target.add));
      change(next, 'Cube added. Check how the views changed.');
    } else say('Choose a clear grid square or a supported cube face.');
  });
  renderer.domElement.addEventListener('pointercancel', () => { pointerStart = null; dragging = false; });
  renderer.domElement.addEventListener('pointerleave', () => { if (!pointerStart) ghost.visible = false; });
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(item => { const active = item === button; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', active); });
    ghost.visible = false;
    say(mode === 'add' ? 'Tap a cube face or empty grid square to add a cube.' : 'Tap a cube to remove it. Drag to rotate the shape.');
  }));
  document.getElementById('undo').addEventListener('click', () => { if (!undoStack.length) return; redoStack.push([...blocks]); blocks = new Set(undoStack.pop()); syncMeshes(); say('Last change undone.'); });
  document.getElementById('redo').addEventListener('click', () => { if (!redoStack.length) return; undoStack.push([...blocks]); blocks = new Set(redoStack.pop()); syncMeshes(); say('Change restored.'); });
  document.getElementById('clear-blocks').addEventListener('click', () => change([], 'Shape cleared. Tap the grid to start again.'));
  document.getElementById('reset-view').addEventListener('click', () => { azimuth = Math.PI / 4; elevation = .62; look(); say('Isometric camera view restored.'); });
  const examples = {
    staircase: [[-2,0,0],[-1,0,0],[-1,1,0],[0,0,0],[0,1,0],[0,2,0],[1,0,0],[1,1,0],[1,2,0],[1,3,0]],
    tower: [[-1,0,0],[-1,1,0],[-1,2,0],[0,0,0],[1,0,0],[1,1,0],[1,2,0],[1,3,0]],
    corner: [[-2,0,0],[-1,0,0],[0,0,0],[0,0,1],[0,0,2],[-1,1,0],[0,1,0],[0,1,1]]
  };
  document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => { change(examples[button.dataset.example].map(cell => key(...cell)), `${button.textContent.trim()} loaded. Try changing the shape.`); }));

  function renderViews() {
    const cells = [...blocks].map(item => item.split(',').map(Number));
    [['plan-canvas','plan'],['front-canvas','front'],['side-canvas','side']].forEach(([id, type]) => {
      const canvas = document.getElementById(id);
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * scale));
      canvas.height = Math.max(1, Math.round(rect.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      const w = rect.width, h = rect.height;
      const size = Math.min((w - 24) / 7, (h - 20) / (type === 'plan' ? 7 : 6));
      const left = (w - size * 7) / 2;
      const top = (h - size * (type === 'plan' ? 7 : 6)) / 2;
      const rows = type === 'plan' ? 7 : 6;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f8faff'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#dce5f0'; ctx.lineWidth = 1;
      for (let row = 0; row < rows; row++) for (let col = 0; col < 7; col++) ctx.strokeRect(left + col * size, top + row * size, size, size);
      const occupied = new Set();
      cells.forEach(([x,y,z]) => { const u = type === 'side' ? -z : x; const v = type === 'plan' ? z : y; occupied.add(`${u},${v}`); });
      occupied.forEach(item => {
        const [u,v] = item.split(',').map(Number);
        const col = u + 3;
        const row = type === 'plan' ? v + 3 : 5 - v;
        const px = left + col * size, py = top + row * size;
        ctx.fillStyle = type === 'plan' ? '#7454bc' : '#4f78ac';
        ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        ctx.fillRect(px + 2, py + 2, size - 4, Math.max(2, size * .18));
        ctx.strokeStyle = '#243b66'; ctx.strokeRect(px + .5, py + .5, size - 1, size - 1);
      });
    });
  }
  look();
  syncMeshes();
  new ResizeObserver(resize).observe(container);
  window.addEventListener('resize', resize);
  resize();
  function animate() { requestAnimationFrame(animate); renderer.render(scene, camera); }
  animate();
})();
