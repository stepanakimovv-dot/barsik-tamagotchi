/**
 * «Мастерская Теслы» — 3D-сцена шестерней (Three.js).
 * Рисует механизм по набору шестерней и анимирует «разгадку» (вращение + разряды).
 *
 * window API:
 *   __teslaInit()               — создать сцену (идемпотентно)
 *   __teslaSetLevel(config)     — config = { gears:[...], belts:[{a,b}] }
 *   __teslaReveal()             — прокрутить шестерни (показать правильное движение)
 *   __teslaSpark(options)       — короткие электрические разряды; options = { success?: boolean }
 *   __teslaReset()              — остановить и вернуть шестерни в ноль, погасить разряды
 *   __teslaDestroy()            — снять сцену
 *
 * При prefers-reduced-motion разряды и вращение отключаются.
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
  // Ремень строится в setLevel как замкнутая лента: две касательные + две дуги.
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
    var REVEAL_DURATION = 0.9;

    var SPARK_BOLTS = 6;
    var SPARK_POINTS = 14;
    var sparksGroup = new THREE.Group();
    sparksGroup.visible = false;
    group.add(sparksGroup);

    var sparkMaterial = new THREE.LineBasicMaterial({
      color: 0xcff6ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var sparkLines = [];
    for (var sb = 0; sb < SPARK_BOLTS; sb++) {
      var sparkPositions = new Float32Array(SPARK_POINTS * 3);
      var sparkGeometry = new THREE.BufferGeometry();
      sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
      sparkGeometry.setDrawRange(0, 0);
      var sparkLine = new THREE.Line(sparkGeometry, sparkMaterial);
      sparkLine.visible = false;
      sparkLine.frustumCulled = false;
      sparksGroup.add(sparkLine);
      sparkLines.push({
        line: sparkLine,
        geometry: sparkGeometry,
        positions: sparkPositions,
      });
    }

    var sparkLight = new THREE.PointLight(0x8fdcff, 0, 14);
    group.add(sparkLight);

    var sparkActive = false;
    var sparkElapsed = 0;
    var sparkDuration = 0.5;
    var sparkFlickerTimer = 0;
    var sparkBaseOpacity = 0.9;
    var sparkLightBase = 1.4;
    var sparkSuccess = true;

    function clear() {
      revealing = false;
      revealTime = 0;
      stopSpark();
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
      var disposedBeltMaterials = [];
      while (beltsGroup.children.length) {
        var c = beltsGroup.children[0];
        beltsGroup.remove(c);
        if (c.geometry) c.geometry.dispose();
        if (c.material && disposedBeltMaterials.indexOf(c.material) === -1) {
          disposedBeltMaterials.push(c.material);
          c.material.dispose();
        }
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

      if (config && config.belts && config.belts.length > 0) {
        addBelts(config.belts);
      }

      function addBelts(belts) {
        var BELT_THICKNESS = 0.18;
        var BELT_Z = 0.32;
        var BELT_DEPTH = 0.26;
        var mat = new THREE.MeshStandardMaterial({
          color: 0xe07a3f,
          roughness: 0.5,
          metalness: 0.25,
          emissive: 0x3a1a08,
          emissiveIntensity: 0.35,
        });

        function visualRadius(spec) {
          // У зубчатой шестерни наружный радиус учитывает высоту зуба.
          return spec.teeth ? spec.radius * 1.22 : spec.radius;
        }

        function addStrap(x1, y1, x2, y2) {
          var dx = x2 - x1;
          var dy = y2 - y1;
          var len = Math.sqrt(dx * dx + dy * dy) + 0.04;
          var strap = new THREE.Mesh(
            new THREE.BoxGeometry(len, BELT_THICKNESS, BELT_DEPTH),
            mat
          );
          strap.position.set((x1 + x2) / 2, (y1 + y2) / 2, BELT_Z);
          strap.rotation.z = Math.atan2(dy, dx);
          beltsGroup.add(strap);
        }

        function addArc(cx, cy, radius, start, length) {
          var arc = new THREE.Mesh(
            new THREE.RingGeometry(
              radius - BELT_THICKNESS / 2,
              radius + BELT_THICKNESS / 2,
              32,
              1,
              start,
              length
            ),
            mat
          );
          arc.position.set(cx, cy, BELT_Z);
          beltsGroup.add(arc);
        }

        belts.forEach(function (b) {
          var g1 = gearSpecs[b.a];
          var g2 = gearSpecs[b.b];
          if (!g1 || !g2) return;

          var dx = g2.x - g1.x;
          var dy = g2.y - g1.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 0.001) return;

          // Радиусы по осевой линии ремня: внутренняя кромка касается шкивов.
          var r1 = visualRadius(g1) + BELT_THICKNESS / 2;
          var r2 = visualRadius(g2) + BELT_THICKNESS / 2;
          var theta = Math.atan2(dy, dx);
          var ratio = (r1 - r2) / dist;
          if (ratio > 1) ratio = 1;
          if (ratio < -1) ratio = -1;
          var beta = Math.acos(ratio);

          // Две прямые ветви ремня по внешним касательным.
          var angleTop = theta + beta;
          var angleBottom = theta - beta;
          addStrap(
            g1.x + r1 * Math.cos(angleTop),
            g1.y + r1 * Math.sin(angleTop),
            g2.x + r2 * Math.cos(angleTop),
            g2.y + r2 * Math.sin(angleTop)
          );
          addStrap(
            g1.x + r1 * Math.cos(angleBottom),
            g1.y + r1 * Math.sin(angleBottom),
            g2.x + r2 * Math.cos(angleBottom),
            g2.y + r2 * Math.sin(angleBottom)
          );

          // Замкнутая полоса: дуги вокруг внешних сторон обоих шкивов.
          addArc(g1.x, g1.y, r1, angleTop, Math.PI * 2 - 2 * beta);
          addArc(g2.x, g2.y, r2, angleBottom, 2 * beta);
        });
      }
    }

    function prefersReducedMotion() {
      return (
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    }

    function stopSpark() {
      sparkActive = false;
      sparkElapsed = 0;
      sparksGroup.visible = false;
      sparkMaterial.opacity = 0;
      sparkLight.intensity = 0;
      sparkLines.forEach(function (item) {
        item.line.visible = false;
        item.geometry.setDrawRange(0, 0);
      });
    }

    function writeSparkLine(item, shape) {
      var positions = item.positions;
      var dx = shape.x2 - shape.x1;
      var dy = shape.y2 - shape.y1;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      var steps = Math.max(5, Math.min(SPARK_POINTS, Math.round(len * 2.2) + 3));
      for (var i = 0; i < steps; i++) {
        var t = i / (steps - 1);
        var envelope = Math.sin(Math.PI * t);
        var zig = i % 2 === 0 ? 1 : -1;
        var offset =
          i === 0 || i === steps - 1
            ? 0
            : (Math.random() - 0.5) * 1.4 * shape.jitter * (0.35 + 0.65 * envelope) +
              zig * shape.jitter * 0.28 * envelope * Math.random();
        var o = i * 3;
        positions[o] = shape.x1 + dx * t + nx * offset;
        positions[o + 1] = shape.y1 + dy * t + ny * offset;
        positions[o + 2] = shape.z;
      }
      item.geometry.setDrawRange(0, steps);
      item.geometry.attributes.position.needsUpdate = true;
      item.line.visible = true;
    }

    function buildSparks(success) {
      var shapes = [];
      if (!gearSpecs.length) {
        sparksGroup.visible = false;
        return;
      }
      var i;
      var g1;
      var g2;

      function topY(g) {
        return g.y + g.radius * 1.22 + 0.18;
      }

      function addCrown(g, angle, length) {
        var r = g.radius * 1.22;
        var x = g.x + Math.cos(angle) * r;
        var y = g.y + Math.sin(angle) * r;
        shapes.push({
          x1: x,
          y1: y,
          x2: x + Math.cos(angle) * length,
          y2: y + Math.sin(angle) * length,
          jitter: 0.09,
          z: 0.66,
        });
      }

      if (!success) {
        var first = gearSpecs[0];
        var firstR = first.radius;
        shapes.push({
          x1: first.x - firstR * 0.7,
          y1: first.y + firstR * 0.95,
          x2: first.x + firstR * 0.7,
          y2: first.y + firstR * 1.0,
          jitter: 0.16,
          z: 0.62,
        });
        if (gearSpecs.length > 1) {
          var next = gearSpecs[1];
          shapes.push({
            x1: first.x + firstR * 0.7,
            y1: first.y + firstR * 1.0,
            x2: (first.x + next.x) / 2,
            y2: first.y + firstR * 0.2,
            jitter: 0.12,
            z: 0.6,
          });
        }
      } else {
        for (i = 0; i < gearSpecs.length - 1 && shapes.length < SPARK_BOLTS; i++) {
          g1 = gearSpecs[i];
          g2 = gearSpecs[i + 1];
          shapes.push({
            x1: g1.x,
            y1: topY(g1),
            x2: g2.x,
            y2: topY(g2),
            jitter: Math.max(0.16, Math.min(0.32, Math.abs(g2.x - g1.x) * 0.14)),
            z: 0.62,
          });
        }
        if (shapes.length < SPARK_BOLTS) {
          addCrown(gearSpecs[0], Math.PI * 0.78, 0.55);
        }
        if (shapes.length < SPARK_BOLTS) {
          addCrown(gearSpecs[gearSpecs.length - 1], Math.PI * 0.22, 0.55);
        }
      }

      for (i = 0; i < sparkLines.length; i++) {
        if (i < shapes.length) {
          writeSparkLine(sparkLines[i], shapes[i]);
        } else {
          sparkLines[i].line.visible = false;
          sparkLines[i].geometry.setDrawRange(0, 0);
        }
      }
      sparksGroup.visible = shapes.length > 0;
    }

    function spark(options) {
      if (prefersReducedMotion() || !gearSpecs.length) return;
      var success = !options || options.success !== false;
      sparkSuccess = success;
      sparkActive = true;
      sparkElapsed = 0;
      sparkFlickerTimer = 0;
      sparkDuration = success ? 0.55 : 0.35;
      sparkBaseOpacity = success ? 0.95 : 0.55;
      sparkLightBase = success ? 1.5 : 0.65;
      sparkMaterial.color.setHex(success ? 0xcff6ff : 0x74c9ff);
      sparkLight.color.setHex(success ? 0x8fdcff : 0x74c9ff);
      var mid = gearSpecs[Math.floor(gearSpecs.length / 2)];
      sparkLight.position.set(mid.x, mid.y + mid.radius * 0.5, 1.6);
      buildSparks(success);
      sparkMaterial.opacity = sparkBaseOpacity;
      sparkLight.intensity = sparkLightBase;
    }

    function reveal() {
      if (prefersReducedMotion()) {
        revealing = false;
        return;
      }
      revealing = true;
      revealTime = 0;
    }

    function reset() {
      revealing = false;
      revealTime = 0;
      stopSpark();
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
        if (revealTime > REVEAL_DURATION) revealing = false;
      }

      if (sparkActive) {
        sparkElapsed += dt;
        sparkFlickerTimer += dt;
        var sparkLeft = 1 - sparkElapsed / sparkDuration;
        if (sparkLeft <= 0) {
          stopSpark();
        } else {
          if (sparkFlickerTimer >= 0.055) {
            sparkFlickerTimer = 0;
            buildSparks(sparkSuccess);
          }
          sparkMaterial.opacity = sparkBaseOpacity * sparkLeft * (0.7 + Math.random() * 0.3);
          sparkLight.intensity = sparkLightBase * sparkLeft * sparkLeft;
        }
      }

      renderer.render(scene, camera);
    }

    function destroy() {
      cancelAnimationFrame(raf);
      clear();
      sparkLines.forEach(function (item) {
        sparksGroup.remove(item.line);
        item.geometry.dispose();
      });
      sparkMaterial.dispose();
      group.remove(sparksGroup);
      group.remove(sparkLight);
      window.removeEventListener('resize', onResize);
      if (observer) observer.disconnect();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
      state = null;
    }

    state = { setLevel: setLevel, reveal: reveal, spark: spark, reset: reset, destroy: destroy };
    animate();
  }

  window.__teslaInit = init;
  window.__teslaSetLevel = function (config) {
    if (state) state.setLevel(config);
  };
  window.__teslaReveal = function () {
    if (state) state.reveal();
  };
  window.__teslaSpark = function (options) {
    if (state) state.spark(options);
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
