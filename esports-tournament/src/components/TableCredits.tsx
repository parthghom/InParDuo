"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function TableCredits() {
  const [credits, setCredits] = useState<number | null>(null)

  useEffect(() => {
    supabase.from('wallets').select('table_credits').single()
      .then(({ data }) => { if (data) setCredits(data.table_credits) })
  }, [])

  if (credits === null) return null
  return (
    <p className="text-sm text-gray-400">
      Table credits left: <b className={credits > 0 ? 'text-white' : 'text-red-500'}>{credits}</b>
      {credits === 0 && <Link href="/shop" className="ml-2 text-orange-500 font-bold">Get more</Link>}
    </p>
  )
}
