import { useEffect, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Toaster, toast } from 'sonner'
import { Drawer } from 'vaul'
import * as Dialog from '@radix-ui/react-dialog'
import NumberFlow from '@number-flow/react'
import { MODES, SAMPLES } from './data.js'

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
  }
  return <svg {...p}>{paths[name]}</svg>
}

const Logo = () => (
  <span className="logo" aria-label="PlainSight">
    <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M4 24S11 10 24 10s20 14 20 14-7 14-20 14S4 24 4 24z" fill="none" stroke="#007A6E" strokeWidth="3.4" strokeLinecap="round"/>
      <circle cx="24" cy="24" r="7.5" fill="#E8A100"/>
      <circle cx="24" cy="24" r="3.2" fill="#102A43"/>
    </svg>
    <span>PlainSight</span>
  </span>
)

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))

export default function App() {
  const [page, setPage] = useState('baca')
  const [big, setBig] = useState(() => load('ps-big', false))
  const [sample, setSample] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [mode, setMode] = useState('obat')
  const [stage, setStage] = useState(0) // 0 idle 1..3 processing 4 done
  const [fields, setFields] = useState([])
  const [corrected, setCorrected] = useState({})
  const [confirmDose, setConfirmDose] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [history, setHistory] = useState(() => load('ps-history', []))
  const [reminders, setReminders] = useState(() => load('ps-reminders', []))
  const [query, setQuery] = useState('')
  const [editIdx, setEditIdx] = useState(null)
  const [editVal, setEditVal] = useState('')
  const timer = useRef(null)

  useEffect(() => save('ps-big', big), [big])
  useEffect(() => save('ps-history', history), [history])
  useEffect(() => save('ps-reminders', reminders), [reminders])
  useEffect(() => () => { clearInterval(timer.current); speechSynthesis?.cancel() }, [])

  const dz = useDropzone({
    accept: { 'image/*': [] }, multiple: false,
    onDrop: files => {
      const f = files[0]; if (!f) return
      setPhoto(URL.createObjectURL(f)); setSample(null); setStage(0)
      toast.success('Foto siap. Tekan “Bacakan untuk Saya”.')
    },
  })

  const pickSample = s => {
    setSample(s); setPhoto(null); setMode(s.mode); setStage(0); setConfirmDose(false); setCorrected({})
    setTimeout(() => document.getElementById('stage-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  const read = () => {
    if (!sample && !photo) { toast.error('Pilih foto atau contoh dulu.'); return }
    setStage(1)
    let n = 1
    clearInterval(timer.current)
    timer.current = setInterval(() => {
      n += 1
      if (n <= 3) setStage(n)
      else {
        clearInterval(timer.current); setStage(4)
        if (sample) {
          setFields(sample.fields)
          setHistory(h => [{ id: Date.now(), title: sample.title, mode: sample.mode, when: new Date().toLocaleString('id-ID') }, ...h].slice(0, 30))
        }
      }
    }, 750)
  }

  const speak = text => {
    if (!('speechSynthesis' in window)) { toast.error('Suara tidak tersedia di perangkat ini.'); return }
    if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return }
    const u = new SpeechSynthesisUtterance(text); u.lang = 'id-ID'; u.rate = 0.92
    u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false)
    setSpeaking(true); speechSynthesis.speak(u)
  }

  const doAction = () => {
    if (!sample) return
    if (sample.mode === 'obat' && !confirmDose) { toast.error('Centang konfirmasi dosis dulu.'); return }
    setReminders(r => [{ id: Date.now(), label: sample.action.label, detail: sample.action.detail, mode: sample.mode, done: false }, ...r])
    toast.success('Tersimpan di Pengingat, hanya di perangkat ini.')
  }

  const m = MODES[mode]
  const stages = ['Melihat gambar', 'Membaca tulisan', 'Menyusun penjelasan']

  return (
    <div className={`app ${big ? 'big' : ''}`}>
      <Toaster position="top-center" toastOptions={{ style: { fontSize: 19, padding: '16px 20px', borderRadius: 16 } }} />
      <header className="top">
        <Logo />
        <span className="badge"><span className="dot" />100% di perangkat ini</span>
        <button className="ghost" aria-pressed={big} onClick={() => setBig(!big)}>Huruf Lebih Besar</button>
      </header>

      <nav className="nav" aria-label="Utama">
        {[['baca', 'eye', 'Baca'], ['riwayat', 'list', 'Riwayat'], ['pengingat', 'bell', 'Pengingat'], ['bantuan', 'help', 'Bantuan']].map(([id, ic, lb]) => (
          <button key={id} className={page === id ? 'on' : ''} aria-current={page === id} onClick={() => setPage(id)}><Icon name={ic} size={26} />{lb}</button>
        ))}
      </nav>

      <main key={page} className="page">
        {page === 'baca' && <>
          <h1>Foto label atau dokumen.<br />Kami bacakan dengan jelas.</h1>
          <p className="lead">Untuk obat, makanan, surat, dan dokumen warga. Foto tidak dikirim ke internet.</p>

          <div id="stage-box" className="stage" {...dz.getRootProps()}>
            <input {...dz.getInputProps()} aria-label="Pilih foto label atau dokumen" />
            <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
            {photo ? <img className="preview" src={photo} alt="Foto yang Anda pilih" />
              : sample ? <div className="labelcard" role="img" aria-label={sample.title}>{sample.label.map((l, i) => <p key={i} className={i === 0 ? 'lab-head' : ''}>{l}</p>)}<span className="demo-tag">Contoh fiktif</span></div>
              : <div className="empty"><Icon name="camera" size={64} /><p>Letakkan foto di sini, atau tekan tombol di bawah.</p></div>}
            {stage >= 1 && stage <= 3 && <span className="scanline" aria-hidden="true" />}
          </div>

          <button className="primary" onClick={() => dz.open()}><Icon name="camera" />Foto Label / Dokumen</button>
          <div className="chips" aria-label="Contoh siap coba">
            {SAMPLES.map(s => <button key={s.id} className={`chip ${sample?.id === s.id ? 'on' : ''}`} style={{ '--c': MODES[s.mode].color, '--soft': MODES[s.mode].soft }} onClick={() => pickSample(s)}><Icon name={MODES[s.mode].icon} size={24} />{s.chip}</button>)}
          </div>

          {(sample || photo) && stage === 0 && (
            <section className="card rise">
              <p className="mode-line">Jenis bacaan:</p>
              <Drawer.Root>
                <Drawer.Trigger asChild>
                  <button className="modebtn" style={{ '--c': m.color, '--soft': m.soft }}><Icon name={m.icon} />{m.label}<span>Ganti</span></button>
                </Drawer.Trigger>
                <Drawer.Portal><Drawer.Overlay className="overlay" />
                  <Drawer.Content className="drawer" aria-label="Pilih jenis bacaan">
                    <Drawer.Title className="drawer-title">Ini foto apa?</Drawer.Title>
                    {Object.entries(MODES).map(([id, mm]) => (
                      <Drawer.Close asChild key={id}>
                        <button className="modeopt" style={{ '--c': mm.color, '--soft': mm.soft }} onClick={() => setMode(id)}><Icon name={mm.icon} size={34} />{mm.label}</button>
                      </Drawer.Close>
                    ))}
                  </Drawer.Content>
                </Drawer.Portal>
              </Drawer.Root>
              <button className="primary" onClick={read}><Icon name="ear" />Bacakan untuk Saya</button>
              {photo && !sample && <p className="note">Foto Anda dibaca model VisionPsy2 yang berjalan lokal. Di halaman demo publik ini model belum terhubung, jadi gunakan contoh di atas untuk melihat alur lengkapnya. Pipeline lokal ada di repo.</p>}
            </section>
          )}

          {stage >= 1 && stage <= 3 && (
            <section className="card" aria-live="polite">
              {stages.map((s, i) => <p key={s} className={`step ${stage > i ? 'lit' : ''}`}><span className="stepdot" />{s}{stage === i + 1 ? '…' : ''}</p>)}
              <button className="ghost wide" onClick={() => { clearInterval(timer.current); setStage(0) }}>Batalkan</button>
            </section>
          )}

          {stage === 4 && sample && (
            <div aria-live="polite">
              <section className="card result rise" style={{ '--c': m.color }}>
                <h2>Penjelasan sederhana</h2>
                <p className="explain">{sample.explanation}</p>
                <button className="primary" onClick={() => speak(sample.explanation)}>
                  <Icon name="ear" />{speaking ? 'Berhenti' : 'Dengarkan Penjelasan'}
                  {speaking && <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>}
                </button>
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

              <section className="card rise" style={{ animationDelay: '180ms' }}>
                <h2>Tindakan</h2>
                {sample.mode === 'obat' && (
                  <label className="confirm">
                    <input type="checkbox" checked={confirmDose} onChange={e => setConfirmDose(e.target.checked)} />
                    Saya sudah memeriksa dosis tertulis pada kemasan asli.
                  </label>
                )}
                <button className="primary" onClick={doAction}><Icon name="bell" />{sample.action.label}</button>
                <p className="note">{sample.action.detail}</p>
                {sample.mode === 'obat' && <p className="note">PlainSight hanya membaca label. Untuk keputusan medis, tanya dokter atau apoteker.</p>}
              </section>

              <details className="card raw rise" style={{ animationDelay: '240ms' }}>
                <summary>Jawaban asli model</summary>
                <p className="note">Contoh fiktif untuk demo alur. Pada pipeline lokal, jawaban VisionPsy2 tampil apa adanya di sini, berdampingan hasil akhir.</p>
                <code>{sample.raw}</code>
              </details>
            </div>
          )}
        </>}

        {page === 'riwayat' && <>
          <h1>Riwayat bacaan</h1>
          <p className="lead">Tersimpan hanya di perangkat ini.</p>
          <input className="search" type="search" placeholder="Cari bacaan…" aria-label="Cari riwayat" value={query} onChange={e => setQuery(e.target.value)} />
          {history.filter(h => h.title.toLowerCase().includes(query.toLowerCase())).map(h => (
            <article className="card row" key={h.id}>
              <span className="modeicon" style={{ '--c': MODES[h.mode].color, '--soft': MODES[h.mode].soft }}><Icon name={MODES[h.mode].icon} /></span>
              <div><strong>{h.title}</strong><p className="note">{h.when}</p></div>
            </article>
          ))}
          {!history.length && <p className="lead">Belum ada bacaan. Coba contoh di halaman Baca.</p>}
          {!!history.length && <button className="ghost wide" onClick={() => { if (confirm('Hapus semua riwayat?')) setHistory([]) }}>Hapus Semua Riwayat</button>}
        </>}

        {page === 'pengingat' && <>
          <h1>Pengingat dan checklist</h1>
          <p className="lead">Dari bacaan Anda, tersimpan lokal.</p>
          {reminders.map(r => (
            <article className="card row" key={r.id}>
              <span className="modeicon" style={{ '--c': MODES[r.mode].color, '--soft': MODES[r.mode].soft }}><Icon name="clock" /></span>
              <div className="grow"><strong className={r.done ? 'done' : ''}>{r.label}</strong><p className="note">{r.detail}</p></div>
              <button className="fix" onClick={() => setReminders(reminders.map(x => x.id === r.id ? { ...x, done: !x.done } : x))}><Icon name="check" size={24} />{r.done ? 'Buka lagi' : 'Selesai'}</button>
            </article>
          ))}
          {!reminders.length && <p className="lead">Belum ada pengingat. Baca label atau surat, lalu tekan tombol tindakannya.</p>}
        </>}

        {page === 'bantuan' && <>
          <h1>Bantuan</h1>
          {[['Cara foto yang baik', 'Pegang ponsel lurus di atas label. Pastikan cahaya cukup, tulisan memenuhi layar, dan tidak miring. Foto buram tetap kami coba baca, bagian yang tidak terbaca akan ditandai, tidak dikarang.'],
            ['Privasi Anda', 'PlainSight dirancang membaca di perangkat ini dengan model VisionPsy2 lokal. Foto dokumen kesehatan dan identitas tidak perlu dikirim ke internet. Riwayat dan pengingat tersimpan lokal dan bisa dihapus kapan saja.'],
            ['Batas PlainSight', 'PlainSight membaca dan menjelaskan tulisan. Ia tidak memberi saran medis, tidak membayar tagihan, dan bisa salah baca. Selalu periksa kemasan atau surat asli untuk hal penting.'],
            ['Status demo', 'Halaman publik ini demo alur dengan contoh fiktif. Pipeline model lokal VisionPsy2 ada di repo dan disiapkan untuk jendela submit VisionPsy 11–17 Januari 2027.']].map(([t, b]) => (
            <section className="card" key={t}><h2>{t}</h2><p className="body">{b}</p>
              <button className="ghost" onClick={() => speak(`${t}. ${b}`)}><Icon name="ear" size={24} />Dengarkan</button></section>
          ))}
        </>}
      </main>

      <footer><p>PlainSight · dibaca di perangkat ini · contoh pada demo bersifat fiktif</p></footer>

      <Dialog.Root open={editIdx !== null} onOpenChange={o => !o && setEditIdx(null)}>
        <Dialog.Portal><Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-label="Perbaiki data">
            <Dialog.Title className="drawer-title">Perbaiki {editIdx !== null ? fields[editIdx]?.k : ''}</Dialog.Title>
            <input className="search" autoFocus value={editVal} onChange={e => setEditVal(e.target.value)} aria-label="Nilai perbaikan" />
            <button className="primary" onClick={() => {
              setFields(fields.map((f, i) => i === editIdx ? { ...f, v: editVal, amount: undefined } : f))
              setCorrected(c => ({ ...c, [editIdx]: true })); setEditIdx(null)
              toast.success('Perbaikan ditandai sebagai koreksi Anda.')
            }}>Simpan Perbaikan</button>
            <Dialog.Close asChild><button className="ghost wide">Batal</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
