import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'
const PASTEL_COLORS = ['#fff2a6', '#ff8e96', '#c8ffc2', '#c8d6ff', '#ffb59e']

// Scales note dimensions smoothly based on text length
function getNoteSize(text = '') {
  const len = text.trim().length
  return {
    width: Math.min(280, Math.max(130, 130 + Math.floor(len * 0.9)+25)),
    minHeight: Math.min(180, Math.max(72, 72 + Math.floor(len * 0.45)+25)),
  }
}
const AFF_DECOS = [
  { src: starPng,       cls: 'a-deco-1' },
  { src: longCrossPng,  cls: 'a-deco-2' },
  { src: loopySwirlPng, cls: 'a-deco-3' },
  { src: otherStarPng,  cls: 'a-deco-4' },
  { src: longCrossPng,  cls: 'a-deco-5' },
  { src: starPng,       cls: 'a-deco-6' },
  { src: loopySwirlPng, cls: 'a-deco-7' },
  { src: otherStarPng,  cls: 'a-deco-8' },
  { src: longCrossPng,  cls: 'a-deco-9' },
  { src: starPng,       cls: 'a-deco-10' },
  { src: loopySwirlPng, cls: 'a-deco-11' },
  { src: longCrossPng,  cls: 'a-deco-12' },
  { src: loopySwirlPng, cls: 'a-deco-13' },
]
export default function Affirmations() {
   const navigate = useNavigate() 
  const [notes, setNotes] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [overTrash, setOverTrash] = useState(false)
  const [contextMenu, setContextMenu] = useState(null) // { id, x, y }

  const boardRef = useRef(null)
  const trashRef = useRef(null)
  const dragRef = useRef(null)
  const textareaRef = useRef(null)
  const notesRef = useRef(notes)
  const skipNextBoardClick = useRef(false)

  useEffect(() => {
    notesRef.current = notes
  }, [notes])

  // Load saved notes from Supabase user metadata
  useEffect(() => {
    let active = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const saved = user?.user_metadata?.affirmation_notes
      if (active && Array.isArray(saved)) {
        setNotes(saved)
      }
    })()
    return () => { active = false }
  }, [])

  // Auto-grow textarea height as they type
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [editingId, notes])

  // Close right-click menu on any outside click
  useEffect(() => {
    if (!contextMenu) return
    const close = () => setContextMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [contextMenu])

  const saveNotes = async (nextNotes) => {
    await supabase.auth.updateUser({
      data: { affirmation_notes: nextNotes },
    })
  }

  const deleteNote = (id) => {
    const remaining = notesRef.current.filter((n) => n.id !== id)
    setNotes(remaining)
    setContextMenu(null)
    if (editingId === id) setEditingId(null)
    saveNotes(remaining)
  }
    const clearAllNotes = (e) => {
    e.stopPropagation()
    if (notesRef.current.length === 0) return
    setNotes([])
    setEditingId(null)
    setContextMenu(null)
    saveNotes([])
    }
  

  const handleBoardClick = (e) => {
    if (e.target !== boardRef.current) return

    if (contextMenu) {
      setContextMenu(null)
      return
    }
    if (skipNextBoardClick.current) {
      skipNextBoardClick.current = false
      return
    }

    const rect = boardRef.current.getBoundingClientRect()
    const clickX = ((e.clientX - rect.left - 88) / rect.width) * 100
    const clickY = ((e.clientY - rect.top - 68) / rect.height) * 100

    const newNote = {
      id: `note-${Date.now()}`,
      text: '',
      color: PASTEL_COLORS[notesRef.current.length % PASTEL_COLORS.length],
      x: Math.max(2, Math.min(78, clickX)),
      y: Math.max(14, Math.min(76, clickY)),
    }

    const next = [...notesRef.current, newNote]
    setNotes(next)
    setEditingId(newNote.id)
  }

  const updateNoteText = (id, text) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, text } : n)))
  }

  const finishEditing = (id) => {
    skipNextBoardClick.current = true
    setTimeout(() => { skipNextBoardClick.current = false }, 150)

    const current = notesRef.current
    const target = current.find((n) => n.id === id)
    setEditingId(null)

    if (target && !target.text.trim()) {
      const cleaned = current.filter((n) => n.id !== id)
      setNotes(cleaned)
      saveNotes(cleaned)
    } else {
      saveNotes(current)
    }
  }

  const isPointerOverTrash = (clientX, clientY) => {
    const rect = trashRef.current?.getBoundingClientRect()
    if (!rect) return false
    return (
      clientX >= rect.left - 12 &&
      clientX <= rect.right + 12 &&
      clientY >= rect.top - 12 &&
      clientY <= rect.bottom + 12
    )
  }

  const handlePointerDown = (e, note) => {
    if (e.button !== 0 || editingId === note.id) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)

    const boardRect = boardRef.current.getBoundingClientRect()
    dragRef.current = {
      id: note.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: note.x,
      origY: note.y,
      boardW: boardRect.width,
      boardH: boardRect.height,
      moved: false,
    }

    // Bring dragged note to front
    setNotes((prev) => {
      const target = prev.find((n) => n.id === note.id)
      return target ? [...prev.filter((n) => n.id !== note.id), target] : prev
    })
  }

  const handlePointerMove = (e) => {
    const d = dragRef.current
    if (!d) return

    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true
    if (!d.moved) return

    const nextX = Math.max(0, Math.min(84, d.origX + (dx / d.boardW) * 100))
    const nextY = Math.max(12, Math.min(80, d.origY + (dy / d.boardH) * 100))

    setNotes((prev) =>
      prev.map((n) => (n.id === d.id ? { ...n, x: nextX, y: nextY } : n))
    )
    setOverTrash(isPointerOverTrash(e.clientX, e.clientY))
  }

  const handlePointerUp = (e, note) => {
    const d = dragRef.current
    if (!d) return
    dragRef.current = null

    if (!d.moved) {
      setEditingId(note.id)
      return
    }

    if (isPointerOverTrash(e.clientX, e.clientY)) {
      deleteNote(d.id)
      setOverTrash(false)
    } else {
      setOverTrash(false)
      saveNotes(notesRef.current)
    }
  }

  const handleContextMenu = (e, noteId) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ id: noteId, x: e.clientX, y: e.clientY })
  }

  return (
    <div className="aff-page">
      <header className="home-nav">
  <span className="home-greeting">you&apos;re doing good twin</span>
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
    <button type="button" className="nav-pill" onClick={() => navigate('/doggo')}>
      doggo
    </button>
  </nav>
</header>

      <main className="aff-board" ref={boardRef} onClick={handleBoardClick}>
        <div className="aff-bg-decos" aria-hidden="true">
        {AFF_DECOS.map((item) => (
            <img key={item.cls} src={item.src} alt="" className={`deco ${item.cls}`} />
        ))}
        </div>
        <div className="aff-title-pill">NOTES OF AFFIRMATION</div>

        {notes.length === 0 && (
          <p className="aff-empty-hint">tap anywhere!</p>
        )}

        {notes.map((note) => {
          const isEditing = editingId === note.id
          const { width, minHeight } = getNoteSize(note.text)

          return (
            <div
              key={note.id}
              className={`aff-note ${isEditing ? 'is-editing' : ''}`}
              style={{
                backgroundColor: note.color,
                left: `${note.x}%`,
                top: `${note.y}%`,
                width: `${width}px`,
                minHeight: `${minHeight}px`,
              }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => handleContextMenu(e, note.id)}
              onPointerDown={(e) => handlePointerDown(e, note)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(e, note)}
            >
              {isEditing ? (
                <textarea
                  ref={textareaRef}
                  className="aff-note-input"
                  value={note.text}
                  placeholder="Write something bro :)!"
                  rows={1}
                  autoFocus
                  onChange={(e) => updateNoteText(note.id, e.target.value)}
                  onBlur={() => finishEditing(note.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') finishEditing(note.id)
                  }}
                />
              ) : (
                <p className="aff-note-text">{note.text}</p>
              )}
            </div>
          )
        })}

        {contextMenu && (
          <div
            className="aff-context-menu"
            style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="aff-context-delete"
              onClick={() => deleteNote(contextMenu.id)}
            >
              delete note
            </button>
          </div>
        )}

        <div
  ref={trashRef}
  className={`aff-circle-btn aff-trash ${overTrash ? 'is-active' : ''}`}
  onClick={clearAllNotes}
  role="button"
  tabIndex={0}
  title="Clear all notes (or drag a note here)"
  aria-label="Clear all notes"
>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </div>
      </main>
    </div>
  )
}