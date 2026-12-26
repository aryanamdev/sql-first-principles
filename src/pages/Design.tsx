// The design system, rendered with the real tokens and classes, so it can never drift from the app.
// Written rules live in docs/design-system.md.
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'

const COLORS: [string, string][] = [
  ['--bg', 'Page background'], ['--surface', 'Cards, inputs'], ['--surface-2', 'Raised areas'], ['--sunken', 'Wells, chips, tracks'],
  ['--ink', 'Text, headings'], ['--ink-2', 'Body text'], ['--muted', 'Secondary text'], ['--line', 'Borders'], ['--line-2', 'Strong borders'],
  ['--accent', 'Green: links, primary action, focus'], ['--accent-soft', 'Accent backgrounds'], ['--mark', 'Soft green: open now, selection'],
  ['--ok', 'Correct, live'], ['--ok-soft', ''], ['--bad', 'Wrong, destructive'], ['--bad-soft', ''], ['--warn', 'Caution'], ['--warn-soft', ''],
  ['--code-bg', 'Code'],
]

const TYPE: [string, string, string][] = [
  ['display', 'Bricolage Grotesque 800, 46 to 112px', 'Page titles only'],
  ['h2', 'Bricolage Grotesque 800, 34px', 'Section headings'],
  ['h3', 'Inter 600, 17px', 'Card headings'],
  ['lede', 'Inter 400, 17.5px', 'The paragraph under a title'],
  ['body', 'Inter 400, 16px / 1.6', 'Everything else'],
  ['small', 'Inter 400, 13px', 'Meta, captions'],
  ['eyebrow', 'Inter 500, 14px, muted', 'A status above a title, only when it adds information'],
  ['mono', 'JetBrains Mono', 'Code and query results'],
]

const RULES = [
  ['Flat', 'No gradients, glows, drop shadows or lift-on-hover. Depth comes from a border and a background step.'],
  ['One accent', 'Dark green means "you can act here". The soft green tag means "open now" and nothing else. Red means wrong, always with words, never colour alone.'],
  ['Notes, not decoration', "Structure follows the content: a labelled box for a page's facts, a numbered sequence for ordered steps, hairlines between rows. Serif for headings, sans for reading."],
  ['Words first', 'A clear sentence beats an icon. Icons support labels, they never replace them.'],
  ['Calm motion', 'Only to show change (progress, a row moving). 150 to 600ms, and off with reduced motion.'],
  ['Readable', 'Body text at least 15px, lines under 70 characters, contrast at WCAG AA in both themes.'],
  ['Honest states', 'Every action has a loading, success and error state. "Coming soon" is greyed, never hidden behind a click.'],
]

export function DesignSystem() {
  return (
    <main className="page ds">
      <section className="page-head">
        <h1 className="display">Design system</h1>
        <p className="lede">Maximalist frame, calm reading. Every screen is built from these parts. The page uses the live tokens, so switch the theme to see dark mode.</p>
      </section>

      <section className="section">
        <h2>Principles</h2>
        <div className="ds-rules">{RULES.map(([t, d]) => <div key={t} className="card"><b>{t}</b><p className="muted small">{d}</p></div>)}</div>
      </section>

      <section className="section">
        <h2>Logo</h2>
        <div className="row gap ds-logo"><Logo size={96} /><Logo size={48} /><Logo size={24} /><Logo size={16} /><span className="brand-name" style={{ fontSize: 28 }}>Day Zero</span></div>
        <p className="muted">A zero with the day rising inside it: the day before your first day at work. Green tile, white zero and horizon, a warm sun. Keep it on its tile; don't recolour, stretch or add effects. The file is <code>/logo.svg</code>.</p>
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
              <small className="muted">{spec}. {use}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Space and shape</h2>
        <p className="muted">Spacing steps: 4, 8, 12, 16, 24, 40, 56px. Radius follows hierarchy: <code>--r-xs</code> 4px for tags and the title block, <code>--r-s</code> 8px for inputs, <code>--r</code> 10px for buttons and rows, <code>--r-l</code> 12px for panels. Page width 1180px with 28px gutters.</p>
        <div className="row gap">{['--r-xs', '--r-s', '--r', '--r-l'].map((r) => <div key={r} className="ds-radius" style={{ borderRadius: `var(${r})` }}><code>{r}</code></div>)}</div>
      </section>

      <section className="section">
        <h2>Components</h2>
        <div className="ds-grid">
          <div className="card ds-demo">
            <h3>Buttons</h3>
            <div className="row gap-s"><button className="btn btn-primary">Primary</button><button className="btn btn-secondary">Secondary</button><button className="btn btn-ghost">Ghost</button><button className="btn btn-danger">Danger</button></div>
            <div className="row gap-s"><button className="btn btn-primary btn-sm">Small</button><button className="btn btn-primary btn-lg">Large</button><button className="btn btn-primary" disabled>Disabled</button></div>
            <p className="small muted">One primary button per view. Labels are verbs that say what happens: "Run query", not "OK". No arrows.</p>
          </div>
          <div className="card ds-demo">
            <h3>Badges and chips</h3>
            <div className="row gap-s"><mark className="open">Open now</mark><span className="badge badge-live">Live</span><span className="badge">Coming soon</span><span className="chip">Data Analyst</span><span className="chip accent">Selected</span></div>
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
            <h3>Title block</h3>
            <dl className="title-block" style={{ margin: 0, gridTemplateColumns: '1fr 1fr' }}>
              <div><dt>Length</dt><dd>16 weeks</dd></div><div style={{ borderRight: 0 }}><dt>Status</dt><dd><mark className="open">Open now</mark></dd></div>
              <div className="wide"><dt>Prepares you for</dt><dd>Data Analyst, Business Analyst</dd></div>
            </dl>
            <p className="small muted">The facts about a track or course, labelled. Use it once per page, at the top.</p>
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
