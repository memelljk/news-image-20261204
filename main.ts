// news-image-20261204 — "THE WORLD IN ONE PAGE"
// Draws a 1024x1024 broadsheet PNG of Friday 4 December 2026 world news.
// Node 22, stdlib only, no network. Deterministic: same bytes every run.
// Written from scratch in this session by Darno (Feintra Floor 1 builder).
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- PNG -----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter none
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ------------------------------------------------------------- FONT 5x7 ----
type Glyph = string[];
const FONT: Record<string, Glyph> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

function cleanText(s: string): string {
  return s
    .toUpperCase()
    .replace(/[À-ÅĀĂĄ]/g, "A").replace(/ÇĆĈĊČ/g, "C").replace(/[È-ËĒĔĖĘĚ]/g, "E")
    .replace(/[Ì-ÏĨĪĬĮİ]/g, "I").replace(/ÑŃŅŇ/g, "N").replace(/[Ò-ÖŌŎŐ]/g, "O")
    .replace(/ŚŜŞŠ/g, "S").replace(/[Ù-ÜŨŪŬŮŰŲ]/g, "U").replace(/ÝŸ/g, "Y")
    .replace(/ŽŹŻ/g, "Z").replace(/—|–/g, "-").replace(/’|‘/g, "'")
    .replace(/“|”/g, '"').replace(/×/g, "X").replace(/…/g, "...")
    .replace(/[^A-Z0-9 .,:\;!?\-\'"()/%$&+=*#@_\[\]<>]/g, " ");
}

function textWidth(s: string, scale: number): number {
  return cleanText(s).length * 6 * scale - scale;
}

// Word-wrap to a max pixel width; returns lines.
function wrap(s: string, scale: number, maxW: number): string[] {
  const maxChars = Math.max(1, Math.floor((maxW + scale) / (6 * scale)));
  const words = cleanText(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") {
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
      if (w.length > maxChars) lines.push(cur), (cur = w.slice(maxChars));
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
      if (w.length > maxChars) lines.push(cur), (cur = w.slice(maxChars));
    }
  }
  if (cur !== "") lines.push(cur);
  return lines.length ? lines : [""];
}

// ------------------------------------------------------------ CANVAS -------
type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [17, 17, 17];
const RED: RGB = [178, 33, 30];
const BLUE: RGB = [29, 78, 137];
const TEAL: RGB = [14, 116, 110];
const GOLD: RGB = [176, 124, 22];
const GREEN: RGB = [34, 110, 52];
const GREY: RGB = [110, 108, 100];
const LIGHT: RGB = [232, 226, 210];
const WHITE: RGB = [255, 255, 255];
const SKY: RGB = [186, 214, 235];
const SAND: RGB = [222, 200, 150];

class Canvas {
  w: number; h: number; px: Uint8Array;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w; this.h = h;
    this.px = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.ceil(x + w)), y1 = Math.min(this.h, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++)
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
    this.fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, t, c);
  }
  vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
    this.fillRect(x, Math.min(y0, y1), t, Math.abs(y1 - y0) + 1, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (let n = 0; n < 4000; n++) {
      this.fillRect(x - ((t - 1) >> 1), y - ((t - 1) >> 1), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++)
        this.set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++)
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.set(cx + x, cy + y, c);
  }
  // Filled polygon (scanline, deterministic).
  poly(pts: [number, number][], c: RGB): void {
    let minY = 1e9, maxY = -1e9;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.set(x, y, c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    this.poly([[x0, y0], [x1, y1], [x2, y2]], c);
  }
  // Text: bitmap font, scale s. Returns width drawn.
  text(x: number, y: number, s: string, scale: number, c: RGB): number {
    const clean = cleanText(s);
    let cx = x;
    for (const ch of clean) {
      const g = FONT[ch] ?? FONT[" "];
      for (let r = 0; r < 7; r++)
        for (let col = 0; col < 5; col++)
          if (g[r][col] === "1") this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      cx += 6 * scale;
    }
    return cx - x - scale;
  }
  textC(x: number, y: number, s: string, scale: number, c: RGB): number {
    return this.text(x - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
  }
  textR(x: number, y: number, s: string, scale: number, c: RGB): number {
    return this.text(x - textWidth(s, scale), y, s, scale, c);
  }
  // Wrapped paragraph; returns y after last line.
  para(x: number, y: number, s: string, scale: number, maxW: number, c: RGB, lh?: number): number {
    const lines = wrap(s, scale, maxW);
    const step = lh ?? 7 * scale + 3;
    for (const ln of lines) { this.text(x, y, ln, scale, c); y += step; }
    return y;
  }
  // Tag chip: small filled label with white text.
  chip(x: number, y: number, s: string, bg: RGB): number {
    const w = textWidth(s, 1) + 8;
    this.fillRect(x, y, w, 13, bg);
    this.text(x + 4, y + 3, s, 1, WHITE);
    return w;
  }
}

// ---------------------------------------------------------- SCENES --------
// Each scene draws a small vector illustration inside (x, y, w, h).
// NOTE: no text is drawn in the top-left corner of a scene — the red
// number badge sits there. Labels live at the right or bottom edge.
function scene(cv: Canvas, id: string, x: number, y: number, w: number, h: number): void {
  const cx = x + w / 2, cy = y + h / 2;
  switch (id) {
    case "elnino": { // globe + red heat waves
      cv.fillRect(x, y, w, h, SKY);
      cv.circle(cx, cy, Math.min(w, h) * 0.34, BLUE);
      cv.ellipse(cx - 6, cy - 4, 12, 7, GREEN);
      cv.ellipse(cx + 10, cy + 8, 9, 5, GREEN);
      cv.ellipse(cx - 12, cy + 10, 7, 4, GREEN);
      cv.ring(cx, cy, Math.min(w, h) * 0.34, WHITE, 2);
      for (let i = 0; i < 3; i++) {
        const wy = y + 8 + i * 9;
        cv.line(x + 6, wy, x + w - 6, wy - 4, RED, 2);
      }
      cv.text(cx - 14, y + h - 16, "HOT", 2, RED);
      break;
    }
    case "chess": { // board + pieces
      cv.fillRect(x, y, w, h, [58, 44, 30]);
      const s = Math.min(w, h) - 16;
      const ox = x + (w - s) / 2, oy = y + (h - s) / 2;
      const cell = s / 4;
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++)
          cv.fillRect(ox + c * cell, oy + r * cell, cell, cell, (r + c) % 2 ? INK : WHITE);
      cv.circle(ox + 1.5 * cell, oy + 1.5 * cell, cell * 0.32, WHITE);
      cv.circle(ox + 2.5 * cell, oy + 2.5 * cell, cell * 0.32, RED);
      break;
    }
    case "parliament": { // capitol dome + columns
      cv.fillRect(x, y, w, h, SKY);
      cv.fillRect(x + 8, y + h - 26, w - 16, 26, [210, 205, 190]);
      cv.tri(cx - w * 0.3, y + h - 30, cx, y + h - 56, cx + w * 0.3, y + h - 30, RED);
      cv.fillRect(cx - 2, y + h - 60, 4, 8, GOLD);
      cv.circle(cx, y + h - 64, 3, GOLD);
      for (let i = -2; i <= 2; i++) cv.fillRect(cx + i * 16 - 3, y + h - 24, 6, 20, WHITE);
      cv.fillRect(x + 8, y + h - 30, w - 16, 4, INK);
      break;
    }
    case "gavel": { // judge gavel + bench
      cv.fillRect(x, y, w, h, [232, 226, 210]);
      cv.fillRect(x, y + h - 18, w, 18, [120, 84, 50]);
      cv.line(cx - 18, cy - 8, cx + 18, cy + 10, [90, 60, 30], 7);
      cv.fillRect(cx - 26, cy - 16, 16, 12, [90, 60, 30]);
      cv.ellipse(cx + 6, cy + 16, 16, 5, [90, 60, 30]);
      cv.text(x + w - 40, y + 5, "COURT", 1, INK);
      break;
    }
    case "lock": { // padlock + circuit
      cv.fillRect(x, y, w, h, [20, 30, 48]);
      cv.ring(cx, cy - 6, 14, GOLD, 4);
      cv.fillRect(cx - 16, cy - 4, 32, 26, GOLD);
      cv.circle(cx, cy + 6, 4, INK);
      cv.fillRect(cx - 1, cy + 6, 3, 8, INK);
      cv.line(x + 4, y + h - 8, x + w - 4, y + h - 8, TEAL, 2);
      cv.circle(x + 10, y + h - 8, 3, TEAL);
      cv.circle(x + w - 10, y + h - 8, 3, TEAL);
      break;
    }
    case "medal": { // Nobel medal + ribbon
      cv.fillRect(x, y, w, h, [240, 230, 200]);
      cv.poly([[cx - 14, y + 4], [cx + 14, y + 4], [cx + 6, cy - 6], [cx - 6, cy - 6]], RED);
      cv.poly([[cx - 6, cy - 6], [cx + 6, cy - 6], [cx + 2, cy + 2], [cx - 2, cy + 2]], BLUE);
      cv.circle(cx, cy + 12, 16, GOLD);
      cv.ring(cx, cy + 12, 16, [140, 95, 10], 2);
      cv.text(cx - 3, cy + 6, "N", 2, [140, 95, 10]);
      break;
    }
    case "flag": { // flag on pole
      cv.fillRect(x, y, w, h, SKY);
      cv.fillRect(x + 10, y + 6, 4, h - 12, INK);
      cv.fillRect(x + 14, y + 8, w - 26, (h - 16) / 3, BLUE);
      cv.fillRect(x + 14, y + 8 + (h - 16) / 3, w - 26, (h - 16) / 3, [250, 210, 60]);
      cv.fillRect(x + 14, y + 8 + 2 * (h - 16) / 3, w - 26, (h - 16) / 3, RED);
      cv.circle(x + 12, y + 6, 4, GOLD);
      break;
    }
    case "flags2": { // two flags
      cv.fillRect(x, y, w, h, SKY);
      cv.fillRect(x + 8, y + 6, 3, h - 12, INK);
      cv.fillRect(x + w - 11, y + 6, 3, h - 12, INK);
      cv.fillRect(x + 11, y + 8, w / 2 - 14, 16, BLUE);
      cv.fillRect(x + 11, y + 24, w / 2 - 14, 16, [250, 210, 60]);
      cv.fillRect(x + w / 2 + 3, y + 8, w / 2 - 14, 12, [255, 140, 40]);
      cv.fillRect(x + w / 2 + 3, y + 20, w / 2 - 14, 12, WHITE);
      cv.fillRect(x + w / 2 + 3, y + 32, w / 2 - 14, 12, [20, 120, 60]);
      cv.circle(cx, y + h - 12, 4, GOLD);
      break;
    }
    case "book": { // open book + pencil
      cv.fillRect(x, y, w, h, [220, 235, 220]);
      cv.poly([[cx - 26, cy - 6], [cx, cy - 12], [cx, cy + 12], [cx - 26, cy + 6]], WHITE);
      cv.poly([[cx + 26, cy - 6], [cx, cy - 12], [cx, cy + 12], [cx + 26, cy + 6]], WHITE);
      cv.line(cx - 22, cy - 2, cx - 4, cy - 7, INK, 1);
      cv.line(cx - 22, cy + 3, cx - 4, cy - 2, INK, 1);
      cv.line(cx + 4, cy - 7, cx + 22, cy - 2, INK, 1);
      cv.line(cx + 4, cy - 2, cx + 22, cy + 3, INK, 1);
      cv.line(cx, cy - 12, cx, cy + 12, INK, 2);
      cv.text(x + w - 46, y + h - 14, "$350M", 1, GREEN);
      break;
    }
    case "mountain": { // Himalaya + sun
      cv.fillRect(x, y, w, h, SKY);
      cv.circle(x + w - 18, y + 14, 9, [250, 200, 60]);
      cv.tri(x + 4, y + h - 6, cx - 8, y + 14, cx + 8, y + h - 6, [90, 110, 140]);
      cv.tri(cx - 2, y + h - 6, cx + 22, y + 22, cx + 34, y + h - 6, [120, 140, 165]);
      cv.tri(cx - 8, y + 14, cx - 2, y + 24, cx + 2, y + 14, WHITE);
      cv.fillRect(x, y + h - 6, w, 6, GREEN);
      break;
    }
    case "trophy": { // trophy cup
      cv.fillRect(x, y, w, h, [235, 225, 200]);
      cv.ellipse(cx, cy - 8, 16, 18, GOLD);
      cv.fillRect(cx - 16, cy - 22, 32, 6, GOLD);
      cv.fillRect(cx - 4, cy + 10, 8, 10, GOLD);
      cv.fillRect(cx - 12, cy + 20, 24, 5, GOLD);
      cv.line(cx - 16, cy - 14, cx - 24, cy - 6, GOLD, 3);
      cv.line(cx + 16, cy - 14, cx + 24, cy - 6, GOLD, 3);
      cv.text(cx - 4, cy - 14, "1", 2, [140, 95, 10]);
      break;
    }
    case "mic": { // microphone + press card
      cv.fillRect(x, y, w, h, [225, 225, 235]);
      cv.ellipse(cx, cy - 8, 12, 16, INK);
      cv.fillRect(cx - 12, cy - 8, 24, 4, GREY);
      cv.fillRect(cx - 2, cy + 8, 4, 12, INK);
      cv.fillRect(cx - 10, cy + 20, 20, 4, INK);
      cv.fillRect(x + 6, y + h - 16, 26, 11, RED);
      cv.text(x + 8, y + h - 13, "TV", 1, WHITE);
      break;
    }
    case "pencil": { // exam paper + pencil
      cv.fillRect(x, y, w, h, [235, 232, 215]);
      cv.fillRect(cx - 18, y + 6, 36, h - 14, WHITE);
      cv.rect(cx - 18, y + 6, 36, h - 14, INK, 1);
      for (let i = 0; i < 4; i++) cv.line(cx - 13, y + 14 + i * 8, cx + 13, y + 14 + i * 8, GREY, 1);
      cv.line(cx - 2, y + h - 8, cx + 26, y + 10, [250, 180, 40], 5);
      cv.tri(cx + 26, y + 10, cx + 32, y + 14, cx + 24, y + 16, INK);
      break;
    }
  }
}

// ------------------------------------------------------- WORLD MAP --------
// Pins are spread out so neighbouring numbers never touch (radius 6).
function drawMap(cv: Canvas, x: number, y: number, w: number, h: number, pins: [number, number, string][]): void {
  cv.fillRect(x, y, w, h, [178, 208, 228]);
  // Rough continents (equirectangular-ish blobs).
  cv.poly([[x + 8, y + 22], [x + 30, y + 8], [x + 62, y + 10], [x + 70, y + 26], [x + 52, y + 34], [x + 30, y + 36], [x + 12, y + 32]], [120, 160, 110]); // N America
  cv.poly([[x + 42, y + 52], [x + 62, y + 48], [x + 68, y + 62], [x + 56, y + 78], [x + 44, y + 66]], [120, 160, 110]); // S America
  cv.poly([[x + 128, y + 14], [x + 150, y + 8], [x + 162, y + 16], [x + 156, y + 30], [x + 136, y + 30], [x + 128, y + 22]], [120, 160, 110]); // Europe
  cv.poly([[x + 140, y + 40], [x + 162, y + 38], [x + 170, y + 52], [x + 160, y + 70], [x + 146, y + 62], [x + 138, y + 50]], [120, 160, 110]); // Africa
  cv.poly([[x + 168, y + 10], [x + 220, y + 6], [x + 250, y + 16], [x + 244, y + 34], [x + 210, y + 40], [x + 182, y + 32], [x + 170, y + 20]], [120, 160, 110]); // Asia
  cv.poly([[x + 232, y + 62], [x + 252, y + 60], [x + 256, y + 70], [x + 240, y + 76], [x + 230, y + 70]], [120, 160, 110]); // Australia
  for (const [px, py, n] of pins) {
    if (n.length > 1) {
      // Two-digit labels need a wider badge or the 2nd digit is lost.
      cv.ellipse(x + px, y + py, 9, 6, RED);
      cv.textC(x + px, y + py - 3, n, 1, WHITE);
    } else {
      cv.circle(x + px, y + py, 6, RED);
      cv.ring(x + px, y + py, 6, WHITE, 1);
      cv.text(x + px - 2, y + py - 3, n, 1, WHITE);
    }
  }
}

// ------------------------------------------------------------- DATA -------
interface Hero { scene: string; num: string; head: string; dek: string; tag: string; src: string; region: string }
interface Small { scene: string; num: string; head: string; dek: string; tag: string; src: string; region: string }

const HEROES: Hero[] = [
  {
    scene: "elnino", num: "1", head: "STRONGEST EL NINO EVER TO PEAK",
    dek: "The UN says the strongest El Nino ever recorded will peak in Dec-Jan.",
    tag: "CONFIRMED", src: "UN / WMO", region: "GLOBAL",
  },
  {
    scene: "chess", num: "2", head: "GAME 9 TODAY: SINDAROV LEADS 5-3",
    dek: "Game 9 starts 14:00 GMT in Geneva. Sindarov leads Gukesh 5-3 after Game 8 was drawn.",
    tag: "REPORTED", src: "CHESS.COM", region: "GENEVA",
  },
  {
    scene: "parliament", num: "3", head: "CARNEY DROPS 2030 CLIMATE TARGET",
    dek: "Canada's PM scraps the 2030 climate target as a major-projects bill advances.",
    tag: "REPORTED", src: "REUTERS", region: "CANADA",
  },
];

const SMALLS: Small[] = [
  { scene: "gavel", num: "4", head: "JUDGE QUESTIONS ICE ARRESTS", dek: "A US federal judge questioned ICE arrest practices and feared backdated warrants.", tag: "REPORTED", src: "REUTERS", region: "USA" },
  { scene: "lock", num: "5", head: "AI THREAT TO ENCRYPTION", dek: "The NSA and Big Tech sound the alarm over AI threats to encryption.", tag: "REPORTED", src: "REUTERS", region: "USA" },
  { scene: "medal", num: "6", head: "NORWAY TO OUST NOBEL CHAIR", dek: "The ruling party will remove the chair of the Nobel Peace Prize committee.", tag: "REPORTED", src: "AGENCIES", region: "NORWAY" },
  { scene: "flag", num: "7", head: "DAN REJECTS CORRUPTION READ", dek: "President Nicusor Dan rejects one reading of his speech and points to economic progress.", tag: "REPORTED", src: "AGENCIES", region: "ROMANIA" },
  { scene: "flags2", num: "8", head: "SWEDEN, INDIA STAY CLOSE", dek: "PM Kristersson signals the strategic partnership with India continues.", tag: "REPORTED", src: "AGENCIES", region: "SWEDEN" },
  { scene: "book", num: "9", head: "ADB BACKS SCHOOLS", dek: "A $350M education package for Bangladesh is approved by the Asian Development Bank.", tag: "CONFIRMED", src: "ADB", region: "ASIA" },
  { scene: "mountain", num: "10", head: "NEPAL UNVEILS VISION 2040", dek: "Kathmandu Valley Vision 2040 is launched to guide the capital's growth.", tag: "REPORTED", src: "AGENCIES", region: "NEPAL" },
  { scene: "trophy", num: "11", head: "NARANG TO LEAD OLYMPIC BODY", dek: "Gagan Narang is confirmed as the next president of the Indian Olympic Association.", tag: "CONFIRMED", src: "AGENCIES", region: "INDIA" },
  { scene: "mic", num: "12", head: "OUTRAGE AT REPORTER KILLING", dek: "The CIDH condemns the 3 Dec killing of journalist Tomas Beltran in Ecuador.", tag: "REPORTED", src: "CIDH", region: "ECUADOR" },
  { scene: "pencil", num: "13", head: "CAT 2026 ANSWER KEY OUT", dek: "The provisional CAT 2026 key is released; Abhishek Sharma shines in cricket.", tag: "REPORTED", src: "AGENCIES", region: "INDIA" },
];

const ALSO: string[] = [
  "1. KYIV MALL HIT, 4 DEAD; RUSSIA CLAIMS BLACK SEA CARGO STRIKES",
  "2. NVIDIA CHIEF GRILLED BY US SENATE; AI SHARES WOBBLE",
  "3. NEPAL DECLARES 3,915 FLOOD-MISSING DEAD",
  "4. INDONESIA FINDS RARE EARTHS WORTH OVER $200BN",
  "5. HASINA DELAYS RETURN TO BANGLADESH",
  "6. M5.5 QUAKE HITS CORUM, TURKEY; FELT IN ANKARA",
  "7. US-BACKED GAZA PEACEKEEPERS DUE WITHIN 60 DAYS",
  "8. EUROZONE INFLATION 3.7% IN NOVEMBER",
  "9. TRUMP WORLD LIBERTY TOKEN NEAR 1 CENT; $1.84BN LOSSES",
  "10. DUTERTE PLEADS NOT GUILTY AT ICC DRUG-WAR HEARING",
  "11. ZELENSKY OFFERS FRONT-LINE CEASEFIRE",
  "12. RUSSIAN CARGO SHIP BALTIC LEADER FEARED SUNK OFF EGYPT",
  "13. TESLA TENTATIVELY FOUND TO DISCRIMINATE VS BLACK WORKERS",
  "14. US SUES FOR $31BN TARIFF REFUNDS",
];

const NUMBERS: [string, string, string][] = [
  ["$2.8BN", "UN HORN APPEAL", "3 DEC"],
  ["$350M", "ADB SCHOOLS", "4 DEC"],
  ["5-3", "CHESS LEAD", "4 DEC"],
  ["3.7%", "EURO INFLATION", "3 DEC"],
  ["3,915", "NEPAL MISSING", "3 DEC"],
  ["4", "KYIV DEAD", "3 DEC"],
];

const TIMELINE: [string, string][] = [
  ["12:01 UTC 3 DEC", "M5.5 QUAKE, CORUM, TURKEY"],
  ["3 DEC", "KYIV MALL HIT; SENATE GRILLS HUANG"],
  ["00:00 UTC 4 DEC", "NSA ENCRYPTION ALARM; ICE JUDGE"],
  ["14:00 UTC 4 DEC", "CHESS GAME 9 STARTS, GENEVA"],
  ["4 DEC", "CARNEY DROPS 2030 CLIMATE TARGET"],
];

const DATECHECK =
  "DATE CHECK - NOT 4 DEC, SO NOT IN THE MAIN LIST: BUFFETT DIED 1 DEC - EPSTEIN FILES BILL PASSED SENATE 2 DEC - " +
  "KIM-XI BEIJING TALKS 2 DEC - 41 ELEPHANTS DEAD IN BOTSWANA 2 DEC - ESTONIA SHUT RUSSIA BORDER 1 DEC - " +
  "PANTONE AQUA SPLASH IS COLOUR OF 2027 (1 DEC) - OPENAI COUNTERSUES APPLE 27 NOV - MYANMAR BUS CRASH, 24 DEAD, 29 NOV - " +
  "SPAIN: FEIJOO READY TO LEAD AFTER VOTE 29 NOV - 122 BODIES IN CAPE TOWN MORTUARY 2 DEC.";

// Pins spread apart: [map-x, map-y, panel-number]
const PINS: [number, number, string][] = [
  [28, 16, "3"], [38, 30, "4"], [20, 28, "5"], [142, 4, "6"], [164, 22, "7"],
  [156, 4, "8"], [216, 28, "9"], [190, 20, "10"], [182, 36, "11"], [50, 58, "12"],
  [206, 46, "13"], [120, 52, "1"], [136, 20, "2"],
];

// ------------------------------------------------------------ LAYOUT ------
function build(): Canvas {
  const W = 1024, H = 1024;
  const cv = new Canvas(W, H, PAPER);
  const M = 14, CW = W - 2 * M;

  // ---- Masthead ----
  cv.fillRect(0, 0, W, 88, INK);
  cv.textC(W / 2, 10, "THE WORLD IN ONE PAGE", 5, WHITE);
  cv.textC(W / 2, 56, "FRIDAY 4 DECEMBER 2026", 2, [250, 210, 60]);
  cv.text(16, 60, "MORNING EDITION", 1, [200, 200, 200]);
  cv.textR(W - 16, 60, "37 STORIES DATED", 1, [200, 200, 200]);
  cv.hline(0, W - 1, 88, RED, 3);

  // ---- Sub-headline ----
  cv.textC(W / 2, 96, "EL NINO PEAKS - CHESS GAME 9 TODAY - CARNEY DROPS 2030 TARGET", 2, RED);

  // ---- Numbers band ----
  const ny = 122, nh = 46;
  cv.fillRect(M, ny, CW, nh, LIGHT);
  cv.rect(M, ny, CW, nh, INK, 1);
  cv.text(M + 8, ny + 6, "THE DAY", 1, INK);
  cv.text(M + 8, ny + 16, "IN NUMBERS", 1, INK);
  cv.text(M + 8, ny + 28, "6 FACTS", 1, RED);
  const bw = (CW - 96) / 6;
  for (let i = 0; i < NUMBERS.length; i++) {
    const bx = M + 96 + i * bw;
    cv.vline(bx, ny + 4, ny + nh - 4, GREY, 1);
    const [big, lab, dt] = NUMBERS[i];
    cv.textC(bx + bw / 2, ny + 5, big, 2, INK);
    cv.textC(bx + bw / 2, ny + 24, lab, 1, INK);
    cv.textC(bx + bw / 2, ny + 34, dt, 1, RED);
  }

  // ---- Heroes ----
  const hy = 176, hh = 196, hw = 326, hg = 9;
  for (let i = 0; i < 3; i++) {
    const hx = M + i * (hw + hg);
    const hro = HEROES[i];
    cv.fillRect(hx, hy, hw, hh, WHITE);
    cv.rect(hx, hy, hw, hh, INK, 2);
    scene(cv, hro.scene, hx + 2, hy + 2, hw - 4, 100);
    cv.fillRect(hx + 2, hy + 2, 22, 16, RED);
    cv.text(hx + 8, hy + 5, hro.num, 2, WHITE);
    const ty = hy + 108;
    cv.text(hx + 8, ty, hro.region, 1, RED);
    // Headline, then dek placed from the headline's real line count
    // so the two can never overlap, and dek capped at 2 lines so it
    // can never reach the tag chip at the bottom.
    const headLines = wrap(hro.head, 2, hw - 16);
    let yy = ty + 10;
    for (const ln of headLines) { cv.text(hx + 8, yy, ln, 2, INK); yy += 17; }
    yy += 4;
    const dekLines = wrap(hro.dek, 1, hw - 16).slice(0, 2);
    for (const ln of dekLines) { cv.text(hx + 8, yy, ln, 1, [60, 58, 52]); yy += 10; }
    cv.chip(hx + 8, hy + hh - 20, hro.tag + " 4 DEC", hro.tag === "CONFIRMED" ? GREEN : BLUE);
    cv.textR(hx + hw - 8, hy + hh - 17, "SRC: " + hro.src, 1, GREY);
  }

  // ---- Small panels: 2 rows x 5 ----
  const pw = 193, pg = 8, ph = 184;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const s = SMALLS[r * 5 + c];
      const px = M + c * (pw + pg);
      const py = 380 + r * (ph + 8);
      cv.fillRect(px, py, pw, ph, WHITE);
      cv.rect(px, py, pw, ph, INK, 1);
      scene(cv, s.scene, px + 1, py + 1, pw - 2, 58);
      cv.fillRect(px + 1, py + 1, 18, 13, RED);
      cv.text(px + 6, py + 3, s.num, 1, WHITE);
      const ty2 = py + 64;
      cv.text(px + 6, ty2, s.region, 1, RED);
      const headLines = wrap(s.head, 2, pw - 12);
      let yy = ty2 + 9;
      for (const ln of headLines) { cv.text(px + 6, yy, ln, 2, INK); yy += 17; }
      yy += 4;
      const dekLines = wrap(s.dek, 1, pw - 12).slice(0, 3);
      for (const ln of dekLines) { cv.text(px + 6, yy, ln, 1, [60, 58, 52]); yy += 10; }
      cv.chip(px + 6, py + ph - 17, s.tag + " 4 DEC", s.tag === "CONFIRMED" ? GREEN : BLUE);
      cv.textR(px + pw - 6, py + ph - 14, s.src, 1, GREY);
    }
  }

  // ---- Map + timeline ----
  const my = 764, mh = 96;
  cv.fillRect(M, my, 272, mh, WHITE);
  cv.rect(M, my, 272, mh, INK, 1);
  cv.text(M + 6, my + 4, "WHERE IT HAPPENED", 1, INK);
  drawMap(cv, M + 2, my + 14, 268, mh - 16, PINS);
  const tx = M + 272 + 8, tw = CW - 280;
  cv.fillRect(tx, my, tw, mh, WHITE);
  cv.rect(tx, my, tw, mh, INK, 1);
  cv.text(tx + 6, my + 4, "TIMELINE UTC", 1, INK);
  for (let i = 0; i < TIMELINE.length; i++) {
    const ly = my + 18 + i * 15;
    cv.text(tx + 6, ly, TIMELINE[i][0], 1, RED);
    cv.text(tx + 128, ly, TIMELINE[i][1], 1, INK);
  }

  // ---- ALSO list ----
  const ay = 868;
  cv.text(M, ay, "ALSO ON 3 DECEMBER - STAMPED 3 DEC, NOT 4 DEC", 2, INK);
  cv.hline(M, W - M - 1, ay + 16, INK, 1);
  for (let i = 0; i < ALSO.length; i++) {
    const col = i < 7 ? 0 : 1;
    const row = i % 7;
    const ax = M + col * (CW / 2 + 6);
    cv.text(ax, ay + 22 + row * 12, ALSO[i], 1, [40, 38, 34]);
  }

  // ---- Date check + footer ----
  const dy = 962;
  cv.fillRect(0, dy, W, H - dy, INK);
  const dcLines = wrap(DATECHECK, 1, W - 28);
  let dyy = dy + 6;
  for (const ln of dcLines.slice(0, 3)) { cv.text(M, dyy, ln, 1, [230, 225, 210]); dyy += 10; }
  cv.text(M, dy + 38, "LEGEND: CONFIRMED = OFFICIAL SOURCE - REPORTED = NEWS AGENCY - EVERY STORY STAMPED WITH ITS DATE.", 1, [250, 210, 60]);
  cv.text(M, dy + 49, "MORNING EDITION: MOST STORIES HERE WERE FIRST REPORTED 3 DEC. A FULL 4 DEC EDITION FOLLOWS TONIGHT.", 1, [200, 200, 200]);
  return cv;
}

// -------------------------------------------------------------- MAIN ------
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  mkdirSync(outDir, { recursive: true });
  const cv = build();
  const png = encodePNG(cv.w, cv.h, cv.px);
  writeFileSync(`${outDir}/entry.png`, png);
  console.log(`wrote ${outDir}/entry.png ${png.length} bytes`);
}

main();
