// Track Pass purchases with Razorpay Checkout. Prices live on the server (supabase/functions/_shared/razorpay.ts);
// this file only shows them. Paid content is gated only when VITE_PAYMENTS=on, so nothing locks before payments work.
import type { User } from '@supabase/supabase-js'
import { supabase } from './auth'

export const PASS = { product: 'data-analyst-pass', rupees: 2999, name: 'Data Analyst Track Pass' } as const
export const PAYMENTS_ON = !!supabase && import.meta.env.VITE_PAYMENTS === 'on'

/** Products this learner has paid for. */
export async function ownedProducts(): Promise<string[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('purchases').select('product').eq('status', 'paid')
  if (error) throw error
  return data.map((r) => r.product as string)
}

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
type RazorpayCtor = new (o: Record<string, unknown>) => { open: () => void; on: (e: string, f: (r: { error?: { description?: string } }) => void) => void }
declare global { interface Window { Razorpay?: RazorpayCtor } }

let script: Promise<void> | null = null
const loadCheckout = () => (script ??= new Promise<void>((resolve, reject) => {
  const s = document.createElement('script')
  s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => resolve()
  s.onerror = () => { script = null; reject(new Error('Could not load the payment window. Check your connection.')) }
  document.head.appendChild(s)
}))

/** Opens Razorpay Checkout. Resolves true when paid and verified, false if the learner closed the window. */
export async function buy(product: string, user: User): Promise<boolean> {
  await loadCheckout()
  const { data: order, error } = await supabase!.functions.invoke('create-order', { body: { product } })
  if (error) throw new Error((await error.context?.json?.().catch(() => null))?.error ?? 'Could not start the payment.')

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: 'First Principles',
      description: order.name,
      prefill: { name: user.user_metadata?.full_name ?? '', email: user.email ?? '' },
      theme: { color: '#2952e3' },
      handler: async (r: RazorpayResponse) => {
        const { error: e } = await supabase!.functions.invoke('verify-payment', { body: r })
        if (e) reject(new Error('Payment received but not yet confirmed. It will unlock within a few minutes; refresh this page.'))
        else resolve(true)
      },
      modal: { ondismiss: () => resolve(false) },
    })
    rzp.on('payment.failed', (r) => reject(new Error(r.error?.description ?? 'The payment failed. No money was taken.')))
    rzp.open()
  })
}
