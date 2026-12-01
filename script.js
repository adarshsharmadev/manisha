(() => {
  const canvas = document.getElementById("skyCanvas");
  const ctx = canvas.getContext("2d");

  const replayBtn = document.getElementById("replayBtn");
  const nameInput = document.getElementById("nameInput");
  const photoInput = document.getElementById("photoInput");
  const resetPhotoBtn = document.getElementById("resetPhotoBtn");

  let W = 0;
  let H = 0;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);

  // Scene state
  let stars = [];
  let buildings = [];
  let drones = [];
  let fireworks = [];
  let defaultImage = null;
  let customImage = null;
  let displayName = "MANISHA";

  // Animation timeline (seconds)
  // 0.0 - 2.3 : Launch upward from behind skyline
  // 2.3 - 4.8 : Swirl into glowing cloud
  // 4.8+      : Settle into girl portrait + dot-matrix name + corner fireworks
  let startTime = performance.now();
  let lastTime = startTime;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    buildStars();
    buildSkyline();
    buildTargetsAndDrones();
  }

  function buildStars() {
    const count = Math.floor((W * H) / 9000);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * (H * 0.78),
        r: rand(0.4, 1.3),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.6, 2.0),
        alpha: rand(0.15, 0.55),
      });
    }
  }

  function buildSkyline() {
    buildings = [];
    const baseY = H;
    let x = -10;
    while (x < W + 20) {
      const bw = rand(26, 72);
      const bh = rand(H * 0.06, H * 0.19);
      const windows = [];
      const cols = Math.floor((bw - 8) / 9);
      const rows = Math.floor((bh - 12) / 11);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.16) {
            windows.push({
              wx: 5 + c * 9,
              wy: 8 + r * 11,
              litColor:
                Math.random() < 0.75
                  ? `rgba(255, 224, 170, ${rand(0.25, 0.65)})`
                  : `rgba(170, 210, 255, ${rand(0.2, 0.45)})`,
            });
          }
        }
      }
      buildings.push({
        x,
        y: baseY - bh,
        w: bw,
        h: bh,
        windows,
      });
      x += bw - rand(1, 6);
    }
  }

  /**
   * Draws a high-contrast, softly-lit portrait of a girl with long flowing hair
   * onto an offscreen canvas so the hexagonal halftone sampler produces a crisp
   * dot-matrix portrait.
   */
  function createDefaultGirlPortrait(size = 340) {
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const g = off.getContext("2d");

    g.fillStyle = "#000000";
    g.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.46;

    // 1. Back hair mass (soft dark-to-warm-lit silhouette)
    const hairGrad = g.createRadialGradient(
      cx + size * 0.04,
      cy - size * 0.06,
      size * 0.05,
      cx,
      cy + size * 0.04,
      size * 0.42
    );
    hairGrad.addColorStop(0, "rgba(235, 195, 175, 0.92)");
    hairGrad.addColorStop(0.55, "rgba(180, 140, 125, 0.72)");
    hairGrad.addColorStop(1, "rgba(70, 50, 45, 0.12)");

    g.fillStyle = hairGrad;
    g.beginPath();
    g.moveTo(cx - size * 0.16, cy - size * 0.24);
    g.bezierCurveTo(
      cx - size * 0.02,
      cy - size * 0.38,
      cx + size * 0.24,
      cy - size * 0.32,
      cx + size * 0.28,
      cy - size * 0.08
    );
    g.bezierCurveTo(
      cx + size * 0.33,
      cy + size * 0.14,
      cx + size * 0.32,
      cy + size * 0.34,
      cx + size * 0.25,
      cy + size * 0.45
    );
    g.lineTo(cx - size * 0.28, cy + size * 0.36);
    g.bezierCurveTo(
      cx - size * 0.34,
      cy + size * 0.15,
      cx - size * 0.26,
      cy - size * 0.1,
      cx - size * 0.16,
      cy - size * 0.24
    );
    g.closePath();
    g.fill();

    // 2. Flowing hair strands on left & right (gives organic wavy drone trails)
    g.lineCap = "round";
    const strands = [
      // Left flowing strands
      { x0: 0.32, y0: 0.28, cx1: 0.22, cy1: 0.44, cx2: 0.18, cy2: 0.56, x1: 0.09, y1: 0.62, w: 3.2, a: 0.85 },
      { x0: 0.34, y0: 0.33, cx1: 0.26, cy1: 0.48, cx2: 0.22, cy2: 0.58, x1: 0.14, y1: 0.66, w: 2.6, a: 0.75 },
      { x0: 0.35, y0: 0.38, cx1: 0.28, cy1: 0.54, cx2: 0.25, cy2: 0.62, x1: 0.21, y1: 0.70, w: 2.2, a: 0.65 },
      // Right cascading curls/strands
      { x0: 0.64, y0: 0.20, cx1: 0.78, cy1: 0.35, cx2: 0.74, cy2: 0.58, x1: 0.84, y1: 0.76, w: 3.4, a: 0.9 },
      { x0: 0.61, y0: 0.24, cx1: 0.74, cy1: 0.42, cx2: 0.68, cy2: 0.64, x1: 0.78, y1: 0.84, w: 3.0, a: 0.85 },
      { x0: 0.58, y0: 0.30, cx1: 0.70, cy1: 0.50, cx2: 0.65, cy2: 0.70, x1: 0.71, y1: 0.88, w: 2.6, a: 0.75 },
      { x0: 0.67, y0: 0.28, cx1: 0.80, cy1: 0.44, cx2: 0.78, cy2: 0.62, x1: 0.88, y1: 0.70, w: 2.4, a: 0.7 },
    ];
    for (const s of strands) {
      g.strokeStyle = `rgba(255, 220, 200, ${s.a})`;
      g.lineWidth = s.w * (size / 340);
      g.beginPath();
      g.moveTo(s.x0 * size, s.y0 * size);
      g.bezierCurveTo(
        s.cx1 * size,
        s.cy1 * size,
        s.cx2 * size,
        s.cy2 * size,
        s.x1 * size,
        s.y1 * size
      );
      g.stroke();
    }

    // 3. Neck & shoulders
    const neckGrad = g.createLinearGradient(cx, cy + size * 0.14, cx, cy + size * 0.38);
    neckGrad.addColorStop(0, "rgba(225, 190, 175, 0.85)");
    neckGrad.addColorStop(1, "rgba(90, 70, 65, 0.15)");
    g.fillStyle = neckGrad;
    g.beginPath();
    g.moveTo(cx - size * 0.09, cy + size * 0.16);
    g.lineTo(cx + size * 0.07, cy + size * 0.16);
    g.lineTo(cx + size * 0.12, cy + size * 0.36);
    g.lineTo(cx - size * 0.21, cy + size * 0.36);
    g.closePath();
    g.fill();

    // 4. Face oval (slightly turned three-quarters)
    const faceGrad = g.createRadialGradient(
      cx - size * 0.02,
      cy - size * 0.04,
      size * 0.03,
      cx,
      cy,
      size * 0.22
    );
    faceGrad.addColorStop(0, "rgba(255, 240, 232, 0.98)");
    faceGrad.addColorStop(0.65, "rgba(235, 200, 185, 0.92)");
    faceGrad.addColorStop(1, "rgba(155, 125, 115, 0.55)");

    g.fillStyle = faceGrad;
    g.beginPath();
    g.moveTo(cx - size * 0.14, cy - size * 0.12);
    g.bezierCurveTo(
      cx - size * 0.14,
      cy - size * 0.24,
      cx + size * 0.15,
      cy - size * 0.23,
      cx + size * 0.15,
      cy - size * 0.06
    );
    g.bezierCurveTo(
      cx + size * 0.15,
      cy + size * 0.1,
      cx + size * 0.05,
      cy + size * 0.2,
      cx - size * 0.03,
      cy + size * 0.2
    );
    g.bezierCurveTo(
      cx - size * 0.12,
      cy + size * 0.19,
      cx - size * 0.15,
      cy + size * 0.05,
      cx - size * 0.14,
      cy - size * 0.12
    );
    g.closePath();
    g.fill();

    // Soft cheekbone & forehead highlights
    const cheekGrad = g.createRadialGradient(
      cx - size * 0.05,
      cy + size * 0.03,
      2,
      cx - size * 0.05,
      cy + size * 0.03,
      size * 0.09
    );
    cheekGrad.addColorStop(0, "rgba(255, 250, 246, 0.55)");
    cheekGrad.addColorStop(1, "rgba(255, 250, 246, 0)");
    g.fillStyle = cheekGrad;
    g.fillRect(cx - size * 0.16, cy - size * 0.08, size * 0.24, size * 0.22);

    // 5. Dark shadow accents for eyes, eyebrows, nostrils, and smile
    // Left & right eyebrows (dark arches, cleanly separated from eyes)
    g.strokeStyle = "rgba(12, 8, 10, 0.94)";
    g.lineWidth = size * 0.015;
    g.beginPath();
    g.moveTo(cx - size * 0.105, cy - size * 0.072);
    g.quadraticCurveTo(cx - size * 0.065, cy - size * 0.098, cx - size * 0.025, cy - size * 0.074);
    g.stroke();

    g.beginPath();
    g.moveTo(cx + size * 0.028, cy - size * 0.072);
    g.quadraticCurveTo(cx + size * 0.072, cy - size * 0.094, cx + size * 0.112, cy - size * 0.062);
    g.stroke();

    // Eyes (clear dark almond shapes with subtle bright catchlight)
    g.fillStyle = "rgba(8, 5, 7, 0.98)";
    g.beginPath();
    g.ellipse(cx - size * 0.064, cy - size * 0.032, size * 0.024, size * 0.013, -0.05, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx + size * 0.068, cy - size * 0.028, size * 0.024, size * 0.013, 0.05, 0, Math.PI * 2);
    g.fill();

    // Tiny eye catchlights
    g.fillStyle = "rgba(255, 245, 240, 0.7)";
    g.beginPath();
    g.arc(cx - size * 0.058, cy - size * 0.034, size * 0.005, 0, Math.PI * 2);
    g.arc(cx + size * 0.074, cy - size * 0.03, size * 0.005, 0, Math.PI * 2);
    g.fill();

    // Nose shadow & bridge highlight
    g.strokeStyle = "rgba(255, 245, 240, 0.75)";
    g.lineWidth = size * 0.014;
    g.beginPath();
    g.moveTo(cx + size * 0.002, cy - size * 0.035);
    g.lineTo(cx - size * 0.004, cy + size * 0.04);
    g.stroke();

    g.fillStyle = "rgba(25, 14, 14, 0.78)";
    g.beginPath();
    g.ellipse(cx - size * 0.018, cy + size * 0.052, size * 0.011, size * 0.006, 0, 0, Math.PI * 2);
    g.ellipse(cx + size * 0.014, cy + size * 0.053, size * 0.011, size * 0.006, 0, 0, Math.PI * 2);
    g.fill();

    // Smiling lips (dark mouth line + bright lower lip highlight)
    g.strokeStyle = "rgba(18, 10, 12, 0.88)";
    g.lineWidth = size * 0.013;
    g.beginPath();
    g.moveTo(cx - size * 0.052, cy + size * 0.095);
    g.quadraticCurveTo(cx - size * 0.002, cy + size * 0.122, cx + size * 0.052, cy + size * 0.098);
    g.stroke();

    g.strokeStyle = "rgba(255, 240, 232, 0.8)";
    g.lineWidth = size * 0.012;
    g.beginPath();
    g.moveTo(cx - size * 0.032, cy + size * 0.126);
    g.quadraticCurveTo(cx, cy + size * 0.142, cx + size * 0.032, cy + size * 0.126);
    g.stroke();

    // 6. Dark hair parting shadow around forehead/sideburns to frame face cleanly
    g.strokeStyle = "rgba(8, 5, 6, 0.72)";
    g.lineWidth = size * 0.024;
    g.beginPath();
    g.moveTo(cx - size * 0.13, cy - size * 0.13);
    g.bezierCurveTo(
      cx - size * 0.06,
      cy - size * 0.24,
      cx + size * 0.12,
      cy - size * 0.22,
      cx + size * 0.16,
      cy - size * 0.05
    );
    g.stroke();

    return off;
  }

  /**
   * Removes border-connected teal/beige background from a photo and boosts
   * outer hair visibility while keeping facial features (eyes, brows, smile) dark.
   */
  function preprocessPhoto(imgData, w, h) {
    const bgMask = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    function isBackgroundColor(idx) {
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Dark hair/clothes are foreground
      if (lum < 0.26) return false;
      // Warm skin tones are foreground
      if (r - b > 34 && r > g + 6) return false;
      // Teal/greenish or neutral/cream wall
      return true;
    }

    function pushIfBg(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const p = y * w + x;
      if (bgMask[p]) return;
      if (isBackgroundColor(p * 4)) {
        bgMask[p] = 1;
        queue[tail++] = p;
      }
    }

    // Seed from top edge and left/right upper edges
    for (let x = 0; x < w; x++) pushIfBg(x, 0);
    for (let y = 0; y < Math.floor(h * 0.72); y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < w - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < h - 1) pushIfBg(x, y + 1);
    }

    return bgMask;
  }

  /**
   * Samples an image source into hexagonal halftone drone targets.
   */
  function samplePortraitTargets(imgSource, isPhoto = false) {
    const sampleSize = 320;
    const off = document.createElement("canvas");
    off.width = sampleSize;
    off.height = sampleSize;
    const octx = off.getContext("2d");

    octx.fillStyle = "#000";
    octx.fillRect(0, 0, sampleSize, sampleSize);

    // Cover-fit image into square
    const iw = imgSource.width || sampleSize;
    const ih = imgSource.height || sampleSize;
    const scale = Math.min(sampleSize / iw, sampleSize / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (sampleSize - dw) / 2;
    const dy = (sampleSize - dh) / 2;
    octx.drawImage(imgSource, dx, dy, dw, dh);

    const imgData = octx.getImageData(0, 0, sampleSize, sampleSize).data;
    const bgMask = isPhoto ? preprocessPhoto(imgData, sampleSize, sampleSize) : null;

    // Map portrait into screen space
    const isPortraitViewport = H > W;
    const portraitBox = isPortraitViewport
      ? Math.min(W * 0.84, H * 0.5)
      : Math.min(W * 0.72, H * 0.62);
    const startX = W * 0.5 - portraitBox * 0.5;
    const startY = isPortraitViewport ? H * 0.14 : H * 0.08;

    const step = 5.0; // Hex grid spacing in sample space
    const targets = [];
    let row = 0;

    for (let y = 4; y < sampleSize - 4; y += step * 0.866) {
      const xOffset = row % 2 === 0 ? 0 : step * 0.5;
      for (let x = 4 + xOffset; x < sampleSize - 4; x += step) {
        const px = Math.floor(x);
        const py = Math.floor(y);
        const p = py * sampleSize + px;
        if (bgMask && bgMask[p]) continue;

        // Ignore black padding outside drawn photo bounds
        if (x < dx + 2 || x > dx + dw - 2 || y < dy + 2 || y > dy + dh - 2) continue;

        const idx = p * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        if (isPhoto) {
          // Keep inner face dark features (eyes, brows, mouth) crisp,
          // while giving outer dark hair & saree a subtle warm-dot glow.
          const inFaceCore =
            x > sampleSize * 0.34 &&
            x < sampleSize * 0.66 &&
            y > sampleSize * 0.23 &&
            y < sampleSize * 0.60;

          if (!inFaceCore && lum < 0.25) {
            lum = 0.24 + lum * 0.75;
          }
          // Soft fade at bottom edge of portrait
          if (y > sampleSize * 0.86) {
            const fade = 1 - (y - sampleSize * 0.86) / (sampleSize * 0.14);
            lum *= clamp(fade, 0, 1);
          }
        }

        if (lum > 0.19) {
          const sx = startX + (x / sampleSize) * portraitBox;
          const sy = startY + (y / sampleSize) * portraitBox;
          targets.push({
            tx: sx,
            ty: sy,
            lum,
            size: 0.95 + lum * 1.4,
            isText: false,
          });
        }
      }
      row++;
    }

    return { targets, bottomY: startY + portraitBox };
  }

  /**
   * Samples dot-matrix text (e.g., MANISHA) below the portrait.
   * Dynamically scales font size so it never clips on narrow mobile screens.
   */
  function sampleTextTargets(text, centerY) {
    const clean = (text || "").trim().toUpperCase();
    if (!clean) return [];

    const spaced = clean.split("").join(" ");
    const tw = Math.min(W * 0.9, 560);
    const th = 90;
    const off = document.createElement("canvas");
    off.width = tw;
    off.height = th;
    const tctx = off.getContext("2d");

    tctx.fillStyle = "#000";
    tctx.fillRect(0, 0, tw, th);

    let fontSize = clamp(Math.floor(tw / Math.max(clean.length * 1.15, 4)), 14, 54);
    tctx.font = `600 ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
    const measured = tctx.measureText(spaced).width;
    if (measured > tw - 16) {
      fontSize = Math.max(12, Math.floor(fontSize * ((tw - 16) / measured)));
      tctx.font = `600 ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
    }

    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    tctx.fillStyle = "#ffffff";
    tctx.fillText(spaced, tw / 2, th / 2);

    const data = tctx.getImageData(0, 0, tw, th).data;
    const step = clamp(fontSize * 0.11, 2.6, 4.5);
    const dotSize = clamp(fontSize * 0.044, 1.25, 1.85);
    const targets = [];

    for (let y = 2; y < th - 2; y += step) {
      for (let x = 2; x < tw - 2; x += step) {
        const idx = (Math.floor(y) * tw + Math.floor(x)) * 4;
        if (data[idx] > 110) {
          targets.push({
            tx: W * 0.5 - tw * 0.5 + x,
            ty: centerY - th * 0.5 + y,
            lum: 0.95,
            size: dotSize,
            isText: true,
          });
        }
      }
    }
    return targets;
  }

  function buildTargetsAndDrones() {
    const activePhoto = customImage || defaultImage;
    const portraitSource = activePhoto || createDefaultGirlPortrait(340);
    const { targets: portraitTargets, bottomY } = samplePortraitTargets(
      portraitSource,
      Boolean(activePhoto)
    );
    const textCenterY = Math.min(bottomY + 26, H * 0.83);
    const textTargets = sampleTextTargets(displayName, textCenterY);

    const allTargets = [...portraitTargets, ...textTargets];

    drones = allTargets.map((t, i) => {
      // Launch origin: scattered along the bottom skyline
      const launchX = W * 0.5 + rand(-W * 0.42, W * 0.42);
      const launchY = H + rand(10, 140);

      // Swirl cloud target in center sky
      const angle = rand(0, Math.PI * 2);
      const radius = Math.pow(Math.random(), 0.55) * Math.min(W, H) * 0.24;
      const swirlX = W * 0.5 + Math.cos(angle) * radius;
      const swirlY = H * 0.44 + Math.sin(angle) * radius * 0.92;

      return {
        x: launchX,
        y: launchY,
        px: launchX,
        py: launchY,
        launchX,
        launchY,
        swirlX,
        swirlY,
        swirlAngle: angle,
        swirlRadius: radius,
        swirlSpeed: rand(1.1, 2.3) * (i % 2 === 0 ? 1 : -1),
        tx: t.tx,
        ty: t.ty,
        size: t.size,
        lum: t.lum,
        isText: t.isText,
        delay: rand(0, 0.7),
        phase: rand(0, Math.PI * 2),
        hueShift: rand(-10, 12),
      };
    });

    // Corner radial firework rings (matching the pink top-left & gold bottom-right bursts)
    fireworks = [
      {
        cx: W * 0.08,
        cy: H * 0.16,
        radius: Math.min(W, H) * 0.11,
        color: "255, 105, 165", // pink/magenta
        spokes: 72,
        phase: 0,
      },
      {
        cx: W * 0.92,
        cy: H * 0.84,
        radius: Math.min(W, H) * 0.11,
        color: "255, 215, 115", // warm gold
        spokes: 72,
        phase: 1.4,
      },
    ];
  }

  function drawSkyAndSkyline(nowSec) {
    // Deep night sky
    ctx.fillStyle = "#020206";
    ctx.fillRect(0, 0, W, H);

    // Subtle purple/indigo horizon glow behind skyline
    const horizonGrad = ctx.createLinearGradient(0, H * 0.62, 0, H);
    horizonGrad.addColorStop(0, "rgba(25, 12, 52, 0)");
    horizonGrad.addColorStop(0.65, "rgba(42, 16, 78, 0.28)");
    horizonGrad.addColorStop(1, "rgba(18, 12, 46, 0.55)");
    ctx.fillStyle = horizonGrad;
    ctx.fillRect(0, H * 0.62, W, H * 0.38);

    // Twinkling stars
    for (const s of stars) {
      const a = s.alpha * (0.65 + 0.35 * Math.sin(nowSec * s.speed + s.phase));
      ctx.fillStyle = `rgba(220, 225, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSkyline() {
    for (const b of buildings) {
      ctx.fillStyle = "#040308";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      for (const win of b.windows) {
        ctx.fillStyle = win.litColor;
        ctx.fillRect(b.x + win.wx, b.y + win.wy, 2.2, 3.2);
      }
    }
  }

  function drawFireworkRings(elapsed, nowSec) {
    if (elapsed < 4.5) return;
    const appear = clamp((elapsed - 4.5) / 1.4, 0, 1);

    for (const fw of fireworks) {
      const pulse = 0.92 + 0.08 * Math.sin(nowSec * 1.4 + fw.phase);
      const rOuter = fw.radius * pulse * appear;
      const rInner = rOuter * 0.74;

      ctx.save();
      ctx.translate(fw.cx, fw.cy);
      ctx.rotate(nowSec * 0.06 * (fw.phase === 0 ? 1 : -1));

      for (let i = 0; i < fw.spokes; i++) {
        const ang = (i / fw.spokes) * Math.PI * 2;
        const dashVar = 0.55 + 0.45 * Math.sin(i * 3.7 + nowSec * 2.2 + fw.phase);
        const r1 = rInner + (rOuter - rInner) * (1 - dashVar) * 0.35;
        const r2 = rOuter * (0.88 + 0.12 * dashVar);
        const alpha = appear * (0.25 + 0.55 * dashVar);

        ctx.strokeStyle = `rgba(${fw.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = (now - startTime) / 1000;
    const nowSec = now / 1000;

    drawSkyAndSkyline(nowSec);
    drawFireworkRings(elapsed, nowSec);

    // Update & draw drones
    ctx.save();
    for (const d of drones) {
      d.px = d.x;
      d.py = d.y;

      const localT = Math.max(0, elapsed - d.delay);

      if (elapsed < 2.3) {
        // Stage 1: Launch upward from behind skyline toward swirl cloud
        const p = easeOutCubic(clamp(localT / 1.9, 0, 1));
        d.x = d.launchX + (d.swirlX - d.launchX) * p + Math.sin(nowSec * 4 + d.phase) * 3;
        d.y = d.launchY + (d.swirlY - d.launchY) * p;
      } else if (elapsed < 4.8) {
        // Stage 2: Swirl in luminous cloud
        const swirlT = elapsed - 2.3;
        const curAngle = d.swirlAngle + swirlT * d.swirlSpeed;
        const targetX = W * 0.5 + Math.cos(curAngle) * d.swirlRadius;
        const targetY = H * 0.44 + Math.sin(curAngle) * d.swirlRadius * 0.92;
        d.x += (targetX - d.x) * Math.min(1, dt * 5.5);
        d.y += (targetY - d.y) * Math.min(1, dt * 5.5);
      } else {
        // Stage 3: Fly to final portrait & text positions with subtle hover
        const settleT = clamp((elapsed - 4.8) / 2.2, 0, 1);
        const speed = 3.2 + settleT * 5.5;
        const hoverX = Math.sin(nowSec * 1.8 + d.phase) * 0.65;
        const hoverY = Math.cos(nowSec * 1.5 + d.phase) * 0.65;
        d.x += (d.tx + hoverX - d.x) * Math.min(1, dt * speed);
        d.y += (d.ty + hoverY - d.y) * Math.min(1, dt * speed);
      }

      // Draw motion trail during launch & swirl
      const dx = d.x - d.px;
      const dy = d.y - d.py;
      const speedSq = dx * dx + dy * dy;
      if (speedSq > 2.2) {
        ctx.strokeStyle = "rgba(255, 205, 185, 0.35)";
        ctx.lineWidth = d.size * 0.9;
        ctx.beginPath();
        ctx.moveTo(d.px - dx * 1.4, d.py - dy * 1.4);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Drone core & warm peach/rose-gold glow
      const twinkle = 0.85 + 0.15 * Math.sin(nowSec * 3.0 + d.phase);
      const r = d.size * twinkle;

      // Subtle outer halo for brighter drones
      if (d.lum > 0.65 || d.isText) {
        ctx.fillStyle = d.isText
          ? "rgba(255, 195, 150, 0.16)"
          : "rgba(255, 190, 170, 0.14)";
        ctx.beginPath();
        ctx.arc(d.x, d.y, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = d.isText
        ? "rgba(255, 214, 176, 0.96)"
        : `rgba(255, ${Math.floor(210 + d.lum * 35)}, ${Math.floor(192 + d.lum * 45)}, ${(
            0.55 +
            d.lum * 0.45
          ).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawSkyline();
    requestAnimationFrame(animate);
  }

  // Controls
  replayBtn.addEventListener("click", () => {
    startTime = performance.now();
    buildTargetsAndDrones();
  });

  nameInput.addEventListener("input", (e) => {
    displayName = e.target.value;
    buildTargetsAndDrones();
    // Jump straight to formation if already settled
    if ((performance.now() - startTime) / 1000 > 4.8) {
      for (const d of drones) {
        d.x = d.tx;
        d.y = d.ty;
      }
    }
  });

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        customImage = img;
        resetPhotoBtn.hidden = false;
        startTime = performance.now();
        buildTargetsAndDrones();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  resetPhotoBtn.addEventListener("click", () => {
    customImage = null;
    photoInput.value = "";
    resetPhotoBtn.hidden = true;
    startTime = performance.now();
    buildTargetsAndDrones();
  });

  window.addEventListener("resize", resize);
  resize();

  const initialPhoto = new Image();
  initialPhoto.onload = () => {
    defaultImage = initialPhoto;
    buildTargetsAndDrones();
  };
  initialPhoto.src = "manisha.jpg";

  requestAnimationFrame(animate);
})();
