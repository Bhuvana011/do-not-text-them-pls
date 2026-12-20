import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './style.css'
import IntroSequence from './IntroSequence'
import Login from './login'
import SignUp from './signin'
import Home from './Home'
import Doggo from './Doggo'
import Memories from './Memories'
import Affirmations from './Affirmations'
import Secret from './secret'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<IntroSequence />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/home" element={<Home />} />
        <Route path="/doggo" element={<Doggo />} />
        <Route path="/memories" element={<Memories />} />
        <Route path="/affirmations" element={<Affirmations />} />
        <Route path="/secret" element={<Secret />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)