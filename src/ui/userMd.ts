// Markdown written by learners (memos) is shown on public pages, so it gets a locked-down renderer:
// HTML is escaped, links and images become plain text. Only formatting survives.
import { Marked } from 'marked'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const safe = new Marked({
  gfm: true,
  renderer: {
    html: ({ text }) => esc(text),
    link({ tokens }) { return this.parser.parseInline(tokens) },
    image: ({ text }) => esc(text),
  },
})

export const userMd = (s: string) => ({ __html: safe.parse(s, { async: false }) })
