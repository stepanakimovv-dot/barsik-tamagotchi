/**
 * «Мастерская Теслы» — 3D-сцена шестерней (Three.js).
 * Рисует механизм по набору шестерней и анимирует «разгадку» (вращение).
 *
 * window API:
 *   __teslaInit()               — создать сцену (идемпотентно)
 *   __teslaSetLevel(config)     — config = { gears:[...], belts:[{a,b}] }
 *   __teslaReveal()             — прокрутить шестерни (показать правильное движение)
 *   __teslaReset()              — остановить и вернуть шестерни в ноль
 *   __teslaDestroy()            — снять сцену
 *
 * gear = { id, x, y, radius, teeth, spin, speed, input }
 *   spin:  +1 = по часовой, -1 = против часовой (на экране)
 *   speed: множитель (для передаточного числа)
 *   teeth: 0 = гладкий шкив (ремень), иначе количество зубьев
 */
(function () {
  'use strict';

  var state = null;

  // Профиль шестерни: зубья чередуются по радиусу; teeth=0 → гладкий диск.
  function makeGearShape(radius, teeth, toothDepth) {
    var shape = new THREE.Shape();
    if (!teeth) {
      shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
      return shape;
    }
    var rootR = radius - toothDepth;
    var outerR = radius + toothDepth;
    var stepsPerTooth = 10;
    var total = teeth * stepsPerTooth;
    var first = true;
    for (var i = 0; i < total; i++) {
      var t = i / total;
      var angle = t * Math.PI * 2;
      var step = i % stepsPerTooth;
      var r = step < stepsPerTooth / 2 ? outerR : rootR;
      var x = Math.cos(angle) * r;
      var y = Math.sin(angle) * r;
      if (first) {
        shape.moveTo(x, y);
        first = false;
      } else {
        shape.lineTo(x, y);
      }
    }
    shape.closePath();
    return shape;
  }

  // Буква-метка (А, Б, В…) на прозрачном канвасе.
  function makeLabelTexture(THREE, letter) {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#F9E9B8';
    ctx.font = 'bold 40px Georgia, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 32, 34);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function init() {
    if (state) return;

    var THREE = window.THREE;
    var container = document.getElementById('tesla-scene');
    if (!THREE || !container) return;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      container.setAttribute('data-webgl', 'fail');
      return;
    }

    var width = container.clientWidth || 720;
    var height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(0, 1.2, 12.5);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xfff3e0, 0.85));
    var key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(4, 6, 8);
    scene.add(key);
    var rim = new THREE.PointLight(0x74c9ff, 0.8, 40);
    rim.position.set(-6, 2, 4);
    scene.add(rim);

    var group = new THREE.Group();
    group.rotation.x = -0.14;
    scene.add(group);

    var beltsGroup = new THREE.Group();
    group.add(beltsGroup);

    var gearMeshes = [];
    var labels = [];
    var gearSpecs = [];
    var revealing = false;
    var revealTime = 0;

    function clear() {
      revealing = false;
      gearMeshes.forEach(function (m) {
        group.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      });
      labels.forEach(function (l) {
        group.remove(l);
        l.material.map.dispose();
        l.material.dispose();
      });
      while (beltsGroup.children.length) {
        var c = beltsGroup.children[0];
        beltsGroup.remove(c);
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      }
      gearMeshes = [];
      labels = [];
      gearSpecs = [];
    }

    function setLevel(config) {
      clear();
      var data = (config && config.gears) || [];
      data.forEach(function (spec) {
        var toothDepth = spec.radius * 0.22;
        var shape = makeGearShape(spec.radius, spec.teeth, toothDepth);
        var geom = new THREE.ExtrudeGeometry(shape, {
          depth: 0.5,
          bevelEnabled: false,
          curveSegments: 10,
        });
        geom.translate(0, 0, -0.25);

        var color = spec.input ? 0xd4a72c : spec.output ? 0x4fb0e8 : 0xb87333;
        var mat = new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.42,
          metalness: 0.6,
          emissive: spec.input ? 0xd4a72c : spec.output ? 0x2e7fa8 : 0x000000,
          emissiveIntensity: spec.input || spec.output ? 0.45 : 0,
        });
        var mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(spec.x, spec.y, 0);
        mesh.userData = spec;
        group.add(mesh);
        gearMeshes.push(mesh);
        gearSpecs.push(spec);

        var label = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: makeLabelTexture(THREE, spec.id),
            transparent: true,
            depthTest: false,
          })
        );
        label.scale.set(1.0, 1.0, 1);
        label.position.set(spec.x, spec.y + spec.radius + 0.85, 0);
        group.add(label);
        labels.push(label);
      });

      if (config && config.belts) {
        config.belts.forEach(function (b) {
          var g1 = gearSpecs[b.a];
          var g2 = gearSpecs[b.b];
          if (!g1 || !g2) return;
          var midX = (g1.x + g2.x) / 2;
          var span = Math.abs(g2.x - g1.x);
          var y = (g1.y + g2.y) / 2;
          var r = g1.radius;
          var mat = new THREE.MeshStandardMaterial({
            color: 0x5a3d24,
            roughness: 0.65,
            metalness: 0.2,
          });
          [-1, 1].forEach(function (side) {
            var strap = new THREE.Mesh(new THREE.BoxGeometry(span, 0.16, 0.6), mat);
            strap.position.set(midX, y + r * side, 0);
            beltsGroup.add(strap);
          });
        });
      }
    }

    function reveal() {
      revealing = true;
      revealTime = 0;
    }

    function reset() {
      revealing = false;
      gearMeshes.forEach(function (m) {
        m.rotation.z = 0;
      });
    }

    function onResize() {
      var w = container.clientWidth || 720;
      var h = container.clientHeight || 420;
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

    function animate() {
      raf = requestAnimationFrame(animate);
      var dt = Math.min(clock.getDelta(), 0.05);

      if (revealing) {
        revealTime += dt;
        gearMeshes.forEach(function (m) {
          var s = m.userData;
          // spin: +1 = по часовой (на экране) → rotation.z убывает.
          m.rotation.z -= (s.spin || 1) * (s.speed || 1) * dt * 2.4;
        });
        if (revealTime > 2.4) revealing = false;
      }

      renderer.render(scene, camera);
    }

    function destroy() {
      cancelAnimationFrame(raf);
      clear();
      window.removeEventListener('resize', onResize);
      if (observer) observer.disconnect();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
      state = null;
    }

    state = { setLevel: setLevel, reveal: reveal, reset: reset, destroy: destroy };
    animate();
  }

  window.__teslaInit = init;
  window.__teslaSetLevel = function (config) {
    if (state) state.setLevel(config);
  };
  window.__teslaReveal = function () {
    if (state) state.reveal();
  };
  window.__teslaReset = function () {
    if (state) state.reset();
  };
  window.__teslaDestroy = function () {
    if (state) state.destroy();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
