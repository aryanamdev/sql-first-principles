import { expect, test } from 'vitest'
import { userMd } from '../src/ui/userMd'
test('memo markdown is inert', () => {
  const h = userMd('**ok** <img src=x onerror=alert(1)> [click](javascript:alert(1)) ![a](http://evil/x.png) <script>alert(1)</script>').__html
  expect(h).toContain('<strong>ok</strong>')
  expect(h).not.toMatch(/<(img|script|a)\b/)
})
