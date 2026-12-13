// POST { razorpay_order_id, razorpay_payment_id, razorpay_signature } → marks the caller's order paid if the signature is valid.
import { validPaymentSignature } from '../_shared/razorpay.ts'
import { admin, caller, cors, env, json } from '../_shared/common.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) })
  if (req.method !== 'POST') return json(req, { error: 'POST only' }, 405)
  const user = await caller(req)
  if (!user) return json(req, { error: 'Sign in first.' }, 401)

  const b = await req.json().catch(() => ({}))
  const [orderId, paymentId, signature] = [b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature].map(String)
  if (!(await validPaymentSignature(orderId, paymentId, signature, env('RAZORPAY_KEY_SECRET')))) return json(req, { error: 'Payment could not be verified.' }, 400)

  const { data, error } = await admin().from('purchases')
    .update({ status: 'paid', razorpay_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq('razorpay_order_id', orderId).eq('user_id', user.id).in('status', ['created', 'paid'])
    .select('product').maybeSingle()
  if (error || !data) return json(req, { error: 'Order not found.' }, 404)
  return json(req, { ok: true, product: data.product })
})
