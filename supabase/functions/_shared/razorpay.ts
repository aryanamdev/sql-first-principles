// Shared by the payment edge functions (Deno) and the tests (Node). Web Crypto only, no runtime-specific APIs.

/** What can be bought, and for how much. The browser never sends a price; the server looks it up here. */
export const PRODUCTS: Record<string, { name: string; amount_paise: number }> = {
  'data-analyst-pass': { name: 'Data Analyst Track Pass', amount_paise: 299900 },
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)))
}

/** Constant-time comparison of two hex strings. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Checkout signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret). */
export async function validPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string) {
  return safeEqual(await hmacSha256Hex(keySecret, `${orderId}|${paymentId}`), signature)
}

/** Webhook signature: HMAC-SHA256(raw body, webhook_secret). */
export async function validWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
  return safeEqual(await hmacSha256Hex(webhookSecret, rawBody), signature)
}
