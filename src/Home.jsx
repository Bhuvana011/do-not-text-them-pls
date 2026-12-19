import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import Scene3D from './Scene3d'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

const CONFETTI_COLORS = ['#f472b6', '#60a5fa', '#f87171', '#4ade80', '#facc15']

const OUTER_DECOS = [
  { src: longCrossPng,  cls: 'h-deco-1' },
  { src: loopySwirlPng, cls: 'h-deco-2' },
  { src: starPng,       cls: 'h-deco-3' },
  { src: longCrossPng,  cls: 'h-deco-4' },
  { src: loopySwirlPng, cls: 'h-deco-5' },
  { src: otherStarPng,  cls: 'h-deco-6' },
  { src: longCrossPng,  cls: 'h-deco-7' },
  { src: longCrossPng,  cls: 'h-deco-8' },
  { src: starPng,       cls: 'h-deco-9' },  // new 2D star upper-right
  { src: longCrossPng,  cls: 'h-deco-10' }, // new 2D cross mid-right
  { src: starPng,       cls: 'h-deco-11' },
  { src: loopySwirlPng, cls: 'h-deco-12' },
  { src: otherStarPng,  cls: 'h-deco-13' },
  { src: longCrossPng,  cls: 'h-deco-14' },
]

function getComparisonSlides(totalHours) {
  const hrs = Math.max(1, totalHours)
  const days = Math.floor(hrs / 24)
  const times = (n) => `${n} ${n === 1 ? 'time' : 'times'}`
    // Tier 0: Fresh start (0 days, 0 hours)
  if (totalHours === 0) {
    return [
      ['putting your phone face down', 'taking one deep breath'],
      ['locking in from square one', 'surviving the first hour'],
      ['making a cup of tea', '0 embarrassing double texts'],
    ]
  }
  // Tier 1: Under 24 hours
  if (hrs < 24) {
    const shrek = Math.max(1, Math.round(hrs / 1.5))
    const allTooWell = Math.round(hrs * 6)
    const cookies = Math.round(hrs * 2)
    const animeEps = Math.round(hrs * 2.5)
    const heartbeats = Math.round(hrs * 4500)

    return [
      [`watching shrek ${times(shrek)} in a row`, `listening to all too well ${times(allTooWell)}`],
      [`baking ${cookies} batches of cookies`, `watching ${animeEps} episodes of anime`],
      [`${heartbeats} peaceful heartbeats`, `0 embarrassing double texts`],
    ]
  }

  // Tier 2: 1–6 days
  if (hrs < 168) {
    const tokyo = Math.max(1, Math.round(hrs / 14))
    const lotr = Math.max(1, Math.round(hrs / 11.5))
    const sitcoms = Math.max(1, Math.round(hrs / 9))
    const roadTrips = Math.max(1, Math.round(hrs / 45))

    return [
      [`flying to tokyo ${times(tokyo)}`, `watching lord of the rings ${times(lotr)}`],
      [`binging ${sitcoms} seasons of a sitcom`, `driving cross-country ${times(roadTrips)}`],
      [`${hrs} hours of protecting your peace`, `staying completely unbothered`],
    ]
  }

  // Tier 3: 7–29 days
  if (hrs < 720) {
    const simpsonsPct = Math.min(100, Math.round((hrs / 280) * 100))
    const atlantic = Math.max(1, Math.round(hrs / 336))
    const books = Math.max(1, Math.round(hrs / 10))
    const moonPct = Math.min(100, Math.round((hrs / 708) * 100))

    return [
      [`${simpsonsPct} percent of all the simpsons`, `sailing the atlantic ${times(atlantic)}`],
      [`reading ${books} whole books`, `${moonPct} percent of a full moon cycle`],
      [`${days} days of main character energy`, `building a whole new personality`],
    ]
  }

  // Tier 4: 30+ days (legendary)
  const orbits = Math.round(hrs / 1.53)
  const simpsonsRuns = Math.max(1, Math.round(hrs / 280))
  const moons = Math.max(1, Math.round(hrs / 708))
  const shows = Math.max(1, Math.round(hrs / 60))

  return [
    [`orbiting earth ${times(orbits)} on the iss`, `watching all the simpsons ${times(simpsonsRuns)}`],
    [`${moons} full moon ${moons === 1 ? 'cycle' : 'cycles'}`, `finishing ${shows} entire tv series`],
    [`${days} days locked in`, `officially forgetting their voice`],
  ]
}
export default function Home() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('bro')
  const [lastTextedAt, setLastTextedAt] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [toast, setToast] = useState('')
  const [showSticky, setShowSticky] = useState(false)
  const [confetti, setConfetti] = useState([])
  const [slideIdx, setSlideIdx] = useState(0)

  const confettiTimerRef = useRef(null)
  const decoRefs = useRef([])

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const meta = user.user_metadata || {}
      if (meta.display_name) setUsername(meta.display_name.toLowerCase())
      // Uses saved last_texted_at from signup, or falls back to account creation time
      setLastTextedAt(meta.last_texted_at || user.created_at)
    }
    loadUser()

    const interval = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(interval)
  }, [])

  // Auto-rotate comparison carousel every 4.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => prev + 1)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  // Magnetic pull on background decorations near the cursor
  useEffect(() => {
    const RADIUS = 210
    const STRENGTH = 0.42

    function handleMouseMove(e) {
      const mx = e.clientX
      const my = e.clientY

      decoRefs.current.forEach((el) => {
        if (!el) return
        const cx = el.offsetLeft + el.offsetWidth / 2
        const cy = el.offsetTop + el.offsetHeight / 2
        const dx = mx - cx
        const dy = my - cy
        const dist = Math.hypot(dx, dy)

        if (dist < RADIUS) {
          const pull = (1 - dist / RADIUS) * STRENGTH
          el.style.transform = `translate3d(${dx * pull}px, ${dy * pull}px, 0)`
        } else {
          el.style.transform = 'translate3d(0px, 0px, 0)'
        }
      })
    }

    function handleMouseLeave() {
      decoRefs.current.forEach((el) => {
        if (el) el.style.transform = 'translate3d(0px, 0px, 0)'
      })
    }

    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current)
    }
  }, [])

  const elapsedMs = lastTextedAt ? Math.max(0, now - new Date(lastTextedAt).getTime()) : 0
  const totalHours = Math.floor(elapsedMs / 3600000)
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24

  const slides = getComparisonSlides(totalHours)
  const activeSlide = slideIdx % slides.length
  const [comp1, comp2] = slides[activeSlide]

  async function handleReset() {
    const freshIso = new Date().toISOString()
    setLastTextedAt(freshIso)
    await supabase.auth.updateUser({ data: { last_texted_at: freshIso } })
  }

  function handleCelebrate() {

    const batchId = Date.now()
    const pieces = Array.from({ length: 55 }, (_, i) => ({
      id: `${batchId}-${i}`,
      left: `${Math.random() * 100}%`,
      size: `${6 + Math.random() * 6}px`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: `${Math.random() * 0.65}s`,
      duration: `${1.8 + Math.random() * 0.9}s`,
      drift: `${(Math.random() - 0.5) * 90}px`,
    }))

    setConfetti(pieces)

    if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current)
    confettiTimerRef.current = setTimeout(() => {
      setConfetti([])
    }, 3000)
  }

  function handleImmaText() {
    setShowSticky(true)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="home-page">
      {/* 3D Spiral + 3D Star */}
      <Scene3D variant="home" />

      {/* Confetti overlay (3 seconds) */}
      {confetti.length > 0 && (
        <div className="confetti-layer" aria-hidden="true">
          {confetti.map((c) => (
            <span
              key={c.id}
              className="confetti-dot"
              style={{
                left: c.left,
                width: c.size,
                height: c.size,
                backgroundColor: c.color,
                animationDelay: c.delay,
                animationDuration: c.duration,
                '--drift': c.drift,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Navbar */}
      <header className="home-nav">
        <span className="home-greeting">
          hey <span className="home-username">{username}</span>
        </span>
        <div className="nav-star-track">
          <button
            type="button"
            className="nav-racing-star"
            //onClick={() => navigate('/secret')}
            title="click me :o"
            aria-label="secret star"
          >
            <img src={starPng} alt="" />
          </button>
        </div>
        <nav className="home-nav-links">
          <button type="button" className="nav-pill" onClick={() => navigate('/memories')}>
              memories
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/doggo')}>
                doggo
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/affirmations')}>
            post its
          </button>
        </nav>
      </header>

      {/* Outer magnetic black-bg decorations */}
      <div className="home-bg-decos" aria-hidden="true">
        {OUTER_DECOS.map((item, i) => (
          <span
            key={item.cls}
            ref={(el) => { decoRefs.current[i] = el }}
            className={`home-deco-wrap ${item.cls}`}
          >
            <img src={item.src} alt="" className="deco" />
          </span>
        ))}
      </div>

      {/* Main Content */}
      <main className="home-main">
        <section className="home-card">
          {/* Inverted black swirls inside the white card */}
          <img src={loopySwirlPng} alt="" className="card-swirl cs-1" aria-hidden="true" />
          <img src={loopySwirlPng} alt="" className="card-swirl cs-2" aria-hidden="true" />
          <img src={loopySwirlPng} alt="" className="card-swirl cs-3" aria-hidden="true" />
          <img src={loopySwirlPng} alt="" className="card-swirl cs-4" aria-hidden="true" />
          <img src={loopySwirlPng} alt="" className="card-swirl cs-5" aria-hidden="true" />

          <div className="home-card-top">
            <div className="tracker-col">
              <h1 className="tracker-title">you haven&apos;t texted them for:</h1>

              <div className="tracker-pills">
                <div className="stat-pill">{days} {days === 1 ? 'day' : 'days'}</div>
                <div className="stat-pill">{hours} {hours === 1 ? 'hour' : 'hours'}</div>
              </div>

              <button type="button" className="reset-pill" onClick={handleReset}>
                reset
              </button>
            </div>

            {/* Stretched black Celebrate star */}
            <button type="button" className="celebrate-star" onClick={handleCelebrate}>
              <svg viewBox="0 0 260 110" className="star-svg" aria-hidden="true">
                <polygon
                  points="130,6 158,42 256,42 174,64 206,104 130,78 54,104 86,64 4,42 102,42"
                  fill="#000000"
                />
                <circle cx="130" cy="24" r="3.5" fill="#f472b6" />
                <circle cx="62"  cy="44" r="3.5" fill="#60a5fa" />
                <circle cx="198" cy="44" r="3.5" fill="#f87171" />
                <circle cx="92"  cy="76" r="3.5" fill="#4ade80" />
                <circle cx="168" cy="78" r="3.5" fill="#facc15" />
              </svg>
              <span className="celebrate-text">celebrate!</span>
            </button>
          </div>
          <div className="comparison-block">
            <p className="comparison-label">that&apos;s as long as:</p>

            <div
              key={activeSlide}
              className="comparison-pills carousel-fade"
              onClick={() => setSlideIdx((prev) => prev + 1)}
              title="click for next comparison"
            >
              <div className="comp-pill">{comp1}</div>
              <div className="comp-pill">{comp2}</div>
            </div>
          </div>
        </section>

        {/* Bottom chat-style action area */}
        <div className="home-bottom-actions">
          <div className="boring-pill">
            {toast || 'blah blah blah boring'}
          </div>

          <div className="text-them-row">
            <button
              type="button"
              className="send-circle"
              onClick={handleImmaText}
              aria-label="send"
            >
               ➤
            </button>
            <button
              type="button"
              className="imma-text-pill"
              onClick={handleImmaText}
            >
              imma text them :o!
            </button>
          </div>
        </div>
      </main>

      {/* Sticky Note Popup */}
      {showSticky && (
        <div
          className="sticky-overlay"
          onClick={() => setShowSticky(false)}
          role="dialog"
          aria-modal="true"
          aria-label="don't text them reminder"
        >
          <div className="sticky-note" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="sticky-close"
              onClick={() => setShowSticky(false)}
              aria-label="close sticky note"
            >
              <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                <line x1="6" y1="6" x2="26" y2="26" stroke="#000000" strokeWidth="1.5" />
                <line x1="26" y1="6" x2="6" y2="26" stroke="#000000" strokeWidth="1.5" />
              </svg>
            </button>

            <p className="sticky-main">
              gurl don&apos;t
              <br />
              text them
            </p>

            <p className="sticky-sub">lock in twin</p>
          </div>
        </div>
      )}
    </div>
  )
}