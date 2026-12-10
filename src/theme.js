const KEY = 'gestor-theme'

export const getTheme = () => {
  try { return localStorage.getItem(KEY) || 'light' } catch (e) { return 'light' }
}

export const applyTheme = (t) => {
  try { localStorage.setItem(KEY, t) } catch (e) {}
  const r = document.documentElement
  if (t === 'auto') r.removeAttribute('data-theme')
  else r.setAttribute('data-theme', t)
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  const m = document.querySelector('meta[name=theme-color]')
  if (m) m.setAttribute('content', dark ? '#13111a' : '#f7f4ef')
}
