import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { API_BASE as API } from '../config'
import './Auth.css'

export default function Auth() {
  const [mode, setMode] = useState('signup') // 'signup' | 'signin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState('input') // 'input' | 'verify-code'
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [focusedIdx, setFocusedIdx] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const inputRefs = useRef([])
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { saveTourist, tourist, setSessionFromLogin } = useApp()
  const returnTo = location.state?.from || null

  useEffect(() => {
    if (step === 'verify-code') {
      setTimeout(() => inputRefs.current[0]?.focus(), 50)
    }
  }, [step])

  useEffect(() => {
    const verified = searchParams.get('verified')
    if (verified === '1') {
      setMode('signin')
      setInfo('Email confirmed! Sign in to continue.')
    } else if (verified === '0') {
      setError('Could not verify — try signing up again.')
    }
  }, [searchParams])

  function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) }
  function canSubmit() { return isValidEmail(email) && password.length >= 6 }

  async function signUp() {
    setLoading(true); setError(''); setInfo('')
    try {
      const r = await fetch(`${API}/api/tourist-auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Sign up failed'); return }
      setDigits(['', '', '', '', '', ''])
      setStep('verify-code')
    } catch { setError('Network error — try again.') }
    finally { setLoading(false) }
  }

  async function signIn() {
    setLoading(true); setError(''); setInfo('')
    try {
      const r = await fetch(`${API}/api/tourist-auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Sign in failed'); return }
      localStorage.setItem('gcr_access_token',  d.session.access_token)
      localStorage.setItem('gcr_refresh_token', d.session.refresh_token)
      localStorage.setItem('gcr_expires_at',    String(d.session.expires_at || ''))
      localStorage.setItem('gcr_user_id',       d.user.id)
      localStorage.setItem('gcr_user_email',    d.user.email)
      const pending = sessionStorage.getItem('gcr_pending_invite')
      if (pending) {
        sessionStorage.removeItem('gcr_pending_invite')
        navigate('/join?t=' + encodeURIComponent(pending), { replace: true })
        return
      }
      const profile = await setSessionFromLogin?.(d)
      const complete = profile?.setupComplete || profile?.setup_complete
      if (!complete) { navigate('/setup/name', { replace: true }); return }
      navigate(returnTo || '/home', { replace: true })
    } catch { setError('Network error — try again.') }
    finally { setLoading(false) }
  }

  async function forgotPassword() {
    if (!isValidEmail(email)) { setError('Enter your email first, then tap Forgot.'); return }
    setLoading(true); setError(''); setInfo('')
    try {
      const r = await fetch(`${API}/api/tourist-auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Request failed'); return }
      setInfo(d.message || 'Password reset email sent.')
    } catch { setError('Network error — try again.') }
    finally { setLoading(false) }
  }

  async function resendCode() {
    setLoading(true); setError(''); setInfo('')
    try {
      const r = await fetch(`${API}/api/tourist-auth/resend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Failed to resend'); return }
      setInfo(d.message || 'New code sent.')
    } catch { setError('Network error — try again.') }
    finally { setLoading(false) }
  }

  function handleDigit(i, val) {
    const d = [...digits]
    d[i] = val.replace(/\D/g, '').slice(-1)
    setDigits(d)
    if (d[i] && i < 5) inputRefs.current[i + 1]?.focus()
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      inputRefs.current[i - 1]?.focus()
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const d = Array(6).fill('').map((_, i) => pasted[i] || '')
    setDigits(d)
    inputRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  async function verifyCode() {
    const code = digits.join('')
    if (code.length < 6) return
    setLoading(true); setError(''); setInfo('')
    try {
      const r = await fetch(`${API}/api/tourist-auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Invalid code — check and try again.'); return }
      await signIn()
    } catch { setError('Network error — try again.') }
    finally { setLoading(false) }
  }

  return (
    <div className="auth-page page">
      <div className="auth-bg">
        <img src="https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=800&q=80" alt="" />
        <div className="auth-overlay" />
      </div>

      <div className="auth-content">
        <button className="back-btn" onClick={() => step === 'verify-code' ? setStep('input') : navigate('/')}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={20} height={20}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="auth-logo">🌊 Gulf Coast Radar</div>

        {step === 'input' ? (
          <div className="auth-form animate-fade-up">
            <h2>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
            <p>{mode === 'signup' ? 'Save your trip across devices with an email + password.' : 'Sign in to see your saved places & itinerary.'}</p>

            <div className="auth-mode-toggle">
              <button className={`mode-btn ${mode === 'signup' ? 'active' : ''}`} onClick={() => { setMode('signup'); setError(''); setInfo('') }}>
                Sign Up
              </button>
              <button className={`mode-btn ${mode === 'signin' ? 'active' : ''}`} onClick={() => { setMode('signin'); setError(''); setInfo('') }}>
                Sign In
              </button>
            </div>

            <input
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="setup-input"
              style={{ fontSize: '17px' }}
              autoFocus
              autoComplete="email"
            />

            <input
              type="password"
              placeholder="Password (6+ characters)"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="setup-input"
              style={{ fontSize: '17px', marginTop: 12 }}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />

            {error && (
              <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#fca5a5', marginTop: 12 }}>
                {error}
              </div>
            )}
            {info && (
              <div style={{ background: 'rgba(34,197,94,.1)', border: '1px solid rgba(34,197,94,.3)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#86efac', marginTop: 12 }}>
                {info}
              </div>
            )}

            <button
              className="btn-primary"
              onClick={mode === 'signup' ? signUp : signIn}
              disabled={!canSubmit() || loading}
              style={{ marginTop: 16 }}
            >
              {loading ? 'Working…' : mode === 'signup' ? 'Create Account →' : 'Sign In →'}
            </button>

            {mode === 'signin' && (
              <button className="resend-btn" onClick={forgotPassword} disabled={loading}>
                Forgot password?
              </button>
            )}

            <p className="auth-legal">
              By continuing, you agree to our{' '}
              <Link to="/terms" style={{ color: '#7c6af7' }}>Terms</Link> and{' '}
              <Link to="/privacy" style={{ color: '#7c6af7' }}>Privacy Policy</Link>.
            </p>
          </div>
        ) : (
          <div className="auth-form animate-fade-up">
            <h2>Check your email 📬</h2>
            <p>We sent a 6-digit code to <strong style={{ color: 'white' }}>{email}</strong>.</p>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,.6)', marginTop: 6 }}>
              Enter it below — no need to leave this page.
            </p>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 28 }}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={el => inputRefs.current[i] = el}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={e => handleDigit(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  onFocus={() => setFocusedIdx(i)}
                  onBlur={() => setFocusedIdx(null)}
                  style={{
                    width: 44, height: 54, textAlign: 'center', fontSize: 26, fontWeight: 700,
                    background: 'rgba(255,255,255,0.12)',
                    border: `2px solid ${focusedIdx === i ? '#0ea5e9' : 'rgba(255,255,255,0.25)'}`,
                    borderRadius: 10, color: 'white', outline: 'none', caretColor: 'transparent',
                    transition: 'border-color 0.15s',
                  }}
                />
              ))}
            </div>

            {error && (
              <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#fca5a5', marginTop: 16 }}>
                {error}
              </div>
            )}
            {info && (
              <div style={{ background: 'rgba(34,197,94,.1)', border: '1px solid rgba(34,197,94,.3)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#86efac', marginTop: 16 }}>
                {info}
              </div>
            )}

            <button
              className="btn-primary"
              onClick={verifyCode}
              disabled={digits.join('').length < 6 || loading}
              style={{ marginTop: 20 }}
            >
              {loading ? 'Verifying…' : 'Verify & Sign In →'}
            </button>

            <button className="resend-btn" onClick={resendCode} disabled={loading}>
              Resend code
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
