// POST { product } → creates a Razorpay order for the signed-in user at the server's price.
import { PRODUCTS } from '../_shared/razorpay.ts'
import { admin, caller, cors, env, json } from '../_shared/common.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) })
  if (req.method !== 'POST') return json(req, { error: 'POST only' }, 405)
  const user = await caller(req)
  if (!user) return json(req, { error: 'Sign in first.' }, 401)

  const { product } = await req.json().catch(() => ({}))
  const p = PRODUCTS[product as string]
  if (!p) return json(req, { error: 'Unknown product.' }, 400)

  const db = admin()
  const { data: owned } = await db.from('purchases').select('id').eq('user_id', user.id).eq('product', product).eq('status', 'paid').maybeSingle()
  if (owned) return json(req, { error: 'You already have this.' }, 409)

  const keyId = env('RAZORPAY_KEY_ID')
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${keyId}:${env('RAZORPAY_KEY_SECRET')}`), 'content-type': 'application/json' },
    body: JSON.stringify({ amount: p.amount_paise, currency: 'INR', receipt: `${product}-${Date.now()}`.slice(0, 40), notes: { user_id: user.id, product } }),
  })
  if (!res.ok) return json(req, { error: 'Could not start the payment. Try again.' }, 502)
  const order = await res.json()

  const { error } = await db.from('purchases').insert({ user_id: user.id, product, amount_paise: p.amount_paise, razorpay_order_id: order.id })
  if (error) return json(req, { error: 'Could not record the order.' }, 500)

  return json(req, { order_id: order.id, amount: p.amount_paise, currency: 'INR', key_id: keyId, name: p.name })
})
