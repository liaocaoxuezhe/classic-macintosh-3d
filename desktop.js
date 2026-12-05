import * as T from "three";
const W = 720,
  H = 520;
function folder(g, x, y, color) {
  g.fillStyle = "#163d3c";
  g.fillRect(x, y + 4, 34, 23);
  g.fillRect(x + 2, y, 12, 7);
  g.fillStyle = color;
  g.fillRect(x + 2, y + 6, 30, 18);
  g.fillRect(x + 4, y + 2, 10, 5);
  g.fillStyle = "#e3f4d9";
  g.fillRect(x + 4, y + 7, 25, 2);
}
export function createDisplay(id) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new T.MeshPhysicalMaterial({
    color: 0x11151b,
    roughness: 0.155,
    metalness: 0.06,
    ior: 1.52,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.69,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0,
  });
  const state = {
    power: "off",
    progress: 0,
    app: "",
    text: "",
    cx: 333,
    cy: 255,
    brightness: 1,
  };
  const wall = document.createElement("canvas");
  wall.width = W;
  wall.height = H;
  const w = wall.getContext("2d");
  let grad = w.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, id ? "#9caba4" : "#4b9eaa");
  grad.addColorStop(1, id ? "#697e78" : "#17566e");
  w.fillStyle = grad;
  w.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    w.beginPath();
    w.moveTo(-30, 400 + i * 16);
    w.bezierCurveTo(220, 450 - i * 22, 275, 120 + i * 15, 760, 180 - i * 33);
    w.lineTo(760, 550);
    w.lineTo(-30, 550);
    w.fillStyle = [
      "#a2d4be48",
      "#91c9bc38",
      "#c0dbce40",
      "#448c9240",
      "#28667a55",
    ][i];
    w.fill();
  }
  const font = (size, bold = false) => {
    g.font =
      (bold ? "600 " : "") + size + 'px -apple-system,"PingFang SC",sans-serif';
  };
  function panel(x, y, width, height) {
    g.fillStyle = "#153b3845";
    g.fillRect(x + 5, y + 6, width, height);
    g.fillStyle = "#f4f3e3";
    g.fillRect(x, y, width, height);
    g.strokeStyle = "#29423c";
    g.lineWidth = 2;
    g.strokeRect(x, y, width, height);
  }
  function draw() {
    material.emissiveIntensity = state.power === "off" ? 0 : 0.95;
    if (state.power === "off") {
      g.fillStyle = "#080a0f";
      g.fillRect(0, 0, W, H);
    } else if (state.power === "boot") {
      g.fillStyle = "#c8d5c9";
      g.fillRect(0, 0, W, H);
      g.textAlign = "center";
      g.strokeStyle = "#36584d";
      g.lineWidth = 4;
      g.strokeRect(329, 161, 62, 51);
      g.strokeRect(339, 170, 42, 26);
      g.fillStyle = "#36584d";
      g.fillRect(349, 177, 3, 4);
      g.fillRect(365, 177, 3, 4);
      g.fillRect(354, 186, 10, 2);
      g.fillRect(350, 214, 20, 5);
      font(31, true);
      g.fillText("Retro System", W / 2, 278);
      font(17);
      g.fillText("正在启动…", W / 2, 314);
      g.fillStyle = "#8da599";
      g.fillRect(260, 340, 200, 7);
      g.fillStyle = "#2a6454";
      g.fillRect(260, 340, 200 * state.progress, 7);
    } else {
      g.drawImage(wall, 0, 0);
      g.fillStyle = "#eaf0e2";
      g.fillRect(0, 0, W, 35);
      g.textAlign = "left";
      g.fillStyle = "#1e3a31";
      font(17, true);
      g.fillText("▣   桌面", 53, 24);
      font(16);
      g.fillText(id ? "Color Classic" : "iMac G3", W - 145, 24);
      ["磁盘", "便笺"].forEach((v, i) => {
        const x = 645,
          y = 64 + i * 91;
        folder(g, x, y, i ? "#f1cf82" : "#b4d6ca");
        g.textAlign = "center";
        font(16, true);
        g.fillStyle = "#254842";
        g.fillText(v, x + 17, y + 51);
        g.fillStyle = "#fffef0";
        g.fillText(v, x + 17, y + 50);
      });
      if (state.app) {
        panel(86, 100, 460, 295);
        g.fillStyle = "#d8e1d5";
        g.fillRect(88, 102, 456, 32);
        g.strokeStyle = "#61766a";
        g.strokeRect(100, 111, 13, 13);
        g.fillStyle = "#2b4338";
        g.textAlign = "center";
        font(17, true);
        g.fillText(state.app, 316, 124);
        g.textAlign = "left";
        if (state.app === "磁盘") {
          folder(g, 125, 170, "#d9b66e");
          font(17);
          g.fillText("便笺", 124, 220);
        } else {
          font(19);
          g.fillStyle = state.text ? "#2c4035" : "#89968b";
          let lines = [""];
          for (const ch of state.text || "在这里输入文字…") {
            let i = lines.length - 1;
            if (ch === "\n" || g.measureText(lines[i] + ch).width > 401) {
              lines.push(ch === "\n" ? "" : ch);
            } else lines[i] += ch;
          }
          lines.slice(-8).forEach((l, i) => g.fillText(l, 109, 169 + i * 28));
        }
      }
      g.save();
      g.translate(state.cx, state.cy);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 21);
      g.lineTo(6, 16);
      g.lineTo(11, 25);
      g.lineTo(15, 23);
      g.lineTo(10, 14);
      g.lineTo(18, 14);
      g.closePath();
      g.fillStyle = "#17231e";
      g.fill();
      g.strokeStyle = "white";
      g.lineWidth = 1.7;
      g.stroke();
      g.restore();
    }
    if (state.power !== "off") {
      g.fillStyle = "#082d330d";
      for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
      if (state.brightness < 1) {
        g.fillStyle = "rgba(0,0,0," + (1 - state.brightness) + ")";
        g.fillRect(0, 0, W, H);
      }
    }
    texture.needsUpdate = true;
  }
  function click() {
    if (state.power !== "on") return;
    const { cx: x, cy: y } = state;
    if (state.app && x > 92 && x < 128 && y > 101 && y < 136) state.app = "";
    else if (x > 608 && y > 51 && y < 139) state.app = "磁盘";
    else if (x > 608 && y >= 139 && y < 230) state.app = "便笺";
    else if (state.app === "磁盘" && x > 108 && x < 182 && y > 151 && y < 227)
      state.app = "便笺";
    draw();
  }
  function move(x, y) {
    if (state.power !== "on") return;
    state.cx = Math.max(0, Math.min(W - 2, x));
    state.cy = Math.max(0, Math.min(H - 2, y));
    draw();
  }
  function type(key) {
    if (state.power !== "on") return;
    if (key === "Escape") state.app = "";
    else if (state.app === "便笺") {
      if (key === "Backspace")
        state.text = Array.from(state.text).slice(0, -1).join("");
      else if (key === "Enter") state.text += "\n";
      else if (key.length === 1 && state.text.length < 3000) state.text += key;
    } else if (key === "Enter") click();
    draw();
  }
  draw();
  return { state, material, draw, move, click, type };
}
