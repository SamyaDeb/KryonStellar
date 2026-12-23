import { ease, track } from './art/brush'
import { fireworks } from './art/fireworks'
import { useArtwork } from './art/useArtwork'
import { CTA, reduce, useScene, vars } from './common'

// Positions and sizes in the original 1512 × 850 composition.
const cards = [
  {
    x: 129,
    y: 250,
    width: 145,
    height: 205,
    tilt: 4,
    icon: '◇',
    text: 'My limit order filled in three parts. I only had to sign once. That’s the bit I noticed right away.',
  },
  {
    x: 324,
    y: 65,
    width: 240,
    height: 151,
    tilt: -5,
    icon: '⌃',
    text: 'I’m used to trading on an order book. What stood out on Kryon was being able to check the fill on Stellar afterwards.',
  },
  {
    x: 643,
    y: 118,
    width: 122,
    height: 200,
    tilt: 0,
    icon: '◔',
    text: 'I can see my PnL and how much margin I have left without switching tabs.',
  },
  {
    x: 885,
    y: 59,
    width: 129,
    height: 179,
    tilt: 0,
    icon: '│',
    text: 'The best part for me? I sign the order right in my Stellar wallet.',
  },
  {
    x: 1080,
    y: 43,
    width: 245,
    height: 153,
    tilt: 12,
    icon: 'Ω',
    text: 'I keep my trading account in USDC. Having margin and PnL in the same currency makes it much easier to size my next trade.',
  },
  {
    x: 1414,
    y: 250,
    width: 115,
    height: 159,
    tilt: -10,
    icon: '□',
    text: 'Reduce-only is handy when I’m scaling out of a long.',
  },
]

function Sky() {
  return (
    <>
      <svg
        className="specks"
        viewBox="0 0 1512 850"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {Array.from({ length: 480 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 873.61 + 83 * Math.sin(i * 97) + 100) % 1512}
            cy={(i * 339.37 + Math.cos(31 * i) * 70 + 90) % 850}
            r={i % 8 ? 0.95 : 1.65}
            opacity={0.26 + (i % 11) / 15}
          />
        ))}
      </svg>
      <svg className="crowd" viewBox="0 0 1512 850" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="far-light" cx="71%" cy="23%" r="82%">
            <stop stopColor="#3e4bdb" />
            <stop offset=".42" stopColor="#212979" />
            <stop offset="1" stopColor="#030416" />
          </radialGradient>
          <radialGradient id="near-light" cx="29%" cy="18%" r="85%">
            <stop stopColor="#29349a" />
            <stop offset=".55" stopColor="#191d5c" />
            <stop offset="1" stopColor="#030417" />
          </radialGradient>
          <radialGradient id="shoulder" cx="84%" cy="54%" r="43%">
            <stop stopColor="#fa9966" />
            <stop offset=".29" stopColor="#b17983" />
            <stop offset=".66" stopColor="#353b9c" />
            <stop offset="1" stopColor="#373ea5" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ember" x1="0%" x2="100%">
            <stop stopColor="#ff9f63" />
            <stop offset=".23" stopColor="white" />
            <stop offset=".62" stopColor="white" stopOpacity=".5" />
            <stop offset=".83" stopColor="#ffb48b" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff" stopOpacity=".08" />
          </linearGradient>
          <linearGradient id="high-light" x2="1" y2="0">
            <stop stopColor="#ff9f63" />
            <stop offset=".32" stopColor="white" />
            <stop offset=".86" stopColor="white" stopOpacity=".46" />
            <stop offset="1" stopColor="#fff" stopOpacity=".08" />
          </linearGradient>
          <path
            id="long-arc"
            pathLength="1"
            d="M1475 940 C1450 580 1410 315 1040 570 S592 891 300 725 S195 535 -55 469"
          />
          <path id="high-arc" pathLength="1" d="M-50 82 C286 80 485 650 674 638 Q746 637 756 136" />
          <path
            id="front-figure"
            d="M742 920 L940 767 Q1030 701 1038 625 L1052 432 C956 449 935 416 967 332 C1000 225 1053 148 1159 166 C1267 184 1270 272 1243 370 C1208 498 1274 549 1413 570 L1680 608 L1680 920Z"
          />
        </defs>
        <g fill="url(#far-light)">
          <path
            className="far"
            d="M-240 900 V681 C-135 615 155 673 222 589 C244 561 181 490 260 472 C332 450 371 601 299 577 C277 714 416 652 458 870Z"
          />
          <path
            className="middle"
            d="M586 884 C581 824 524 820 564 755 C595 687 610 715 626 693 C638 680 622 638 648 641 C665 642 684 690 659 682 C650 719 712 694 690 771 Q673 822 739 812 Q742 840 674 816 L684 884Z"
          />
        </g>
        {['long-arc', 'high-arc'].map((id) => (
          <g
            key={id}
            className={id}
            stroke={id === 'high-arc' ? 'url(#high-light)' : 'url(#ember)'}
            fill="none"
            strokeLinecap="round"
          >
            <use href={'#' + id} strokeWidth="15" opacity=".09" />
            <use href={'#' + id} strokeWidth={id === 'high-arc' ? 4.5 : 3} />
            <use href={'#' + id} className="comet" stroke="#ffae76" strokeWidth="4" />
          </g>
        ))}
        <g className="near">
          <use href="#front-figure" fill="url(#near-light)" />
          <use href="#front-figure" fill="url(#shoulder)" />
        </g>
      </svg>
    </>
  )
}

function TraderReviews() {
  return (
    <div className="reviews">
      <div className="review-sky" />
      <Sky />
      <div className="flare" aria-hidden="true" />
      <div className="review-cards" role="group" aria-label="Illustrative trader reviews">
        {cards.map(({ x, y, width, height, tilt, icon, text }) => (
          <article
            key={icon}
            style={vars({
              left: x + 'em',
              top: y + 'em',
              width: width + 'em',
              minHeight: height + 'em',
              rotate: tilt + 'deg',
            })}
          >
            <i aria-hidden="true">{icon}</i>
            <p>{text}</p>
            <div>
              <small>Example review</small>
              <span aria-hidden="true">★★★★★</span>
            </div>
          </article>
        ))}
      </div>
      <div className="review-heading">
        <h2>
          Built for traders
          <br />
          on Stellar
        </h2>
        <p>Your wallet signs the order. Stellar records every fill.</p>
      </div>
    </div>
  )
}

export function Footer() {
  const art = useArtwork(fireworks)
  const scene = useScene((progress, el) => {
    const still = reduce.matches
    const p = still ? 0.44 : progress
    const set = (key: string, value: number) => el.style.setProperty('--' + key, String(value))
    set('arrival', ease(0, 0.115, p))
    set('pan', ease(0.08, 0.57, p))
    set('rise', ease(0.085, 0.38, p))
    set('sky', ease(0.16, 0.31, p))
    set('cards', ease(0.16, 0.375, p))
    set('lower', ease(0.055, 0.32, p))
    set('upper', ease(0.165, 0.355, p))
    set('lower-spark', ease(0.23, 0.5, p))
    set('upper-spark', ease(0.41, 0.66, p))
    set('flare', track(p, 0.21, 0, 0.275, 1, 0.44, 0.3, 0.625, 1))
    set('launch', ease(0.61, 0.715, p))
    set('burst', still ? 1 : ease(0.65, 0.718, p))
    set('ready', still ? 1 : ease(0.71, 0.75, p))
    set('dive', still ? 1 : ease(0.733, 0.78, p))
    set('footer-cta', still ? 1 : ease(0.855, 0.93, p))
    el.toggleAttribute('data-finished', still || p > 0.855)
    art.seek(p)
  }, 44)

  return (
    <footer id="reviews" className="traders" ref={scene}>
      <div className="pin">
        <TraderReviews />
        <div className="tunnel">
          <canvas aria-hidden="true" ref={art.canvas} />
          <div className="final-message">
            <h2>
              <span>Ready</span> <span>to trade?</span>
            </h2>
            <CTA secondary>Launch App</CTA>
          </div>
        </div>
      </div>
      <div id="footer" aria-hidden="true" />
    </footer>
  )
}
