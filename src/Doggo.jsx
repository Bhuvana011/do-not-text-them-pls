import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import thingPng from './assets/thing.png'
import doggoPng from './assets/doggo.png'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

const CONFETTI_COLORS = ['#f472b6', '#60a5fa', '#f87171', '#4ade80', '#facc15']

function rectsOverlap(a, b) {
  const aPadX = a.width * 0.15
  const aPadY = a.height * 0.2
  const bPadX = b.width * 0.15
  const bPadY = b.height * 0.18

  return !(
    a.right - aPadX < b.left + bPadX ||
    a.left + aPadX > b.right - bPadX ||
    a.bottom - aPadY < b.top + bPadY ||
    a.top + aPadY > b.bottom - bPadY
  )
}

const DOGGO_DECOS = [
  { src: starPng,       cls: 'd-deco-1' },
  { src: longCrossPng,  cls: 'd-deco-2' },
  { src: loopySwirlPng, cls: 'd-deco-3' },
  { src: otherStarPng,  cls: 'd-deco-4' },
  { src: longCrossPng,  cls: 'd-deco-5' },
  { src: loopySwirlPng, cls: 'd-deco-6' },
  { src: starPng,       cls: 'd-deco-7' },
  { src: longCrossPng,  cls: 'd-deco-8' },
]

export default function Doggo() {
  const navigate = useNavigate()
  const [pets, setPets] = useState(0)
  const [handPos, setHandPos] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isTouching, setIsTouching] = useState(false)
  const [isSupernova, setIsSupernova] = useState(false)
  const [confetti, setConfetti] = useState([])

  const stageRef = useRef(null)
  const handRef = useRef(null)
  const doggoRef = useRef(null)
  const dragStartRef = useRef({
    pointerX: 0,
    pointerY: 0,
    originX: 0,
    originY: 0,
    minX: -Infinity,
    maxX: Infinity,
    minY: -Infinity,
    maxY: Infinity,
  })
  const wasTouchingRef = useRef(false)
  const saveTimerRef = useRef(null)
  const supernovaTimerRef = useRef(null)
  const confettiTimerRef = useRef(null)

  useEffect(() => {
    async function loadPets() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const saved = Number(user.user_metadata?.doggo_pets || 0)
      setPets(saved)
    }
    loadPets()

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      if (supernovaTimerRef.current) clearTimeout(supernovaTimerRef.current)
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current)
    }
  }, [])

  function triggerSupernova() {
    setIsSupernova(false)
    requestAnimationFrame(() => setIsSupernova(true))

    if (supernovaTimerRef.current) clearTimeout(supernovaTimerRef.current)
    supernovaTimerRef.current = setTimeout(() => {
      setIsSupernova(false)
    }, 2200)

    const batchId = Date.now()
    const pieces = Array.from({ length: 65 }, (_, i) => ({
      id: `${batchId}-${i}`,
      left: `${Math.random() * 100}%`,
      size: `${6 + Math.random() * 7}px`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: `${Math.random() * 0.6}s`,
      duration: `${1.8 + Math.random() * 0.9}s`,
      drift: `${(Math.random() - 0.5) * 100}px`,
    }))
    setConfetti(pieces)

    if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current)
    confettiTimerRef.current = setTimeout(() => {
      setConfetti([])
    }, 3000)
  }

  function incrementPet() {
    setPets((prev) => {
      const next = prev + 1

      if (next % 100 === 0) {
        triggerSupernova()
      }

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        supabase.auth.updateUser({ data: { doggo_pets: next } })
      }, 500)

      return next
    })
  }

  function handlePointerDown(e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)

    let minX = -Infinity
    let maxX = Infinity
    let minY = -Infinity
    let maxY = Infinity

    if (handRef.current) {
      const handRect = handRef.current.getBoundingClientRect()
      const baseLeft = handRect.left - handPos.x
      const baseTop = handRect.top - handPos.y

      minX = -baseLeft - 100
      maxX = window.innerWidth - handRect.width - baseLeft + 150
      minY = -baseTop - 100
      maxY = window.innerHeight - handRect.height - baseTop + 150
    }

    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: handPos.x,
      originY: handPos.y,
      minX,
      maxX,
      minY,
      maxY,
    }
  }

  function handlePointerMove(e) {
    if (!isDragging) return

    const { pointerX, pointerY, originX, originY, minX, maxX, minY, maxY } = dragStartRef.current
    const rawX = originX + (e.clientX - pointerX)
    const rawY = originY + (e.clientY - pointerY)

    setHandPos({
      x: Math.min(Math.max(rawX, minX), maxX),
      y: Math.min(Math.max(rawY, minY), maxY),
    })

    if (handRef.current && doggoRef.current) {
      const touchingNow = rectsOverlap(
        handRef.current.getBoundingClientRect(),
        doggoRef.current.getBoundingClientRect()
      )

      if (touchingNow && !wasTouchingRef.current) {
        incrementPet()
      }

      wasTouchingRef.current = touchingNow
      setIsTouching(touchingNow)
    }
  }

  function handlePointerUp(e) {
    if (!isDragging) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    setIsDragging(false)
  }

  return (
    <div className="doggo-page">
      {/* Confetti overlay on every 100 pets */}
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
        <span className="home-greeting">i&apos;m proud of you bro</span>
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
          <button type="button" className="nav-pill" onClick={() => navigate('/home')}>
            home
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/memories')}>
            memories
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/affirmations')}>
            post its
          </button>
        </nav>
      </header>

      {/* Main Doggo Stage */}
      <main ref={stageRef} className="doggo-stage">
        <div
          className={`doggo-bg-decos ${isSupernova ? 'is-supernova' : ''}`}
          aria-hidden="true"
        >
          {DOGGO_DECOS.map((item) => (
            <img key={item.cls} src={item.src} alt="" className={`deco ${item.cls}`} />
          ))}
        </div>

        <div
          ref={handRef}
          className={`doggo-hand-wrap ${isDragging ? 'is-dragging' : ''}`}
          style={{ transform: `translate3d(${handPos.x}px, ${handPos.y}px, 0)` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="button"
          tabIndex={0}
          aria-label="drag hand to pet the doggo"
        >
          <img src={thingPng} alt="" className="doggo-hand" draggable={false} />
        </div>

        <img
          ref={doggoRef}
          src={doggoPng}
          alt="good doggo"
          className={`doggo-img ${isTouching ? 'is-squished' : ''}`}
          draggable={false}
        />

        {/* Times Pet Counter Card */}
        <aside className="doggo-counter-card">
          <p className="doggo-counter-label">times pet:</p>
          <p className="doggo-counter-num">{pets.toLocaleString()}</p>
        </aside>
      </main>
    </div>
  )
}