// Real 3D WebGL Retro CRT Workstation Intro (Three.js)
// Renders a matte desk, 3D CRT monitor with live glowing portfolio screen,
// cascading TKL mechanical keyboard keycaps, and 2-button retro mouse.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

(function () {
  var root = document.documentElement;
  if (root.getAttribute('data-intro') !== 'on') return;
  var canvas = document.getElementById('intro-3d');
  var loader = document.getElementById('intro-loader');
  if (!canvas || !loader) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    return;
  }

  // Hide CSS fallback once WebGL is ready
  var fallback = loader.querySelector('.crt-desk');
  if (fallback) fallback.style.display = 'none';

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x13151a);
  scene.fog = new THREE.FogExp2(0x13151a, 0.045);

  var camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.02, 40);
  camera.position.set(-1.5, 2.35, 3.7);
  camera.lookAt(0, 0.45, 0.35);

  // Studio Lighting
  scene.add(new THREE.AmbientLight(0xd8e0ec, 0.55));
  var keyLight = new THREE.DirectionalLight(0xfff6ea, 1.85);
  keyLight.position.set(4.5, 7.5, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -5;
  keyLight.shadow.camera.right = 5;
  keyLight.shadow.camera.top = 5;
  keyLight.shadow.camera.bottom = -5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0x7aa2ff, 0.65);
  rimLight.position.set(-5, 4, -4);
  scene.add(rimLight);

  var screenGlow = new THREE.PointLight(0x45d3a0, 0.45, 4);
  screenGlow.position.set(0, 1.35, 0.8);
  scene.add(screenGlow);

  // Materials
  var deskMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.88, metalness: 0.05 });
  var plasticLight = new THREE.MeshStandardMaterial({ color: 0xbec3cb, roughness: 0.44, metalness: 0.06 });
  var plasticMid = new THREE.MeshStandardMaterial({ color: 0x8f96a0, roughness: 0.5, metalness: 0.08 });
  var plasticDark = new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.65, metalness: 0.1 });
  var keyLightMat = new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.42, metalness: 0.04 });
  var keyDarkMat = new THREE.MeshStandardMaterial({ color: 0x676d78, roughness: 0.48, metalness: 0.06 });
  var metalMat = new THREE.MeshStandardMaterial({ color: 0xd6dbe2, roughness: 0.25, metalness: 0.82 });

  // Matte Desk
  var desk = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), deskMat);
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  // Helper: RGB Badge
  function addRgbBadge(parent, x, y, z, scale) {
    var s = scale || 1;
    var g = new THREE.Group();
    [0xe5534b, 0x45d3a0, 0x4d88ff].forEach(function (hex, idx) {
      var m = new THREE.Mesh(
        new THREE.BoxGeometry(0.065 * s, 0.045 * s, 0.018 * s),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 })
      );
      m.position.x = (idx - 1) * 0.07 * s;
      g.add(m);
    });
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  // Live Portfolio Screen Texture
  var scrCanvas = document.createElement('canvas');
  scrCanvas.width = 512;
  scrCanvas.height = 360;
  var sctx = scrCanvas.getContext('2d');
  var scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  // Profile photo for the on-screen avatar (drawn once loaded; gradient until then)
  var avatarImg = new Image();
  var avatarReady = false;
  avatarImg.onload = function () { avatarReady = true; };
  avatarImg.src = 'assets/profile-360.webp';
  function drawScreen(progress) {
    sctx.fillStyle = '#070a0e';
    sctx.fillRect(0, 0, 512, 360);
    // Dot matrix
    sctx.fillStyle = '#141922';
    for (var x = 8; x < 512; x += 16) {
      for (var y = 8; y < 360; y += 16) sctx.fillRect(x, y, 1.5, 1.5);
    }
    if (progress > 0.25) {
      var a = Math.min(1, (progress - 0.25) * 2.2);
      sctx.globalAlpha = a;
      // Top pill
      sctx.fillStyle = '#12151c';
      sctx.fillRect(28, 22, 84, 22);
      sctx.fillStyle = '#45d3a0';
      sctx.beginPath(); sctx.arc(42, 33, 4, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = '#e8ebef';
      sctx.font = '600 11px monospace';
      sctx.fillText('contact', 54, 37);

      // Avatar + Name
      var grad = sctx.createLinearGradient(28, 70, 74, 116);
      grad.addColorStop(0, '#45d3a0'); grad.addColorStop(1, '#4d88ff');
      if (avatarReady) {
        // Photo clipped to a circle, framed by an accent ring
        sctx.save();
        sctx.beginPath(); sctx.arc(52, 92, 22, 0, Math.PI * 2); sctx.clip();
        var iw = avatarImg.naturalWidth, ih = avatarImg.naturalHeight, side = Math.min(iw, ih);
        sctx.drawImage(avatarImg, (iw - side) / 2, Math.max(0, (ih - side) * 0.2), side, side, 30, 70, 44, 44);
        sctx.restore();
        sctx.strokeStyle = grad; sctx.lineWidth = 2.5;
        sctx.beginPath(); sctx.arc(52, 92, 23.5, 0, Math.PI * 2); sctx.stroke();
      } else {
        sctx.fillStyle = grad;
        sctx.beginPath(); sctx.arc(52, 92, 22, 0, Math.PI * 2); sctx.fill();
      }

      sctx.fillStyle = '#e8ebef';
      sctx.font = '700 20px sans-serif';
      sctx.fillText('B.M. Khashrul Alam', 88, 88);
      sctx.fillStyle = '#8c95a1';
      sctx.font = '500 13px monospace';
      sctx.fillText('Full-Stack Engineer · Dhaka', 88, 110);

      // Bio line + chips
      sctx.fillStyle = '#c3c9d1';
      sctx.font = '400 13px sans-serif';
      sctx.fillText('Platforms that move money, power & people.', 28, 152);

      // Experience tree
      sctx.fillStyle = '#45d3a0';
      sctx.font = '500 12px monospace';
      sctx.fillText('~/experience', 28, 196);
      sctx.fillStyle = '#9aa3b0';
      sctx.fillText('├── ssl-wireless/     2021–now', 28, 220);
      sctx.fillText('├── zcommerz/         GraphQL · 35 mod', 28, 242);
      sctx.fillText('└── idcol-drs/        Solar · Modular', 28, 264);

      // Bottom slider preview
      sctx.fillStyle = '#151920';
      sctx.fillRect(156, 308, 200, 24);
      sctx.fillStyle = '#45d3a0';
      sctx.fillRect(162, 312, 42, 16);
      sctx.globalAlpha = 1;
    }
    // Scanlines
    sctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (var sy = 0; sy < 360; sy += 4) sctx.fillRect(0, sy, 512, 1.5);
    scrTex.needsUpdate = true;
  }
  drawScreen(0);

  // 1. 3D CRT Monitor
  var monitor = new THREE.Group();
  monitor.position.set(-0.2, 0, -0.95);
  scene.add(monitor);

  var frontBody = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.05, 0.72), plasticLight);
  frontBody.position.set(0, 1.06, 0);
  frontBody.castShadow = true;
  frontBody.receiveShadow = true;
  monitor.add(frontBody);

  var rearBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.68, 1.05), plasticMid);
  rearBody.position.set(0, 1.02, -0.78);
  rearBody.castShadow = true;
  monitor.add(rearBody);

  // Recessed screen bezel
  var bezel = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.32, 0.08), plasticDark);
  bezel.position.set(0, 1.3, 0.34);
  monitor.add(bezel);

  var screenMat = new THREE.MeshStandardMaterial({
    map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.1
  });
  var screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.18), screenMat);
  screenMesh.position.set(0, 1.3, 0.385);
  monitor.add(screenMesh);

  // Lower control strip: speaker vents, 3 buttons, tuning bar, knob, RGB
  for (var v = 0; v < 7; v++) {
    var vent = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.03), plasticDark);
    vent.position.set(-1.05 + v * 0.055, 0.34, 0.36);
    monitor.add(vent);
  }
  for (var b = 0; b < 3; b++) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.05), keyLightMat);
    sw.position.set(-0.56 + b * 0.1, 0.34, 0.37);
    sw.castShadow = true;
    monitor.add(sw);
  }
  var tuningSlot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.04), plasticDark);
  tuningSlot.position.set(0.12, 0.34, 0.355);
  monitor.add(tuningSlot);
  var tuningBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 16), keyLightMat);
  tuningBar.rotation.z = Math.PI / 2;
  tuningBar.position.set(0.12, 0.34, 0.38);
  monitor.add(tuningBar);

  var knobSocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.04), plasticDark);
  knobSocket.position.set(0.84, 0.32, 0.355);
  monitor.add(knobSocket);
  var knob = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.1, 24), metalMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0.84, 0.32, 0.40);
  knob.castShadow = true;
  monitor.add(knob);

  addRgbBadge(monitor, 0.12, 0.16, 0.375, 1.0);

  // 2. 3D Tenkeyless (TKL) Mechanical Keyboard
  var kb = new THREE.Group();
  kb.position.set(-0.28, 0.07, 0.72);
  kb.rotation.x = 0.08;
  scene.add(kb);

  var kbBase = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 1.06), plasticLight);
  kbBase.castShadow = true;
  kbBase.receiveShadow = true;
  kb.add(kbBase);

  var kbWell = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.04, 0.88), plasticDark);
  kbWell.position.set(0, 0.065, -0.02);
  kb.add(kbWell);

  addRgbBadge(kb, 0.82, 0.01, 0.535, 0.85);

  // Individual 3D cascading keycaps with printed legends.
  // Realistic 6-row compact layout on a 14-column grid; '|N' widens a key to N columns.
  var LAYOUT = [
    ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Del'],
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
    ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter', 'PgUp'],
    ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift', '↑', 'PgDn'],
    ['Ctrl', 'Win', 'Alt', '|6', 'Alt', 'Ctrl', '←', '↓', '→']
  ];
  var KEY_PITCH_X = 0.164;
  var KEY_PITCH_Z = 0.142;
  var KEY_W = 0.138;
  var KEY_D = 0.12;
  var maxAniso = renderer.capabilities.getMaxAnisotropy();

  // One cached top-face material per legend + colour; sides stay plain plastic
  var legendCache = {};
  function legendMaterial(label, dark, span) {
    var id = label + '|' + dark + '|' + span;
    if (legendCache[id]) return legendCache[id];
    var cw = 128 * span, ch = 112;
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    var g = cv.getContext('2d');
    g.fillStyle = dark ? '#676d78' : '#d9dde3';
    g.fillRect(0, 0, cw, ch);
    // Subtle dished-top shading like a real keycap
    var grad = g.createRadialGradient(cw / 2, ch * 0.42, 4, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = grad;
    g.fillRect(0, 0, cw, ch);
    if (label) {
      var single = label.length === 1;
      g.fillStyle = dark ? '#eef1f5' : '#262a31';
      g.font = '700 ' + (single ? 62 : label.length <= 3 ? 38 : 30) + 'px Inter, "Helvetica Neue", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, cw / 2, ch / 2 + 2);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    var top = new THREE.MeshStandardMaterial({ map: tex, roughness: dark ? 0.48 : 0.42, metalness: 0.05 });
    var side = dark ? keyDarkMat : keyLightMat;
    // BoxGeometry face order: +x, -x, +y (top), -y, +z, -z
    legendCache[id] = [side, side, top, side, side, side];
    return legendCache[id];
  }

  var keycaps = [];
  for (var r = 0; r < LAYOUT.length; r++) {
    var c = 0;
    for (var k = 0; k < LAYOUT[r].length; k++) {
      var label = LAYOUT[r][k];
      var span = 1;
      var isSpace = label.charAt(0) === '|';
      if (isSpace) { span = parseInt(label.slice(1), 10); label = ''; }
      // Modifiers, function row and the right-hand block are dark, like the original look
      var isDark = !isSpace && (r === 0 || c === 0 || c >= 11 || r === LAYOUT.length - 1);
      var wKey = (span - 1) * KEY_PITCH_X + KEY_W;
      var kMesh = new THREE.Mesh(
        new THREE.BoxGeometry(wKey, 0.065, KEY_D),
        legendMaterial(label, isDark, span)
      );
      var kx = -1.08 + (c + (span - 1) / 2) * KEY_PITCH_X;
      var kz = -0.37 + r * KEY_PITCH_Z;
      var targetY = 0.115;
      kMesh.position.set(kx, targetY + 0.55, kz);
      kMesh.scale.set(0.8, 0.8, 0.8);
      kMesh.visible = false;
      kMesh.castShadow = true;
      kb.add(kMesh);
      keycaps.push({
        mesh: kMesh,
        targetY: targetY,
        delay: (r * 0.12) + (c * 0.02)
      });
      c += span;
    }
  }

  // 3. 3D Retro 2-Button Mouse
  var mouse = new THREE.Group();
  mouse.position.set(1.52, 0.08, 0.85);
  scene.add(mouse);

  var mouseBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.88), plasticLight);
  mouseBody.castShadow = true;
  mouseBody.receiveShadow = true;
  mouse.add(mouseBody);

  var mLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.34), keyDarkMat);
  mLeft.position.set(-0.125, 0.085, -0.22);
  mLeft.castShadow = true;
  mouse.add(mLeft);

  var mRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.34), keyDarkMat);
  mRight.position.set(0.125, 0.085, -0.22);
  mRight.castShadow = true;
  mouse.add(mRight);

  addRgbBadge(mouse, 0, -0.02, 0.445, 0.72);

  // Fit the whole workstation (monitor, keyboard, mouse) on any viewport.
  // The shot was framed for 16:9 at 36° FOV; narrower screens widen the FOV
  // to keep the same horizontal coverage (capped to avoid fisheye), and any
  // remainder is made up by pulling the camera back along its view line.
  var camFit = 1;
  var BASE_TAN = Math.tan(THREE.MathUtils.degToRad(18)); // half of 36°
  var MAX_TAN = Math.tan(THREE.MathUtils.degToRad(33));  // cap FOV at 66°
  // The workstation itself is roughly square on screen at the base framing, so
  // only viewports narrower than ~1.15:1 need extra horizontal room.
  var REF_ASPECT = 1.15;
  // Opening shot stays close and immersive (margin 1); as the camera settles
  // the margin eases up so the final frame shows the whole workstation.
  var MARGIN_START = 1.0;
  var MARGIN_END = 1.16;
  var margin = MARGIN_START;
  function fitCamera() {
    var aspect = window.innerWidth / Math.max(1, window.innerHeight);
    var tanHalf = BASE_TAN * margin * Math.max(1, REF_ASPECT / aspect);
    camFit = 1;
    if (tanHalf > MAX_TAN) { camFit = tanHalf / MAX_TAN; tanHalf = MAX_TAN; }
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanHalf));
    camera.updateProjectionMatrix();
    scene.fog.density = 0.045 / camFit; // keep the same haze when pulled back
  }
  // Place the camera at (x,y,z) looking at (tx,ty,tz), pushed back by factor f
  function placeCamera(x, y, z, tx, ty, tz, f) {
    camera.position.set(tx + (x - tx) * f, ty + (y - ty) * f, tz + (z - tz) * f);
    camera.lookAt(tx, ty, tz);
  }
  fitCamera();

  // Resize handler
  function onResize() {
    fitCamera();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize, { passive: true });

  // Animation loop
  var startTime = performance.now();
  var running = true;
  var diving = false;
  var diveStart = 0;
  var diveStartX = 2.3, diveStartY = 2.9, diveStartZ = 4.6;
  var diveLookX = -0.1, diveLookY = 0.75, diveLookZ = -0.15;

  // Listen for intro completion to trigger dive into CRT screen
  var obs = new MutationObserver(function () {
    var st = root.getAttribute('data-intro');
    if (st === 'done' && !diving) {
      diving = true;
      diveStart = performance.now();
      diveStartX = camera.position.x;
      diveStartY = camera.position.y;
      diveStartZ = camera.position.z;
    } else if (st === 'off') {
      running = false;
      obs.disconnect();
      window.removeEventListener('resize', onResize);
      setTimeout(function () {
        try { renderer.dispose(); } catch (e) {}
      }, 500);
    }
  });
  obs.observe(root, { attributes: true, attributeFilter: ['data-intro'] });

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function animate(now) {
    if (!running) return;
    var elapsed = (now - startTime) / 1000;

    // Cascade keycaps
    for (var i = 0; i < keycaps.length; i++) {
      var kc = keycaps[i];
      var kt = Math.max(0, Math.min(1, (elapsed - kc.delay) / 0.28));
      if (kt > 0) {
        kc.mesh.visible = true;
        var e = easeOutCubic(kt);
        kc.mesh.position.y = kc.targetY + (1 - e) * 0.55;
        var sc = 0.8 + 0.2 * e;
        kc.mesh.scale.set(sc, sc, sc);
      }
    }

    // Update CRT screen only while animating (avoids continuous GPU texture re-uploads)
    if (elapsed <= 1.55) {
      drawScreen(elapsed / 1.5);
    }

    if (!diving) {
      var camT = easeOutCubic(Math.min(1, elapsed / 1.65));
      margin = MARGIN_START + (MARGIN_END - MARGIN_START) * camT;
      fitCamera();
      placeCamera(
        -1.5 + camT * 3.8,
        2.35 + camT * 0.55,
        3.7 + camT * 0.9,
        -0.1, 0.55 + camT * 0.2, -0.15,
        camFit
      );
    } else {
      var dt = Math.min(1, (now - diveStart) / 360);
      var de = easeInOutCubic(dt);
      
      // Target screen center: x: -0.2, y: 1.3, z: -0.565
      var endCamX = -0.2;
      var endCamY = 1.3;
      var endCamZ = -0.46;
      var endLookX = -0.2;
      var endLookY = 1.3;
      var endLookZ = -0.565;

      camera.position.set(
        diveStartX + (endCamX - diveStartX) * de,
        diveStartY + (endCamY - diveStartY) * de,
        diveStartZ + (endCamZ - diveStartZ) * de
      );
      camera.lookAt(
        diveLookX + (endLookX - diveLookX) * de,
        diveLookY + (endLookY - diveLookY) * de,
        diveLookZ + (endLookZ - diveLookZ) * de
      );

      // Boost screen phosphor emissive bloom during the plunge
      if (screenMat) {
        screenMat.emissiveIntensity = 0.9 + dt * 2.5;
      }
      if (screenGlow) {
        screenGlow.intensity = 0.45 + dt * 3.0;
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
