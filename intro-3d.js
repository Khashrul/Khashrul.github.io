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
    root.setAttribute('data-intro-fallback', 'on');
    return;
  }
  window.__intro3dActive = true;
  root.removeAttribute('data-intro-fallback');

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

  // Live Portfolio Screen Texture (high-DPI, drawn once)
  var scrCanvas = document.createElement('canvas');
  scrCanvas.width = 1024;
  scrCanvas.height = 610;
  var sctx = scrCanvas.getContext('2d');
  var scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  scrTex.minFilter = THREE.LinearFilter;
  scrTex.magFilter = THREE.LinearFilter;

  var avatarImg = new Image();
  var avatarReady = false;
  avatarImg.onload = function () { avatarReady = true; drawScreen(); };
  avatarImg.src = 'assets/profile-360.webp?v=20261129t';

  function drawScreen() {
    // Matches --bg (#06080b) and --dot (#141820) of the live portfolio
    sctx.fillStyle = '#06080b';
    sctx.fillRect(0, 0, 1024, 610);
    sctx.fillStyle = '#141820';
    for (var x = 16; x < 1024; x += 24) {
      for (var y = 16; y < 610; y += 24) sctx.fillRect(x, y, 2, 2);
    }

    // Top bar mock
    sctx.fillStyle = '#121418';
    sctx.beginPath();
    sctx.roundRect(72, 46, 130, 32, 16);
    sctx.fill();
    sctx.fillStyle = '#45d3a0';
    sctx.beginPath(); sctx.arc(94, 62, 5, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = '#e8ebef';
    sctx.font = '600 15px monospace';
    sctx.fillText('contact', 110, 67);

    // Avatar + Name
    var grad = sctx.createLinearGradient(72, 128, 148, 204);
    grad.addColorStop(0, '#45d3a0'); grad.addColorStop(1, '#4d88ff');
    if (avatarReady) {
      sctx.save();
      sctx.beginPath(); sctx.arc(108, 162, 34, 0, Math.PI * 2); sctx.clip();
      var iw = avatarImg.naturalWidth, ih = avatarImg.naturalHeight, side = Math.min(iw, ih);
      sctx.drawImage(avatarImg, (iw - side) / 2, Math.max(0, (ih - side) * 0.2), side, side, 74, 128, 68, 68);
      sctx.restore();
      sctx.strokeStyle = grad; sctx.lineWidth = 3;
      sctx.beginPath(); sctx.arc(108, 162, 36, 0, Math.PI * 2); sctx.stroke();
    } else {
      sctx.fillStyle = grad;
      sctx.beginPath(); sctx.arc(108, 162, 34, 0, Math.PI * 2); sctx.fill();
    }

    sctx.fillStyle = '#e8ebef';
    sctx.font = '700 32px sans-serif';
    sctx.fillText('B.M. Khashrul Alam', 164, 154);
    sctx.fillStyle = '#8c95a1';
    sctx.font = '500 18px monospace';
    sctx.fillText('Full-Stack Engineer · Dhaka', 164, 184);

    // Headline + colored chips
    sctx.fillStyle = '#e8ebef';
    sctx.font = '650 28px sans-serif';
    sctx.fillText('Full-stack engineer for platforms that move', 72, 250);

    var chips = [
      { text: 'money', color: '#45d3a0', x: 72, w: 102 },
      { text: 'power', color: '#f2b44e', x: 194, w: 100 },
      { text: 'people.', color: '#9a9fff', x: 344, w: 112 }
    ];
    chips.forEach(function (ch) {
      sctx.fillStyle = '#121418';
      sctx.strokeStyle = '#2d3440';
      sctx.lineWidth = 1.5;
      sctx.beginPath();
      sctx.roundRect(ch.x, 268, ch.w, 38, 9);
      sctx.fill();
      sctx.stroke();
      sctx.fillStyle = ch.color;
      sctx.font = 'italic 26px Georgia, serif';
      sctx.fillText(ch.text, ch.x + 14, 295);
    });
    sctx.fillStyle = '#e8ebef';
    sctx.font = '650 26px sans-serif';
    sctx.fillText(',', 178, 295);
    sctx.fillText('and', 300, 295);

    // Experience tree
    sctx.fillStyle = '#45d3a0';
    sctx.font = '500 17px monospace';
    sctx.fillText('~/experience', 72, 365);
    sctx.fillStyle = '#9aa3b0';
    sctx.fillText('├── ssl-wireless/     2021–now', 72, 400);
    sctx.fillText('├── zcommerz/         GraphQL · 35 mod', 72, 432);
    sctx.fillText('└── idcol-drs/        Solar · Modular', 72, 464);

    // Bottom slider preview
    sctx.fillStyle = '#121418';
    sctx.strokeStyle = '#2d3440';
    sctx.beginPath(); sctx.roundRect(352, 526, 320, 38, 19); sctx.fill(); sctx.stroke();
    sctx.fillStyle = '#45d3a0';
    sctx.beginPath(); sctx.roundRect(358, 532, 60, 26, 13); sctx.fill();

    scrTex.needsUpdate = true;
  }
  drawScreen();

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

  // Recessed screen bezel (dark CRT glass backing)
  var bezel = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.32, 0.08), plasticDark);
  bezel.position.set(0, 1.3, 0.34);
  monitor.add(bezel);

  // Dark off-state CRT glass
  var glassBacking = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 1.18),
    new THREE.MeshStandardMaterial({ color: 0x050709, roughness: 0.14, metalness: 0.25 })
  );
  glassBacking.position.set(0, 1.3, 0.382);
  monitor.add(glassBacking);

  var screenMat = new THREE.MeshBasicMaterial({
    map: scrTex, transparent: true, opacity: 0
  });
  var screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.18), screenMat);
  screenMesh.position.set(0, 1.3, 0.385);
  monitor.add(screenMesh);

  // CRT Power-On Beam & Static Shader Overlay
  var staticMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uOpacity: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec2 vUv;',
      'uniform float uTime;',
      'uniform float uOpen;',
      'uniform float uOpacity;',
      'float hash(vec2 p) {',
      '  p = fract(p * vec2(123.34, 456.21));',
      '  p += dot(p, p + 45.32);',
      '  return fract(p.x * p.y);',
      '}',
      'void main() {',
      '  vec2 uv = vUv;',
      '  float r = length((uv - 0.5) * vec2(1.15, 1.0));',
      '  float vig = pow(smoothstep(0.78, 0.05, r), 1.4);',
      '  float t = floor(uTime * 30.0);',
      '  float n = hash(floor(uv * vec2(220.0, 140.0)) + t);',
      '  float scan = 0.85 + 0.15 * sin(uv.y * 360.0);',
      '  float line = exp(-abs(uv.y - 0.5) * 32.0);',
      '  float hot = (1.0 - smoothstep(0.0, 0.35, uOpen)) * 2.4 * line;',
      '  vec3 phosphor = vec3(0.42, 0.62, 0.58) * (0.35 + 0.65 * n) * scan + vec3(0.75, 0.95, 0.9) * hot;',
      '  float alpha = uOpacity * clamp(vig + hot, 0.0, 1.0);',
      '  gl_FragColor = vec4(phosphor * vig + vec3(0.8, 1.0, 0.92) * hot, alpha);',
      '}'
    ].join('\n')
  });
  var staticMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.18), staticMat);
  staticMesh.position.set(0, 1.3, 0.388);
  staticMesh.scale.set(0.001, 0.001, 1);
  staticMesh.visible = false;
  monitor.add(staticMesh);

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

  // 3. 3D Sculpted Retro 2-Button Mouse + Cord
  var mouse = new THREE.Group();
  mouse.position.set(1.52, 0, 0.85);
  scene.add(mouse);

  // Dark bottom base pad (two-tone seam on desk)
  var skirtShape = new THREE.Shape();
  var sw2 = 0.24, sl2 = 0.42, sr = 0.12;
  skirtShape.moveTo(-sw2 + sr, -sl2);
  skirtShape.lineTo(sw2 - sr, -sl2);
  skirtShape.quadraticCurveTo(sw2, -sl2, sw2, -sl2 + sr);
  skirtShape.lineTo(sw2, sl2 - sr);
  skirtShape.quadraticCurveTo(sw2, sl2, sw2 - sr, sl2);
  skirtShape.lineTo(-sw2 + sr, sl2);
  skirtShape.quadraticCurveTo(-sw2, sl2, -sw2, sl2 - sr);
  skirtShape.lineTo(-sw2, -sl2 + sr);
  skirtShape.quadraticCurveTo(-sw2, -sl2, -sw2 + sr, -sl2);

  var skirtGeo = new THREE.ExtrudeGeometry(skirtShape, {
    depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 3
  });
  skirtGeo.rotateX(Math.PI / 2);
  var mouseSkirt = new THREE.Mesh(skirtGeo, plasticDark);
  mouseSkirt.position.y = 0.028;
  mouseSkirt.castShadow = true;
  mouseSkirt.receiveShadow = true;
  mouse.add(mouseSkirt);

  // Ergonomic curved side-profile extruded along X with smooth bevels
  var mProfile = new THREE.Shape();
  mProfile.moveTo(-0.38, 0.02);
  mProfile.lineTo(0.38, 0.02);
  mProfile.quadraticCurveTo(0.41, 0.09, 0.34, 0.145);
  mProfile.bezierCurveTo(0.22, 0.20, 0.02, 0.205, -0.10, 0.175);
  mProfile.lineTo(-0.34, 0.11);
  mProfile.quadraticCurveTo(-0.40, 0.08, -0.38, 0.02);

  var shellGeo = new THREE.ExtrudeGeometry(mProfile, {
    depth: 0.38, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.045, bevelSegments: 8, curveSegments: 20
  });
  shellGeo.center();
  // Extruded along +Z in 2D shape space; rotateY(-PI/2) puts profile Z->X, profile X->Z
  shellGeo.rotateY(-Math.PI / 2);
  var mouseBody = new THREE.Mesh(shellGeo, plasticLight);
  mouseBody.position.set(0, 0.115, 0);
  mouseBody.castShadow = true;
  mouseBody.receiveShadow = true;
  mouse.add(mouseBody);

  // Bevelled retro mouse buttons conforming to the front slope
  function makeMouseButton() {
    var bs = new THREE.Shape();
    var bw = 0.092, bh = 0.145, br = 0.024;
    bs.moveTo(-bw + br, -bh);
    bs.lineTo(bw - br, -bh);
    bs.quadraticCurveTo(bw, -bh, bw, -bh + br);
    bs.lineTo(bw, bh - br);
    bs.quadraticCurveTo(bw, bh, bw - br, bh);
    bs.lineTo(-bw + br, bh);
    bs.quadraticCurveTo(-bw, bh, -bw, bh - br);
    bs.lineTo(-bw, -bh + br);
    bs.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
    var bg = new THREE.ExtrudeGeometry(bs, {
      depth: 0.024, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 4
    });
    bg.rotateX(Math.PI / 2);
    return bg;
  }
  var btnGeo = makeMouseButton();
  var mLeft = new THREE.Mesh(btnGeo, keyDarkMat);
  mLeft.position.set(-0.108, 0.174, -0.205);
  mLeft.rotation.x = 0.23;
  mLeft.castShadow = true;
  mouse.add(mLeft);

  var mRight = new THREE.Mesh(btnGeo, keyDarkMat);
  mRight.position.set(0.108, 0.174, -0.205);
  mRight.rotation.x = 0.23;
  mRight.castShadow = true;
  mouse.add(mRight);

  // Recessed dark button well seam
  var btnWell = new THREE.Mesh(new THREE.BoxGeometry(0.415, 0.015, 0.315), plasticDark);
  btnWell.position.set(0, 0.158, -0.205);
  btnWell.rotation.x = 0.23;
  mouse.add(btnWell);

  // Side RGB badge
  var sideBadge = addRgbBadge(mouse, 0.258, 0.075, 0.16, 0.65);
  sideBadge.rotation.y = Math.PI / 2;

  // Curved retro mouse cable sweeping to behind the monitor
  var cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.52, 0.045, 0.43),
    new THREE.Vector3(1.52, 0.016, 0.20),
    new THREE.Vector3(1.68, 0.014, -0.18),
    new THREE.Vector3(1.42, 0.014, -0.68),
    new THREE.Vector3(0.65, 0.016, -0.95)
  ]);
  var mouseCord = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 44, 0.014, 10, false),
    plasticMid
  );
  mouseCord.castShadow = true;
  scene.add(mouseCord);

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

  // Animation loop: assemble -> power -> boot -> zoom (+ overlapped fade) -> off
  var startTime = performance.now();
  var running = true;
  var stage = 'assemble';
  var fadeStarted = false;
  var SCR_X = -0.2, SCR_Y = 1.3, SCR_Z = -0.565;

  // Spherical state captured at start of zoom
  var zLookX = -0.1, zLookY = 0.75, zLookZ = -0.15;
  var zDistStart = 5.2, zAzStart = 0.45, zElStart = 0.38;

  function finishFade() {
    if (fadeStarted) return;
    fadeStarted = true;
    root.setAttribute('data-intro', 'done');
    setTimeout(function () {
      stage = 'off';
      running = false;
      window.removeEventListener('resize', onResize);
      root.setAttribute('data-intro', 'off');
      setTimeout(function () {
        try {
          renderer.dispose();
          renderer.forceContextLoss();
        } catch (e) {}
      }, 450);
    }, 500);
  }
  window.__intro3dSkip = finishFade;

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuart(t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
  function smoothstep(t) { return t * t * (3 - 2 * t); }

  function animate(now) {
    if (!running) return;
    var elapsed = (now - startTime) / 1000;

    // 1. Cascade keycaps during assemble (0 -> 1.15s)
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

    if (stage === 'assemble') {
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
      screenGlow.intensity = 0;
      if (elapsed >= 1.75) stage = 'power';
    } else if (stage === 'power') {
      var pt = elapsed - 1.75;
      staticMesh.visible = true;
      var sx = pt < 0.14 ? easeOutCubic(pt / 0.14) : 1;
      var sy = pt < 0.14 ? 0.015 : 0.015 + 0.985 * easeOutCubic(Math.min(1, (pt - 0.14) / 0.30));
      staticMesh.scale.set(Math.max(0.001, sx), sy, 1);
      staticMat.uniforms.uTime.value = elapsed;
      staticMat.uniforms.uOpen.value = Math.min(1, pt / 0.44);
      staticMat.uniforms.uOpacity.value = 1;
      screenGlow.intensity = 2.2 * sx * Math.sqrt(sy);
      if (pt >= 0.55) stage = 'boot';
    } else if (stage === 'boot') {
      var bt = elapsed - 2.30;
      var b = smoothstep(Math.min(1, bt / 0.45));
      screenMat.opacity = b;
      staticMat.uniforms.uTime.value = elapsed;
      staticMat.uniforms.uOpacity.value = Math.pow(1 - b, 1.6);
      screenGlow.intensity = 2.2 - 1.45 * b;
      if (bt >= 0.45) staticMesh.visible = false;
      if (bt >= 0.65) {
        stage = 'zoom';
        // Capture exact spherical coordinates relative to initial lookAt for seamless zoom
        var dx = camera.position.x - zLookX;
        var dy = camera.position.y - zLookY;
        var dz = camera.position.z - zLookZ;
        zDistStart = Math.sqrt(dx * dx + dy * dy + dz * dz);
        zElStart = Math.asin(Math.max(-0.99, Math.min(0.99, dy / zDistStart)));
        zAzStart = Math.atan2(dx, dz);
      }
    } else if (stage === 'zoom') {
      var zt = Math.min(1, (elapsed - 2.95) / 1.22);
      var a = easeInOutQuart(zt);

      var tx = zLookX + (SCR_X - zLookX) * a;
      var ty = zLookY + (SCR_Y - zLookY) * a;
      var tz = zLookZ + (SCR_Z - zLookZ) * a;

      var az = zAzStart * (1 - a);
      var el = zElStart * (1 - a);

      var halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var dMatch = Math.min(0.585 / halfTan, 0.985 / (halfTan * camera.aspect));
      // Exponential interpolation gives constant apparent zoom speed
      var d = zDistStart * Math.pow(dMatch / zDistStart, a);

      camera.position.set(
        tx + d * Math.cos(el) * Math.sin(az),
        ty + d * Math.sin(el),
        tz + d * Math.cos(el) * Math.cos(az)
      );
      camera.lookAt(tx, ty, tz);

      // Gently dim fake 2D CRT text into #06080b dot-matrix as real page fades in
      if (zt > 0.62) {
        var dim = smoothstep(Math.min(1, (zt - 0.62) / 0.38));
        screenMat.opacity = 1 - 0.85 * dim;
      }

      // Overlap fade with the final glide so motion never freezes before handoff
      if (zt >= 0.68 && !fadeStarted) finishFade();
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
