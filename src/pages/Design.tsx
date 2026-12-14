// The design system, rendered with the real tokens and classes, so it can never drift from the app.
// Written rules live in docs/design-system.md.
import { Icon } from '../ui/Icon'

const COLORS: [string, string][] = [
  ['--bg', 'Page background'], ['--surface', 'Cards, inputs'], ['--surface-2', 'Raised areas'], ['--sunken', 'Wells, chips, tracks'],
  ['--ink', 'Text, headings'], ['--ink-2', 'Body text'], ['--muted', 'Secondary text'], ['--line', 'Borders'], ['--line-2', 'Strong borders'],
  ['--accent', 'Links, primary action, focus'], ['--accent-soft', 'Accent backgrounds'],
  ['--ok', 'Correct, live'], ['--ok-soft', ''], ['--bad', 'Wrong, destructive'], ['--bad-soft', ''], ['--warn', 'Caution'], ['--warn-soft', ''],
  ['--code-bg', 'Code'],
]

const TYPE: [string, string, string][] = [
  ['display', 'Fraunces 600, 32 to 52px', 'Page titles only'],
  ['h2', 'Inter 650, 22px', 'Section headings'],
  ['h3', 'Inter 650, 17px', 'Card headings'],
  ['lede', 'Inter 400, 17.5px', 'The paragraph under a title'],
  ['body', 'Inter 400, 15px / 1.6', 'Everything else'],
  ['small', 'Inter 400, 13px', 'Meta, captions'],
  ['eyebrow', 'Inter 650, 12px caps', 'Labels above titles'],
  ['mono', 'JetBrains Mono', 'Code, results, numbers in tables'],
]

const RULES = [
  ['Flat', 'No gradients, glows, drop shadows or lift-on-hover. Depth comes from a border and a background step.'],
  ['One accent', 'Blue means "you can act here". Green and red mean right and wrong, never decoration.'],
  ['Words first', 'A clear sentence beats an icon. Icons support labels, they never replace them.'],
  ['Calm motion', 'Only to show change (progress, a row moving). 150 to 600ms, and off with reduced motion.'],
  ['Readable', 'Body text at least 15px, lines under 70 characters, contrast at WCAG AA in both themes.'],
  ['Honest states', 'Every action has a loading, success and error state. "Coming soon" is greyed, never hidden behind a click.'],
]

export function DesignSystem() {
  return (
    <main className="page ds">
      <section className="page-head">
        <p className="eyebrow">Design system</p>
        <h1 className="display">Calm, flat, readable.</h1>
        <p className="lede">The rules and parts every screen is built from. This page uses the live tokens, so switch the theme to see dark mode.</p>
      </section>

      <section className="section">
        <h2>Principles</h2>
        <div className="ds-rules">{RULES.map(([t, d]) => <div key={t} className="card"><b>{t}</b><p className="muted small">{d}</p></div>)}</div>
      </section>

      <section className="section">
        <h2>Colour</h2>
        <div className="ds-swatches">
          {COLORS.map(([v, use]) => (
            <div key={v} className="ds-swatch"><i style={{ background: `var(${v})` }} /><code>{v}</code><small className="muted">{use}</small></div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Type</h2>
        <div className="ds-type">
          {TYPE.map(([k, spec, use]) => (
            <div key={k} className="ds-type-row">
              <span className={k === 'body' ? '' : k === 'mono' ? 'tnum' : k}>{k === 'h2' ? <h2>Section heading</h2> : k === 'h3' ? <h3>Card heading</h3> : k === 'mono' ? <code>SELECT count(*)</code> : k === 'display' ? 'Display' : 'The quick analyst checks the denominator.'}</span>
              <small className="muted">{spec} · {use}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Space and shape</h2>
        <p className="muted">Spacing steps: 4, 8, 12, 16, 24, 40, 56px. Radius: <code>--r-s</code> 8px (inputs, chips), <code>--r</code> 12px (rows), <code>--r-l</code> 18px (cards). Page width 1180px with 28px gutters.</p>
        <div className="row gap">{['--r-s', '--r', '--r-l'].map((r) => <div key={r} className="ds-radius" style={{ borderRadius: `var(${r})` }}><code>{r}</code></div>)}</div>
      </section>

      <section className="section">
        <h2>Components</h2>
        <div className="ds-grid">
          <div className="card ds-demo">
            <h3>Buttons</h3>
            <div className="row gap-s"><button className="btn btn-primary">Primary</button><button className="btn btn-secondary">Secondary</button><button className="btn btn-ghost">Ghost</button><button className="btn btn-danger">Danger</button></div>
            <div className="row gap-s"><button className="btn btn-primary btn-sm">Small</button><button className="btn btn-primary btn-lg">Large <Icon name="arrowRight" size={16} /></button><button className="btn btn-primary" disabled>Disabled</button></div>
            <p className="small muted">One primary button per view. Labels are verbs: "Run query", not "OK".</p>
          </div>
          <div className="card ds-demo">
            <h3>Badges and chips</h3>
            <div className="row gap-s"><span className="badge badge-live">Open</span><span className="badge">Coming soon</span><span className="chip">Data Analyst</span><span className="chip accent">Selected</span></div>
            <p className="small muted">Badges show state. Chips show tags or filters.</p>
          </div>
          <div className="card ds-demo">
            <h3>Inputs</h3>
            <div className="row gap-s"><input className="input" placeholder="Your name" aria-label="Example input" /><button className="btn btn-secondary">Save</button></div>
            <p className="small muted">Always a visible label or a clear placeholder plus aria-label.</p>
          </div>
          <div className="card ds-demo">
            <h3>Progress</h3>
            <div className="bar"><i style={{ width: '62%' }} /></div>
            <p className="small muted">Bars for linear progress; the ring for a course total.</p>
          </div>
          <div className="card ds-demo">
            <h3>Feedback</h3>
            <p className="ok small row gap-s"><Icon name="check" size={16} /> Correct. 2,144 rows match.</p>
            <p className="bad small row gap-s"><Icon name="x" size={16} /> Off by 12 rows. Check the join.</p>
            <p className="small muted">Say what happened and what to do next. Never only a colour.</p>
          </div>
          <div className="card ds-demo">
            <h3>Code</h3>
            <pre><code>SELECT city, count(*){'\n'}FROM orders{'\n'}GROUP BY city;</code></pre>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Voice</h2>
        <p className="muted">Plain words, short sentences, second person. Explain why before how. No hype ("supercharge", "unlock"), no em dashes, no exclamation marks in the interface. Numbers in Indian format (₹1,51,460) for money.</p>
      </section>
    </main>
  )
}
