import {
  ease,
  ellipse,
  fill,
  glow,
  light,
  linear,
  mix,
  stroke,
  track,
  type Ctx,
  type Point,
} from './brush'
import { addGrain } from './grain'

// Coordinates follow the brightest bends in the light at 27.5 seconds.
const stars: Point[] = [
  [98, 76],
  [42, 507],
  [215, 693],
  [448, 596],
  [505, 309],
  [506, 494],
  [626, 865],
  [648, 742],
  [801, 302],
  [1194, 236],
  [1218, 313],
  [1267, 32],
  [1498, 632],
]

function cloud(c: Ctx, x: number, y: number, w: number, h: number, angle: number, color: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  glow(c, 0, 0, w, color, h)
  c.restore()
}

// A narrow highlight inside a wider pool of colored light. Fade each end
// along the direction of the curve to keep the arcs from looking like wires.
function arc(
  c: Ctx,
  d: string,
  from: Point,
  to: Point,
  color: string,
  core: string,
  width: number,
  intensity = 1,
) {
  const path = new Path2D(d)
  const edge = linear(c, ...from, ...to, color + '00', color + 'b0', core, color + 'ac', color + '00')
  const halo = linear(c, ...from, ...to, color + '00', color + 'aa', color, color + 'a8', color + '00')
  const alpha = c.globalAlpha
  for (const [scale, opacity] of [
    [11, 0.024],
    [6, 0.052],
    [3, 0.11],
    [1.75, 0.19],
  ]) {
    c.globalAlpha = alpha * intensity * opacity
    stroke(c, path, halo, width * scale)
  }
  c.globalAlpha = alpha * intensity
  stroke(c, path, edge, width)
  c.globalAlpha = alpha
}

function blueLight(c: Ctx, t: number) {
  const bend = track(t, 26.8, 5, 27.3, 9, 27.52, 17, 27.95, 51, 28.12, 59, 28.52, 44)
  const pulse = 1 - ease(27.5, 28.05, t)
  const drift = Math.sin((t - 27) * 4)
  const center = 310 + bend
  // Light folds down from the bright center before the push into the chart.
  glow(c, 663, 336, 394, '#1e32be38', 265)
  cloud(c, 678, 332, 248, 151, -0.34, '#5160ff5b')
  cloud(c, 616 + drift * 9, 365, 136, 122, -0.45, '#492bff94')
  cloud(c, 625, 369, 100, 81, -0.49, '#f4a6fc39')
  cloud(c, 696, 346, 149, 98, -0.55, '#d6c4ff96')
  cloud(c, 714, 401, 140, 33, 1.45, '#5bdeff72')
  cloud(c, 769, 305, 113, 14, -0.45, '#5aeaff66')
  cloud(c, 627, center - 7, 98, 24, 0.28, '#84cfff36')
  cloud(c, 647, center - 2, 56, 19, 0, '#a2ffff72')
  const alpha = c.globalAlpha
  c.globalAlpha *= pulse
  glow(c, 630, 367, 151, '#c4aaff48', 113)
  c.globalAlpha = alpha
  arc(c, 'M832 269 C649 318 714 408 729 553', [832, 269], [729, 553], '#52bafd', '#affaff', 4, 0.17)
  arc(
    c,
    `M578 299 C615 306 610 ${center} 646 ${center} S686 ${297 + bend * 0.15} 755 ${320 + bend * 0.25} Q793 347 825 339`,
    [578, 299],
    [788, 335],
    '#58c3ff',
    '#eeffff',
    2.6,
    0.88,
  )
  arc(c, 'M658 265 Q687 277 704 257', [658, 265], [704, 257], '#3047ff', '#61deff', 2.3, 0.86)
  glow(c, 681, 269, 43, '#175bff7f', 19)
  const x = 530 + 4 * drift
  cloud(c, 539, 392, 104, 35, 1.45, '#255bffae')
  arc(
    c,
    `M550 320 C${x - 8} 359 ${x} 370 541 405 Q552 442 540 470`,
    [550, 320],
    [540, 470],
    '#258eff',
    '#bcfaff',
    2.35,
  )
  const curl = 396 + 5 * drift
  cloud(c, 393, 291, 87, 41, 1.53, '#006dff9e')
  cloud(c, curl, 290, 38, 9, 1.5, '#20b5ffae')
  arc(c, `M378 242 Q${curl + 17} 290 379 342`, [378, 242], [379, 342], '#0076ff', '#98fbff', 2.7)
  arc(c, 'M474 198 C393 271 452 400 351 452', [474, 198], [351, 452], '#1737fb', '#178eff', 3.2, 0.34)
  cloud(c, 425, 314, 145, 29, -1.25, '#153ed67c')
  cloud(c, 412, 0, 360, 108, -0.16, '#2e6ae949')
  arc(c, 'M391 106 Q458 43 529 56', [391, 106], [529, 56], '#2513f9', '#5268ff', 2, 0.42)
}

function lowerLight(c: Ctx, t: number) {
  c.save()
  const curl = ease(27.36, 28.08, t)
  const flicker = 1 - ease(27.49, 27.94, t)
  glow(c, 92, 636, 407, '#001bad29')
  glow(c, -9, 823, 114, '#0026bf91', 268)
  glow(c, 401, 674, 327, '#1311a761')
  cloud(c, 215, 716, 204, 75, 0.28, '#1232b138')
  cloud(c, 441, 634, 134, 26, 1.41, '#384fff32')
  cloud(c, 392, 763, 108, 49, -0.84, '#1a16af44')
  cloud(c, 544, 653, 109, 29, -0.8, '#142eb957')
  cloud(c, 472, 550, 136, 70, -0.96, '#231fbf52')
  cloud(c, 723, 756, 143, 42, 1.42, '#539daf54')
  cloud(c, 654, 787, 155, 68, 0.32, '#5447c738')
  cloud(c, 132, 524, 99, 36, -0.65, '#1947cd6c')
  arc(c, 'M73 508 Q126 514 151 541', [73, 508], [151, 541], '#2018f4', '#0ad0ff', 2.7, 0.44)
  arc(c, 'M427 681 Q404 449 536 499', [427, 681], [536, 499], '#193ec6', '#459bff', 3.3, 0.23)
  const alpha = c.globalAlpha
  c.globalAlpha *= 0.18 + 0.82 * flicker
  cloud(c, 298, 641, 128, 90, 0.41, '#0640ff96')
  cloud(c, 291, 638, 56, 21, 0.41, '#1cceffae')
  const endY = 672 - 21 * curl
  arc(
    c,
    `M254 ${641 + 9 * curl} C309 ${600 + 39 * curl} 304 ${endY} 378 ${endY}`,
    [254, 641],
    [378, endY],
    '#0056ff',
    '#6afaff',
    4,
  )
  c.globalAlpha = alpha
  const tip = 596 - 24 * curl
  const y = 543 + 29 * curl
  const endX = 584 - 61 * curl
  const flare = ease(27.38, 28, t) * (1 - ease(28, 28.23, t))
  c.globalAlpha *= 1 - ease(27.98, 28.29, t)
  cloud(c, 546, 605, 111, 86, 0.3, '#0034ff76')
  const brightness = c.globalAlpha
  c.globalAlpha *= 1 - flare
  arc(
    c,
    `M491 581 Q516 652 ${tip - 9} 632 Q${tip} 630 ${tip - 4} 615`,
    [491, 581],
    [tip + 20, 629],
    '#1512fc',
    '#2abaff',
    2.5,
  )
  arc(
    c,
    `M${tip - 6} 637 Q${tip} 605 ${endX} ${y}`,
    [tip - 6, 637],
    [endX, y],
    '#312aff',
    '#0c79ff',
    2.4,
    0.72,
  )
  c.globalAlpha = brightness * flare
  cloud(c, 548, 603, 64, 34, 0.85, '#18ceffe5')
  arc(c, 'M511 566 Q519 617 576 630 Q559 593 533 555', [511, 566], [576, 630], '#0665ff', '#41eaff', 6)
  c.restore()
}

function violetLight(c: Ctx, t: number) {
  const pulse = Math.sin((t - 26.8) * 4)
  const tip = 933 + 7 * pulse
  glow(c, 888, 429, 238, '#5322df44', 178)
  cloud(c, 844, 400, 123, 75, 0.47, '#2825ff4b')
  cloud(c, 918, 445, 126, 67, 1.13, '#8236ec6e')
  cloud(c, 923, 463, 48, 13, -1, '#ed40fe9a')
  arc(
    c,
    `M888 345 C911 413 ${tip} 403 ${tip} 438 Q${tip} 466 899 504`,
    [888, 345],
    [899, 504],
    '#9230ff',
    '#ffd2ff',
    2.6,
  )
  cloud(c, 1511, 269, 149, 70, -0.95, '#0354fb4a')
  cloud(c, 1040, 744, 258, 171, 0.89, '#92209a42')
  cloud(c, 1023, 752, 177, 110, -0.9, '#d498ff54')
  cloud(c, 1076, 776, 132, 62, 0.82, '#9183db38')
  cloud(c, 1025, 684, 90, 65, -0.78, '#b832f69e')
  cloud(c, 1018 + 5 * pulse, 685, 53, 23, -0.96, '#ff89ff95')
  cloud(c, 1026 + 5 * pulse, 678, 24, 16, -0.65, '#ffe6ff86')
  cloud(c, 1002, 718, 35, 14, -0.44, '#df70ff5c')
  cloud(c, 1009, 800, 48, 31, 0.48, '#c44ffd52')
  arc(
    c,
    'M962 746 Q1010 728 1018 695 T1058 651',
    [962, 746],
    [1058, 651],
    '#ac47ff',
    '#ffa4ff',
    4,
    0.27,
  )
  glow(c, 1384, 813, 244, '#a02d9e5b', 211)
  cloud(c, 1382, 775, 155, 87, -0.33, '#cd9cff60')
  cloud(c, 1366, 775, 89, 31, -0.54, '#ed85ff86')
  cloud(c, 1357, 780, 41, 12, -0.36, '#ffd7ff83')
  cloud(c, 1398, 730, 103, 31, -1.74, '#c83ade58')
  cloud(c, 1436, 820, 44, 20, -0.8, '#ed78ff9a')
  cloud(c, 1491, 849, 117, 63, -0.68, '#ff9ae779')
  const alpha = c.globalAlpha
  c.globalAlpha *= 1 - ease(27.24, 28.16, t)
  cloud(c, 1372, 657, 66, 48, 0.4, '#c511f399')
  cloud(c, 1287, 683, 61, 19, -0.64, '#ca25fbc4')
  arc(c, 'M1261 706 Q1297 677 1305 666', [1261, 706], [1305, 666], '#bd08f6', '#ff6aff', 5, 0.5)
  arc(c, 'M1327 659 Q1371 634 1383 676', [1327, 659], [1383, 676], '#bd08f6', '#ff6aff', 4, 0.47)
  c.globalAlpha = alpha
}

// A moving, scalloped edge uncovers the upper clouds after the lower lights.
function reveal(c: Ctx, t: number) {
  if (t >= 27.41) return
  const height = track(t, 26.8, 434, 27.03, 279, 27.26, 30, 27.41, -227)
  const edge = new Path2D()
  edge.moveTo(-140, -600)
  for (let x = -140; x <= 1650; x += 1.5) {
    const ridge = 135 * Math.exp(-(((x - 706) / 163) ** 2))
    const wave =
      31 * Math.sin(x * 0.015 + t * 2) + 12 * Math.sin(x * 0.043 - t * 4) + 6 * Math.cos(x * 0.11 + t)
    const detail = 4 * Math.sin(x * 0.31 + t) + 2 * Math.cos(x * 0.63 - t) + 1.5 * Math.sin(x * 1.72)
    edge.lineTo(x, height + ridge + wave + detail)
  }
  edge.lineTo(1650, -600)
  edge.closePath()
  c.save()
  c.globalAlpha = 1
  c.shadowColor = '#01010d'
  c.shadowBlur = 26 * c.getTransform().a
  fill(c, edge, '#01010d')
  c.restore()
}

export function nebula(c: Ctx, t: number) {
  const fade = 1 - ease(28.18, 28.94, t)
  if (!fade) return
  const zoom = track(t, 26.8, 0.98, 27.96, 1, 28.24, 1.23, 28.55, 2.46, 29, 4)
  c.save()
  c.translate(756, 425)
  c.scale(zoom, zoom)
  c.translate(-756, -425)
  c.globalAlpha = fade * 0.84
  c.globalCompositeOperation = 'lighter'
  blueLight(c, t)
  violetLight(c, t)
  lowerLight(c, t)
  c.globalCompositeOperation = 'source-over'
  reveal(c, t)
  addGrain(c, 0.26 * fade)
  for (const [i, [x, sy]] of stars.entries()) {
    const twinkle = 0.74 + 0.23 * Math.cos(i * 3.4 + (t - 26.8) * 2)
    const y = sy - (t - 27.5) * (42 + (i % 5))
    c.globalAlpha = fade * twinkle
    glow(c, x, y, 38, '#2010db58')
    glow(c, x, y, 14, '#5848fcca')
    fill(c, ellipse(x, y, 2.45 * twinkle), '#b7b0ff')
  }
  c.restore()
}

export function approach(c: Ctx, t: number) {
  if (t < 28.1 || t > 29.2) return
  const cut = ease(28.38, 29.18, t)
  c.save()
  c.globalAlpha = ease(28.12, 28.5, t) * (1 - ease(29, 29.2, t))
  const path = new Path2D('M872 571 C1318 667 765 718 932 778 C1069 817 1442 716 1622 543')
  const gradient = linear(c, 865, 565, 1160, 792, '#fff9ec', '#ffd4ac', '#ff8346')
  c.setLineDash([1310 * (1 - cut), 1500])
  glow(c, mix(1264, 933, cut), mix(760, 588, cut), 244, '#ff531d57', 124)
  light(c, path, 9, gradient, '#ff773e')
  c.restore()
}
