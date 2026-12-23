import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from './supabase'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

const SECRET_DECOS = [
  { src: starPng,       cls: 's-deco-1' },
  { src: longCrossPng,  cls: 's-deco-2' },
  { src: longCrossPng,  cls: 's-deco-3' },
  { src: otherStarPng,  cls: 's-deco-4' },
  { src: loopySwirlPng, cls: 's-deco-5' },
  { src: starPng,       cls: 's-deco-6' },
  { src: longCrossPng,  cls: 's-deco-7' },
  { src: loopySwirlPng, cls: 's-deco-8' },
  { src: starPng,       cls: 's-deco-9' },
  { src: longCrossPng,  cls: 's-deco-10' },
  { src: longCrossPng,  cls: 's-deco-11' },
  { src: otherStarPng,  cls: 's-deco-12' },
  { src: longCrossPng,  cls: 's-deco-13' },
  { src: loopySwirlPng, cls: 's-deco-14' },
]

// Shrinks uploaded pfp to 200x200 so it saves fast in the DB
function resizeImage(file, maxSize = 200) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  })
}

export default function Secret() {
  const [userId, setUserId] = useState(null)
  const [name, setName] = useState(() => localStorage.getItem('secret_name') || 'NAME')
  const [editingName, setEditingName] = useState(false)
  const [pfp, setPfp] = useState(() => localStorage.getItem('secret_pfp') || '')
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('secret_messages')) || []
    } catch {
      return []
    }
  })
  const [input, setInput] = useState('')
  const [contextMenu, setContextMenu] = useState(null)

  const fileInputRef = useRef(null)
  const endRef = useRef(null)
const decosRef = useRef(null)
  // Load user's secret chat on mount
  useEffect(() => {
    const loadChat = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const { data } = await supabase
        .from('secret_chats')
        .select('contact_name, pfp_url, messages')
        .eq('user_id', user.id)
        .maybeSingle()

      if (data) {
        setName(data.contact_name || 'NAME')
        setPfp(data.pfp_url || '')
        setMessages(data.messages || [])
      }
    }
    loadChat()
  }, [])

  // Auto-scroll on new messages
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Close right-click menu on any click
  useEffect(() => {
    const close = () => setContextMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [])

  const saveToSupabase = async (updates) => {
    const nextName = updates.contact_name ?? name
    const nextPfp = updates.pfp_url ?? pfp
    const nextMessages = updates.messages ?? messages

    // Save locally right away so switching pages never resets it
    localStorage.setItem('secret_name', nextName)
    localStorage.setItem('secret_pfp', nextPfp)
    localStorage.setItem('secret_messages', JSON.stringify(nextMessages))

    if (!userId) return
    const { error } = await supabase.from('secret_chats').upsert({
      user_id: userId,
      contact_name: nextName,
      pfp_url: nextPfp,
      messages: nextMessages,
      updated_at: new Date().toISOString(),
    })
    if (error) console.error('Secret chat save error:', error)
  }

  const handlePfpChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const compressed = await resizeImage(file)
    setPfp(compressed)
    saveToSupabase({ pfp_url: compressed })
  }

  const handleNameBlur = () => {
    const finalName = name.trim() || 'NAME'
    setName(finalName)
    setEditingName(false)
    saveToSupabase({ contact_name: finalName })
  }

  const sendMessage = (e) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    const today = new Date().toLocaleDateString('en-US')
    const nextMessages = [...messages, { id: Date.now(), text: trimmed, date: today }]
    setMessages(nextMessages)
    setInput('')
    saveToSupabase({ messages: nextMessages })
  }

  const handleRightClick = (e, id) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, id })
  }

  const deleteMessage = (id) => {
    const nextMessages = messages.filter((m) => m.id !== id)
    setMessages(nextMessages)
    setContextMenu(null)
    saveToSupabase({ messages: nextMessages })
  }
  const handleMouseMove = (e) => {
    const container = decosRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    const RADIUS = 260 // how close your mouse has to be (px)
    const PULL = 0.45  // how much they follow (0.2 = shy, 0.7 = clingy)

    container.querySelectorAll('.deco').forEach((el) => {
      const homeX = el.offsetLeft + el.offsetWidth / 2
      const homeY = el.offsetTop + el.offsetHeight / 2
      const dx = mouseX - homeX
      const dy = mouseY - homeY
      const dist = Math.hypot(dx, dy)

      if (dist < RADIUS) {
        const strength = (1 - dist / RADIUS) * PULL
        el.style.translate = `${dx * strength}px ${dy * strength}px`
      } else {
        el.style.translate = '0px 0px'
      }
    })
  }

  const handleMouseLeave = () => {
    decosRef.current?.querySelectorAll('.deco').forEach((el) => {
      el.style.translate = '0px 0px'
    })
  }


  return (
    <div className="secret-page">
      <nav className="secret-nav">
        <span className="secret-nav-title">IT&apos;S OK TO FEEL SAD</span>
        <div className="secret-nav-links">
          <Link to="/home" className="secret-nav-pill">HOME</Link>
          <Link to="/memories" className="secret-nav-pill">MEMORIES</Link>
          <Link to="/doggo" className="secret-nav-pill">DOGGO</Link>
          <Link to="/affirmations" className="secret-nav-pill">POST-ITS</Link>
        </div>
      </nav>

      <main className="secret-main" onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave} ref={decosRef}>
        <div ref={decosRef} className="secret-bg-decos" aria-hidden="true">
          {SECRET_DECOS.map((item) => (
            <img key={item.cls} src={item.src} alt="" className={`deco ${item.cls}`} />
          ))}
        </div>

        <section className="secret-card">
          <header className="secret-header">
            <button
              type="button"
              className="secret-pfp"
              onClick={() => fileInputRef.current?.click()}
              title="Click to change profile picture"
            >
              {pfp ? (
                <img src={pfp} alt="Profile" />
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePfpChange}
            />

            {editingName ? (
              <input
                className="secret-name-input"
                value={name}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                onBlur={handleNameBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
              />
            ) : (
              <div
                className="secret-name-row"
                onClick={() => setEditingName(true)}
                title="Click to edit name"
              >
                <h1 className="secret-name">{name}</h1>
                <svg className="secret-edit-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </div>
            )}
          </header>

          

          <div className="secret-messages">
            {messages.length === 0 && (
              <div className="secret-date">
                {new Date().toLocaleDateString('en-US')}
              </div>
            )}

            {messages.map((msg, i) => {
              const showDate = i === 0 || messages[i - 1].date !== msg.date
              return (
                <div key={msg.id} className="secret-msg-group">
                  {showDate && <div className="secret-date">{msg.date}</div>}
                  <div
                    className="secret-bubble"
                    onContextMenu={(e) => handleRightClick(e, msg.id)}
                    title="Right-click to delete"
                  >
                    {msg.text}
                  </div>
                </div>
              )
            })}
            <div ref={endRef} />
          </div>

          <form className="secret-input-bar" onSubmit={sendMessage}>
            <input
              type="text"
              className="secret-input"
              placeholder="fine text them bro :("
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="secret-send-btn" aria-label="Send message">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>

        {contextMenu && (
          <div
            className="secret-context-menu"
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={() => deleteMessage(contextMenu.id)}>
              DELETE
            </button>
          </div>
        )}
      </main>
    </div>
  )
}