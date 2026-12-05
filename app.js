import * as T from "three";
import { studioEnvironment } from "./studio.js";
import { createMachine } from "./models.js";
import { createDisplay } from "./desktop.js";
const $ = (s) => document.querySelector(s);
const view = $("#viewport");
let ac;
const volumes = [0.4, 0.4];
function sound(freq = 290, duration = 0.09, chord = false) {
  const volume = volumes[current];
  if (!volume || !window.AudioContext) return;
  ac ??= new AudioContext();
  ac.resume();
  (chord ? [1, 1.26, 1.5, 2] : [1]).forEach((ratio, i) => {
    let osc = ac.createOscillator(),
      gain = ac.createGain(),
      t = ac.currentTime + i * 0.036;
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, volume * (chord ? 0.1 : 0.075)),
      t + 0.012,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  });
}
let renderer;
try {
  renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
} catch {
  view.textContent = "当前浏览器无法初始化 WebGL，请开启硬件加速后刷新。";
  throw Error("WebGL unavailable");
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.VSMShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
view.appendChild(renderer.domElement);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(29, 1, 0.08, 150);
const environment = studioEnvironment(renderer);
scene.environment = environment.texture;
scene.environmentIntensity = 1.0;
const light = new T.DirectionalLight(0xfffcf7, 2.65);
light.position.set(-3.5, 7, 4.8);
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
light.shadow.radius = 7;
light.shadow.blurSamples = 8;
Object.assign(light.shadow.camera, {
  left: -8,
  right: 8,
  top: 7,
  bottom: -7,
  far: 22,
});
light.shadow.normalBias = 0.018;
light.shadow.bias = -0.00015;
scene.add(light, new T.HemisphereLight(0xe1e9ef, 0x756f68, 0.48));
const ground = new T.Mesh(
  new T.PlaneGeometry(150, 150),
  new T.ShadowMaterial({ opacity: 0.083 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.01;
ground.receiveShadow = true;
scene.add(ground);
const sc = document.createElement("canvas");
sc.width = sc.height = 256;
const sg = sc.getContext("2d"),
  shade = sg.createRadialGradient(128, 128, 3, 128, 128, 126);
shade.addColorStop(0, "rgba(29,49,36,.44)");
shade.addColorStop(0.56, "rgba(35,54,42,.20)");
shade.addColorStop(1, "rgba(39,55,45,0)");
sg.fillStyle = shade;
sg.fillRect(0, 0, 256, 256);
const contactMap = new T.CanvasTexture(sc);
function contact(parent, x, z, w, h) {
  const q = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  q.rotation.x = -Math.PI / 2;
  q.position.set(x, 0.003, z);
  parent.add(q);
  q.raycast = () => {};
  return q;
}
const displays = [createDisplay(0), createDisplay(1)];
const machines = displays.map((d, i) => {
  const m = createMachine(i, d.material);
  m.root.position.set(i ? 2.35 : -2.55, 0, i ? -0.3 : 0.22);
  m.root.rotation.y = i ? 0.09 : 0.92;
  m.root.traverse((o) => (o.userData.station = i));
  contact(m.root, 0, -0.12, 4.6, 4.4);
  contact(m.root, -0.11, 2.03, 3.8, 1.4);
  m.mouseShadow = contact(m.root, 1.96, 1.76, 0.95, 0.9);
  scene.add(m.root);
  return m;
});
const stationRoots = machines.map((m) => m.root);
const overview = new T.Vector3(0.12, 1.3, 0.55),
  target = overview.clone();
let current = 0,
  focus = null,
  az = -0.16,
  el = 0.24,
  zoom = 1,
  needs = true,
  transition = null;
const drives = new Map();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function distance() {
  const span = focus === null ? 10.8 : 5.45;
  return (
    Math.max(
      focus === null ? 10.6 : 8.7,
      span / (2 * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * cam.aspect),
    ) / zoom
  );
}
function camera(d = distance()) {
  cam.position.set(
    target.x + d * Math.sin(az) * Math.cos(el),
    target.y + d * Math.sin(el),
    target.z + d * Math.cos(az) * Math.cos(el),
  );
  cam.lookAt(target);
  cam.updateMatrixWorld();
  needs = true;
}
function frameStation(index) {
  if (index === focus) return;
  const start = cam.position.distanceTo(target);
  focus = index;
  zoom = 1;
  const end =
    index === null
      ? overview.clone()
      : machines[index].root.localToWorld(new T.Vector3(0.13, 1.3, 0.52));
  transition = {
    from: target.clone(),
    to: end,
    start,
    end: distance(),
    time: performance.now(),
  };
  if (reducedMotion.matches) {
    target.copy(end);
    transition = null;
    camera();
  }
}
function settle() {
  if (transition) {
    target.copy(transition.to);
    transition = null;
    camera();
  }
}
function size() {
  const w = view.clientWidth,
    h = view.clientHeight;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  settle();
  camera();
}
function led(index) {
  const lit = displays[index].state.power !== "off",
    material = machines[index].led.material;
  material.color.set(lit ? 0x8fc27d : 0x304535);
  material.emissive.set(lit ? 0x396919 : 0);
  needs = true;
}
window.addEventListener("materialready", () => {
  needs = true;
});
machines.forEach((_, i) => led(i));
function power() {
  const d = displays[current],
    s = d.state;
  if (s.power === "off") {
    s.power = "boot";
    s.started = performance.now();
    s.progress = 0;
    s.app = "";
    sound(current ? 196 : 220, 1.05, true);
  } else {
    s.power = "off";
    s.app = "";
    sound(160, 0.14);
  }
  d.draw();
  led(current);
}
function scale(f) {
  settle();
  zoom = T.MathUtils.clamp(zoom * f, 0.6, 4.2);
  camera();
}
view.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    scale(Math.exp(-T.MathUtils.clamp(e.deltaY, -250, 250) * 0.0016));
  },
  { passive: false },
);
size();
new ResizeObserver(size).observe(view);
const ray = new T.Raycaster(),
  point = new T.Vector2();
function hit(e) {
  const r = view.getBoundingClientRect();
  point.set(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    (-(e.clientY - r.top) / r.height) * 2 + 1,
  );
  ray.setFromCamera(point, cam);
  const hits = ray.intersectObjects(stationRoots, true);
  for (const hit of hits) {
    if (hit.object.userData.action) return hit;
    if (!hit.object.material?.transparent) return hit;
  }
  return null;
}
const pointers = new Map();
let drag = null,
  pinch = 0;
const pressed = new Map();
function keyPress(i, send = true) {
  const caps = machines[current].caps,
    k = caps.userData.keys[i];
  if (!k) return;
  const m = new T.Matrix4();
  caps.getMatrixAt(i, m);
  m.elements[13] = 0.121;
  caps.setMatrixAt(i, m);
  caps.instanceMatrix.needsUpdate = true;
  pressed.set(current + "-" + i, { caps, i, t: performance.now() + 145 });
  needs = true;
  if (!send) return;
  const a = k.a;
  if (a === "⏻") {
    power();
    return;
  }
  sound(145, 0.036);
  const keys = {
    space: " ",
    return: "Enter",
    delete: "Backspace",
    esc: "Escape",
    tab: " ",
    "↵": "Enter",
  };
  displays[current].type(keys[a] || a.toLowerCase());
}
const noteInput = $("#noteInput");
noteInput.addEventListener("input", () => {
  const desktop = displays[current];
  if (desktop.state.power !== "on" || desktop.state.app !== "便笺") return;
  desktop.state.text = noteInput.value;
  desktop.draw();
  needs = true;
});
function action(h) {
  if (!h) {
    frameStation(null);
    return;
  }
  current = h.object.userData.station;
  const a = h.object.userData.action,
    d = displays[current];
  if (a === "power") power();
  else if (a === "key") keyPress(h.instanceId);
  else if (a === "mouse") {
    d.click();
    sound(320, 0.035);
  } else if (a === "volume") {
    volumes[current] = T.MathUtils.clamp(
      volumes[current] + h.object.userData.delta * 0.15,
      0,
      1,
    );
    sound();
  } else if (a === "brightness") {
    d.state.brightness = T.MathUtils.clamp(
      d.state.brightness + h.object.userData.delta * 0.12,
      0.4,
      1,
    );
    d.draw();
  } else if (a === "eject") {
    if (d.state.power !== "on") return;
    const drive = machines[current].drive;
    const end = drive.userData.open ? 0 : 0.91;
    drive.userData.open = !drive.userData.open;
    drives.set(drive, { from: drive.position.z, end, time: performance.now() });
    sound(410, 0.08);
  } else {
    frameStation(current);
  }
  if (d.state.app === "便笺" && ["mouse", "key"].includes(a)) {
    noteInput.value = d.state.text;
    noteInput.focus({ preventScroll: true });
    noteInput.setSelectionRange(noteInput.value.length, noteInput.value.length);
  }
  needs = true;
}
view.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  view.focus({ preventScroll: true });
  view.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
    drag = null;
    return;
  }
  const h = hit(e);
  if (h) current = h.object.userData.station;
  drag = {
    x: e.clientX,
    y: e.clientY,
    ox: e.clientX,
    oy: e.clientY,
    h,
    grab:
      h?.object.userData.action === "mouse"
        ? machines[current].root.worldToLocal(h.point.clone())
        : null,
    moved: false,
  };
});
view.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId))
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size >= 2) {
    const [a, b] = [...pointers.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch > 1 && d > 1) scale(d / pinch);
    pinch = d;
    return;
  }
  const d = displays[current];
  if (!drag) {
    if (e.pointerType === "touch") return;
    const h = hit(e);
    const a = h?.object.userData.action;
    view.style.cursor =
      a === "mouse" ? "move" : a && a !== "screen" ? "pointer" : "grab";
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.ox, e.clientY - drag.oy) > 3)
    drag.moved = true;
  if (!drag.moved) return;
  if (drag.h?.object.userData.action === "mouse") {
    const m = machines[current].pointer,
      p = m.group.position;
    const bounds = view.getBoundingClientRect();
    point.set(
      (2 * (e.clientX - bounds.left)) / bounds.width - 1,
      1 - (2 * (e.clientY - bounds.top)) / bounds.height,
    );
    ray.setFromCamera(point, cam);
    const onDesk = new T.Vector3();
    if (
      !ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), -drag.grab.y),
        onDesk,
      )
    )
      return;
    machines[current].root.worldToLocal(onDesk);
    const step = onDesk.clone().sub(drag.grab);
    p.x = T.MathUtils.clamp(p.x + step.x, 1.66, 2.78);
    p.z = T.MathUtils.clamp(p.z + step.z, 1.2, 2.84);
    drag.grab.copy(onDesk);
    m.update();
    machines[current].mouseShadow.position.set(p.x, 0.003, p.z);
    d.move(d.state.cx + step.x * 720, d.state.cy + step.z * 560);
    needs = true;
  } else {
    settle();
    az -= dx * 0.008;
    el = T.MathUtils.clamp(el + dy * 0.007, 0.025, 1.4);
    camera();
  }
});
function release(e) {
  if (!pointers.has(e.pointerId)) return;
  if (e.type === "pointerup" && drag && !drag.moved) action(drag.h);
  drag = null;
  pointers.delete(e.pointerId);
  pinch = 0;
}
view.addEventListener("pointerup", release);
view.addEventListener("pointercancel", release);
view.addEventListener("lostpointercapture", release);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;
  let key = e.key;
  const mapped = {
    Backspace: "delete",
    Enter: "return",
    Escape: "esc",
    " ": "space",
    Shift: "shift",
  };
  const i = machines[current].caps.userData.keys.findIndex(
    (k) => k.a.toLowerCase() === (mapped[key] || key).toLowerCase(),
  );
  if (document.activeElement === noteInput) {
    if (e.isComposing) return;
    if (i >= 0) keyPress(i, false);
    if (key !== "Escape") return;
    view.focus({ preventScroll: true });
  }
  if (i < 0 && key.length !== 1) return;
  e.preventDefault();
  if (i >= 0) keyPress(i, false);
  displays[current].type(key);
  needs = true;
});
function loop(now) {
  requestAnimationFrame(loop);
  for (const [drive, slide] of drives) {
    const t = Math.min(1, (now - slide.time) / 550);
    drive.position.z = T.MathUtils.lerp(
      slide.from,
      slide.end,
      t * t * (3 - 2 * t),
    );
    needs = true;
    if (t === 1) drives.delete(drive);
  }
  if (transition) {
    const t = Math.min(1, (now - transition.time) / 390),
      v = t * t * (3 - 2 * t);
    target.lerpVectors(transition.from, transition.to, v);
    camera(T.MathUtils.lerp(transition.start, transition.end, v));
    if (t >= 1) transition = null;
  }
  for (let i = 0; i < 2; i++) {
    const d = displays[i];
    if (d.state.power === "boot") {
      d.state.progress = Math.min(1, (now - d.state.started) / 1800);
      if (d.state.progress >= 1) {
        d.state.power = "on";
        led(i);
      }
      d.draw();
      needs = true;
    }
  }
  for (const [key, v] of pressed) {
    if (now < v.t) continue;
    const m = new T.Matrix4();
    v.caps.getMatrixAt(v.i, m);
    m.elements[13] = 0.158;
    v.caps.setMatrixAt(v.i, m);
    v.caps.instanceMatrix.needsUpdate = true;
    pressed.delete(key);
    needs = true;
  }
  if (needs) {
    const state = displays[current].state;
    const description =
      state.power === "on"
        ? (state.app || "桌面") + (state.app === "便笺" ? " " + state.text : "")
        : state.power === "boot"
          ? "启动中"
          : "已关机";
    if (view.getAttribute("aria-description") !== description)
      view.setAttribute("aria-description", description);
    renderer.render(scene, cam);
    needs = false;
  }
}
requestAnimationFrame(loop);
