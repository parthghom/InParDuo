"use client"
import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    })
    setMessage(error ? error.message : 'If that email has an account, a reset link is on its way.')
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-[#111111] border border-[#27272a] p-8 rounded-xl w-full max-w-md space-y-4">
        <h1 className="text-xl font-bold text-orange-500">Reset your password</h1>
        {message && <p className="text-cyan-400 text-sm">{message}</p>}
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-[#1a1a1a] border border-[#27272a] rounded-lg px-4 py-3 outline-none focus:border-orange-500" />
        <button disabled={loading} className="w-full bg-orange-500 text-white font-bold py-3 rounded-lg disabled:opacity-50">
          {loading ? 'SENDING...' : 'SEND RESET LINK'}
        </button>
        <Link href="/login" className="block text-center text-sm text-gray-500">Back to log in</Link>
      </form>
    </div>
  )
}
