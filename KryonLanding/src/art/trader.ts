import { clamp } from '../common'
import {
  ease,
  ellipse,
  fill,
  glow,
  light,
  linear,
  mix,
  radial,
  stroke,
  track,
  type Ctx,
  type Point,
} from './brush'
import { nebula, approach } from './nebula'

const chart = [
  0, 9, 17, 25, 7, -6, -21, -28, -39, -32, -27, -21, -24, -12, -18, 0, 10, 7, 19, 17, 22, 31, 29, 56,
  72, 54, 61, 39, 20, 31, 19, 11, 18, 7, 2, -9, -14, -9, -24, 2, -1, 3, -6, 2, -4, 13, 21, 11, 23, 12,
  6, -1,
]
function chartHeight(x: number) {
  const n = (x + chart.length) % chart.length
  return mix(chart[Math.floor(n)], chart[Math.ceil(n) % chart.length], n % 1)
}
function horizon(c: Ctx, t: number) {
  c.save()
  const edge = linear(
    c,
    -320,
    0,
    2600,
    0,
    '#3038fa00',
    '#5266ff77',
    '#7081ffbd',
    '#6370ffe6',
    '#5060f866',
    '#2233ff00',
  )
  // A family of ellipses forms the curved screen and the outer edge of the floor.
  for (let i = -3; i <= 0; i++) {
    const y = 510 + 319 * i,
      r = 1740 - 55 * i
    const arc = new Path2D()
    arc.ellipse(860, y + 324, r, 324, 0, Math.PI, Math.PI * 2)
    light(c, arc, i === 0 ? 3.4 : 2.4, edge, '#4855ff')
  }
  for (const [rx, ry] of [[1065, 242]]) {
    const arc = new Path2D()
    arc.ellipse(859, 837, rx, ry, 0, -Math.PI, 0)
    light(c, arc, 2, edge, '#4855ff')
  }
  const panel = new Path2D('M1120 -443 Q1710 -429 2010 -232 L2010 591 Q1700 532 1120 514 Z')
  // The window's lower and upper edges wrap around the same axis as the horizon.
  c.clip(panel)
  fill(
    c,
    panel,
    linear(c, 1120, 0, 2010, 0, '#4259ec54', '#0206195a', '#04051a60', '#121c5f5e', '#4a5ee866'),
  )
  glow(c, 1115, -417, 364, '#7485ffb0')
  glow(c, 2020, 603, 360, '#7a89ffbf')
  light(c, panel, 6, '#7786ffe5', '#4956ff')
  const a = ease(29.4, 30.84, t)
  const shift = (t - 28.32) * 9.3 - 14.8
  for (let i = 0; i < 56; i++) {
    const x = 1134 + i * 16.55
    const u = (x - 1120) / 890
    const y = 241 - 27 * (1 - a) + u * u * 116 + chartHeight(i + shift) * 1.95
    const h = 22 + 16 * (0.5 + 0.5 * Math.cos(i * 2.89 + t * 3.12))
    const bar = new Path2D()
    bar.moveTo(x, y - h)
    bar.lineTo(x, y + h)
    light(c, bar, 8.9, linear(c, x, y - h, x, y + h, '#6474ef', '#7886ff', '#6175f2'), '#515fff')
  }
  c.restore()
}

function platform(c: Ctx) {
  glow(c, 810, 719, 606, '#3546fb9c', 240)
  glow(c, 800, 710, 448, '#7985ff99', 205)
  const rim = linear(c, 0, 628, 0, 791, '#c9dbff52', '#dde6ffbf', '#e5ecff95')
  light(c, ellipse(813, 720, 386, 84), 2, rim, '#879bff')
  light(c, ellipse(801, 701, 295, 62), 2, rim, '#879bff')
  glow(c, 803, 684, 279, '#e7eaffb3', 96)
  fill(c, ellipse(801, 689, 220, 44), linear(c, 788, 644, 800, 733, '#f1f4ff', '#ffffff', '#fbfeff'))
  fill(
    c,
    'M755 643 L821 646 L896 663 L753 667 Z M850 645 L920 648 L964 654 L856 658Z',
    linear(c, 746, 648, 919, 657, '#2e345578', '#363c5310', '#23294c00'),
  )
}

function trader(c: Ctx, t: number) {
  const raised = ease(29.05, 30.72, t)
  const black = '#050617'
  const body = new Path2D(
    'M741 646 C745 550 767 575 780 449 Q796 337 771 332 C768 321 779 303 798 300 Q817 295 815 273 L835 277 Q824 303 839 307 C869 329 867 356 861 375 Q867 454 857 473 L851 477 C854 531 851 564 862 646 L844 646 C827 576 833 506 816 482 L776 583 Q764 622 764 646 Z',
  )
  const head = new Path2D(
    'M805 269 C806 256 822 243 832 246 Q851 251 845 268 C840 281 831 288 824 290 Q807 287 805 269Z',
  )
  glow(c, 819, 289, 83, '#eff4ff44')
  glow(c, 771, 475, 69, '#edf4ff37', 212)
  fill(c, body, linear(c, 780, 495, 862, 482, '#333747', '#10111f', '#070813', '#020311', '#0b0b17'))
  fill(c, head, linear(c, 811, 255, 836, 285, '#4e5484', '#121321', black))
  fill(
    c,
    'M806 267 C809 254 824 242 837 249 Q846 252 846 262 C839 252 819 267 814 277 Q806 276 806 267 M833 271 L838 268 L835 273 L831 275 Z',
    '#fff',
  )
  fill(
    c,
    'M828 301 Q833 317 847 329 Q859 341 864 357 C870 335 858 321 828 301Z',
    linear(c, 832, 299, 858, 340, '#b6c6ed', '#fcffff', '#fff'),
  )
  fill(
    c,
    'M783 362 Q790 407 775 499 C765 554 746 545 741 646 H757 Q759 598 778 557 C795 514 800 379 783 362Z',
    linear(c, 770, 363, 777, 615, '#949ec6', '#fff', '#fff'),
  )
  fill(
    c,
    'M816 482 Q825 511 829 569 L844 646 L855 646 Q844 604 842 564 Q839 523 816 482Z',
    linear(c, 827, 482, 844, 631, '#797f9c', '#fff', '#f7faff'),
  )
  // The unlit arm settles against the torso while the opposite elbow lifts.
  const rest = 1 - raised
  c.save()
  c.translate(849, 341)
  c.rotate(-rest * 0.129)
  fill(c, 'M6 3 C19 21 12 52 16 73 L13 105 Q11 135 2 127 L0 80 L-4 23Z', black)
  c.globalAlpha *= rest
  fill(c, 'M13 38 Q20 55 16 82 L12 69 Z M13 99 L10 126 L14 121 Z', '#fff')
  c.restore()
  const elbowX = 747 - rest * 18,
    elbowY = 299 + rest * 49
  const handX = 757 - rest * 23,
    handY = 219 + rest * 46
  const arm = new Path2D()
  arm.moveTo(795, 319)
  arm.quadraticCurveTo(765, 326 + rest * 38, elbowX, elbowY)
  stroke(c, arm, black, 37)
  const forearm = new Path2D()
  forearm.moveTo(elbowX, elbowY)
  forearm.quadraticCurveTo(elbowX - 5, elbowY - 33, handX, handY)
  stroke(c, forearm, linear(c, handX, handY, elbowX, elbowY, '#0b1031', '#13173b', '#0c0d1d'), 21)
  glow(c, handX, handY, 31, '#cfdeff77')
  c.save()
  c.translate(handX, handY)
  fill(c, 'M-10 10 C-18 -2 -2 -18 7 -11 Q15 -6 4 7 Z', '#141933')
  fill(c, 'M-11 10 C-17 -7 -1 -18 9 -10 Q-2 -9 -11 10 Z', 'white')
  c.restore()
  c.save()
  c.translate(elbowX, elbowY)
  fill(c, 'M-13 -23 Q-4 -22 -6 -13 Q-10 4 2 19 Q-18 12 -13 -23Z', 'white')
  c.restore()
  c.save()
  c.translate(787, 314 + rest * 7)
  c.rotate(-rest * 0.6)
  fill(c, 'M-23 -12 Q-12 -3 11 -13 Q24 -5 15 11 L-8 15 Q-26 5 -23 -12Z', '#fafcff')
  c.restore()
}

type Curve = [Point, Point, Point, Point]
const flight: Curve[] = [
  [
    [691, 650],
    [514, 413],
    [421, 187],
    [321, 303],
  ],
  [
    [321, 303],
    [267, 377],
    [344, 572],
    [564, 514],
  ],
  [
    [564, 514],
    [758, 478],
    [976, 355],
    [1142, 332],
  ],
  [
    [1142, 332],
    [1434, 275],
    [1254, 607],
    [904, 554],
  ],
  [
    [904, 554],
    [687, 522],
    [606, 362],
    [627, -44],
  ],
  [
    [627, -44],
    [659, -239],
    [769, -482],
    [718, -769],
  ],
]
function at(n: number): Point {
  const index = Math.min(flight.length - 1, Math.floor(n))
  const [a, b, c, d] = flight[index]
  const u = clamp(n - index),
    v = 1 - u
  const coord = (i: number) =>
    v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i]
  return [coord(0), coord(1)]
}
function line(start: number, end: number, delta = 0) {
  const path = new Path2D()
  for (let i = 0; i <= 80; i++) {
    const p = mix(start, end, i / 80)
    const [x, y] = at(p)
    path.lineTo(x, y + delta * Math.sin((i / 80) * Math.PI))
  }
  return path
}
function ribbon(c: Ctx, t: number, front: boolean) {
  const head = track(
    t,
    29.04,
    0,
    29.32,
    0.55,
    29.55,
    1.41,
    29.85,
    2.49,
    30.03,
    3.08,
    30.32,
    3.95,
    30.72,
    4.765,
    31.4,
    4.934,
    31.72,
    5.03,
    31.88,
    5.27,
  )
  const start = front ? 0 : 3.45
  const end = front ? Math.min(3.45, head) : head
  if (end <= start) return
  const color = front ? linear(c, 0, 320, 0, 668, '#fff', '#fff', '#eff4ffdf', '#dee1ff0a') : '#fafcff'
  if (front) {
    const hot = ease(29.42, 29.9, t) * (1 - ease(30.85, 31.3, t))
    const tip = Math.min(head, track(t, 29.39, 1.3, 29.95, 2.1, 30.65, 2.89, 31.32, 3.29))
    if (hot && tip > 1.3) {
      c.save()
      c.globalAlpha *= hot
      const [x, y] = at(tip - 0.22)
      glow(c, x, y, 242, '#ff822c55', 85)
      for (const d of [5, 10, 15]) {
        const u = tip - 0.53
        light(
          c,
          line(u, tip, d),
          1.38,
          linear(c, ...at(u), ...at(tip), '#ff944400', '#ffbf6d', '#ffd09500'),
          '#ff9e32',
        )
      }
      c.restore()
    }
  }
  for (let i = start; i < end; i += 0.5) {
    const stop = Math.min(i + 0.5, end)
    const weight = 1.7 + 6 * ease(0, 5, i)
    c.save()
    c.shadowColor = '#e0eaff94'
    c.shadowBlur = 10 * c.getTransform().a
    stroke(c, line(i, stop), color, weight)
    c.restore()
  }
  if (head === end) {
    const [x, y] = at(head)
    glow(c, x, y, 46, '#e1edff75')
    fill(c, ellipse(x, y, 4), '#fff')
  }
}
function stage(c: Ctx, t: number) {
  const enter = ease(28.15, 28.78, t)
  if (enter <= 0) return
  const zoom = track(
    t,
    28.13,
    0.38,
    28.52,
    0.45,
    29.08,
    0.49,
    29.55,
    0.83,
    30.01,
    0.955,
    30.72,
    1,
    31.38,
    1.06,
    31.72,
    1.42,
    32,
    1.7,
  )
  const x = track(t, 28.25, 759, 29.08, 769, 29.55, 790, 30.72, 801, 31.38, 816, 31.86, 840)
  const y = track(
    t,
    28.18,
    553,
    28.52,
    565,
    29.08,
    574,
    29.55,
    651,
    30.72,
    689,
    31.21,
    711,
    31.38,
    807,
    31.72,
    1296,
    31.92,
    2080,
  )
  const exit = ease(31.71, 32.22, t)
  c.save()
  c.globalAlpha = enter
  const blue = ease(28.85, 30.41, t)
  const px = 791 - track(t, 29, 390, 29.7, 260, 31.2, 130, 32, 6)
  c.globalAlpha *= 1 - exit
  glow(c, px, 298, zoom * 610, '#3e55fa9c', zoom * 932)
  c.globalAlpha *= blue
  c.fillStyle = linear(
    c,
    px - 508 * zoom,
    0,
    px + 530 * zoom,
    0,
    '#27359900',
    '#374ac8c9',
    '#485cff96',
    '#2b3fd578',
    '#26318e00',
  )
  c.fillRect(-500, -600, 2512, 2050)
  c.globalAlpha = enter * (1 - exit)
  c.translate(x, y)
  c.scale(zoom, zoom)
  c.translate(-801, -689)
  horizon(c, t)
  platform(c)
  ribbon(c, t, false)
  trader(c, t)
  ribbon(c, t, true)
  c.restore()
}
function paint(c: Ctx, t: number) {
  c.fillStyle = '#01010d'
  c.fillRect(-500, -600, 2512, 2050)
  nebula(c, t)
  stage(c, t)
  approach(c, t)
}
export const traderScene = { paint, start: 26.8, end: 32.22, still: 30.72 }
