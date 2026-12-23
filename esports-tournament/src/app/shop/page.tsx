"use client"
import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { supabase } from '@/lib/supabase'

const card = "bg-[#111111] border border-[#27272a] rounded-xl p-6 text-center"
const button = "mt-4 w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-lg disabled:opacity-40"

export default function Shop() {
  const [wallet, setWallet] = useState({ inparkens: 0, table_credits: 0 })
  const [packs, setPacks] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const requestIds = useRef<Record<string, string>>({})

  async function load() {
    const [w, p, i] = await Promise.all([
      supabase.from('wallets').select('inparkens, table_credits').single(),
      supabase.from('token_packs').select('*').order('price_paise'),
      supabase.from('shop_items').select('*').order('price_tokens')
    ])
    if (w.data) setWallet(w.data)
    if (p.data) setPacks(p.data)
    if (i.data) setItems(i.data)
    if (w.error || p.error || i.error) setMessage('Could not load the shop. Please refresh.')
  }

  useEffect(() => { load() }, [])

  async function buyPack(packId: string) {
    setBusy(true)
    setMessage('')
    try {
      const RazorpayCheckout = (window as any).Razorpay
      if (!RazorpayCheckout) throw new Error('Payment window is still loading. Try again.')
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/payments/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ packId })
      })
      const order = await res.json()
      if (!res.ok) throw new Error(order.error)

      new RazorpayCheckout({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
        name: 'InParDuo', description: 'InParKens',
        prefill: { email: session?.user.email },
        handler: async (response: any) => {
          const check = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response)
          })
          const result = await check.json()
          setMessage(result.ok ? 'InParKens added!' : result.error ?? 'Payment is processing. Refresh in a minute.')
          await load()
          setBusy(false)
        },
        modal: { ondismiss: () => setBusy(false) }
      }).open()
    } catch (err: any) {
      setMessage(err.message)
      setBusy(false)
    }
  }

  async function buyCredits(itemId: string) {
    setBusy(true)
    setMessage('')
    // Keep the same id on a retry so the user is never charged twice
    requestIds.current[itemId] ??= crypto.randomUUID()
    const { error } = await supabase.rpc('buy_table_credits', { p_item_id: itemId, p_request_id: requestIds.current[itemId] })
    if (error) setMessage(error.message.includes('NOT_ENOUGH') ? 'Not enough InParKens.' : error.message)
    else {
      delete requestIds.current[itemId]
      setMessage('Table credits added!')
      await load()
    }
    setBusy(false)
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div>
        <h1 className="text-3xl font-black italic uppercase text-orange-500">InParKens Shop</h1>
        <p className="text-gray-400 mt-2">Balance: <b className="text-white">{wallet.inparkens} InParKens</b> · Table credits: <b className="text-white">{wallet.table_credits}</b></p>
        {message && <p className="mt-3 text-cyan-400 font-semibold">{message}</p>}
      </div>

      <h2 className="text-xl font-bold">Buy InParKens</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {packs.map((p) => (
          <div key={p.id} className={card}>
            <p className="font-bold">{p.name}</p>
            <p className="text-3xl font-black text-orange-500">{p.inparkens} InK</p>
            <button disabled={busy} onClick={() => buyPack(p.id)} className={button}>₹{p.price_paise / 100}</button>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold">Get points table credits</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {items.map((i) => (
          <div key={i.id} className={card}>
            <p className="font-bold">{i.name}</p>
            <button disabled={busy || wallet.inparkens < i.price_tokens} onClick={() => buyCredits(i.id)} className={button}>{i.price_tokens} InK</button>
          </div>
        ))}
      </div>
    </div>
  )
}
