// Every object the marbles can build. For marble i, a shape fills in o:
// x, y, z (about -1 to 1), r (size), c (which colour of the scene) and
// k (changes when a marble starts again elsewhere, so it does not fly back).
export const N = 420;
const TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5));
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const put = (o, x, y, z, r, c) => { o.x = x; o.y = y; o.z = z; o.r = r; o.c = c; };
const ball = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * GOLD; return [Math.cos(a) * q, y, Math.sin(a) * q]; };
const flow = (x) => [x - Math.floor(x), Math.floor(x)];
const hide = (o, x = 0, y = 0) => put(o, x, y, 0, 0, 0);

export const frozen = (p) => ease((p - 0.34) / 0.08) * (1 - ease((p - 0.7) / 0.08));

export const shapes = {
  // Out of sight behind the avatar, ready to burst out.
  cloud(o, i) { const [x, y] = ball(i, N); put(o, x * 0.6, y * 0.6, -1, 0, i % 4); },
  // Messy, then sorted into neat colour blocks from left to right.
  sort(o, i, p, t, v) {
    const cols = v.cols, rows = N / cols, col = Math.floor(i / rows), row = i % rows, gap = v.gap;
    const k = ease((p * 1.75 - 0.25 - (col / cols) * 0.75) / 0.42), wob = Math.sin(t + i) * 0.08;
    const mx = (rnd(i, 2) - 0.5) * v.w, my = (rnd(i, 3) - 0.5) * v.h + wob, mz = (rnd(i, 4) - 0.5) * 1.2;
    put(o, mix(mx, (col - (cols - 1) / 2) * gap, k), mix(my, (row - (rows - 1) / 2) * gap, k), mix(mz, 0, k), mix(gap * (0.25 + rnd(i, 5) * 0.4), gap * 0.42, k), Math.floor((col / cols) * 4));
  },
  // An abacus whose beads slide as you scroll, then a floor of marbles under the app.
  abacus(o, i, p, t, v) {
    if (p > 0.36) { const a = i * GOLD, d = Math.sqrt((i + 0.5) / N); return put(o, Math.cos(a) * d * 1.35, -1.1 + Math.sin(a) * d * 0.1, Math.sin(a) * d * 0.5, 0.03 + 0.02 * rnd(i), i % 5 ? 0 : 1 + (i % 3)); }
    if (i < 70) {
      const row = Math.floor(i / 10), b = i % 10, left = Math.round(5 + 4.4 * Math.sin(row * 2.1 + Math.floor(p * 22) * 1.3));
      return put(o, b < left ? -0.95 + b * 0.145 : 0.95 - (9 - b) * 0.145, 0.75 - row * 0.25, 0, 0.082, row % 4);
    }
    if (i < 238) { const j = i - 70; return put(o, mix(-1.03, 1.03, (j % 24) / 23), 0.75 - Math.floor(j / 24) * 0.25, 0, 0.014, 4); }
    const j = i - 238, u = (Math.floor(j / 2) / 91) * 8, z = j % 2 ? 0.05 : -0.05, x = 1.1, y = 0.98;
    if (u < 2) put(o, mix(-x, x, u / 2), y, z, 0.05, 5); else if (u < 4) put(o, x, mix(y, -y, (u - 2) / 2), z, 0.05, 5);
    else if (u < 6) put(o, mix(x, -x, (u - 4) / 2), -y, z, 0.05, 5); else put(o, -x, mix(-y, y, (u - 6) / 2), z, 0.05, 5);
  },
  // A person walking, who suddenly cannot. v.walk is how far they have walked.
  walker(o, i, p, t, v) {
    const f = frozen(p), shake = f * Math.sin(t * 38 + i) * 0.007, w = v.walk, bob = Math.abs(Math.cos(w)) * 0.035 * (1 - f), hip = -0.03 + bob;
    const bone = (x0, y0, x1, y1, z, u, n, fat, c) => { const a = n * GOLD; put(o, mix(x0, x1, u) + Math.cos(a) * fat + shake, mix(y0, y1, u) + Math.sin(a * 1.7) * fat * 0.3, z + Math.sin(a) * fat, fat * 0.78, c); };
    if (i < 64) { const [x, y, z] = ball(i, 64); return put(o, 0.09 + x * 0.145 + shake, 0.755 + bob + y * 0.17, z * 0.145, 0.045, 1); }
    if (i < 160) { const j = i - 64, u = j / 95; const a = j * GOLD, q = 0.105 + 0.055 * Math.sin(u * 2.4); return put(o, mix(0, 0.06, u) + Math.cos(a) * q * 0.8 + shake, mix(hip, 0.53 + bob, u), Math.sin(a) * q * 1.15, 0.05, 0); }
    if (i < 288) {
      const j = i - 160, side = j < 64 ? 0 : 1, n = j % 64, a = w + side * Math.PI, z = side ? -0.1 : 0.1, stiff = 1 - f * 0.82;
      const th = Math.sin(a) * 0.52 * stiff, bend = (0.12 + 0.85 * Math.max(0, Math.cos(a)) ** 1.5) * stiff;
      const kx = Math.sin(th) * 0.44, ky = hip - Math.cos(th) * 0.44, fx = kx + Math.sin(th - bend) * 0.45, fy = ky - Math.cos(th - bend) * 0.45;
      if (n < 26) return bone(0, hip, kx, ky, z, n / 25, n, 0.06, side ? 2 : 0);
      if (n < 52) return bone(kx, ky, fx, fy, z, (n - 26) / 25, n, 0.05, side ? 2 : 0);
      return bone(fx - 0.02, fy - 0.03, fx + 0.17, fy - 0.03 + Math.max(0, -bend + 0.3) * 0.1, z, (n - 52) / 11, n, 0.036, 1);
    }
    if (i < 360) {
      const j = i - 288, side = j < 36 ? 0 : 1, n = j % 36, th = -Math.sin(w + side * Math.PI) * 0.5 * (1 - f * 0.7), z = side ? -0.2 : 0.2, y0 = 0.5 + bob;
      const ex = 0.05 + Math.sin(th) * 0.27, ey = y0 - Math.cos(th) * 0.27;
      return n < 18 ? bone(0.05, y0, ex, ey, z, n / 17, n, 0.05, 2) : bone(ex, ey, ex + Math.sin(th + 0.5) * 0.27, ey - Math.cos(th + 0.5) * 0.27, z, (n - 18) / 17, n, 0.044, 2);
    }
    const j = i - 360, [u, k] = flow(j / 60 - w * 0.075); // the ground rolling past
    put(o, mix(-1.15, 1.15, u), -1.02 + rnd(j) * 0.02, (rnd(j, 1) - 0.5) * 0.75, 0.03 * Math.sin(u * Math.PI), 3); o.k = k;
  },
  // A delivery truck on the move. Its load turns amber up to 8 of 11 columns: the 72% of late orders that were shipped on time.
  truck(o, i, p, t) {
    const g = 0.13, roll = t * 2.2 + p * 16, bob = Math.sin(t * 7) * 0.006, x0 = -1.06, y0 = -0.42 + bob;
    if (i < 227) {
      let col, row, z;
      if (i < 176) { const j = i % 88; col = j % 11; row = Math.floor(j / 11); z = i < 88 ? 0.26 : -0.26; }
      else if (i < 209) { const j = i - 176; col = j % 11; row = 7; z = (Math.floor(j / 11) - 1) * g; }
      else { const j = i - 209; col = 0; row = 1 + Math.floor(j / 3); z = ((j % 3) - 1) * g; }
      return put(o, x0 + col * g, y0 + row * g, z, g * 0.5, ease((p - 0.12) / 0.5) * 8 > col + 0.5 ? 1 : 0);
    }
    if (i < 317) {
      let j = i - 227, col, row, z; const slope = (r, c) => Math.max(0, r - 2) * 0.05 * (c / 4);
      if (j < 60) { z = j < 30 ? 0.26 : -0.26; j %= 30; col = j % 5; row = Math.floor(j / 5); }
      else if (j < 78) { j -= 60; col = 4; row = Math.floor(j / 3); z = ((j % 3) - 1) * g; }
      else { j -= 78; col = j % 4; row = 5; z = (Math.floor(j / 4) - 1) * g; }
      const glass = (row === 3 || row === 4) && col > 1;
      return put(o, 0.44 + col * g - slope(row, col), y0 + row * g, z, g * 0.5, glass ? 2 : 4);
    }
    if (i < 369) {
      const j = i - 317, w = Math.floor(j / 13), n = j % 13, a = (n / 12) * TAU - roll, R = n === 12 ? 0 : 0.13;
      return put(o, (w % 2 ? 0.7 : -0.72) + Math.cos(a) * R, -0.6 + Math.sin(a) * R, w < 2 ? 0.33 : -0.33, n === 12 ? 0.075 : 0.045, n === 12 ? 2 : 3);
    }
    const j = i - 369, [u, k] = flow(j / 51 - roll * 0.045); // the road rolling past
    put(o, mix(-1.25, 1.25, u), -0.81, (rnd(j, 1) - 0.5) * 0.9, 0.028 * Math.sin(u * Math.PI), 2); o.k = k;
  },
  // A traffic light; scrolling takes it from red to amber to green.
  signal(o, i, p) {
    const g = 0.1, y0 = -0.42, lit = p < 0.34 ? 0 : p < 0.56 ? 1 : 2;
    if (i < 196) { const j = i % 98; return put(o, ((j % 7) - 3) * g, y0 + Math.floor(j / 7) * g, i < 98 ? 0.15 : -0.15, 0.052, 0); }
    if (i < 272) {
      const j = (i - 196) % 38, z = i < 234 ? 0.05 : -0.05;
      if (j < 14) return put(o, -3 * g, y0 + j * g, z, 0.052, 0);
      if (j < 28) return put(o, 3 * g, y0 + (j - 14) * g, z, 0.052, 0);
      return put(o, ((j - 28) % 5 - 2) * g, j < 33 ? y0 : y0 + 13 * g, z, 0.052, 0);
    }
    if (i < 383) {
      const j = i - 272, lamp = Math.floor(j / 37), d = Math.sqrt(((j % 37) + 0.5) / 37), a = (j % 37) * GOLD, on = lamp === lit;
      return put(o, Math.cos(a) * d * 0.17, 0.65 - lamp * 0.42 + Math.sin(a) * d * 0.17, 0.2 + (1 - d * d) * 0.08, on ? 0.043 : 0.036, on ? 2 + lamp : 1);
    }
    const j = i - 383; // the pole and its foot
    if (j < 25) { const a = (j % 5) / 5 * TAU; return put(o, Math.cos(a) * 0.06, -0.5 - Math.floor(j / 5) * 0.1, Math.sin(a) * 0.06, 0.05, 5); }
    const a = ((j - 25) / 12) * TAU; put(o, Math.cos(a) * 0.19, -1, Math.sin(a) * 0.19, 0.055, 5);
  },
  // Six people; scrolling picks them out one at a time, like a search.
  team(o, i, p, t) {
    const who = Math.floor(i / 70), j = i % 70, pick = [1, 5, 0, 4, 2, 3][Math.min(5, Math.floor(p * 7))], on = who === pick, s = on ? 0.5 : 0.34;
    const cx = ((who % 3) - 1) * 0.78, cy = who < 3 ? 0.46 : -0.5, z0 = on ? 0.35 : 0;
    if (j < 28) { const [x, y, z] = ball(j, 28); return put(o, cx + x * 0.4 * s, cy + (0.66 + y * 0.42) * s, z0 + z * 0.4 * s, 0.15 * s, on ? 1 : 0); }
    const [x, y, z] = ball(j - 28, 84); put(o, cx + x * 0.78 * s, cy + (y * 0.92 - 0.72) * s, z0 + z * 0.42 * s, 0.17 * s, on ? 2 : 0);
  },
  cap(o, i, p, t) {
    const y0 = 0.22 + Math.sin(t * 1.2) * 0.03;
    if (i < 225) { const a = Math.PI / 4, x = ((i % 15) - 7) * 0.12, z = (Math.floor(i / 15) - 7) * 0.12; return put(o, x * Math.cos(a) - z * Math.sin(a), y0, x * Math.sin(a) + z * Math.cos(a), 0.064, 0); }
    if (i < 345) { const j = i - 225, a = ((j % 30) / 30) * TAU; return put(o, Math.cos(a) * 0.55, y0 - 0.14 - Math.floor(j / 30) * 0.115, Math.sin(a) * 0.55, 0.062, 1); }
    if (i === 345) return put(o, 0, y0 + 0.11, 0, 0.075, 2);
    const j = i - 346, sw = Math.sin(t * 1.7) * 0.05;
    if (j < 22) return put(o, 0.055 * j * 0.72, y0 + 0.09, 0.055 * j * 0.72, 0.028, 2);
    if (j < 38) return put(o, 0.87 + sw * ((j - 22) / 15), y0 + 0.08 - (j - 22) * 0.036, 0.87, 0.028, 2);
    const q = j - 38, a = q * GOLD, d = q / 36; put(o, 0.87 + sw * (1 + d) + Math.cos(a) * 0.07 * d, y0 - 0.5 - d * 0.24, 0.87 + Math.sin(a) * 0.07 * d, 0.03, 2);
  },
  flask(o, i, p, t) {
    if (i < 340) {
      const rows = [28, 28, 27, 26, 25, 24, 22, 20, 18, 16, 14, 12, 11, 10, 10, 10, 10, 13, 16]; let r = 0, j = i; while (j >= rows[r]) j -= rows[r++];
      const y = -0.92 + r * 0.098, R = r === 0 ? 0.68 : r < 13 ? mix(0.8, 0.22, (r - 1) / 11) : r < 17 ? 0.2 : r === 17 ? 0.25 : 0.3, a = (j / rows[r]) * TAU + t * 0.25 + r * 0.2;
      return put(o, Math.cos(a) * R, y, Math.sin(a) * R, 0.062, y < mix(-0.75, -0.02, ease(p * 1.6)) ? 1 : 0);
    }
    const j = i - 340, [u, k] = flow(j / 80 + t * 0.09); // bubbles
    put(o, Math.sin(j * 2.4 + u * 7) * (0.06 + u * 0.28), 0.85 + u * 0.55, Math.cos(j * 1.9 + u * 6) * (0.06 + u * 0.2), (0.02 + 0.05 * rnd(j)) * Math.sin(u * Math.PI), 2 + (j % 2)); o.k = k;
  },
  ship(o, i, p, t) {
    const rock = Math.sin(t * 0.9) * 0.045, lift = Math.sin(t * 1.3) * 0.02, g = 0.093; let x, y, z = 0, r = 0.049, c = 0;
    if (i < 230) { const j = i, row = Math.floor(j / 46), q = Math.floor((j % 46) / 2), u = q / 22, half = 0.86 + row * 0.055; x = mix(-half, half + row * 0.04, u); z = (j % 2 ? 1 : -1) * 0.24 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 4)) * (0.6 + row * 0.1); y = -0.52 + row * g; c = row === 4 ? 1 : 0; r = 0.05; }
    else if (i < 290) { const j = i - 230, up = j >= 34 ? 1 : 0, q = Math.floor((up ? j - 34 : j) / 2), n = up ? 13 : 17; x = (q - (n - 1) / 2) * g * 0.98; y = -0.05 + up * g; z = (j % 2 ? 1 : -1) * 0.12; c = 1; }
    else if (i < 338) { const j = i - 290, f = Math.floor(j / 12), q = j % 12; x = -0.48 + f * 0.32 + (q % 2) * 0.07; y = 0.13 + Math.floor(q / 2) * 0.075; c = q > 7 ? 0 : 2; r = 0.045; }
    if (i < 338) return put(o, x * Math.cos(rock) - y * Math.sin(rock), x * Math.sin(rock) + y * Math.cos(rock) + lift, z, r, c);
    const j = i - 338, [u, k] = flow(j / 82 - t * 0.03), layer = j % 2; // sea
    put(o, mix(-1.3, 1.3, u), -0.56 - layer * 0.09 + Math.sin(u * 22 + t * 1.5 + layer * 2) * 0.035, layer ? 0.5 : 0.36, 0.055 * Math.min(1, Math.sin(u * Math.PI) * 4), 3); o.k = k;
  },
  // Two lines of marbles rolling between the rows of skills, in opposite directions.
  belts(o, i, p, t, v) {
    const m = v.tall ? 34 : 72, lane = i % 2, j = Math.floor(i / 2) % m, spare = i >= m * 2, [u, k] = flow(j / m + (lane ? -1 : 1) * (p * 0.5 + t * 0.012));
    put(o, (u - 0.5) * (v.W + 1), v.lanes[lane] + Math.sin(u * 40 + t * 2) * 0.03, 0, spare ? 0 : (v.W / m) * (0.3 + 0.08 * (j % 3)), j % 4); o.k = k;
  },
  // A round face with big eyes that follow the pointer.
  face(o, i, p, t, v) {
    if (i < 380) { const [x, y, z] = ball(i, 380); return put(o, x * 0.93, y * 0.93, z * 0.93, 0.1, 0); }
    const j = i - 380, blink = t % 4.2 < 0.14 ? 0 : 1, at = (a, b, d, r, c) => put(o, Math.sin(a) * Math.cos(b) * d, Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d, r, c);
    if (j < 2) return at(j ? 0.36 : -0.36, 0.2, 0.96, 0.2, 2);
    if (j < 4) return at((j === 3 ? 0.36 : -0.36) + v.lookX * 0.14, 0.2 + v.lookY * 0.12, 1.1, 0.115 * blink, 1);
    const q = (j - 4) / 35; at(mix(-0.24, 0.3, q), -0.24 - Math.sin(q * Math.PI) * 0.13 + q * 0.06, 1.04, 0.038, 1);
  },
};
