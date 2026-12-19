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
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)