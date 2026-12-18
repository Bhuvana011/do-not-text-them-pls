import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Scene3D from './Scene3d'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

const SLIDES = [
  {
    id: 'do-not',
    lines: ['DO NOT'],
    variant: 'serif-hero',
    durationMs: 2400,
  },
  {
    id: 'text-them',
    lines: ['TEXT THEM'],
    variant: 'chunky-hero',
    durationMs: 2400,
  },
  {
    id: 'universe',
    lines: [
      'THERE IS',
      'SOMEONE ELSE IN',
      'THE UNIVERSE',
      'FOR YOU',
    ],
    variant: 'chunky-stack',
    durationMs: 3200,
  },
]

export default function IntroSequence() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [leaving, setLeaving] = useState(false)

  const leavingRef = useRef(false)
  const transitionTimerRef = useRef(null)
  const lastTapRef = useRef(0)

  function goToNext() {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)

    transitionTimerRef.current = setTimeout(() => {
      if (step < SLIDES.length - 1) {
        setStep((prev) => prev + 1)
        setLeaving(false)
        leavingRef.current = false
      } else {
        navigate('/login')
      }
    }, 420)
  }

  function handleTap() {
    const now = Date.now()
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0
      goToNext()
    } else {
      lastTapRef.current = now
    }
  }

  useEffect(() => {
    const current = SLIDES[step]
    const timer = setTimeout(() => {
      goToNext()
    }, current.durationMs)

    return () => {
      clearTimeout(timer)
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current)
      }
    }
  }, [step])

  const slide = SLIDES[step]

  return (
    <div
      className="intro-stage"
      onClick={handleTap}
      onDoubleClick={goToNext}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') goToNext()
      }}
      aria-label="Intro animation, double tap to continue"
    >
      <Scene3D variant="intro" />

      <div className="bg-decorations" aria-hidden="true">
        <img src={otherStarPng}  alt="" className="deco p-1" />
        <img src={loopySwirlPng} alt="" className="deco p-3" />
        <img src={longCrossPng}  alt="" className="deco p-5" />
        <img src={longCrossPng}  alt="" className="deco p-6" />
        <img src={starPng}       alt="" className="deco p-8" />
        <img src={loopySwirlPng} alt="" className="deco p-9" />
        <img src={starPng}       alt="" className="deco p-top-1" />
        <img src={loopySwirlPng} alt="" className="deco p-top-2" />
        <img src={longCrossPng}  alt="" className="deco p-top-3" />
        <img src={loopySwirlPng} alt="" className="deco p-bot-1" />
        <img src={otherStarPng}  alt="" className="deco p-bot-2" />
        <img src={longCrossPng}  alt="" className="deco p-bot-3" />
      </div>

      <div
        key={slide.id}
        className={`intro-copy ${slide.variant} ${leaving ? 'is-leaving' : 'is-entering'}`}
      >
        {slide.lines.map((line) => (
          <span key={line} className="intro-line">
            {line}
          </span>
        ))}
      </div>
    </div>
  )
}