import {
  ease,
  ellipse,
  fill,
  glow,
  linear,
  mix,
  radial,
  stroke,
  tau,
  track,
  trail,
  type Ctx,
  type Point,
} from './brush'

// Traced in the supplied mark's 440 × 480 bounds. The three clockwise
// contours overlap inside the joint so the finished shape has no seams.
const markParts = [
  {
    path: new Path2D(
      'M0.5 101 C0.5 70 41 59 56.5 86 L110.5 183.5 L133.5 201 V440.5 ' +
        'C133.5 462.6 115.6 480.5 93.5 480.5 H40.5 C18.4 480.5 0.5 462.6 0.5 440.5 Z',
    ),
    start: 6.28,
    end: 6.78,
    dx: -78,
    dy: 0,
  },
  {
    path: new Path2D(
      'M110.5 183.5 L282.5 12.5 Q295 0.5 311 0.5 H391.5 ' +
        'C412.5 0.5 429.5 17.5 429.5 38.5 V177 C429.5 193.6 416.1 207 399.5 207 H104 Z',
    ),
    start: 6.49,
    end: 6.99,
    dx: 65,
    dy: -45,
  },
  {
    path: new Path2D(
      'M118 193 L169.5 207 L421.5 352.5 C433 359 439.5 370 439.5 383 V440.5 ' +
        'C439.5 462.6 421.6 480.5 399.5 480.5 H326 C313 480.5 302 475 294 464 L133.5 245 L118 224 Z',
    ),
    start: 6.71,
    end: 7.215,
    dx: 65,
    dy: 45,
  },
]
const mark = new Path2D()
for (const part of markParts) mark.addPath(part.path)

function phoneMark(c: Ctx, t: number) {
  if (t <= markParts[0].start) return
  const alpha = c.globalAlpha
  const scale = 112 / 480
  c.save()
  c.scale(scale, scale)
  c.translate(-220, -240)
  c.fillStyle = linear(c, 0, 0, 440, 0, '#f7fcff', '#e6fbff', '#9cebff')
  if (t >= markParts[2].end) {
    c.fill(mark)
  } else {
    for (const { path, start, end, dx, dy } of markParts) {
      const progress = ease(start, end, t)
      if (!progress) continue
      c.save()
      c.globalAlpha = alpha * progress
      c.translate((dx * (1 - progress)) / scale, (dy * (1 - progress)) / scale)
      c.fill(path)
      c.restore()
    }
  }
  c.restore()
}

const graph = [
  [-9, 30, 40, 61],
  [11, 27, 43, 55],
  [6, 9, 66, 75],
  [-20, -13, 52, 61],
  [-8, 24, -4, 44],
  [22, 25, 12, 21],
  [12, 11, 22, 9],
  [27, 17, 30, 16],
  [0, 11, -4, 12],
  [-30, -32, -14, -17],
  [-58, -43, -54, -61],
  [-76, -59, -66, -60],
]
function display(c: Ctx, t: number) {
  const collapse = ease(6.03, 6.8, t),
    form = ease(6.16, 6.98, t)
  const alpha = 1 - ease(9.33, 9.64, t)
  c.save()
  c.translate(0, -7)
  c.globalAlpha = alpha
  const ring = ellipse(0, 0, 94)
  c.save()
  c.scale(0.64 + 0.36 * form, 0.64 + 0.36 * form)
  c.globalAlpha *= form
  fill(c, ring, linear(c, 0, -95, 0, 95, '#262e8122', '#5a70d080', '#253b8a22'))
  stroke(c, ring, linear(c, 0, -85, 0, 95, '#b1efff', '#8edaff', '#9decff33'), 4)
  stroke(c, ring, '#89dfff30', 12)
  glow(c, 0, 0, 152, '#83c9ff52')
  c.restore()
  if (collapse < 1) {
    c.save()
    c.globalAlpha *= 1 - ease(6.51, 6.79, t)
    c.scale(1 - collapse * 0.81, 1 - collapse * 0.71)
    for (const [i, levels] of graph.entries()) {
      const x = (i - 5.5) * 17.6
      const y = track(t, 5.1, levels[0], 5.5, levels[1], 5.98, levels[2], 6.57, levels[3])
      const h = 15 + 14 * (1 + Math.sin(i * 7.13 + t * 5.3))
      const wick = 12 + Math.sin(t * 7 + i) * 6
      glow(c, x, y, 24, '#e6f4ff80', h * 1.56)
      c.fillStyle = '#fafdff'
      c.fillRect(x - 1, y - h * 0.5 - wick, 2, h + wick * 2)
      const body = new Path2D()
      body.roundRect(x - 4.2, y - h * 0.5, 8.4, h, 3.8)
      fill(c, body, 'white')
    }
    c.restore()
  }
  phoneMark(c, t)
  c.restore()
}

function phone(c: Ctx, t: number, y: number) {
  if (t < 3.79 || t > 9.69) return
  const spin = track(t, 5.03, 0, 5.18, 0.125, 5.51, 0.935, 5.76, 1)
  const shrink = track(t, 9.17, 1, 9.48, 0.524, 9.62, 0.091, 9.68, 0.009)
  const h = track(t, 3.79, 4, 3.95, 14, 4.4, 249, 5.02, 405, 5.2, 462, 5.75, 444) * shrink
  const w = Math.max(20, 244 * spin) * shrink
  const edge = 6 * (1 - spin) * shrink
  const slant = track(t, 5.02, 0, 5.18, 11, 5.55, 3, 5.8, 0) * shrink
  c.save()
  c.translate(750, y)
  if (spin < 0.015) {
    const line = new Path2D()
    line.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 4, 9))
    stroke(c, line, '#d1ecff24', 9)
    fill(c, line, '#fff')
    c.restore()
    return
  }
  c.scale(shrink, shrink)
  const a = w / (2 * shrink),
    b = h / (2 * shrink),
    r = Math.min(a * 0.32, 31)
  const screen = new Path2D()
  screen.moveTo(-a + r, -b - slant)
  screen.lineTo(a - r, -b + slant * (1 - r / a))
  screen.quadraticCurveTo(a, -b + slant, a, -b + slant + r)
  screen.lineTo(a, b - slant - r)
  screen.quadraticCurveTo(a, b - slant, a - r, b - slant)
  screen.lineTo(-a + r, b + slant * (1 - r / a))
  screen.quadraticCurveTo(-a, b + slant, -a, b + slant - r)
  screen.lineTo(-a, -b - slant + r)
  screen.quadraticCurveTo(-a, -b - slant, -a + r, -b - slant)
  screen.closePath()
  stroke(c, screen, '#edfbff17', 16)
  if (edge > 0) {
    c.save()
    c.translate(-edge * 0.6, 0)
    fill(c, screen, linear(c, 0, -b, 0, b, '#273272', '#fff', '#9296fa', '#fff'))
    c.restore()
  }
  fill(c, screen, linear(c, -51, -183, 42, 211, '#171c55', '#222d78', '#7385ea', '#c1cbfb', '#fcfeff'))
  c.save()
  c.clip(screen)
  glow(c, 75, -68, 182, '#536fff78')
  c.scale(spin, 1)
  display(c, t)
  c.globalAlpha = Math.max(1 - ease(5.073, 5.18, t), ease(9.18, 9.71, t))
  c.fillStyle = '#e7f7ff'
  c.fillRect(-143, -270, 286, 540)
  c.restore()
  stroke(c, screen, '#b7d7ff5a', 7)
  stroke(c, screen, linear(c, 0, -b, 0, b, '#f5faff', '#d6e7ff', '#ffffff'), 3.3)
  c.restore()
}

// Paired cubic outlines retain the thumb and wrist silhouette as the grasp opens.
function pose(a: string, b: string) {
  const numbers = /-?[0-9.]+/g
  const start = a.match(numbers)!.map(Number),
    end = b.match(numbers)!.map(Number)
  const parts = a.split(numbers)
  return (u: number) =>
    new Path2D(parts.reduce((out, s, i) => (i ? out + mix(start[i - 1], end[i - 1], u) + s : s), ''))
}
const palm = pose(
  'M648 538 Q653 490 708 451 L783 387 Q819 360 852 349 L915 345 C940 384 913 466 900 496 C938 600 948 592 1010 658 L1260 921 L994 960 C887 742 767 666 708 616 Q661 581 648 538 Z',
  'M650 686 Q670 699 702 689 L786 622 Q822 593 863 634 L885 554 C954 535 937 685 931 737 C934 775 948 809 960 879 L992 1072 L765 1088 C756 884 704 794 680 753 Q660 716 650 686 Z',
)
const thumb = pose(
  'M898 419 C876 399 847 364 843 323 Q837 278 856 281 C871 279 874 305 897 324 Q939 363 922 413 L901 464 Z',
  'M884 664 C883 622 852 554 874 511 Q887 483 900 507 C906 518 912 543 923 560 Q938 581 929 650 L900 705 Z',
)

// Each row contains the knuckle, bend, fingertip and two stroke diameters.
// The far joints stay behind the display, the three curled tips pass over its edge.
const fingers = [
  [[782, 393, 658, 320, 600, 280], [824, 632, 776, 509, 743, 419], 49, 36],
  [[728, 451, 603, 346, 644, 354], [768, 657, 679, 509, 717, 501], 48, 41],
  [[691, 505, 584, 419, 634, 429], [717, 689, 646, 572, 692, 561], 41, 35],
  [[663, 557, 610, 495, 665, 501], [692, 732, 649, 657, 687, 642], 36, 30],
] as const

function grasp(c: Ctx, t: number, front: boolean) {
  const open = 1 - ease(4.64, 5.42, t)
  const release = ease(9.16, 9.69, t)
  const flex = track(t, 9.7, 0, 10.09, 1, 10.67, 0.38, 11.89, 0, 12.45, 0.17)
  const dark = '#040410'
  if (!front) fill(c, palm(release), linear(c, 750, 457, 852, 835, '#050511', '#04040e', '#050516'))
  for (const [i, [held, pointed, width, tipWidth]] of fingers.entries()) {
    const [x, y, bx, by, tx, ty] = held.map((value, j) => mix(value, pointed[j], release))
    const tipX = mix(tx, i < 2 ? x - 192 : x - 147, open) + flex * (i === 0 ? 22 : 8)
    const tipY = mix(ty, i < 2 ? y - 155 : y - 118, open) - flex * 5
    const jointX = mix(bx, (x + tipX) * 0.5, open) + flex * 13
    const jointY = mix(by, (y + tipY) * 0.5, open)
    if (!front) {
      const stem = new Path2D()
      stem.moveTo(x, y)
      stem.quadraticCurveTo(mix(x, jointX, 0.48), mix(y, jointY, 0.5) + 4, jointX, jointY)
      stroke(c, stem, dark, width)
    }
    const behind = i === 0 || t < 5.1
    if (behind === front) continue
    const tip = new Path2D()
    tip.moveTo(jointX, jointY)
    tip.quadraticCurveTo(mix(jointX, tipX, 0.5), mix(jointY, tipY, 0.5) - 4, tipX, tipY)
    const highlight = i === 0 ? '#4b5cfb' : '#434cc7'
    const gradient = radial(c, tipX, tipY, i ? 57 : 81, highlight, '#222971', dark)
    stroke(c, tip, dark, tipWidth)
    c.save()
    c.globalAlpha = (1 - open) * (i === 0 ? 0.72 + 0.28 * release : 1 - release)
    stroke(c, tip, gradient, tipWidth)
    c.restore()
  }
  const thumbInFront = t >= 5.1
  if (front === thumbInFront)
    fill(c, thumb(release), radial(c, 837, 343, 85, '#3541af', '#161b55', '#050510'))
}

function spark(c: Ctx, t: number) {
  if (t < 9.49) return
  const f = track(
    t,
    9.59,
    0,
    9.74,
    0.023,
    10.09,
    0.071,
    10.67,
    0.34,
    11.2,
    0.62,
    11.86,
    0.78,
    12.25,
    0.86,
    12.45,
    1.1,
    12.76,
    1.26,
    13.04,
    1.68,
  )
  const orbit = (v: number): Point => [
    753 + 103 * Math.cos(tau * v) * ease(0, 0.18, v),
    417 -
      61 * Math.sin(tau * v) * ease(0.06, 0.26, v) -
      19 * ease(0.65, 1.2, v) +
      235 * ease(1.1, 1.68, v),
  ]
  const [x, y] = orbit(f)
  c.save()
  c.globalAlpha = ease(9.49, 9.67, t)
  glow(c, x, y, 48, '#fff9edaa')
  fill(c, ellipse(x, y, track(t, 9.5, 13, 9.75, 9, 10.2, 5.5, 12, 7)), 'white')
  trail(c, orbit, Math.max(0, f - 0.235), f, 12)
  c.restore()
}

export function drawHand(c: Ctx, t: number, idle: number, rise: number) {
  const sway = Math.sin(idle * 1.25) * 11
  const center =
    track(t, 3.8, 415, 4.7, 413, 5.5, 421, 6.52, 443, 8, 392, 8.45, 397, 9, 413, 9.5, 421) + sway
  const handX = track(t, 3.72, 318, 4.4, 222, 4.98, 115, 5.2, 64, 5.77, 0)
  const handY =
    track(t, 3.72, 512, 4.38, 255, 4.99, 119, 5.52, 27, 5.9, 36, 6.52, 47, 8, 0, 9, 17, 9.69, 0) + sway
  c.save()
  c.translate(0, -rise)
  function layer(front: boolean) {
    c.save()
    c.translate(handX, handY)
    grasp(c, t, front)
    c.restore()
  }
  layer(false)
  phone(c, t, center)
  layer(true)
  spark(c, t)
  c.restore()
}
