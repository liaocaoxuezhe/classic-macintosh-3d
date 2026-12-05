import * as T from "three";

// Linear HDR radiance for a dark studio with a large diffused window, a strip light and bounce cards.
export function studioEnvironment(renderer) {
  const width = 640,
    height = 320,
    pixels = new Float32Array(width * height * 4);
  const panels = [
    { at: [-4, 5, 3], w: 0.83, h: 0.52, power: 4.7, tint: [1, 0.985, 0.96] },
    { at: [3, 2, -3], w: 0.28, h: 0.95, power: 3.8, tint: [0.9, 0.96, 1] },
    { at: [2.5, 1.7, 5], w: 0.38, h: 0.6, power: 2.8, tint: [0.95, 0.98, 1] },
    { at: [1, 4, 3], w: 0.68, h: 0.12, power: 1.15, tint: [1, 1, 1] },
    { at: [-3, 0.4, -4], w: 0.36, h: 0.7, power: 0.9, tint: [0.95, 1, 1] },
  ].map((p) => {
    const axis = new T.Vector3(...p.at).normalize();
    const right = new T.Vector3()
      .crossVectors(new T.Vector3(0, 1, 0), axis)
      .normalize();
    return { ...p, axis, right, up: new T.Vector3().crossVectors(axis, right) };
  });
  const dir = new T.Vector3();
  for (let y = 0; y < height; y++) {
    const phi = ((y + 0.5) * Math.PI) / height;
    for (let x = 0; x < width; x++) {
      const theta = ((x + 0.5) / width - 0.5) * 2 * Math.PI;
      dir.set(
        Math.cos(theta) * Math.sin(phi),
        -Math.cos(phi),
        Math.sin(theta) * Math.sin(phi),
      );
      const ambient = dir.y < 0 ? 0.16 : 0.065 + 0.07 * dir.y,
        off = (y * width + x) * 4;
      pixels.fill(ambient, off, off + 3);
      pixels[off + 3] = 1;
      for (const panel of panels) {
        const depth = dir.dot(panel.axis);
        if (depth <= 0) continue;
        const u = Math.abs(dir.dot(panel.right) / (depth * panel.w)),
          v = Math.abs(dir.dot(panel.up) / (depth * panel.h));
        const fall = 1 - T.MathUtils.smoothstep(Math.max(u, v), 0.82, 1.1);
        for (let c = 0; c < 3; c++)
          pixels[off + c] += fall * panel.power * panel.tint[c];
      }
    }
  }
  const panorama = new T.DataTexture(
    pixels,
    width,
    height,
    T.RGBAFormat,
    T.FloatType,
  );
  panorama.mapping = T.EquirectangularReflectionMapping;
  panorama.needsUpdate = true;
  const pmrem = new T.PMREMGenerator(renderer),
    target = pmrem.fromEquirectangular(panorama);
  panorama.dispose();
  pmrem.dispose();
  return target;
}
