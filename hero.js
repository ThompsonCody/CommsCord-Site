(() => {
  const root = document.querySelector(".hero");
  const canvas = root.querySelector(".hero-animation");
  const cabinOriginal = root.querySelector(".hero-cabin-original");
  const cabinFill = root.querySelector(".hero-cabin-fill");
  const driver = root.querySelector(".hero-driver");
  const highway = root.querySelector(".hero-highway");
  const settings = root.querySelector(".share-settings");
  const controls = settings.querySelectorAll("input");
  const details = root.querySelector(".discord-playing-details");
  const track = root.querySelector(".discord-playing-track");
  const announcement = root.querySelector(".presence-announcement");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const sequence = [[], ["track"], ["track", "speed"], ["limit", "track"]];
  const phaseDuration = 3.3;
  const enabled = new Set();
  let currentPhase = -1;
  let manualDemo = false;
  let heroVisible = true;
  let elapsed = 0;
  let previousTime;
  let animationFrame;
  let paintScene;

  function renderPresence() {
    const driving = enabled.has("speed") ? "Driving · 76 km/h" : "On the road";
    const description = enabled.has("limit") ? driving + " · Mapped limit 80 km/h" : driving;
    const showTrack = enabled.has("track");
    for (const control of controls) control.checked = enabled.has(control.value);
    details.textContent = description;
    track.hidden = !showTrack;
    return showTrack ? description + ". " + track.textContent + "." : description;
  }

  function update(time) {
    if (previousTime !== undefined) elapsed += Math.min(time - previousTime, 80) / 1000;
    previousTime = time;
    const nextPhase = Math.floor(elapsed / phaseDuration) % sequence.length;
    if (!manualDemo && nextPhase !== currentPhase) {
      currentPhase = nextPhase;
      enabled.clear();
      for (const setting of sequence[nextPhase]) enabled.add(setting);
      renderPresence();
    }
    if (paintScene) paintScene(elapsed);
    animationFrame = requestAnimationFrame(update);
  }

  function syncPlayback() {
    const shouldDraw = !reducedMotion.matches && heroVisible && !document.hidden;
    if (shouldDraw && animationFrame === undefined) {
      previousTime = undefined;
      animationFrame = requestAnimationFrame(update);
    } else if (!shouldDraw && animationFrame !== undefined) {
      cancelAnimationFrame(animationFrame);
      animationFrame = undefined;
    }
  }

  const sceneWidth = 1774;
  const sceneHeight = 887;
  const tau = 2 * Math.PI;

  function wrap(value, length) {
    return ((value % length) + length) % length;
  }

  function smoothstep(start, end, value) {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function makeCanvas(width, height) {
    const surface = document.createElement("canvas");
    surface.width = width;
    surface.height = height;
    return surface;
  }

  function paintDriverTriangle(brush, driver, origin, across, down) {
    const width = across.x - origin.x;
    const height = down.y - origin.y;
    const centerX = (origin.posedX + across.posedX + down.posedX) / 3;
    const centerY = (origin.posedY + across.posedY + down.posedY) / 3;
    // Tiny overlaps hide antialiased seams between adjacent pieces of the artwork.
    const overlap = 1 + 2.5 / Math.min(Math.abs(width), Math.abs(height));
    brush.save();
    brush.beginPath();
    brush.moveTo(centerX + (origin.posedX - centerX) * overlap, centerY + (origin.posedY - centerY) * overlap);
    brush.lineTo(centerX + (across.posedX - centerX) * overlap, centerY + (across.posedY - centerY) * overlap);
    brush.lineTo(centerX + (down.posedX - centerX) * overlap, centerY + (down.posedY - centerY) * overlap);
    brush.closePath();
    brush.clip();

    const a = (across.posedX - origin.posedX) / width;
    const b = (across.posedY - origin.posedY) / width;
    const c = (down.posedX - origin.posedX) / height;
    const d = (down.posedY - origin.posedY) / height;
    brush.transform(a, b, c, d, origin.posedX - a * origin.x - c * origin.y, origin.posedY - b * origin.x - d * origin.y);
    const left = Math.min(origin.x, across.x) - 4;
    const top = Math.min(origin.y, down.y) - 4;
    const sourceWidth = Math.abs(width) + 8;
    const sourceHeight = Math.abs(height) + 8;
    brush.drawImage(driver, left, top, sourceWidth, sourceHeight, left, top, sourceWidth, sourceHeight);
    brush.restore();
  }

  function prepareCabin() {
    const scale = canvas.width / sceneWidth;
    // Each column ends the motion just above the visible hoodie and neckline.
    const columns = [
      [357, 470], [411, 470], [456, 457], [506, 447], [550, 442], [580, 442],
      [610, 452], [640, 462], [672, 476], [698, 493], [722, 469], [750, 454],
      [785, 470], [825, 483], [906, 468], [972, 450]
    ];
    const rows = [22, 46, 105, 180, 266, 357, 395, 410, 424, 435, 446, 457, 468, 482, 496, 519];
    const left = Math.round(columns[0][0] * scale);
    const top = Math.round(rows[0] * scale);
    const width = Math.round(columns.at(-1)[0] * scale) - left;
    const height = Math.round(rows.at(-1) * scale) - top;
    const fixedCabin = makeCanvas(canvas.width, canvas.height);
    const fixedBrush = fixedCabin.getContext("2d");
    fixedBrush.drawImage(cabinFill, 0, 0, canvas.width, canvas.height);
    // Each cel supplies the upper body inside the opening.
    fixedBrush.save();
    fixedBrush.beginPath();
    fixedBrush.rect(0, 0, canvas.width, canvas.height);
    fixedBrush.rect(left, top, width, height);
    fixedBrush.clip("evenodd");
    fixedBrush.drawImage(driver, 0, 0, canvas.width, canvas.height);
    fixedBrush.restore();

    // Preserve both grips and the wheel from the original composition. Blend across the sleeves, beyond the animated area.
    const gripLayer = makeCanvas(canvas.width, canvas.height);
    const gripBrush = gripLayer.getContext("2d");
    gripBrush.drawImage(cabinOriginal, 0, 0, canvas.width, canvas.height);
    const gripBlend = gripBrush.createLinearGradient(1040 * scale, 0, 1200 * scale, 0);
    gripBlend.addColorStop(0, "transparent");
    gripBlend.addColorStop(1, "black");
    gripBrush.globalCompositeOperation = "destination-in";
    gripBrush.fillStyle = gripBlend;
    gripBrush.fillRect(0, 0, canvas.width, canvas.height);
    fixedBrush.globalCompositeOperation = "destination-out";
    fixedBrush.fillStyle = gripBlend;
    fixedBrush.fillRect(0, 0, canvas.width, canvas.height);
    fixedBrush.globalCompositeOperation = "lighter";
    fixedBrush.drawImage(gripLayer, 0, 0);

    // The face and hair turn together. Only the neck deforms as the movement meets the stationary collar.
    const points = rows.map(row => columns.map(([column, neckline]) => {
      const x = Math.round(column * scale) / scale;
      const y = Math.round(row * scale) / scale;
      const acrossHead = smoothstep(357, 411, x) * (1 - smoothstep(906, 972, x));
      const neckWeight = 1 - smoothstep(neckline - 36, neckline - 5, y);
      return {x, y, weight: acrossHead * neckWeight};
    }));
    const cels = new Map();
    const poseSteps = 12;

    function makeCel(dip) {
      const surface = makeCanvas(width, height);
      const brush = surface.getContext("2d");
      brush.setTransform(scale, 0, 0, scale, -left, -top);
      const angle = .081 * dip;
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const posed = points.map(row => row.map(({x, y, weight}) => {
        const dx = x - 687;
        const dy = y - 465;
        return {
          x, y,
          posedX: x + weight * ((cosine - 1) * dx - sine * dy),
          posedY: y + weight * (sine * dx + (cosine - 1) * dy + 5 * dip)
        };
      }));
      for (let row = 0; row < rows.length - 1; row++) {
        for (let column = 0; column < columns.length - 1; column++) {
          const upper = posed[row];
          const lower = posed[row + 1];
          paintDriverTriangle(brush, driver, upper[column], upper[column + 1], lower[column]);
          paintDriverTriangle(brush, driver, lower[column + 1], lower[column], upper[column + 1]);
        }
      }
      return surface;
    }

    return function drawCabin(brush, time) {
      const beat = Math.floor(time * 24) / 24 / .78;
      const progress = beat % 1;
      const downbeat = smoothstep(.04, .38, progress) * (1 - smoothstep(.43, .94, progress));
      const accent = .88 + .12 * Math.cos(tau * beat / 4);
      const pose = Math.round(poseSteps * downbeat * accent);
      if (!cels.has(pose)) cels.set(pose, makeCel(pose / poseSteps));
      brush.drawImage(fixedCabin, 0, 0);
      brush.drawImage(cels.get(pose), left, top);
    };
  }

  function prepareRoad() {
    const tile = makeCanvas(sceneWidth * 2, sceneHeight);
    const brush = tile.getContext("2d");
    brush.drawImage(highway, 0, 0);
    brush.translate(tile.width, 0);
    brush.scale(-1, 1);
    brush.drawImage(highway, 0, 0);
    return tile;
  }

  function makeRain() {
    let seed = 93641;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    return Array.from({length: 170}, () => {
      const depth = random();
      return {
        x: random() * (sceneWidth + 160),
        y: random() * 670,
        speed: 255 + depth * 485,
        length: 10 + 30 * depth * random(),
        opacity: .14 + depth * .29,
        depth
      };
    });
  }

  function makePainter() {
    const brush = canvas.getContext("2d", {alpha: false});
    if (!brush) return;
    const scale = canvas.width / sceneWidth;
    const road = prepareRoad();
    const drawCabin = prepareCabin();
    const rain = makeRain();
    const lights = [
      {metal: "#374968", core: "#dbe9ff", glow: "104, 153, 255"},
      {metal: "#554d68", core: "#ffe1a8", glow: "249, 154, 97"}
    ];
    const mirrors = [
      [[1295, 479], [1307, 461], [1326, 452], [1369, 448], [1374, 478], [1353, 493], [1314, 512], [1295, 514]],
      [[1581, 115], [1595, 87], [1652, 63], [1774, 12], [1774, 109], [1603, 171], [1580, 169]]
    ];

    function drawRoadBand(top, height, speed, time) {
      const offset = Math.floor(wrap(time * speed, road.width));
      for (let x = -offset; x < sceneWidth; x += road.width) {
        brush.drawImage(road, 0, top, road.width, height, x, top - 131, road.width, height);
      }
    }

    function paintStreetlight(x, base, size, color) {
      const cap = base - Math.round(278 * size);
      const fixture = x - Math.round(23 * size);
      const radius = 43 * size;
      const halo = brush.createRadialGradient(fixture, cap + 4, 1, fixture, cap + 4, radius);
      halo.addColorStop(0, "rgba(" + color.glow + ", .62)");
      halo.addColorStop(.29, "rgba(" + color.glow + ", .26)");
      halo.addColorStop(1, "rgba(" + color.glow + ", 0)");
      brush.fillStyle = halo;
      brush.fillRect(fixture - radius, cap - radius + 4, 2 * radius, 2 * radius);
      brush.fillStyle = "#171e36";
      brush.fillRect(x - 1, cap + 3, 5 * size, base - cap);
      brush.fillStyle = color.metal;
      brush.fillRect(x - 1, cap + 5, Math.max(1, 2 * size), base - cap - 4);
      brush.fillRect(fixture - 6 * size, cap, 30 * size, 5 * size);
      brush.fillStyle = color.core;
      brush.fillRect(fixture - 5 * size, cap + 4 * size, 13 * size, 4 * size);
      brush.fillRect(fixture - 2 * size, cap + 7 * size, 6 * size, 2 * size);
      if (size > .7) {
        brush.fillStyle = "rgba(" + color.glow + ", .17)";
        brush.fillRect(fixture - 17, base + 32, 34, 3);
        brush.fillRect(fixture - 11, base + 45, 22, 4);
        brush.fillRect(fixture - 28, base + 63, 56, 2);
      }
    }

    function paintRain(time) {
      brush.lineCap = "round";
      brush.strokeStyle = "#aabfe8";
      for (const drop of rain) {
        const x = wrap(drop.x - time * drop.speed * .39, sceneWidth + 160) - 80;
        const y = wrap(drop.y + time * drop.speed, 670) - 70;
        brush.globalAlpha = drop.opacity;
        brush.lineWidth = 1.05 + 1.7 * drop.depth;
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x - drop.length * .39, y + drop.length);
        brush.stroke();
      }
      brush.globalAlpha = 1;
    }

    function tintMirrors() {
      brush.fillStyle = "#0e1528c7";
      for (const corners of mirrors) {
        brush.beginPath();
        brush.moveTo(corners[0][0], corners[0][1]);
        for (const [x, y] of corners.slice(1)) brush.lineTo(x, y);
        brush.closePath();
        brush.fill();
      }
    }

    let lastFrameTime = -Infinity;
    return function paint(time) {
      if (time - lastFrameTime < .026) return;
      lastFrameTime = time;
      brush.setTransform(scale, 0, 0, scale, 0, 0);
      brush.fillStyle = "#12162a";
      brush.fillRect(0, 0, sceneWidth, sceneHeight);
      drawRoadBand(0, 587, 44, time);
      drawRoadBand(587, sceneHeight - 587, 567, time);

      // Each pole and its asphalt reflection move behind the driver and the window frame.
      brush.globalAlpha = .46;
      for (let i = 0; i < 6; i++) {
        const x = Math.round(wrap(106 + i * 353 - time * 94, 2118) - 102);
        paintStreetlight(x, 417, .38, lights[i % 3 === 0 ? 1 : 0]);
      }
      brush.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const x = Math.round(wrap(1180 + i * 576 - time * 428, 2880) - 130);
        paintStreetlight(x, 456, i % 2 ? .83 : .95, lights[i === 3 ? 1 : 0]);
      }
      paintRain(time);
      tintMirrors();

      brush.resetTransform();
      drawCabin(brush, time);
    };
  }

  for (const control of controls) {
    control.addEventListener("change", () => {
      manualDemo = true;
      if (control.checked) enabled.add(control.value);
      else enabled.delete(control.value);
      announcement.textContent = renderPresence();
    });
  }
  reducedMotion.addEventListener("change", syncPlayback);
  document.addEventListener("visibilitychange", syncPlayback);
  const observer = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(root);
  settings.disabled = false;
  renderPresence();

  // The same images serve as the still while the scene is decoded or if canvas is unavailable.
  Promise.all([cabinOriginal.decode(), cabinFill.decode(), driver.decode(), highway.decode()]).then(() => {
    paintScene = makePainter();
    if (paintScene) {
      paintScene(elapsed);
      canvas.hidden = false;
      cabinOriginal.hidden = true;
      highway.hidden = true;
    }
  }).catch(() => {});
  syncPlayback();
})();
