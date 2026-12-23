// SERVER ONLY. Never import this from a "use client" file.
import { createClient } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'crypto'

export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false }
  })

export async function razorpay(path: string, body?: object) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  })
  if (!res.ok) throw new Error(`Razorpay error ${res.status}: ${await res.text()}`)
  return res.json()
}

export function validSignature(data: string, signature: string, secret: string) {
  const expected = Buffer.from(createHmac('sha256', secret).update(data).digest('hex'))
  const received = Buffer.from(signature)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

// Safe to call twice: the database credits each order only once
export async function fulfil(p: { id: string; order_id: string; amount: number; currency: string }) {
  const { error } = await admin().rpc('fulfil_payment_order', {
    p_provider_order_id: p.order_id, p_payment_id: p.id,
    p_amount_paise: p.amount, p_currency: p.currency
  })
  if (error) throw error
}
