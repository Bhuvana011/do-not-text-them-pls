import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'

import Scene3D from './Scene3D'
import starPng from './assets/star.png'
import otherStarPng from './assets/other-star.png'
import longCrossPng from './assets/long-cross.png'
import loopySwirlPng from './assets/loopy-swirl.png'

export default function SignIn() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})

  async function handleSubmit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))

    if (!f.email?.trim()) {
      setErrors({ email: 'please fill out this field.' })
      return
    }
    if (!f.username?.trim()) {
      setErrors({ username: 'please fill out this field.' })
      return
    }
    if (!f.password) {
      setErrors({ password: 'please fill out this field.' })
      return
    }
    setErrors({})

    setMessage('Signing in...')
    const { error } = await supabase.auth.signInWithPassword({
      email: f.email,
      password: f.password,
    })

    setMessage(error ? error.message : "You're back in! Still don't text them.")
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
        <h1>sign in to your account</h1>

        <label className="pw-field">
          <span>EMAIL</span>
          <input
            name="email"
            type="email"
            onChange={() => errors.email && setErrors({})}
          />
          {errors.email && (
            <div className="pw-tooltip" role="alert">
              <span className="pw-warn-badge" aria-hidden="true">!</span>
              <span>{errors.email}</span>
            </div>
          )}
        </label>

        <label className="pw-field">
          <span>USERNAME</span>
          <input
            name="username"
            type="text"
            onChange={() => errors.username && setErrors({})}
          />
          {errors.username && (
            <div className="pw-tooltip" role="alert">
              <span className="pw-warn-badge" aria-hidden="true">!</span>
              <span>{errors.username}</span>
            </div>
          )}
        </label>

        <label className="pw-field">
          <span>PASSWORD</span>
          <input
            name="password"
            type="password"
            onChange={() => errors.password && setErrors({})}
          />
          {errors.password && (
            <div className="pw-tooltip" role="alert">
              <span className="pw-warn-badge" aria-hidden="true">!</span>
              <span>{errors.password}</span>
            </div>
          )}
        </label>

        <button type="submit">SIGN IN</button>

        <button
          type="button"
          className="switch-link"
          onClick={() => navigate('/signup')}
        >
          new? create an account
        </button>

        {message && <p className="status-msg">{message}</p>}
      </form>
    </div>
  )
}