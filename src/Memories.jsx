import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import peek1Img from './assets/woman-leaf.jpg' 
import peek2Img from './assets/love.jpg' 
import starPng from './assets/star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

const MAX_IMAGES = 7
const BOARD_ASPECT = 1.6 // matches the 1600x1000 export canvas

async function getImageAspect(file) {
  try {
    const bmp = await createImageBitmap(file)
    const ratio = bmp.width / bmp.height
    bmp.close()
    return Math.min(Math.max(ratio, 0.65), 1.85)
  } catch {
    return 1
  }
}

function generateSmartLayout(aspects) {
  const items = aspects.map((aspect, index) => ({ index, aspect }))
  const count = items.length

  const numRows = count <= 3 ? 1 : 2
  const rows = Array.from({ length: numRows }, () => [])
  const rowSums = Array(numRows).fill(0)

  if (numRows === 1) {
    rows[0] = [...items].sort(() => Math.random() - 0.5)
  } else {
    const maxPerRow = Math.ceil(count / 2)
    const sorted = [...items].sort((a, b) => b.aspect - a.aspect)

    for (const item of sorted) {
      let target = rowSums[0] <= rowSums[1] ? 0 : 1
      if (rows[target].length >= maxPerRow) target = 1 - target
      rows[target].push(item)
      rowSums[target] += item.aspect
    }

    rows.forEach((r) => r.sort(() => Math.random() - 0.5))
    if (Math.random() > 0.5) rows.reverse()
  }

  const padX = 3.5
  const padY = 5
  const gapX = 2.6
  const gapY = 4.5
  const availH = 100 - padY * 2 - gapY * (numRows - 1)

  const rowHeights = rows.map((row) => {
    const availW = 100 - padX * 2 - gapX * (row.length - 1)
    const sumAspect = row.reduce((s, it) => s + it.aspect, 0)
    const maxH = numRows === 1 ? 76 : 52
    return Math.min((availW * BOARD_ASPECT) / sumAspect, maxH)
  })

  const totalH = rowHeights.reduce((s, h) => s + h, 0)
  if (totalH > availH) {
    const scale = availH / totalH
    for (let r = 0; r < numRows; r++) rowHeights[r] *= scale
  }

  const finalTotalH = rowHeights.reduce((s, h) => s + h, 0) + gapY * (numRows - 1)
  let currentY = (100 - finalTotalH) / 2

  const slots = Array(count)

  rows.forEach((row, rIdx) => {
    const h = rowHeights[rIdx]
    const widths = row.map((it) => (h * it.aspect) / BOARD_ASPECT)
    const rowW = widths.reduce((s, w) => s + w, 0) + gapX * (row.length - 1)
    let currentX = (100 - rowW) / 2

    row.forEach((it, i) => {
      const w = widths[i]
      const jitterY = (Math.random() - 0.5) * 3.2
      const y = Math.min(Math.max(currentY + jitterY, 2), 98 - h)
      const x = Math.min(Math.max(currentX, 2), 98 - w)

      slots[it.index] = {
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        w: Number(w.toFixed(2)),
        h: Number(h.toFixed(2)),
      }
      currentX += w + gapX
    })

    currentY += h + gapY
  })

  return slots
}

const BOARD_DECOS = [
  { src: starPng,       cls: 'm-deco-1' },
  { src: longCrossPng,  cls: 'm-deco-2' },
  { src: loopySwirlPng, cls: 'm-deco-3' },
  { src: longCrossPng,  cls: 'm-deco-4' },
  { src: starPng,       cls: 'm-deco-5' },
  { src: loopySwirlPng, cls: 'm-deco-6' },
]

function CloudUploadIcon() {
  return (
    <svg className="mem-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 16l-4-4-4 4" />
      <path d="M12 12v9" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  )
}

function SaveIcon() {
  return (
    <svg className="mem-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

export default function Memories() {
  const navigate = useNavigate()
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [savingImg, setSavingImg] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [draggingId, setDraggingId] = useState(null)

  const fileInputRef = useRef(null)
  const boardRef = useRef(null)
  const dragRef = useRef(null)
  const saveTimerRef = useRef(null)

  useEffect(() => {
    async function loadMemories() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const saved = user.user_metadata?.memories_board
        if (Array.isArray(saved) && saved.length > 0) {
          setPhotos(saved)
          setShowUpload(false)
        } else {
          setShowUpload(true)
        }
      } else {
        setShowUpload(true)
      }
      setLoading(false)
    }
    loadMemories()

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  function persistBoard(nextPhotos) {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      supabase.auth.updateUser({ data: { memories_board: nextPhotos } })
    }, 450)
  }

  async function handleFileChange(e) {
    const selected = Array.from(e.target.files || [])
    e.target.value = ''
    if (selected.length === 0) return

    const files = selected.slice(0, MAX_IMAGES)
    if (selected.length > MAX_IMAGES) {
      setStatusMsg(`max ${MAX_IMAGES} images — uploading the first ${MAX_IMAGES}`)
    } else {
      setStatusMsg('uploading...')
    }

    setUploading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setStatusMsg('please sign in first')
        setUploading(false)
        return
      }

      const oldPaths = photos.map((p) => p.path).filter(Boolean)
      if (oldPaths.length > 0) {
        await supabase.storage.from('memories').remove(oldPaths)
      }

      const aspects = await Promise.all(files.map(getImageAspect))
      const preset = generateSmartLayout(aspects)
      const batchTs = Date.now()
      const uploaded = []

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
        const path = `${user.id}/${batchTs}-${i}.${ext}`

        const { error: upErr } = await supabase.storage
          .from('memories')
          .upload(path, file, { upsert: true })

        if (upErr) throw upErr

        const { data: pub } = supabase.storage.from('memories').getPublicUrl(path)
        const slot = preset[i]

        uploaded.push({
          id: `${batchTs}-${i}`,
          path,
          url: pub.publicUrl,
          x: slot.x,
          y: slot.y,
          w: slot.w,
          h: slot.h,
          z: i + 1,
        })
      }

      const { error: metaErr } = await supabase.auth.updateUser({
        data: { memories_board: uploaded },
      })
      if (metaErr) throw metaErr

      setPhotos(uploaded)
      setShowUpload(false)
      setStatusMsg('')
    } catch (err) {
      console.error(err)
      setStatusMsg(err.message || 'upload failed — check your memories bucket')
    } finally {
      setUploading(false)
    }
  }

  function handlePointerDown(e, photo) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDraggingId(photo.id)

    const maxZ = photos.reduce((m, p) => Math.max(m, p.z || 1), 1)
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id ? { ...p, z: maxZ + 1 } : p))
    )

    dragRef.current = {
      id: photo.id,
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: photo.x,
      originY: photo.y,
      w: photo.w,
      h: photo.h,
    }
  }

  function handlePointerMove(e) {
    if (!dragRef.current || !boardRef.current) return

    const boardRect = boardRef.current.getBoundingClientRect()
    const { id, pointerX, pointerY, originX, originY, w, h } = dragRef.current

    const dxPct = ((e.clientX - pointerX) / boardRect.width) * 100
    const dyPct = ((e.clientY - pointerY) / boardRect.height) * 100

    const nextX = Math.min(Math.max(originX + dxPct, 0), 100 - w)
    const nextY = Math.min(Math.max(originY + dyPct, 0), 100 - h)

    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, x: nextX, y: nextY } : p))
    )
  }

  function handlePointerUp(e) {
    if (!dragRef.current) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    dragRef.current = null
    setDraggingId(null)

    setPhotos((prev) => {
      persistBoard(prev)
      return prev
    })
  }

  async function handleSaveToPhotos() {
    if (photos.length === 0 || savingImg) return
    setSavingImg(true)
    setStatusMsg('')

    try {
      const W = 1600
      const H = 1000
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')

      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, W, H)

      const sorted = [...photos].sort((a, b) => (a.z || 1) - (b.z || 1))

      for (const photo of sorted) {
        const res = await fetch(photo.url)
        const blob = await res.blob()
        const bmp = await createImageBitmap(blob)

        const fx = (photo.x / 100) * W
        const fy = (photo.y / 100) * H
        const fw = (photo.w / 100) * W
        const fh = (photo.h / 100) * H
        const border = Math.max(12, Math.round(Math.min(fw, fh) * 0.045))

        ctx.fillStyle = '#d9d9d9'
        ctx.fillRect(fx, fy, fw, fh)

        const ix = fx + border
        const iy = fy + border
        const iw = fw - border * 2
        const ih = fh - border * 2

        const imgRatio = bmp.width / bmp.height
        const boxRatio = iw / ih
        let sx = 0
        let sy = 0
        let sw = bmp.width
        let sh = bmp.height

        if (imgRatio > boxRatio) {
          sw = bmp.height * boxRatio
          sx = (bmp.width - sw) / 2
        } else {
          sh = bmp.width / boxRatio
          sy = (bmp.height - sh) / 2
        }

        ctx.drawImage(bmp, sx, sy, sw, sh, ix, iy, iw, ih)
        bmp.close()
      }

      const outBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
      const file = new File([outBlob], 'my-memories-board.png', { type: 'image/png' })

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'my memories' })
      } else {
        const url = URL.createObjectURL(outBlob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'my-memories-board.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error(err)
        setStatusMsg('could not save board image')
      }
    } finally {
      setSavingImg(false)
    }
  }

  return (
    <div className="memories-page">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFileChange}
      />

      <header className="home-nav">
        <span className="home-greeting">
          {showUpload ? "you deserve good things" : 'you are splendid'}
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
          <button type="button" className="nav-pill" onClick={() => navigate('/home')}>
            home
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/doggo')}>
            doggo
          </button>
          <button type="button" className="nav-pill" onClick={() => navigate('/affirmations')}>
            post its
          </button>
        </nav>
      </header>

      {loading ? (
        <main className="mem-loading">loading...</main>
      ) : showUpload ? (
        <main className="mem-upload-stage">
          <div className="mem-upload-canvas">
            <div className="mem-upload-cluster">
            <img src={peek1Img} alt="" className="mem-peek mem-peek-tl" draggable={false} />
            <img src={peek2Img} alt="" className="mem-peek mem-peek-br" draggable={false} />

            <section className="mem-upload-box">
            
              <h1 className="mem-upload-title">upload images</h1>
              <p className="mem-upload-sub">
                create a personalized memory board without a trace of them - you have so much value outside of them.
              </p>

              <button
                type="button"
                className="mem-upload-pill"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <CloudUploadIcon />
                <span>{uploading ? 'uploading...' : 'upload'}</span>
              </button>

              <p className="mem-upload-limit">max {MAX_IMAGES} images</p>

              {statusMsg && <p className="mem-status">{statusMsg}</p>}

              {photos.length > 0 && !uploading && (
                <button
                  type="button"
                  className="mem-cancel-link"
                  onClick={() => {
                    setShowUpload(false)
                    setStatusMsg('')
                  }}
                >
                  back to board
                </button>
              )}
            </section>
            </div>
          </div>
        </main>
      ) : (
        <main className="mem-board-wrap">
          <div ref={boardRef} className="mem-board">
            <div className="mem-board-decos" aria-hidden="true">
              {BOARD_DECOS.map((d) => (
                <img key={d.cls} src={d.src} alt="" className={`deco ${d.cls}`} />
              ))}
            </div>

            {photos.map((photo) => (
              <div
                key={photo.id}
                className={`mem-frame ${draggingId === photo.id ? 'is-dragging' : ''}`}
                style={{
                  left: `${photo.x}%`,
                  top: `${photo.y}%`,
                  width: `${photo.w}%`,
                  height: `${photo.h}%`,
                  zIndex: photo.z || 1,
                }}
                onPointerDown={(e) => handlePointerDown(e, photo)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                <img src={photo.url} alt="memory" className="mem-photo" draggable={false} />
              </div>
            ))}
          </div>

          <footer className="mem-footer-bar">
            <button
              type="button"
              className="mem-footer-pill"
              onClick={() => setShowUpload(true)}
            >
              <CloudUploadIcon />
              <span>re-upload</span>
            </button>

            <button
              type="button"
              className="mem-footer-pill"
              disabled={savingImg}
              onClick={handleSaveToPhotos}
            >
              <SaveIcon />
              <span>{savingImg ? 'saving!' : 'save to photos'}</span>
            </button>

            {statusMsg && <span className="mem-footer-status">{statusMsg}</span>}
          </footer>
        </main>
      )}
    </div>
  )
}