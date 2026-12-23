"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

const inputClass = "w-full bg-[#1a1a1a] border border-[#27272a] focus:border-orange-500 rounded-lg px-4 py-3 text-white outline-none"

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Show the reason if Google or an email link sends the user back with an error
  useEffect(() => {
    const params = new URLSearchParams(window.location.search || window.location.hash.slice(1))
    const message = params.get('error_description')
    if (message) setError(message)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    if (isRegister && password !== confirm) return setError('Passwords do not match.')
    setLoading(true)

    // On success ClientLayout sees the session and opens the dashboard
    if (isRegister) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}/login` }
      })
      if (error) setError(error.message)
      else if (data.user?.identities?.length === 0) setError('This email is already registered. Please log in.')
      else if (!data.session) setNotice('Check your email and click the confirmation link, then log in.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    }
    setLoading(false)
  }

  async function handleGoogle() {
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/login` }
    })
    if (error) setError(error.message)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-[#111111] border border-[#27272a] p-8 rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img src="/logo.png" alt="TiBXeN" className="h-24 w-auto object-contain mb-4" />
          <p className="text-gray-400 font-medium">
            {isRegister ? 'Create your account' : 'Log in to manage your tournaments'}
          </p>
        </div>

        {error && <p className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-lg mb-4 text-sm text-center">{error}</p>}
        {notice && <p className="bg-green-500/10 border border-green-500/50 text-green-500 p-3 rounded-lg mb-4 text-sm text-center">{notice}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={inputClass} />
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete={isRegister ? 'new-password' : 'current-password'} className={inputClass} />
          {isRegister && (
            <input type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" autoComplete="new-password" className={inputClass} />
          )}
          {!isRegister && (
            <Link href="/forgot-password" className="block text-right text-sm text-gray-400 hover:text-orange-500">Forgot password?</Link>
          )}
          <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg disabled:opacity-50">
            {loading ? 'PLEASE WAIT...' : isRegister ? 'REGISTER' : 'LOG IN'}
          </button>
        </form>

        <p className="text-center text-gray-600 text-xs my-4">OR</p>
        <button type="button" onClick={handleGoogle} className="w-full bg-white hover:bg-gray-200 text-black font-bold py-3 rounded-lg">
          {isRegister ? 'Sign up with Google' : 'Log in with Google'}
        </button>

        <p className="mt-6 text-center text-sm text-gray-500">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link href={isRegister ? '/login' : '/register'} className="text-orange-500 font-bold">
            {isRegister ? 'Log in' : 'Register'}
          </Link>
        </p>
      </div>
    </div>
  )
}
