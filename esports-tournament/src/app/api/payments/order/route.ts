import { admin, razorpay } from '@/lib/payments-server'

export async function POST(req: Request) {
  try {
    const db = admin()
    const token = req.headers.get('authorization')?.replace('Bearer ', '')
    const { data: { user } } = await db.auth.getUser(token ?? '')
    if (!user) return Response.json({ error: 'Please log in again.' }, { status: 401 })

    const { packId } = await req.json()
    // The price comes from the database, never from the browser
    const { data: order, error } = await db.rpc('create_payment_order', { p_user_id: user.id, p_pack_id: packId })
    if (error) throw error

    const rzp = await razorpay('orders', { amount: order.amount_paise, currency: order.currency, receipt: order.id })
    const { error: saveError } = await db.from('payment_orders').update({ provider_order_id: rzp.id }).eq('id', order.id)
    if (saveError) throw saveError

    return Response.json({ orderId: rzp.id, amount: rzp.amount, currency: rzp.currency, keyId: process.env.RAZORPAY_KEY_ID })
  } catch (err) {
    console.error(err)
    return Response.json({ error: 'Could not start the payment.' }, { status: 500 })
  }
}
