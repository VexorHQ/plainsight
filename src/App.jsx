import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
import { motion } from 'motion/react'
import { BorderTrail, AutoReward, itemVariants } from './components.jsx'

/* Tooltip Floating UI: penjelasan tombol tanpa memenuhi layar lansia */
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

/* Baris pengaturan aplikasi: label, penjelasan, sakelar besar */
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
  if (h >= 4 && h < 11) return ['Selamat pagi', 'sun']
  if (h >= 11 && h < 15) return ['Selamat siang', 'sun']
  if (h >= 15 && h < 19) return ['Selamat sore', 'sun']
  return ['Selamat malam', 'moon']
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
    heart: <path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z"/>,
  }
  return <svg {...p}>{paths[name]}</svg>
}

const Logo = () => (
  <span className="logo" aria-label="PlainSight">
    <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
      <path className="logo-eye" d="M4 24S11 10 24 10s20 14 20 14-7 14-20 14S4 24 4 24z" fill="none" stroke="#097163" strokeWidth="3.4" strokeLinecap="round"/>
      <circle className="logo-sun" cx="24" cy="24" r="7.5" fill="#B48934"/>
      <circle className="logo-pupil" cx="24" cy="24" r="3.2" fill="#1A3938"/>
    </svg>
    <span>PlainSight</span>
  </span>
)

export const CATEGORIES = ['Bahan pokok','Lauk & protein','Sayur & buah','Minuman','Jajan','Kebersihan','Kesehatan','Lainnya']
const CAT_RULES = [
  ['Bahan pokok', /beras|gula|tepung|minyak|garam|mie|kopi bubuk|teh celup/i],
  ['Lauk & protein', /\b(telur|ayam|daging|ikan|tempe|tahu|susu|keju)\b/i],
  ['Sayur & buah', /sayur|bayam|kangkung|wortel|kentang|bawang|cabai|pisang|jeruk|apel|tomat/i],
  ['Minuman', /es teh|kopi|jus|sirup|air mineral|teh manis/i],
  ['Jajan', /biskuit|kerupuk|cokelat|permen|roti|gorengan/i],
  ['Kebersihan', /sabun|sampo|deterjen|tisu|pasta gigi|sikat/i],
  ['Kesehatan', /obat|vitamin|parasetamol|masker|plester/i],
]
export const classify = name => (CAT_RULES.find(([,re]) => re.test(name)) || ['Lainnya'])[0]
const withCats = e => ({...e, items:e.items.map(it=>({...it, category:it.category||classify(it.name)}))})

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))

const PAGE_ORDER = ['baca', 'pengeluaran', 'riwayat', 'pengingat', 'pengaturan']

export default function App() {
  const [page, setPage] = useState('baca')
  const [navDir, setNavDir] = useState(1) // 1 = maju ke tab berikutnya, -1 = mundur
  const navRef = useRef(null)
  const goPage = id => {
    setNavDir(Math.sign(PAGE_ORDER.indexOf(id) - PAGE_ORDER.indexOf(page)) || 1)
    // Indikator mulai meluncur seketika, tidak menunggu render layar baru
    const btn = navRef.current?.querySelectorAll('button')[PAGE_ORDER.indexOf(id)]
    if (btn) setNavInd({ x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight })
    setEcoRoom(null)
    setPage(id)
  }
  const [navInd, setNavInd] = useState(null) // posisi indikator aktif terukur dari tombol
  useLayoutEffect(() => {
    const measure = () => {
      const nav = navRef.current
      const btn = nav?.querySelector('button.on')
      if (!nav || !btn) return
      setNavInd({ x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (navRef.current) ro.observe(navRef.current)
    addEventListener('resize', measure)
    return () => { ro.disconnect(); removeEventListener('resize', measure) }
  }, [page])
  const [big, setBig] = useState(() => load('ps-big', false))
  const [sample, setSample] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [mode, setMode] = useState('obat')
  const [detected, setDetected] = useState(null) // {mode, confidence, source} hasil deteksi otomatis
  const [stage, setStage] = useState(0) // 0 idle 1..3 processing 4 done
  const [fields, setFields] = useState([])
  const [corrected, setCorrected] = useState({})
  const [confirmDose, setConfirmDose] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [history, setHistory] = useState(() => load('ps-history', []))
  const [reminders, setReminders] = useState(() => load('ps-reminders', []))
  const [expenses, setExpenses] = useState(() => load('ps-expenses', []).map(withCats))
  const [catFilter, setCatFilter] = useState('Semua')
  const [autoResult, setAutoResult] = useState(null) // bukti pencatatan otomatis hasil scan
  const [scanRun, setScanRun] = useState(0)
  const [budget, setBudget] = useState(() => load('ps-budget', 0))
  const [query, setQuery] = useState('')
  const [editIdx, setEditIdx] = useState(null)
  const [editVal, setEditVal] = useState('')
  const [manual, setManual] = useState({name:'',price:'',store:'Catatan manual'})
  const [photoQ, setPhotoQ] = useState(null)
  const [voiceRate, setVoiceRate] = useState(() => load('ps-voice-rate', load('ps-slow-voice', true) ? 0.82 : 1))
  const [reduceMotion, setReduceMotion] = useState(() => load('ps-reduce-motion', false))
  const [highContrast, setHighContrast] = useState(() => load('ps-high-contrast', false))
  const [vibrate, setVibrate] = useState(() => load('ps-vibrate', true))
  const [profileNames, setProfileNames] = useState(() => ({ Saya:'Saya', Ibu:'Ibu', Ayah:'Ayah', Anak:'Anak', ...load('ps-profile-names', {}) }))
  const [wipeOpen, setWipeOpen] = useState(false)
  const [theme, setTheme] = useState(() => load('ps-theme', 'system'))
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = e => setSystemDark(e.matches)
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [])
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
  const [autoSpeak, setAutoSpeak] = useState(() => load('ps-auto-speak', true))
  const [expQuery, setExpQuery] = useState('')
  const [palette, setPalette] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [highlight, setHighlight] = useState(null) // {kind, id} kartu hasil cari yang dibuka
  const [profile, setProfile] = useState(() => load('ps-profile', 'Saya'))
  const [ecoRoom, setEcoRoom] = useState(null) // ruang sub-projek ekosistem yang dibuka
  const [flows, setFlows] = useState(() => load('ps-flows', [])) // bukti aliran data antar sub-projek
  const [ecoFilter, setEcoFilter] = useState('semua') // saring feed aliran per sub-projek
  const [actionSnooze, setActionSnooze] = useState(() => load('ps-action-snooze', {})) // aksi rencana yang ditunda sampai tanggal tertentu
  const [showSnoozed, setShowSnoozed] = useState(false)
  const [profileFilter, setProfileFilter] = useState('Semua')
  const [headScroll, setHeadScroll] = useState({ scrolled: false, pct: 0 })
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
    const onKey = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p) } }
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey)
  }, [])

  const dz = useDropzone({
    accept: { 'image/*': [] }, multiple: false,
    onDrop: files => {
      const f = files[0]; if (!f) return
      const url = URL.createObjectURL(f)
      setPhoto(url); setSample(null); setPhotoQ(null); setDetected(null); setAutoResult(null); setConfirmDose(false); startRead(null, true)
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
      toast.success('Foto diterima. Langsung dibaca otomatis.')
    },
  })

  const pickSample = s => {
    setSample(s); setPhoto(null); setMode(s.mode); setDetected({ mode: s.mode, confidence: s.confidence, source: 'contoh' }); setConfirmDose(false); setCorrected({}); setAutoResult(null)
    setTimeout(() => document.getElementById('stage-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
    startRead(s)
  }

  const startRead = (nextSample = sample, hasPhoto = !!photo) => {
    if (!nextSample && !hasPhoto) { toast.error('Pilih foto atau contoh dulu.'); return }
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

  const speak = (text, force = false) => {
    if (!('speechSynthesis' in window)) { toast.error('Suara tidak tersedia di perangkat ini.'); return }
    if (speaking && !force) { speechSynthesis.cancel(); setSpeaking(false); return }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text); u.lang = 'id-ID'; u.rate = voiceRate
    u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false)
    setSpeaking(true); speechSynthesis.speak(u)
  }

  const rp = n => 'Rp' + n.toLocaleString('id-ID')

  const undoAuto = result => {
    if (!result || result.status === 'undone') return
    if (result.kind === 'expense') setExpenses(x => x.filter(e => e.id !== result.id))
    else setReminders(x => x.filter(r => r.id !== result.id))
    setAutoResult({ ...result, status: 'undone' })
    toast('Catatan otomatis diurungkan.')
  }

  const restoreAuto = () => {
    if (!autoResult?.payload) return
    if (autoResult.kind === 'expense') setExpenses(x => [autoResult.payload, ...x.filter(e => e.id !== autoResult.id)])
    else setReminders(x => [autoResult.payload, ...x.filter(r => r.id !== autoResult.id)])
    setAutoResult({ ...autoResult, status: 'saved' })
    toast.success('Catatan otomatis dipulihkan.')
  }

  // Ronde 18: setiap scan selesai menulis bukti aliran Baca -> sub-projek tujuan,
  // dan efek lintas nyata: item nota mencentang checklist belanja Keluarga.
  const recordFlows = (sample, extra = '', chains = []) => {
    const now = new Date()
    const rows = (ECO_FLOWS[sample.mode] || []).map(([to, what], i) => ({
      id: now.getTime() + i, from: 'baca', to, mode: sample.mode, depth: 1,
      what: extra && i === 0 ? `${what}. ${extra}` : what,
      title: sample.title, when: now.toLocaleString('id-ID'), profile,
    }))
    // Ronde 19: aliran berantai — hasil satu sub-projek memicu sub-projek berikutnya
    const chainRows = chains.map(([from, to, what], i) => ({
      id: now.getTime() + 100 + i, from, to, mode: sample.mode, depth: 2,
      what, title: sample.title, when: now.toLocaleString('id-ID'), profile,
    }))
    const all = [...chainRows, ...rows]
    if (all.length) setFlows(f => [...all, ...f].slice(0, 90))
    return all
  }
  // Nota mencentang checklist belanja Keluarga DAN checklist kulakan Usaha
  const crossCheckChecklists = record => {
    const words = record.items.map(it => it.name.toLowerCase().split(' ')[0])
    const hit = c => !c.done && words.some(w => c.label.toLowerCase().includes(w))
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
  // Rantai otomasi per mode: sub-projek penerima meneruskan ke sub-projek lain
  const chainFor = (sample, matched) => {
    const chains = []
    if (sample.mode === 'struk') {
      if (matched?.belanja) chains.push(['dompet', 'keluarga', `${matched.belanja} item checklist belanja tercetang otomatis dari nota`])
      if (matched?.stok) chains.push(['dompet', 'usaha', `${matched.stok} item kulakan Usaha tercetang otomatis dari nota`])
      chains.push(['dompet', 'usaha', 'Harga nota terbaru memperbarui acuan kulakan dan harga wajar Usaha'])
    }
    if (sample.mode === 'utang') chains.push(['usaha', 'dompet', 'Total piutang Usaha masuk pandangan uang Dompet'])
    if (sample.mode === 'stok') chains.push(['usaha', 'dompet', 'Checklist kulakan Usaha meminta estimasi biaya dari harga Dompet'])
    if (sample.mode === 'obat') chains.push(['sehat', 'keluarga', `Pengingat dosis ditandai untuk ${pname(profile)} agar terlihat sekeluarga`])
    if (sample.mode === 'makanan') chains.push(['sehat', 'keluarga', 'Catatan alergen dibagikan ke pengingat Keluarga'])
    if (sample.mode === 'surat') chains.push(['warga', 'dompet', 'Tagihan resmi Warga diteruskan jadi kewajiban Dompet'])
    if (sample.mode === 'arsip') {
      chains.push(['warga', 'dompet', 'Biaya pajak dokumen penting masuk kewajiban Dompet'])
      chains.push(['warga', 'keluarga', 'Tenggat perpanjangan dokumen diteruskan ke pengingat Keluarga'])
    }
    if (sample.mode === 'dokumen') chains.push(['warga', 'keluarga', 'Checklist berkas Warga diteruskan ke Keluarga'])
    if (sample.mode === 'jadwal' || sample.mode === 'pengumuman') chains.push(['keluarga', 'sehat', 'Jadwal kontrol dan posyandu diteruskan ke pemantauan Sehat'])
    if (sample.mode === 'belanja') chains.push(['keluarga', 'dompet', 'Checklist belanja menunggu nota Dompet untuk mencentang otomatis'])
    return chains
  }

  // Inti ronde 10: selesai scan = langsung tercatat. Pengguna tidak menekan simpan.
  // Obat satu-satunya pengecualian keamanan: pengingat dibuat otomatis sesudah dosis dikonfirmasi.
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
    setHistory(h => [{ id: now.getTime(), title: sample.title, mode: sample.mode, when: now.toLocaleString('id-ID') }, ...h].slice(0, 30))

    if (sample.action.kind === 'expense' && sample.expense) {
      const sourceKey = `scan:${sample.id}:${sample.expense.date}:${sample.expense.store}:${sample.expense.total}:${profile}`
      const existing = expenses.find(e => e.sourceKey === sourceKey)
      if (existing) {
        setAutoResult({ kind: 'expense', id: existing.id, status: 'duplicate', payload: existing,
          title: 'Nota ini sudah tercatat otomatis', detail: `${existing.store} · ${rp(existing.total)} · tidak didobelkan` })
        recordFlows(sample, 'Sudah tercatat sebelumnya, tidak didobelkan di Dompet.')
        return
      }
      const record = withCats({ id: now.getTime(), ...sample.expense, profile, source: 'scan-otomatis', sourceKey, recordedAt: now.toISOString() })
      const result = { kind: 'expense', id: record.id, status: 'saved', payload: record,
        title: 'Pengeluaran sudah tercatat otomatis', detail: `${record.store} · ${rp(record.total)} · ${record.items.length} item` }
      setExpenses(x => [record, ...x.filter(e => e.sourceKey !== sourceKey)])
      const matched = crossCheckChecklists(record)
      const bits = [matched.belanja && `${matched.belanja} item checklist belanja Keluarga tercetang otomatis`,
        matched.stok && `${matched.stok} item kulakan Usaha tercetang otomatis`].filter(Boolean)
      recordFlows(sample, bits.length ? bits.join('; ') + '.' : '', chainFor(sample, matched))
      setAutoResult(result)
      toast.success('Nota otomatis masuk Catatan Pengeluaran.', { action: { label: 'Urungkan', onClick: () => undoAuto(result) } })
      return
    }

    const sourceKey = `scan:${sample.id}:${sample.action.detail}:${profile}`
    const existing = reminders.find(r => r.sourceKey === sourceKey && !r.done)
    if (existing) {
      setAutoResult({ kind: 'reminder', id: existing.id, status: 'duplicate', payload: existing,
        title: 'Sudah ada di Pengingat', detail: `${existing.label} · tidak didobelkan` })
      recordFlows(sample, 'Sudah ada sebelumnya, tidak didobelkan.')
      return
    }
    const record = { id: now.getTime(), label: sample.action.label, detail: sample.action.detail,
      mode: sample.mode, done: false, profile, due: sample.action.due || null,
      checklist: (sample.action.items || []).map(label => ({ label, done: false })),
      source: 'scan-otomatis', sourceKey, recordedAt: now.toISOString() }
    const result = { kind: 'reminder', id: record.id, status: 'saved', payload: record,
      title: sample.action.kind === 'checklist' ? 'Checklist sudah dibuat otomatis' : 'Pengingat sudah dibuat otomatis',
      detail: `${record.label} · ${record.detail}` }
    setReminders(x => [record, ...x.filter(r => r.sourceKey !== sourceKey)])
    recordFlows(sample, '', chainFor(sample))
    setAutoResult(result)
    toast.success(result.title + '.', { action: { label: 'Urungkan', onClick: () => undoAuto(result) } })
  }, [stage, sample, scanRun, confirmDose, profile, expenses, reminders, autoSpeak, voiceRate, vibrate])

  const fmtDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const byDay = expenses.reduce((a, e) => { a[e.date] = (a[e.date] || 0) + e.total; return a }, {})
  const byMonth = expenses.reduce((a, e) => { const k = e.date.slice(0, 7); a[k] = (a[k] || 0) + e.total; return a }, {})
  const byCat = expenses.flatMap(e=>e.items).reduce((a,it)=>{const c=it.category||classify(it.name);a[c]=(a[c]||0)+it.price;return a},{})
  const catMax = Math.max(1,...Object.values(byCat))
  const dayMax = Math.max(1,...Object.values(byDay))
  const shownExpenses = expenses.filter(e=>(catFilter==='Semua'||e.items.some(it=>(it.category||classify(it.name))===catFilter)) && (!expQuery || (e.store+' '+e.items.map(i=>i.name).join(' ')).toLowerCase().includes(expQuery.toLowerCase())))
  const setItemCat = (eid,idx,cat) => setExpenses(expenses.map(e=>e.id===eid?{...e,items:e.items.map((it,i)=>i===idx?{...it,category:cat}:it)}:e))
  const monthName = k => new Date(k + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  const exportCsv = () => {
    const rows = [['tanggal', 'toko', 'item', 'kategori', 'harga_item', 'total_nota']]
    expenses.forEach(e => e.items.forEach(it => rows.push([e.date, e.store, it.name, it.category || classify(it.name), it.price, e.total])))
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
    a.download = 'plainsight-pengeluaran.csv'; a.click(); URL.revokeObjectURL(a.href)
    toast.success('CSV pengeluaran diunduh.')
  }

  const m = MODES[mode]
  const stages = ['Mendeteksi jenis dokumen', 'Membaca tulisan', 'Menjelaskan dan mencatat otomatis']

  const pname = id => profileNames[id] || id
  const pageTitle = ecoRoom ? (ECOSYSTEM.find(x => x.id === ecoRoom)?.name || 'Ekosistem') : { baca:'Baca', pengeluaran:'Catatan Pengeluaran', riwayat:'Riwayat', pengingat:'Pengingat', pengaturan:'Setting' }[page]
  const navItems = [['baca','eye','Baca'],['pengeluaran','wallet','Catatan'],['riwayat','list','Riwayat'],['pengingat','bell','Jadwal'],['pengaturan','gear','Setting']]
  const exportBackup = () => {
    const data = { app:'PlainSight', exportedAt:new Date().toISOString(), history, reminders, expenses, budget, flows, actionSnooze, settings:{ big, autoSpeak, voiceRate, reduceMotion, highContrast, vibrate, profile, profileNames, theme } }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.download='plainsight-cadangan.json'; a.click(); URL.revokeObjectURL(a.href)
    toast.success('Cadangan data lokal diunduh.')
  }
  const importBackup = async file => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (data.app !== 'PlainSight' || !Array.isArray(data.history) || !Array.isArray(data.reminders) || !Array.isArray(data.expenses))
        throw new Error('bentuk')
      const old = { history, reminders, expenses, budget, flows, actionSnooze }
      setHistory(data.history.slice(0, 30)); setReminders(data.reminders); if (Array.isArray(data.flows)) setFlows(data.flows.slice(0, 60))
      if (data.actionSnooze && typeof data.actionSnooze === 'object') setActionSnooze(data.actionSnooze)
      setExpenses(data.expenses.map(withCats)); setBudget(Math.max(0, Number(data.budget) || 0))
      if (data.settings) { const st=data.settings
        if (typeof st.big==='boolean') setBig(st.big)
        if (typeof st.autoSpeak==='boolean') setAutoSpeak(st.autoSpeak)
        if ([0.82,1,1.18].includes(st.voiceRate)) setVoiceRate(st.voiceRate)
        if (typeof st.reduceMotion==='boolean') setReduceMotion(st.reduceMotion)
        if (typeof st.highContrast==='boolean') setHighContrast(st.highContrast)
        if (typeof st.vibrate==='boolean') setVibrate(st.vibrate)
        if (['Saya','Ibu','Ayah','Anak'].includes(st.profile)) setProfile(st.profile)
        if (st.profileNames) setProfileNames(n=>({ ...n, ...st.profileNames }))
        if (['system','light','dark'].includes(st.theme)) setTheme(st.theme) }
      toast.success('Cadangan dipulihkan di perangkat ini.', { action: { label: 'Urungkan', onClick: () => {
        setHistory(old.history); setReminders(old.reminders); setExpenses(old.expenses); setBudget(old.budget); setFlows(old.flows || []); setActionSnooze(old.actionSnooze || {}) } } })
    } catch { toast.error('Berkas itu bukan cadangan PlainSight yang sah. Data Anda tidak diubah.') }
  }
  const priceFlags = expenses.flatMap(e => e.items.map(it => {
    const hist = expenses.filter(x => x.id !== e.id).flatMap(x => x.items)
      .filter(h => h.name.toLowerCase().split(' ').slice(0,2).join(' ') === it.name.toLowerCase().split(' ').slice(0,2).join(' '))
      .map(h => h.price).sort((a,b)=>a-b)
    if (!hist.length) return null
    const med = hist[Math.floor(hist.length/2)]
    return it.price > med * 1.3 ? { name: it.name, price: it.price, med, store: e.store } : null
  })).filter(Boolean)
  const weekTotal = (from, to) => expenses.filter(e => { const d = (Date.now() - new Date(e.date+'T00:00:00'))/864e5; return d >= from && d < to }).reduce((a,e)=>a+e.total,0)
  /* Ronde 15: cari = mencari ISI, bukan navigasi. Indeks dari data pengguna sendiri:
     riwayat bacaan, catatan pengeluaran, pengingat, jadwal, buku utang.
     Navigasi layar tetap urusan navbar/tab bar, tidak muncul di hasil cari. */
  const normSearch = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,]/g, '')
  const searchIndex = [
    ...expenses.map(e => ({ kind: 'expense', id: e.id, group: 'Catatan Pengeluaran', mode: 'struk',
      title: e.store, detail: `${fmtDate(e.date)} · ${e.items.map(i => i.name).join(', ')} · ${rp(e.total)}`,
      hay: normSearch([e.store, e.date, fmtDate(e.date), e.total, rp(e.total), e.profile || '',
        ...e.items.flatMap(i => [i.name, i.category || classify(i.name), i.price, rp(i.price)])].join(' ')) })),
    ...reminders.map(r => ({ kind: 'reminder', id: r.id, mode: r.mode,
      group: r.mode === 'jadwal' ? 'Jadwal' : r.mode === 'utang' ? 'Buku Utang' : 'Pengingat',
      title: r.label, detail: `${r.detail}${r.due ? ' · ' + fmtDate(r.due) : ''} · untuk ${r.profile || 'Saya'}${r.done ? ' · selesai' : ''}`,
      hay: normSearch([r.label, r.detail, MODES[r.mode]?.label || '', r.profile || 'Saya', r.due || '',
        r.due ? fmtDate(r.due) : '', ...(r.checklist || []).map(c => c.label)].join(' ')) })),
    ...history.map(h => ({ kind: 'history', id: h.id, group: 'Riwayat Bacaan', mode: h.mode,
      title: h.title, detail: `${MODES[h.mode]?.label || ''} · ${h.when} · ketuk untuk membuka bacaannya`,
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
      const sm = SAMPLES.find(x => x.mode === h?.mode)
      goPage('baca'); if (sm) setTimeout(() => pickSample(sm), 60)
      return
    }
    if (en.kind === 'expense') { setCatFilter('Semua'); setExpQuery(''); goPage('pengeluaran') }
    else { setProfileFilter('Semua'); goPage('pengingat') }
    setHighlight({ kind: en.kind, id: en.id })
    setTimeout(() => document.getElementById(`${en.kind}-${en.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    clearTimeout(highlightTimer.current)
    highlightTimer.current = setTimeout(() => setHighlight(null), 3200)
  }
  const markText = text => {
    const t = searchTokens[0]; if (!t) return text
    const i = normSearch(text).indexOf(t); if (i < 0) return text
    return <>{text.slice(0, i)}<mark>{text.slice(i, i + t.length)}</mark>{text.slice(i + t.length)}</>
  }
  const [greetText, greetIcon] = greeting()

  /* ===== Ronde 18: ekosistem kompleks =====
     Tiap sub-projek ruang sendiri, data mengalir antar sub-projek dengan bukti
     di ps-flows, ringkasan ekosistem dihitung dari data bersama nyata. */
  const ecoById = id => ECOSYSTEM.find(x => x.id === id)
  const activeRem = reminders.filter(r => !r.done)
  const remByModes = modes => activeRem.filter(r => modes.includes(r.mode))
  const parseRp = text => { const m = String(text).match(/total\s*Rp([\d.]+)/i) || String(text).match(/Rp([\d.]+)/); return m ? Number(m[1].replace(/\./g, '')) : 0 }
  const piutangTotal = remByModes(['utang']).reduce((a, r) => a + parseRp(r.detail), 0)
  const kewajibanTotal = remByModes(['surat']).reduce((a, r) => a + parseRp(r.detail), 0)
  const stokChecklist = remByModes(['stok']).flatMap(r => r.checklist || [])
  const priceOf = name => {
    const w = name.toLowerCase().split(' ')[0]
    const hit = expenses.flatMap(e => e.items).find(it => it.name.toLowerCase().includes(w))
    return hit ? hit.price : 0
  }
  const kulakanEstimate = stokChecklist.filter(c => !c.done).reduce((a, c) => a + priceOf(c.label), 0)
  const belanjaChecklist = remByModes(['belanja']).flatMap(r => r.checklist || [])
  const ecoMetrics = {
    baca: [[history.length, 'dokumen dibaca'], [new Set(history.map(h => h.mode)).size, 'jenis terdeteksi'], [flows.length, 'aliran data tercatat']],
    dompet: [[rp(expenses.reduce((a,e)=>a+e.total,0)), 'pengeluaran tercatat'], [rp(kewajibanTotal), 'kewajiban tagihan'], [rp(piutangTotal), 'piutang dari Usaha']],
    sehat: [[remByModes(['obat']).length, 'pengingat obat aktif'], [remByModes(['makanan']).length, 'catatan alergen'], [remByModes(['jadwal','pengumuman']).length, 'kontrol dan posyandu']],
    keluarga: [[remByModes(['jadwal','undangan','tiket','paket','pengumuman']).length, 'acara dan kiriman'], [`${belanjaChecklist.filter(c=>c.done).length}/${belanjaChecklist.length}`, 'belanja tercetang'], [new Set(reminders.map(r=>r.profile||'Saya')).size, 'anggota terdata']],
    usaha: [[rp(piutangTotal), 'piutang belum dibayar'], [`${stokChecklist.filter(c=>!c.done).length}`, 'stok perlu kulakan'], [rp(kulakanEstimate), 'estimasi biaya kulakan']],
    warga: [[remByModes(['arsip']).length, 'dokumen penting terpantau'], [remByModes(['dokumen']).length, 'checklist berkas aktif'], [remByModes(['surat','pengumuman']).length, 'tenggat layanan warga']],
  }
  const ecoLive = {
    baca: history.length + ' dokumen sudah dibaca',
    dompet: rp(expenses.reduce((a,e)=>a+e.total,0)) + ' tercatat dari ' + expenses.length + ' nota',
    sehat: remByModes(['obat','makanan']).length + ' pengingat obat dan alergen aktif',
    keluarga: remByModes(['jadwal','undangan','tiket','paket','belanja','pengumuman']).length + ' acara dan kiriman terpantau',
    usaha: remByModes(['utang','stok']).length + ' piutang dan stok perlu ditindak',
    warga: remByModes(['arsip','dokumen','surat']).length + ' dokumen dan tenggat warga terpantau',
  }
  const derivedFlows = flows.length ? flows : [
    ...expenses.filter(e => e.source === 'scan-otomatis').map(e => ({ id: 'd' + e.id, from: 'baca', to: 'dompet', mode: 'struk', what: `Nota ${e.store} ${rp(e.total)} masuk catatan pengeluaran`, title: e.store, when: fmtDate(e.date) })),
    ...activeRem.map(r => ({ id: 'd' + r.id, from: 'baca', to: (ECO_FLOWS[r.mode] || [['keluarga']])[0][0], mode: r.mode, what: (ECO_FLOWS[r.mode] || [['keluarga', r.label]])[0][1], title: r.label, when: r.due ? fmtDate(r.due) : 'tanpa tenggat' })),
  ]
  const ecoDataPoints = history.length + expenses.length + reminders.length + flows.length
  const openRoom = id => { setEcoRoom(id); requestAnimationFrame(() => scrollTo({ top: 0 })) }
  const roomSamples = sub => SAMPLES.filter(sm => sub.samples.includes(sm.id))
  const roomData = sub => {
    if (sub.id === 'dompet') return expenses.map(e => ({ id: 'e' + e.id, title: e.store, detail: `${fmtDate(e.date)} · ${e.items.length} item`, value: rp(e.total), mode: 'struk' }))
    if (sub.id === 'baca') return history.map(h => ({ id: 'h' + h.id, title: h.title, detail: h.when, value: MODES[h.mode]?.label || '', mode: h.mode }))
    return reminders.filter(r => sub.modes.includes(r.mode)).map(r => ({ id: 'r' + r.id, title: r.label, detail: `${r.detail} · untuk ${pname(r.profile || 'Saya')}${r.done ? ' · selesai' : ''}`, value: r.due ? fmtDate(r.due) : MODES[r.mode]?.label || '', mode: r.mode }))
  }
  /* Ronde 19: wawasan gabungan — mesin aturan membaca data semua sub-projek
     dan menyimpulkan hal yang tidak terlihat dari satu layar saja. */
  const daysLeft = due => due ? Math.ceil((new Date(due + 'T00:00:00') - new Date(new Date().toISOString().slice(0,10) + 'T00:00:00')) / 864e5) : null
  const dueSoon = activeRem.filter(r => r.due).sort((a,b) => a.due.localeCompare(b.due))
  const monthNow = new Date().toISOString().slice(0,7)
  const monthSpent = expenses.filter(e => e.date.startsWith(monthNow)).reduce((a,e)=>a+e.total,0)
  const flowPairs = derivedFlows.reduce((a,f) => { const k = f.from + '→' + f.to; a[k] = (a[k]||0)+1; return a }, {})
  const topPair = Object.entries(flowPairs).sort((a,b)=>b[1]-a[1])[0]
  const ecoInsights = [
    dueSoon[0] && { sub: (ECO_FLOWS[dueSoon[0].mode]||[['keluarga']])[0][0], title: 'Tenggat terdekat lintas ekosistem',
      detail: `${dueSoon[0].label} · ${fmtDate(dueSoon[0].due)} · ${daysLeft(dueSoon[0].due) < 0 ? 'lewat ' + Math.abs(daysLeft(dueSoon[0].due)) + ' hari' : daysLeft(dueSoon[0].due) + ' hari lagi'}` },
    (kewajibanTotal || piutangTotal) && { sub: 'dompet', title: 'Posisi uang gabungan Dompet dan Usaha',
      detail: `Kewajiban ${rp(kewajibanTotal)}, piutang masuk ${rp(piutangTotal)}, selisih bersih ${rp(piutangTotal - kewajibanTotal)}` },
    budget > 0 && { sub: 'dompet', title: 'Anggaran bulan ini',
      detail: `${rp(monthSpent)} dari ${rp(budget)} terpakai (${Math.round(monthSpent / budget * 100)}%)${monthSpent > budget ? ' — sudah melewati anggaran' : ''}` },
    priceFlags.length && { sub: 'dompet', title: 'Harga tidak wajar terdeteksi',
      detail: priceFlags.slice(0,2).map(f => `${f.name} ${rp(f.price)} vs biasanya ${rp(f.med)}`).join('; ') },
    stokChecklist.some(c=>!c.done) && { sub: 'usaha', title: 'Kulakan Usaha berikutnya',
      detail: `${stokChecklist.filter(c=>!c.done).length} item perlu kulakan, ${kulakanEstimate ? 'estimasi ' + rp(kulakanEstimate) + ' dari harga nota Dompet' : 'estimasi belum tersedia karena item tersisa belum pernah ada di nota'}${piutangTotal >= kulakanEstimate && kulakanEstimate ? ' — tertutup piutang yang belum dibayar' : ''}` },
    belanjaChecklist.length && { sub: 'keluarga', title: 'Belanja Keluarga tercetang nota',
      detail: `${belanjaChecklist.filter(c=>c.done).length} dari ${belanjaChecklist.length} item sudah tercetang otomatis oleh nota Dompet` },
    remByModes(['obat']).length > 1 && { sub: 'sehat', title: 'Lebih dari satu obat aktif',
      detail: `${remByModes(['obat']).length} pengingat obat aktif bersamaan — tanyakan apoteker soal pemakaian bersamaan` },
    remByModes(['arsip']).length && { sub: 'warga', title: 'Dokumen penting Warga terpantau',
      detail: remByModes(['arsip']).map(r => `${r.label} (${r.due ? fmtDate(r.due) : 'tanpa tenggat'})`).join('; ') },
    topPair && { sub: topPair[0].split('→')[1], title: 'Jalur aliran terpadat',
      detail: `${ecoById(topPair[0].split('→')[0])?.short || topPair[0].split('→')[0]} → ${ecoById(topPair[0].split('→')[1])?.short || topPair[0].split('→')[1]} sudah ${topPair[1]} kali mengalirkan data` },
  ].filter(Boolean)
  /* Ronde 23: Rencana Prioritas Ekosistem — mesin aksi lintas sub-projek.
     Setiap pengingat aktif dan sinyal turunan (kulakan, anggaran, harga
     tidak wajar, obat bersamaan) diberi skor 0-100 dari tenggat, bobot
     jenis, nilai uang, dan checklist tersisa. Alasan skor ditampilkan
     apa adanya, aksi bisa ditunda sampai besok (tersimpan), diselesaikan
     dari panel, atau dibuka ruang sub-projeknya. */
  const localDate = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  const todayStr = localDate(Date.now())
  const tomorrowStr = localDate(Date.now() + 864e5)
  const MODE_WEIGHT = { obat: 26, surat: 24, arsip: 22, tiket: 22, utang: 20, stok: 18, dokumen: 16, jadwal: 16, makanan: 14, belanja: 12, paket: 12, undangan: 10, pengumuman: 10, meteran: 10 }
  const scoreAction = (mode, due, money, openItems) => {
    const reasons = []
    let score = MODE_WEIGHT[mode] || 10
    reasons.push('jenis ' + (MODES[mode]?.label || mode) + ' +' + score)
    const d = daysLeft(due)
    if (d !== null) {
      const pts = d < 0 ? 42 : d === 0 ? 40 : d <= 3 ? 34 : d <= 7 ? 26 : d <= 30 ? 14 : 5
      score += pts
      reasons.push((d < 0 ? 'lewat ' + Math.abs(d) + ' hari' : d === 0 ? 'jatuh tempo hari ini' : d + ' hari lagi') + ' +' + pts)
    }
    if (money > 0) {
      const pts = money >= 500000 ? 18 : money >= 200000 ? 14 : money >= 100000 ? 10 : money >= 50000 ? 6 : 3
      score += pts
      reasons.push('uang terkait ' + rp(money) + ' +' + pts)
    }
    if (openItems > 0) {
      const pts = Math.min(12, openItems * 3)
      score += pts
      reasons.push(openItems + ' item belum selesai +' + pts)
    }
    return { score: Math.min(100, score), reasons }
  }
  const planActionsAll = [
    ...activeRem.map(r => {
      const openItems = (r.checklist || []).filter(c => !c.done).length
      const money = parseRp(r.detail)
      const { score, reasons } = scoreAction(r.mode, r.due, money, openItems)
      return { id: 'rem-' + r.id, remId: r.id, sub: (ECO_FLOWS[r.mode] || [['keluarga']])[0][0],
        title: r.label, detail: r.detail + ' · untuk ' + pname(r.profile || 'Saya') + (r.due ? ' · ' + fmtDate(r.due) : ''),
        score, reasons, money, due: r.due }
    }),
    ...(stokChecklist.some(c => !c.done) && kulakanEstimate > 0 ? [(() => {
      const openItems = stokChecklist.filter(c => !c.done).length
      const { score, reasons } = scoreAction('stok', null, kulakanEstimate, openItems)
      return { id: 'turunan-kulakan', sub: 'usaha', title: 'Siapkan kulakan Usaha',
        detail: openItems + ' item stok menipis, estimasi ' + rp(kulakanEstimate) + ' dari harga nota Dompet' + (piutangTotal >= kulakanEstimate ? ', tertutup piutang ' + rp(piutangTotal) : ''),
        score, reasons, money: kulakanEstimate, due: null }
    })()] : []),
    ...(budget > 0 && monthSpent >= budget * 0.9 ? [(() => {
      const over = monthSpent > budget
      const { score, reasons } = scoreAction('surat', null, monthSpent, 0)
      return { id: 'turunan-anggaran', sub: 'dompet', title: over ? 'Anggaran bulan ini terlampaui' : 'Anggaran bulan ini hampir habis',
        detail: rp(monthSpent) + ' dari ' + rp(budget) + ' terpakai (' + Math.round(monthSpent / budget * 100) + '%)',
        score: Math.min(100, score + (over ? 12 : 4)), reasons: [...reasons, over ? 'melewati anggaran +12' : 'di atas 90% anggaran +4'],
        money: monthSpent, due: null }
    })()] : []),
    ...(priceFlags.length ? [(() => {
      const f = priceFlags[0]
      const { score, reasons } = scoreAction('belanja', null, f.price, priceFlags.length)
      return { id: 'turunan-harga', sub: 'dompet', title: 'Periksa harga tidak wajar',
        detail: f.name + ' ' + rp(f.price) + ' di ' + f.store + ', biasanya sekitar ' + rp(f.med),
        score, reasons, money: f.price, due: null }
    })()] : []),
    ...(remByModes(['obat']).length > 1 ? [(() => {
      const { score, reasons } = scoreAction('obat', null, 0, remByModes(['obat']).length)
      return { id: 'turunan-obat', sub: 'sehat', title: 'Tanya apoteker soal obat bersamaan',
        detail: remByModes(['obat']).length + ' pengingat obat aktif bersamaan. PlainSight tidak menilai interaksi obat.',
        score, reasons, money: 0, due: null }
    })()] : []),
  ].sort((a, b) => b.score - a.score || String(a.due || '9999').localeCompare(String(b.due || '9999')))
  const snoozedActions = planActionsAll.filter(a => actionSnooze[a.id] && actionSnooze[a.id] > todayStr)
  const planActions = planActionsAll.filter(a => showSnoozed || !(actionSnooze[a.id] && actionSnooze[a.id] > todayStr))
  const planGroups = [
    ['Kerjakan dulu', planActions.filter(a => a.score >= 70)],
    ['Minggu ini', planActions.filter(a => a.score >= 40 && a.score < 70)],
    ['Nanti', planActions.filter(a => a.score < 40)],
  ].filter(([, items]) => items.length)
  const planMoney = planActions.reduce((a, x) => a + (x.money || 0), 0)
  const snoozeAction = a => {
    setActionSnooze(m => ({ ...m, [a.id]: tomorrowStr }))
    toast('Aksi ditunda sampai besok: ' + a.title, { action: { label: 'Urungkan', onClick: () => setActionSnooze(m => { const n = { ...m }; delete n[a.id]; return n }) } })
  }
  const finishAction = a => {
    if (!a.remId) return
    setReminders(rs => rs.map(r => r.id === a.remId ? { ...r, done: true } : r))
    toast.success('Selesai: ' + a.title, { action: { label: 'Urungkan', onClick: () => setReminders(rs => rs.map(r => r.id === a.remId ? { ...r, done: false } : r)) } })
  }
  const ecoSummaryText = sub => `${sub.name}. ${sub.desc} ${ecoMetrics[sub.id].map(([v, l]) => `${l}: ${v}`).join('. ')}. Aliran masuk: ${sub.masuk.join(', ')}. Aliran keluar ke: ${sub.keluar.join(', ')}.`

  return (
    <div className={`app ${big ? 'big' : ''} ${reduceMotion ? 'reduce-motion' : ''} ${highContrast ? 'high-contrast' : ''} theme-${resolvedTheme}`}><a className="skip" href="#isi">Lewati ke isi</a>
      <Toaster theme={resolvedTheme} position="top-center" toastOptions={{ style: { fontSize: 19, padding: '16px 20px', borderRadius: 16 } }} />
      <div className="shell">
      <aside className="sidebar">
        <Logo />
        <p className="side-tag">Foto, dengar,<br />bertindak.</p>
        <nav className="nav" aria-label="Utama" ref={navRef}>
          {navInd && <>
            <span className="nav-indicator ghost" aria-hidden="true"
              style={{ transform: `translate(${navInd.x}px, ${navInd.y}px)`, width: navInd.w, height: navInd.h }} />
            <span className="nav-indicator" aria-hidden="true"
              style={{ transform: `translate(${navInd.x}px, ${navInd.y}px)`, width: navInd.w, height: navInd.h }}>
              <span key={page} className="nav-sheen" />
            </span>
          </>}
          {navItems.map(([id, ic, lb], i) => (
            <button key={id} style={{ '--i': i }} className={page === id ? 'on' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => goPage(id)}>
              <span className="nav-ic">{id==='baca'?<EyeIcon size={27}/>:id==='pengeluaran'?<WalletIcon size={27}/>:id==='pengingat'?<BellIcon size={27}/>:<Icon name={ic} size={26} />}</span>
              <span className="nav-lb">{lb}</span>
              {page === id && <span key={page} className="nav-ripple" aria-hidden="true" />}
              {id==='pengingat'&&reminders.filter(r=>!r.done).length>0&&<span className="navbadge">{reminders.filter(r=>!r.done).length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidefoot">
          <button className="ghost side-search" onClick={() => setPalette(true)}><SearchIcon size={24} />Cari isi catatan<span>⌘K</span></button>
          <span className="badge"><span className="dot" />100% di perangkat ini</span>
          <Tip label="Perbesar semua huruf di aplikasi"><Toggle.Root className="ghost togglebig" pressed={big} onPressedChange={setBig}>Huruf Lebih Besar</Toggle.Root></Tip>
          <p className="side-note">Tanpa akun. Tanpa internet.<br />Dokumen Anda tetap di ponsel ini.</p>
        </div>
      </aside>
      <div className="maincol">
      <header className={`appbar ${headScroll.scrolled ? 'scrolled' : ''}`}>
        <Logo />
        <span key={page} className="head-flash" aria-hidden="true" />
        <span className="head-progress" style={{ width: headScroll.pct + '%' }} aria-hidden="true" />
      </header>
      <div className={`topbar ${headScroll.scrolled ? 'scrolled' : ''}`}>
        <div><p className="topbar-kicker"><span className="head-dot" aria-hidden="true" />PlainSight</p><p className="topbar-title"><span key={page} className="title-swap">{pageTitle}</span></p></div>
        <span key={page} className="head-flash" aria-hidden="true" />
        <span className="head-progress" style={{ width: headScroll.pct + '%' }} aria-hidden="true" />
      </div>
      <main id="isi" key={page} className={`page ${navDir < 0 ? 'dir-prev' : 'dir-next'}`}>
                {ecoRoom && (() => { const sub = ecoById(ecoRoom); const data = roomData(sub)
          const inFlows = derivedFlows.filter(f => f.to === sub.id)
          const outFlows = derivedFlows.filter(f => f.from === sub.id)
          return <>
          <button className="ghost eco-back" onClick={() => setEcoRoom(null)}>← Kembali ke Baca</button>
          <section className="eco-room-hero" style={{ '--c': sub.color }} aria-label={`Ruang ${sub.name}`}>
            <span className="eco-ic big"><Icon name={sub.icon} size={30} /></span>
            <p className="eco-room-kicker">Ruang sub-projek · {sub.forWho}</p>
            <h1>{sub.name}</h1>
            <p className="lead">{sub.desc}</p>
            <div className="eco-metrics room">
              {ecoMetrics[sub.id].map(([v, l]) => <span key={l}><b>{v}</b><small>{l}</small></span>)}
            </div>
            <div className="eco-room-actions">
              <button className="primary" onClick={() => speak(ecoSummaryText(sub))}><Volume2Icon size={26} />Dengarkan Ringkasan {sub.short}</button>
              <button className="ghost" onClick={() => goPage(sub.page)}>Buka Layar Utama {sub.short}</button>
            </div>
          </section>

          <section className="card rise" aria-label={`Tugas ${sub.name}`}>
            <h2>Yang dikerjakan {sub.short}</h2>
            <ul className="eco-tasks">{sub.tugas.map(t => <li key={t}><Icon name="check" size={20} />{t}</li>)}</ul>
            <h3>Scan untuk {sub.short}</h3>
            <div className="chips examples">
              {roomSamples(sub).map(sm => (
                <button key={sm.id} className="chip" style={{ '--c': MODES[sm.mode].color, '--soft': MODES[sm.mode].soft }}
                  onClick={() => { setEcoRoom(null); goPage('baca'); setTimeout(() => pickSample(sm), 80) }}>
                  <Icon name={MODES[sm.mode].icon} size={22} />{sm.chip}
                </button>
              ))}
            </div>
          </section>

          <section className="card rise" aria-label={`Aliran data ${sub.name}`}>
            <h2>Aliran data {sub.short}</h2>
            <div className="eco-io">
              <div><h3>Masuk dari</h3>{sub.masuk.map(x => <span className="io-chip" key={x}>{x}</span>)}</div>
              <span className="io-arrow" aria-hidden="true">→</span>
              <div><h3>Keluar ke</h3>{sub.keluar.map(x => <span className="io-chip out" key={x}>{x}</span>)}</div>
            </div>
            {inFlows.length === 0 && outFlows.length === 0 && <p className="note">Belum ada aliran tercatat untuk {sub.short}. Scan contoh di atas, alirannya langsung tercatat di sini.</p>}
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

          <section className="card rise" aria-label={`Data ${sub.name}`}>
            <h2>Data {sub.short} di perangkat ini</h2>
            {data.length === 0 && <p className="note">Belum ada data {sub.short}. Scan contoh di atas; hasilnya masuk ke sini dan mengalir ke sub-projek lain.</p>}
            {data.slice(0, 8).map(d => (
              <div className="field" key={d.id}>
                <span className="fk">{d.title}<small className="eco-data-detail">{d.detail}</small></span>
                <span className="fv">{d.value}</span>
              </div>
            ))}
          </section>

          <section className="eco-connected" aria-label="Sub-projek terhubung">
            <h2>Terhubung dengan</h2>
            <div className="eco-grid">
              {ECOSYSTEM.filter(x => x.id !== sub.id).map((x, i) => (
                <motion.button key={x.id} className="eco-card" style={{ '--c': x.color, '--i': i }} onClick={() => openRoom(x.id)} variants={itemVariants} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }} transition={{ delay: i * 0.06 }}>
                  <span className="eco-ic"><Icon name={x.icon} size={22} /></span>
                  <strong>{x.name}</strong>
                  <span className="eco-desc">{x.desc}</span>
                  <span className="eco-live"><span className="dot" />{ecoLive[x.id]}</span>
                </motion.button>
              ))}
            </div>
          </section>
          </> })()}

        {!ecoRoom && page === 'baca' && <>
          <section className="hero">
            <div className="hero-sun" aria-hidden="true" />
            <p className="hero-kicker">{greetIcon==='sun'?<SunIcon size={26}/>:<MoonIcon size={26}/>} {greetText}, mau baca apa hari ini?</p>
            <h1>Foto. Dengar.<br />Beres.</h1>
            <p className="lead">Scan label, nota, surat, STNK, paket, undangan, tiket, daftar belanja, meteran, buku utang, atau jadwal. PlainSight mendeteksi, membacakan, dan mencatat tindak lanjutnya sendiri, untuk siapa pun yang malas mengetik ulang.</p>
            <button className="hero-cta" onClick={() => dz.open()}><CameraIcon size={34} />Scan Sekarang</button>
            <div className="profiles" role="group" aria-label="Untuk siapa bacaan ini">
              <span>Untuk:</span>{['Saya','Ibu','Ayah','Anak'].map(pr=><button key={pr} className={profile===pr?'on':''} aria-pressed={profile===pr} onClick={()=>setProfile(pr)}>{pname(pr)}</button>)}
            </div>
            <p className="trust"><Icon name="check" size={24}/> Di perangkat ini · tanpa akun · huruf besar</p>
            <div className="hero-receipt" aria-hidden="true">
              <span className="receipt-head">PLAINSIGHT · BUKTI BACA</span>
              <span className="receipt-row"><i>Jenis dokumen</i><b>terdeteksi</b></span>
              <span className="receipt-row"><i>Dibacakan</i><b>otomatis</b></span>
              <span className="receipt-row"><i>Tindak lanjut</i><b>tercatat</b></span>
              <span className="receipt-barcode" />
              <span className="receipt-stamp">LOKAL</span>
            </div>
          </section>
          <ol className="autoflow" aria-label="Alur otomatis PlainSight">
            <li><span>1</span><strong>Deteksi</strong><small>jenis dokumen</small></li>
            <li><span>2</span><strong>Bacakan</strong><small>suara jelas</small></li>
            <li><span>3</span><strong>Catat</strong><small>otomatis</small></li>
          </ol>
          {(expenses.length > 0 || reminders.some(r => !r.done)) && (
            <section className="glance rise" aria-label="Ringkasan otomatis">
              <div><strong>{rp(expenses.reduce((a,e)=>a+e.total,0))}</strong><span>total pengeluaran tercatat otomatis</span></div>
              <div><strong>{reminders.filter(r=>!r.done).length}</strong><span>pengingat belum selesai</span></div>
              <button className="fix" onClick={() => {
                const today = new Date().toISOString().slice(0,10)
                const due = reminders.filter(r=>!r.done && r.due && r.due <= today)
                const spent = expenses.filter(e=>e.date===today).reduce((a,e)=>a+e.total,0)
                speak(`Hari ini. ${due.length ? due.length+' pengingat jatuh tempo atau lewat: '+due.map(r=>r.label).join(', ')+'.' : 'Tidak ada pengingat jatuh tempo hari ini.'} Pengeluaran tercatat hari ini ${spent} rupiah. Total semua pengeluaran ${expenses.reduce((a,e)=>a+e.total,0)} rupiah, dan ada ${reminders.filter(r=>!r.done).length} pengingat belum selesai.`)
              }}><Volume2Icon size={26} />Dengarkan Hari Ini</button>
            </section>
          )}
          <div id="stage-box" className="stage" {...dz.getRootProps()}>
            <input {...dz.getInputProps()} aria-label="Pilih foto label atau dokumen" />
            <BorderTrail /><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
            {photo ? <img className="preview" src={photo} alt="Foto yang Anda pilih" />
              : sample ? <div className={`labelcard ${sample.id==='buram'?'blurry':''}`} role="img" aria-label={sample.title}>{sample.label.map((l, i) => <p key={i} className={i === 0 ? 'lab-head' : ''}>{l}</p>)}<span className="demo-tag">Contoh fiktif</span></div>
              : <div className="empty"><span className="empty-icon"><ScanTextIcon size={64} /></span><p>Letakkan foto di sini, atau tekan Scan Sekarang di atas.</p></div>}
            {stage >= 1 && stage <= 3 && <span className="scanline" aria-hidden="true" />}
          </div>

          <h2 className="section-title small">Ketuk contoh, langsung dibaca</h2>
          <div className="chips examples" aria-label="Contoh siap coba, ketuk langsung dibaca otomatis">
            {SAMPLES.map(s => <button key={s.id} className={`chip ${sample?.id === s.id ? 'on' : ''}`} style={{ '--c': MODES[s.mode].color, '--soft': MODES[s.mode].soft }} onClick={() => pickSample(s)}><Icon name={MODES[s.mode].icon} size={24} />{s.chip}</button>)}
          </div>

          {(sample || photo) && stage === 0 && (
            <section className="card rise">
              {detected && <p className="mode-line">Terdeteksi otomatis: <strong>{MODES[detected.mode].label}</strong> · keyakinan {detected.confidence}%{detected.source==='contoh' ? ' (dari contoh demo)' : ''}. Salah deteksi? Ganti di bawah.</p>}
              <Drawer.Root>
                <Drawer.Trigger asChild>
                  <button className="modebtn" style={{ '--c': m.color, '--soft': m.soft }}><Icon name={m.icon} />{m.label}<span>Ini bukan {m.label}? Ganti</span></button>
                </Drawer.Trigger>
                <Drawer.Portal><Drawer.Overlay className="overlay" />
                  <Drawer.Content className="drawer" aria-label="Pilih jenis bacaan">
                    <Drawer.Title className="drawer-title">Deteksi kami salah?</Drawer.Title><Drawer.Description className="note">Koreksi hanya bila hasil deteksi otomatis tidak cocok dengan foto Anda.</Drawer.Description>
                    {Object.entries(MODES).map(([id, mm]) => (
                      <Drawer.Close asChild key={id}>
                        <button className="modeopt" style={{ '--c': mm.color, '--soft': mm.soft }} onClick={() => { setMode(id); setDetected(d => ({ mode: id, confidence: d?.confidence ?? 0, source: 'koreksi Anda' })) }}><Icon name={mm.icon} size={34} />{mm.label}</button>
                      </Drawer.Close>
                    ))}
                  </Drawer.Content>
                </Drawer.Portal>
              </Drawer.Root>
              {photo && photoQ && <div className={`quality ${(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'bad':'good'}`} role="status">
                <strong>{(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'Foto mungkin sulit dibaca':'Foto terlihat cukup jelas'}</strong>
                <span>{photoQ.dark?'Terlalu gelap — pindah ke cahaya lebih terang. ':''}{photoQ.brightOut?'Terlalu silau — miringkan sedikit dari lampu. ':''}{photoQ.blurry?'Kurang tajam — pegang ponsel lebih stabil dan dekatkan. ':''}{!(photoQ.dark||photoQ.blurry||photoQ.brightOut)?'Cahaya dan ketajaman cukup untuk dicoba.':''}</span>
                <small>Cek di perangkat ini: terang {photoQ.bright}/255 · ketajaman {photoQ.sharp}</small></div>}
              <button className="primary" onClick={() => startRead()}><Icon name="ear" />Baca Otomatis Sekarang</button>
              {photo && !sample && <p className="note">Deteksi jenis dan pembacaan foto asli dijalankan model VisionPsy2 lokal. Di demo publik ini model belum terhubung, jadi deteksi foto asli menunggu model lokal; contoh di atas menunjukkan alur deteksi otomatisnya. Foto tidak dikirim ke mana pun.</p>}
            </section>
          )}

          {stage >= 1 && stage <= 3 && (
            <section className="card" aria-live="polite" role="status" aria-label="Sedang membaca">
              {stages.map((s, i) => <p key={s} className={`step ${stage > i ? 'lit' : ''}`}><span className="stepdot" />{s}{stage === i + 1 ? '…' : ''}</p>)}
              <button className="ghost wide" onClick={() => { clearInterval(timer.current); setStage(0) }}>Batalkan</button>
            </section>
          )}

          {stage === 4 && photo && !sample && (
            <section className="card result rise" style={{'--c':m.color}} aria-live="polite">
              <h2 tabIndex={-1} ref={el=>el&&el.focus({preventScroll:true})}>Foto siap, model lokal belum terhubung</h2>
              <p className="body">Di demo publik ini VisionPsy2 belum berjalan, jadi foto Anda <strong>tidak</strong> dikirim ke mana pun dan tidak ada hasil karangan. Pipeline lokal di repo membaca foto ini di perangkat pada jendela build 11–17 Januari 2027.</p>
              <p className="body">Untuk melihat alur deteksi otomatis lengkap sekarang, coba contoh di atas. Atau ambil foto ulang yang lebih terang dan tajam.</p>
              <button className="primary" onClick={()=>pickSample(SAMPLES[4])}><Icon name="eye"/>Lihat Contoh Deteksi Struk</button>
              <button className="ghost wide" onClick={()=>dz.open()}><Icon name="camera" size={24}/>Ambil Foto Ulang</button>
            </section>)}
          {stage === 4 && sample && (
            <div aria-live="polite">
              <section className="card result rise" style={{ '--c': m.color }}>
                {detected && <p className="detect-banner">Terdeteksi: <strong>{MODES[detected.mode].label}</strong> · keyakinan {detected.confidence}%</p>}
                <h2 tabIndex={-1} ref={el=>el&&stage===4&&el.focus({preventScroll:true})}>Penjelasan sederhana</h2>
                <p className="explain">{sample.explanation}</p>
                <button className="primary" onClick={() => speak(sample.explanation)}>
                  <Volume2Icon size={30} />{speaking ? 'Berhenti' : 'Dengarkan Penjelasan'}
                  {speaking && <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>}
                </button>
                <button className="ghost wide" onClick={async()=>{try{await navigator.clipboard.writeText(sample.explanation);toast.success('Penjelasan disalin.')}catch{toast.error('Tidak bisa menyalin di perangkat ini.')}}}>Salin Penjelasan</button>
              </section>

              <section className="card auto-card rise" style={{ animationDelay: '180ms' }} aria-live="polite">
                <h2>{sample.mode === 'obat' && !autoResult ? 'Satu pemeriksaan keamanan' : 'Sudah dibereskan otomatis'}</h2>
                {sample.mode === 'obat' && (<>
                  {!autoResult && <p className="body">Pengingat obat belum dibuat. Periksa dosis pada kemasan asli, lalu centang. Sesudah itu pengingat dibuat otomatis, tanpa tombol simpan.</p>}
                  <label className="confirm">
                    <input type="checkbox" checked={confirmDose} disabled={!!autoResult} onChange={e => setConfirmDose(e.target.checked)} />
                    Saya sudah memeriksa dosis tertulis pada kemasan asli.
                  </label>
                </>)}
                {autoResult && autoResult.status !== 'undone' && (
                  <div className="auto-proof"><AutoReward />
                    <span className="auto-check" aria-hidden="true"><Icon name="check" size={38} /></span>
                    <div className="grow">
                      <strong>{autoResult.title}</strong>
                      <p>{autoResult.detail}</p>
                      <small>Tercatat di perangkat ini. Anda tidak perlu menekan simpan atau menulis ulang.</small>
                    </div>
                  </div>
                )}
                {autoResult?.status === 'undone' && (
                  <div className="auto-proof undone">
                    <span className="auto-check" aria-hidden="true"><Icon name="warn" size={34} /></span>
                    <div className="grow"><strong>Catatan otomatis sudah diurungkan</strong><p>{autoResult.detail}</p></div>
                  </div>
                )}
                {autoResult && autoResult.status !== 'undone' && (
                  <div className="auto-actions">
                    <button className="primary" onClick={() => goPage(autoResult.kind === 'expense' ? 'pengeluaran' : 'pengingat')}>
                      <Icon name={autoResult.kind === 'expense' ? 'wallet' : 'bell'} />
                      {autoResult.kind === 'expense' ? 'Lihat Catatan Pengeluaran' : 'Lihat Pengingat'}
                    </button>
                    <button className="ghost wide" onClick={() => dz.open()}><CameraIcon size={26} />Scan Dokumen Lain</button>
                    <button className="ghost wide" onClick={() => undoAuto(autoResult)}>Urungkan Catatan Otomatis</button>
                  </div>
                )}
                {autoResult?.status === 'undone' && (
                  <button className="ghost wide" onClick={restoreAuto}>Pulihkan Catatan Otomatis</button>
                )}
                {sample.mode === 'obat' && <p className="note">PlainSight hanya membaca label. Untuk keputusan medis, tanya dokter atau apoteker.</p>}
              </section>

              <section className="card rise" style={{ animationDelay: '60ms' }}>
                <h2>Data penting</h2>
                {fields.map((f, i) => (
                  <div className="field" key={f.k}>
                    <span className="fk">{f.k}{corrected[i] && <em className="fixed">Sudah Anda perbaiki</em>}</span>
                    {f.v == null
                      ? <span className="fv missing">Tidak terbaca — periksa foto</span>
                      : <span className="fv">{f.amount ? <>Rp<NumberFlow value={f.amount} locales="id-ID" /></> : f.v}</span>}
                    <button className="fix" aria-label={`Perbaiki ${f.k}`} onClick={() => { setEditIdx(i); setEditVal(f.v ?? '') }}><Icon name="pencil" size={24} />Perbaiki</button>
                  </div>
                ))}
              </section>

              <section className="warnbox rise" style={{ animationDelay: '120ms' }} role="alert">
                <Icon name="warn" size={34} /><p>{sample.warning}</p>
              </section>

              <details className="card raw rise" style={{ animationDelay: '240ms' }}>
                <summary>Jawaban asli model</summary>
                <p className="note">Contoh fiktif untuk demo alur. Pada pipeline lokal, jawaban VisionPsy2 tampil apa adanya di sini, berdampingan hasil akhir.</p>
                <code>{sample.raw}</code>
              </details>
            </div>
          )}
          <section className="ecosystem" aria-label="Ekosistem PlainSight">
            <div className="eco-head">
              <h2>Ekosistem PlainSight</h2>
              <p>Enam sub-projek, satu data bersama. Sekali scan di Baca, hasilnya mengalir sendiri ke Dompet, Sehat, Keluarga, Usaha, dan Warga — lalu hasil tiap sub-projek memicu sub-projek berikutnya. Ketuk kartu sub-projek untuk masuk ruangnya.</p>
            </div>
            <div className="eco-summary" role="group" aria-label="Ringkasan ekosistem">
              <div><strong>6</strong><span>sub-projek terhubung</span></div>
              <div><strong>{derivedFlows.length}</strong><span>aliran data tercatat</span></div>
              <div><strong>{ecoDataPoints}</strong><span>data bersama di perangkat</span></div>
              <div><strong>{activeRem.length}</strong><span>perlu perhatian</span></div>
            </div>
            <div className="eco-plan" aria-label="Rencana prioritas ekosistem">
              <div className="eco-plan-head">
                <div>
                  <h3>Rencana Prioritas Ekosistem</h3>
                  <p>Mesin aksi lintas sub-projek: semua pengingat dan sinyal Dompet, Sehat, Keluarga, Usaha, dan Warga diurutkan dari yang paling mendesak. Skor dan alasannya terbuka, bukan kotak hitam.</p>
                </div>
                {planActions.length > 0 && <button className="fix" onClick={() => speak('Rencana prioritas ekosistem. ' + planActions.slice(0, 5).map((a, i) => 'Nomor ' + (i + 1) + ', skor ' + a.score + ': ' + a.title + '. ' + a.detail).join('. '))}><Volume2Icon size={22} />Dengarkan Rencana</button>}
              </div>
              {planActionsAll.length === 0 && <p className="note">Belum ada aksi. Scan dokumen apa pun, lalu tindak lanjutnya masuk rencana ini otomatis terurut prioritas.</p>}
              {planActionsAll.length > 0 && <>
                <div className="eco-plan-sum" role="group" aria-label="Ringkasan rencana">
                  <span>{planActions.length} aksi tampil</span>
                  <span>skor tertinggi {planActions[0]?.score ?? 0}</span>
                  <span>uang terkait {rp(planMoney)}</span>
                  {snoozedActions.length > 0 && <span>{snoozedActions.length} ditunda sampai besok</span>}
                </div>
                {planGroups.map(([group, items]) => (
                  <div key={group}>
                    <p className="eco-plan-group">{group} · {items.length} aksi</p>
                    {items.map((a, i) => (
                      <article key={a.id} className="eco-action" style={{ '--c': ecoById(a.sub)?.color, '--i': i }} aria-label={`Aksi prioritas skor ${a.score}: ${a.title}`}>
                        <span className="eco-score" aria-hidden="true"><b>{a.score}</b><small>skor</small></span>
                        <div className="eco-action-main">
                          <strong>{a.title}</strong>
                          <p>{a.detail}</p>
                          <span className="eco-reasons" aria-label="Alasan skor">{a.reasons.map(r => <em key={r}>{r}</em>)}</span>
                          <span className="eco-action-btns">
                            <button className="go" onClick={() => openRoom(a.sub)}>Buka Ruang {ecoById(a.sub)?.short}</button>
                            {a.remId && <button onClick={() => finishAction(a)}>Selesai</button>}
                            {actionSnooze[a.id] && actionSnooze[a.id] > todayStr
                              ? <button onClick={() => setActionSnooze(m => { const n = { ...m }; delete n[a.id]; return n })}>Batalkan Tunda</button>
                              : <button onClick={() => snoozeAction(a)}>Tunda Besok</button>}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                ))}
                {snoozedActions.length > 0 && <button className="ghost wide" onClick={() => setShowSnoozed(v => !v)}>{showSnoozed ? 'Sembunyikan yang Ditunda' : `Tampilkan yang Ditunda (${snoozedActions.length})`}</button>}
              </>}
            </div>
            <div className="eco-grid">
              {ECOSYSTEM.map((sub, i) => (
                <motion.article key={sub.id} className="eco-card" style={{ '--c': sub.color, '--i': i }} variants={itemVariants} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }} transition={{ delay: i * 0.06 }}>
                  <span className="eco-ic"><Icon name={sub.icon} size={22} /></span>
                  <strong>{sub.name}</strong>
                  <small className="eco-who">{sub.forWho}</small>
                  <span className="eco-desc">{sub.desc}</span>
                  <span className="eco-metrics">
                    {ecoMetrics[sub.id].map(([v, l]) => <span key={l}><b>{v}</b><small>{l}</small></span>)}
                  </span>
                  <span className="eco-links" aria-label={`Terhubung ke ${sub.keluar.join(', ')}`}>
                    {sub.keluar.map(k => <em key={k}>→ {k}</em>)}
                  </span>
                  <span className="eco-live"><span className="dot" />{ecoLive[sub.id]}</span>
                  <button className="eco-enter" onClick={() => openRoom(sub.id)}>Masuk Ruang {sub.short}</button>
                </motion.article>
              ))}
            </div>
            <div className="eco-insights" aria-label="Wawasan gabungan ekosistem">
              <div className="eco-insights-head">
                <h3>Wawasan gabungan</h3>
                {ecoInsights.length > 0 && <button className="fix" onClick={() => speak('Wawasan gabungan ekosistem PlainSight. ' + ecoInsights.map(i => i.title + ': ' + i.detail).join('. '))}><Volume2Icon size={22} />Dengarkan Wawasan</button>}
              </div>
              {ecoInsights.length === 0 && <p className="note">Belum ada wawasan. Scan beberapa dokumen dari sub-projek berbeda, lalu kesimpulan gabungannya muncul di sini.</p>}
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
            <div className="eco-feed" aria-label="Aliran data terbaru antar sub-projek">
              <h3>Aliran data terbaru</h3>
              <div className="eco-filter" role="group" aria-label="Saring aliran per sub-projek">
                <button className={ecoFilter === 'semua' ? 'on' : ''} aria-pressed={ecoFilter === 'semua'} onClick={() => setEcoFilter('semua')}>Semua</button>
                {ECOSYSTEM.map(sub => (
                  <button key={sub.id} className={ecoFilter === sub.id ? 'on' : ''} aria-pressed={ecoFilter === sub.id}
                    style={{ '--c': sub.color }} onClick={() => setEcoFilter(sub.id)}>{sub.short}</button>
                ))}
              </div>
              {derivedFlows.length === 0 && <p className="note">Belum ada aliran. Scan satu dokumen, lalu lihat hasilnya mengalir ke sub-projek lain di sini.</p>}
              {derivedFlows.filter(f => ecoFilter === 'semua' || f.from === ecoFilter || f.to === ecoFilter).slice(0, 6).map(f => (
                <button key={f.id} className="eco-flow" onClick={() => openRoom(f.to)}>
                  <span className="flow-route">
                    <b style={{ '--c': ecoById(f.from)?.color }}>{ecoById(f.from)?.short || f.from}</b>
                    <span className="flow-arrow" aria-hidden="true">→</span>
                    <b style={{ '--c': ecoById(f.to)?.color }}>{ecoById(f.to)?.short || f.to}</b>
                  </span>
                  <span className="flow-what">{f.what}</span>
                  <small>{MODES[f.mode]?.label || f.mode} · {f.when}{f.depth === 2 ? ' · aliran berantai' : ''}</small>
                </button>
              ))}
            </div>
          </section>
        </>}

        {page === 'pengeluaran' && <>
          <h1>Catatan pengeluaran</h1>
          <button className="search-entry" onClick={() => setPalette(true)}><SearchIcon size={26} /><span><strong>Cari isi semua catatan</strong><small>Pengeluaran, buku utang, jadwal, pengingat, riwayat</small></span></button>
                    <p className="lead">Otomatis dari nota yang selesai di-scan. Anda tidak perlu menulis item, harga, atau menekan simpan. Tersimpan hanya di perangkat ini dan bisa diekspor jadi CSV.</p>
          {!expenses.length && (
            <section className="card auto-empty rise">
              <span className="auto-check" aria-hidden="true"><Icon name="receipt" size={38} /></span>
              <div className="grow">
                <h2>Belum ada nota tercatat</h2>
                <p className="body">Scan nota belanja sekali. Begitu selesai dibaca, item dan totalnya langsung masuk ke sini.</p>
                <button className="primary" onClick={() => goPage('baca')}><CameraIcon size={30} />Scan Nota Sekarang</button>
              </div>
            </section>
          )}
          {!!expenses.length && <>
            <section className="expense-hero rise">
              <div><span>Total tercatat</span><strong>{rp(expenses.reduce((a,e)=>a+e.total,0))}</strong>
              <small>{expenses.filter(e=>e.source==='scan-otomatis').length} nota masuk otomatis dari scan</small></div>
              <button className="hero-cta expense-scan" onClick={() => goPage('baca')}><CameraIcon size={30} />Scan Nota</button>
            </section>
            <details className="card analytics">
              <summary>Grafik, anggaran, dan pencarian</summary>
              <div className="analytics-body">
              {(()=>{const w=weekTotal(0,7), prev=weekTotal(7,14); const diff=prev?Math.round((w-prev)/prev*100):null
                return <p className="insight">7 hari terakhir {rp(w)}{diff!==null?` (${diff>=0?'naik':'turun'} ${Math.abs(diff)}% dari minggu sebelumnya)`:''}. <button className="fix" onClick={()=>speak(`Pengeluaran tujuh hari terakhir ${w} rupiah${diff!==null?`, ${diff>=0?'naik':'turun'} ${Math.abs(diff)} persen dari minggu sebelumnya`:''}.`)}>Dengarkan ringkasan mingguan</button></p>})()}
              {priceFlags.map((f,i)=><p className="priceflag" key={i} role="alert">Harga tidak biasa: {f.name} {rp(f.price)} di {f.store}, biasanya sekitar {rp(f.med)}. Periksa nota asli.</p>)}
              {(()=>{const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0];const days=Object.keys(byDay).length||1;
                return <p className="insight">Pengeluaran terbesar: <strong>{top?top[0]:'-'}</strong> {top?rp(top[1]):''}. Rata-rata per hari tercatat {rp(Math.round(Object.values(byDay).reduce((a,b)=>a+b,0)/days))}.</p>})()}
              <label className="budget">Anggaran belanja sebulan (Rp)
                <input type="number" inputMode="numeric" min="0" step="50000" value={budget||''} placeholder="mis. 1500000"
                  onChange={e=>setBudget(Math.max(0,Number(e.target.value)||0))} aria-label="Anggaran belanja sebulan dalam rupiah" />
              </label>
              {budget>0&&(()=>{const latestMonth=Object.keys(byMonth).sort().reverse()[0];const total=byMonth[latestMonth]||0;const pct=Math.min(100,Math.round(total/budget*100));
                return <div className="budgetbar" role="img" aria-label={`Terpakai ${pct} persen dari anggaran`}>
                  <span className="bar-track"><span className={`bar ${pct>=90?'over':''}`} style={{width:pct+'%'}}/></span>
                  <p className="note">Terpakai {rp(total)} dari {rp(budget)} ({pct}%). {total>budget?'Sudah melewati anggaran.':'Sisa '+rp(budget-total)+'.'}</p></div>})()}
              <h3>Per kategori</h3>
              <div className="chart" role="img" aria-label={'Grafik pengeluaran per kategori: '+Object.entries(byCat).map(([k,v])=>k+' '+rp(v)).join(', ')}>
                {Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>(
                  <div className="bar-row" key={k}><span className="bar-label">{k}</span>
                    <span className="bar-track"><span className="bar" style={{width:Math.max(4,Math.round(v/catMax*100))+'%'}}/></span>
                    <strong>{rp(v)}</strong></div>))}
              </div>
              <h3>Per hari</h3>
              <div className="chart" role="img" aria-label={'Grafik pengeluaran per hari: '+Object.entries(byDay).map(([k,v])=>fmtDate(k)+' '+rp(v)).join(', ')}>
                {Object.entries(byDay).sort().slice(-7).map(([k,v])=>(
                  <div className="bar-row" key={k}><span className="bar-label">{new Date(k+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</span>
                    <span className="bar-track"><span className="bar day" style={{width:Math.max(4,Math.round(v/dayMax*100))+'%'}}/></span>
                    <strong>{rp(v)}</strong></div>))}
              </div>
              <div className="chips" aria-label="Saring kategori">
                {['Semua',...CATEGORIES.filter(c=>byCat[c])].map(c=>(
                  <button key={c} className={`chip ${catFilter===c?'on':''}`} style={{'--c':'#7C4A32','--soft':'#F4ECE4'}} aria-pressed={catFilter===c} onClick={()=>setCatFilter(c)}>{c}</button>))}
              </div>
              <input className="search" type="search" placeholder="Cari toko atau item…" aria-label="Cari catatan pengeluaran" value={expQuery} onChange={e=>setExpQuery(e.target.value)} />
              <p className="note">Menampilkan {shownExpenses.length} dari {expenses.length} catatan, total tampil {rp(shownExpenses.reduce((a,e)=>a+e.total,0))}.</p>
              {Object.entries(byMonth).sort().reverse().map(([k, v]) => (
                <div className="field" key={k}><span className="fk">Total {monthName(k)}</span><span className="fv">Rp<NumberFlow value={v} locales="id-ID" /></span></div>
              ))}
              {Object.entries(byDay).sort().reverse().map(([k, v]) => (
                <div className="field" key={k}><span className="fk">{fmtDate(k)}</span><span className="fv">{rp(v)}</span></div>
              ))}
              <button className="primary" onClick={exportCsv}><Icon name="download" />Unduh CSV Pengeluaran</button>
              </div>
            </details>
            {shownExpenses.map(e => (
              <article id={`expense-${e.id}`} className={`card rise ${highlight?.kind==='expense'&&highlight.id===e.id?'found':''}`} key={e.id}>
                <div className="row">
                  <span className="modeicon" style={{ '--c': MODES.struk.color, '--soft': MODES.struk.soft }}><Icon name="receipt" /></span>
                  <div className="grow"><strong>{e.store}</strong><p className="note">{fmtDate(e.date)}</p><span className={`source-badge ${e.source==='scan-otomatis'?'auto':''}`}>{e.source==='scan-otomatis'?'Otomatis dari scan':'Cadangan manual'}</span></div>
                  <strong className="fv">{rp(e.total)}</strong>
                </div>
                {e.items.map((it, i) => (
                  <div className="field" key={i}><span className="fk">{it.name}</span><span className="fv" style={{ fontSize: 24 }}>{rp(it.price)}</span>
                    <details className="catfix"><summary>Kategori otomatis: {it.category||classify(it.name)} · ubah bila salah</summary>
                      <select value={it.category||classify(it.name)} onChange={ev=>setItemCat(e.id,i,ev.target.value)} aria-label={`Kategori ${it.name}`}>
                        {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                      </select></details></div>
                ))}
                <button className="ghost wide" onClick={() => { const old=expenses; setExpenses(expenses.filter(x=>x.id!==e.id)); toast('Catatan nota dihapus.',{action:{label:'Urungkan',onClick:()=>setExpenses(old)}}) }}>Hapus Catatan Ini</button>
              </article>
            ))}
          </>}
          <details className="card manual-fallback">
            <summary>Tidak ada nota? Catat manual sebagai cadangan</summary>
            <p className="note">Jalur utama tetap scan nota. Form kecil ini hanya untuk pembelian tanpa nota.</p>
            <div className="manualgrid">
              <label>Nama item<input className="search" value={manual.name} onChange={e=>setManual({...manual,name:e.target.value})} placeholder="mis. Beras 5 kg" /></label>
              <label>Harga (Rp)<input className="search" type="number" inputMode="numeric" min="0" value={manual.price} onChange={e=>setManual({...manual,price:e.target.value})} placeholder="mis. 72500" /></label>
              <label>Toko / sumber<input className="search" value={manual.store} onChange={e=>setManual({...manual,store:e.target.value})} /></label>
            </div>
            <button className="ghost wide" onClick={()=>{
              const price=Math.max(0,Number(manual.price)||0)
              if(!manual.name.trim()||!price){toast.error('Isi nama item dan harga dulu.');return}
              const today=new Date().toISOString().slice(0,10)
              setExpenses(x=>[withCats({id:Date.now(),date:today,store:manual.store.trim()||'Catatan manual',total:price,source:'manual-cadangan',items:[{name:manual.name.trim(),price}]}),...x])
              setManual({name:'',price:'',store:'Catatan manual'});toast.success('Pengeluaran cadangan tersimpan lokal.')
            }}><Icon name="wallet" size={24}/>Simpan Cadangan Manual</button>
          </details>
        </>}

        {page === 'riwayat' && <>
          <h1>Riwayat bacaan</h1>
          <button className="search-entry" onClick={() => setPalette(true)}><SearchIcon size={26} /><span><strong>Cari isi semua catatan</strong><small>Pengeluaran, buku utang, jadwal, pengingat, riwayat</small></span></button>
                    <p className="lead">Setiap bacaan selesai langsung masuk riwayat otomatis. Tersimpan hanya di perangkat ini.</p>
          <input className="search" type="search" placeholder="Cari bacaan…" aria-label="Cari riwayat" value={query} onChange={e => setQuery(e.target.value)} />
          {history.filter(h => h.title.toLowerCase().includes(query.toLowerCase())).map(h => (
            <article id={`history-${h.id}`} className="card row" key={h.id}>
              <span className="modeicon" style={{ '--c': MODES[h.mode].color, '--soft': MODES[h.mode].soft }}><Icon name={MODES[h.mode].icon} /></span>
              <div className="grow"><strong>{h.title}</strong><p className="note">{h.when}</p></div>
              <button className="fix" onClick={()=>{const sm=SAMPLES.find(x=>x.mode===h.mode);goPage('baca');if(sm)setTimeout(()=>pickSample(sm),50)}}><Icon name="eye" size={24}/>Buka lagi</button>
            </article>
          ))}
          {!history.length && <p className="lead">Belum ada bacaan. Coba contoh di halaman Baca.</p>}
          {!!history.length && !history.some(h => h.title.toLowerCase().includes(query.toLowerCase())) && <p className="lead">Tidak ada bacaan yang cocok dengan “{query}”.</p>}
          {!!history.length && <button className="ghost wide" onClick={() => { if (confirm('Hapus semua riwayat?')) setHistory([]) }}>Hapus Semua Riwayat</button>}
        </>}

        {page === 'pengingat' && <>
          <h1>Pengingat dan checklist</h1>
          <button className="search-entry" onClick={() => setPalette(true)}><SearchIcon size={26} /><span><strong>Cari isi semua catatan</strong><small>Pengeluaran, buku utang, jadwal, pengingat, riwayat</small></span></button>
                    <p className="lead">Dibuat otomatis dari dokumen yang selesai di-scan. Tersimpan lokal, tanpa tombol simpan.</p>
          {!!reminders.filter(r=>!r.done).length && <section className="card result rise" style={{'--c':'#7C4A32'}}><h2>Perlu perhatian</h2>
            <p className="insight reminder-insight">{reminders.filter(r=>!r.done).length} pengingat belum selesai dari semua dokumen Anda.</p>
            {reminders.filter(r=>r.mode==='obat'&&!r.done).length>1 && <p className="priceflag" role="alert">Ada {reminders.filter(r=>r.mode==='obat'&&!r.done).length} pengingat obat aktif. Tanyakan ke apoteker apakah obat-obat ini aman diminum bersamaan — PlainSight tidak menilai interaksi obat.</p>}
            <button className="primary" onClick={()=>speak('Pengingat yang belum selesai: '+reminders.filter(r=>!r.done).map(r=>r.label+'. '+r.detail).join('. '))}><Volume2Icon size={28}/>Dengarkan Semua Pengingat</button></section>}
          {new Set(reminders.map(r=>r.profile||'Saya')).size > 1 && <div className="chips" aria-label="Saring anggota keluarga">{['Semua','Saya','Ibu','Ayah','Anak'].map(pr=><button key={pr} className={`chip ${profileFilter===pr?'on':''}`} style={{'--c':'#0B6B5E','--soft':'#E2F0EB'}} aria-pressed={profileFilter===pr} onClick={()=>setProfileFilter(pr)}>{pr}</button>)}</div>}
          {reminders.filter(r=>profileFilter==='Semua'||(r.profile||'Saya')===profileFilter).slice().sort((a,b)=>(a.done-b.done)||String(a.due||'9999').localeCompare(String(b.due||'9999'))).map(r => (
            <article id={`reminder-${r.id}`} className={`card row ${highlight?.kind==='reminder'&&highlight.id===r.id?'found':''}`} key={r.id}>
              <span className="modeicon" style={{ '--c': MODES[r.mode].color, '--soft': MODES[r.mode].soft }}><Icon name="clock" /></span>
              <div className="grow"><strong className={r.done ? 'done' : ''}>{r.label}</strong><p className="note">{r.detail} · untuk {pname(r.profile||'Saya')}</p>
                {r.due && !r.done && (()=>{const days=Math.round((new Date(r.due+'T00:00:00')-new Date(new Date().toDateString()))/864e5);
                  return <span className={`due-badge ${days<0?'late':days<=7?'soon':''}`}>{days<0?`Lewat ${-days} hari`:days===0?'Hari ini':`${days} hari lagi`}</span>})()}
                {r.mode==='obat' && <span className="schedule-chips"><span>Pagi sesudah makan</span><span>Siang sesudah makan</span><span>Malam sesudah makan</span></span>}
                {!!r.checklist?.length && <span className="checklist">{r.checklist.map((item,idx)=>(
                  <label key={idx}><input type="checkbox" checked={item.done} onChange={()=>setReminders(reminders.map(x=>x.id!==r.id?x:{...x,checklist:x.checklist.map((y,j)=>j===idx?{...y,done:!y.done}:y),done:x.checklist.every((y,j)=>j===idx?!y.done:y.done)}))} />{item.label}</label>))}
                  <small>{r.checklist.filter(i=>i.done).length} dari {r.checklist.length} siap</small></span>}
              </div>
              <button className="fix" onClick={() => setReminders(reminders.map(x => x.id === r.id ? { ...x, done: !x.done } : x))}><Icon name="check" size={24} />{r.done ? 'Buka lagi' : 'Selesai'}</button>
              <button className="fix danger" aria-label={`Hapus pengingat ${r.label}`} onClick={() => { const old=reminders; setReminders(reminders.filter(x=>x.id!==r.id)); toast('Pengingat dihapus.',{action:{label:'Urungkan',onClick:()=>setReminders(old)}}) }}>Hapus</button>
            </article>
          ))}
          {!!reminders.filter(r=>r.done).length && <button className="ghost wide" onClick={()=>{const old=reminders;setReminders(reminders.filter(r=>!r.done));toast('Pengingat selesai dibersihkan.',{action:{label:'Urungkan',onClick:()=>setReminders(old)}})}}>Bersihkan yang Sudah Selesai ({reminders.filter(r=>r.done).length})</button>}
          {!reminders.length && <p className="lead">Belum ada pengingat. Scan surat, pengumuman, dokumen, atau label obat; pengingat dan checklist-nya dibuat otomatis.</p>}
        </>}

        {page === 'pengaturan' && <>
          <h1>Setting</h1>
          <p className="lead">Semua pengaturan tersimpan di perangkat ini dan langsung berpengaruh. Tanpa akun, tanpa internet.</p>

          <section className="card settings-card rise">
            <h2>Tampilan dan huruf</h2>
            <p className="setting-label" id="theme-label">Tema tampilan</p>
            <div className="segmented" role="group" aria-labelledby="theme-label">
              {[['light', 'Terang'], ['dark', 'Gelap'], ['system', 'Sistem']].map(([value, label]) => (
                <button key={value} className={theme === value ? 'on' : ''} aria-pressed={theme === value} onClick={() => setTheme(value)}>{label}</button>
              ))}
            </div>
            <p className="note">Sistem mengikuti tema gelap atau terang di perangkat Anda dan berubah sendiri bila perangkat berubah. Sekarang tampil: {resolvedTheme === 'dark' ? 'gelap' : 'terang'}.</p>
            <SettingSwitch title="Huruf besar" desc="Perbesar semua huruf di aplikasi, termasuk penjelasan hasil scan." checked={big} onChange={setBig} />
            <p className="setting-preview explain">Contoh penjelasan: obat diminum pagi dan malam sesudah makan.</p>
            <SettingSwitch title="Kontras tinggi" desc="Teks dan garis dibuat lebih gelap dan tegas agar mudah dibedakan." checked={highContrast} onChange={setHighContrast} />
            <SettingSwitch title="Kurangi animasi" desc="Matikan gerak dan kilau bila animasi membuat pusing atau mengganggu." checked={reduceMotion} onChange={setReduceMotion} />
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '60ms' }}>
            <h2>Suara bacaan</h2>
            <SettingSwitch title="Bacakan otomatis" desc="Penjelasan langsung dibacakan begitu scan selesai, tanpa menekan tombol." checked={autoSpeak} onChange={setAutoSpeak} />
            <p className="setting-label" id="voice-rate-label">Kecepatan suara</p>
            <div className="segmented" role="group" aria-labelledby="voice-rate-label">
              {[[0.82, 'Lambat'], [1, 'Normal'], [1.18, 'Cepat']].map(([rate, label]) => (
                <button key={label} className={voiceRate === rate ? 'on' : ''} aria-pressed={voiceRate === rate} onClick={() => setVoiceRate(rate)}>{label}</button>
              ))}
            </div>
            <button className="ghost wide" onClick={() => speak('Halo, ini contoh suara PlainSight. Kecepatan suara Anda sekarang ' + (voiceRate === 0.82 ? 'lambat' : voiceRate === 1 ? 'normal' : 'cepat') + '.', true)}>
              <Volume2Icon size={26} />Tes Suara Sekarang
            </button>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '120ms' }}>
            <h2>Profil keluarga</h2>
            <p className="body">Bacaan, pengingat, dan catatan ditandai untuk anggota keluarga ini. Satu ponsel melayani sekeluarga.</p>
            <p className="setting-label">Profil aktif sekarang</p>
            <div className="chips" role="group" aria-label="Profil aktif">
              {['Saya','Ibu','Ayah','Anak'].map(pr => (
                <button key={pr} className={`chip ${profile === pr ? 'on' : ''}`} style={{ '--c': '#097163', '--soft': '#E3F3F1' }} aria-pressed={profile === pr} onClick={() => setProfile(pr)}>{pname(pr)}</button>
              ))}
            </div>
            <p className="setting-label">Nama panggilan keluarga</p>
            <div className="rename-grid">
              {['Saya','Ibu','Ayah','Anak'].map(pr => (
                <label key={pr}>{pr}
                  <input className="search" value={profileNames[pr]} maxLength={24} aria-label={`Nama panggilan ${pr}`}
                    onChange={e => setProfileNames(n => ({ ...n, [pr]: e.target.value }))}
                    onBlur={e => { if (!e.target.value.trim()) setProfileNames(n => ({ ...n, [pr]: pr })) }} />
                </label>
              ))}
            </div>
            <p className="note">Nama panggilan langsung dipakai di tombol profil dan pengingat. Catatan lama tidak berubah isinya.</p>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '180ms' }}>
            <h2>Catatan dan pengingat</h2>
            <label className="budget">Anggaran belanja sebulan (Rp)
              <input type="number" inputMode="numeric" min="0" step="50000" value={budget || ''} placeholder="mis. 1500000"
                onChange={e => setBudget(Math.max(0, Number(e.target.value) || 0))} aria-label="Anggaran belanja sebulan dalam rupiah" />
            </label>
            <p className="note">Dipakai grafik anggaran di Catatan Pengeluaran. Kosongkan bila tidak mau memakai anggaran.</p>
            <SettingSwitch title="Getar saat selesai scan" desc="Ponsel bergetar sekali begitu catatan atau pengingat otomatis tersimpan." checked={vibrate} onChange={v => { setVibrate(v); if (v) navigator.vibrate?.(60) }} />
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '240ms' }}>
            <h2>Cadangan data saya</h2>
            <p className="body">Unduh riwayat, pengingat, catatan pengeluaran, anggaran, dan pengaturan sebagai satu berkas JSON. Berkas hanya dibuat di perangkat Anda.</p>
            <button className="primary" onClick={exportBackup}><Icon name="download" />Unduh Cadangan JSON</button>
            <input ref={importRef} type="file" accept="application/json,.json" hidden aria-label="Pilih berkas cadangan PlainSight"
              onChange={e => { importBackup(e.target.files?.[0]); e.target.value = '' }} />
            <button className="ghost wide" onClick={() => importRef.current?.click()}>Pulihkan dari Cadangan JSON</button>
            <p className="note">Pemulihan mengganti data dan pengaturan lokal saat ini dan bisa diurungkan dari pemberitahuan sesudahnya. Berkas tidak diunggah ke mana pun.</p>
          </section>

          <section className="card settings-card danger-card rise" style={{ animationDelay: '300ms' }}>
            <h2>Data di perangkat ini</h2>
            <p className="body">Sekarang tersimpan: {history.length} riwayat bacaan, {expenses.length} catatan pengeluaran, {reminders.length} pengingat. Semuanya hanya di perangkat ini.</p>
            <button className="ghost wide" disabled={!history.length} onClick={() => { const old = history; setHistory([]); toast('Riwayat bacaan dihapus.', { action: { label: 'Urungkan', onClick: () => setHistory(old) } }) }}>Hapus Riwayat Bacaan</button>
            <button className="ghost wide" disabled={!reminders.some(r => r.done)} onClick={() => { const old = reminders; setReminders(reminders.filter(r => !r.done)); toast('Pengingat selesai dibersihkan.', { action: { label: 'Urungkan', onClick: () => setReminders(old) } }) }}>Bersihkan Pengingat Selesai</button>
            <button className="ghost wide danger-btn" onClick={() => setWipeOpen(true)}><Icon name="trash" size={24} />Hapus Semua Data</button>
            <p className="note">Menghapus semua data tidak mengubah pengaturan huruf, suara, dan profil. Unduh cadangan dulu bila masih dibutuhkan.</p>
          </section>

          <section className="card settings-card rise" style={{ animationDelay: '360ms' }}>
            <h2>Tentang PlainSight</h2>
            <p className="body"><Icon name="shield" size={24} /> Dirancang membaca di perangkat ini dengan model VisionPsy2 lokal. Foto dokumen kesehatan dan identitas tidak perlu dikirim ke internet.</p>
            <p className="body">Halaman publik ini demo alur dengan contoh fiktif berlabel jujur. Pipeline model lokal ada di repo untuk jendela submit VisionPsy 11–17 Januari 2027.</p>
            <button className="ghost wide" onClick={() => document.getElementById('bantuan')?.scrollIntoView({ behavior: 'smooth' })}><Icon name="help" size={24} />Baca Bantuan di Bawah</button>
          </section>

          <h2 className="settings-help-title" id="bantuan">Bantuan</h2>
          <p className="lead">Panduan singkat memakai PlainSight, tetap di dalam menu Setting.</p>
          <section className="card result" style={{'--c':'#0B6B5E'}} lang="en">
            <h2>PlainSight in English</h2>
            <p className="body">PlainSight photographs everyday text — medicine labels, food labels, bills, civic documents, shopping receipts, notice boards, food-stall menus, shop debt ledgers, family schedules, parcel labels, invitations, travel tickets, handwritten shopping lists, and electricity meters — then explains it in large, simple language, reads it aloud, flags expiry dates, allergens, and deadlines, and automatically turns it into a reminder, checklist, or expense record as soon as the scan finishes, with no manual save step. It is designed to run VisionPsy2 locally on the user's device, so health and identity documents never leave the phone. This public page is a labelled fictional demo; the local pipeline and honest RESULTS.md are in the repository for the 11–17 January 2027 submission window.</p>
          </section>
          {[['Cara foto yang baik', 'Pegang ponsel lurus di atas label. Pastikan cahaya cukup, tulisan memenuhi layar, dan tidak miring. Foto buram tetap kami coba baca, bagian yang tidak terbaca akan ditandai, tidak dikarang.'],
            ['Privasi Anda', 'PlainSight dirancang membaca di perangkat ini dengan model VisionPsy2 lokal. Foto dokumen kesehatan dan identitas tidak perlu dikirim ke internet. Riwayat dan pengingat tersimpan lokal dan bisa dihapus kapan saja.'],
            ['Apa saja yang bisa dibaca', 'Label obat, label makanan, surat dan tagihan, dokumen warga, struk belanja menjadi catatan pengeluaran, papan pengumuman dan jadwal menjadi pengingat, menu warung beserta harganya dibacakan, buku utang warung menjadi pengingat piutang untuk pedagang, label paket menjadi pengingat resi, undangan dan tiket menjadi pengingat acara dan keberangkatan, daftar belanja tulisan tangan menjadi checklist belanja, dan meteran listrik menjadi catatan angka pemakaian. Bukan hanya untuk penglihatan kurang jelas: siapa pun yang tidak mau mengetik ulang bisa memakainya. Semua lewat satu alur yang sama: foto, dengar penjelasan, dan tindak lanjutnya tercatat otomatis. Nota masuk catatan pengeluaran, tenggat dan acara jadi pengingat, dokumen jadi checklist, dan semua bacaan masuk riwayat.'],
            ['Batas PlainSight', 'PlainSight membaca dan menjelaskan tulisan. Ia tidak memberi saran medis, tidak membayar tagihan, dan bisa salah baca. Selalu periksa kemasan, surat, struk, atau papan pengumuman asli untuk hal penting.'],
            ['Status demo', 'Halaman publik ini demo alur dengan contoh fiktif. Pipeline model lokal VisionPsy2 ada di repo dan disiapkan untuk jendela submit VisionPsy 11–17 Januari 2027.']].map(([t, b]) => (
            <section className="card" key={t}><h2>{t}</h2><p className="body">{b}</p>
              <button className="ghost" onClick={() => speak(`${t}. ${b}`)}><Icon name="ear" size={24} />Dengarkan</button></section>
          ))}
        </>}

      </main>

      <footer><p>PlainSight · dibaca di perangkat ini · contoh pada demo bersifat fiktif</p></footer>
      </div></div>

      {page !== 'baca' && <button className="fab" aria-label="Foto label atau dokumen" onClick={() => { goPage('baca'); setTimeout(() => dz.open(), 60) }}><CameraIcon size={32} /></button>}
      <Command.Dialog open={palette} onOpenChange={o => { setPalette(o); if (!o) setSearchQ('') }} label="Cari isi catatan PlainSight" className="palette" shouldFilter={false}>
        <Command.Input placeholder="Cari isi: beras, Bu Rina, obat, puskesmas…" autoFocus value={searchQ} onValueChange={setSearchQ} />
        <p className="palette-note">Mencari isi riwayat, catatan pengeluaran, pengingat, jadwal, dan buku utang Anda. Untuk pindah layar, pakai menu di bawah.</p>
        <Command.List>
          {searchTokens.length > 0 && (
            <p className="palette-count" role="status">{searchResults.length
              ? `${searchResults.length} isi cocok dengan “${searchQ.trim()}”. Ketuk untuk membuka isinya.`
              : `Tidak ada isi yang cocok dengan “${searchQ.trim()}”. Periksa ejaannya, atau scan dokumennya dulu.`}</p>
          )}
          {searchTokens.length === 0 && recentContent.length > 0 && (
            <Command.Group heading="Terakhir tercatat">
              {recentContent.map(en => (
                <Command.Item key={`${en.kind}-${en.id}`} value={`${en.kind}-${en.id}`} onSelect={() => openSearchResult(en)}>
                  <span className="modeicon search-icon" style={{ '--c': MODES[en.mode]?.color, '--soft': MODES[en.mode]?.soft }}><Icon name={MODES[en.mode]?.icon || 'list'} size={26} /></span>
                  <span className="search-text"><strong>{en.title}</strong><small>{en.group} · {en.detail}</small></span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {searchTokens.length === 0 && recentContent.length === 0 && (
            <p className="palette-count">Belum ada isi untuk dicari. Scan nota, surat, buku utang, atau jadwal dulu; isinya langsung tercatat dan bisa dicari di sini.</p>
          )}
          {['Catatan Pengeluaran', 'Buku Utang', 'Jadwal', 'Pengingat', 'Riwayat Bacaan'].map(group => {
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
          <Dialog.Content className="dialog" aria-label="Hapus semua data">
            <Dialog.Title className="drawer-title">Hapus semua data?</Dialog.Title>
            <Dialog.Description className="note">Riwayat bacaan, catatan pengeluaran, pengingat, dan anggaran di perangkat ini dihapus. Pengaturan huruf, suara, dan profil tetap. Sesudahnya masih bisa diurungkan dari pemberitahuan.</Dialog.Description>
            <button className="primary danger-primary" onClick={() => {
              const old = { history, reminders, expenses, budget, flows, actionSnooze }
              setHistory([]); setReminders([]); setExpenses([]); setBudget(0); setFlows([]); setWipeOpen(false)
              toast('Semua data dihapus dari perangkat ini.', { action: { label: 'Urungkan', onClick: () => { setHistory(old.history); setReminders(old.reminders); setExpenses(old.expenses); setBudget(old.budget); setFlows(old.flows || []); setActionSnooze(old.actionSnooze || {}) } } })
            }}><Icon name="trash" size={26} />Ya, Hapus Semua Data</button>
            <Dialog.Close asChild><button className="ghost wide">Batal, Jangan Hapus</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root open={editIdx !== null} onOpenChange={o => !o && setEditIdx(null)}>
        <Dialog.Portal><Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-label="Perbaiki data">
            <Dialog.Title className="drawer-title">Perbaiki {editIdx !== null ? fields[editIdx]?.k : ''}</Dialog.Title><Dialog.Description className="note">Koreksi Anda ditandai, catatan otomatis ikut diperbarui, dan jawaban asli model tidak diubah.</Dialog.Description>
            <input className="search" autoFocus value={editVal} onChange={e => setEditVal(e.target.value)} aria-label="Nilai perbaikan" />
            <button className="primary" onClick={() => {
              const field = fields[editIdx]
              setFields(fields.map((f, i) => i === editIdx ? { ...f, v: editVal, amount: undefined } : f))
              setCorrected(c => ({ ...c, [editIdx]: true })); setEditIdx(null)
              if (autoResult?.kind === 'expense' && autoResult.status !== 'undone') {
                const amount = Number(editVal.replace(/[^0-9]/g, ''))
                setExpenses(x => x.map(e => e.id !== autoResult.id ? e : {
                  ...e,
                  store: field?.k === 'Toko' ? editVal : e.store,
                  total: field?.k === 'Total bayar' && amount ? amount : e.total,
                }))
              }
              toast.success('Perbaikan diterapkan dan catatan otomatis ikut diperbarui.')
            }}>Terapkan Perbaikan</button>
            <Dialog.Close asChild><button className="ghost wide">Batal</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
