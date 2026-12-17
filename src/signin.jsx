import { useState } from 'react'
import { supabase } from './supabase'

export default function SignUp() {
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const hoursAgo = Number(f.days) * 24 + Number(f.hours)
    const lastTexted = new Date(Date.now() - hoursAgo * 3600000)

    setMessage('Signing up...')
    const { error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: {
        data: { display_name: f.name, last_texted_at: lastTexted.toISOString() }
      }
    })
    setMessage(error ? error.message : "You're in! Don't text them.")
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h1>Create your account</h1>
      <label>Username <input name="name" required /></label>
      <label>Email <input name="email" type="email" required /></label>
      <label>Password <input name="password" type="password" minLength={6} required /></label>
      <label>Days since last text <input name="days" type="number" min="0" defaultValue="0" /></label>
      <label>Plus hours <input name="hours" type="number" min="0" max="23" defaultValue="0" /></label>
      <button>Sign up</button>
      <p>{message}</p>
    </form>
  )
}