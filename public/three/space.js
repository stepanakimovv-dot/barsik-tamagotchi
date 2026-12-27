/**
 * «Наши миры» — интерактивная 3D-планетная система (Three.js, глобальный THREE).
 *
 * Планеты = демо-проекты. Данные приходят из data-planets на #space-planets (JSON):
 *   [{ id, name, href, color, accent }, ...]
 *
 * Управление:
 *   - тянуть мышкой/пальцем  → вращать систему (с инерцией);
 *   - навести на планету     → подсветка, увеличение, подпись;
 *   - клик по планете        → переход на демо;
 *   - без движения           → плавное автовращение.
 *
 * Наружу: window.__spacePlanetsInit / window.__spacePlanetsDestroy.
 */
(function () {
  'use strict';

  var state = null;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Детерминированный «случайный» 0..1 (чтобы текстуры были стабильными).
  function rand(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  // Мягкое радиальное свечение (для звёздочки и ореолов планет).
  function makeGlowTexture(THREE, color) {
    var size = 128;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.32, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // Процедурная текстура планеты: базовый цвет + пятнышки + звёздочки.
  function makePlanetTexture(THREE, base, accent, seed) {
    var size = 512;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');

    // База: цвет + вертикальное затемнение для объёма.
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    var shade = ctx.createLinearGradient(0, 0, 0, size);
    shade.addColorStop(0, 'rgba(255,255,255,0.16)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);

    // Пятнышки (как у гепарда) — мягкие тёмные пятна.
    var i;
    for (i = 0; i < 26; i++) {
      var x = rand(seed * 7 + i) * size;
      var y = rand(seed * 13 + i * 3) * size;
      var r = 14 + rand(seed + i * 5) * 34;
      var spot = ctx.createRadialGradient(x, y, 0, x, y, r);
      spot.addColorStop(0, 'rgba(0,0,0,0.40)');
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Звёздочки (четырёхлуч) — как в эмблеме Specki & Astra.
    for (i = 0; i < 20; i++) {
      var sx = rand(seed * 3 + i * 2) * size;
      var sy = rand(seed * 5 + i * 7) * size;
      var sr = 5 + rand(seed + i) * 9;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -sr);
      ctx.quadraticCurveTo(sr * 0.22, -sr * 0.22, sr, 0);
      ctx.quadraticCurveTo(sr * 0.22, sr * 0.22, 0, sr);
      ctx.quadraticCurveTo(-sr * 0.22, sr * 0.22, -sr, 0);
      ctx.quadraticCurveTo(-sr * 0.22, -sr * 0.22, 0, -sr);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function init() {
    if (state) return;

    var THREE = window.THREE;
    var container = document.getElementById('space-planets');
    if (!THREE || !container) return;

    var planetsData = [];
    try {
      planetsData = JSON.parse(container.getAttribute('data-planets') || '[]') || [];
    } catch (e) {
      planetsData = [];
    }
    if (!planetsData.length) return;

    var width = container.clientWidth || 640;
    var height = container.clientHeight || 460;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      container.setAttribute('data-webgl', 'fail');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    var reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 220);
    camera.position.set(0, 5.4, 11.4);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0x93a4d8, 0.8));
    var sunLight = new THREE.PointLight(0xffd98a, 2.4, 70);
    scene.add(sunLight);
    var rimLight = new THREE.DirectionalLight(0x88ccff, 0.85);
    rimLight.position.set(-7, 5, 9);
    scene.add(rimLight);

    var system = new THREE.Group();
    scene.add(system);

    // Центральная Звёздочка.
    var star = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 40, 40),
      new THREE.MeshStandardMaterial({
        color: 0xffe6a8,
        emissive: 0xffc94d,
        emissiveIntensity: 1.5,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    system.add(star);

    var starGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowTexture(THREE, 'rgba(255,217,138,0.95)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.9,
      })
    );
    starGlow.scale.set(5.2, 5.2, 1);
    system.add(starGlow);

    var planetMeshes = [];
    var pivots = [];
    var orbitSpeeds = [];
    var count = planetsData.length;

    planetsData.forEach(function (planet, i) {
      var orbitRadius = 2.15 + i * 0.95;
      var radius = 0.5 + (i % 3) * 0.08;
      var baseColor = planet.color || '#7fb2ff';
      var accentColor = planet.accent || '#ffe6a8';

      var pivot = new THREE.Group();
      pivot.rotation.y = (i * Math.PI * 2) / count + 0.6;
      system.add(pivot);

      var holder = new THREE.Group();
      holder.position.x = orbitRadius;
      pivot.add(holder);

      var texture = makePlanetTexture(THREE, baseColor, accentColor, i + 1);
      var material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.72,
        metalness: 0.08,
        emissive: new THREE.Color(baseColor),
        emissiveIntensity: 0.16,
      });
      var mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 48), material);
      mesh.userData = { index: i, href: planet.href, name: planet.name };
      holder.add(mesh);

      // Мягкий ореол вокруг планеты.
      var halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeGlowTexture(THREE, 'rgba(255,255,255,0.9)'),
          color: new THREE.Color(accentColor),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.3,
        })
      );
      halo.scale.set(radius * 4.2, radius * 4.2, 1);
      mesh.add(halo);

      // Кольцо у последней планеты — как у Сатурна.
      if (i === count - 1) {
        var ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 1.75, radius * 0.14, 14, 56),
          new THREE.MeshStandardMaterial({
            color: 0xffe6a8,
            emissive: 0xd4a72c,
            emissiveIntensity: 0.5,
            roughness: 0.5,
            transparent: true,
            opacity: 0.85,
          })
        );
        ring.rotation.x = Math.PI / 2.3;
        mesh.add(ring);
      }

      planetMeshes.push(mesh);
      pivots.push(pivot);
      orbitSpeeds.push(0.1 + i * 0.035);
    });

    // Звёздное поле (глубина сцены).
    var starCount = 700;
    var positions = new Float32Array(starCount * 3);
    for (var s = 0; s < starCount; s++) {
      var r = 16 + rand(s + 1) * 26;
      var theta = rand(s * 2 + 3) * Math.PI * 2;
      var phi = Math.acos(2 * rand(s * 3 + 5) - 1);
      positions[s * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[s * 3 + 1] = r * Math.cos(phi) * 0.7;
      positions[s * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xdfe9ff,
        size: 0.16,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    scene.add(starField);

    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2(-10, -10);
    var hovered = -1;
    var dragging = false;
    var moved = 0;
    var lastX = 0;
    var lastY = 0;
    var velY = 0;
    var velX = 0;

    // Подпись над наведённой планетой.
    var tip = document.createElement('div');
    tip.style.cssText =
      'position:absolute;left:0;top:0;transform:translate(-50%,-150%);pointer-events:none;' +
      'padding:5px 12px;border-radius:999px;background:rgba(12,15,22,0.88);' +
      'border:1px solid rgba(230,193,90,0.7);color:#F9E9B8;' +
      'font:600 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;' +
      'white-space:nowrap;opacity:0;transition:opacity .15s ease;z-index:5;';
    container.appendChild(tip);
    container.style.cursor = 'grab';

    function setPointerFromEvent(e) {
      var rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerDown(e) {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = 0;
      velX = 0;
      container.style.cursor = 'grabbing';
      if (container.setPointerCapture && e.pointerId != null) {
        try {
          container.setPointerCapture(e.pointerId);
        } catch (err) {
          /* игнорируем */
        }
      }
    }

    function onPointerMove(e) {
      setPointerFromEvent(e);
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      velY = dx * 0.006;
      velX = dy * 0.004;
      system.rotation.y += velY;
      system.rotation.x = clamp(system.rotation.x + velX, -0.75, 0.75);
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      container.style.cursor = hovered >= 0 ? 'pointer' : 'grab';
    }

    function onClick() {
      if (moved > 8) return;
      if (hovered >= 0 && planetMeshes[hovered]) {
        var href = planetMeshes[hovered].userData.href;
        if (href) window.location.assign(href);
      }
    }

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('click', onClick);

    function onResize() {
      var w = container.clientWidth || 640;
      var h = container.clientHeight || 460;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    var observer = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(onResize);
      observer.observe(container);
    } else {
      window.addEventListener('resize', onResize);
    }

    var clock = new THREE.Clock();
    var raf = 0;
    var autoSpeed = reduced ? 0 : 0.12;
    var tmpVec = new THREE.Vector3();

    function animate() {
      raf = requestAnimationFrame(animate);
      var dt = Math.min(clock.getDelta(), 0.05);

      // Автовращение + инерция после броска.
      if (!dragging) {
        system.rotation.y += velY + autoSpeed * dt;
        velY *= 0.94;
        velX *= 0.9;
        system.rotation.x = clamp(system.rotation.x + velX, -0.75, 0.75);
        if (!reduced) {
          system.rotation.x += (0 - system.rotation.x) * 0.01;
        }
      }

      // Орбиты, вращение планет, подсветка при наведении.
      for (var i = 0; i < pivots.length; i++) {
        if (!reduced) {
          pivots[i].rotation.y += orbitSpeeds[i] * dt;
        }
        var m = planetMeshes[i];
        if (!reduced) {
          m.rotation.y += dt * 0.35;
        }
        var targetScale = i === hovered ? 1.25 : 1;
        var nextScale = m.scale.x + (targetScale - m.scale.x) * 0.18;
        m.scale.set(nextScale, nextScale, nextScale);
        var targetEm = i === hovered ? 0.75 : 0.16;
        m.material.emissiveIntensity += (targetEm - m.material.emissiveIntensity) * 0.18;
      }

      // Пульс Звёздочки.
      if (!reduced) {
        var pulse = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.04;
        star.scale.set(pulse, pulse, pulse);
        starGlow.scale.set(5.2 * pulse, 5.2 * pulse, 1);
      }

      // Параллакс звёздного поля за курсором (лёгкая реакция на мышь).
      starField.rotation.y += (pointer.x * 0.12 - starField.rotation.y) * 0.04;
      starField.rotation.x += (-pointer.y * 0.08 - starField.rotation.x) * 0.04;

      // Наведение: луч из камеры в точку курсора.
      if (!dragging) {
        raycaster.setFromCamera(pointer, camera);
        var hits = raycaster.intersectObjects(planetMeshes, false);
        var idx = hits.length ? hits[0].object.userData.index : -1;
        if (idx !== hovered) {
          hovered = idx;
          container.style.cursor = idx >= 0 ? 'pointer' : 'grab';
        }
      }

      // Подпись над наведённой планетой.
      if (hovered >= 0 && planetMeshes[hovered]) {
        planetMeshes[hovered].getWorldPosition(tmpVec);
        tmpVec.project(camera);
        var cw = container.clientWidth || width;
        var ch = container.clientHeight || height;
        tip.style.left = ((tmpVec.x * 0.5 + 0.5) * cw).toFixed(1) + 'px';
        tip.style.top = ((-tmpVec.y * 0.5 + 0.5) * ch).toFixed(1) + 'px';
        tip.textContent = planetMeshes[hovered].userData.name || '';
        tip.style.opacity = '1';
      } else {
        tip.style.opacity = '0';
      }

      renderer.render(scene, camera);
    }

    function destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('click', onClick);
      if (observer) observer.disconnect();
      if (tip.parentNode) tip.parentNode.removeChild(tip);
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      scene.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      container.style.cursor = '';
      state = null;
    }

    state = { destroy: destroy };
    animate();
  }

  window.__spacePlanetsInit = init;
  window.__spacePlanetsDestroy = function () {
    if (state && typeof state.destroy === 'function') state.destroy();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
