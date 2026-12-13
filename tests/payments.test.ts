import { createHmac } from 'node:crypto'
import { expect, test } from 'vitest'
import { PRODUCTS, validPaymentSignature, validWebhookSignature } from '../supabase/functions/_shared/razorpay'
import { PASS } from '../src/payments'

test('checkout signature: accepts Razorpay\'s, rejects anything else', async () => {
  const secret = 'test_secret', order = 'order_ABC', pay = 'pay_XYZ'
  const good = createHmac('sha256', secret).update(`${order}|${pay}`).digest('hex')
  expect(await validPaymentSignature(order, pay, good, secret)).toBe(true)
  expect(await validPaymentSignature(order, 'pay_OTHER', good, secret)).toBe(false)
  expect(await validPaymentSignature(order, pay, good, 'wrong_secret')).toBe(false)
  expect(await validPaymentSignature(order, pay, '', secret)).toBe(false)
})

test('webhook signature covers the exact raw body', async () => {
  const body = '{"event":"payment.captured"}'
  const sig = createHmac('sha256', 'wh').update(body).digest('hex')
  expect(await validWebhookSignature(body, sig, 'wh')).toBe(true)
  expect(await validWebhookSignature(body + ' ', sig, 'wh')).toBe(false)
})

test('the price shown is the price charged', () => {
  expect(PRODUCTS[PASS.product].amount_paise).toBe(PASS.rupees * 100)
})
