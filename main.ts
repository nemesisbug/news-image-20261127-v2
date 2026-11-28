// news-image-20261127-v2 — "The World in One Image: Friday 27 November 2026"
// A deterministic newspaper front page drawn with Node 22 stdlib only.
// Renders 24 verified stories from Friday 27 November 2026 into one
// 1024x1024 PNG at /output/entry.png (or $MAKEFUN_OUTPUT_DIR).
// No network, no randomness, no timestamps: both runs write identical bytes.

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

// ---------------------------------------------------------------------------
// 5x7 bitmap font (uppercase A-Z, digits, punctuation). Each glyph is 7 rows
// of 5 bits, written as strings so the shapes stay human-readable.
// ---------------------------------------------------------------------------
const FONT = {
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "X2": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"], // multiplication sign, use as "x"
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
};

function glyphOf(ch) {
  return FONT[ch] || FONT["?"];
}

// ---------------------------------------------------------------------------
// Canvas: a plain RGB buffer with rect / text / star / circle primitives.
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;

class Canvas {
  constructor() {
    this.buf = Buffer.alloc(W * H * 3);
  }
  fill(rgb) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = rgb[0];
      this.buf[i * 3 + 1] = rgb[1];
      this.buf[i * 3 + 2] = rgb[2];
    }
  }
  set(x, y, rgb) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = rgb[0];
    this.buf[i + 1] = rgb[1];
    this.buf[i + 2] = rgb[2];
  }
  rect(x, y, w, h, rgb) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) this.set(i, j, rgb);
    }
  }
  hline(x, y, w, rgb, th) {
    for (let t = 0; t < (th || 1); t++) this.rect(x, y + t, w, 1, rgb);
  }
  vline(x, y, h, rgb, th) {
    for (let t = 0; t < (th || 1); t++) this.rect(x + t, y, 1, h, rgb);
  }
  // 5-point star centred at (cx, cy), outer radius r, filled.
  star(cx, cy, r, rgb) {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + (k * Math.PI) / 5;
      const rad = k % 2 === 0 ? r : r * 0.42;
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
    const minY = Math.floor(cy - r), maxY = Math.ceil(cy + r);
    const minX = Math.floor(cx - r), maxX = Math.ceil(cx + r);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (pointInPolygon(x + 0.5, y + 0.5, pts)) this.set(x, y, rgb);
      }
    }
  }
  circle(cx, cy, r, rgb) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) this.set(x, y, rgb);
      }
    }
  }
  ring(cx, cy, r, th, rgb) {
    for (let y = Math.floor(cy - r - th); y <= Math.ceil(cy + r + th); y++) {
      for (let x = Math.floor(cx - r - th); x <= Math.ceil(cx + r + th); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= r - th / 2 && d <= r + th / 2) this.set(x, y, rgb);
      }
    }
  }
  // Draw one glyph at scale s (each font pixel becomes s x s).
  drawChar(x, y, ch, s, rgb) {
    const g = glyphOf(ch);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] === "1") this.rect(x + c * s, y + r * s, s, s, rgb);
      }
    }
  }
  textWidth(text, s) {
    return text.length * 6 * s - s;
  }
  drawText(x, y, text, s, rgb) {
    let cx = x;
    for (const ch of text) {
      this.drawChar(cx, y, ch, s, rgb);
      cx += 6 * s;
    }
    return cx;
  }
  // Word-wrap text to fit maxW pixels at scale s. Returns the lines.
  wrapLines(text, s, maxW) {
    const words = text.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (this.textWidth(trial, s) <= maxW || !cur) {
        cur = trial;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  // Word-wrap text to fit maxW pixels at scale s. Returns lines used.
  drawWrapped(x, y, text, s, maxW, rgb, lineGap) {
    const lines = this.wrapLines(text, s, maxW);
    const step = 7 * s + (lineGap === undefined ? 3 : lineGap);
    lines.forEach((ln, i) => this.drawText(x, y + i * step, ln, s, rgb));
    return lines.length;
  }
  // Centre text on cx.
  drawCentred(cx, y, text, s, rgb) {
    const w = this.textWidth(text, s);
    this.drawText(cx - Math.floor(w / 2), y, text, s, rgb);
  }
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder (zlib deflate, filter 0). Deterministic: no ancillary
// chunks, no timestamps.
// ---------------------------------------------------------------------------
const CRC_TABLE = (function () {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(canvas) {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: None
    canvas.buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// The day's news — 24 stories, every one first reported on Friday
// 27 November 2026, cross-checked against public news briefings published
// that day (One Turn day page, 10 Things Global News, Open Chronicle brief,
// Informed Clearly daily summary; underlying wires: AP, Reuters, BBC, AFP,
// CNBC, Euronews, CBS, Al Jazeera, Guardian, UPI, NPR, CBC).
// ---------------------------------------------------------------------------

// Lead story (EU summit).
const LEAD = {
  kicker: "EUROPE - LEAD STORY - BRUSSELS",
  title: "EU LEADERS FAIL TO AGREE BUDGET, UKRAINE AID ON HOLD",
  body: "AFTER 12 HOURS OF TALKS, THE SUMMIT ENDS A DAY EARLY WITH NO DEAL ON THE 2028-2034 BUDGET, WORTH ABOUT $1.7 TRILLION. A 45 BILLION EURO LOAN FOR UKRAINE IN 2027 IS ON HOLD UNTIL DECEMBER, THOUGH 24 MEMBER STATES BACK IT. CHANCELLOR MERZ AND PRESIDENT MACRON SPLIT OVER THE PLAN.",
};

// Six region boxes, three stories each. Each story is one wrapped block:
// headline + one verified fact. All caps so the 5x7 font covers every char.
const REGIONS = [
  {
    name: "EUROPE",
    color: [0x1d, 0x4e, 0xd8],
    stories: [
      { t: "DE COS PICKED AS NEXT ECB CHIEF, SUCCEEDS LAGARDE ON 7 FEB" },
      { t: "BRITAIN CONTACTS 100,000 VETERANS OVER READINESS" },
      { t: "SPAIN VOTES SUNDAY, RIGHT AHEAD; SANCHEZ TRAILS IN POLLS" },
    ],
  },
  {
    name: "MIDDLE EAST",
    color: [0xb4, 0x53, 0x09],
    stories: [
      { t: "US DISABLES 2ND SHIP IN IRAN BLOCKADE, GULF OF OMAN" },
      { t: "TWO ITALIANS KILLED IN KUWAIT DRONE STRIKE; IRAN BLAMED" },
      { t: "GAZA: 4 KILLED FRIDAY; HAMAS CHIEF'S SON SURVIVES STRIKE" },
    ],
  },
  {
    name: "UKRAINE WAR",
    color: [0x99, 0x1b, 0x1b],
    stories: [
      { t: "RUSSIA FIRES 155 DRONES; 110 DOWNED, 27 SITES HIT" },
      { t: "UKRAINE DOWNS JET DRONE WITH LASER, A FIRST" },
      { t: "ZELENSKY: ODD FOR TRUMP TO CALL PUTIN A FRIEND" },
    ],
  },
  {
    name: "AMERICAS",
    color: [0x0f, 0x76, 0x6e],
    stories: [
      { t: "THANKSGIVING STORMS CUT POWER TO 100,000S IN US" },
      { t: "HOUSE BLOCKS HEGSETH IMPEACHMENT BID BY REPUBLICANS" },
      { t: "US TARIFFS ON 14 PARTNERS REJECTED BY CHINA, JAPAN, EU" },
    ],
  },
  {
    name: "ASIA-PACIFIC",
    color: [0x6d, 0x28, 0xd9],
    stories: [
      { t: "NZ COALITION 65 OF 130, ONE SEAT SHORT OF MAJORITY" },
      { t: "GTA VI: $3.8BN DAY-ONE SALES, BIGGEST LAUNCH EVER" },
      { t: "TAIWAN VOTES SATURDAY IN LOCAL ELECTIONS" },
    ],
  },
  {
    name: "AFRICA + WORLD",
    color: [0x3f, 0x62, 0x12],
    stories: [
      { t: "CONGO EBOLA PASSES 12,000 CASES, 5,904 DEAD" },
      { t: "KENYA CULT LEADER GUILTY OVER 123 MORE DEATHS" },
      { t: "FCC CLEARS SPACEX PLAN FOR 1M ORBITAL DATA CENTRES" },
    ],
  },
];

// "By the numbers" strip — five verified figures from the day.
const NUMBERS = [
  { n: "12,021", l: "EBOLA CASES IN CONGO" },
  { n: "155", l: "DRONES FIRED AT UKRAINE" },
  { n: "$97.71", l: "BRENT CRUDE A BARREL" },
  { n: "+3.74%", l: "SHANGHAI STOCKS RISE" },
  { n: "100,000", l: "UK VETERANS CONTACTED" },
];

// "Also today" — four more verified stories.
const ALSO = [
  "HOUTHIS HIT ARAMCO JAZAN REFINERY, 1 WORKER KILLED",
  "CANADA COURT UPHOLDS QUEBEC SYMBOLS BAN",
  "DEPARDIEU TO STAND TRIAL ON 2018 RAPE CHARGE",
  "UN: MARITIME TRADE GROWTH TO HIT ZERO IN 2026",
];

// ---------------------------------------------------------------------------
// Palette (paper newspaper).
// ---------------------------------------------------------------------------
const PAPER = [0xf7, 0xf3, 0xea];
const INK = [0x1a, 0x1a, 0x1a];
const GREY = [0x5b, 0x5b, 0x55];
const RULE = [0x1a, 0x1a, 0x1a];
const WHITE = [0xff, 0xff, 0xff];
const BLUE = [0x00, 0x33, 0x99]; // EU blue
const GOLD = [0xff, 0xcc, 0x00]; // EU stars
const RED = [0x99, 0x1b, 0x1b];

// ---------------------------------------------------------------------------
// Layout: a newspaper front page, 1024 x 1024.
//   masthead -> lead story + EU panel -> by-the-numbers -> 6 region boxes
//   -> also-today strip -> markets line -> footer
// ---------------------------------------------------------------------------
const MARGIN = 30;

function drawMasthead(cv) {
  cv.drawCentred(512, 26, "THE WORLD IN ONE IMAGE", 4, INK);
  cv.hline(MARGIN, 66, W - 2 * MARGIN, RULE, 3);
  cv.drawCentred(512, 76, "FRIDAY, 27 NOVEMBER 2026", 3, RED);
  cv.drawCentred(512, 100, "23 STORIES FROM EVERY REGION - ONE DAY", 2, GREY);
  cv.hline(MARGIN, 122, W - 2 * MARGIN, RULE, 1);
}

function drawLead(cv) {
  const x0 = MARGIN, y0 = 134, wText = 620;
  cv.drawText(x0, y0, LEAD.kicker, 2, RED);
  const used = cv.drawWrapped(x0, y0 + 20, LEAD.title, 3, wText, INK, 4);
  cv.drawWrapped(x0, y0 + 20 + used * 25 + 8, LEAD.body, 2, wText, INK, 3);

  // EU panel: blue field, ring of 12 gold stars, the stalled figure.
  const px = 690, py = 134, pw = W - MARGIN - px, ph = 168;
  cv.rect(px, py, pw, ph, BLUE);
  const cx = px + Math.floor(pw / 2), cy = py + 62;
  for (let k = 0; k < 12; k++) {
    const ang = -Math.PI / 2 + (k * 2 * Math.PI) / 12;
    cv.star(cx + Math.cos(ang) * 46, cy + Math.sin(ang) * 46, 8, GOLD);
  }
  cv.drawCentred(cx, py + 116, "EUR 45BN", 4, GOLD);
  cv.drawCentred(cx, py + 146, "LOAN ON HOLD", 2, WHITE);
}

function drawNumbers(cv) {
  const y0 = 316, h = 62;
  const bw = Math.floor((W - 2 * MARGIN - 4 * 10) / 5);
  NUMBERS.forEach((item, i) => {
    const x = MARGIN + i * (bw + 10);
    cv.rect(x, y0, bw, h, WHITE);
    cv.rect(x, y0, bw, 3, RED);
    cv.drawCentred(x + Math.floor(bw / 2), y0 + 10, item.n, 3, INK);
    cv.drawWrapped(x + 6, y0 + 36, item.l, 2, bw - 12, GREY, 1);
  });
  cv.hline(MARGIN, y0 + h + 8, W - 2 * MARGIN, RULE, 1);
}

function drawRegions(cv) {
  const y0 = 396;
  const bw = 304, bh = 232, gap = 12;
  REGIONS.forEach((region, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = MARGIN + col * (bw + gap);
    const y = y0 + row * (bh + gap);
    cv.rect(x, y, bw, bh, WHITE);
    cv.rect(x, y, bw, 32, region.color);
    cv.drawText(x + 10, y + 6, region.name, 3, WHITE);
    let sy = y + 44;
    region.stories.forEach((s, j) => {
      if (j > 0) {
        cv.hline(x + 10, sy - 7, bw - 20, [0xd8, 0xd2, 0xc4], 1);
      }
      const lines = cv.wrapLines(s.t, 2, bw - 20);
      lines.forEach((ln, k) => cv.drawText(x + 10, sy + k * 16, ln, 2, INK));
      sy += lines.length * 16 + 12;
    });
  });
}

function drawAlso(cv) {
  const y0 = 884;
  cv.drawText(MARGIN, y0, "ALSO TODAY:", 2, RED);
  const x0 = 190;
  const colW = 396;
  ALSO.forEach((item, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = x0 + col * (colW + 12);
    const y = y0 + row * 34;
    cv.rect(x, y + 2, 8, 8, RED);
    cv.drawWrapped(x + 16, y, item, 2, colW - 16, INK, 2);
  });
  cv.hline(MARGIN, y0 + 68, W - 2 * MARGIN, RULE, 1);
}

function drawMarkets(cv) {
  cv.drawCentred(
    512, 962,
    "MARKETS: BRENT $97.71 A BARREL - SHANGHAI +3.74% - WORLD STOCKS RISE",
    2, INK
  );
  cv.drawCentred(
    512, 986,
    "23 STORIES - FIRST REPORTED FRIDAY 27 NOVEMBER 2026 - FROM PUBLIC NEWS BRIEFINGS",
    2, GREY
  );
}

function render() {
  const cv = new Canvas();
  cv.fill(PAPER);
  // Double outer border.
  cv.rect(0, 0, W, 4, RULE);
  cv.rect(0, H - 4, W, 4, RULE);
  cv.rect(0, 0, 4, H, RULE);
  cv.rect(W - 4, 0, 4, H, RULE);
  drawMasthead(cv);
  drawLead(cv);
  drawNumbers(cv);
  drawRegions(cv);
  drawAlso(cv);
  drawMarkets(cv);
  return cv;
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch (e) {
    const fb = path.join(process.cwd(), "out");
    fs.mkdirSync(fb, { recursive: true });
    const png = encodePNG(render());
    fs.writeFileSync(path.join(fb, "entry.png"), png);
    console.log("wrote " + path.join(fb, "entry.png") + " " + png.length + " bytes sha256 " + crypto.createHash("sha256").update(png).digest("hex"));
    return;
  }
  const png = encodePNG(render());
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log("wrote " + outPath + " " + png.length + " bytes sha256 " + crypto.createHash("sha256").update(png).digest("hex"));
}

main();
