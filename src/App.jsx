import { lazy, startTransition, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Toaster, toast } from 'sonner'
import { Drawer } from 'vaul'
import * as Dialog from '@radix-ui/react-dialog'
import NumberFlow from '@number-flow/react'
import { Command } from 'cmdk'
import * as Toggle from '@radix-ui/react-toggle'
import { useFloating, offset, flip, shift, useHover, useFocus, useDismiss, useRole, useInteractions, FloatingPortal } from '@floating-ui/react'
import { CameraIcon, Volume2Icon, BellRingIcon, SearchIcon } from '@animateicons/react/lucide'
import { EyeIcon } from './icons/eye.jsx'
import { WalletIcon } from './icons/wallet.jsx'
import { BellIcon } from './icons/bell.jsx'
import { SunIcon } from './icons/sun.jsx'
import { MoonIcon } from './icons/moon.jsx'
import { ScanTextIcon } from './icons/scan-text.jsx'
import { MODES, SAMPLES, ECOSYSTEM, ECO_FLOWS } from './data.js'
import { BorderTrail } from './components.jsx'
/* Round 37 performance: confetti (react-rewards) is lazy-loaded so it is
   not in the initial bundle; ecosystem-card and BorderTrail motion moved to CSS
   entrance animations with the same stagger (animated icons still use it). */
const AutoReward = lazy(() => import('./reward.jsx'))

/* Floating UI tooltip: explains a button without crowding an older user's screen */
function Tip({ label, children }) {
  const [open, setOpen] = useState(false)
  const { refs, floatingStyles, context } = useFloating({
    open, onOpenChange: setOpen, placement: 'bottom',
    middleware: [offset(10), flip(), shift({ padding: 12 })],
  })
  const hover = useHover(context, { delay: { open: 350, close: 0 } })
  const focus = useFocus(context)
  const dismiss = useDismiss(context)
  const role = useRole(context, { role: 'tooltip' })
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role])
  return <>
    <span ref={refs.setReference} {...getReferenceProps()} className="tipwrap">{children}</span>
    {open && <FloatingPortal><span ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className="tooltip">{label}</span></FloatingPortal>}
  </>
}

/* Settings row: label, explanation, large switch */
function SettingSwitch({ title, desc, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="setting-row" onClick={() => onChange(!checked)}>
      <span className="setting-text"><strong>{title}</strong><small>{desc}</small></span>
      <span className={`switch ${checked ? 'on' : ''}`} aria-hidden="true"><span className="switch-knob" /></span>
    </button>
  )
}

const greeting = () => {
  const h = new Date().getHours()
  if (h >= 4 && h < 12) return ['Good morning', 'sun']
  if (h >= 12 && h < 18) return ['Good afternoon', 'sun']
  return ['Good evening', 'moon']
}

const Icon = ({ name, size = 30 }) => {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    bottle: <><path d="M9 3h6M10 3v3l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V3"/><path d="M8 13h8M12 10v6M9 13h6"/></>,
    pack: <><path d="M5 8l7-4 7 4v8l-7 4-7-4z"/><path d="M5 8l7 4 7-4M12 12v8"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
    camera: <><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></>,
    ear: <><path d="M6 10a6 6 0 1 1 12 0c0 4-3 4-3 7a3 3 0 0 1-6 0"/><path d="M9.5 10a2.5 2.5 0 1 1 5 0c0 2-1.5 2-1.5 4"/></>,
    check: <path d="M4 12.5l5 5L20 6.5"/>,
    bell: <><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></>,
    help: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12v1.5"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.5 1.5M18 18l1.5 1.5M19.5 4.5L18 6M6 18l-1.5 1.5"/></>,
    warn: <><path d="M12 3L2.5 20h19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="0.5" fill="currentColor"/></>,
    pencil: <><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/></>,
    eye: <><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></>,
    receipt: <><path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21z"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
    mega: <><path d="M4 10v5l3 .5V9.5z"/><path d="M7 9.5L19 4v16l-12-4.5"/><path d="M9.5 16.5V20a1.5 1.5 0 0 0 3 0v-2.6"/></>,
    menu: <><path d="M6 3v7a2 2 0 0 0 2 2v9M6 3v4M10 3v4a2 2 0 0 1-2 2"/><path d="M18 3c-1.8 1.6-2.6 4-2.6 6.4 0 1.9 1 3.1 2.6 3.1V21"/></>,
    wallet: <><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 7l14-2.5A2 2 0 0 1 20 6.5V7"/><circle cx="16.5" cy="13" r="1.3" fill="currentColor"/></>,
    download: <><path d="M12 3v12M6.5 10.5L12 16l5.5-5.5"/><path d="M4 20h16"/></>,
    truck: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></>,
    ticket: <><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a2.5 2.5 0 0 0 0-5z"/><path d="M13 6v2M13 11v2M13 16v2"/></>,
    cart: <><path d="M3 4h2l2.4 12.2A2 2 0 0 0 9.4 18h7.9a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></>,
    gauge: <><path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M3 18h18"/></>,
    gear: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/><path d="M4 12h3M11 12h9"/><circle cx="9" cy="12" r="2.4"/></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></>,
    shield: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></>,
    book: <><path d="M5 4h13a1 1 0 0 1 1 1v15H6a1 1 0 0 1-1-1z"/><path d="M5 17a2 2 0 0 1 2-2h12"/><path d="M9 8h6"/></>,
    heart: <path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z"/>,
  }
  return <svg {...p}>{paths[name]}</svg>
}

const Logo = () => (
  <span className="logo" aria-label="PlainSight">
    <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
      <path className="logo-eye" d="M4 24S11 10 24 10s20 14 20 14-7 14-20 14S4 24 4 24z" fill="none" stroke="#233357" strokeWidth="3.4" strokeLinecap="round"/>
      <circle className="logo-sun" cx="24" cy="24" r="7.5" fill="#B48934"/>
      <circle className="logo-pupil" cx="24" cy="24" r="3.2" fill="#202633"/>
    </svg>
    <span>PlainSight</span>
  </span>
)

export const CATEGORIES = ['Staples','Protein','Produce','Drinks','Snacks','Household','Health','Other']
const CAT_RULES = [
  ['Staples', /rice|cooking oil|\boil\b|sugar|flour|salt|noodles?|ground coffee|coffee beans?|tea bags?|beras|gula|tepung|minyak|garam|mie|kopi bubuk|teh celup/i],
  ['Protein', /\b(eggs?|chicken|beef|meat|fish|tempeh|tofu|milk|cheese|telur|ayam|daging|ikan|tempe|tahu|susu|keju)\b/i],
  ['Produce', /vegetables?|spinach|kangkung|carrots?|potatoes?|shallots?|onions?|chil(?:i|li|ies)|bananas?|oranges?|apples?|tomatoes?|sayur|bayam|wortel|kentang|bawang|cabai|pisang|jeruk|apel|tomat/i],
  ['Drinks', /iced tea|coffee|juice|syrup|mineral water|sweet tea|\btea\b|soda|es teh|kopi|jus|sirup|air mineral|teh manis/i],
  ['Snacks', /biscuits?|cookies?|crackers?|chocolate|candy|bread|fried snacks?|chips|biskuit|kerupuk|cokelat|permen|roti|gorengan/i],
  ['Household', /soap|shampoo|detergent|tissues?|toothpaste|toothbrush|laundry|sabun|sampo|deterjen|tisu|pasta gigi|sikat/i],
  ['Health', /medicine|vitamins?|paracetamol|masks?|bandages?|plasters?|obat|parasetamol|masker|plester/i],
]
export const classify = name => (CAT_RULES.find(([,re]) => re.test(name)) || ['Other'])[0]
/* Legacy Indonesian values stored by earlier versions are migrated on load,
   so old records keep working under the English UI. */
const LEGACY_CATEGORIES = { 'Bahan pokok':'Staples', 'Lauk & protein':'Protein', 'Sayur & buah':'Produce',
  'Minuman':'Drinks', 'Jajan':'Snacks', 'Kebersihan':'Household', 'Kesehatan':'Health', 'Lainnya':'Other' }
const LEGACY_PROFILES = { Saya:'Me', Ibu:'Mother', Ayah:'Father', Anak:'Child' }
const LEGACY_SOURCES = { 'scan-otomatis':'auto-scan', 'manual-cadangan':'manual-fallback' }
const migrateProfile = profile => LEGACY_PROFILES[profile] || profile || 'Me'
const migrateProfileNames = saved => {
  const out = { Me:'Me', Mother:'Mother', Father:'Father', Child:'Child' }
  if (saved && typeof saved === 'object') for (const [key, value] of Object.entries(saved)) {
    const id = migrateProfile(key)
    if (typeof value === 'string' && value.trim()) out[id] = value === key ? id : value
  }
  return out
}
const withCats = e => ({...e,
  profile: e.profile ? migrateProfile(e.profile) : e.profile,
  store: e.store === 'Catatan manual' ? 'Manual entry' : e.store,
  source: LEGACY_SOURCES[e.source] || e.source,
  items: e.items.map(it => ({...it, category: LEGACY_CATEGORIES[it.category] || it.category || classify(it.name)}))})

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage full: keep the app alive, data stays in memory */ } }
/* Ronde 34 bugfix: local (not UTC) calendar dates — toISOString() is still
   yesterday in local time until 07:00, which broke "today", month, and deadlines. */
const localDateStr = (t = Date.now()) => { const d = new Date(t)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const uid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000)
/* Corrupt or hand-edited storage/backup must never crash the app. */
const saneDate = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return null
  const d = new Date(v + 'T00:00:00'); return isNaN(d) || localDateStr(d.getTime()) !== v ? null : v }
const dedupeIds = rows => { const seen = new Set(); return rows.map(r => {
  if (seen.has(r.id)) r = { ...r, id: uid() }; seen.add(r.id); return r }) }
const saneExpenses = v => dedupeIds((Array.isArray(v) ? v : []).filter(e => e && typeof e === 'object')
  .map(e => withCats({ ...e, id: e.id ?? uid(), date: saneDate(e.date) || localDateStr(),
    store: String(e.store || 'Manual entry'), total: Math.max(0, Number(e.total) || 0),
    items: (Array.isArray(e.items) ? e.items : []).filter(it => it && typeof it === 'object')
      .map(it => ({ ...it, name: String(it.name || 'Item'), price: Math.max(0, Number(it.price) || 0) })) })))
const saneReminders = v => dedupeIds((Array.isArray(v) ? v : []).filter(r => r && typeof r === 'object' && MODES[r.mode])
  .map(r => ({ ...r, id: r.id ?? uid(), label: String(r.label || 'Reminder'), detail: String(r.detail || ''),
    done: !!r.done, profile: migrateProfile(r.profile),
    due: saneDate(r.due),
    checklist: (Array.isArray(r.checklist) ? r.checklist : []).filter(c => c && typeof c === 'object')
      .map(c => ({ label: String(c.label || ''), done: !!c.done })) })))
const saneHistory = v => dedupeIds((Array.isArray(v) ? v : []).filter(h => h && typeof h === 'object' && MODES[h.mode])
  .map(h => ({ ...h, id: h.id ?? uid(), title: String(h.title || ''), when: String(h.when || '') })))
/* Imported/stored flows and snoozes are sanitized too: a hand-edited backup
   with object values must not crash rendering. */
const ECO_IDS = ['baca','dompet','sehat','keluarga','usaha','warga','belajar']
const saneFlows = v => dedupeIds((Array.isArray(v) ? v : [])
  .filter(f => f && typeof f === 'object' && ECO_IDS.includes(f.from) && ECO_IDS.includes(f.to))
  .map(f => ({ id: f.id ?? uid(), from: f.from, to: f.to, mode: MODES[f.mode] ? f.mode : 'dokumen',
    depth: f.depth === 2 ? 2 : 1, what: String(f.what || ''), title: String(f.title || ''),
    when: String(f.when || ''), profile: migrateProfile(f.profile) }))).slice(0, 90)
const saneSnooze = v => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  .map(([k, val]) => [({ 'turunan-kulakan':'derived-stockup', 'turunan-anggaran':'derived-budget', 'turunan-harga':'derived-price', 'turunan-obat':'derived-medicine' })[k] || k, saneDate(val)])
  .filter(([, val]) => val))
const saneMoney = v => { const n = Number(v); return Number.isFinite(n) ? Math.min(1e12, Math.max(0, n)) : 0 }

const PAGE_ORDER = ['baca', 'pengeluaran', 'riwayat', 'pengingat', 'pengaturan']

export default function App() {
  const [page, setPage] = useState('baca')
  const [navPage, setNavPage] = useState('baca') // navbar state: urgent, never waits for the page render
  const [navDir, setNavDir] = useState(1) // 1 = forward to the next tab, -1 = back
  const navRef = useRef(null)
  const indRef = useRef(null)
  const indPlaced = useRef(false)
  const goPage = id => {
    setNavDir(Math.sign(PAGE_ORDER.indexOf(id) - PAGE_ORDER.indexOf(navPage)) || 1)
    // Navbar first (urgent), page content as an interruptible transition:
    // rendering the new screen must not block the indicator's first frames.
    setNavPage(id)
    startTransition(() => { setEcoRoom(null); setPage(id) })
  }
  const [big, setBig] = useState(() => load('ps-big', false) === true)
  const [sample, setSample] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [mode, setMode] = useState('obat')
  const [detected, setDetected] = useState(null) // {mode, confidence, source} from automatic detection
  const [stage, setStage] = useState(0) // 0 idle, 1..3 processing, 4 done
  const [fields, setFields] = useState([])
  const [corrected, setCorrected] = useState({})
  const [confirmDose, setConfirmDose] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [history, setHistory] = useState(() => saneHistory(load('ps-history', [])))
  const [reminders, setReminders] = useState(() => saneReminders(load('ps-reminders', [])))
  const [expenses, setExpenses] = useState(() => saneExpenses(load('ps-expenses', [])))
  const [catFilter, setCatFilter] = useState('All')
  const [autoResult, setAutoResult] = useState(null) // proof of the automatic record from a scan
  const [scanRun, setScanRun] = useState(0)
  const [budget, setBudget] = useState(() => saneMoney(load('ps-budget', 0)))
  const [query, setQuery] = useState('')
  const [editIdx, setEditIdx] = useState(null)
  const [editVal, setEditVal] = useState('')
  const [manual, setManual] = useState({name:'',price:'',store:'Manual entry'})
  const [photoQ, setPhotoQ] = useState(null)
  const [voiceRate, setVoiceRate] = useState(() => { const v = load('ps-voice-rate', load('ps-slow-voice', true) ? 0.82 : 1); return [0.82, 1, 1.18].includes(v) ? v : 0.82 })
  /* Round 37 a11y: first visit respects the OS reduced-motion setting;
     an explicit in-app choice afterwards always wins. */
  const [reduceMotion, setReduceMotion] = useState(() => {
    try { const saved = localStorage.getItem('ps-reduce-motion')
      return saved === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : JSON.parse(saved) === true
    } catch { return false }
  })
  /* Round 32: name under the icon. Every tab keeps one fixed size with the
     label slot reserved under the icon, so nothing expands or shifts: the
     active name fades/rises in (transform + opacity), the icon glides up
     to make room, and the indicator is a FLIP transform animation to the
     active button's exact geometry, known up front. One 340ms duration +
     easing drives all of it (round 29 smoothness kept). */
  const navBadgeCount = reminders.filter(r => !r.done).length
  useLayoutEffect(() => {
    const nav = navRef.current, ind = indRef.current
    if (!nav || !ind) return
    let alive = true
    const place = animate => {
      const btns = [...nav.querySelectorAll('button')]
      const idx = PAGE_ORDER.indexOf(navPage)
      const btn = btns[idx]
      if (!btn) return
      // Final geometry is simply the active button's box: tab size never
      // changes when the name appears under the icon.
      const fin = { x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight }
      const navRect = nav.getBoundingClientRect()
      const prevRect = ind.getBoundingClientRect()
      const prev = { x: prevRect.left - navRect.left, y: prevRect.top - navRect.top, w: prevRect.width, h: prevRect.height }
      ind.getAnimations().forEach(a => a.cancel())
      ind.style.width = fin.w + 'px'
      ind.style.height = fin.h + 'px'
      ind.style.transform = `translate(${fin.x}px, ${fin.y}px)`
      const moved = Math.abs(prev.x - fin.x) + Math.abs(prev.y - fin.y) + Math.abs(prev.w - fin.w) > 0.5
      if (animate && indPlaced.current && moved && !reduceMotion &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ind.animate([
          { transform: `translate(${prev.x}px, ${prev.y}px) scale(${prev.w / fin.w}, ${prev.h / fin.h})` },
          { transform: `translate(${fin.x}px, ${fin.y}px) scale(1, 1)` },
        ], { duration: 340, easing: 'cubic-bezier(.65,0,.35,1)' })
      }
      indPlaced.current = true
    }
    place(true)
    let lastW = nav.clientWidth, lastH = nav.clientHeight
    const ro = new ResizeObserver(() => {
      if (Math.abs(nav.clientWidth - lastW) < 0.5 && Math.abs(nav.clientHeight - lastH) < 0.5) return
      lastW = nav.clientWidth; lastH = nav.clientHeight
      place(false)
    })
    ro.observe(nav)
    document.fonts?.ready.then(() => { if (alive && !ind.getAnimations().length) place(false) })
    return () => { alive = false; ro.disconnect() }
  }, [navPage, navBadgeCount, reduceMotion])
  const [highContrast, setHighContrast] = useState(() => load('ps-high-contrast', false) === true)
  const [vibrate, setVibrate] = useState(() => load('ps-vibrate', true) !== false)
  const [profileNames, setProfileNames] = useState(() => migrateProfileNames(load('ps-profile-names', {})))
  const [wipeOpen, setWipeOpen] = useState(false)
  const [theme, setTheme] = useState(() => { const v = load('ps-theme', 'system'); return ['system','light','dark'].includes(v) ? v : 'system' })
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = e => setSystemDark(e.matches)
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [])
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
  const [autoSpeak, setAutoSpeak] = useState(() => load('ps-auto-speak', true) !== false)
  const [expQuery, setExpQuery] = useState('')
  const [palette, setPalette] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [highlight, setHighlight] = useState(null) // {kind, id} of the opened search result card
  const [profile, setProfile] = useState(() => migrateProfile(load('ps-profile', 'Me')))
  const [ecoRoom, setEcoRoom] = useState(null) // open ecosystem sub-project room
  const [flows, setFlows] = useState(() => saneFlows(load('ps-flows', []))) // proof of data flows between sub-projects
  const [ecoFilter, setEcoFilter] = useState('all') // filter the flow feed by sub-project
  const [actionSnooze, setActionSnooze] = useState(() => saneSnooze(load('ps-action-snooze', {}))) // plan actions snoozed until a date
  const [showSnoozed, setShowSnoozed] = useState(false)
  const [profileFilter, setProfileFilter] = useState('All')
  const [headScroll, setHeadScroll] = useState({ scrolled: false, pct: 0 })
  /* Round 37: offline/install state + screen-reader page announcer. */
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches)
  const [announce, setAnnounce] = useState('')
  const keyboardNav = useRef(false)
  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - innerHeight
        setHeadScroll({ scrolled: scrollY > 24, pct: max > 0 ? Math.min(100, scrollY / max * 100) : 0 })
        ticking = false
      })
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [page])
  const importRef = useRef(null)
  const highlightTimer = useRef(null)
  const timer = useRef(null)
  const autoHandledRef = useRef(0)

  useEffect(() => save('ps-big', big), [big])
  useEffect(() => save('ps-history', history), [history])
  useEffect(() => save('ps-reminders', reminders), [reminders])
  useEffect(() => save('ps-expenses', expenses), [expenses])
  useEffect(() => save('ps-budget', budget), [budget])
  useEffect(() => save('ps-voice-rate', voiceRate), [voiceRate])
  useEffect(() => save('ps-reduce-motion', reduceMotion), [reduceMotion])
  /* Round 33 (Junes): every icon draws itself when clicked / activated.
     pathLength=1 normalises every stroke so one dash animation forms any
     icon; a capture click listener replays it on the clicked control's
     icons and lets it finish (a plain :active rule would cancel on
     release). Reduced motion (setting or OS) skips it entirely. */
  useEffect(() => {
    const GEO = 'svg path, svg circle, svg rect, svg line, svg polyline, svg polygon'
    const tag = root => root.querySelectorAll?.(GEO).forEach(el => el.setAttribute('pathLength', '1'))
    tag(document)
    const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) tag(n) })))
    mo.observe(document.body, { childList: true, subtree: true })
    const onClick = e => {
      if (reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const host = e.target.closest?.('button, a, summary, label, [role="switch"], [cmdk-item]')
      if (!host) return
      host.querySelectorAll('svg').forEach(svg => {
        svg.classList.remove('icon-drawing')
        void svg.getBoundingClientRect() // restart the draw from zero
        svg.classList.add('icon-drawing')
        setTimeout(() => svg.classList.remove('icon-drawing'), 720)
      })
    }
    addEventListener('click', onClick, true)
    return () => { mo.disconnect(); removeEventListener('click', onClick, true) }
  }, [reduceMotion])
  useEffect(() => save('ps-high-contrast', highContrast), [highContrast])
  useEffect(() => save('ps-vibrate', vibrate), [vibrate])
  useEffect(() => save('ps-profile-names', profileNames), [profileNames])
  useEffect(() => save('ps-theme', theme), [theme])
  useEffect(() => save('ps-auto-speak', autoSpeak), [autoSpeak])
  useEffect(() => save('ps-profile', profile), [profile])
  useEffect(() => save('ps-flows', flows), [flows])
  useEffect(() => save('ps-action-snooze', actionSnooze), [actionSnooze])
  useEffect(() => { speechSynthesis?.cancel(); setSpeaking(false) }, [page])
  useEffect(() => () => { clearInterval(timer.current); speechSynthesis?.cancel() }, [])
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p); return }
      /* Round 37 a11y: Alt+1..5 jumps between the five screens. */
      if (e.altKey && !e.metaKey && !e.ctrlKey && /^[1-5]$/.test(e.key)) {
        e.preventDefault(); keyboardNav.current = true; goPage(PAGE_ORDER[Number(e.key) - 1]); return
      }
      if (e.key === 'Tab') keyboardNav.current = true
    }
    const onPointer = () => { keyboardNav.current = false }
    addEventListener('keydown', onKey); addEventListener('pointerdown', onPointer, true)
    return () => { removeEventListener('keydown', onKey); removeEventListener('pointerdown', onPointer, true) }
  }, [navPage])
  /* Round 37: online status, install prompt, service-worker update toast. */
  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => { setOnline(false); toast('You are offline. PlainSight keeps working on this device.') }
    const onInstall = e => { e.preventDefault(); setInstallPrompt(e) }
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); toast.success('PlainSight installed on this device.') }
    const onUpdate = () => toast('A new PlainSight version is ready.', {
      action: { label: 'Refresh', onClick: () => location.reload() }, duration: 12000 })
    addEventListener('online', onOnline); addEventListener('offline', onOffline)
    addEventListener('beforeinstallprompt', onInstall); addEventListener('appinstalled', onInstalled)
    addEventListener('plainsight-update-ready', onUpdate)
    return () => { removeEventListener('online', onOnline); removeEventListener('offline', onOffline)
      removeEventListener('beforeinstallprompt', onInstall); removeEventListener('appinstalled', onInstalled)
      removeEventListener('plainsight-update-ready', onUpdate) }
  }, [])

  const dz = useDropzone({
    accept: { 'image/*': [] }, multiple: false,
    onDropRejected: () => toast.error('That file is not an image. Choose a photo of the document.'),
    onDrop: files => {
      const f = files[0]; if (!f) return
      const url = URL.createObjectURL(f)
      setPhoto(old => { if (old) URL.revokeObjectURL(old); return url })
      setSample(null); setPhotoQ(null); setDetected(null); setAutoResult(null); setConfirmDose(false); startRead(null, true)
      const img = new Image()
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); const W = 160
          c.width = W; c.height = Math.max(1, Math.round(W * img.height / img.width))
          const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height)
          const d = x.getImageData(0, 0, c.width, c.height).data
          let sum = 0, edges = 0, n = 0
          const gray = i => 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]
          for (let j = 0; j < d.length; j += 16) { sum += gray(j); n++ }
          for (let yy = 1; yy < c.height - 1; yy++) for (let xx = 1; xx < c.width - 1; xx++) {
            const i = (yy*c.width+xx)*4; edges += Math.abs(gray(i) - gray(i+4)) + Math.abs(gray(i) - gray(i+c.width*4))
          }
          const bright = sum / n, sharp = edges / Math.max(1,(c.width-2)*(c.height-2))
          setPhotoQ({ bright: Math.round(bright), sharp: Math.round(sharp*10)/10,
            dark: bright < 70, brightOut: bright > 225, blurry: sharp < 6 })
        } catch { setPhotoQ(null) }
      }
      img.src = url
      toast.success('Photo received. Reading it automatically now.')
    },
  })

  const pickSample = s => {
    setSample(s); setPhoto(old => { if (old) URL.revokeObjectURL(old); return null })
    setMode(s.mode); setDetected({ mode: s.mode, confidence: s.confidence, source: 'sample' }); setConfirmDose(false); setCorrected({}); setAutoResult(null)
    setTimeout(() => document.getElementById('stage-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
    startRead(s, false, true)
  }

  const startRead = (nextSample = sample, hasPhoto = !!photo, freshPick = false) => {
    if (!nextSample && !hasPhoto) { toast.error('Choose a photo or a sample first.'); return }
    if (!freshPick && nextSample && nextSample === sample && mode !== nextSample.mode) {
      toast.error('Detection was corrected to ' + MODES[mode].label + ', but this demo sample is a ' +
        MODES[nextSample.mode].label + '. Tap the matching sample so the record is not filed under the wrong type.')
      return
    }
    setAutoResult(null)
    setScanRun(run => run + 1)
    setStage(1)
    let n = 1
    clearInterval(timer.current)
    timer.current = setInterval(() => {
      n += 1
      if (n <= 3) setStage(n)
      else {
        clearInterval(timer.current); setStage(4)
        if (nextSample) setFields(nextSample.fields)
      }
    }, 750)
  }

  const speakingText = useRef('')
  const speak = (text, force = false) => {
    if (!('speechSynthesis' in window)) { toast.error('Speech is not available on this device.'); return }
    // Only the same text toggles stop; a different Listen speaks that text.
    if (speaking && !force && speakingText.current === text) {
      speechSynthesis.cancel(); setSpeaking(false); speakingText.current = ''; return
    }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = voiceRate
    const done = () => { if (speakingText.current === text) { setSpeaking(false); speakingText.current = '' } }
    u.onend = done; u.onerror = done
    speakingText.current = text
    setSpeaking(true); speechSynthesis.speak(u)
  }

  const rp = n => 'Rp' + n.toLocaleString('en-US')

  const undoAuto = result => {
    if (!result || result.status === 'undone' || result.status === 'duplicate') return
    if (result.kind === 'expense') setExpenses(x => x.filter(e => e.id !== result.id))
    else setReminders(x => x.filter(r => r.id !== result.id))
    setAutoResult({ ...result, status: 'undone' })
    toast('Automatic record undone.')
  }

  const restoreAuto = () => {
    if (!autoResult?.payload) return
    if (autoResult.kind === 'expense') setExpenses(x => [autoResult.payload, ...x.filter(e => e.id !== autoResult.id)])
    else setReminders(x => [autoResult.payload, ...x.filter(r => r.id !== autoResult.id)])
    setAutoResult({ ...autoResult, status: 'saved' })
    toast.success('Automatic record restored.')
  }

  // Round 18: every finished scan writes flow proof from Read to the target
  // sub-project, plus a real cross effect: receipt items tick the Family shopping checklist.
  const recordFlows = (sample, extra = '', chains = []) => {
    const now = new Date()
    const rows = (ECO_FLOWS[sample.mode] || []).map(([to, what], i) => ({
      id: uid() + i, from: 'baca', to, mode: sample.mode, depth: 1,
      what: extra && i === 0 ? `${what}. ${extra}` : what,
      title: sample.title, when: now.toLocaleString('en-US'), profile,
    }))
    // Round 19: chained flows — one sub-project's result triggers the next
    const chainRows = chains.map(([from, to, what], i) => ({
      id: uid() + 100 + i, from, to, mode: sample.mode, depth: 2,
      what, title: sample.title, when: now.toLocaleString('en-US'), profile,
    }))
    const all = [...chainRows, ...rows]
    if (all.length) setFlows(f => [...all, ...f].slice(0, 90))
    return all
  }
  // A receipt ticks both the Family shopping checklist AND the Business stock-up checklist
  const crossCheckChecklists = record => {
    const words = record.items.map(it => it.name.toLowerCase().split(' ')[0]).filter(w => w.length >= 3)
    const hit = c => !c.done && words.some(w =>
      new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?\\b').test(c.label.toLowerCase()))
    const count = mode => reminders.filter(r => r.mode === mode)
      .flatMap(r => r.checklist || []).filter(hit).length
    const matched = { belanja: count('belanja'), stok: count('stok') }
    setReminders(rs => rs.map(r => {
      if (!['belanja', 'stok'].includes(r.mode) || !r.checklist?.length) return r
      const checklist = r.checklist.map(c => hit(c) ? { ...c, done: true } : c)
      return { ...r, checklist, done: checklist.every(c => c.done) }
    }))
    return matched
  }
  // Automation chain per mode: the receiving sub-project passes data on to another
  const chainFor = (sample, matched) => {
    const chains = []
    if (sample.mode === 'struk') {
      if (matched?.belanja) chains.push(['dompet', 'keluarga', `${matched.belanja} shopping checklist item${matched.belanja === 1 ? '' : 's'} ticked automatically from the receipt`])
      if (matched?.stok) chains.push(['dompet', 'usaha', `${matched.stok} Business stock-up item${matched.stok === 1 ? '' : 's'} ticked automatically from the receipt`])
      chains.push(['dompet', 'usaha', 'Latest receipt prices update the Business stock-up reference and fair prices'])
    }
    if (sample.mode === 'utang') chains.push(['usaha', 'dompet', 'Total Business receivables feed into the Wallet money view'])
    if (sample.mode === 'stok') chains.push(['usaha', 'dompet', 'The Business stock-up checklist requests a cost estimate from Wallet prices'])
    if (sample.mode === 'obat') chains.push(['sehat', 'keluarga', `Dose reminder tagged for ${pname(profile)} so the whole family can see it`])
    if (sample.mode === 'makanan') chains.push(['sehat', 'keluarga', 'Allergen note shared to Family reminders'])
    if (sample.mode === 'surat') chains.push(['warga', 'dompet', 'Official Civic bill forwarded as a Wallet obligation'])
    if (sample.mode === 'arsip') {
      chains.push(['warga', 'dompet', 'Important-document tax cost added to Wallet obligations'])
      chains.push(['warga', 'keluarga', 'Document renewal deadline forwarded to Family reminders'])
    }
    if (sample.mode === 'dokumen') chains.push(['warga', 'keluarga', 'Civic paperwork checklist forwarded to Family'])
    if (sample.mode === 'jadwal' || sample.mode === 'pengumuman') chains.push(['keluarga', 'sehat', 'Check-up and community health post schedule forwarded to Health monitoring'])
    if (sample.mode === 'belanja') chains.push(['keluarga', 'dompet', 'Shopping checklist waits for a Wallet receipt to tick items automatically'])
    if (sample.mode === 'pelajaran') {
      chains.push(['belajar', 'keluarga', 'Homework parent tasks forwarded to Family reminders for ' + pname(profile)])
      chains.push(['belajar', 'dompet', 'School fee deadline from the homework note tracked in Wallet'])
    }
    if (sample.mode === 'nilai') chains.push(['belajar', 'keluarga', 'Parent-teacher meeting and the below-target subject forwarded to Family'])
    return chains
  }

  // Core of round 10: scan finished = recorded immediately. No save press.
  // Medicine is the only safety exception: its reminder is created after the dose is confirmed.
  useEffect(() => {
    if (stage !== 4 || !sample || !scanRun || autoHandledRef.current === scanRun) return
    if (sample.mode === 'obat' && !confirmDose) {
      if (autoSpeak && autoHandledRef.current !== -scanRun) { autoHandledRef.current = -scanRun; speak(sample.explanation, true) }
      return
    }
    const alreadySpoke = autoHandledRef.current === -scanRun
    autoHandledRef.current = scanRun
    if (autoSpeak && !alreadySpoke) speak(sample.explanation, true)
    const now = new Date()
    if (vibrate) navigator.vibrate?.(60)
    setHistory(h => [{ id: uid(), sampleId: sample.id, title: sample.title, mode: sample.mode, when: now.toLocaleString('en-US') }, ...h].slice(0, 30))

    if (sample.action.kind === 'expense' && sample.expense) {
      const sourceKey = `scan:${sample.id}:${sample.expense.date}:${sample.expense.store}:${sample.expense.total}:${profile}`
      const existing = expenses.find(e => e.sourceKey === sourceKey)
      if (existing) {
        setAutoResult({ kind: 'expense', id: existing.id, status: 'duplicate', payload: existing,
          title: 'This receipt is already recorded automatically', detail: `${existing.store} · ${rp(existing.total)} · not duplicated` })
        recordFlows(sample, 'Already recorded earlier, not duplicated in Wallet.')
        return
      }
      const record = withCats({ id: uid(), ...sample.expense, profile, source: 'auto-scan', sourceKey, recordedAt: now.toISOString() })
      const result = { kind: 'expense', id: record.id, status: 'saved', payload: record,
        title: 'Expense recorded automatically', detail: `${record.store} · ${rp(record.total)} · ${record.items.length} item${record.items.length === 1 ? '' : 's'}` }
      setExpenses(x => [record, ...x.filter(e => e.sourceKey !== sourceKey)])
      const matched = crossCheckChecklists(record)
      const bits = [matched.belanja && `${matched.belanja} Family shopping checklist item${matched.belanja === 1 ? '' : 's'} ticked automatically`,
        matched.stok && `${matched.stok} Business stock-up item${matched.stok === 1 ? '' : 's'} ticked automatically`].filter(Boolean)
      recordFlows(sample, bits.length ? bits.join('; ') + '.' : '', chainFor(sample, matched))
      setAutoResult(result)
      toast.success('Receipt added automatically to Expense Records.', { action: { label: 'Undo', onClick: () => undoAuto(result) } })
      return
    }

    const sourceKey = `scan:${sample.id}:${sample.action.detail}:${profile}`
    const existing = reminders.find(r => r.sourceKey === sourceKey && !r.done)
    if (existing) {
      setAutoResult({ kind: 'reminder', id: existing.id, status: 'duplicate', payload: existing,
        title: 'Already in Reminders', detail: `${existing.label} · not duplicated` })
      recordFlows(sample, 'Already there earlier, not duplicated.')
      return
    }
    const record = { id: uid(), label: sample.action.label, detail: sample.action.detail,
      mode: sample.mode, done: false, profile, due: sample.action.due || null,
      checklist: (sample.action.items || []).map(label => ({ label, done: false })),
      source: 'auto-scan', sourceKey, recordedAt: now.toISOString() }
    const result = { kind: 'reminder', id: record.id, status: 'saved', payload: record,
      title: sample.action.kind === 'checklist' ? 'Checklist created automatically' : 'Reminder created automatically',
      detail: `${record.label} · ${record.detail}` }
    setReminders(x => [record, ...x.filter(r => r.sourceKey !== sourceKey)])
    recordFlows(sample, '', chainFor(sample))
    setAutoResult(result)
    toast.success(result.title + '.', { action: { label: 'Undo', onClick: () => undoAuto(result) } })
  }, [stage, sample, scanRun, confirmDose, profile, expenses, reminders, autoSpeak, voiceRate, vibrate])

  const fmtDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const byDay = expenses.reduce((a, e) => { a[e.date] = (a[e.date] || 0) + e.total; return a }, {})
  const byMonth = expenses.reduce((a, e) => { const k = e.date.slice(0, 7); a[k] = (a[k] || 0) + e.total; return a }, {})
  const byCat = expenses.flatMap(e=>e.items).reduce((a,it)=>{const c=it.category||classify(it.name);a[c]=(a[c]||0)+it.price;return a},{})
  const catMax = Math.max(1,...Object.values(byCat))
  const dayMax = Math.max(1,...Object.values(byDay))
  const shownExpenses = expenses.filter(e=>(catFilter==='All'||e.items.some(it=>(it.category||classify(it.name))===catFilter)) && (!expQuery || (e.store+' '+e.date+' '+e.total+' '+(e.profile||'')+' '+e.items.map(i=>i.name+' '+(i.category||classify(i.name))+' '+i.price).join(' ')).toLowerCase().includes(expQuery.toLowerCase())))
  const setItemCat = (eid,idx,cat) => setExpenses(expenses.map(e=>e.id===eid?{...e,items:e.items.map((it,i)=>i===idx?{...it,category:cat}:it)}:e))
  const monthName = k => new Date(k + '-01T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const exportCsv = () => {
    const rows = [['date', 'store', 'item', 'category', 'item_price', 'receipt_total']]
    expenses.forEach(e => e.items.forEach(it => rows.push([e.date, e.store, it.name, it.category || classify(it.name), it.price, e.total])))
    const csvCell = c => { const v = String(c); return `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"` }
    const csv = rows.map(r => r.map(csvCell).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
    a.download = 'plainsight-expenses.csv'; a.click(); URL.revokeObjectURL(a.href)
    toast.success('Expense CSV downloaded.')
  }

  useEffect(() => { if (catFilter !== 'All' && !byCat[catFilter]) setCatFilter('All') }, [catFilter, expenses])
  const m = MODES[mode]
  const stages = ['Detecting the document type', 'Reading the text', 'Explaining and recording automatically']

  const pname = id => profileNames[id] || id
  const pageTitle = ecoRoom ? (ECOSYSTEM.find(x => x.id === ecoRoom)?.name || 'Ecosystem') : { baca:'Read', pengeluaran:'Expense Records', riwayat:'History', pengingat:'Reminders', pengaturan:'Settings' }[page]
  const navItems = [['baca','eye','Read'],['pengeluaran','wallet','Records'],['riwayat','list','History'],['pengingat','bell','Schedule'],['pengaturan','gear','Settings']]
  const exportBackup = () => {
    const data = { app:'PlainSight', exportedAt:new Date().toISOString(), history, reminders, expenses, budget, flows, actionSnooze, settings:{ big, autoSpeak, voiceRate, reduceMotion, highContrast, vibrate, profile, profileNames, theme } }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.download='plainsight-backup.json'; a.click(); URL.revokeObjectURL(a.href)
    toast.success('Local data backup downloaded.')
  }
  const importBackup = async file => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (data.app !== 'PlainSight' || !Array.isArray(data.history) || !Array.isArray(data.reminders) || !Array.isArray(data.expenses))
        throw new Error('shape')
      const old = { history, reminders, expenses, budget, flows, actionSnooze,
        settings: { big, autoSpeak, voiceRate, reduceMotion, highContrast, vibrate, profile, profileNames, theme } }
      setHistory(saneHistory(data.history).slice(0, 30)); setReminders(saneReminders(data.reminders))
      if (Array.isArray(data.flows)) setFlows(saneFlows(data.flows))
      if (data.actionSnooze) setActionSnooze(saneSnooze(data.actionSnooze))
      setExpenses(saneExpenses(data.expenses)); setBudget(saneMoney(data.budget))
      if (data.settings) { const st=data.settings
        if (typeof st.big==='boolean') setBig(st.big)
        if (typeof st.autoSpeak==='boolean') setAutoSpeak(st.autoSpeak)
        if ([0.82,1,1.18].includes(st.voiceRate)) setVoiceRate(st.voiceRate)
        if (typeof st.reduceMotion==='boolean') setReduceMotion(st.reduceMotion)
        if (typeof st.highContrast==='boolean') setHighContrast(st.highContrast)
        if (typeof st.vibrate==='boolean') setVibrate(st.vibrate)
        const restoredProfile = migrateProfile(st.profile)
        if (['Me','Mother','Father','Child'].includes(restoredProfile)) setProfile(restoredProfile)
        if (st.profileNames) setProfileNames(n=>({ ...n, ...migrateProfileNames(st.profileNames) }))
        if (['system','light','dark'].includes(st.theme)) setTheme(st.theme) }
      toast.success('Backup restored on this device.', { action: { label: 'Undo', onClick: () => {
        setHistory(old.history); setReminders(old.reminders); setExpenses(old.expenses); setBudget(old.budget); setFlows(old.flows || []); setActionSnooze(old.actionSnooze || {})
        const os = old.settings; setBig(os.big); setAutoSpeak(os.autoSpeak); setVoiceRate(os.voiceRate)
        setReduceMotion(os.reduceMotion); setHighContrast(os.highContrast); setVibrate(os.vibrate)
        setProfile(os.profile); setProfileNames(os.profileNames); setTheme(os.theme) } } })
    } catch { toast.error('That file is not a valid PlainSight backup. Your data was not changed.') }
  }
  const priceFlags = expenses.flatMap(e => e.items.map(it => {
    const hist = expenses.filter(x => x.id !== e.id).flatMap(x => x.items)
      .filter(h => h.name.toLowerCase().split(' ').slice(0,2).join(' ') === it.name.toLowerCase().split(' ').slice(0,2).join(' '))
      .map(h => h.price).sort((a,b)=>a-b)
    if (!hist.length) return null
    const med = hist[Math.floor(hist.length/2)]
    return it.price > med * 1.3 ? { name: it.name, price: it.price, med, store: e.store } : null
  })).filter(Boolean).filter((f, i, a) => a.findIndex(x => x.name === f.name && x.price === f.price && x.store === f.store) === i).slice(0, 5)
  const weekTotal = (from, to) => expenses.filter(e => {
    const d = Math.round((new Date(localDateStr() + 'T00:00:00') - new Date(e.date + 'T00:00:00')) / 864e5)
    return d >= from && d < to }).reduce((a, e) => a + e.total, 0)
  /* Round 15: search searches CONTENT, not navigation. The index is the user's
     own data: reading history, expense records, reminders, schedule, debt ledger.
     Screen navigation stays with the navbar/tab bar and never appears in results. */
  const normSearch = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,]/g, '')
  const searchIndex = [
    ...expenses.map(e => ({ kind: 'expense', id: e.id, group: 'Expense Records', mode: 'struk',
      title: e.store, detail: `${fmtDate(e.date)} · ${e.items.map(i => i.name).join(', ')} · ${rp(e.total)}`,
      hay: normSearch([e.store, e.date, fmtDate(e.date), e.total, rp(e.total), e.profile || '',
        ...e.items.flatMap(i => [i.name, i.category || classify(i.name), i.price, rp(i.price)])].join(' ')) })),
    ...reminders.map(r => ({ kind: 'reminder', id: r.id, mode: r.mode,
      group: ['pelajaran','nilai'].includes(r.mode) ? 'Learn' : r.mode === 'jadwal' ? 'Schedule' : r.mode === 'utang' ? 'Debt Ledger' : 'Reminders',
      title: r.label, detail: `${r.detail}${r.due ? ' · ' + fmtDate(r.due) : ''} · for ${pname(r.profile || 'Me')}${r.done ? ' · done' : ''}`,
      hay: normSearch([r.label, r.detail, MODES[r.mode]?.label || '', r.profile || 'Me', r.due || '',
        r.due ? fmtDate(r.due) : '', ...(r.checklist || []).map(c => c.label)].join(' ')) })),
    ...history.map(h => ({ kind: 'history', id: h.id, group: 'Reading History', mode: h.mode,
      title: h.title, detail: `${MODES[h.mode]?.label || ''} · ${h.when} · tap to open the reading`,
      hay: normSearch([h.title, MODES[h.mode]?.label || '', h.when].join(' ')) })),
  ]
  const searchTokens = normSearch(searchQ).split(/\s+/).filter(Boolean)
  const searchResults = !searchTokens.length ? [] : searchIndex
    .map(en => ({ ...en, score: searchTokens.reduce((a, t) => a + (normSearch(en.title).includes(t) ? 2 : 0) + (en.hay.includes(t) ? 1 : 0), 0),
      match: searchTokens.every(t => en.hay.includes(t)) }))
    .filter(en => en.match).sort((a, b) => b.score - a.score).slice(0, 30)
  const recentContent = [
    ...searchIndex.filter(en => en.kind === 'expense').slice(0, 3),
    ...searchIndex.filter(en => en.kind === 'reminder').slice(0, 3),
    ...searchIndex.filter(en => en.kind === 'history').slice(0, 3),
  ]
  const openSearchResult = en => {
    setPalette(false); setSearchQ('')
    if (en.kind === 'history') {
      const h = history.find(x => x.id === en.id)
      const sm = SAMPLES.find(x => x.id === h?.sampleId) || SAMPLES.find(x => x.mode === h?.mode)
      goPage('baca'); if (sm) setTimeout(() => pickSample(sm), 60)
      return
    }
    if (en.kind === 'expense') { setCatFilter('All'); setExpQuery(''); goPage('pengeluaran') }
    else { setProfileFilter('All'); goPage('pengingat') }
    setHighlight({ kind: en.kind, id: en.id })
    setTimeout(() => document.getElementById(`${en.kind}-${en.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350)
    clearTimeout(highlightTimer.current)
    highlightTimer.current = setTimeout(() => setHighlight(null), 3200)
  }
  const markText = text => {
    const t = searchTokens[0]; if (!t) return text
    const n = normSearch(text); if (n.length !== String(text).length) return text
    const i = n.indexOf(t); if (i < 0) return text
    return <>{text.slice(0, i)}<mark>{text.slice(i, i + t.length)}</mark>{text.slice(i + t.length)}</>
  }
  const [greetText, greetIcon] = greeting()

  /* ===== Round 18: the ecosystem =====
     Each sub-project has its own room, data flows between sub-projects with proof
     in ps-flows, and ecosystem summaries are computed from the real shared data. */
  const ecoById = id => ECOSYSTEM.find(x => x.id === id)
  const activeRem = reminders.filter(r => !r.done)
  const remByModes = modes => activeRem.filter(r => modes.includes(r.mode))
  const parseRp = text => { const m = String(text).match(/total\s*Rp([\d.,]+)/i) || String(text).match(/Rp([\d.,]+)/); return m ? Number(m[1].replace(/[.,]/g, '')) : 0 }
  const piutangTotal = remByModes(['utang']).reduce((a, r) => a + parseRp(r.detail), 0)
  const kewajibanTotal = remByModes(['surat', 'arsip']).reduce((a, r) => a + parseRp(r.detail), 0)
  const stokChecklist = remByModes(['stok']).flatMap(r => r.checklist || [])
  const priceOf = name => {
    const w = name.toLowerCase().split(' ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp('\\b' + w + 's?\\b')
    const hit = expenses.flatMap(e => e.items).find(it => re.test(it.name.toLowerCase()))
    return hit ? hit.price : 0
  }
  const kulakanEstimate = stokChecklist.filter(c => !c.done).reduce((a, c) => a + priceOf(c.label), 0)
  const belanjaChecklist = remByModes(['belanja']).flatMap(r => r.checklist || [])
  const ecoMetrics = {
    baca: [[history.length, 'documents read'], [new Set(history.map(h => h.mode)).size, 'types detected'], [flows.length, 'data flows recorded']],
    dompet: [[rp(expenses.reduce((a,e)=>a+e.total,0)), 'expenses recorded'], [rp(kewajibanTotal), 'bill obligations'], [rp(piutangTotal), 'receivables from Business']],
    sehat: [[remByModes(['obat']).length, 'active medicine reminders'], [remByModes(['makanan']).length, 'allergen notes'], [remByModes(['jadwal','pengumuman']).length, 'check-ups and health posts']],
    keluarga: [[remByModes(['jadwal','undangan','tiket','paket','pengumuman']).length, 'events and deliveries'], [`${belanjaChecklist.filter(c=>c.done).length}/${belanjaChecklist.length}`, 'shopping ticked'], [new Set(reminders.map(r=>r.profile||'Me')).size, 'members on record']],
    usaha: [[rp(piutangTotal), 'unpaid receivables'], [`${stokChecklist.filter(c=>!c.done).length}`, 'items to restock'], [rp(kulakanEstimate), 'estimated restock cost']],
    warga: [[remByModes(['arsip']).length, 'important documents tracked'], [remByModes(['dokumen']).length, 'active paperwork checklists'], [remByModes(['surat','pengumuman']).length, 'civic service deadlines']],
    belajar: [[`${remByModes(['pelajaran']).flatMap(r=>r.checklist||[]).filter(c=>c.done).length}/${remByModes(['pelajaran']).flatMap(r=>r.checklist||[]).length}`, 'homework items ready'], [remByModes(['nilai']).length, 'report cards tracked'], [remByModes(['pelajaran','nilai']).length, 'school deadlines']],
  }
  const ecoLive = {
    baca: history.length + ' documents read so far',
    dompet: rp(expenses.reduce((a,e)=>a+e.total,0)) + ' recorded from ' + expenses.length + ' receipt' + (expenses.length === 1 ? '' : 's'),
    sehat: remByModes(['obat','makanan']).length + ' active medicine and allergen reminders',
    keluarga: remByModes(['jadwal','undangan','tiket','paket','belanja','pengumuman']).length + ' events and deliveries tracked',
    usaha: remByModes(['utang','stok']).length + ' receivables and stock items need action',
    warga: remByModes(['arsip','dokumen','surat']).length + ' civic documents and deadlines tracked',
    belajar: remByModes(['pelajaran','nilai']).length + ' homework and report-card items tracked',
  }
  const derivedFlows = flows.length ? flows : [
    ...expenses.filter(e => e.source === 'auto-scan').map(e => ({ id: 'd' + e.id, from: 'baca', to: 'dompet', mode: 'struk', what: `Receipt from ${e.store} (${rp(e.total)}) added to expense records`, title: e.store, when: fmtDate(e.date) })),
    ...activeRem.map(r => ({ id: 'd' + r.id, from: 'baca', to: (ECO_FLOWS[r.mode] || [['keluarga']])[0][0], mode: r.mode, what: (ECO_FLOWS[r.mode] || [['keluarga', r.label]])[0][1], title: r.label, when: r.due ? fmtDate(r.due) : 'no deadline' })),
  ]
  const ecoDataPoints = history.length + expenses.length + reminders.length + flows.length
  const openRoom = id => { setEcoRoom(id); requestAnimationFrame(() => scrollTo({ top: 0 })) }
  const roomSamples = sub => SAMPLES.filter(sm => sub.samples.includes(sm.id))
  const roomData = sub => {
    if (sub.id === 'dompet') return expenses.map(e => ({ id: 'e' + e.id, title: e.store, detail: `${fmtDate(e.date)} · ${e.items.length} item`, value: rp(e.total), mode: 'struk' }))
    if (sub.id === 'baca') return history.map(h => ({ id: 'h' + h.id, title: h.title, detail: h.when, value: MODES[h.mode]?.label || '', mode: h.mode }))
    return reminders.filter(r => sub.modes.includes(r.mode)).map(r => ({ id: 'r' + r.id, title: r.label, detail: `${r.detail} · for ${pname(r.profile || 'Me')}${r.done ? ' · done' : ''}`, value: r.due ? fmtDate(r.due) : MODES[r.mode]?.label || '', mode: r.mode }))
  }
  /* Round 19: combined insights — a rule engine reads every sub-project's data
     and concludes things no single screen can show. */
  const daysLeft = due => due ? Math.round((new Date(due + 'T00:00:00') - new Date(localDateStr() + 'T00:00:00')) / 864e5) : null
  const dueSoon = activeRem.filter(r => r.due).sort((a,b) => a.due.localeCompare(b.due))
  const monthNow = localDateStr().slice(0, 7)
  const monthSpent = expenses.filter(e => e.date.startsWith(monthNow)).reduce((a,e)=>a+e.total,0)
  const flowPairs = derivedFlows.reduce((a,f) => { const k = f.from + '→' + f.to; a[k] = (a[k]||0)+1; return a }, {})
  const topPair = Object.entries(flowPairs).sort((a,b)=>b[1]-a[1])[0]
  const ecoInsights = [
    dueSoon[0] && { sub: (ECO_FLOWS[dueSoon[0].mode]||[['keluarga']])[0][0], title: 'Nearest deadline across the ecosystem',
      detail: `${dueSoon[0].label} · ${fmtDate(dueSoon[0].due)} · ${daysLeft(dueSoon[0].due) < 0 ? Math.abs(daysLeft(dueSoon[0].due)) + ' day' + (Math.abs(daysLeft(dueSoon[0].due)) === 1 ? '' : 's') + ' overdue' : 'in ' + daysLeft(dueSoon[0].due) + ' day' + (daysLeft(dueSoon[0].due) === 1 ? '' : 's')}` },
    (kewajibanTotal || piutangTotal) && { sub: 'dompet', title: 'Combined Wallet and Business money position',
      detail: `Obligations ${rp(kewajibanTotal)}, receivables coming in ${rp(piutangTotal)}, net difference ${rp(piutangTotal - kewajibanTotal)}` },
    budget > 0 && { sub: 'dompet', title: "This month's budget",
      detail: `${rp(monthSpent)} of ${rp(budget)} used (${Math.round(monthSpent / budget * 100)}%)${monthSpent > budget ? ' — already over budget' : ''}` },
    priceFlags.length && { sub: 'dompet', title: 'Unusual price detected',
      detail: priceFlags.slice(0,2).map(f => `${f.name} ${rp(f.price)} vs usually ${rp(f.med)}`).join('; ') },
    stokChecklist.some(c=>!c.done) && { sub: 'usaha', title: 'Next Business stock-up',
      detail: `${stokChecklist.filter(c=>!c.done).length} items to restock, ${kulakanEstimate ? 'estimated ' + rp(kulakanEstimate) + ' from Wallet receipt prices' : 'no estimate yet because the remaining items have never appeared on a receipt'}${piutangTotal >= kulakanEstimate && kulakanEstimate ? ' — covered by unpaid receivables' : ''}` },
    belanjaChecklist.length && { sub: 'keluarga', title: 'Family shopping ticked by receipts',
      detail: `${belanjaChecklist.filter(c=>c.done).length} of ${belanjaChecklist.length} items already ticked automatically by Wallet receipts` },
    remByModes(['obat']).length > 1 && { sub: 'sehat', title: 'More than one active medicine',
      detail: `${remByModes(['obat']).length} medicine reminders active at once — ask a pharmacist about taking them together` },
    remByModes(['arsip']).length && { sub: 'warga', title: 'Important Civic documents tracked',
      detail: remByModes(['arsip']).map(r => `${r.label} (${r.due ? fmtDate(r.due) : 'no deadline'})`).join('; ') },
    remByModes(['nilai']).length && { sub: 'belajar', title: 'Learn: subject below target needs practice',
      detail: remByModes(['nilai']).map(r => r.label + ' — ' + r.detail).join('; ') },
    remByModes(['pelajaran']).some(r => (r.checklist||[]).some(c => !c.done)) && { sub: 'belajar', title: 'Learn: homework not ready yet',
      detail: remByModes(['pelajaran']).flatMap(r => (r.checklist||[]).filter(c => !c.done).map(c => c.label)).join(', ') + ' still unchecked before the deadline' },
    topPair && { sub: topPair[0].split('→')[1], title: 'Busiest flow path',
      detail: `${ecoById(topPair[0].split('→')[0])?.short || topPair[0].split('→')[0]} → ${ecoById(topPair[0].split('→')[1])?.short || topPair[0].split('→')[1]} has passed data ${topPair[1]} time${topPair[1] === 1 ? '' : 's'}` },
  ].filter(Boolean)
  /* Round 23: Ecosystem Priority Plan — a cross-sub-project action engine.
     Every active reminder and derived signal (stock-up, budget, unusual price,
     combined medicines) is scored 0-100 from deadline, type weight, money value,
     and remaining checklist items. Score reasons are shown as they are; an action
     can be snoozed until tomorrow (stored), finished from the panel, or opened
     in its sub-project room. */
  const localDate = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  const todayStr = localDate(Date.now())
  const tomorrowStr = localDate(Date.now() + 864e5)
  const MODE_WEIGHT = { obat: 26, surat: 24, arsip: 22, tiket: 22, utang: 20, stok: 18, dokumen: 16, jadwal: 16, makanan: 14, belanja: 12, paket: 12, undangan: 10, pengumuman: 10, meteran: 10, pelajaran: 20, nilai: 18 }
  const scoreAction = (mode, due, money, openItems) => {
    const reasons = []
    let score = MODE_WEIGHT[mode] || 10
    reasons.push('type ' + (MODES[mode]?.label || mode) + ' +' + score)
    const d = daysLeft(due)
    if (d !== null) {
      const pts = d < 0 ? 42 : d === 0 ? 40 : d <= 3 ? 34 : d <= 7 ? 26 : d <= 30 ? 14 : 5
      score += pts
      reasons.push((d < 0 ? Math.abs(d) + ' day' + (Math.abs(d) === 1 ? '' : 's') + ' overdue' : d === 0 ? 'due today' : 'in ' + d + ' day' + (d === 1 ? '' : 's')) + ' +' + pts)
    }
    if (money > 0) {
      const pts = money >= 500000 ? 18 : money >= 200000 ? 14 : money >= 100000 ? 10 : money >= 50000 ? 6 : 3
      score += pts
      reasons.push('money involved ' + rp(money) + ' +' + pts)
    }
    if (openItems > 0) {
      const pts = Math.min(12, openItems * 3)
      score += pts
      reasons.push(openItems + ' unfinished item' + (openItems === 1 ? '' : 's') + ' +' + pts)
    }
    return { score: Math.min(100, score), reasons }
  }
  const planActionsAll = [
    ...activeRem.map(r => {
      const openItems = (r.checklist || []).filter(c => !c.done).length
      const money = parseRp(r.detail)
      const { score, reasons } = scoreAction(r.mode, r.due, money, openItems)
      return { id: 'rem-' + r.id, remId: r.id, sub: (ECO_FLOWS[r.mode] || [['keluarga']])[0][0],
        title: r.label, detail: r.detail + ' · for ' + pname(r.profile || 'Me') + (r.due ? ' · ' + fmtDate(r.due) : ''),
        score, reasons, money, due: r.due }
    }),
    ...(stokChecklist.some(c => !c.done) && kulakanEstimate > 0 ? [(() => {
      const openItems = stokChecklist.filter(c => !c.done).length
      const { score, reasons } = scoreAction('stok', null, kulakanEstimate, openItems)
      return { id: 'derived-stockup', sub: 'usaha', title: 'Prepare the Business stock-up',
        detail: openItems + ' stock items running low, estimated ' + rp(kulakanEstimate) + ' from Wallet receipt prices' + (piutangTotal >= kulakanEstimate ? ', covered by receivables of ' + rp(piutangTotal) : ''),
        score, reasons, money: kulakanEstimate, due: null }
    })()] : []),
    ...(budget > 0 && monthSpent >= budget * 0.9 ? [(() => {
      const over = monthSpent > budget
      const { score, reasons } = scoreAction('surat', null, monthSpent, 0)
      return { id: 'derived-budget', sub: 'dompet', title: over ? "This month's budget exceeded" : "This month's budget almost used up",
        detail: rp(monthSpent) + ' of ' + rp(budget) + ' used (' + Math.round(monthSpent / budget * 100) + '%)',
        score: Math.min(100, score + (over ? 12 : 4)), reasons: [...reasons, over ? 'over budget +12' : 'above 90% of budget +4'],
        money: monthSpent, due: null }
    })()] : []),
    ...(priceFlags.length ? [(() => {
      const f = priceFlags[0]
      const { score, reasons } = scoreAction('belanja', null, f.price, priceFlags.length)
      return { id: 'derived-price', sub: 'dompet', title: 'Check the unusual price',
        detail: f.name + ' ' + rp(f.price) + ' at ' + f.store + ', usually around ' + rp(f.med),
        score, reasons, money: f.price, due: null }
    })()] : []),
    ...(remByModes(['obat']).length > 1 ? [(() => {
      const { score, reasons } = scoreAction('obat', null, 0, remByModes(['obat']).length)
      return { id: 'derived-medicine', sub: 'sehat', title: 'Ask a pharmacist about combined medicines',
        detail: remByModes(['obat']).length + ' medicine reminders active at once. PlainSight does not assess drug interactions.',
        score, reasons, money: 0, due: null }
    })()] : []),
    ...(remByModes(['nilai']).length ? [(() => {
      const { score, reasons } = scoreAction('nilai', remByModes(['nilai'])[0].due, 0, 1)
      return { id: 'derived-learn-practice', sub: 'belajar', title: 'Plan home practice for the subject below target',
        detail: remByModes(['nilai'])[0].detail + '. Short daily practice beats one long session before the meeting.',
        score, reasons: [...reasons, 'subject below target +6'], money: 0, due: remByModes(['nilai'])[0].due }
    })()] : []),
  ].sort((a, b) => b.score - a.score || String(a.due || '9999').localeCompare(String(b.due || '9999')))
  const snoozedActions = planActionsAll.filter(a => actionSnooze[a.id] && actionSnooze[a.id] > todayStr)
  const planActions = planActionsAll.filter(a => showSnoozed || !(actionSnooze[a.id] && actionSnooze[a.id] > todayStr))
  const planGroups = [
    ['Do first', planActions.filter(a => a.score >= 70)],
    ['This week', planActions.filter(a => a.score >= 40 && a.score < 70)],
    ['Later', planActions.filter(a => a.score < 40)],
  ].filter(([, items]) => items.length)
  const planMoney = planActions.reduce((a, x) => a + (x.money || 0), 0)
  const snoozeAction = a => {
    setActionSnooze(m => ({ ...m, [a.id]: tomorrowStr }))
    toast('Action snoozed until tomorrow: ' + a.title, { action: { label: 'Undo', onClick: () => setActionSnooze(m => { const n = { ...m }; delete n[a.id]; return n }) } })
  }
  const finishAction = a => {
    if (!a.remId) return
    const before = reminders.find(r => r.id === a.remId)
    setReminders(rs => rs.map(r => r.id === a.remId
      ? { ...r, done: true, checklist: (r.checklist || []).map(c => ({ ...c, done: true })) } : r))
    toast.success('Done: ' + a.title, { action: { label: 'Undo', onClick: () =>
      setReminders(rs => rs.map(r => r.id === a.remId && before ? before : r)) } })
  }
  const ecoSummaryText = sub => `${sub.name}. ${sub.desc} ${ecoMetrics[sub.id].map(([v, l]) => `${l}: ${v}`).join('. ')}. Incoming flows: ${sub.masuk.join(', ')}. Outgoing flows to: ${sub.keluar.join(', ')}.`

  /* Round 37 a11y: the document title and a polite live region follow the
     screen; keyboard navigation moves focus to the new heading so screen
     reader and keyboard users land at the top of the new screen, while
     touch/mouse navigation never steals focus. */
  useEffect(() => {
    document.title = `${pageTitle} · PlainSight`
    setAnnounce(pageTitle + ' screen')
    if (keyboardNav.current) {
      const heading = document.querySelector('main h1')
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }) }
    }
  }, [page, ecoRoom]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Round 37 ecosystem function: export every unfinished dated reminder
     to the phone calendar as one .ics file (all-day events, alarms one
     day and one hour before). Created locally; nothing is uploaded. */
  const exportCalendar = () => {
    const dated = reminders.filter(r => !r.done && r.due)
    if (!dated.length) { toast.error('No dated reminders to add to a calendar yet.'); return }
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
    const fold = line => line.length <= 73 ? line : line.match(/.{1,73}/g).join('\r\n ')
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    const events = dated.map(r => {
      const start = r.due.replace(/-/g, '')
      const endDate = new Date(r.due + 'T00:00:00'); endDate.setDate(endDate.getDate() + 1)
      const end = localDateStr(endDate.getTime()).replace(/-/g, '')
      const checklist = (r.checklist || []).map(c => `${c.done ? '[x]' : '[ ]'} ${c.label}`).join('\n')
      return ['BEGIN:VEVENT', `UID:plainsight-${r.id}@on-this-device`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
        fold(`SUMMARY:${esc(r.label)}`),
        fold(`DESCRIPTION:${esc(r.detail + ' · for ' + pname(r.profile || 'Me') + (checklist ? '\n' + checklist : '') + '\nCreated by PlainSight on this device.')}`),
        'BEGIN:VALARM', 'ACTION:DISPLAY', fold(`DESCRIPTION:${esc(r.label)}`), 'TRIGGER:-P1D', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', fold(`DESCRIPTION:${esc(r.label)}`), 'TRIGGER:-PT1H', 'END:VALARM',
        'END:VEVENT'].join('\r\n')
    })
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlainSight//On-device reminders//EN',
      'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    a.download = 'plainsight-reminders.ics'; a.click(); URL.revokeObjectURL(a.href)
    toast.success(`${dated.length} reminder${dated.length === 1 ? '' : 's'} exported. Open the file to add them to your calendar.`)
  }

  /* Round 37 ecosystem function: one-tap family summary. The user chooses
     where it goes (Web Share), or it is copied; PlainSight itself sends
     nothing anywhere. */
  const familySummaryText = () => {
    const lines = [`PlainSight family summary · ${fmtDate(todayStr)}`, '']
    if (planActions.length) {
      lines.push('Most urgent first:')
      planActions.slice(0, 5).forEach((a, i) => lines.push(`${i + 1}. [score ${a.score}] ${a.title} — ${a.detail}`))
    } else lines.push('Nothing urgent right now.')
    lines.push('', `Due or overdue: ${dueSoon.filter(r => daysLeft(r.due) <= 0).length} · unfinished reminders: ${activeRem.length}`)
    lines.push(`Spent this month: ${rp(monthSpent)}${budget > 0 ? ` of ${rp(budget)} budget` : ''}`)
    if (kewajibanTotal || piutangTotal) lines.push(`Obligations: ${rp(kewajibanTotal)} · receivables coming in: ${rp(piutangTotal)}`)
    lines.push('', 'Made on this device by PlainSight. Check the original documents for anything important.')
    return lines.join('\n')
  }
  const shareFamilySummary = async () => {
    const text = familySummaryText()
    try {
      if (navigator.share) { await navigator.share({ title: 'PlainSight family summary', text }); return }
      throw new Error('no-share')
    } catch (err) {
      if (err?.name === 'AbortError') return
      try { await navigator.clipboard.writeText(text); toast.success('Family summary copied. Paste it wherever your family reads.') }
      catch { toast.error('Sharing and copying are not available on this device.') }
    }
  }
  const installApp = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    const choice = await installPrompt.userChoice.catch(() => null)
    if (choice?.outcome === 'accepted') setInstallPrompt(null)
  }

  return (
    <div className={`app ${big ? 'big' : ''} ${reduceMotion ? 'reduce-motion' : ''} ${highContrast ? 'high-contrast' : ''} theme-${resolvedTheme}`}><a className="skip" href="#isi">Skip to content</a><span className="sr-only" role="status" aria-live="polite">{announce}</span>
      <Toaster theme={resolvedTheme} position="bottom-center" offset={{ bottom: 28 }} mobileOffset={{ bottom: 108, left: 12, right: 12 }} toastOptions={{ style: { fontSize: 16, padding: '14px 18px', borderRadius: 16 } }} />
      <div className="shell">
      <aside className="sidebar">
        <Logo />
        <p className="side-tag">Snap it, hear it,<br />act on it.</p>
        <nav className="nav" aria-label="Main" ref={navRef}>
          <span className="nav-indicator" aria-hidden="true" ref={indRef} />
          {navItems.map(([id, ic, lb], i) => (
            <button key={id} style={{ '--i': i }} className={navPage === id ? 'on' : ''} aria-label={lb} title={lb} aria-current={navPage === id ? 'page' : undefined} aria-keyshortcuts={`Alt+${i + 1}`} onClick={() => goPage(id)}>
              <span className="nav-ic">{id==='baca'?<EyeIcon size={27}/>:id==='pengeluaran'?<WalletIcon size={27}/>:id==='pengingat'?<BellIcon size={27}/>:<Icon name={ic} size={26} />}</span>
              <span className="nav-lb" aria-hidden="true">{lb}</span>
              {id==='pengingat'&&reminders.filter(r=>!r.done).length>0&&<span className="navbadge" key={reminders.filter(r=>!r.done).length}>{reminders.filter(r=>!r.done).length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidefoot">
          <button className="ghost side-search" onClick={() => setPalette(true)}><SearchIcon size={24} />Search your records<span>⌘K</span></button>
          <span className="badge"><span className="dot" />100% on this device</span>
          <Tip label="Make all text in the app larger"><Toggle.Root className="ghost togglebig" pressed={big} onPressedChange={setBig}>Large Text</Toggle.Root></Tip>
          <p className="side-note">No account. No internet.<br />Your documents stay on this phone.</p>
        </div>
      </aside>
      <div className="maincol">
      <header className={`appbar ${headScroll.scrolled ? 'scrolled' : ''}`}>
        <Logo />
        <span className="appbar-title">{pageTitle}</span>
        <span key={page} className="head-flash" aria-hidden="true" />
        <span className="head-progress" style={{ width: headScroll.pct + '%' }} aria-hidden="true" />
      </header>
      <div className={`topbar ${headScroll.scrolled ? 'scrolled' : ''}`}>
        <div><p className="topbar-title"><span key={page} className="title-swap">{pageTitle}</span></p></div>
        <span key={page} className="head-flash" aria-hidden="true" />
        <span className="head-progress" style={{ width: headScroll.pct + '%' }} aria-hidden="true" />
      </div>
      <main id="isi" key={page} className={`page ${navDir < 0 ? 'dir-prev' : 'dir-next'}`}>
                {ecoRoom && (() => { const sub = ecoById(ecoRoom); const data = roomData(sub)
          const inFlows = derivedFlows.filter(f => f.to === sub.id)
          const outFlows = derivedFlows.filter(f => f.from === sub.id)
          return <>
          <button className="ghost eco-back" onClick={() => setEcoRoom(null)}>← Back to Read</button>
          <section className="eco-room-hero" style={{ '--c': sub.color }} aria-label={`${sub.name} room`}>
            <span className="eco-ic big"><Icon name={sub.icon} size={30} /></span>
            <p className="eco-room-kicker">Sub-project room · {sub.forWho}</p>
            <h1>{sub.name}</h1>
            <p className="lead">{sub.desc}</p>
            <div className="eco-metrics room">
              {ecoMetrics[sub.id].map(([v, l]) => <span key={l}><b>{v}</b><small>{l}</small></span>)}
            </div>
            <div className="eco-room-actions">
              <button className="primary" onClick={() => speak(ecoSummaryText(sub))}><Volume2Icon size={26} />Listen to the {sub.short} Summary</button>
              <button className="ghost" onClick={() => goPage(sub.page)}>Open the Main {sub.short} Screen</button>
            </div>
          </section>

          <section className="card rise" aria-label={`${sub.name} tasks`}>
            <h2>What {sub.short} does</h2>
            <ul className="eco-tasks">{sub.tugas.map(t => <li key={t}><Icon name="check" size={20} />{t}</li>)}</ul>
            <h3>Scan for {sub.short}</h3>
            <div className="chips examples">
              {roomSamples(sub).map(sm => (
                <button key={sm.id} className="chip" style={{ '--c': MODES[sm.mode].color, '--soft': MODES[sm.mode].soft }}
                  onClick={() => { setEcoRoom(null); goPage('baca'); setTimeout(() => pickSample(sm), 80) }}>
                  <Icon name={MODES[sm.mode].icon} size={22} />{sm.chip}
                </button>
              ))}
            </div>
          </section>

          <section className="card rise" aria-label={`${sub.name} data flows`}>
            <h2>{sub.short} data flows</h2>
            <div className="eco-io">
              <div><h3>In from</h3>{sub.masuk.map(x => <span className="io-chip" key={x}>{x}</span>)}</div>
              <span className="io-arrow" aria-hidden="true">→</span>
              <div><h3>Out to</h3>{sub.keluar.map(x => <span className="io-chip out" key={x}>{x}</span>)}</div>
            </div>
            {inFlows.length === 0 && outFlows.length === 0 && <p className="note">No flows recorded for {sub.short} yet. Scan a sample above and its flow is recorded here right away.</p>}
            {[...inFlows, ...outFlows].slice(0, 6).map(f => (
              <div key={f.id} className="eco-flow static">
                <span className="flow-route">
                  <b style={{ '--c': ecoById(f.from)?.color }}>{ecoById(f.from)?.short || f.from}</b>
                  <span className="flow-arrow" aria-hidden="true">→</span>
                  <b style={{ '--c': ecoById(f.to)?.color }}>{ecoById(f.to)?.short || f.to}</b>
                </span>
                <span className="flow-what">{f.what}</span>
                <small>{MODES[f.mode]?.label || f.mode} · {f.when}</small>
              </div>
            ))}
          </section>

          <section className="card rise" aria-label={`${sub.name} data`}>
            <h2>{sub.short} data on this device</h2>
            {data.length === 0 && <p className="note">No {sub.short} data yet. Scan a sample above; the result lands here and flows to the other sub-projects.</p>}
            {data.slice(0, 8).map(d => (
              <div className="field" key={d.id}>
                <span className="fk">{d.title}<small className="eco-data-detail">{d.detail}</small></span>
                <span className="fv">{d.value}</span>
              </div>
            ))}
          </section>

          <section className="eco-connected" aria-label="Connected sub-projects">
            <h2>Connected with</h2>
            <div className="eco-grid">
              {ECOSYSTEM.filter(x => x.id !== sub.id).map((x, i) => (
                <button key={x.id} className="eco-card eco-rise" style={{ '--c': x.color, '--i': i }} onClick={() => openRoom(x.id)} aria-label={`Enter ${x.name} room`}>
                  <span className="eco-ic"><Icon name={x.icon} size={22} /></span>
                  <strong>{x.name}</strong>
                  <span className="eco-desc">{x.desc}</span>
                  <span className="eco-live"><span className="dot" />{ecoLive[x.id]}</span>
                </button>
              ))}
            </div>
          </section>
          </> })()}

        {!ecoRoom && page === 'baca' && <>
          <section className="hero">
            <div className="hero-sun" aria-hidden="true" />
            <p className="hero-kicker">{greetIcon==='sun'?<SunIcon size={26}/>:<MoonIcon size={26}/>} {greetText}, what shall we read today?</p>
            <h1>Snap. Listen.<br />Done.</h1>
            <p className="lead">Photograph a receipt, letter, medicine label, or homework note. PlainSight detects it, reads it aloud, and records the follow-up itself.</p>
            <button className="hero-cta" onClick={() => dz.open()}><CameraIcon size={34} />Scan Now</button>
            <div className="profiles" role="group" aria-label="Who this reading is for">
              <span>For:</span>{['Me','Mother','Father','Child'].map(pr=><button key={pr} className={profile===pr?'on':''} aria-pressed={profile===pr} onClick={()=>setProfile(pr)}>{pname(pr)}</button>)}
            </div>
            <p className="trust"><Icon name="check" size={24}/> Works on this device, no account needed</p>
            <div className="hero-receipt" aria-hidden="true">
              <span className="receipt-head">PLAINSIGHT · READING RECEIPT</span>
              <span className="receipt-row"><i>Document type</i><b>detected</b></span>
              <span className="receipt-row"><i>Read aloud</i><b>automatically</b></span>
              <span className="receipt-row"><i>Follow-up</i><b>recorded</b></span>
              <span className="receipt-barcode" />
              <span className="receipt-stamp">LOCAL</span>
            </div>
          </section>
          <ol className="autoflow" aria-label="PlainSight automatic flow">
            <li><span>1</span><strong>Detect</strong><small>document type</small></li>
            <li><span>2</span><strong>Read aloud</strong><small>clear voice</small></li>
            <li><span>3</span><strong>Record</strong><small>automatically</small></li>
          </ol>
          {(expenses.length > 0 || reminders.some(r => !r.done)) && (
            <section className="glance rise" aria-label="Automatic summary">
              <div><strong>{rp(expenses.reduce((a,e)=>a+e.total,0))}</strong><span>total expenses recorded automatically</span></div>
              <div><strong>{reminders.filter(r=>!r.done).length}</strong><span>unfinished reminders</span></div>
              <button className="fix" onClick={() => {
                const today = localDateStr()
                const due = reminders.filter(r=>!r.done && r.due && r.due <= today)
                const spent = expenses.filter(e=>e.date===today).reduce((a,e)=>a+e.total,0)
                speak(`Today. ${due.length ? due.length+' reminder'+(due.length===1?'':'s')+' due or overdue: '+due.map(r=>r.label).join(', ')+'.' : 'No reminders are due today.'} Expenses recorded today: ${spent.toLocaleString('en-US')} rupiah. Total expenses: ${expenses.reduce((a,e)=>a+e.total,0).toLocaleString('en-US')} rupiah, and there are ${reminders.filter(r=>!r.done).length} unfinished reminders.`)
              }}><Volume2Icon size={26} />Listen to Today</button>
            </section>
          )}
          <div id="stage-box" className="stage" {...dz.getRootProps()}>
            <input {...dz.getInputProps()} aria-label="Choose a photo of a label or document" />
            <BorderTrail /><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
            {photo ? <img className="preview" src={photo} alt="The photo you chose" />
              : sample ? <div className={`labelcard ${(sample.id==='buram'||sample.id==='blurry')?'blurry':''}`} role="img" aria-label={sample.title}>{sample.label.map((l, i) => <p key={i} className={i === 0 ? 'lab-head' : ''}>{l}</p>)}<span className="demo-tag">Fictional sample</span></div>
              : <div className="empty"><span className="empty-icon"><ScanTextIcon size={64} /></span><p>Drop a photo here, or tap Scan Now above.</p></div>}
            {stage >= 1 && stage <= 3 && <span className="scanline" aria-hidden="true" />}
          </div>

          <h2 className="section-title small">Tap a sample, hear it read right away</h2>
          <div className="chips examples" aria-label="Samples to try, tap to read automatically">
            {SAMPLES.map(s => <button key={s.id} className={`chip ${sample?.id === s.id ? 'on' : ''}`} style={{ '--c': MODES[s.mode].color, '--soft': MODES[s.mode].soft }} onClick={() => pickSample(s)}><Icon name={MODES[s.mode].icon} size={24} />{s.chip}</button>)}
          </div>

          {(sample || photo) && stage === 0 && (
            <section className="card rise">
              {detected && <p className="mode-line">Detected automatically: <strong>{MODES[detected.mode].label}</strong> · {detected.confidence}% confidence{detected.source==='sample' ? ' (from the demo sample)' : ''}. Wrong detection? Change it below.</p>}
              <Drawer.Root>
                <Drawer.Trigger asChild>
                  <button className="modebtn" style={{ '--c': m.color, '--soft': m.soft }}><Icon name={m.icon} />{m.label}<span>Not {m.label}? Change</span></button>
                </Drawer.Trigger>
                <Drawer.Portal><Drawer.Overlay className="overlay" />
                  <Drawer.Content className="drawer" aria-label="Choose the reading type">
                    <Drawer.Title className="drawer-title">Did we detect it wrong?</Drawer.Title><Drawer.Description className="note">Only correct it if the automatic detection does not match your photo.</Drawer.Description>
                    {Object.entries(MODES).map(([id, mm]) => (
                      <Drawer.Close asChild key={id}>
                        <button className="modeopt" style={{ '--c': mm.color, '--soft': mm.soft }} onClick={() => { setMode(id); setDetected(d => ({ mode: id, confidence: d?.confidence ?? 0, source: 'your correction' })) }}><Icon name={mm.icon} size={34} />{mm.label}</button>
                      </Drawer.Close>
                    ))}
                  </Drawer.Content>
                </Drawer.Portal>
              </Drawer.Root>
              {photo && photoQ && <div className={`quality ${(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'bad':'good'}`} role="status">
                <strong>{(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'This photo may be hard to read':'This photo looks clear enough'}</strong>
                <span>{photoQ.dark?'Too dark — move to brighter light. ':''}{photoQ.brightOut?'Too much glare — tilt it slightly away from the light. ':''}{photoQ.blurry?'Not sharp enough — hold the phone steadier and closer. ':''}{!(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'Light and sharpness are good enough to try.':''}</span>
                <small>Checked on this device: brightness {photoQ.bright}/255 · sharpness {photoQ.sharp}</small></div>}
              <button className="primary" onClick={() => startRead()}><Icon name="ear" />Read Automatically Now</button>
              {photo && !sample && <p className="note">Type detection and reading of real photos run on the local VisionPsy2 model. In this public demo the model is not connected yet, so real-photo detection waits for the local model; the samples above show the automatic detection flow. Your photo is not sent anywhere.</p>}
            </section>
          )}

          {stage >= 1 && stage <= 3 && (
            <section className="card" aria-live="polite" role="status" aria-label="Reading now">
              {stages.map((s, i) => <p key={s} className={`step ${stage > i ? 'lit' : ''}`}><span className="stepdot" />{s}{stage === i + 1 ? '…' : ''}</p>)}
              <button className="ghost wide" onClick={() => { clearInterval(timer.current); setStage(0) }}>Cancel</button>
            </section>
          )}

          {stage === 4 && photo && !sample && (
            <section className="card result rise" style={{'--c':m.color}} aria-live="polite">
              <h2 tabIndex={-1} ref={el=>{if(el&&el.dataset.run!=scanRun){el.dataset.run=scanRun;el.focus({preventScroll:true})}}}>Photo ready, local model not connected yet</h2>
              <p className="body">VisionPsy2 is not running in this public demo, so your photo is <strong>not</strong> sent anywhere and no result is made up. The local pipeline in the repository reads this photo on the device during the 11–17 January 2027 build window.</p>
              <p className="body">To see the full automatic detection flow now, try a sample above. Or retake the photo brighter and sharper.</p>
              <button className="primary" onClick={()=>pickSample(SAMPLES[4])}><Icon name="eye"/>See a Sample Receipt Detection</button>
              <button className="ghost wide" onClick={()=>dz.open()}><Icon name="camera" size={24}/>Retake Photo</button>
            </section>)}
          {stage === 4 && sample && (
            <div aria-live="polite">
              <section className="card result rise" style={{ '--c': m.color }}>
                {detected && <p className="detect-banner">Detected: <strong>{MODES[detected.mode].label}</strong> · {detected.confidence}% confidence</p>}
                <h2 tabIndex={-1} ref={el=>{if(el&&stage===4&&el.dataset.run!=scanRun){el.dataset.run=scanRun;el.focus({preventScroll:true})}}}>Simple explanation</h2>
                <p className="explain">{sample.explanation}</p>
                <button className="primary" onClick={() => speak(sample.explanation)}>
                  <Volume2Icon size={30} />{speaking ? 'Stop' : 'Listen to the Explanation'}
                  {speaking && <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>}
                </button>
                <button className="ghost wide" onClick={async()=>{try{await navigator.clipboard.writeText(sample.explanation);toast.success('Explanation copied.')}catch{toast.error('Copying is not available on this device.')}}}>Copy Explanation</button>
              </section>

              <section className="card auto-card rise" style={{ animationDelay: '180ms' }} aria-live="polite">
                <h2>{sample.mode === 'obat' && !autoResult ? 'One safety check' : 'Already handled automatically'}</h2>
                {sample.mode === 'obat' && (<>
                  {!autoResult && <p className="body">The medicine reminder has not been created yet. Check the dose on the original packaging, then tick the box. After that the reminder is created automatically, with no save button.</p>}
                  <label className="confirm">
                    <input type="checkbox" checked={confirmDose} disabled={!!autoResult} onChange={e => setConfirmDose(e.target.checked)} />
                    I have checked the dose printed on the original packaging.
                  </label>
                </>)}
                {autoResult && autoResult.status !== 'undone' && (
                  <div className="auto-proof"><Suspense fallback={null}><AutoReward /></Suspense>
                    <span className="auto-check" aria-hidden="true"><Icon name="check" size={38} /></span>
                    <div className="grow">
                      <strong>{autoResult.title}</strong>
                      <p>{autoResult.detail}</p>
                      <small>Recorded on this device. No need to press save or retype anything.</small>
                    </div>
                  </div>
                )}
                {autoResult?.status === 'undone' && (
                  <div className="auto-proof undone">
                    <span className="auto-check" aria-hidden="true"><Icon name="warn" size={34} /></span>
                    <div className="grow"><strong>Automatic record undone</strong><p>{autoResult.detail}</p></div>
                  </div>
                )}
                {autoResult && autoResult.status !== 'undone' && (
                  <div className="auto-actions">
                    <button className="primary" onClick={() => goPage(autoResult.kind === 'expense' ? 'pengeluaran' : 'pengingat')}>
                      <Icon name={autoResult.kind === 'expense' ? 'wallet' : 'bell'} />
                      {autoResult.kind === 'expense' ? 'View Expense Records' : 'View Reminders'}
                    </button>
                    <button className="ghost wide" onClick={() => dz.open()}><CameraIcon size={26} />Scan Another Document</button>
                    {autoResult.status !== 'duplicate' && <button className="ghost wide" onClick={() => undoAuto(autoResult)}>Undo Automatic Record</button>}
                  </div>
                )}
                {autoResult?.status === 'undone' && (
                  <button className="ghost wide" onClick={restoreAuto}>Restore Automatic Record</button>
                )}
                {sample.mode === 'obat' && <p className="note">PlainSight only reads the label. For medical decisions, ask a doctor or pharmacist.</p>}
              </section>

              <section className="card rise" style={{ animationDelay: '60ms' }}>
                <h2>Key details</h2>
                {fields.map((f, i) => (
                  <div className="field" key={f.k}>
                    <span className="fk">{f.k}{corrected[i] && <em className="fixed">Corrected by you</em>}</span>
                    {f.v == null
                      ? <span className="fv missing">Not readable — check the photo</span>
                      : <span className="fv">{f.amount ? <>Rp<NumberFlow value={f.amount} locales="en-US" /></> : f.v}</span>}
                    <button className="fix" aria-label={`Correct ${f.k}`} onClick={() => { setEditIdx(i); setEditVal(f.v ?? '') }}><Icon name="pencil" size={24} />Correct</button>
                  </div>
                ))}
              </section>

              <section className="warnbox rise" style={{ animationDelay: '120ms' }} role="alert">
                <Icon name="warn" size={34} /><p>{sample.warning}</p>
              </section>

              <details className="card raw rise" style={{ animationDelay: '240ms' }}>
                <summary>Model's original answer</summary>
                <p className="note">A fictional sample for the flow demo. In the local pipeline, the VisionPsy2 answer appears here as-is, beside the final result.</p>
                <code>{sample.raw}</code>
              </details>
            </div>
          )}
          <section className="ecosystem" aria-label="PlainSight Ecosystem">
            <div className="eco-head">
              <h2>PlainSight Ecosystem</h2>
              <p>Seven sub-projects, one shared set of data. Scan once in Read and the result flows by itself to Wallet, Health, Family, Business, Civic, and Learn. Tap a sub-project card to enter its room.</p>
            </div>
            <div className="eco-summary" role="group" aria-label="Ecosystem summary">
              <div><strong>7</strong><span>connected sub-projects</span></div>
              <div><strong>{derivedFlows.length}</strong><span>data flows recorded</span></div>
              <div><strong>{ecoDataPoints}</strong><span>shared records on device</span></div>
              <div><strong>{activeRem.length}</strong><span>need attention</span></div>
            </div>
            <div className="eco-plan" aria-label="Ecosystem priority plan">
              <div className="eco-plan-head">
                <div>
                  <h3>Ecosystem Priority Plan</h3>
                  <p>A cross-sub-project action engine: every reminder and signal from Wallet, Health, Family, Business, Civic, and Learn, sorted from most urgent. Scores and their reasons are open, not a black box.</p>
                </div>
                <span className="plan-head-btns">
                <button className="fix" onClick={shareFamilySummary}><Icon name="mega" size={22} />Share Family Summary</button>
                {planActions.length > 0 && <button className="fix" onClick={() => speak('Ecosystem priority plan. ' + planActions.slice(0, 5).map((a, i) => 'Number ' + (i + 1) + ', score ' + a.score + ': ' + a.title + '. ' + a.detail).join('. '))}><Volume2Icon size={22} />Listen to the Plan</button>}
                </span>
              </div>
              {planActionsAll.length === 0 && <p className="note">No actions yet. Scan any document and its follow-up enters this plan automatically, sorted by priority.</p>}
              {planActionsAll.length > 0 && <>
                <div className="eco-plan-sum" role="group" aria-label="Plan summary">
                  <span>{planActions.length} actions shown</span>
                  <span>highest score {planActions[0]?.score ?? 0}</span>
                  <span>money involved {rp(planMoney)}</span>
                  {snoozedActions.length > 0 && <span>{snoozedActions.length} snoozed until tomorrow</span>}
                </div>
                {planGroups.map(([group, items]) => (
                  <div key={group}>
                    <p className="eco-plan-group">{group} · {items.length} actions</p>
                    {items.map((a, i) => (
                      <article key={a.id} className="eco-action" style={{ '--c': ecoById(a.sub)?.color, '--i': i }} aria-label={`Priority action, score ${a.score}: ${a.title}`}>
                        <span className="eco-score" aria-hidden="true"><b>{a.score}</b><small>score</small></span>
                        <div className="eco-action-main">
                          <strong>{a.title}</strong>
                          <p>{a.detail}</p>
                          <span className="eco-reasons" aria-label="Score reasons">{a.reasons.map(r => <em key={r}>{r}</em>)}</span>
                          <span className="eco-action-btns">
                            <button className="go" onClick={() => openRoom(a.sub)}>Open {ecoById(a.sub)?.short} Room</button>
                            {a.remId && <button onClick={() => finishAction(a)}>Done</button>}
                            {actionSnooze[a.id] && actionSnooze[a.id] > todayStr
                              ? <button onClick={() => setActionSnooze(m => { const n = { ...m }; delete n[a.id]; return n })}>Cancel Snooze</button>
                              : <button onClick={() => snoozeAction(a)}>Snooze to Tomorrow</button>}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                ))}
                {snoozedActions.length > 0 && <button className="ghost wide" onClick={() => setShowSnoozed(v => !v)}>{showSnoozed ? 'Hide Snoozed' : `Show Snoozed (${snoozedActions.length})`}</button>}
              </>}
            </div>
            <div className="eco-grid">
              {ECOSYSTEM.map((sub, i) => (
                <article key={sub.id} className="eco-card eco-rise" style={{ '--c': sub.color, '--i': i }}>
                  <span className="eco-ic"><Icon name={sub.icon} size={22} /></span>
                  <strong>{sub.name}</strong>
                  <small className="eco-who">{sub.forWho}</small>
                  <span className="eco-desc">{sub.desc}</span>
                  <span className="eco-metrics">
                    {ecoMetrics[sub.id].map(([v, l]) => <span key={l}><b>{v}</b><small>{l}</small></span>)}
                  </span>
                  <span className="eco-links" aria-label={`Connected to ${sub.keluar.join(', ')}`}>
                    {sub.keluar.map(k => <em key={k}>→ {k}</em>)}
                  </span>
                  <span className="eco-live"><span className="dot" />{ecoLive[sub.id]}</span>
                  <button className="eco-enter stretched" onClick={() => openRoom(sub.id)} aria-label={`Enter ${sub.short} Room (${sub.name})`}>Enter {sub.short} Room</button>
                </article>
              ))}
            </div>
            <div className="eco-insights" aria-label="Combined ecosystem insights">
              <div className="eco-insights-head">
                <h3>Combined insights</h3>
                {ecoInsights.length > 0 && <button className="fix" onClick={() => speak('Combined PlainSight ecosystem insights. ' + ecoInsights.map(i => i.title + ': ' + i.detail).join('. '))}><Volume2Icon size={22} />Listen to Insights</button>}
              </div>
              {ecoInsights.length === 0 && <p className="note">No insights yet. Scan a few documents from different sub-projects and their combined conclusions appear here.</p>}
              <div className="eco-insight-grid">
                {ecoInsights.map((ins, i) => (
                  <button key={ins.title} className="eco-insight" style={{ '--c': ecoById(ins.sub)?.color, '--i': i }} onClick={() => openRoom(ins.sub)}>
                    <span className="eco-ic"><Icon name={ecoById(ins.sub)?.icon || 'eye'} size={20} /></span>
                    <strong>{ins.title}</strong>
                    <span>{ins.detail}</span>
                    <small>{ecoById(ins.sub)?.name} →</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="eco-feed" aria-label="Latest data flows between sub-projects">
              <h3>Latest data flows</h3>
              <div className="eco-filter" role="group" aria-label="Filter flows by sub-project">
                <button className={ecoFilter === 'all' ? 'on' : ''} aria-pressed={ecoFilter === 'all'} onClick={() => setEcoFilter('all')}>All</button>
                {ECOSYSTEM.map(sub => (
                  <button key={sub.id} className={ecoFilter === sub.id ? 'on' : ''} aria-pressed={ecoFilter === sub.id}
                    style={{ '--c': sub.color }} onClick={() => setEcoFilter(sub.id)}>{sub.short}</button>
                ))}
              </div>
              {derivedFlows.length === 0 && <p className="note">No flows yet. Scan one document and watch its result flow to the other sub-projects here.</p>}
              {derivedFlows.filter(f => ecoFilter === 'all' || f.from === ecoFilter || f.to === ecoFilter).slice(0, 6).map(f => (
                <button key={f.id} className="eco-flow" onClick={() => openRoom(f.to)}>
                  <span className="flow-route">
                    <b style={{ '--c': ecoById(f.from)?.color }}>{ecoById(f.from)?.short || f.from}</b>
                    <span className="flow-arrow" aria-hidden="true">→</span>
                    <b style={{ '--c': ecoById(f.to)?.color }}>{ecoById(f.to)?.short || f.to}</b>
                  </span>
                  <span className="flow-what">{f.what}</span>
                  <small>{MODES[f.mode]?.label || f.mode} · {f.when}{f.depth === 2 ? ' · chained flow' : ''}</small>
                </button>
              ))}
            </div>
          </section>
        </>}

        {page === 'pengeluaran' && <>
          <h1>Expense records</h1>
          <button className="search-entry" onClick={() => setPalette(true)}><SearchIcon size={26} /><span><strong>Search all your records</strong><small>Expenses, debt ledger, homework, schedule, reminders, history</small></span></button>
                    <p className="lead">Automatic from receipts you finish scanning. No need to write items or prices, or press save. Stored only on this device and exportable as CSV.</p>
          {!expenses.length && (
            <section className="card auto-empty rise">
              <span className="auto-check" aria-hidden="true"><Icon name="receipt" size={38} /></span>
              <div className="grow">
                <h2>No receipts recorded yet</h2>
                <p className="body">Scan a shopping receipt once. As soon as it is read, its items and total land here.</p>
                <button className="primary" onClick={() => goPage('baca')}><CameraIcon size={30} />Scan a Receipt Now</button>
              </div>
            </section>
          )}
          {!!expenses.length && <>
            <section className="expense-hero rise">
              <div><span>Total recorded</span><strong>{rp(expenses.reduce((a,e)=>a+e.total,0))}</strong>
              <small>{expenses.filter(e=>e.source==='auto-scan').length} receipt{expenses.filter(e=>e.source==='auto-scan').length === 1 ? '' : 's'} added automatically from scans</small></div>
              <button className="hero-cta expense-scan" onClick={() => goPage('baca')}><CameraIcon size={30} />Scan Receipt</button>
            </section>
            <details className="card analytics">
              <summary>Charts, budget, and search</summary>
              <div className="analytics-body">
              {(()=>{const w=weekTotal(0,7), prev=weekTotal(7,14); const diff=prev?Math.round((w-prev)/prev*100):null
                return <p className="insight">Last 7 days {rp(w)}{diff!==null?` (${diff>=0?'up':'down'} ${Math.abs(diff)}% from the week before)`:''}. <button className="fix" onClick={()=>speak(`Expenses in the last seven days: ${w.toLocaleString('en-US')} rupiah${diff!==null?`, ${diff>=0?'up':'down'} ${Math.abs(diff)} percent from the week before`:''}.`)}>Listen to the weekly summary</button></p>})()}
              {priceFlags.map((f,i)=><p className="priceflag" key={i} role="alert">Unusual price: {f.name} {rp(f.price)} at {f.store}, usually around {rp(f.med)}. Check the original receipt.</p>)}
              {(()=>{const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0];const days=Object.keys(byDay).length||1;
                return <p className="insight">Biggest expense category: <strong>{top?top[0]:'-'}</strong> {top?rp(top[1]):''}. Average per recorded day {rp(Math.round(Object.values(byDay).reduce((a,b)=>a+b,0)/days))}.</p>})()}
              <label className="budget">Monthly shopping budget (Rp)
                <input type="number" inputMode="numeric" min="0" step="50000" value={budget||''} placeholder="e.g. 1500000"
                  onChange={e=>setBudget(saneMoney(e.target.value))} aria-label="Monthly shopping budget in rupiah" />
              </label>
              {budget>0&&(()=>{const total=monthSpent;const pct=Math.round(total/budget*100);const barPct=Math.min(100,pct);
                return <div className="budgetbar" role="img" aria-label={`${pct} percent of this month's budget used`}>
                  <span className="bar-track"><span className={`bar ${pct>=90?'over':''}`} style={{width:barPct+'%'}}/></span>
                  <p className="note">This month used {rp(total)} of {rp(budget)} ({pct}%). {total>budget?'Already over budget.':rp(budget-total)+' left.'}</p></div>})()}
              <h3>By category</h3>
              <div className="chart" role="img" aria-label={'Expense chart by category: '+Object.entries(byCat).map(([k,v])=>k+' '+rp(v)).join(', ')}>
                {Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>(
                  <div className="bar-row" key={k}><span className="bar-label">{k}</span>
                    <span className="bar-track"><span className="bar" style={{width:Math.max(4,Math.round(v/catMax*100))+'%'}}/></span>
                    <strong>{rp(v)}</strong></div>))}
              </div>
              <h3>By day</h3>
              <div className="chart" role="img" aria-label={'Expense chart by day: '+Object.entries(byDay).map(([k,v])=>fmtDate(k)+' '+rp(v)).join(', ')}>
                {Object.entries(byDay).sort().slice(-7).map(([k,v])=>(
                  <div className="bar-row" key={k}><span className="bar-label">{new Date(k+'T00:00:00').toLocaleDateString('en-US',{day:'numeric',month:'short'})}</span>
                    <span className="bar-track"><span className="bar day" style={{width:Math.max(4,Math.round(v/dayMax*100))+'%'}}/></span>
                    <strong>{rp(v)}</strong></div>))}
              </div>
              <div className="chips" aria-label="Filter by category">
                {['All',...CATEGORIES.filter(c=>byCat[c])].map(c=>(
                  <button key={c} className={`chip ${catFilter===c?'on':''}`} style={{'--c':'#7C4A32','--soft':'#F4ECE4'}} aria-pressed={catFilter===c} onClick={()=>setCatFilter(c)}>{c}</button>))}
              </div>
              <input className="search" type="search" placeholder="Search store or item…" aria-label="Search expense records" value={expQuery} onChange={e=>setExpQuery(e.target.value)} />
              <p className="note">Showing {shownExpenses.length} of {expenses.length} records, shown total {rp(shownExpenses.reduce((a,e)=>a+e.total,0))}.</p>
              {Object.entries(byMonth).sort().reverse().map(([k, v]) => (
                <div className="field" key={k}><span className="fk">Total {monthName(k)}</span><span className="fv">Rp<NumberFlow value={v} locales="en-US" /></span></div>
              ))}
              {Object.entries(byDay).sort().reverse().map(([k, v]) => (
                <div className="field" key={k}><span className="fk">{fmtDate(k)}</span><span className="fv">{rp(v)}</span></div>
              ))}
              <button className="primary" onClick={exportCsv}><Icon name="download" />Download Expense CSV</button>
              </div>
            </details>
            {!!expenses.length && !shownExpenses.length &&
              <p className="lead">No records match this filter or search. <button className="fix" onClick={() => { setCatFilter('All'); setExpQuery('') }}>Show all records</button></p>}
            {shownExpenses.map(e => (
              <article id={`expense-${e.id}`} className={`card rise ${highlight?.kind==='expense'&&highlight.id===e.id?'found':''}`} key={e.id}>
                <div className="row">
                  <span className="modeicon" style={{ '--c': MODES.struk.color, '--soft': MODES.struk.soft }}><Icon name="receipt" /></span>
                  <div className="grow"><strong>{e.store}</strong><p className="note">{fmtDate(e.date)}</p><span className={`source-badge ${e.source==='auto-scan'?'auto':''}`}>{e.source==='auto-scan'?'Automatic from scan':'Manual fallback'}</span></div>
                  <strong className="fv">{rp(e.total)}</strong>
                </div>
                {e.items.map((it, i) => (
                  <div className="field" key={i}><span className="fk">{it.name}</span><span className="fv item-price">{rp(it.price)}</span>
                    <details className="catfix"><summary>Automatic category: {it.category||classify(it.name)} · change if wrong</summary>
                      <select value={it.category||classify(it.name)} onChange={ev=>setItemCat(e.id,i,ev.target.value)} aria-label={`Category for ${it.name}`}>
                        {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                      </select></details></div>
                ))}
                <button className="ghost wide" onClick={() => { const old=expenses; setExpenses(expenses.filter(x=>x.id!==e.id)); toast('Receipt record deleted.',{action:{label:'Undo',onClick:()=>setExpenses(old)}}) }}>Delete This Record</button>
              </article>
            ))}
          </>}
          <details className="card manual-fallback">
            <summary>No receipt? Add a manual fallback entry</summary>
            <p className="note">Scanning the receipt stays the main path. This small form is only for purchases without a receipt.</p>
            <div className="manualgrid">
              <label>Item name<input className="search" value={manual.name} onChange={e=>setManual({...manual,name:e.target.value})} placeholder="e.g. Rice 5 kg" /></label>
              <label>Price (Rp)<input className="search" type="number" inputMode="numeric" min="0" value={manual.price} onChange={e=>setManual({...manual,price:e.target.value})} placeholder="e.g. 72500" /></label>
              <label>Store / source<input className="search" value={manual.store} onChange={e=>setManual({...manual,store:e.target.value})} /></label>
            </div>
            <button className="ghost wide" onClick={()=>{
              const price=saneMoney(manual.price)
              if(!manual.name.trim()||!price){toast.error('Enter the item name and price first.');return}
              const today=localDateStr()
              setExpenses(x=>[withCats({id:uid(),date:today,store:manual.store.trim()||'Manual entry',total:price,source:'manual-fallback',items:[{name:manual.name.trim(),price}]}),...x])
              setManual({name:'',price:'',store:'Manual entry'});toast.success('Fallback expense saved on this device.')
            }}><Icon name="wallet" size={24}/>Save Manual Fallback</button>
          </details>
        </>}

        {page === 'riwayat' && <>
          <h1>Reading history</h1>
          
                    <p className="lead">Every finished reading enters the history automatically. Stored only on this device.</p>
          <input className="search" type="search" placeholder="Search readings…" aria-label="Search history" value={query} onChange={e => setQuery(e.target.value)} />
          {history.filter(h => h.title.toLowerCase().includes(query.toLowerCase())).map(h => (
            <article id={`history-${h.id}`} className="card row" key={h.id}>
              <span className="modeicon" style={{ '--c': MODES[h.mode].color, '--soft': MODES[h.mode].soft }}><Icon name={MODES[h.mode].icon} /></span>
              <div className="grow"><strong>{h.title}</strong><p className="note">{h.when}</p></div>
              <button className="fix" onClick={()=>{const sm=SAMPLES.find(x=>x.id===h.sampleId)||SAMPLES.find(x=>x.mode===h.mode);goPage('baca');if(sm)setTimeout(()=>pickSample(sm),50)}}><Icon name="eye" size={24}/>Open again</button>
            </article>
          ))}
          {!history.length && <section className="card auto-empty rise"><div className="grow"><h2>No readings yet</h2><p className="body">Scan a document or tap a sample. Every finished reading is saved here automatically.</p><button className="primary" onClick={() => goPage('baca')}>Go to Read</button></div></section>}
          {!!history.length && !history.some(h => h.title.toLowerCase().includes(query.toLowerCase())) && <p className="lead">No readings match “{query}”.</p>}
          {!!history.length && <button className="ghost wide" onClick={() => { const old = history; setHistory([]); toast('Reading history deleted.', { action: { label: 'Undo', onClick: () => setHistory(old) } }) }}>Delete All History</button>}
        </>}

        {page === 'pengingat' && <>
          <h1>Reminders and checklists</h1>
          
                    <p className="lead">Created automatically from documents you finish scanning. Stored on this device, no save button.</p>
          {!!reminders.filter(r=>!r.done).length && <section className="card result rise" style={{'--c':'#7C4A32'}}><h2>Needs attention</h2>
            <p className="insight reminder-insight">{reminders.filter(r=>!r.done).length} unfinished reminders from all your documents.</p>
            {reminders.filter(r=>r.mode==='obat'&&!r.done).length>1 && <p className="priceflag" role="alert">There are {reminders.filter(r=>r.mode==='obat'&&!r.done).length} active medicine reminders. Ask a pharmacist whether these medicines are safe to take together — PlainSight does not assess drug interactions.</p>}
            <span className="schedule-actions">
              <button className="primary" onClick={()=>speak('Unfinished reminders: '+reminders.filter(r=>!r.done).map(r=>r.label+'. '+r.detail).join('. '))}><Volume2Icon size={28}/>Listen to All Reminders</button>
              <button className="ghost" onClick={exportCalendar}><Icon name="clock" size={24}/>Add Dated Reminders to Calendar</button>
            </span>
            <p className="note">The calendar file is made on this device with an alarm one day and one hour before each deadline. Open it to add the reminders to your phone calendar.</p></section>}
          {new Set(reminders.map(r=>r.profile||'Me')).size > 1 && <div className="chips" aria-label="Filter by family member">{['All','Me','Mother','Father','Child'].map(pr=><button key={pr} className={`chip ${profileFilter===pr?'on':''}`} style={{'--c':'#223154','--soft':'#E6E8EC'}} aria-pressed={profileFilter===pr} onClick={()=>setProfileFilter(pr)}>{pr==='All'?'All':pname(pr)}</button>)}</div>}
          {reminders.filter(r=>profileFilter==='All'||(r.profile||'Me')===profileFilter).slice().sort((a,b)=>(a.done-b.done)||String(a.due||'9999').localeCompare(String(b.due||'9999'))).map(r => (
            <article id={`reminder-${r.id}`} className={`card row ${highlight?.kind==='reminder'&&highlight.id===r.id?'found':''}`} key={r.id}>
              <span className="modeicon" style={{ '--c': MODES[r.mode].color, '--soft': MODES[r.mode].soft }}><Icon name="clock" /></span>
              <div className="grow"><strong className={r.done ? 'done' : ''}>{r.label}</strong><p className="note">{r.detail} · for {pname(r.profile||'Me')}</p>
                {r.due && !r.done && (()=>{const days=Math.round((new Date(r.due+'T00:00:00')-new Date(new Date().toDateString()))/864e5);
                  return <span className={`due-badge ${days<0?'late':days<=7?'soon':''}`}>{days<0?`${-days} day${-days===1?'':'s'} overdue`:days===0?'Today':`in ${days} day${days===1?'':'s'}`}</span>})()}
                {r.mode==='obat' && <span className="schedule-chips"><span>Morning after food</span><span>Midday after food</span><span>Evening after food</span></span>}
                {!!r.checklist?.length && <span className="checklist">{r.checklist.map((item,idx)=>(
                  <label key={idx}><input type="checkbox" checked={item.done} onChange={()=>setReminders(rs=>rs.map(x=>x.id!==r.id?x:{...x,checklist:x.checklist.map((y,j)=>j===idx?{...y,done:!y.done}:y),done:x.checklist.every((y,j)=>j===idx?!y.done:y.done)}))} />{item.label}</label>))}
                  <small>{r.checklist.filter(i=>i.done).length} of {r.checklist.length} ready</small></span>}
              </div>
              <button className="fix" onClick={() => setReminders(rs => rs.map(x => x.id === r.id ? { ...x, done: !x.done, checklist: (x.checklist || []).map(c => ({ ...c, done: !x.done })) } : x))}><Icon name="check" size={24} />{r.done ? 'Reopen' : 'Done'}</button>
              <button className="fix danger" aria-label={`Delete reminder ${r.label}`} onClick={() => { const old=reminders; setReminders(reminders.filter(x=>x.id!==r.id)); toast('Reminder deleted.',{action:{label:'Undo',onClick:()=>setReminders(old)}}) }}>Delete</button>
            </article>
          ))}
          {!!reminders.length && !reminders.some(r=>profileFilter==='All'||(r.profile||'Me')===profileFilter) &&
            <p className="lead">No reminders for {pname(profileFilter)}. <button className="fix" onClick={() => setProfileFilter('All')}>Show everyone</button></p>}
          {!!reminders.filter(r=>r.done).length && <button className="ghost wide" onClick={()=>{const old=reminders;setReminders(reminders.filter(r=>!r.done));toast('Finished reminders cleared.',{action:{label:'Undo',onClick:()=>setReminders(old)}})}}>Clear Finished ({reminders.filter(r=>r.done).length})</button>}
          {!reminders.length && <section className="card auto-empty rise"><div className="grow"><h2>No reminders yet</h2><p className="body">Scan a letter, announcement, homework note, or medicine label. Its reminder and checklist are created automatically.</p><button className="primary" onClick={() => goPage('baca')}>Scan a Document</button></div></section>}
        </>}

        {page === 'pengaturan' && <>
          <h1>Settings</h1>
          <p className="lead">All settings are stored on this device and take effect right away. No account, no internet.</p>

          <section className="card settings-card rise">
            <h2>Display and text</h2>
            <p className="setting-label" id="theme-label">Display theme</p>
            <div className="segmented" role="group" aria-labelledby="theme-label">
              {[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map(([value, label]) => (
                <button key={value} className={theme === value ? 'on' : ''} aria-pressed={theme === value} onClick={() => setTheme(value)}>{label}</button>
              ))}
            </div>
            <p className="note">System follows the dark or light theme on your device and changes by itself when the device does. Currently showing: {resolvedTheme === 'dark' ? 'dark' : 'light'}.</p>
            <SettingSwitch title="Large text" desc="Make all text in the app larger, including scan explanations." checked={big} onChange={setBig} />
            <p className="setting-preview explain">Sample explanation: take the medicine morning and evening after food.</p>
            <SettingSwitch title="High contrast" desc="Text and lines are made darker and bolder so they are easier to tell apart." checked={highContrast} onChange={setHighContrast} />
            <SettingSwitch title="Reduce motion" desc="Turn off movement and shine if animation makes you dizzy or gets in the way." checked={reduceMotion} onChange={setReduceMotion} />
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '60ms' }}>
            <h2>Reading voice</h2>
            <SettingSwitch title="Read aloud automatically" desc="The explanation is read aloud as soon as a scan finishes, without pressing a button." checked={autoSpeak} onChange={setAutoSpeak} />
            <p className="setting-label" id="voice-rate-label">Voice speed</p>
            <div className="segmented" role="group" aria-labelledby="voice-rate-label">
              {[[0.82, 'Slow'], [1, 'Normal'], [1.18, 'Fast']].map(([rate, label]) => (
                <button key={label} className={voiceRate === rate ? 'on' : ''} aria-pressed={voiceRate === rate} onClick={() => setVoiceRate(rate)}>{label}</button>
              ))}
            </div>
            <button className="ghost wide" onClick={() => speak('Hello, this is the PlainSight voice. Your voice speed is currently ' + (voiceRate === 0.82 ? 'slow' : voiceRate === 1 ? 'normal' : 'fast') + '.', true)}>
              <Volume2Icon size={26} />Test Voice Now
            </button>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '120ms' }}>
            <h2>Family profiles</h2>
            <p className="body">Readings, reminders, and records are tagged for this family member. One phone serves the whole family.</p>
            <p className="setting-label">Currently active profile</p>
            <div className="chips" role="group" aria-label="Active profile">
              {['Me','Mother','Father','Child'].map(pr => (
                <button key={pr} className={`chip ${profile === pr ? 'on' : ''}`} style={{ '--c': '#233357', '--soft': '#E7E9EF' }} aria-pressed={profile === pr} onClick={() => setProfile(pr)}>{pname(pr)}</button>
              ))}
            </div>
            <p className="setting-label">Family nicknames</p>
            <div className="rename-grid">
              {['Me','Mother','Father','Child'].map(pr => (
                <label key={pr}>{pr}
                  <input className="search" value={profileNames[pr]} maxLength={24} aria-label={`Nickname for ${pr}`}
                    onChange={e => setProfileNames(n => ({ ...n, [pr]: e.target.value }))}
                    onBlur={e => { if (!e.target.value.trim()) setProfileNames(n => ({ ...n, [pr]: pr })) }} />
                </label>
              ))}
            </div>
            <p className="note">Nicknames are used right away on profile buttons and reminders. Older records keep their contents.</p>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '180ms' }}>
            <h2>Records and reminders</h2>
            <label className="budget">Monthly shopping budget (Rp)
              <input type="number" inputMode="numeric" min="0" step="50000" value={budget || ''} placeholder="e.g. 1500000"
                onChange={e => setBudget(saneMoney(e.target.value))} aria-label="Monthly shopping budget in rupiah" />
            </label>
            <p className="note">Used by the budget chart in Expense Records. Leave it empty if you do not want a budget.</p>
            <SettingSwitch title="Vibrate when a scan finishes" desc="The phone vibrates once as soon as an automatic record or reminder is saved." checked={vibrate} onChange={v => { setVibrate(v); if (v) navigator.vibrate?.(60) }} />
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '210ms' }}>
            <h2>Offline and install</h2>
            <p className="body"><span className={`net-dot ${online ? 'on' : 'off'}`} aria-hidden="true" />{online ? 'You are online. A fresh version always loads first; the saved copy only takes over without a connection.' : 'You are offline. PlainSight is running from the copy saved on this device, and your records keep working.'}</p>
            {installed
              ? <p className="note">PlainSight is installed on this device and opens like an app, with or without internet.</p>
              : installPrompt
                ? <button className="primary" onClick={installApp}><Icon name="download" size={24} />Install PlainSight on This Device</button>
                : <p className="note">To install, open your browser menu and choose “Add to Home screen” or “Install app”. PlainSight then opens like an app and works offline.</p>}
            <p className="note">Keyboard: Alt+1 to Alt+5 switches screens, Ctrl/⌘+K searches your records.</p>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '240ms' }}>
            <h2>My data backup</h2>
            <p className="body">Download your history, reminders, expense records, budget, and settings as one JSON file. The file is created only on your device.</p>
            <button className="primary" onClick={exportBackup}><Icon name="download" />Download JSON Backup</button>
            <input ref={importRef} type="file" accept="application/json,.json" hidden aria-label="Choose a PlainSight backup file"
              onChange={e => { importBackup(e.target.files?.[0]); e.target.value = '' }} />
            <button className="ghost wide" onClick={() => importRef.current?.click()}>Restore from JSON Backup</button>
            <p className="note">Restoring replaces your current local data and settings and can be undone from the notification afterwards. The file is not uploaded anywhere.</p>
          </section>

          <section className="card settings-card danger-card rise" style={{ animationDelay: '300ms' }}>
            <h2>Data on this device</h2>
            <p className="body">Currently stored: {history.length} readings, {expenses.length} expense records, {reminders.length} reminders. All of it only on this device.</p>
            <button className="ghost wide" disabled={!history.length} onClick={() => { const old = history; setHistory([]); toast('Reading history deleted.', { action: { label: 'Undo', onClick: () => setHistory(old) } }) }}>Delete Reading History</button>
            <button className="ghost wide" disabled={!reminders.some(r => r.done)} onClick={() => { const old = reminders; setReminders(reminders.filter(r => !r.done)); toast('Finished reminders cleared.', { action: { label: 'Undo', onClick: () => setReminders(old) } }) }}>Clear Finished Reminders</button>
            <button className="ghost wide danger-btn" onClick={() => setWipeOpen(true)}><Icon name="trash" size={24} />Delete All Data</button>
            <p className="note">Deleting all data does not change your text, voice, and profile settings. Download a backup first if you still need it.</p>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '360ms' }}>
            <h2>About PlainSight</h2>
            <p className="body"><Icon name="shield" size={24} /> Designed to read on this device with the local VisionPsy2 model. Photos of health and identity documents never need to be sent to the internet.</p>
            <p className="body">This public page is a flow demo with honestly labelled fictional samples. The local model pipeline is in the repository for the VisionPsy submission window, 11–17 January 2027.</p>
            <button className="ghost wide" onClick={() => document.getElementById('help')?.scrollIntoView({ behavior: 'smooth' })}><Icon name="help" size={24} />Read the Help Below</button>
          </section>

          <h2 className="settings-help-title" id="help">Help</h2>
          <p className="lead">A short guide to using PlainSight, right inside Settings.</p>
          <section className="card result" style={{'--c':'#223154'}} lang="en">
            <h2>PlainSight at a glance</h2>
            <p className="body">PlainSight photographs everyday text — medicine labels, food labels, bills, civic documents, shopping receipts, notice boards, food-stall menus, shop debt ledgers, family schedules, parcel labels, invitations, travel tickets, handwritten shopping lists, and electricity meters — then explains it in large, simple language, reads it aloud, flags expiry dates, allergens, and deadlines, and automatically turns it into a reminder, checklist, or expense record as soon as the scan finishes, with no manual save step. It is designed to run VisionPsy2 locally on the user's device, so health and identity documents never leave the phone. This public page is a labelled fictional demo; the local pipeline and honest RESULTS.md are in the repository for the 11–17 January 2027 submission window.</p>
          </section>
          {[['How to take a good photo', 'Hold the phone straight above the label. Make sure the light is good, the text fills the screen, and it is not tilted. We still try to read a blurry photo; parts that cannot be read are marked, never made up.'],
            ['Your privacy', 'PlainSight is designed to read on this device with the local VisionPsy2 model. Photos of health and identity documents never need to be sent to the internet. History and reminders are stored locally and can be deleted at any time.'],
            ['What it can read', 'Medicine labels, food labels, letters and bills, civic documents, shopping receipts that become expense records, notice boards and schedules that become reminders, food-stall menus read aloud with their prices, shop debt ledgers that become receivable reminders for traders, parcel labels that become tracking reminders, invitations and tickets that become event and departure reminders, handwritten shopping lists that become shopping checklists, and electricity meters that become usage records. Not only for low vision: anyone who does not want to retype can use it. All through one flow: photograph, hear the explanation, and the follow-up is recorded automatically. Receipts go to expense records, deadlines and events become reminders, documents become checklists, and every reading enters the history.'],
            ['Limits of PlainSight', 'PlainSight reads and explains text. It does not give medical advice, does not pay bills, and can misread. Always check the original packaging, letter, receipt, or notice board for anything important.'],
            ['Demo status', 'This public page is a flow demo with fictional samples. The local VisionPsy2 model pipeline is in the repository, prepared for the VisionPsy submission window, 11–17 January 2027.']].map(([t, b]) => (
            <section className="card" key={t}><h2>{t}</h2><p className="body">{b}</p>
              <button className="ghost" onClick={() => speak(`${t}. ${b}`)}><Icon name="ear" size={24} />Listen</button></section>
          ))}
        </>}

      </main>

      <footer><p>PlainSight · read on this device · demo samples are fictional</p></footer>
      </div></div>

      {(page !== 'baca' || ecoRoom) && <button className="fab" aria-label="Photograph a label or document" onClick={() => { setEcoRoom(null); goPage('baca'); setTimeout(() => dz.open(), 60) }}><CameraIcon size={32} /></button>}
      <Command.Dialog open={palette} onOpenChange={o => { setPalette(o); if (!o) setSearchQ('') }} label="Search PlainSight records" className="palette" shouldFilter={false}>
        <Command.Input placeholder="Search rice, medicine, clinic…" autoFocus value={searchQ} onValueChange={setSearchQ} />
        <p className="palette-note">Searches the content of your history, expense records, reminders, schedule, and debt ledger. To switch screens, use the menu below.</p>
        <Command.List>
          {searchTokens.length > 0 && (
            <p className="palette-count" role="status">{searchResults.length
              ? `${searchResults.length} result${searchResults.length === 1 ? '' : 's'} match “${searchQ.trim()}”. Tap to open one.`
              : `Nothing matches “${searchQ.trim()}”. Check the spelling, or scan the document first.`}</p>
          )}
          {searchTokens.length === 0 && recentContent.length > 0 && (
            <Command.Group heading="Recently recorded">
              {recentContent.map(en => (
                <Command.Item key={`${en.kind}-${en.id}`} value={`${en.kind}-${en.id}`} onSelect={() => openSearchResult(en)}>
                  <span className="modeicon search-icon" style={{ '--c': MODES[en.mode]?.color, '--soft': MODES[en.mode]?.soft }}><Icon name={MODES[en.mode]?.icon || 'list'} size={26} /></span>
                  <span className="search-text"><strong>{en.title}</strong><small>{en.group} · {en.detail}</small></span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {searchTokens.length === 0 && recentContent.length === 0 && (
            <p className="palette-count">Nothing to search yet. Scan a receipt, letter, debt ledger, or schedule first; its content is recorded right away and can be searched here.</p>
          )}
          {['Expense Records', 'Debt Ledger', 'Learn', 'Schedule', 'Reminders', 'Reading History'].map(group => {
            const rows = searchResults.filter(en => en.group === group)
            if (!rows.length) return null
            return (
              <Command.Group key={group} heading={`${group} (${rows.length})`}>
                {rows.map(en => (
                  <Command.Item key={`${en.kind}-${en.id}`} value={`${en.kind}-${en.id}`} onSelect={() => openSearchResult(en)}>
                    <span className="modeicon search-icon" style={{ '--c': MODES[en.mode]?.color, '--soft': MODES[en.mode]?.soft }}><Icon name={MODES[en.mode]?.icon || 'list'} size={26} /></span>
                    <span className="search-text"><strong>{markText(en.title)}</strong><small>{markText(en.detail)}</small></span>
                  </Command.Item>
                ))}
              </Command.Group>
            )
          })}
        </Command.List>
      </Command.Dialog>
      <Dialog.Root open={wipeOpen} onOpenChange={setWipeOpen}>
        <Dialog.Portal><Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-label="Delete all data">
            <Dialog.Title className="drawer-title">Delete all data?</Dialog.Title>
            <Dialog.Description className="note">Reading history, expense records, reminders, and budget on this device are deleted. Text, voice, and profile settings stay. Afterwards it can still be undone from the notification.</Dialog.Description>
            <button className="primary danger-primary" onClick={() => {
              const old = { history, reminders, expenses, budget, flows, actionSnooze }
              setHistory([]); setReminders([]); setExpenses([]); setBudget(0); setFlows([]); setActionSnooze({}); setAutoResult(null); setWipeOpen(false)
              toast('All data deleted from this device.', { action: { label: 'Undo', onClick: () => { setHistory(old.history); setReminders(old.reminders); setExpenses(old.expenses); setBudget(old.budget); setFlows(old.flows || []); setActionSnooze(old.actionSnooze || {}) } } })
            }}><Icon name="trash" size={26} />Yes, Delete All Data</button>
            <Dialog.Close asChild><button className="ghost wide">Cancel, Keep My Data</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root open={editIdx !== null} onOpenChange={o => !o && setEditIdx(null)}>
        <Dialog.Portal><Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-label="Correct data">
            <Dialog.Title className="drawer-title">Correct {editIdx !== null ? fields[editIdx]?.k : ''}</Dialog.Title><Dialog.Description className="note">Your correction is marked, the automatic record is updated too, and the model's original answer is not changed.</Dialog.Description>
            <input className="search" autoFocus value={editVal} onChange={e => setEditVal(e.target.value)} aria-label="Corrected value" />
            <button className="primary" onClick={() => {
              if (!editVal.trim()) { toast.error('The correction cannot be empty.'); return }
              const field = fields[editIdx]
              setFields(fields.map((f, i) => i === editIdx ? { ...f, v: editVal.trim(), amount: undefined } : f))
              setCorrected(c => ({ ...c, [editIdx]: true })); setEditIdx(null)
              if (autoResult?.kind === 'reminder' && autoResult.status !== 'undone' && field?.v) {
                setReminders(x => x.map(r => r.id !== autoResult.id ? r : {
                  ...r,
                  label: r.label.includes(field.v) ? r.label.split(field.v).join(editVal.trim()) : r.label,
                  detail: r.detail.includes(field.v) ? r.detail.split(field.v).join(editVal.trim()) : r.detail,
                }))
              }
              if (autoResult?.kind === 'expense' && autoResult.status !== 'undone') {
                const amount = saneMoney(editVal.replace(/[^0-9]/g, ''))
                setExpenses(x => x.map(e => e.id !== autoResult.id ? e : {
                  ...e,
                  store: /store|shop|toko/i.test(field?.k || '') ? editVal.trim() : e.store,
                  total: /total/i.test(field?.k || '') && amount ? amount : e.total,
                }))
                setAutoResult(r => r && r.kind === 'expense' ? { ...r, detail: `${/store|shop|toko/i.test(field?.k || '') ? editVal.trim() : r.detail.split(' · ')[0]} · ${rp(/total/i.test(field?.k || '') && amount ? amount : (r.payload?.total || 0))} · corrected by you` } : r)
              }
              toast.success('Correction applied and the automatic record updated too.')
            }}>Apply Correction</button>
            <Dialog.Close asChild><button className="ghost wide">Cancel</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
