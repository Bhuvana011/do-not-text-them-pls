import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import thingPng from './assets/thing.png'
import doggoPng from './assets/doggo.png'

function rectsOverlap(a, b) {
  // Slight inset so empty transparent PNG margins don't trigger too early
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

export default function Doggo() {
  const navigate = useNavigate()
  const [pets, setPets] = useState(0)
  const [handPos, setHandPos] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isTouching, setIsTouching] = useState(false)

  const handRef = useRef(null)
  const doggoRef = useRef(null)
  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, originX: 0, originY: 0 })
  const wasTouchingRef = useRef(false)
  const saveTimerRef = useRef(null)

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
    }
  }, [])

  function incrementPet() {
    setPets((prev) => {
      const next = prev + 1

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
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: handPos.x,
      originY: handPos.y,
    }
  }

  function handlePointerMove(e) {
    if (!isDragging) return

    const dx = e.clientX - dragStartRef.current.pointerX
    const dy = e.clientY - dragStartRef.current.pointerY
    setHandPos({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy,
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
      {/* Top Navbar */}
      <header className="home-nav">
        <span className="home-greeting">i&apos;m proud of you</span>

        <nav className="home-nav-links">
          <button type="button" className="nav-pill">memories</button>
          <button type="button" className="nav-pill" onClick={() => navigate('/home')}>
            home
          </button>
          <button type="button" className="nav-pill">post-its</button>
        </nav>
      </header>

      {/* Main Doggo Stage */}
      <main className="doggo-stage">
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