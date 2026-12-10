import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { applyTheme, getTheme } from './theme'

const fmt = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 })
const $ = (n) => fmt.format(n || 0)
const sum = (a, f) => a.reduce((t, x) => t + (+f(x) || 0), 0)
const CAT = { Comida: ['🍽️', '#7ab02f'], Hogar: ['🏠', '#3f7fa6'], 'Servicios públicos': ['💡', '#eab308'], Suscripciones: ['📺', '#4ade80'], Transporte: ['🚙', '#e04a4a'], Salud: ['💊', '#22b8cf'], Urgencias: ['🚨', '#b91c1c'], Ocio: ['🎉', '#5b4fa0'], Ropa: ['🛍️', '#f59e0b'], Tecnología: ['💻', '#0ea5e9'], 'Cuidado personal': ['💇', '#d946ef'], Educación: ['🎓', '#14b8a6'], Mascotas: ['🐾', '#a16207'], Familia: ['👨‍👩‍👧', '#f472b6'], Finanzas: ['🏦', '#2563eb'], Otros: ['❓', '#6b7280'], Deudas: ['💳', '#8b5cf6'], Ahorro: ['🐷', '#2f9e44'] }
const SUBS = {
  Comida: ['Mercado y supermercado', 'Restaurante', 'Domicilios y apps', 'Cafés y snacks', 'Comida en el trabajo'],
  Hogar: ['Arriendo o cuota de vivienda', 'Administración', 'Muebles y reparaciones', 'Aseo y limpieza', 'Decoración'],
  'Servicios públicos': ['Agua', 'Luz', 'Gas natural', 'Aseo y alcantarillado', 'Internet', 'Celular o plan móvil', 'Teléfono fijo', 'TV por cable'],
  Suscripciones: ['Netflix', 'Disney+', 'HBO Max', 'Prime Video', 'Spotify', 'YouTube Premium', 'iCloud o Google One', 'Inteligencia artificial', 'Apps y juegos', 'Otra suscripción'],
  Transporte: ['Gasolina', 'Transporte público', 'Taxi y apps', 'Parqueadero y peajes', 'Mantenimiento del vehículo'],
  Salud: ['Medicinas', 'Citas y exámenes', 'Seguro de salud o EPS', 'Odontología'],
  Urgencias: ['Médica', 'Del hogar', 'Del vehículo', 'Imprevisto'],
  Ocio: ['Salidas y bares', 'Cine y eventos', 'Viajes', 'Videojuegos', 'Deportes y hobbies'],
  Ropa: ['Ropa y calzado', 'Accesorios'],
  Tecnología: ['Celular o computador', 'Accesorios', 'Software y licencias', 'Reparaciones'],
  'Cuidado personal': ['Peluquería y belleza', 'Gimnasio y deporte'],
  Educación: ['Matrícula', 'Cursos', 'Útiles y libros'],
  Mascotas: ['Alimento', 'Veterinaria'],
  Familia: ['Hijos', 'Regalos', 'Ayuda a familiares'],
  Finanzas: ['Comisiones bancarias', 'Impuestos', 'Seguros'],
}
const CUT = { Ocio: 0.3, Ropa: 0.3, Otros: 0.2, Comida: 0.15, Transporte: 0.1, Hogar: 0.05, 'Cuidado personal': 0.25, Mascotas: 0.1, Familia: 0.1, Suscripciones: 0.35, 'Servicios públicos': 0.05, Tecnología: 0.15 }
const CUTSUB = { 'Domicilios y apps': 0.4, Restaurante: 0.3, 'Cafés y snacks': 0.35, 'Salidas y bares': 0.3, 'Taxi y apps': 0.3, Viajes: 0.2, Videojuegos: 0.3, 'Mercado y supermercado': 0.1, Gasolina: 0.1, 'Arriendo o cuota de vivienda': 0, Administración: 0, 'Aseo y alcantarillado': 0, 'TV por cable': 0.5, 'Teléfono fijo': 0.3, Luz: 0.1, Agua: 0.1, 'Gas natural': 0.05, 'Celular o plan móvil': 0.1, 'Streaming y suscripciones': 0.3, 'Servicios públicos': 0.05, 'Internet y celular': 0.05 }
const CATS = Object.keys(CAT).filter((c) => c !== 'Deudas' && c !== 'Ahorro')
const ICON = { grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', bank: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18', out: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9', chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2' }
const Ico = ({ n }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[n]} /></svg>
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const today = () => new Date().toISOString().slice(0, 10)

export default function App() {
  const [session, setSession] = useState(undefined)
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return null
  if (recovery) return <NewPassword onDone={() => setRecovery(false)} />
  return session ? <Dash session={session} /> : <Auth />
}

const STR = [['Muy débil', 'var(--red)'], ['Débil', 'var(--red)'], ['Regular', 'var(--amber)'], ['Buena', 'var(--green)'], ['Fuerte', 'var(--green)']]
const strength = (p) => (p.length >= 8) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + (/[^A-Za-z0-9]/.test(p) || p.length >= 12)
const ES = (m = '') =>
  /already (been )?registered/i.test(m) ? 'Ese correo ya tiene una cuenta. Inicia sesión.'
  : /invalid login/i.test(m) ? 'Correo o contraseña incorrectos.'
  : /not confirmed/i.test(m) ? 'Aún no confirmas tu correo. Revisa tu bandeja y la carpeta de spam.'
  : /rate limit|too many|security purposes/i.test(m) ? 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
  : /at least \d+ char|weak/i.test(m) ? 'La contraseña es muy corta o muy débil.'
  : /valid email|invalid.*email/i.test(m) ? 'Revisa el correo: no parece válido.'
  : /fetch|network/i.test(m) ? 'No hay conexión. Revisa tu internet.'
  : m

function Brand() {
  return (
    <div className="brand">
      <div className="logo2">💸</div>
      <h1>Mi gestor de gastos</h1>
      <p className="mut">Tu salario, tus gastos y tus deudas en un solo lugar.</p>
    </div>
  )
}

function PassField({ label, value, onChange, show, setShow, auto, children }) {
  return (
    <label className="fld"><span>{label}</span>
      <div className="pw">
        <input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={auto} required />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{show ? 'Ocultar' : 'Mostrar'}</button>
      </div>
      {children}
    </label>
  )
}

function Auth() {
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '', pw2: '' })
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setMsg(null) }
  const go = (m) => { setMode(m); setMsg(null) }
  const email = f.email.trim().toLowerCase()
  const st = strength(f.pw)

  const submit = async (e) => {
    e.preventDefault()
    setMsg(null)
    if (mode === 'up') {
      if (f.name.trim().length < 2) return setMsg({ t: 'Escribe tu nombre completo.' })
      if (f.pw.length < 8) return setMsg({ t: 'La contraseña debe tener al menos 8 caracteres.' })
      if (f.pw !== f.pw2) return setMsg({ t: 'Las contraseñas no coinciden.' })
    }
    setBusy(true)
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: f.pw })
        if (error) setMsg({ t: ES(error.message) })
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        setMsg(error ? { t: ES(error.message) } : { ok: true, t: 'Si ese correo tiene cuenta, te enviamos un enlace para crear una nueva contraseña.' })
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: f.pw, options: { data: { full_name: f.name.trim(), phone: f.phone.trim() }, emailRedirectTo: window.location.origin } })
        if (error) setMsg({ t: ES(error.message) })
        else if (data.user && data.user.identities && data.user.identities.length === 0) setMsg({ t: ES('already registered') })
        else if (!data.session) setMode('sent')
      }
    } catch (err) {
      setMsg({ t: ES(String(err.message || err)) })
    }
    setBusy(false)
  }
  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } })
    setMsg(error ? { t: ES(error.message) } : { ok: true, t: 'Listo, te enviamos el correo de nuevo.' })
  }

  if (mode === 'sent') {
    return (
      <main className="auth">
        <Brand />
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.4rem' }}>✉️</div>
          <h2>Revisa tu correo</h2>
          <p className="mut">Te enviamos un enlace de confirmación a <b style={{ color: 'var(--ink)' }}>{email}</b>. Ábrelo para activar tu cuenta y luego inicia sesión. Si no lo ves, mira la carpeta de spam.</p>
          {msg && <p className={msg.ok ? 'ok' : 'err'}>{msg.t}</p>}
          <button className="pri" style={{ width: '100%' }} onClick={() => go('in')}>Ya confirmé, entrar</button>
          <button className="sec" style={{ width: '100%', marginTop: 10 }} onClick={resend}>Reenviar correo</button>
        </div>
      </main>
    )
  }

  return (
    <main className="auth">
      <Brand />
      <form className="card" onSubmit={submit}>
        {mode === 'forgot' ? (
          <><h2>Recupera tu contraseña</h2><p className="mut">Escribe tu correo y te enviamos un enlace para crear una nueva.</p></>
        ) : (
          <div className="seg" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'in'} onClick={() => go('in')}>Entrar</button>
            <button type="button" role="tab" aria-selected={mode === 'up'} onClick={() => go('up')}>Crear cuenta</button>
          </div>
        )}
        {mode === 'up' && <label className="fld"><span>Nombre completo</span><input value={f.name} onChange={set('name')} autoComplete="name" placeholder="Tu nombre" required /></label>}
        <label className="fld"><span>Correo</span><input type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="correo@ejemplo.com" required /></label>
        {mode === 'up' && <label className="fld"><span>Teléfono (opcional)</span><input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="300 000 0000" /></label>}
        {mode !== 'forgot' && (
          <PassField label="Contraseña" value={f.pw} onChange={set('pw')} show={show} setShow={setShow} auto={mode === 'up' ? 'new-password' : 'current-password'}>
            {mode === 'up' && f.pw && (
              <>
                <div className="meter">{[0, 1, 2, 3].map((i) => <i key={i} style={{ background: i < st ? STR[st][1] : undefined }} />)}</div>
                <small className="mut">{STR[st][0]} · usa 8 o más caracteres con mayúsculas, números y símbolos</small>
              </>
            )}
          </PassField>
        )}
        {mode === 'up' && <PassField label="Confirmar contraseña" value={f.pw2} onChange={set('pw2')} show={show} setShow={setShow} auto="new-password" />}
        {msg && <p className={msg.ok ? 'ok' : 'err'} role="alert">{msg.t}</p>}
        <button className="pri" style={{ width: '100%' }} disabled={busy}>{busy ? 'Un momento…' : mode === 'in' ? 'Entrar' : mode === 'up' ? 'Crear mi cuenta' : 'Enviar enlace'}</button>
        {mode === 'in' && <button type="button" className="link" onClick={() => go('forgot')}>¿Olvidaste tu contraseña?</button>}
        {mode === 'forgot' && <button type="button" className="link" onClick={() => go('in')}>Volver a entrar</button>}
      </form>
    </main>
  )
}

function NewPassword({ onDone }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState(null)
  const submit = async (e) => {
    e.preventDefault()
    if (pw.length < 8) return setMsg({ t: 'La contraseña debe tener al menos 8 caracteres.' })
    if (pw !== pw2) return setMsg({ t: 'Las contraseñas no coinciden.' })
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) setMsg({ t: ES(error.message) })
    else onDone()
  }
  return (
    <main className="auth">
      <Brand />
      <form className="card" onSubmit={submit}>
        <h2>Crea tu nueva contraseña</h2>
        <PassField label="Nueva contraseña" value={pw} onChange={(e) => setPw(e.target.value)} show={show} setShow={setShow} auto="new-password" />
        <PassField label="Confirmar contraseña" value={pw2} onChange={(e) => setPw2(e.target.value)} show={show} setShow={setShow} auto="new-password" />
        {msg && <p className="err" role="alert">{msg.t}</p>}
        <button className="pri" style={{ width: '100%' }}>Guardar y entrar</button>
      </form>
    </main>
  )
}

const inRange = (m, st, en) => (!st || m >= st) && (!en || m <= en)
const chargeOn = (c, m) => inRange(m, c.start_month, c.end_month)
const incomeOn = (x, m) => (x.recurring ? inRange(m, x.date.slice(0, 7), x.end_month) : x.date.slice(0, 7) === m)
const cuota = (d, m, pays = []) => {
  const done = pays.filter((p) => p.debt_id === d.id && p.month === m)
  if (done.length) return sum(done, (p) => p.amount)
  const start = (d.created_at || '').slice(0, 7)
  if (/^\d{4}-\d{2}$/.test(start) && m < start) return 0
  if (m < today().slice(0, 7)) return +d.monthly || 0
  const rem = d.total - d.paid
  return rem > 0 && (d.n_left == null || d.n_left > 0) ? Math.min(+d.monthly || 0, rem) : 0
}

function Debt({ d, run, onEdit, month, pays = [] }) {
  const [v, setV] = useState('')
  const rem = Math.max(0, d.total - d.paid), pct = Math.min(100, (d.paid / d.total) * 100)
  const k = DEBT[d.kind || 'otro']
  const paidNow = pays.some((p) => p.debt_id === d.id && p.month === month)
  const payCuota = () => run((async () => {
    const a = await supabase.from('debt_payments').insert({ debt_id: d.id, month, amount: +d.monthly || 0 })
    if (a.error) return a
    return supabase.from('debts').update({ paid: Math.min(d.total, +d.paid + (+d.monthly || 0)), n_left: d.n_left == null ? null : Math.max(0, d.n_left - 1) }).eq('id', d.id)
  })())
  return (
    <div className="debt">
      <div className="h"><div><b>{k[0]} {d.name}</b><div className="mut">{k[1]}{d.due_day ? ` · paga el día ${d.due_day}` : ''}</div></div>
        <span><button className="x" aria-label="Editar" onClick={onEdit}>✎</button><button className="x" aria-label="Quitar" onClick={() => run(supabase.from('debts').delete().eq('id', d.id))}>✕</button></span></div>
      <div className="big">{rem ? $(rem) : 'Pagada'}</div>
      <div className="prog"><span style={{ width: pct + '%' }} /></div>
      <div className="mut" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Cuota {$(d.monthly)}</span><span style={{ color: 'var(--green)' }}>+ {$(d.paid)} pagado</span></div>
      {d.n_total != null && <div className="mut">{d.n_left != null ? `Faltan ${d.n_left} de ${d.n_total} cuotas` : `${d.n_total} cuotas en total`}</div>}
      {rem > 0 && (
        <div className="pay">
          {paidNow ? <span style={{ color: 'var(--green)', fontWeight: 600, alignSelf: 'center' }}>✓ Cuota de este mes pagada</span> : <button className="pri" onClick={payCuota}>Pagar cuota</button>}
          <input type="number" min="1" placeholder="Abono extra" value={v} onChange={(e) => setV(e.target.value)} />
          <button className="sec" onClick={() => { if (+v > 0) { run(supabase.from('debts').update({ paid: Math.min(d.total, +d.paid + +v) }).eq('id', d.id)); setV('') } }}>Abonar</button>
        </div>
      )}
    </div>
  )
}

const TABLE = { variable: 'expenses', fijo: 'charges', deuda: 'debts', ingreso: 'incomes', presupuesto: 'budgets', meta: 'goals' }
const LABEL = { variable: 'Gasto', fijo: 'Fijo', deuda: 'Deuda', ingreso: 'Ingreso extra', cuota: 'Cuota de deuda', presupuesto: 'Presupuesto', meta: 'Meta de ahorro' }
const TABS = [['variable', 'Gasto', '🛒'], ['fijo', 'Fijo', '🔁'], ['deuda', 'Deuda', '💳'], ['ingreso', 'Ingreso', '💰']]
const METHODS = ['Efectivo', 'Débito', 'Crédito', 'Transferencia']
const DEBT = {
  tarjeta: ['💳', 'Tarjeta de crédito', 'Banco (ej. Bancolombia)', 'Saldo de la tarjeta', 'Pago mensual'],
  prestamo: ['🏦', 'Préstamo bancario', 'Banco o entidad', 'Total del préstamo', 'Cuota mensual'],
  personal: ['🤝', 'Préstamo personal', 'Persona (ej. Tío Carlos)', 'Total que debo', 'Cuota mensual'],
  servicio: ['💡', 'Servicio público', 'Empresa (ej. Enel, Vanti)', 'Valor de la factura', 'Valor mensual'],
  vivienda: ['🏠', 'Vivienda o arriendo', 'Entidad o dueño', 'Total que debo', 'Cuota mensual'],
  vehiculo: ['🚗', 'Vehículo', 'Entidad financiera', 'Total que debo', 'Cuota mensual'],
  estudio: ['🎓', 'Educación', 'Institución', 'Total que debo', 'Cuota mensual'],
  otro: ['📌', 'Otra deuda', '¿A quién le debes?', 'Total que debo', 'Cuota mensual'],
}

function Chips({ opts, val, set, render, off }) {
  return (
    <div className="chips">
      {opts.map((o) => <button type="button" className="chip" key={o} aria-pressed={val === o} onClick={() => set(off && val === o ? '' : o)}>{render ? render(o) : o}</button>)}
    </div>
  )
}

function EntryModal({ run, onClose, edit: ed, history, budgets = [] }) {
  const edit = ed && ed.row ? ed : null
  const forced = ed && !ed.row ? ed.type : null
  const r = edit ? edit.row : {}
  const [kind, setKind] = useState(edit ? edit.type : forced || 'variable')
  const [cat, setCat] = useState((r.category || 'Comida').split(' › ')[0])
  const [sub, setSub] = useState((r.category || '').split(' › ')[1] || '')
  const [method, setMethod] = useState(r.method || '')
  const [dk, setDk] = useState(r.kind || 'tarjeta')
  const [date, setDate] = useState(r.date || today())
  const [amount, setAmount] = useState(r.amount || r.total || r.target || '')
  const [name, setName] = useState(r.description || r.name || '')
  const [hint, setHint] = useState('')
  const [rec, setRec] = useState(!!r.recurring)
  const touched = useRef({ amount: false, name: false })
  const yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10)

  const pick = (c, s) => {
    setCat(c); setSub(s)
    if (edit) return
    const last = history.find((h) => h.category === (s ? `${c} › ${s}` : c))
    if (!touched.current.amount) { setAmount(last ? last.amount : ''); setHint(last ? `Último valor en ${s || c}: ${$(last.amount)}` : '') }
    if (!touched.current.name) setName(s)
  }
  const submit = (e) => {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.currentTarget))
    const category = sub ? `${cat} › ${sub}` : cat
    const build = () => {
      if (kind === 'variable') return { description: name, amount: +amount, category, date, method: method || null, note: v.note || null }
      if (kind === 'fijo') return { name, amount: +amount, category, day: +v.day, start_month: v.start || null, end_month: v.end || null, method: method || null, note: v.note || null }
      if (kind === 'ingreso') return { name, amount: +amount, date, recurring: rec, end_month: rec ? v.end || null : null }
      if (kind === 'presupuesto') return { category: cat, amount: +amount }
      if (kind === 'meta') return { name, target: +amount, saved: +v.saved || 0, deadline: v.deadline || null }
      const nt = v.ntotal === '' ? null : +v.ntotal, nl = v.nleft === '' ? null : +v.nleft
      const paid = edit ? Math.min(+amount, +v.paid || 0) : nt != null && nl != null && nt > nl ? Math.min(+amount, (+v.monthly || 0) * (nt - nl)) : 0
      return { name, total: +amount, monthly: +v.monthly || 0, rate: +v.rate || 0, kind: dk, due_day: +v.due || null, n_total: nt, n_left: nl, paid }
    }
    const t = supabase.from(TABLE[kind])
    const dup = kind === 'presupuesto' && !edit ? budgets.find((b) => b.category === cat) : null
    run(edit || dup ? t.update(build()).eq('id', (edit ? r : dup).id) : t.insert(build()))
    onClose()
  }
  const D = DEBT[dk]
  const ph = { variable: '¿En qué gastaste? (ej. Mercado)', fijo: 'Ej. Arriendo, Netflix, Gimnasio', deuda: D[2], ingreso: 'Ej. Freelance, venta, bono', meta: 'Ej. Vacaciones, fondo de emergencia' }
  const when = (
    <label className="fld"><span>Fecha</span>
      <div className="dates">
        <button type="button" className="chip" aria-pressed={date === today()} onClick={() => setDate(today())}>Hoy</button>
        <button type="button" className="chip" aria-pressed={date === yest} onClick={() => setDate(yest)}>Ayer</button>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
    </label>
  )
  return (
    <div className="modal" onClick={onClose}>
      <div className="card sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={edit ? 'Editar' : 'Agregar'}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>{edit ? 'Editar ' : 'Agregar '}{edit || forced ? LABEL[kind].toLowerCase() : ''}</h2><button className="x" onClick={onClose} aria-label="Cerrar">✕</button></div>
        {!edit && !forced && <div className="tabs4">{TABS.map(([k, l, e]) => <button key={k} type="button" aria-selected={kind === k} onClick={() => setKind(k)}><span>{e}</span>{l}</button>)}</div>}
        <form className="ef" onSubmit={submit} key={kind} style={{ marginTop: edit ? 14 : 0 }}>
          {kind === 'deuda' && (
            <div className="fld"><span>Tipo de deuda</span>
              <Chips opts={Object.keys(DEBT)} val={dk} set={setDk} render={(k) => DEBT[k][0] + ' ' + DEBT[k][1]} />
            </div>
          )}
          {(kind === 'variable' || kind === 'fijo' || kind === 'presupuesto') && <div className="fld"><span>Categoría</span><Chips opts={CATS} val={cat} set={(c) => (kind === 'presupuesto' ? setCat(c) : pick(c, ''))} render={(c) => CAT[c][0] + ' ' + c} /></div>}
          {(kind === 'variable' || kind === 'fijo') && SUBS[cat] && <div className="fld"><span>Detalle de {cat.toLowerCase()} (opcional)</span><Chips opts={SUBS[cat]} val={sub} set={(s) => pick(cat, s)} off /></div>}
          <label className="fld"><span>{kind === 'deuda' ? D[3] : kind === 'ingreso' ? 'Valor recibido' : kind === 'presupuesto' ? 'Límite mensual' : kind === 'meta' ? 'Valor de la meta' : 'Valor'}</span>
            <div className="amt-in"><span>$</span><input name="amount" type="number" min="1" step="any" placeholder="0" value={amount} onChange={(e) => { touched.current.amount = true; setAmount(e.target.value); setHint('') }} required autoFocus /></div>
            {hint && <small className="mut">{hint}</small>}
          </label>
          {kind !== 'presupuesto' && <label className="fld"><span>{kind === 'deuda' ? 'Entidad' : 'Nombre'}</span><input name="name" placeholder={ph[kind]} value={name} onChange={(e) => { touched.current.name = true; setName(e.target.value) }} required /></label>}
          {kind === 'meta' && <div className="two"><label className="fld"><span>Ya tengo ahorrado</span><input name="saved" type="number" min="0" step="any" defaultValue={r.saved ?? 0} /></label><label className="fld"><span>Fecha límite (opcional)</span><input name="deadline" type="date" defaultValue={r.deadline || ''} /></label></div>}
          {(kind === 'variable' || kind === 'ingreso') && when}
          {kind === 'ingreso' && <div className="fld"><span>¿Se repite?</span><Chips opts={['Solo este mes', 'Cada mes']} val={rec ? 'Cada mes' : 'Solo este mes'} set={(x) => setRec(x === 'Cada mes')} /></div>}
          {kind === 'ingreso' && rec && <label className="fld"><span>Hasta qué mes (opcional)</span><input name="end" type="month" defaultValue={r.end_month || ''} /></label>}
          {kind === 'fijo' && <label className="fld"><span>Día del mes en que se cobra</span><input name="day" type="number" min="1" max="31" placeholder="Ej. 5" defaultValue={r.day || ''} required /></label>}
          {kind === 'fijo' && <div className="two"><label className="fld"><span>Desde (mes)</span><input name="start" type="month" defaultValue={r.start_month || today().slice(0, 7)} /></label><label className="fld"><span>Hasta (opcional)</span><input name="end" type="month" defaultValue={r.end_month || ''} /></label></div>}
          {(kind === 'variable' || kind === 'fijo') && <div className="fld"><span>Medio de pago (opcional)</span><Chips opts={METHODS} val={method} set={setMethod} off /></div>}
          {(kind === 'variable' || kind === 'fijo') && <label className="fld"><span>Nota (opcional)</span><input name="note" placeholder="Algo para recordar" defaultValue={r.note || ''} /></label>}
          {kind === 'deuda' && (
            <>
              <div className="two">
                <label className="fld"><span>{D[4]}</span><input name="monthly" type="number" min="0" step="any" placeholder="0" defaultValue={r.monthly ?? ''} required /></label>
                <label className="fld"><span>Día de pago</span><input name="due" type="number" min="1" max="31" placeholder="Ej. 15" defaultValue={r.due_day || ''} /></label>
              </div>
              <div className="two">
                <label className="fld"><span>Cuotas totales</span><input name="ntotal" type="number" min="1" placeholder="Ej. 24" defaultValue={r.n_total ?? ''} /></label>
                <label className="fld"><span>Cuotas que faltan</span><input name="nleft" type="number" min="0" placeholder="Ej. 16" defaultValue={r.n_left ?? ''} /></label>
              </div>
              <div className="two">
                <label className="fld"><span>Interés anual % (opcional)</span><input name="rate" type="number" min="0" step="any" placeholder="0" defaultValue={r.rate || ''} /></label>
                {edit && <label className="fld"><span>Ya pagado</span><input name="paid" type="number" min="0" step="any" defaultValue={r.paid ?? 0} /></label>}
              </div>
              {!edit && <p className="mut">Si pones cuotas totales y las que faltan, calculamos solos lo que ya pagaste.</p>}
            </>
          )}
          <button className="pri" style={{ width: '100%' }}>{edit ? 'Guardar cambios' : 'Guardar'}</button>
          {edit && <button type="button" className="del" onClick={() => { run(supabase.from(TABLE[kind]).delete().eq('id', r.id)); onClose() }}>Eliminar</button>}
        </form>
        {kind === 'fijo' && <p className="mut">Se cobra todos los meses.</p>}
        {(kind === 'variable' || kind === 'fijo') && !edit && <p className="mut">Al elegir un detalle, se llena solo el último valor que registraste.</p>}
      </div>
    </div>
  )
}

function ProfileModal({ session, profile, run, onClose }) {
  const [msg, setMsg] = useState('')
  const [theme, setTheme] = useState(getTheme())
  const save = (e) => {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.currentTarget))
    run(supabase.from('profiles').upsert({ user_id: session.user.id, full_name: v.full_name.trim(), phone: v.phone.trim(), contact_email: v.contact_email.trim(), city: v.city.trim() }))
    onClose()
  }
  const pass = async (e) => {
    e.preventDefault()
    const f = e.currentTarget
    const { error } = await supabase.auth.updateUser({ password: new FormData(f).get('pw') })
    setMsg(error ? error.message : 'Contraseña actualizada.')
    f.reset()
  }
  return (
    <div className="modal" onClick={onClose}>
      <div className="card sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Mi perfil">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>Mi perfil</h2><button className="x" onClick={onClose} aria-label="Cerrar">✕</button></div>
        <form className="ef" onSubmit={save} style={{ marginTop: 14 }}>
          <label className="fld"><span>Nombre completo</span><input name="full_name" defaultValue={profile.full_name || ''} placeholder="Tu nombre" /></label>
          <div className="two">
            <label className="fld"><span>Teléfono</span><input name="phone" type="tel" defaultValue={profile.phone || ''} placeholder="300 000 0000" /></label>
            <label className="fld"><span>Ciudad</span><input name="city" defaultValue={profile.city || ''} placeholder="Bogotá" /></label>
          </div>
          <label className="fld"><span>Correo de contacto</span><input name="contact_email" type="email" defaultValue={profile.contact_email || ''} placeholder="correo@ejemplo.com" /></label>
          <label className="fld"><span>Correo de acceso (no se cambia aquí)</span><input value={session.user.email} disabled /></label>
          <button className="pri" style={{ width: '100%' }}>Guardar perfil</button>
        </form>
        <div className="fld" style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--line)' }}><span>Apariencia</span>
          <Chips opts={['light', 'dark', 'auto']} val={theme} set={(t) => { setTheme(t); applyTheme(t) }} render={(t) => ({ light: '☀️ Claro', dark: '🌙 Oscuro', auto: '🖥️ Automático' })[t]} />
          <small className="mut">Se guarda en este dispositivo. Automático sigue el modo de tu teléfono o computador.</small>
        </div>
        <form className="ef" onSubmit={pass} style={{ paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <label className="fld"><span>Nueva contraseña</span><input name="pw" type="password" minLength={6} placeholder="Mínimo 6 caracteres" required /></label>
          <button className="pri" style={{ width: '100%', background: 'var(--ink)' }}>Cambiar contraseña</button>
          {msg && <p className="mut">{msg}</p>}
        </form>
      </div>
    </div>
  )
}

function Donut({ list, tot }) {
  const C = 2 * Math.PI * 70
  let off = 0
  return (
    <svg viewBox="0 0 200 200" width="190" height="190" role="img" aria-label="Gastos por categoría">
      {list.map(([n, v]) => {
        const len = (v / tot) * C, o = off
        off += len
        return <circle key={n} cx="100" cy="100" r="70" fill="none" strokeWidth="34" strokeDasharray={`${Math.max(len - 2, 0.1)} ${C}`} strokeDashoffset={-o} transform="rotate(-90 100 100)" stroke={(CAT[n] || ['', '#c9c4bc'])[1]} />
      })}
      <text x="100" y="94" textAnchor="middle" fontSize="12" className="ax">Total</text>
      <text x="100" y="118" textAnchor="middle" fontSize="22" fontWeight="800" className="ink">{compact.format(tot)}</text>
    </svg>
  )
}

function Bars({ arr }) {
  const mx = Math.max(...arr.map((a) => Math.max(a.t, a.ing)), 1)
  const raw = mx / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.ceil(raw / mag) * mag, top = step * 4
  const W = 560, H = 270, L = 56, B = 34, T = 14, R = 12, ph = H - B - T, slot = (W - L - R) / arr.length, bw = Math.min(46, slot * 0.62)
  const cx = (i) => L + slot * i + slot / 2, py = (v) => T + ph - (ph * v) / top
  const SEG = ['#3f7fa6', '#8b5cf6', '#ff4d5e']
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolución de los gastos de los últimos 6 meses">
      {[0, 1, 2, 3, 4].map((i) => { const y = py(step * i); return <g key={i}><line x1={L} x2={W - R} y1={y} y2={y} className="gl" /><text x={L - 8} y={y + 4} textAnchor="end" fontSize="12" className="ax">{compact.format(step * i)}</text></g> })}
      {arr.some((a) => a.ing > 0) && (
        <>
          <path d={arr.map((a, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${py(a.ing).toFixed(1)}`).join(' ')} fill="none" stroke="#2f9e44" strokeWidth="2" strokeDasharray="6 5" />
          {arr.map((a, i) => <circle key={i} cx={cx(i)} cy={py(a.ing)} r="3.5" fill="#2f9e44" className="halo" strokeWidth="1.5" />)}
        </>
      )}
      {arr.map((a, i) => {
        let y = py(0)
        const last = i === arr.length - 1
        return (
          <g key={i}>
            {[a.f, a.c, a.v].map((v, j) => { const h = (ph * v) / top; y -= h; return h > 0 ? <rect key={j} x={cx(i) - bw / 2} y={y} width={bw} height={h} rx="5" fill={SEG[j]} className="halo" strokeWidth="1.5" /> : null })}
            <text x={cx(i)} y={y - 6} textAnchor="middle" fontSize="12" fontWeight="600" className="ink halo" strokeWidth="3" paintOrder="stroke">{compact.format(a.t)}</text>
            <text x={cx(i)} y={H - 12} textAnchor="middle" fontSize="12" fontWeight={last ? 700 : 400} className={last ? 'ink' : 'ax'}>{a.lab} ’{a.yy}</text>
          </g>
        )
      })}
    </svg>
  )
}

const LC = ['#d94b4b', '#f59e0b', '#2f9e44']
const NEEDS = ['Hogar', 'Servicios públicos', 'Transporte', 'Salud', 'Urgencias', 'Educación', 'Familia', 'Finanzas', 'Mascotas']
const WANT_FOOD = ['Restaurante', 'Domicilios y apps', 'Cafés y snacks']
const kindOf = (cat) => {
  const [m, sb] = cat.split(' › ')
  if (m === 'Deudas' || m === 'Ahorro') return 's'
  if (m === 'Comida') return WANT_FOOD.includes(sb) ? 'w' : 'n'
  return NEEDS.includes(m) ? 'n' : 'w'
}

function simulate(ds, extra, mode) {
  const L = ds.map((x) => ({ ...x, bal: x.rem, end: null }))
  const order = [...L].sort(mode === 'avalancha' ? (a, b) => b.rate - a.rate || a.bal - b.bal : (a, b) => a.bal - b.bal)
  const budget = sum(L, (x) => x.pay) + extra
  const series = [sum(L, (x) => x.bal)]
  let interest = 0, m = 0
  while (m < 120 && L.some((x) => x.bal > 0.5)) {
    m++
    let pool = budget
    L.forEach((x) => { if (x.bal > 0.5) { const i = (x.bal * x.rate) / 1200; x.bal += i; interest += i } })
    L.forEach((x) => { if (x.bal > 0.5) { const p = Math.min(x.bal, x.pay, pool); x.bal -= p; pool -= p } })
    order.forEach((x) => { if (x.bal > 0.5 && pool > 0) { const p = Math.min(x.bal, pool); x.bal -= p; pool -= p } })
    L.forEach((x) => { if (x.bal <= 0.5 && x.end == null) { x.bal = 0; x.end = m } })
    series.push(sum(L, (x) => x.bal))
    if (budget <= 0) break
  }
  return { months: L.some((x) => x.bal > 0.5) ? null : m, interest, series, ends: L }
}

function ScoreRing({ score, color }) {
  const C = 2 * Math.PI * 54
  return (
    <svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label={`Puntaje ${score} de 100`}>
      <circle cx="70" cy="70" r="54" fill="none" strokeWidth="14" className="gl2" />
      <circle cx="70" cy="70" r="54" fill="none" strokeWidth="14" strokeLinecap="round" stroke={color} strokeDasharray={`${(score / 100) * C} ${C}`} transform="rotate(-90 70 70)" />
      <text x="70" y="80" textAnchor="middle" fontSize="34" fontWeight="800" className="ink">{score}</text>
    </svg>
  )
}

function Stack3({ rows }) {
  const COL = ['#3f7fa6', '#f59e0b', '#2f9e44']
  return (
    <svg viewBox="0 0 560 120" role="img" aria-label="Reparto de tu dinero frente al ideal 50/30/20">
      {rows.map((r, i) => {
        const tot = sum(r.v, (x) => x) || 1
        let x0 = 80
        return (
          <g key={i}>
            <text x="0" y={38 + i * 54} fontSize="12" className="ink">{r.label}</text>
            {r.v.map((v, j) => {
              const w = (v / tot) * 470, el = (
                <g key={j}>
                  <rect x={x0} y={16 + i * 54} width={Math.max(w - 2, 0)} height="34" rx="6" fill={COL[j]} />
                  {w > 38 && <text x={x0 + w / 2} y={38 + i * 54} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{Math.round((v / tot) * 100)}%</text>}
                </g>
              )
              x0 += w
              return el
            })}
          </g>
        )
      })}
    </svg>
  )
}

function Pace({ cum, ing, today }) {
  const dim = cum.length, W = 560, H = 220, L = 62, B = 26, T = 10, R = 12
  const mx = Math.max(ing, cum[dim - 1], 1)
  const px = (i) => L + (i / Math.max(dim - 1, 1)) * (W - L - R), py = (v) => T + (H - T - B) * (1 - v / mx)
  const line = cum.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gasto acumulado del mes">
      <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff4d5e" stopOpacity=".35" /><stop offset="1" stopColor="#ff4d5e" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3].map((i) => { const y = py((mx * i) / 3); return <g key={i}><line x1={L} x2={W - R} y1={y} y2={y} className="gl" /><text x={L - 8} y={y + 4} textAnchor="end" fontSize="12" className="ax">{compact.format((mx * i) / 3)}</text></g> })}
      <path d={`${line} L${px(dim - 1)},${py(0)} L${px(0)},${py(0)} Z`} fill="url(#pg)" />
      <path d={line} fill="none" stroke="#ff4d5e" strokeWidth="2.5" strokeLinejoin="round" />
      {ing > 0 && <><line x1={L} x2={W - R} y1={py(ing)} y2={py(ing)} stroke="#2f9e44" strokeWidth="2" strokeDasharray="6 5" /><text x={W - R} y={py(ing) - 6} textAnchor="end" fontSize="12" fill="#2f9e44">Ingresos</text></>}
      {today && <line x1={px(today - 1)} x2={px(today - 1)} y1={T} y2={H - B} stroke="#4f3df5" strokeDasharray="3 4" />}
      {[1, Math.ceil(dim / 2), dim].map((dd) => <text key={dd} x={px(dd - 1)} y={H - 8} textAnchor="middle" fontSize="12" className="ax">día {dd}</text>)}
    </svg>
  )
}

function DebtPlan({ pend, abonoA, abonoB, run, byRate }) {
  const [extra, setExtra] = useState(0)
  const [mode, setMode] = useState(byRate ? 'avalancha' : 'bola')
  if (!pend.length) return <div className="empty">No tienes deudas pendientes. 🎉</div>
  const ds = pend.map((x) => ({ id: x.id, name: x.name, rem: x.total - x.paid, pay: +x.monthly || 0, rate: +x.rate || 0 }))
  const base = simulate(ds, 0, mode), plan = simulate(ds, extra, mode)
  const first = [...ds].sort(mode === 'avalancha' ? (a, b) => b.rate - a.rate || a.rem - b.rem : (a, b) => a.rem - b.rem)[0]
  const max = Math.max(500000, Math.ceil((Math.max(abonoA, abonoB) * 2) / 50000) * 50000)
  const when = (n) => { const dt = new Date(); dt.setMonth(dt.getMonth() + n); return `${MES[dt.getMonth()]} ${dt.getFullYear()}` }
  const N = Math.max(1, Math.min(120, Math.max(base.series.length, plan.series.length) - 1))
  const W = 560, H = 220, L = 64, B = 28, T = 10, R = 12, top = Math.max(base.series[0], 1)
  const px = (i) => L + (i / N) * (W - L - R), py = (v) => T + (H - T - B) * (1 - v / top)
  const path = (ser) => Array.from({ length: N + 1 }, (_, i) => ser[i] ?? ser[ser.length - 1]).map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')
  const fm = (m) => (m == null ? 'Más de 10 años' : `${m} ${m === 1 ? 'mes' : 'meses'}`)
  const saved = Math.max(0, base.interest - plan.interest)
  const presets = [['Sin extra', 0], abonoA > 0 && [`Lo que me sobra · ${$(abonoA)}`, abonoA], abonoB > abonoA && [`Con recortes · ${$(abonoB)}`, abonoB]].filter(Boolean)
  const target = pend.find((x) => x.id === first.id)
  return (
    <>
      <div className="mut">Mueve el control y mira cómo cambia tu fecha de salida de deudas.</div>
      <label className="fld" style={{ marginTop: 14 }}><span>Abono extra cada mes: <b>{$(extra)}</b></span>
        <input className="rng" type="range" min="0" max={max} step="10000" value={Math.min(extra, max)} onChange={(e) => setExtra(+e.target.value)} />
      </label>
      <div className="chips" style={{ marginBottom: 12 }}>{presets.map(([l, v]) => <button type="button" className="chip" key={l} aria-pressed={extra === v} onClick={() => setExtra(v)}>{l}</button>)}</div>
      <div className="chips"><button type="button" className="chip" aria-pressed={mode === 'avalancha'} onClick={() => setMode('avalancha')}>Avalancha · mayor interés primero</button><button type="button" className="chip" aria-pressed={mode === 'bola'} onClick={() => setMode('bola')}>Bola de nieve · menor saldo primero</button></div>
      <div className="kpis">
        <div className="kpi"><span className="mut">Libre de deudas</span><b>{plan.months ? when(plan.months) : '—'}</b><span className="mut">{fm(plan.months)}{base.months && plan.months && base.months > plan.months ? ` · ${base.months - plan.months} antes` : ''}</span></div>
        <div className="kpi"><span className="mut">Intereses estimados</span><b>{$(plan.interest)}</b><span className="mut">Sin extra: {$(base.interest)}</span></div>
        <div className="kpi"><span className="mut">Te ahorras</span><b style={{ color: 'var(--green)' }}>{$(saved)}</b><span className="mut">en intereses</span></div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Saldo de deudas en el tiempo">
        {[0, 1, 2].map((i) => { const y = py((top * i) / 2); return <g key={i}><line x1={L} x2={W - R} y1={y} y2={y} className="gl" /><text x={L - 8} y={y + 4} textAnchor="end" fontSize="12" className="ax">{compact.format((top * i) / 2)}</text></g> })}
        <path d={path(base.series)} fill="none" stroke="#b8b3c4" strokeWidth="2.5" strokeDasharray="6 5" />
        <path d={path(plan.series)} fill="none" stroke="#4f3df5" strokeWidth="3" strokeLinejoin="round" />
        {[0, Math.round(N / 2), N].map((i) => <text key={i} x={px(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === N ? 'end' : 'middle'} fontSize="12" className="ax">{i === 0 ? 'Hoy' : `+${i} m`}</text>)}
      </svg>
      <div className="lgd"><span><i style={{ background: '#4f3df5' }} />Con tu plan</span><span><i style={{ background: '#b8b3c4' }} />Sin abono extra</span></div>
      <h3>Orden de pago</h3>
      {[...plan.ends].sort((a, b) => (a.end ?? 999) - (b.end ?? 999)).map((x, i) => (
        <div className="adv" key={x.id}><span><b>{i + 1}. {x.name}</b></span><span className="mut">{x.end ? `se paga en ${when(x.end)}` : 'no se alcanza a pagar'}</span></div>
      ))}
      <p className="mut">Cuando termines una deuda, su cuota pasa a pagar la siguiente. Es un cálculo estimado, sin cargos extra ni cuotas atrasadas.</p>
      {extra > 0 && target && <button className="pri" onClick={() => run(supabase.from('debts').update({ paid: Math.min(target.total, +target.paid + extra) }).eq('id', target.id))}>Abonar {$(Math.min(extra, first.rem))} a {first.name} ahora</button>}
    </>
  )
}

function Goal({ g, run, free, onEdit }) {
  const [v, setV] = useState('')
  const pct = Math.min(100, (g.saved / g.target) * 100), left = Math.max(0, g.target - g.saved)
  const dl = g.deadline ? Math.max(1, Math.ceil((new Date(g.deadline) - new Date()) / (30.44 * 864e5))) : null
  const tip = left <= 0 ? '🎉 ¡Meta lograda!' : dl ? `Para llegar a tiempo necesitas ahorrar ${$(Math.ceil(left / dl / 1000) * 1000)} al mes (${dl} ${dl === 1 ? 'mes' : 'meses'}).` : free > 0 ? `Ahorrando ${$(Math.round(free / 2 / 1000) * 1000)} al mes la logras en ${Math.ceil(left / (free / 2))} meses.` : ''
  const aportar = () => {
    const n = +v
    if (!(n > 0)) return
    run((async () => {
      const a = await supabase.from('expenses').insert({ description: `Aporte a ${g.name}`, amount: n, category: 'Ahorro', date: today() })
      if (a.error) return a
      return supabase.from('goals').update({ saved: +g.saved + n }).eq('id', g.id)
    })())
    setV('')
  }
  return (
    <div className="debt">
      <div className="h"><b>🎯 {g.name}</b><span><button className="x" aria-label="Editar" onClick={onEdit}>✎</button><button className="x" aria-label="Quitar" onClick={() => run(supabase.from('goals').delete().eq('id', g.id))}>✕</button></span></div>
      <div className="mut"><b style={{ color: 'var(--ink)' }}>{$(g.saved)}</b> de {$(g.target)} ({Math.round(pct)}%)</div>
      <div className="prog"><span style={{ width: pct + '%', background: 'var(--green)' }} /></div>
      {tip && <div className="mut">{tip}</div>}
      {left > 0 && <div className="pay"><input type="number" min="1" placeholder="Aportar" value={v} onChange={(e) => setV(e.target.value)} /><button className="sec" onClick={aportar}>Aportar</button></div>}
    </div>
  )
}

function YearChart({ yr }) {
  const mx = Math.max(...yr.map((m) => Math.max(m.ing, m.g)), 1)
  const raw = mx / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.ceil(raw / mag) * mag, top = step * 4
  const W = 560, H = 250, L = 56, B = 30, T = 12, R = 8, ph = H - B - T, slot = (W - L - R) / 12, bw = slot * 0.36
  const cx = (i) => L + slot * i + slot / 2, py = (v) => T + ph - (ph * v) / top
  const nowM = today().slice(0, 7)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ingresos y gastos mes a mes del año">
      {[0, 1, 2, 3, 4].map((i) => { const yy = py(step * i); return <g key={i}><line x1={L} x2={W - R} y1={yy} y2={yy} className="gl" /><text x={L - 8} y={yy + 4} textAnchor="end" fontSize="12" className="ax">{compact.format(step * i)}</text></g> })}
      {yr.map((m, i) => (
        <g key={i} opacity={m.fut ? 0.35 : 1}>
          <rect x={cx(i) - bw - 1} y={py(m.ing)} width={bw} height={(ph * m.ing) / top} rx="3" fill="#2f9e44" />
          <rect x={cx(i) + 1} y={py(m.g)} width={bw} height={(ph * m.g) / top} rx="3" fill={m.g > m.ing ? '#c81e3a' : '#ff4d5e'} />
          <text x={cx(i)} y={H - 10} textAnchor="middle" fontSize="12" fontWeight={m.k === nowM ? 700 : 400} className={m.k === nowM ? 'ink' : 'ax'}>{m.lab}</text>
        </g>
      ))}
    </svg>
  )
}

function AccChart({ yr }) {
  const pts = yr.filter((m) => !m.fut)
  if (!pts.length) return null
  const vals = pts.map((m) => m.acc), lo = Math.min(0, ...vals), hi = Math.max(1, ...vals)
  const W = 560, H = 175, L = 56, B = 26, T = 30, R = 12, slot = (W - L - R) / 12
  const cx = (i) => L + slot * i + slot / 2, py = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo))
  const line = pts.map((m, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${py(m.acc).toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1], col = last.acc >= 0 ? '#2f9e44' : '#c81e3a'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ahorro acumulado del año">
      <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={col} stopOpacity=".3" /><stop offset="1" stopColor={col} stopOpacity="0" /></linearGradient></defs>
      <line x1={L} x2={W - R} y1={py(0)} y2={py(0)} className="gl2" />
      <text x={L - 8} y={py(0) + 4} textAnchor="end" fontSize="12" className="ax">0</text>
      {hi > 1 && <text x={L - 8} y={py(hi) + 4} textAnchor="end" fontSize="12" className="ax">{compact.format(hi)}</text>}
      {lo < 0 && <text x={L - 8} y={py(lo) + 4} textAnchor="end" fontSize="12" className="ax">{compact.format(lo)}</text>}
      <path d={`${line} L${cx(pts.length - 1)},${py(0)} L${cx(0)},${py(0)} Z`} fill="url(#ag)" />
      <path d={line} fill="none" stroke={col} strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((m, i) => <circle key={i} cx={cx(i)} cy={py(m.acc)} r="3.5" fill={col} className="halo" strokeWidth="1.5" />)}
      <text x={cx(pts.length - 1)} y={py(last.acc) - 10} textAnchor="middle" fontSize="12" fontWeight="700" className="ink halo" strokeWidth="3" paintOrder="stroke">{compact.format(last.acc)}</text>
      {pts.map((m, i) => <text key={i} x={cx(i)} y={H - 8} textAnchor="middle" fontSize="12" className="ax">{m.lab}</text>)}
    </svg>
  )
}

function Dash({ session }) {
  const [d, setD] = useState({ expenses: [], charges: [], debts: [], incomes: [], salary: 0, profile: {}, budgets: [], goals: [], payments: [] })
  const [month, setMonth] = useState(today().slice(0, 7))
  const [modal, setModal] = useState(null)
  const [prof, setProf] = useState(false)
  const [err, setErr] = useState('')

  const load = async () => {
    const r = await Promise.all([
      supabase.from('expenses').select('*').order('date', { ascending: false }),
      supabase.from('charges').select('*').order('day'),
      supabase.from('debts').select('*').order('created_at'),
      supabase.from('settings').select('salary').maybeSingle(),
      supabase.from('incomes').select('*').order('date', { ascending: false }),
      supabase.from('profiles').select('*').maybeSingle(),
      supabase.from('budgets').select('*').order('created_at'),
      supabase.from('goals').select('*').order('created_at'),
      supabase.from('debt_payments').select('*'),
    ])
    const bad = r.find((x) => x.error)
    if (bad) setErr(bad.error.message)
    let prof = r[5].data
    const meta = session.user.user_metadata || {}
    if (!prof && !r[5].error && (meta.full_name || meta.phone)) {
      prof = { user_id: session.user.id, full_name: meta.full_name || '', phone: meta.phone || '', contact_email: session.user.email }
      await supabase.from('profiles').upsert(prof)
    }
    setD({ expenses: r[0].data || [], charges: r[1].data || [], debts: r[2].data || [], salary: +r[3].data?.salary || 0, incomes: r[4].data || [], profile: prof || {}, budgets: r[6].data || [], goals: r[7].data || [], payments: r[8].data || [] })
  }
  useEffect(() => { load() }, [])
  const run = async (p) => { const { error } = await p; setErr(error ? error.message : ''); load() }
  const del = (t, id) => run(supabase.from(t).delete().eq('id', id))

  const [y, mo] = month.split('-').map(Number)
  const ex = d.expenses.filter((x) => x.date.slice(0, 7) === month)
  const inc = d.incomes.filter((x) => incomeOn(x, month))
  const chs = d.charges.filter((c) => chargeOn(c, month))
  const tV = sum(ex, (x) => x.amount), tF = sum(chs, (x) => x.amount), tE = sum(inc, (x) => x.amount)
  const tD = sum(d.debts, (x) => cuota(x, month, d.payments))
  const sal = d.salary, ingresos = sal + tE, spent = tF + tV + tD, free = ingresos - spent
  const range = `1 ${MES[mo - 1]} ${y} – ${new Date(y, mo, 0).getDate()} ${MES[mo - 1]} ${y}`

  const nm = (d.profile.full_name || '').trim()
  const initials = (nm ? nm.split(/\s+/).slice(0, 2).map((w) => w[0]).join('') : session.user.email[0]).toUpperCase()
  const quick = inc.find((x) => x.name === 'Extra del mes')
  const setExtra = (v) => {
    const n = +v || 0
    if (quick) run(n > 0 ? supabase.from('incomes').update({ amount: n }).eq('id', quick.id) : supabase.from('incomes').delete().eq('id', quick.id))
    else if (n > 0) run(supabase.from('incomes').insert({ name: 'Extra del mes', amount: n, date: `${month}-01` }))
  }
  const exps = [
    ...ex.map((x) => ({ id: 'v' + x.id, type: 'variable', row: x, t: x.description, date: x.date, cat: x.category, method: x.method, a: x.amount })),
    ...chs.map((x) => ({ id: 'f' + x.id, type: 'fijo', row: x, t: x.name, date: `${month}-${String(x.day).padStart(2, '0')}`, cat: x.category || 'Otros', method: x.method, a: x.amount })),
    ...d.debts.map((x) => ({ id: 'c' + x.id, type: 'cuota', row: x, t: `Cuota · ${x.name}`, date: `${month}-${String(x.due_day || 1).padStart(2, '0')}`, cat: 'Deudas', a: cuota(x, month, d.payments) })).filter((x) => x.a > 0),
  ]
  const mov = [...exps, ...inc.map((x) => ({ id: 'i' + x.id, type: 'ingreso', row: x, t: x.name, date: x.recurring ? `${month}-${x.date.slice(8, 10)}` : x.date, a: x.amount }))].sort((a, b) => b.date.localeCompare(a.date))
  const cats = {}, cnt = {}
  exps.forEach((x) => { const m = x.cat.split(' › ')[0]; cats[m] = (cats[m] || 0) + +x.a; cnt[m] = (cnt[m] || 0) + 1 })
  const list = Object.entries(cats).sort((a, b) => b[1] - a[1])
  const catTot = tV + tF + tD
  const full = {}
  exps.forEach((x) => { full[x.cat] = (full[x.cat] || 0) + +x.a })
  const cuts = Object.entries(full).map(([c, v]) => { const [m, sb] = c.split(' › '); const p = sb && sb in CUTSUB ? CUTSUB[sb] : CUT[m] || 0; return { n: sb || m, m, v, p, s: Math.round((v * p) / 1000) * 1000 } }).filter((c) => c.s > 0).sort((a, b) => b.s - a.s).slice(0, 4)
  const ahorro = sum(cuts, (c) => c.s)
  const pend = d.debts.filter((x) => x.total - x.paid > 0)
  const byRate = pend.some((x) => +x.rate > 0)
  const order = [...pend].sort((a, b) => (byRate ? (+b.rate || 0) - (+a.rate || 0) : a.total - a.paid - (b.total - b.paid)))
  const top = order[0]
  const abonoA = Math.max(0, Math.floor(free / 1000) * 1000), abonoB = Math.max(0, Math.floor((free + ahorro) / 1000) * 1000)
  const months = (rem, pay, rate) => { if (pay <= 0) return null; let n = 0; const r = (+rate || 0) / 1200; while (rem > 0 && n < 600) { rem = rem * (1 + r) - pay; n++ } return rem > 0 ? null : n }
  const fm = (m) => (m == null ? 'más de 50 años' : m + (m === 1 ? ' mes' : ' meses'))
  const rem = top ? top.total - top.paid : 0
  const abonoBtn = Math.min(abonoA > 0 ? abonoA : abonoB, rem)
  let needs = 0, wants = 0
  exps.forEach((x) => { const k = kindOf(x.cat); if (k === 'n') needs += +x.a; else if (k === 'w') wants += +x.a })
  const aportes = sum(exps.filter((x) => x.cat.startsWith('Ahorro')), (x) => x.a)
  const pc = (v) => (ingresos > 0 ? (v / ingresos) * 100 : 0)
  const lv = (v, g, w, inv) => (inv ? (v >= g ? 2 : v >= w ? 1 : 0) : v <= g ? 2 : v <= w ? 1 : 0)
  const ind = [
    { k: 'Ahorro del mes', v: pc(free + aportes), goal: '20% o más', lvl: lv(pc(free + aportes), 20, 10, true), max: 40 },
    { k: 'Cuotas de deudas', v: pc(tD), goal: 'hasta 30%', lvl: lv(pc(tD), 30, 40), max: 60 },
    { k: 'Necesidades', v: pc(needs), goal: 'hasta 50%', lvl: lv(pc(needs), 50, 65), max: 100 },
    { k: 'Gustos', v: pc(wants), goal: 'hasta 30%', lvl: lv(pc(wants), 30, 40), max: 60 },
  ]
  const score = Math.round(sum(ind, (i) => [20, 60, 100][i.lvl]) / ind.length)
  const scoreColor = LC[score >= 75 ? 2 : score >= 50 ? 1 : 0]
  const scoreLabel = score >= 75 ? 'Muy buena' : score >= 50 ? 'Mejorable' : 'En riesgo'
  const dim = new Date(y, mo, 0).getDate()
  const cum = Array(dim).fill(0)
  exps.forEach((x) => { const dd = Math.min(dim, Math.max(1, +x.date.slice(8, 10))); cum[dd - 1] += +x.a })
  for (let i = 1; i < dim; i++) cum[i] += cum[i - 1]
  const todayDay = today().slice(0, 7) === month ? +today().slice(8, 10) : null
  const topX = [...exps].sort((a, b) => b.a - a.a).slice(0, 5)
  const prevV = [1, 2, 3].map((i) => { const dt = new Date(y, mo - 1 - i, 1); const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; return sum(d.expenses.filter((x) => x.date.slice(0, 7) === k), (x) => x.amount) }).filter((v) => v > 0)
  const prevAvg = prevV.length ? sum(prevV, (v) => v) / prevV.length : 0
  const recs = []
  const R = (lvl, icon, title, text) => recs.push({ lvl, icon, title, text })
  if (ingresos > 0 && free < 0) R(0, '🚨', 'Gastas más de lo que ganas', `Este mes te faltan ${$(-free)}. Empieza por ${cuts[0] ? 'recortar ' + cuts[0].n.toLowerCase() : 'pausar compras de gustos'} y pospón gastos grandes.`)
  else if (ingresos > 0 && pc(free) < 10) R(1, '🐷', 'Págate primero', `Solo te queda el ${Math.round(pc(free))}% de tus ingresos. Aparta el ahorro apenas llegue tu pago (meta: 10% y luego 20%).`)
  else if (ingresos > 0 && pc(free) >= 20) R(2, '🎉', 'Buen ritmo de ahorro', `Te queda el ${Math.round(pc(free))}% de tus ingresos. Úsalo en tu fondo de emergencia o para abonar a deudas.`)
  const hi = pend.find((x) => +x.rate >= 20)
  if (hi) R(0, '💳', `Interés alto en ${hi.name}`, `Cobra ${hi.rate}% anual. Prioriza esa deuda y pregunta por refinanciar o una compra de cartera a menor tasa.`)
  if (ingresos > 0 && pc(tD) > 35) R(0, '⚖️', 'Tus cuotas pesan mucho', `Son el ${Math.round(pc(tD))}% de tus ingresos; lo sano es menos de 30-35%. Evita nuevas deudas hasta bajarlo.`)
  const subs = exps.filter((x) => x.cat.startsWith('Suscripciones'))
  if (subs.length >= 3) R(1, '📺', `${subs.length} suscripciones activas`, `Suman ${$(sum(subs, (x) => x.a))} al mes. Cancela las que no usaste en 30 días o comparte planes familiares.`)
  const dom = exps.filter((x) => x.cat.includes('Domicilios'))
  if (dom.length && pc(sum(dom, (x) => x.a)) >= 2) R(1, '🛵', 'Domicilios y apps', `${dom.length} pedidos por ${$(sum(dom, (x) => x.a))}. Cocinar en casa dos veces más por semana puede bajarlo a la mitad.`)
  const hormiga = ex.filter((x) => x.amount <= 25000)
  if (hormiga.length >= 5) R(1, '🐜', 'Gastos hormiga', `${hormiga.length} compras pequeñas suman ${$(sum(hormiga, (x) => x.amount))}. Anótalas una semana y mira cuáles puedes evitar.`)
  if (prevAvg > 0 && tV > prevAvg * 1.2) R(1, '📈', 'Gastas más que tu promedio', `Tus gastos variables van ${Math.round((tV / prevAvg - 1) * 100)}% por encima del promedio de los últimos meses.`)
  if (cats['Urgencias'] > 0) R(1, '🧯', 'Hubo urgencias este mes', 'Crea un fondo para imprevistos: aunque sea una cuota pequeña cada mes, evita endeudarte cuando pase algo.')
  if (spent > 0) R(2, '🛟', 'Fondo de emergencia', `Meta: 3 meses de gastos = ${$(spent * 3)}. ${free > 0 ? `Apartando ${$(Math.round(free / 2 / 1000) * 1000)} al mes lo logras en ${Math.ceil((spent * 3) / (free / 2))} meses.` : 'Empieza con una meta pequeña: 1 mes de gastos.'}`)
  if (pend.some((x) => x.due_day)) R(2, '📅', 'Evita la mora', 'Programa débito automático o un recordatorio 2 días antes de cada fecha de pago.')
  d.budgets.forEach((b) => {
    const used = cats[b.category] || 0, p = (used / b.amount) * 100
    if (p >= 100) R(0, '🎯', `Pasaste tu presupuesto de ${b.category}`, `Llevas ${$(used)} de ${$(b.amount)}. Pausa este gasto hasta fin de mes.`)
    else if (p >= 80) R(1, '🎯', `${b.category}: ya usaste el ${Math.round(p)}%`, `Te quedan ${$(b.amount - used)} este mes.`)
  })
  recs.sort((a, b) => a.lvl - b.lvl)
  recs.splice(6)
  const nowD = new Date(), tm = today().slice(0, 7), td = nowD.getDate(), dimNow = new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0).getDate()
  const upcoming = []
  d.charges.filter((c) => chargeOn(c, tm)).forEach((c) => upcoming.push({ id: 'f' + c.id, t: c.name, a: c.amount, diff: c.day >= td ? c.day - td : dimNow - td + c.day, icon: (CAT[(c.category || 'Otros').split(' › ')[0]] || CAT.Otros)[0] }))
  d.debts.forEach((x) => {
    const act = x.total - x.paid > 0 && (x.n_left == null || x.n_left > 0)
    if (!x.due_day || !act) return
    const paid = d.payments.some((p) => p.debt_id === x.id && p.month === tm)
    upcoming.push({ id: 'd' + x.id, t: `Cuota ${x.name}`, a: cuota(x, tm, d.payments) || +x.monthly, diff: paid ? dimNow - td + x.due_day : x.due_day - td, icon: DEBT[x.kind || 'otro'][0] })
  })
  upcoming.sort((a, b) => a.diff - b.diff)
  upcoming.splice(0, upcoming.length, ...upcoming.filter((u) => u.diff <= 14).slice(0, 6))
  const exportCsv = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = [['Tipo', 'Fecha', 'Nombre', 'Categoría', 'Valor', 'Medio de pago', 'Nota'],
      ...d.expenses.map((x) => ['Gasto', x.date, x.description, x.category, x.amount, x.method, x.note]),
      ...d.charges.map((x) => ['Fijo (día ' + x.day + ')', x.start_month || '', x.name, x.category, x.amount, x.method, x.note]),
      ...d.incomes.map((x) => [x.recurring ? 'Ingreso fijo' : 'Ingreso', x.date, x.name, '', x.amount, '', '']),
      ...d.debts.map((x) => ['Deuda', '', x.name, DEBT[x.kind || 'otro'][1], x.total - x.paid, '', `Cuota ${x.monthly}`])]
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'mis-finanzas.csv'; a.click(); URL.revokeObjectURL(a.href)
  }
  const nowM = today().slice(0, 7)
  const yr = Array.from({ length: 12 }, (_, i) => {
    const k = `${y}-${String(i + 1).padStart(2, '0')}`
    const f = sum(d.charges.filter((c) => chargeOn(c, k)), (x) => x.amount)
    const c = sum(d.debts, (x) => cuota(x, k, d.payments))
    const v = sum(d.expenses.filter((x) => x.date.slice(0, 7) === k), (x) => x.amount)
    return { lab: MES[i], k, g: f + c + v, ing: sal + sum(d.incomes.filter((x) => incomeOn(x, k)), (x) => x.amount), fut: k > nowM }
  })
  let acc = 0
  yr.forEach((m) => { if (!m.fut) acc += m.ing - m.g; m.acc = acc })
  const real = yr.filter((m) => !m.fut), base = real.length ? real : yr
  const ingY = sum(base, (m) => m.ing), gY = sum(base, (m) => m.g)
  const worst = base.reduce((a, m) => (m.g > a.g ? m : a), base[0])
  const groups = list.length > 7 ? [...list.slice(0, 6), ['Otras', sum(list.slice(6), (x) => x[1])]] : list
  const arr = [5, 4, 3, 2, 1, 0].map((i) => {
    const dt = new Date(y, mo - 1 - i, 1)
    const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    const f = sum(d.charges.filter((c) => chargeOn(c, k)), (x) => x.amount)
    const c = sum(d.debts, (x) => cuota(x, k, d.payments))
    const v = sum(d.expenses.filter((x) => x.date.slice(0, 7) === k), (x) => x.amount)
    const ing = sal + sum(d.incomes.filter((x) => incomeOn(x, k)), (x) => x.amount)
    return { lab: MES[dt.getMonth()], yy: String(dt.getFullYear()).slice(2), f, c, v, t: f + c + v, ing }
  })

  return (
    <>
      <nav className="side" aria-label="Navegación">
        <button className="logo" aria-label="Mi perfil" onClick={() => setProf(true)}>{initials}</button>
        <a href="#resumen" aria-label="Resumen"><Ico n="grid" /></a>
        <a href="#movimientos" aria-label="Movimientos"><Ico n="list" /></a>
        <a href="#deudas" aria-label="Deudas"><Ico n="bank" /></a>
        <a href="#salud" aria-label="Salud financiera"><Ico n="chart" /></a>
        <div className="sp" />
        <button aria-label="Salir" onClick={() => supabase.auth.signOut()}><Ico n="out" /></button>
      </nav>
      <main>
        <div className="top" id="resumen">
          <h1>{nm ? `Hola, ${nm.split(' ')[0]}` : 'Mi gestor de gastos'}</h1>
          <div className="r"><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mes" /><button className="sec" onClick={exportCsv}>Exportar</button></div>
        </div>
        {err && <p className="card err">{err}</p>}

        <div className="g1">
          <section className="card"><h2>Saldo</h2><div className="mut">{range}</div><div className={'num' + (free < 0 ? ' red' : '')}>{$(free)}</div><div className="mut">Ya descuenta tus gastos y las cuotas de tus deudas</div></section>
          <section className="card"><h2>Gastos</h2><div className="mut">{range}</div><div className="num red">{spent ? '-' : ''}{$(spent)}</div><div className="mut">Fijos {$(tF)} · Variables {$(tV)} · Cuotas {$(tD)}</div></section>
          <section className="card"><h2>Ingresos</h2><div className="mut">{range}</div>
            <div className="num green">{$(ingresos)}</div>
            <div className="inc">
              <label>Salario <input aria-label="Salario" type="number" min="0" step="1000" placeholder="0" key={d.salary} defaultValue={d.salary || ''}
                onBlur={(e) => run(supabase.from('settings').upsert({ user_id: session.user.id, salary: +e.target.value || 0 }))} /></label>
              <label>Extra del mes <input aria-label="Extra del mes" type="number" min="0" step="1000" key={month + (quick ? quick.amount : 0)} defaultValue={quick ? quick.amount : 0} onBlur={(e) => setExtra(e.target.value)} /></label>
            </div>
          </section>
        </div>

        {(d.charges.length > 0 || d.debts.length > 0) && (
          <section className="card">
            <h2>Próximos vencimientos</h2><div className="mut">Lo que vence en los próximos 14 días</div>
            {!upcoming.length ? <div className="empty">Nada vence pronto 🎉</div> : (
              <div className="venc">{upcoming.map((u) => (
                <div key={u.id} className={'vi' + (u.diff < 0 ? ' late' : u.diff <= 3 ? ' soon' : '')}><span className="vic">{u.icon}</span>
                  <div><b>{u.t}</b><div className="mut">{u.diff < 0 ? `Vencida hace ${-u.diff} d` : u.diff === 0 ? 'Vence hoy' : u.diff === 1 ? 'Vence mañana' : `En ${u.diff} días`}</div></div>
                  <b className="vamt">{$(u.a)}</b></div>
              ))}</div>
            )}
          </section>
        )}

        <div className="g2">
          <section className="card"><h2>Presupuestos</h2><div className="mut">Límite mensual por categoría · {range}</div>
            <div style={{ margin: '14px 0' }}>
              {!d.budgets.length && <div className="empty">Define cuánto quieres gastar al mes en cada categoría y te avisamos al acercarte.</div>}
              {d.budgets.map((b) => {
                const used = cats[b.category] || 0, p = (used / b.amount) * 100, c = CAT[b.category] || CAT.Otros, col = LC[p >= 100 ? 0 : p >= 80 ? 1 : 2]
                return (
                  <div key={b.id} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><b>{c[0]} {b.category}</b>
                      <span><b style={{ color: col }}>{$(used)}</b> <span className="mut">de {$(b.amount)}</span><button className="x" aria-label="Editar" onClick={() => setModal({ type: 'presupuesto', row: b })}>✎</button><button className="x" aria-label="Quitar" onClick={() => del('budgets', b.id)}>✕</button></span></div>
                    <div className="prog"><span style={{ width: Math.min(100, p) + '%', background: col }} /></div>
                    <div className="mut">{p >= 100 ? `Te pasaste por ${$(used - b.amount)}` : `Te quedan ${$(b.amount - used)}`}</div>
                  </div>
                )
              })}
            </div>
            <button className="sec" onClick={() => setModal({ type: 'presupuesto' })}>+ Presupuesto</button>
          </section>
          <section className="card"><h2>Metas de ahorro</h2><div className="mut">Tus aportes se descuentan del saldo del mes</div>
            <div style={{ margin: '14px 0' }}>
              {!d.goals.length && (
                <div className="empty">Aún no tienes metas. <button className="pri" style={{ marginTop: 8 }} onClick={() => run(supabase.from('goals').insert({ name: 'Fondo de emergencia', target: Math.max(1000000, Math.round((spent * 3) / 100000) * 100000), saved: 0 }))}>Crear fondo de emergencia</button></div>
              )}
              {d.goals.map((g) => <Goal key={g.id} g={g} run={run} free={free} onEdit={() => setModal({ type: 'meta', row: g })} />)}
            </div>
            <button className="sec" onClick={() => setModal({ type: 'meta' })}>+ Nueva meta</button>
          </section>
        </div>

        <div className="g2">
          <section className="card" id="deudas"><h2>Deudas</h2><div className="mut">Pendiente: {$(sum(d.debts, (x) => Math.max(0, x.total - x.paid)))}</div>
            <div className="scroll">
              {!d.debts.length && <div className="empty">Sin deudas. Usa + para agregar una.</div>}
              {d.debts.map((x) => <Debt key={x.id} month={month} pays={d.payments} d={x} run={run} onEdit={() => setModal({ type: 'deuda', row: x })} />)}
            </div>
          </section>
          <section className="card" id="movimientos"><h2>Movimientos</h2><div className="mut">{range}</div>
            <div className="scroll">
              {!mov.length && <div className="empty">Aún no hay movimientos este mes. Usa + para agregar el primero.</div>}
              {mov.map((x) => (
                <div className="tx" key={x.id}>
                  <div><b>{x.t}</b><div className="mut">{x.date.split('-').reverse().join('/')} · {x.cat ? x.cat + ' · ' : ''}{x.method ? x.method + ' · ' : ''}{x.type === 'ingreso' && x.row.recurring ? 'Ingreso fijo' : LABEL[x.type]}</div></div>
                  <div className="a" style={x.type === 'ingreso' ? { color: 'var(--green)' } : null}>{x.type === 'ingreso' ? '+' : '-'}{$(x.a)}
                    <button className="x" aria-label="Editar" onClick={() => setModal({ type: x.type === 'cuota' ? 'deuda' : x.type, row: x.row })}>✎</button>
                    {x.type !== 'cuota' && <button className="x" aria-label="Quitar" onClick={() => del(TABLE[x.type], x.row.id)}>✕</button>}</div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="card" id="asesor">
          <h2>Asesor</h2><div className="mut">Ideas calculadas con tus números de este mes</div>
          <div className="g2 inner">
            <div>
              <h3>Dónde puedes recortar</h3>
              {!cuts.length && <div className="empty">Agrega gastos para ver sugerencias.</div>}
              {cuts.map((c) => (
                <div className="adv" key={c.n}><div><b>{CAT[c.m][0]} {c.n}</b><div className="mut">Gastas {$(c.v)} · bajar {Math.round(c.p * 100)}%</div></div><b style={{ color: 'var(--green)' }}>+{$(c.s)}</b></div>
              ))}
              {!!cuts.length && <div className="adv"><b>Ahorro posible al mes</b><b style={{ color: 'var(--green)' }}>{$(ahorro)}</b></div>}
              <p className="mut">Salud y gastos esenciales no se tocan. Los porcentajes son una guía general.</p>
            </div>
            <div>
              <h3>Recomendaciones para ti</h3>
              {!recs.length && <div className="empty">Registra tus ingresos y gastos para recibir recomendaciones.</div>}
              {recs.map((x, i) => <div className={'rec l' + x.lvl} key={i}><span className="ri">{x.icon}</span><div><b>{x.title}</b><div className="mut">{x.text}</div></div></div>)}
            </div>
          </div>
        </section>

        <section className="card" id="salud">
          <h2>Salud financiera</h2><div className="mut">Tu mes frente a reglas sencillas (50% necesidades, 30% gustos, 20% ahorro y deudas)</div>
          {ingresos <= 0 ? <div className="empty">Escribe tu salario para calcular tu salud financiera.</div> : (
            <>
              <div className="g2 inner">
                <div className="score">
                  <ScoreRing score={score} color={scoreColor} />
                  <div><div style={{ fontSize: '1.6rem', fontWeight: 700, color: scoreColor }}>{scoreLabel}</div><div className="mut">Puntaje de 0 a 100 según 4 indicadores</div></div>
                </div>
                <div>
                  {ind.map((i) => (
                    <div key={i.k} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{i.k}</b><span><b style={{ color: LC[i.lvl] }}>{Math.round(i.v)}%</b> <span className="mut">meta: {i.goal}</span></span></div>
                      <div className="prog"><span style={{ width: Math.max(0, Math.min(100, (i.v / i.max) * 100)) + '%', background: LC[i.lvl] }} /></div>
                    </div>
                  ))}
                </div>
              </div>
              <h3>Cómo repartes tu dinero</h3>
              <Stack3 rows={[{ label: 'Tu mes', v: [needs, wants, tD + Math.max(free, 0) + aportes] }, { label: 'Ideal', v: [50, 30, 20] }]} />
              <div className="lgd"><span><i style={{ background: '#3f7fa6' }} />Necesidades</span><span><i style={{ background: '#f59e0b' }} />Gustos</span><span><i style={{ background: '#2f9e44' }} />Ahorro y deudas</span></div>
            </>
          )}
        </section>

        <div className="g2">
          <section className="card"><h2>Ritmo de gasto del mes</h2><div className="mut">Gasto acumulado día a día frente a tus ingresos</div><div style={{ marginTop: 14 }}><Pace cum={cum} ing={ingresos} today={todayDay} /></div></section>
          <section className="card"><h2>Mayores gastos</h2><div className="mut">{range}</div>
            <div style={{ marginTop: 16 }}>
              {!topX.length && <div className="empty">Aún no hay gastos este mes.</div>}
              {topX.map((x, i) => { const c = CAT[x.cat.split(' › ')[0]] || CAT.Otros; return (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>{c[0]} {x.t}</span><b>{$(x.a)}</b></div>
                  <div className="prog"><span style={{ width: (x.a / topX[0].a) * 100 + '%', background: c[1] }} /></div>
                </div>
              ) })}
            </div>
          </section>
        </div>

        <section className="card" id="plan">
          <h2>Plan de deudas</h2>
          <DebtPlan pend={pend} abonoA={abonoA} abonoB={abonoB} run={run} byRate={byRate} />
        </section>

        <section className="card" id="anio">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div><h2>Cómo va tu año</h2><div className="mut">Ingresos frente a gastos, mes a mes</div></div>
            <div className="r"><button className="sec sm" aria-label="Año anterior" onClick={() => setMonth(`${y - 1}-${month.slice(5)}`)}>‹</button><b>{y}</b><button className="sec sm" aria-label="Año siguiente" onClick={() => setMonth(`${y + 1}-${month.slice(5)}`)}>›</button></div>
          </div>
          <div className="kpis">
            <div className="kpi"><span className="mut">Ingresos {real.length ? 'del año' : 'proyectados'}</span><b>{$(ingY)}</b><span className="mut">{base.length} {base.length === 1 ? 'mes' : 'meses'}</span></div>
            <div className="kpi"><span className="mut">Gastos {real.length ? 'del año' : 'proyectados'}</span><b>{$(gY)}</b><span className="mut">Promedio {$(gY / base.length)} al mes</span></div>
            <div className="kpi"><span className="mut">Saldo del año</span><b style={{ color: ingY - gY >= 0 ? 'var(--green)' : 'var(--red)' }}>{$(ingY - gY)}</b><span className="mut">Mes más alto: {worst.lab} ({compact.format(worst.g)})</span></div>
          </div>
          <YearChart yr={yr} />
          <div className="lgd"><span><i style={{ background: '#2f9e44' }} />Ingresos</span><span><i style={{ background: '#ff4d5e' }} />Gastos</span><span><i style={{ background: '#c81e3a' }} />Gastos mayores que ingresos</span><span>Tono suave = mes futuro</span></div>
          {real.length > 0 && <><h3>Ahorro acumulado del año</h3><AccChart yr={yr} /></>}
          <p className="mut">Los meses futuros solo incluyen fijos, cuotas e ingresos fijos programados. El salario se toma igual en todos los meses.</p>
        </section>

        <div className="g2">
          <section className="card"><h2>Evolución de los gastos</h2><div className="mut">Últimos 6 meses · fijos, cuotas y variables</div>
            <div style={{ marginTop: 14 }}><Bars arr={arr} /></div>
            <div className="lgd"><span><i style={{ background: '#3f7fa6' }} />Fijos</span><span><i style={{ background: '#8b5cf6' }} />Cuotas de deudas</span><span><i style={{ background: '#ff4d5e' }} />Variables</span><span><i style={{ background: '#2f9e44' }} />Ingresos</span></div>
          </section>
          <section className="card"><h2>Gastos por categoría</h2><div className="mut">{range}</div>
            {catTot > 0 ? (
              <div className="chartrow" style={{ marginTop: 14 }}>
                <Donut list={groups} tot={catTot} />
                <div className="dl">
                  {groups.map(([n, v]) => { const c = CAT[n] || ['➕', '#c9c4bc']; return (
                    <div className="dr" key={n}><i style={{ background: c[1] }} /><span className="dn">{c[0]} {n}</span><span className="mut">{Math.round((v / catTot) * 100)}%</span><b>{$(v)}</b></div>
                  ) })}
                </div>
              </div>
            ) : <div className="empty">Agrega gastos para ver el reparto por categoría.</div>}
          </section>
        </div>

        <button className="add" onClick={() => setModal({})}><span>+</span>Agregar gasto, ingreso o deuda</button>
      </main>
      <button className="fab" aria-label="Agregar" onClick={() => setModal({})}>+</button>
      {prof && <ProfileModal session={session} profile={d.profile} run={run} onClose={() => setProf(false)} />}
      {modal && <EntryModal run={run} history={[...d.expenses, ...d.charges]} budgets={d.budgets} edit={modal} onClose={() => setModal(null)} />}
    </>
  )
}
