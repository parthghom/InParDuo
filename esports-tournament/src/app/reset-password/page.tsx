"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

const inputClass = "w-full bg-[#1a1a1a] border border-[#27272a] rounded-lg px-4 py-3 outline-none focus:border-orange-500"

export default function ResetPassword() {
  const router = useRouter()
  const [ready, setReady] = useState<boolean | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  // The emailed link signs the user in, so there must be a session here
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) return setError('Passwords do not match.')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) setError(error.message)
    else router.replace('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-[#111111] border border-[#27272a] p-8 rounded-xl w-full max-w-md">
        <h1 className="text-xl font-bold text-orange-500 mb-4">Choose a new password</h1>
        {ready === false && (
          <p className="text-red-500 text-sm">This link is invalid or has expired. <Link href="/forgot-password" className="underline">Request a new one</Link>.</p>
        )}
        {ready && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className={inputClass} />
            <input type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" className={inputClass} />
            <button className="w-full bg-orange-500 text-white font-bold py-3 rounded-lg">SAVE PASSWORD</button>
          </form>
        )}
      </div>
    </div>
  )
}
