// Razorpay → us, server to server. Backs up verify-payment (e.g. the learner closed the tab right after paying)
// and records refunds. Configure in Razorpay: events payment.captured, order.paid, refund.processed.
import { validWebhookSignature } from '../_shared/razorpay.ts'
import { admin, env } from '../_shared/common.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 })
  const raw = await req.text()
  const sig = req.headers.get('x-razorpay-signature') ?? ''
  if (!(await validWebhookSignature(raw, sig, env('RAZORPAY_WEBHOOK_SECRET')))) return new Response('bad signature', { status: 400 })

  const event = JSON.parse(raw)
  const payment = event.payload?.payment?.entity
  const db = admin()
  if ((event.event === 'payment.captured' || event.event === 'order.paid') && payment?.order_id) {
    await db.from('purchases').update({ status: 'paid', razorpay_payment_id: payment.id, paid_at: new Date().toISOString() })
      .eq('razorpay_order_id', payment.order_id).eq('status', 'created')
  }
  if (event.event === 'refund.processed') {
    const paymentId = event.payload?.refund?.entity?.payment_id
    if (paymentId) await db.from('purchases').update({ status: 'refunded' }).eq('razorpay_payment_id', paymentId)
  }
  return new Response('ok')
})
