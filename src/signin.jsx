import { useState } from 'react'
import { supabase } from './supabase'

import Scene3D from './Scene3D'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

export default function SignUp() {
  const [message, setMessage] = useState('')
  const [pwError, setPwError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))

    if ((f.password || '').length < 7) {
      setPwError('Minimum of 7 characters :p')
      return
    }
    setPwError('')

    const hoursAgo = Number(f.days || 0) * 24 + Number(f.hours || 0)
    const lastTexted = new Date(Date.now() - hoursAgo * 3600000)

    setMessage('Signing up...')
    const { error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: {
        data: {
          display_name: f.name,
          last_texted_at: lastTexted.toISOString()
        }
      }
    })
    setMessage(error ? error.message : "You're in! Don't text them.")
  }

  return (
    <div className="page-wrapper">
      <Scene3D />
      <div className="bg-decorations" aria-hidden="true">
        <img src={otherStarPng}  alt="" className="deco p-1" />
        <img src={longCrossPng}  alt="" className="deco p-2" />
        <img src={loopySwirlPng} alt="" className="deco p-3" />
        <img src={starPng}       alt="" className="deco p-4" />
        <img src={longCrossPng}  alt="" className="deco p-5" />
        <img src={longCrossPng}  alt="" className="deco p-6" />
        <img src={starPng}       alt="" className="deco p-7" />
        <img src={otherStarPng}  alt="" className="deco p-8" />
        <img src={loopySwirlPng} alt="" className="deco p-9" />
        <img src={starPng}       alt="" className="deco p-11" />
        <img src={otherStarPng}  alt="" className="deco p-13" />
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <h1>create your account</h1>

        <label>
          <span>USERNAME</span>
          <input name="name" type="text" required />
        </label>

        <label>
          <span>EMAIL</span>
          <input name="email" type="email" required />
        </label>

        <label className="pw-field">
          <span>PASSWORD</span>
          <input
            name="password"
            type="password"
            onChange={() => pwError && setPwError('')}
          />
          {pwError && (
            <div className="pw-tooltip" role="alert">
              <span className="pw-warn-badge" aria-hidden="true">!</span>
              <span>{pwError}</span>
            </div>
          )}
        </label>

        <div className="field-group">
          <span className="label-text">TIME SINCE LAST TEXT</span>
          <div className="time-inputs">
            <input
              name="days"
              type="number"
              min="0"
              placeholder="days"
              aria-label="Days since last text"
            />
            <input
              name="hours"
              type="number"
              min="0"
              max="23"
              placeholder="hours"
              aria-label="Hours since last text"
            />
          </div>
        </div>

        <button type="submit">SIGN UP</button>
        {message && <p className="status-msg">{message}</p>}
      </form>
    </div>
  )
}