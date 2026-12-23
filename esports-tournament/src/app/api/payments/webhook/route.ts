import { fulfil, validSignature } from '@/lib/payments-server'

// Razorpay calls this even if the user closes the tab after paying
export async function POST(req: Request) {
  const raw = await req.text()
  const signature = req.headers.get('x-razorpay-signature') ?? ''
  if (!validSignature(raw, signature, process.env.RAZORPAY_WEBHOOK_SECRET!))
    return new Response('Bad signature', { status: 400 })

  const event = JSON.parse(raw)
  if (event.event === 'payment.captured') {
    try {
      await fulfil(event.payload.payment.entity)
    } catch (err) {
      console.error(err)
      return new Response('Retry later', { status: 500 })
    }
  }
  return new Response('OK')
}
