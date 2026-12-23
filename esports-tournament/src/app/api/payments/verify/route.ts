import { fulfil, razorpay, validSignature } from '@/lib/payments-server'

export async function POST(req: Request) {
  try {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await req.json()
    if (!validSignature(`${orderId}|${paymentId}`, String(signature), process.env.RAZORPAY_KEY_SECRET!))
      return Response.json({ error: 'Invalid payment signature.' }, { status: 400 })

    const payment = await razorpay(`payments/${encodeURIComponent(paymentId)}`)
    if (payment.order_id !== orderId) return Response.json({ error: 'Order mismatch.' }, { status: 400 })
    if (payment.status !== 'captured') return Response.json({ pending: true })

    await fulfil(payment)
    return Response.json({ ok: true })
  } catch (err) {
    console.error(err)
    return Response.json({ error: 'Could not confirm the payment yet.' }, { status: 500 })
  }
}
