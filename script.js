
// Discourage casual image saving: disable the browser context menu and image dragging.
document.addEventListener("contextmenu", (event) => {
  if (event.target instanceof Element && event.target.closest("img")) {
    event.preventDefault();
  }
}, true);
document.addEventListener("dragstart", (event) => {
  if (event.target instanceof Element && event.target.closest("img")) {
    event.preventDefault();
  }
}, true);
document.querySelectorAll("img").forEach((img) => img.setAttribute("draggable", "false"));

const intro = document.getElementById("intro");
const doors = document.getElementById("doors");
const site = document.getElementById("site");
let hasEntered = false;

function showSite() {
  site.classList.add("visible");
  site.setAttribute("aria-hidden", "false");
  window.scrollTo(0, 0);
  requestAnimationFrame(update);
}

function enterSite() {
  if (hasEntered) return;
  hasEntered = true;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    intro.remove();
    doors.remove();
    document.body.classList.remove("locked");
    showSite();
    return;
  }

  // Fade the title away, reveal the site behind the doors, then swing the doors open in 3D.
  intro.classList.add("leaving");
  showSite();
  site.animate(
    [{ opacity: 0.4, transform: "scale(1.07)" }, { opacity: 1, transform: "scale(1)" }],
    { duration: 2400, delay: 500, easing: "cubic-bezier(.2,.7,.2,1)" }
  );
  doors.classList.add("open");

  setTimeout(() => intro.remove(), 600);
  setTimeout(() => {
    doors.classList.add("done");
    document.body.classList.remove("locked");
  }, 3000);
}

intro.addEventListener("click", enterSite);
intro.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    enterSite();
  }
});

/* ===== Scroll-driven showcase (pinned sections) ===== */
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x) => x * x * (3 - 2 * x);
const navEl = document.querySelector(".nav");
const scTrack = $("showcase"), scStage = $("scStage"), scWrap = $("scWrap"), cv = $("scCanvas"), ctx = cv.getContext("2d");
const scenes = [...document.querySelectorAll(".sc-scene")];
const dots = [...document.querySelectorAll("#scDots i")];
const scLine = $("scLine"), scBar = $("scBar"), scHint = $("scHint");
const mfTrack = $("mfTrack"), mfStage = $("mfStage");
const words = [...document.querySelectorAll(".w")];
let active = 0;

function pinProgress(track, stage) {
  const total = track.offsetHeight - stage.offsetHeight;
  return clamp((navEl.offsetHeight - track.getBoundingClientRect().top) / total);
}


// A 3D DNA double helix drawn on a canvas. Scroll spins it; the red glow travels along it as scenes change.
function drawHelix(t, s) {
  const r = scWrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width), h = Math.round(r.height);
  if (w < 10 || h < 10) return;
  if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const N = 46, grow = 0.6 + 0.4 * smooth(clamp(t / 0.35));
  const R = Math.min(w * 0.2, h * 0.17) * grow, H = h * 0.86 * grow, d = R * 6;
  const base = Math.min(w / 340, h / 330, 1.5);
  const rot = t * 2.3, focus = ((s + 0.5) / 5) * (N - 1);
  const mix = (g, a, b) => Math.round(a + (b - a) * g);
  const A = [], B = [];
  for (let k = 0; k < N; k++) {
    const g = smooth(clamp(1 - Math.abs(k - focus) / 5.5));
    const y0 = (k / (N - 1) - 0.5) * H;
    [A, B].forEach((arr, side) => {
      const a = rot + k * 0.42 + side * Math.PI;
      const z = Math.cos(a) * R, pr = d / (d - z);
      arr.push({ x: w / 2 + Math.sin(a) * R * pr, y: h / 2 + y0 * pr, z, pr, g, f: (z / R + 1) / 2 });
    });
  }
  const line = (p, q, wd, g, alpha) => {
    ctx.strokeStyle = `rgba(${mix(g, 150, 235)},${mix(g, 153, 45)},${mix(g, 160, 65)},${alpha * (0.35 + 0.65 * g)})`;
    ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  };
  for (let k = 0; k < N; k++) {
    if (k < N - 1) [A, B].forEach((arr) => line(arr[k], arr[k + 1], 2.2 * base * arr[k].pr, arr[k].g, 0.55 + 0.4 * arr[k].f));
    line(A[k], B[k], 1.6 * base, A[k].g, 0.5);
  }
  const all = A.concat(B).sort((p, q) => p.z - q.z);
  for (const p of all) {
    const rr = (5.5 + 3.5 * p.g) * base * p.pr;
    const sphere = (c0, c1, c2) => {
      const gr = ctx.createRadialGradient(p.x - rr * 0.35, p.y - rr * 0.35, rr * 0.1, p.x, p.y, rr);
      gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 6.2832); ctx.fill();
    };
    ctx.globalAlpha = 0.5 + 0.5 * p.f;
    sphere("#e6e8ec", "#7b7f86", "#25272b");
    if (p.g > 0.05) {
      ctx.globalAlpha = p.g * (0.6 + 0.4 * p.f);
      ctx.shadowColor = "rgba(192,26,47,.9)"; ctx.shadowBlur = 20 * base * p.g;
      sphere("#ffb3bb", "#d42a40", "#3a0710");
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
}

function update() {
  if (!site.classList.contains("visible")) return;

  // --- spec sheet: scroll drives the rotating prism, the text and the counters
  const p = pinProgress(scTrack, scStage);
  const t = p * 5;
  const idx = Math.min(4, Math.floor(t));
  const s = Math.min(4, idx + smooth(clamp((t - idx - 0.3) / 0.4)));
  drawHelix(t, s);

  const now = Math.round(s);
  if (now !== active) {
    active = now;
    scenes.forEach((el, i) => el.classList.toggle("on", i === now));
    dots.forEach((el, i) => el.classList.toggle("on", i === now));
  }
  scenes.forEach((el, i) => {
    const start = i === 0 ? 0 : i - 0.5;
    const c = smooth(clamp((t - start) / 0.35));
    el.querySelectorAll("[data-to]").forEach((n) => (n.textContent = Math.round(+n.dataset.to * c)));
  });
  const aStart = active === 0 ? 0 : active - 0.5;
  scLine.style.transform = `scaleX(${smooth(clamp((t - aStart) / 0.3))})`;
  scBar.style.width = p * 100 + "%";
  scHint.style.opacity = 1 - clamp(t / 0.25);

  // --- education film strip: scroll rolls the film sideways
  const fp = pinProgress(filmTrack, filmStage);
  filmStrip.style.transform = `translate3d(${-fp * Math.max(0, filmStrip.scrollWidth - filmStage.clientWidth)}px,0,0)`;
  const fi = Math.round(fp * (frames.length - 1));
  if (fi !== filmActive) { filmActive = fi; frames.forEach((el, i) => el.classList.toggle("on", i === fi)); filmSchool.textContent = frames[fi].querySelector("h3").textContent; }
  filmYear.textContent = Math.round(2014 + fp * 12);
  filmFill.style.width = fp * 100 + "%";

  // --- manifesto: words light up one by one
  const m = pinProgress(mfTrack, mfStage);
  words.forEach((w, k) => {
    const o = clamp((m / 0.8) * words.length - k);
    w.style.opacity = 0.12 + 0.88 * o;
    w.style.transform = `translateY(${(1 - o) * 16}px)`;
  });
}

if (reduce) {
  document.documentElement.classList.add("static");
  document.querySelectorAll("[data-to]").forEach((n) => (n.textContent = n.dataset.to));
} else {
  let ticking = false;
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
}

/* ===== Interactive camera viewfinder (Fig. 01) ===== */
const vf = $("vf"), vc = $("vfCanvas"), vx = vc.getContext("2d");
const vFocus = $("vfFocus"), vAf = $("vfAf"), vShots = $("vfShots"), vExp = $("vfExp"), vFlash = $("vfFlash"), vTime = $("vfTime");
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const orbs = Array.from({ length: 17 }, (_, i) => ({ bx: rnd(), by: rnd(), r: 0.06 + rnd() * 0.13, c: i % 3, sp: 0.15 + rnd() * 0.3, ph: rnd() * 6.28 }));
const orbCols = [[192, 26, 47], [176, 180, 188], [120, 14, 28]];
let fx = 0.5, fy = 0.5, tx = 0.5, ty = 0.5, hovering = false, vfSeen = false, shots = 0, lastLocked = null, lastSec = -1, lastExp = "";
const t0 = performance.now();


/* ---- live camera (optional: asks permission only when the button is pressed) ---- */
const camBtn = $("vfCam"), shotEl = $("vfShot"), shotImg = $("vfShotImg"), vHint = vf.querySelector(".vf-hint");
const cam = document.createElement("video");
cam.setAttribute("playsinline", ""); cam.muted = true; cam.autoplay = true;
cam.style.cssText = "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";
vf.appendChild(cam);
const blur = document.createElement("canvas"), blx = blur.getContext("2d");
const sharp = document.createElement("canvas"), shx = sharp.getContext("2d");
let camOn = false, camStream = null, hintTimer = 0;
const HINT = vHint.textContent;
function hintNote(msg) { vHint.textContent = msg; clearTimeout(hintTimer); hintTimer = setTimeout(() => (vHint.textContent = HINT), 3600); }
async function startCam() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { hintNote("CAMERA NOT SUPPORTED · DEMO MODE"); return; }
  camBtn.disabled = true; camBtn.textContent = "[ STARTING… ]";
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    cam.srcObject = camStream; await cam.play();
    camOn = true; vf.classList.add("cam-on");
    camBtn.textContent = "[ CLOSE CAMERA ]"; camBtn.setAttribute("aria-pressed", "true");
  } catch (err) {
    camOn = false; camBtn.textContent = "[ OPEN CAMERA ]";
    hintNote(err && err.name === "NotAllowedError" ? "CAMERA BLOCKED · DEMO MODE" : "NO CAMERA FOUND · DEMO MODE");
  }
  camBtn.disabled = false;
}
function stopCam() {
  if (camStream) camStream.getTracks().forEach((t) => t.stop());
  camStream = null; cam.srcObject = null; camOn = false; vf.classList.remove("cam-on");
  camBtn.textContent = "[ OPEN CAMERA ]"; camBtn.setAttribute("aria-pressed", "false");
}
camBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
camBtn.addEventListener("click", () => (camOn ? stopCam() : startCam()));
shotEl.addEventListener("pointerdown", (e) => e.stopPropagation());
window.addEventListener("pagehide", stopCam);

// Draws the webcam with a depth-of-field effect: soft everywhere, sharp around the focus point.
function drawCam(w, h, dpr) {
  if (cam.readyState < 2 || !cam.videoWidth) return false;
  const vw = cam.videoWidth, vh = cam.videoHeight, s = Math.max(w / vw, h / vh), dw = vw * s, dh = vh * s, dx = (w - dw) / 2, dy = (h - dh) / 2;
  const k = 1 / 14, bw = Math.max(8, Math.round(w * k)), bh = Math.max(8, Math.round(h * k));
  if (blur.width !== bw || blur.height !== bh) { blur.width = bw; blur.height = bh; }
  blx.save(); blx.translate(bw, 0); blx.scale(-1, 1); blx.drawImage(cam, dx * k, dy * k, dw * k, dh * k); blx.restore();
  vx.save(); vx.imageSmoothingEnabled = true; vx.imageSmoothingQuality = "high"; vx.drawImage(blur, 0, 0, w, h); vx.restore();

  if (sharp.width !== w * dpr || sharp.height !== h * dpr) { sharp.width = w * dpr; sharp.height = h * dpr; }
  shx.setTransform(dpr, 0, 0, dpr, 0, 0); shx.globalCompositeOperation = "source-over"; shx.clearRect(0, 0, w, h);
  shx.save(); shx.translate(w, 0); shx.scale(-1, 1); shx.drawImage(cam, dx, dy, dw, dh); shx.restore();
  const R = w * (0.26 + clamp(fx) * 0.55), gx = fx * w, gy = fy * h;
  const g = shx.createRadialGradient(gx, gy, R * 0.35, gx, gy, R);
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
  shx.globalCompositeOperation = "destination-in"; shx.fillStyle = g; shx.fillRect(0, 0, w, h); shx.globalCompositeOperation = "source-over";
  vx.drawImage(sharp, 0, 0, w, h);

  vx.save(); vx.globalCompositeOperation = "soft-light"; vx.fillStyle = "rgba(192,26,47,.28)"; vx.fillRect(0, 0, w, h); vx.restore();
  return true;
}

function takePhoto() {
  if (!camOn || vc.width < 10) return;
  try {
    const url = vc.toDataURL("image/jpeg", 0.92);
    shotImg.src = url; shotEl.href = url; shotEl.download = "ashhab-shot-" + String(shots).padStart(2, "0") + ".jpg";
    shotEl.classList.remove("show"); void shotEl.offsetWidth; shotEl.classList.add("show");
  } catch (e) {}
}

function shoot() {
  shots++;
  vShots.textContent = String(shots).padStart(2, "0");
  vFlash.classList.remove("go"); void vFlash.offsetWidth; vFlash.classList.add("go");
  takePhoto();
}
function aim(e) {
  const r = vf.getBoundingClientRect();
  tx = clamp((e.clientX - r.left) / r.width); ty = clamp((e.clientY - r.top) / r.height);
}
vf.addEventListener("pointermove", (e) => { hovering = true; aim(e); });
vf.addEventListener("pointerleave", () => { hovering = false; });
vf.addEventListener("pointerdown", (e) => { hovering = true; aim(e); shoot(); });
new IntersectionObserver((en) => { vfSeen = en[0].isIntersecting; }).observe(vf);

function drawVf(now) {
  if (!vfSeen || !site.classList.contains("visible")) return;
  const r = vf.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width), h = Math.round(r.height);
  if (w < 10) return;
  if (vc.width !== w * dpr || vc.height !== h * dpr) { vc.width = w * dpr; vc.height = h * dpr; }
  vx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g0 = vx.createLinearGradient(0, 0, w, h);
  g0.addColorStop(0, "#1c050b"); g0.addColorStop(1, "#050102");
  vx.fillStyle = g0; vx.fillRect(0, 0, w, h);

  const tm = reduce ? 0 : now / 1000;
  if (!hovering && !reduce) { tx = 0.5 + 0.28 * Math.sin(now / 1900); ty = 0.5 + 0.24 * Math.sin(now / 2700 + 1); }
  fx += (tx - fx) * 0.08; fy += (ty - fy) * 0.08;

  if (camOn && drawCam(w, h, dpr)) { /* live camera drawn */ } else for (const o of orbs) {
    const x = (o.bx + 0.03 * Math.sin(tm * o.sp + o.ph)) * w, y = (o.by + 0.03 * Math.cos(tm * o.sp * 1.3 + o.ph)) * h, rad = o.r * w;
    const sharp = smooth(clamp(1 - Math.hypot((x - fx * w) / w, (y - fy * h) / w) / 0.38)), soft = 1 - sharp;
    const [R, G, B] = orbCols[o.c];
    const g = vx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${R},${G},${B},.22)`);
    g.addColorStop(clamp(0.97 - soft * 0.85, 0.05, 0.97), `rgba(${R},${G},${B},${0.32 + 0.33 * sharp})`);
    g.addColorStop(1, `rgba(${R},${G},${B},0)`);
    vx.fillStyle = g; vx.beginPath(); vx.arc(x, y, rad, 0, 6.2832); vx.fill();
    if (sharp > 0.4) { vx.strokeStyle = `rgba(255,255,255,${0.3 * sharp})`; vx.lineWidth = 1; vx.beginPath(); vx.arc(x, y, rad * 0.97, 0, 6.2832); vx.stroke(); }
  }

  vFocus.style.transform = `translate(${fx * w}px, ${fy * h}px)`;
  const locked = Math.hypot(tx - fx, ty - fy) < 0.012;
  if (locked !== lastLocked) { lastLocked = locked; vFocus.classList.toggle("locked", locked); vAf.textContent = locked ? "LOCKED" : "FOCUSING"; }
  const iso = [100, 200, 400, 800, 1600][Math.floor(clamp(fy) * 4.99)];
  const exp = `f/${(1.8 + fx * 14.2).toFixed(1)} · ISO ${iso}`;
  if (exp !== lastExp) { lastExp = exp; vExp.textContent = exp; }
  const sec = Math.floor((now - t0) / 1000);
  if (sec !== lastSec) { lastSec = sec; vTime.textContent = String(Math.floor(sec / 60) % 60).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0"); }
}
(function vfLoop(now) { drawVf(now); requestAnimationFrame(vfLoop); })(performance.now());

/* ===== Custom cursor with a red trail (mouse devices only) ===== */
if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const root = document.documentElement;
  root.classList.add("has-cursor");
  const mk = (tag, cls) => { const el = document.createElement(tag); el.className = cls; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); return el; };
  const tc = mk("canvas", "cursor-trail"), dot = mk("div", "cursor-dot"), ring = mk("div", "cursor-ring");
  const cx = tc.getContext("2d");
  let mx = -100, my = -100, rx = -100, ry = -100, sc = 1, down = false, hot = false;
  const pts = [], LIFE = 300;
  const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 2); tc.width = innerWidth * d; tc.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  fit(); window.addEventListener("resize", fit);

  window.addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY; root.classList.add("cursor-on");
    pts.push({ x: mx, y: my, t: performance.now() });
    hot = !!(e.target.closest && e.target.closest("a,button,summary,.intro,.path,.work-item,.panel,.ticket,.hero-image,.circle-link,.log-entry,.cs-cell"));
  });
  document.addEventListener("mouseleave", () => root.classList.remove("cursor-on"));
  window.addEventListener("mousedown", () => (down = true));
  window.addEventListener("mouseup", () => (down = false));

  (function cursorLoop(now) {
    rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
    sc += ((down ? 0.8 : hot ? 1.7 : 1) - sc) * 0.2;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px) scale(${sc})`;
    ring.classList.toggle("hot", hot);
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    cx.clearRect(0, 0, innerWidth, innerHeight);
    if (pts.length > 1) {
      cx.lineCap = "round"; cx.shadowColor = "rgba(255,40,64,.9)"; cx.shadowBlur = 14;
      for (let i = 1; i < pts.length; i++) {
        const life = 1 - (now - pts[i].t) / LIFE;
        cx.strokeStyle = `rgba(214,30,54,${0.85 * life})`;
        cx.lineWidth = 1 + 7 * life;
        cx.beginPath(); cx.moveTo(pts[i - 1].x, pts[i - 1].y); cx.lineTo(pts[i].x, pts[i].y); cx.stroke();
      }
    }
    requestAnimationFrame(cursorLoop);
  })(performance.now());
}

/* ===== The Arsenal: expanding panels with live mini-scenes ===== */
const panels = [...document.querySelectorAll(".panel")];
const netC = $("netCanvas"), nx = netC.getContext("2d"), termCode = $("termCode");
let netRAF = 0, netNodes = [], netMouse = null, termTimer = 0;
netC.addEventListener("pointermove", (e) => { const r = netC.getBoundingClientRect(); netMouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
netC.addEventListener("pointerleave", () => (netMouse = null));

function netFrame() {
  const w = netC.clientWidth, h = netC.clientHeight;
  if (w > 10 && h > 10) {
    if (netC.width !== w || netC.height !== h) { netC.width = w; netC.height = h; }
    if (!netNodes.length) netNodes = Array.from({ length: 30 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6 }));
    nx.clearRect(0, 0, w, h);
    for (const n of netNodes) {
      if (!reduce) { n.x += n.vx; n.y += n.vy; }
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    }
    const all = netMouse ? netNodes.concat([netMouse]) : netNodes;
    for (let i = 0; i < all.length; i++) {
      for (let k = i + 1; k < all.length; k++) {
        const d = Math.hypot(all[i].x - all[k].x, all[i].y - all[k].y), lim = all[k] === netMouse ? 150 : 100;
        if (d < lim) { nx.strokeStyle = `rgba(214,30,54,${(1 - d / lim) * 0.7})`; nx.lineWidth = 1; nx.beginPath(); nx.moveTo(all[i].x, all[i].y); nx.lineTo(all[k].x, all[k].y); nx.stroke(); }
      }
    }
    for (const n of netNodes) { nx.fillStyle = "#f1ece2"; nx.beginPath(); nx.arc(n.x, n.y, 2.2, 0, 6.2832); nx.fill(); }
    if (netMouse) { nx.fillStyle = "#ff3b52"; nx.shadowColor = "#ff3b52"; nx.shadowBlur = 12; nx.beginPath(); nx.arc(netMouse.x, netMouse.y, 4, 0, 6.2832); nx.fill(); nx.shadowBlur = 0; }
  }
  if (!reduce) netRAF = requestAnimationFrame(netFrame);
}
const stopNet = () => { cancelAnimationFrame(netRAF); netRAF = 0; };
const startNet = () => { stopNet(); netFrame(); };

const termLines = ["$ whoami", "> ashhab, 17, curious", "$ ./learn --new-things", "loading ideas... done", "$ build --with curiosity", "> compiled. ready to ship"];
function startTerm() {
  clearTimeout(termTimer); termCode.textContent = "";
  if (reduce) { termCode.textContent = termLines.join("\n"); return; }
  let li = 0, ci = 0;
  const tick = () => {
    if (li >= termLines.length) { termTimer = setTimeout(startTerm, 2800); return; }
    ci++;
    termCode.textContent = termLines.slice(0, li).join("\n") + (li ? "\n" : "") + termLines[li].slice(0, ci);
    if (ci >= termLines[li].length) { li++; ci = 0; termTimer = setTimeout(tick, 400); } else termTimer = setTimeout(tick, 34);
  };
  tick();
}

function setOpen(i) {
  panels.forEach((p, k) => p.classList.toggle("open", k === i));
  stopNet(); clearTimeout(termTimer);
  if (i === 2) startNet();
  if (i === 3) startTerm();
}
panels.forEach((p, i) => {
  p.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") setOpen(i); });
  p.addEventListener("click", () => setOpen(i));
  p.addEventListener("focus", () => setOpen(i));
});

/* ===== Copy email button ===== */
document.querySelectorAll(".copy").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      ta.remove();
    }
    btn.textContent = "COPIED";
    setTimeout(() => (btn.textContent = "COPY"), 1600);
  });
});

/* ===== Decision dial: biostatistics <-> bioinformatics ===== */
const dc = $("dialCanvas"), dctx = dc.getContext("2d"), dRange = $("dialRange");
const dTitle = $("dialTitle"), dDesc = $("dialDesc"), dTags = $("dialTags"), endL = $("endL"), endR = $("endR");
const dStates = [
  { t: "BIOSTATISTICS", d: "Using statistics to make sense of health and biological data, from medical studies to public health.", tags: ["STATISTICS", "STUDY DESIGN", "PUBLIC HEALTH"] },
  { t: "WHY NOT BOTH?", d: "The two overlap a lot: both turn messy biological data into answers. I haven’t chosen yet, so I’m exploring both.", tags: ["DATA", "BIOLOGY", "CURIOSITY"] },
  { t: "BIOINFORMATICS", d: "Using code and computing to read and analyze biological data, like DNA and proteins.", tags: ["PROGRAMMING", "GENOMICS", "ALGORITHMS"] },
];
let dv = 0.5, dt = 0.5, dTouched = false, dSeen = false, dState = -1;
dRange.addEventListener("input", () => { dTouched = true; dt = dRange.value / 100; });
new IntersectionObserver((en) => { dSeen = en[0].isIntersecting; }).observe(dc);

function setDialState(s) {
  dState = s;
  dTitle.textContent = dStates[s].t; dDesc.textContent = dStates[s].d;
  dTags.innerHTML = dStates[s].tags.map((x) => `<li>${x}</li>`).join("");
  endL.classList.toggle("on", s === 0); endR.classList.toggle("on", s === 2);
}
setDialState(1);

function drawDial(now) {
  if (!dSeen || !site.classList.contains("visible")) return;
  const r = dc.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width), h = Math.round(r.height);
  if (w < 10) return;
  if (dc.width !== w * dpr || dc.height !== h * dpr) { dc.width = w * dpr; dc.height = h * dpr; }
  dctx.setTransform(dpr, 0, 0, dpr, 0, 0); dctx.clearRect(0, 0, w, h);

  if (!dTouched && !reduce) { dt = 0.5 + 0.4 * Math.sin(now / 1800); dRange.value = Math.round(dt * 100); }
  dv += (dt - dv) * 0.12;
  const tm = reduce ? 0 : now / 1000;
  const ac = clamp((1 - dv) * 1.7), ad = clamp(dv * 1.7);

  // statistics side: bars, a trend line and scattered points
  if (ac > 0.01) {
    dctx.save(); dctx.globalAlpha = ac; dctx.translate(-dv * 34, 0);
    const n = 14, base = h - 38, H = h - 96, bw = (w - 60) / n;
    dctx.strokeStyle = "#4a4446"; dctx.lineWidth = 1; dctx.beginPath(); dctx.moveTo(24, base); dctx.lineTo(w - 24 + 34, base); dctx.stroke();
    const top = [];
    for (let i = 0; i < n; i++) {
      const bh = (0.22 + 0.55 * Math.abs(Math.sin(i * 1.3 + 1))) * H * (0.92 + 0.08 * Math.sin(tm * 1.4 + i));
      const x = 30 + i * bw;
      dctx.fillStyle = "rgba(192,26,47,.3)"; dctx.strokeStyle = "#c01a2f";
      dctx.fillRect(x, base - bh, bw * 0.66, bh); dctx.strokeRect(x, base - bh, bw * 0.66, bh);
      top.push([x + bw * 0.33, base - bh]);
    }
    dctx.strokeStyle = "#f1ece2"; dctx.lineWidth = 1.6; dctx.beginPath();
    for (let i = 0; i < n; i++) { const y = base - H * (0.2 + 0.55 * (i / (n - 1))) - 8 * Math.sin(tm + i * 0.6); const x = 30 + i * bw + bw * 0.33; i ? dctx.lineTo(x, y) : dctx.moveTo(x, y); }
    dctx.stroke();
    dctx.fillStyle = "#f1ece2";
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const x = top[i][0] + (k ? 7 : -7), y = base - H * (0.2 + 0.55 * (i / (n - 1))) + 22 * Math.sin(i * 2.1 + k * 3 + tm * 0.8); dctx.beginPath(); dctx.arc(x, y, 2, 0, 6.2832); dctx.fill(); }
    dctx.restore();
  }

  // bioinformatics side: drifting DNA letters and a double helix
  if (ad > 0.01) {
    dctx.save(); dctx.globalAlpha = ad; dctx.translate((1 - dv) * 34, 0);
    dctx.font = '13px "DM Mono", monospace'; dctx.textAlign = "center";
    const cw = 24, ch = 26, cols = Math.ceil(w / cw), rows = Math.ceil(h / ch), scan = (tm * 1.6) % rows;
    for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) {
      const hs = ((cc * 374761393 + rr * 668265263 + Math.floor(tm * 0.7 + (cc % 3)) * 1274126177) >>> 0);
      const near = Math.abs(rr - scan) < 1.5;
      dctx.fillStyle = near ? "rgba(255,90,110,.75)" : "rgba(241,236,226,.14)";
      dctx.fillText("ATGC"[hs % 4], cc * cw + cw / 2, rr * ch + ch * 0.7);
    }
    const amp = h * 0.24, ph = tm * 1.1;
    for (let x = 6; x < w; x += 16) {
      const a1 = Math.sin(x / 52 + ph), a2 = -a1, y1 = h / 2 + a1 * amp, y2 = h / 2 + a2 * amp, depth = Math.cos(x / 52 + ph);
      dctx.strokeStyle = `rgba(214,30,54,${0.15 + 0.2 * Math.abs(depth)})`; dctx.lineWidth = 1.5;
      dctx.beginPath(); dctx.moveTo(x, y1); dctx.lineTo(x, y2); dctx.stroke();
      dctx.fillStyle = depth > 0 ? "#f1ece2" : "#c01a2f"; dctx.beginPath(); dctx.arc(x, y1, 3.2, 0, 6.2832); dctx.fill();
      dctx.fillStyle = depth > 0 ? "#c01a2f" : "#f1ece2"; dctx.beginPath(); dctx.arc(x, y2, 3.2, 0, 6.2832); dctx.fill();
    }
    dctx.restore();
  }
  const s = dv < 0.35 ? 0 : dv > 0.65 ? 2 : 1;
  if (s !== dState) setDialState(s);
}
(function dialLoop(now) { drawDial(now); requestAnimationFrame(dialLoop); })(performance.now());

/* ===== Film strip refs ===== */
const filmTrack = $("education"), filmStage = $("filmStage"), filmStrip = $("filmStrip");
const frames = [...document.querySelectorAll(".frame")];
const filmYear = $("filmYear"), filmSchool = $("filmSchool"), filmFill = $("filmFill");
let filmActive = 0;

/* ===== Hobbies: retro TV ===== */
const tvBtns = [...document.querySelectorAll(".tvbtn")], scrs = [...document.querySelectorAll(".scr")];
const osd = $("osd"), tvStatic = $("tvStatic"), tvx = tvStatic.getContext("2d"), crt = $("crt");
const chNames = ["MUSIC", "MOVIES", "SERIES"];
function burst(ms) {
  if (reduce) return;
  const w = Math.ceil(crt.clientWidth / 4), h = Math.ceil(crt.clientHeight / 4);
  tvStatic.width = w; tvStatic.height = h; tvStatic.style.opacity = 1;
  const end = performance.now() + ms;
  (function f() {
    const img = tvx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = v; img.data[i + 1] = v * 0.85; img.data[i + 2] = v * 0.85; img.data[i + 3] = 255; }
    tvx.putImageData(img, 0, 0);
    if (performance.now() < end) requestAnimationFrame(f); else tvStatic.style.opacity = 0;
  })();
}
function setChannel(i, first) {
  tvBtns.forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i); });
  scrs.forEach((s, k) => s.classList.toggle("on", k === i));
  osd.textContent = `CH 0${i + 1} · ${chNames[i]}`; osd.classList.remove("show"); void osd.offsetWidth; osd.classList.add("show");
  if (!first) burst(380);
}
tvBtns.forEach((b, i) => b.addEventListener("click", () => setChannel(i)));

const songData = [["Must Be Dreaming", "Frou Frou"], ["I Thought I Saw Your Face Today", "She & Him"], ["For the First Time", "Mac DeMarco"]];
document.querySelectorAll(".song").forEach((b) => b.addEventListener("click", () => {
  const i = +b.dataset.i, [t, a] = songData[i];
  document.querySelectorAll(".song").forEach((x) => x.classList.toggle("on", x === b));
  $("npTitle").textContent = t; $("npArtist").textContent = a; $("vinylNo").textContent = "0" + (i + 1);
  $("npLink").href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(a + " " + t);
}));
document.querySelectorAll(".ticket").forEach((t) => {
  t.addEventListener("click", () => t.classList.toggle("flip"));
  t.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t.classList.toggle("flip"); } });
});

/* ===== Hobbies: bookshelf ===== */
document.querySelectorAll(".shelf-row").forEach((row) => {
  const bs = [...row.querySelectorAll(".book")], card = row.querySelector(".book-card");
  const pick = (b, first) => {
    bs.forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    card.querySelector(".bc-tag").textContent = b.dataset.tag;
    card.querySelector(".bc-title").textContent = b.dataset.title;
    card.querySelector(".bc-by").textContent = b.dataset.by;
    card.querySelector(".bc-note").textContent = b.dataset.note;
    card.querySelector(".bc-code").textContent = "SHELF NO. " + b.dataset.code;
    if (!first) { card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap"); }
  };
  bs.forEach((b) => b.addEventListener("click", () => pick(b)));
  pick(bs[0], true);
});

/* ===== Contact: live local time ===== */
const clockEl = $("clock"), stText = $("stText"), stBox = $("status");
const dhaka = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
function tickClock() {
  const parts = dhaka.formatToParts(new Date()), hr = +parts.find((p) => p.type === "hour").value % 24;
  clockEl.textContent = dhaka.format(new Date());
  const asleep = hr >= 23 || hr < 6;
  stBox.classList.toggle("asleep", asleep);
  stText.textContent = asleep ? "Probably asleep. I’ll reply when I’m up." : hr < 8 ? "Early morning. Probably getting ready." : "Awake. A good time to message me.";
}
tickClock(); setInterval(tickClock, 1000);

/* ===== Logbook: entries stamp in as you scroll ===== */
(function () {
  const entries = [...document.querySelectorAll(".log-entry")];
  if (reduce || !("IntersectionObserver" in window)) { entries.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      const i = entries.indexOf(en.target);
      en.target.style.transitionDelay = (i % 4) * 90 + "ms";
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { threshold: 0.2 });
  entries.forEach((e) => io.observe(e));
})();


/* ===== Photos: Darkroom Contact Sheet + Loupe ===== */
const PHOTOS = [
  {
    src: "images/darkroom-002.jpg",
    frame: "28",
    title: "A Sky Full of Room",
    note: "White clouds build against a deep blue sky while birds cross the frame.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  },
  {
    src: "images/darkroom-003.jpg",
    frame: "29",
    title: "Little Things",
    note: "Heart-shaped ornaments catch the light in a soft, backlit close-up.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: true
  },
  {
    src: "images/darkroom-030.png",
    frame: "30",
    title: "The Moon Above",
    note: "A crescent moon hangs over the campus beneath a lavender-pink evening sky.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: true
  },
  {
    src: "images/darkroom-031.png",
    frame: "31",
    title: "Signal in the Sky",
    note: "A glowing crescent framed by a web of overhead wires and a technical star-map overlay.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  },
  {
    src: "images/darkroom-032.png",
    frame: "32",
    title: "Afterimage",
    note: "A high-contrast monochrome sculptural study of two intertwined figures.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: true
  }

  ,
  {
    src: "images/darkroom-033.png",
    frame: "33",
    title: "Geometry After Hours",
    note: "An abstract study of repeating metal lines, yellow light and deep shadows.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  },
  {
    src: "images/darkroom-034.png",
    frame: "34",
    title: "Old Silhouette",
    note: "Historic temple towers rise above a weathered wall against a muted violet sky.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: true
  },
  {
    src: "images/darkroom-035.png",
    frame: "35",
    title: "Blue in Motion",
    note: "A vivid blue sky filled with sweeping, layered clouds.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  }
  ,{
    src: "images/darkroom-036.png",
    frame: "36",
    title: "A Place in the Frame",
    note: "A softly faded archival photograph of a historic building, preserved behind glass.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  }
  ,{
    src: "images/darkroom-037.png",
    frame: "37",
    title: "The Quiet Crossing",
    note: "A calm stretch of water beneath a wide blue sky, with a line of trees on the far bank.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  }
  ,{
    src: "images/darkroom-038.png",
    frame: "38",
    title: "Garden in the Sun",
    note: "Warm late-afternoon light falls across a sculpted garden and its tiered planting.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  }
  ,{
    src: "images/darkroom-039.png",
    frame: "39",
    title: "Coast Through the Pines",
    note: "Tall coastal trees frame a bright strip of beach and sea beyond.",
    exif: "CAMERA DATA NOT SET",
    loc: "DATE / LOCATION NOT SET",
    pick: false
  }
];

(function initPhotos() {
  const grid = $("csGrid");
  const sheet = $("contactSheet");
  const devAllBtn = $("pfDevAll");
  const filterBtns = [...document.querySelectorAll(".pf-btn")];
  const loupe = $("loupe");
  const loupeBackdrop = $("loupeBackdrop");
  const loupeClose = $("loupeClose");
  const loupePrev = $("loupePrev");
  const loupeNext = $("loupeNext");
  const loupeNegBtn = $("loupeNegBtn");
  const loupeImg = $("loupeImg");
  const loupeWrap = loupe.querySelector(".loupe-img-wrap");
  const loupeFrame = $("loupeFrame");
  const loupeTitle = $("loupeTitle");
  const loupeNote = $("loupeNote");
  const loupeExif = $("loupeExif");
  const loupeLoc = $("loupeLoc");

  if (!grid || !PHOTOS.length) return;

  $("pfAllCount").textContent = String(PHOTOS.length).padStart(2, "0");
  $("pfPickCount").textContent = String(PHOTOS.filter((p) => p.pick).length).padStart(2, "0");

  let currentFilter = "all";
  let currentIndex = 0;
  let lastTrigger = null;

  PHOTOS.forEach((p, idx) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cs-cell" + (p.pick ? " pick" : "");
    cell.dataset.idx = idx;
    cell.setAttribute("aria-label", `Open frame ${p.frame}: ${p.title}`);

    const grease = p.pick
      ? `<svg class="grease-ring" viewBox="0 0 240 180" preserveAspectRatio="none" aria-hidden="true">
           <path d="M 24 22 C 78 4, 198 6, 224 44 C 242 74, 232 146, 178 166 C 118 184, 26 172, 12 126 C 2 90, 14 34, 46 18" />
         </svg>`
      : "";

    cell.innerHTML = `
      <span class="cs-sprockets" aria-hidden="true"></span>
      <span class="cs-edge-top mono"><span class="cs-code">▲ ${p.frame}</span><span>${p.pick ? "★ SELECT" : "ASHHAB 400"}</span></span>
      <span class="cs-frame">
        <img src="${p.src}" alt="${p.title}" loading="lazy">
        <span class="cs-dev-badge mono">DEVELOPING</span>
        <span class="wm mono" aria-hidden="true">ASHHAB®</span>
        ${grease}
      </span>
      <span class="cs-edge-bot mono"><span>${p.title.toUpperCase()}</span><span>${p.exif.split("·")[0].trim()}</span></span>
      <span class="cs-sprockets bot" aria-hidden="true"></span>
    `;

    cell.addEventListener("click", () => openLoupe(idx, cell));
    grid.appendChild(cell);
  });

  const cells = [...grid.querySelectorAll(".cs-cell")];

  // Darkroom develop on scroll
  if (reduce || !("IntersectionObserver" in window)) {
    cells.forEach((c) => c.classList.add("developed"));
  } else {
    const devIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const idx = +en.target.dataset.idx;
        setTimeout(() => en.target.classList.add("developed"), (idx % 4) * 140);
        devIO.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    cells.forEach((c) => devIO.observe(c));
  }

  // Filter buttons (All vs Red Picks)
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on);
      });
      cells.forEach((c, i) => {
        const hide = currentFilter === "pick" && !PHOTOS[i].pick;
        c.classList.toggle("hidden", hide);
      });
    });
  });

  // Develop All toggle
  devAllBtn.addEventListener("click", () => {
    const on = sheet.classList.toggle("all-dev");
    devAllBtn.classList.toggle("on", on);
    devAllBtn.setAttribute("aria-pressed", on);
    devAllBtn.textContent = on ? "[ DEVELOPED ]" : "[ DEVELOP ALL ]";
    if (on) cells.forEach((c) => c.classList.add("developed"));
  });

  function visibleIndices() {
    return PHOTOS.map((_, i) => i).filter((i) => currentFilter !== "pick" || PHOTOS[i].pick);
  }

  function renderLoupe(idx) {
    currentIndex = idx;
    const p = PHOTOS[idx];
    loupeImg.src = p.src;
    loupeImg.alt = p.title;
    loupeFrame.textContent = `FRAME ${p.frame} · ${p.pick ? "RED PICK ★" : "CONTACT PRINT"} (${idx + 1}/${PHOTOS.length})`;
    loupeTitle.textContent = p.title;
    loupeNote.textContent = p.note;
    loupeExif.textContent = p.exif;
    loupeLoc.textContent = p.loc;
  }

  function openLoupe(idx, trigger) {
    lastTrigger = trigger || document.activeElement;
    renderLoupe(idx);
    loupeWrap.classList.remove("neg");
    loupeNegBtn.classList.remove("on");
    loupeNegBtn.setAttribute("aria-pressed", "false");
    loupe.classList.add("open");
    loupe.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    loupeClose.focus();
  }

  function closeLoupe() {
    if (!loupe.classList.contains("open")) return;
    loupe.classList.remove("open");
    loupe.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  function stepLoupe(dir) {
    const vis = visibleIndices();
    if (!vis.length) return;
    const pos = vis.indexOf(currentIndex);
    const nextIdx = pos === -1 ? vis[0] : vis[(pos + dir + vis.length) % vis.length];
    renderLoupe(nextIdx);
  }

  loupeClose.addEventListener("click", closeLoupe);
  loupeBackdrop.addEventListener("click", closeLoupe);
  loupePrev.addEventListener("click", () => stepLoupe(-1));
  loupeNext.addEventListener("click", () => stepLoupe(1));
  loupeNegBtn.addEventListener("click", () => {
    const on = loupeWrap.classList.toggle("neg");
    loupeNegBtn.classList.toggle("on", on);
    loupeNegBtn.setAttribute("aria-pressed", on);
  });

  window.addEventListener("keydown", (e) => {
    if (!loupe.classList.contains("open")) return;
    if (e.key === "Escape") { e.preventDefault(); closeLoupe(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); stepLoupe(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); stepLoupe(1); }
  });
})();
