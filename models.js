import * as T from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
const V = (x, y, z) => new T.Vector3(x, y, z);
const mat = (color, roughness = 0.4, more = {}) =>
  new T.MeshStandardMaterial({ color, roughness, ...more });
const glossy = (color, roughness = 0.27, more = {}) =>
  new T.MeshPhysicalMaterial({
    color,
    roughness,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
    ...more,
  });
const loading = new T.TextureLoader();
function finishTexture(path, color = false) {
  const texture = loading.load(path, () =>
    window.dispatchEvent(new Event("materialready")),
  );
  if (color) texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const bondiMap = finishTexture("./materials/bondi-shell.webp", true);
const frostMap = finishTexture("./materials/frosted-base.webp", true);
const grain = finishTexture("./materials/abs-grain.webp");
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.repeat.set(5, 5);
const abs = (color) =>
  mat(color, 0.64, { bumpMap: grain, bumpScale: 0.0018, roughnessMap: grain });
const pearl = glossy(0xcad5d6, 0.22, {
    transmission: 0.19,
    thickness: 0.09,
    ior: 1.49,
    clearcoat: 0.36,
  }),
  lip = glossy(0xd9e2e3, 0.19, {
    transmission: 0.23,
    thickness: 0.06,
    clearcoat: 0.41,
  }),
  teal = glossy(0x07565b, 0.16, { transmission: 0.2, thickness: 0.09 }),
  deep = mat(0x10383a, 0.49),
  cream = abs(0xa79372),
  creamDark = abs(0x978971),
  dark = mat(0x181a1d, 0.49),
  black = mat(0x080d0f, 0.37);
function add(parent, geo, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geo, m);
  a.position.set(x, y, z);
  a.castShadow = true;
  a.receiveShadow = true;
  parent.add(a);
  return a;
}
const box = (p, x, y, z, w, h, d, m, r = 0.035) =>
  add(
    p,
    new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)),
    m,
    x,
    y,
    z,
  );
function plate(p, x, y, z, w, h, d, m, r) {
  const shape = new T.Shape(),
    a = -w / 2,
    b = -h / 2;
  shape.moveTo(a + r, b);
  shape.lineTo(-a - r, b);
  shape.quadraticCurveTo(-a, b, -a, b + r);
  shape.lineTo(-a, -b - r);
  shape.quadraticCurveTo(-a, -b, -a - r, -b);
  shape.lineTo(a + r, -b);
  shape.quadraticCurveTo(a, -b, a, -b - r);
  shape.lineTo(a, b + r);
  shape.quadraticCurveTo(a, b, a + r, b);
  return add(
    p,
    new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: false,
      curveSegments: 10,
    }),
    m,
    x,
    y,
    z,
  );
}
function oval(p, x, y, z, w, h, d, m) {
  const a = add(p, new T.SphereGeometry(1, 40, 24), m, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function tube(p, points, r, m) {
  return add(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((v) => V(...v))),
      44,
      r,
      10,
      false,
    ),
    m,
  );
}
function tex(canvas) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function label(
  p,
  text,
  x,
  y,
  z,
  w,
  h,
  col = "#39433e",
  font = "600 75px Georgia",
) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = col;
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 384, 67, 754);
  const a = add(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: tex(c),
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  a.castShadow = false;
  return a;
}
function badge(p, x, y, z, s, rainbow = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const fruit = new Path2D(
    "M65 41 C49 30 23 34 20 61 C15 83 35 116 49 115 C57 115 62 109 70 110 C80 110 85 119 95 111 Q107 101 112 86 C91 78 89 57 106 48 Q92 29 74 39 Z M66 32 Q66 12 88 8 Q88 28 66 32 Z",
  );
  g.clip(fruit);
  const cs = rainbow
    ? ["#68a949", "#efc64a", "#ee9638", "#dd5645", "#a15e99", "#509fc0"]
    : ["#26877c"];
  cs.forEach((v, i) => {
    g.fillStyle = v;
    g.fillRect(0, 8 + (i * 108) / cs.length, 128, 109 / cs.length + 1);
  });
  const a = add(
    p,
    new T.PlaneGeometry(s, s),
    new T.MeshBasicMaterial({
      map: tex(c),
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  a.castShadow = false;
  return a;
}
const signPow = (v, e) =>
  Math.abs(v) < 1e-10 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), e);
function ring(t, w, h, n = 6) {
  return [
    (w / 2) * signPow(Math.cos(t), 2 / n),
    (h / 2) * signPow(Math.sin(t), 2 / n),
  ];
}
const sides = 160;
function surface(p, A, B, m, n = sides) {
  const pos = [],
    uv = [],
    idx = [];
  for (const f of [A, B])
    for (let i = 0; i <= n; i++) {
      const v = f((i * 2 * Math.PI) / n);
      pos.push(...v);
      uv.push(v[0] / 2.4, v[1] / 2.4);
    }
  for (let i = 0; i < n; i++)
    idx.push(i, n + i + 1, n + i + 2, i, n + i + 2, i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  return add(p, g, m);
}
function frame(p, specs, mats) {
  function f(s, t) {
    const [x, y] = ring(t, s[0], s[1], s[4] || 6);
    return [x, y + s[2], s[3]];
  }
  for (let i = 1; i < specs.length; i++)
    surface(
      p,
      (t) => f(specs[i - 1], t),
      (t) => f(specs[i], t),
      mats[i - 1] || mats.at(-1),
    );
}
function screen(p, w, h, y, z, screenMaterial, n = 6) {
  const pos = [],
    uv = [],
    idx = [],
    layers = 24;
  for (let j = 0; j <= layers; j++)
    for (let i = 0; i <= sides; i++) {
      const [px, py] = ring((i * 2 * Math.PI) / sides, w, h, n),
        x = (px * j) / layers,
        v = (py * j) / layers;
      pos.push(
        x,
        v + y,
        z +
          0.122 * (1 - 0.56 * (x / (w / 2)) ** 2 - 0.44 * (v / (h / 2)) ** 2) -
          0.055,
      );
      uv.push(x / w + 0.5, v / h + 0.5);
      if (j && i) {
        const b = j * (sides + 1) + i;
        idx.push(b - sides - 2, b - 1, b, b - sides - 2, b, b - sides - 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  screenMaterial.side = T.DoubleSide;
  const a = add(p, g, screenMaterial);
  a.userData.action = "screen";
  return a;
}
function ringBody(p, spec, blue) {
  // Cross sections follow the CRT from its deep front bezel into the tapered rear housing.
  const curves = [0, 1, 2, 3].map(
    (_, k) => new T.SplineCurve(spec.map((s, i) => new T.Vector2(i, s[k]))),
  );
  const sample = (u, t) => {
    let [w, h, cy, z] = curves.map((c) => c.getPoint(u).y);
    let [x, y] = ring(t, w, h, blue ? 4.9 : 17);
    return [x, cy + y, z - (blue ? 0.115 : 0.025) * y];
  };
  const verts = [],
    uv = [],
    lowerUV = [],
    indices = [],
    lower = [],
    rows = 42;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= sides; i++) {
      let u = j / rows,
        t = (i / sides) * 2 * Math.PI;
      let v = sample(u, t);
      verts.push(...v);
      const vertical = signPow(Math.sin(t), 2 / 4.9);
      uv.push(u, Math.max(0, (vertical + 0.497) / 1.497));
      lowerUV.push(u, T.MathUtils.clamp((vertical + 1) / 0.503, 0, 1));
      if (j && i) {
        const a = j * (sides + 1) + i;
        (blue && Math.sin(t - Math.PI / sides) < -0.18 ? lower : indices).push(
          a - sides - 2,
          a - 1,
          a,
          a - sides - 2,
          a,
          a - sides - 1,
        );
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("uv1", new T.Float32BufferAttribute(lowerUV, 2));
  g.setIndex(indices.concat(lower));
  g.computeVertexNormals();
  if (blue) {
    g.addGroup(0, indices.length, 0);
    g.addGroup(indices.length, lower.length, 1);
    const shield = add(
      p,
      g,
      mat(0x4a5859, 0.47, { metalness: 0.34, side: T.DoubleSide }),
    );
    shield.scale.set(0.84, 0.81, 0.85);
    shield.position.y = 0.28;
    const skin = glossy(0xffffff, 0.215, {
      map: bondiMap,
      transmission: 0.31,
      thickness: 0.19,
      ior: 1.49,
      attenuationColor: new T.Color(0x137e82),
      attenuationDistance: 0.7,
      clearcoat: 0.43,
      clearcoatRoughness: 0.18,
    });
    frostMap.channel = 1;
    const frost = glossy(0xe0e4e6, 0.29, {
      map: frostMap,
      transmission: 0.24,
      thickness: 0.1,
      ior: 1.49,
      clearcoat: 0.42,
    });
    add(p, g, [skin, frost]);
    // Stamped shield, fan housing and mounting bosses visible through the optical plastic.
    for (const side of [-1, 1]) {
      box(
        p,
        side * 1.35,
        1.66,
        0.44,
        0.1,
        1.34,
        0.55,
        mat(0x405052, 0.48, { metalness: 0.48 }),
        0.04,
      );
      for (let j = 0; j < 10; j++)
        box(
          p,
          side * 1.411,
          1.22 + j * 0.092,
          0.44,
          0.014,
          0.03,
          0.34,
          black,
          0.01,
        );
      for (const z of [-0.42, 0.55])
        oval(p, side * 1.32, 0.81, z, 0.094, 0.095, 0.1, deep);
    }
    box(p, 0, 0.68, -0.02, 2.3, 0.12, 1.75, mat(0x324644, 0.52));
    // Molded internal ribs are visible through the tinted housing.
    const ribMaterial = glossy(0x205c5e, 0.32);
    for (const u of [0.25, 0.43, 0.61]) {
      const points = [];
      for (let i = 0; i <= 24; i++) {
        const [x, y, z] = sample(u, (Math.PI * i) / 24);
        points.push([x * 0.93, (y - 1.5) * 0.93 + 1.5, z * 0.96]);
      }
      tube(p, points, 0.018, ribMaterial);
    }
  } else add(p, g, cream);
  return sample;
}
function grille(p, x, y, z, w, h, rows, cols, m) {
  const positions = [];
  for (let iy = 0; iy < rows; iy++)
    for (let ix = 0; ix < cols; ix++) {
      const nx = ((ix + 0.5) / cols) * 2 - 1,
        ny = ((iy + 0.5) / rows) * 2 - 1;
      if (nx ** 4 + ny ** 4 > 1) continue;
      positions.push([x + (nx * w) / 2, y + (ny * h) / 2, z]);
    }
  const dots = new T.InstancedMesh(
    new T.CircleGeometry(Math.min(h / rows, w / cols) * 0.31, 8),
    m,
    positions.length,
  );
  positions.forEach((v, i) =>
    dots.setMatrixAt(i, new T.Matrix4().makeTranslation(...v)),
  );
  p.add(dots);
}
function rear(p, z, y, blue) {
  const panel = blue ? deep : creamDark;
  box(p, 0, y, z, blue ? 1.13 : 1.58, 0.46, blue ? 0.095 : 0.06, panel, 0.065);
  for (let i = 0; i < 4; i++) {
    box(
      p,
      -0.43 + i * 0.19,
      y + 0.045,
      z - 0.054,
      0.13,
      0.08,
      0.025,
      black,
      0.012,
    );
  }
  box(p, 0.36, y, z - 0.059, 0.23, 0.15, 0.04, black);
  for (let i = 0; i < 3; i++)
    box(p, 0.3 + i * 0.057, y, z - 0.085, 0.019, 0.07, 0.008, creamDark);
}
function imac(p, sm) {
  const spec = [
    [3.1, 2.68, 1.69, 1.08],
    [3.2, 2.76, 1.69, 0.93],
    [3.24, 2.73, 1.68, 0.52],
    [3.12, 2.58, 1.61, -0.1],
    [2.88, 2.27, 1.48, -0.66],
    [2.53, 1.84, 1.35, -1.12],
    [2.13, 1.37, 1.2, -1.45],
    [1.56, 0.89, 1.08, -1.65],
    [0.83, 0.51, 1.04, -1.75],
    [0.05, 0.05, 1.04, -1.78],
  ];
  ringBody(p, spec, true);
  const f = new T.Group();
  p.add(f);
  f.position.set(0, 1.69, 1.095);
  f.rotation.x = -0.115;
  frame(
    f,
    [
      [3.15, 2.72, 0, -0.1, 4.9],
      [3.18, 2.76, 0, -0.012, 4.9],
      [3.12, 2.7, 0, 0.071, 5],
      [2.77, 2.04, 0.17, 0.114, 6],
      [2.65, 1.94, 0.17, 0.071, 6],
      [2.61, 1.9, 0.17, 0.057, 6],
    ],
    [pearl, lip, pearl, lip, black],
  );
  screen(f, 2.62, 1.91, 0.17, 0.065, sm);
  label(
    f,
    "iMac",
    0,
    -0.877,
    0.123,
    1.28,
    0.182,
    "#40524c",
    "italic 90px Georgia",
  );
  for (const x of [-1.11, 1.11]) {
    plate(f, x, -1.068, 0.084, 0.46, 0.36, 0.058, lip, 0.115);
    plate(f, x, -1.066, 0.143, 0.41, 0.309, 0.016, deep, 0.093);
    grille(f, x, -1.066, 0.16, 0.4, 0.3, 14, 18, black);
  }
  plate(f, 0, -1.085, 0.092, 1.4, 0.244, 0.025, deep, 0.043);
  const drive = new T.Group();
  f.add(drive);
  p.userData.drive = drive;
  box(drive, 0, -1.086, -0.4, 1.22, 0.045, 1.06, dark, 0.023);
  oval(drive, 0, -1.061, -0.39, 0.5, 0.008, 0.5, black);
  plate(drive, 0, -1.082, 0.112, 1.35, 0.21, 0.03, pearl, 0.033);
  const eject = box(
    drive,
    0.44,
    -1.095,
    0.146,
    0.11,
    0.047,
    0.016,
    deep,
    0.007,
  );
  eject.userData.action = "eject";
  const power = oval(
    f,
    0.785,
    -1.115,
    0.126,
    0.086,
    0.065,
    0.028,
    glossy(0x93b9af),
  );
  power.userData.action = "power";
  label(
    f,
    "⏻",
    0.785,
    -1.115,
    0.157,
    0.32,
    0.075,
    "#344b43",
    "80px Arial",
  ).userData.action = "power";
  const led = oval(f, 0.788, -1.21, 0.126, 0.024, 0.013, 0.008, mat(0x79988a));
  p.userData.led = led;
  for (const x of [-0.94, 0.94]) {
    oval(p, x, 0.24, -0.56, 0.27, 0.24, 0.28, pearl);
  }
  tube(
    p,
    [
      [-1.07, 0.46, 0.71],
      [-1.07, 0.16, 1.06],
      [-0.88, 0.087, 1.24],
      [0, 0.08, 1.26],
      [0.88, 0.087, 1.24],
      [1.07, 0.16, 1.06],
      [1.07, 0.46, 0.71],
    ],
    0.075,
    glossy(0x5ab5a8),
  );
  // Recessed carry handle, upper housing ribs and back connector recess.
  const handle = new T.Group();
  p.add(handle);
  handle.position.set(0, 2.87, -0.18);
  handle.rotation.x = 0.32;
  oval(handle, 0, 0, 0, 0.55, 0.047, 0.17, deep);
  tube(
    handle,
    [
      [-0.55, 0, 0.07],
      [-0.48, 0.095, 0.06],
      [-0.27, 0.13, 0.035],
      [0.27, 0.13, 0.035],
      [0.48, 0.095, 0.06],
      [0.55, 0, 0.07],
    ],
    0.056,
    pearl,
  );
  rear(p, -1.785, 1.02, true);
  const rearBadge = badge(p, 0, 1.62, -1.634, 0.35);
  rearBadge.rotation.set(0.55, Math.PI, 0);
}
// The front photograph is registered independently to each rim of the inset CRT.
// The middle remains open for the real-time curved screen.
function photographedFascia(parent) {
  const photo = finishTexture("./materials/classic-fascia.webp", true);
  const finish = mat(0xe5e4dd, 0.69, {
    map: photo,
    bumpMap: grain,
    bumpScale: 0.0012,
  });
  const sections = [
    {
      w: 2.3,
      h: 2.96,
      y: 0,
      z: 0.09,
      n: 18,
      top: [97, 1140, 81],
      bottom: [218, 933, 1073],
    },
    {
      w: 2.05,
      h: 1.7,
      y: 0.24,
      z: 0.115,
      n: 16,
      top: [183, 1040, 269],
      bottom: [245, 951, 748],
    },
    {
      w: 1.86,
      h: 1.54,
      y: 0.24,
      z: -0.054,
      n: 10,
      top: [254, 974, 278],
      bottom: [298, 906, 725],
    },
    {
      w: 1.76,
      h: 1.44,
      y: 0.24,
      z: -0.082,
      n: 9,
      top: [269, 953, 291],
      bottom: [308, 893, 712],
    },
  ];
  const pos = [],
    uv = [],
    ix = [];
  for (const part of sections) {
    for (let j = 0; j <= sides; j++) {
      const [nx, ny] = ring((2 * Math.PI * j) / sides, 2, 2, part.n);
      pos.push((nx * part.w) / 2, (ny * part.h) / 2 + part.y, part.z);
      const v = (1 - ny) / 2;
      const left = T.MathUtils.lerp(part.top[0], part.bottom[0], v);
      const right = T.MathUtils.lerp(part.top[1], part.bottom[1], v);
      uv.push(
        T.MathUtils.lerp(left, right, (nx + 1) / 2) / 1200,
        1 - T.MathUtils.lerp(part.top[2], part.bottom[2], v) / 1107,
      );
    }
  }
  for (let r = 1; r < sections.length; r++) {
    for (let i = 0; i < sides; i++) {
      const a = (r - 1) * (sides + 1) + i,
        b = a + sides + 1;
      ix.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  finish.side = T.DoubleSide;
  add(parent, geometry, finish);
  // Register each movable switch with the corresponding feature in the photo.
  return (px, py) => {
    const target = V(px / 1200, 1 - py / 1107, 0),
      weights = new T.Vector3();
    for (let i = 0; i < ix.length; i += 3) {
      const ids = ix.slice(i, i + 3);
      const corners = ids.map((k) => V(uv[2 * k], uv[2 * k + 1], 0));
      T.Triangle.getBarycoord(target, ...corners, weights);
      if (weights.x < 0 || weights.y < 0 || weights.z < 0) continue;
      const pt = new T.Vector3();
      ids.forEach((k, n) =>
        pt.addScaledVector(
          V(...pos.slice(3 * k, 3 * k + 3)),
          weights.getComponent(n),
        ),
      );
      return pt;
    }
    throw Error("Unmapped fascia detail " + px + "," + py);
  };
}
function classic(p, sm) {
  const spec = [
    [2.32, 2.99, 1.76, 0.85],
    [2.36, 3.02, 1.76, 0.73],
    [2.29, 2.95, 1.74, 0.34],
    [2.2, 2.87, 1.73, -0.4],
    [2.13, 2.75, 1.72, -1.0],
    [2.02, 2.66, 1.72, -1.13],
  ];
  const sideSurface = ringBody(p, spec, false);
  box(p, 0, 1.72, -1.1, 2.03, 2.67, 0.13, cream, 0.11);
  const f = new T.Group();
  p.add(f);
  f.position.set(0, 1.76, 0.88);
  f.rotation.x = -0.025;
  frame(
    f,
    [
      [2.34, 3.0, 0, -0.07, 17],
      [2.36, 3.02, 0, 0.01, 18],
      [2.3, 2.96, 0, 0.09, 18],
    ],
    [cream, cream],
  );
  const at = photographedFascia(f);
  screen(f, 1.8, 1.48, 0.24, -0.069, sm, 9);
  const ledPos = at(320, 893);
  p.userData.led = oval(
    f,
    ledPos.x,
    ledPos.y,
    ledPos.z + 0.006,
    0.012,
    0.027,
    0.007,
    mat(0x35442d),
  );
  for (const [i, px] of [369, 400, 473, 507].entries()) {
    const pt = at(px, 904);
    const b = box(
      f,
      pt.x,
      pt.y,
      pt.z + 0.005,
      0.064,
      0.04,
      0.018,
      cream,
      0.008,
    );
    b.userData.action = i < 2 ? "volume" : "brightness";
    b.userData.delta = i % 2 ? 1 : -1;
  }
  for (const x of [-0.8, 0.8])
    box(p, x, 0.14, -0.08, 0.46, 0.28, 1.38, creamDark, 0.11);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const height = 2.57 - j * 0.064;
      const points = [];
      for (let k = 0; k <= 8; k++) {
        const u = 0.46 + k * 0.045,
          center = sideSurface(u, 0),
          top = sideSurface(u, Math.PI / 2);
        const phase = Math.asin(
          Math.pow((height - center[1]) / (top[1] - center[1]), 17 / 2),
        );
        const [x, y, z] = sideSurface(u, sign === 1 ? phase : Math.PI - phase);
        points.push([x + sign * 0.001, y, z]);
      }
      tube(p, points, 0.007, mat(0x594f3e, 0.78));
    }
  }
  for (let j = 0; j < 11; j++)
    box(p, 0, 2.64 - j * 0.065, -1.176, 1.39, 0.028, 0.02, creamDark, 0.012);
  rear(p, -1.18, 0.81, false);
  const sw = box(p, 0.76, 0.92, -1.19, 0.17, 0.23, 0.08, dark);
  sw.userData.action = "power";
}
function sculptedKeycap() {
  const pos = [],
    uv = [],
    idx = [];
  // The skirt flares out over the switch, with a shallow cylindrical dish on the top.
  const levels = [
    [-0.5, 0.48],
    [-0.39, 0.5],
    [0.32, 0.414],
    [0.44, 0.385],
  ];
  const steps = 24;
  for (const [y, r] of levels)
    for (let j = 0; j <= steps; j++) {
      const [x, z] = ring((j / steps) * Math.PI * 2, r * 2, r * 2, 12);
      pos.push(x, y, z);
      uv.push(x + 0.5, z + 0.5);
    }
  for (let k = 1; k < levels.length; k++)
    for (let j = 0; j < steps; j++) {
      const a = (k - 1) * (steps + 1) + j,
        b = a + steps + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  for (let k = 1; k <= 5; k++) {
    const r = 0.385 * (1 - k / 5);
    for (let j = 0; j <= steps; j++) {
      const [x, z] = ring((j / steps) * Math.PI * 2, r * 2, r * 2, 12);
      pos.push(x, 0.44 - 0.065 * (k / 5) + 0.028 * x * x, z);
      uv.push(x + 0.5, z + 0.5);
    }
    for (let j = 0; j < steps; j++) {
      const a = (levels.length + k - 2) * (steps + 1) + j,
        b = a + steps + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function keyboard(p, blue) {
  const k = new T.Group();
  p.add(k);
  k.position.set(-0.11, 0.097, 2.04);
  k.rotation.x = 0.095;
  box(k, 0, 0, 0, 3.06, 0.14, 1.0, blue ? teal : creamDark, 0.085);
  box(k, 0, 0.064, 0, 3.07, 0.112, 0.994, blue ? pearl : cream, 0.073);
  box(k, 0, 0.118, 0, 2.93, 0.031, 0.86, blue ? dark : creamDark, 0.043);
  const rows = [
    [
      "esc",
      "F1",
      "F2",
      "F3",
      "F4",
      "F5",
      "F6",
      "F7",
      "F8",
      "F9",
      "F10",
      "F11",
      "F12",
      "⏻",
    ],
    ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "delete"],
    ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
    ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "return"],
    ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"],
    ["ctrl", "opt", "⌘", "space", "⌘", "opt", "←", "↓", "↑", "→"],
  ];
  const side = [
    ["clr", "=", "/", "*"],
    ["7", "8", "9", "-"],
    ["4", "5", "6", "+"],
    ["1", "2", "3", "↵"],
    ["0", "."],
  ];
  const keys = [],
    wmap = {
      space: 5.7,
      shift: 2.2,
      delete: 1.75,
      return: 1.8,
      caps: 1.7,
      tab: 1.55,
      "\\": 1.2,
    };
  const layout = (row, l, r, z, h) => {
    let sum = row.reduce((s, a) => s + (wmap[a] || 1), 0),
      unit = (r - l) / sum;
    for (const a of row) {
      const w = unit * (wmap[a] || 1);
      keys.push({ a, x: l + w / 2, z, w: w - 0.015, h: h - 0.013 });
      l += w;
    }
  };
  rows.forEach((r, i) =>
    layout(r, -1.42, 0.84, -0.36 + i * 0.145, i === 0 ? 0.112 : 0.14),
  );
  side.forEach((r, i) => layout(r, 0.91, 1.42, -0.22 + i * 0.145, 0.14));
  const caps = new T.InstancedMesh(
    sculptedKeycap(),
    blue ? abs(0x1c2023) : abs(0xc8bd9f),
    keys.length,
  );
  caps.castShadow = true;
  k.add(caps);
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 650;
  const g = c.getContext("2d");
  g.fillStyle = blue ? "#e6e9dd" : "#49493e";
  g.textAlign = "center";
  g.textBaseline = "middle";
  keys.forEach((key, i) => {
    let { a, x, z, w, h } = key;
    let m = new T.Matrix4().compose(
      V(x, 0.158, z),
      new T.Quaternion(),
      V(w, 0.078, h),
    );
    caps.setMatrixAt(i, m);
    g.font = (a.length > 1 ? "19" : "25") + "px Helvetica";
    if (a !== "space")
      g.fillText(
        a,
        (x / 3.06 + 0.5) * c.width,
        (z / 0.994 + 0.5) * c.height,
        (w / 3.06) * c.width * 0.88,
      );
  });
  const print = add(
    k,
    new T.PlaneGeometry(3.06, 0.994),
    new T.MeshBasicMaterial({
      map: tex(c),
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.2,
    0,
  );
  print.rotation.x = -Math.PI / 2;
  print.castShadow = false;
  caps.userData.action = "key";
  caps.userData.keys = keys;
  tube(
    p,
    [
      [-1.3, 0.17, 1.63],
      [-1.57, 0.056, 1.34],
      [-1.85, 0.052, 0.82],
      [-1.84, 0.065, -0.03],
      [-1.76, 0.29, -0.29],
      [blue ? -1.35 : -1.06, 0.78, -0.32],
    ],
    0.017,
    blue ? deep : creamDark,
  );
  return caps;
}
function mouse(p, blue) {
  const m = new T.Group();
  p.add(m);
  m.position.set(1.96, 0.045, 1.76);
  if (blue) {
    // A continuous puck profile with a separated upper button and smoked lower skirt.
    const profile = [
      [0, 0.023],
      [0.22, 0.023],
      [0.298, 0.048],
      [0.32, 0.083],
      [0.317, 0.118],
      [0.304, 0.145],
      [0.28, 0.168],
      [0.218, 0.195],
      [0.095, 0.208],
      [0, 0.21],
    ];
    const geom = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      80,
    );
    const original = geom.index.array,
      lower = [],
      upper = [];
    const segment = (profile.length - 1) * 6;
    for (let j = 0; j < 80; j++) {
      const start = j * segment;
      lower.push(...original.subarray(start, start + 24));
      upper.push(...original.subarray(start + 24, start + segment));
    }
    geom.setIndex(lower.concat(upper));
    geom.clearGroups();
    geom.addGroup(0, lower.length, 0);
    geom.addGroup(lower.length, upper.length, 1);
    const body = add(m, geom, [teal, pearl]);
    body.scale.z = 1.08;
    oval(m, 0, 0.181, -0.072, 0.125, 0.042, 0.204, teal);
  } else {
    box(m, 0, 0.06, 0, 0.44, 0.11, 0.64, creamDark, 0.05);
    box(m, 0, 0.105, 0.014, 0.45, 0.13, 0.66, cream, 0.057);
    box(m, 0, 0.17, -0.104, 0.386, 0.037, 0.335, creamDark, 0.018);
    box(m, 0, 0.182, -0.108, 0.379, 0.033, 0.328, cream, 0.016);
  }
  m.traverse((o) => (o.userData.action = "mouse"));
  const path = () => [
    [m.position.x, 0.146, m.position.z - 0.27],
    [m.position.x + 0.16, 0.05, m.position.z - 0.64],
    [1.9, 0.04, 0.95],
    [1.53, 0.05, 1.21],
    [1.38, 0.12, 1.68],
  ];
  let cord = tube(p, path(), 0.014, blue ? deep : creamDark);
  const update = () => {
    cord.geometry.dispose();
    cord.geometry = new T.TubeGeometry(
      new T.CatmullRomCurve3(path().map((v) => V(...v))),
      40,
      0.014,
      8,
      false,
    );
  };
  return { group: m, update };
}
export function createMachine(id, screenMaterial) {
  const root = new T.Group();
  const blue = id === 0;
  (blue ? imac : classic)(root, screenMaterial);
  const caps = keyboard(root, blue),
    pointer = mouse(root, blue);
  return {
    root,
    caps,
    pointer,
    drive: root.userData.drive,
    led: root.userData.led,
  };
}
