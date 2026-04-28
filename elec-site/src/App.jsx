import { useState, useCallback, useRef } from 'react'
import { useStore } from './useStore.js'
import { CAT_COLORS } from './data.js'
import { printReport } from './print.js'

const V = {
  bg: '#0a0c10', s1: '#12151e', s2: '#1a1e2e', s3: '#222840',
  border: '#2a3050', border2: '#3a4468',
  accent: '#f0c040', blue: '#4a8fff', green: '#3dd68c', red: '#f05555',
  text: '#e2e8f8', text2: '#8892b0', text3: '#4a5470',
}

function useToast() {
  const [msg, setMsg] = useState('')
  const timer = useRef(null)
  const show = useCallback((m) => {
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), 2200)
  }, [])
  return [msg, show]
}

function Sheet({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{ width: '100%', background: V.s1, borderRadius: '18px 18px 0 0', border: `1px solid ${V.border}`, borderBottom: 'none', padding: '16px 18px 36px', maxHeight: '88dvh', overflowY: 'auto' }}>
        <div style={{ width: 32, height: 3, background: V.border2, borderRadius: 2, margin: '0 auto 14px' }} />
        {title && <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 14, color: V.text }}>{title}</div>}
        {children}
      </div>
    </div>
  )
}

function Label({ children }) {
  return <div style={{ fontSize: 10, fontWeight: 700, color: V.text2, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace" }}>{children}</div>
}

function Input({ style = {}, ...props }) {
  return (
    <input
      style={{ width: '100%', background: V.s2, border: `1px solid ${V.border}`, borderRadius: 6, padding: '11px 13px', fontSize: 15, color: V.text, outline: 'none', marginBottom: 12, WebkitAppearance: 'none', fontFamily: "'IBM Plex Sans', sans-serif", ...style }}
      {...props}
    />
  )
}

function Btn({ children, onClick, variant = 'pri', style = {} }) {
  const styles = {
    pri:    { background: V.blue,  color: 'white',  border: 'none' },
    sec:    { background: V.s2,    color: V.text2,  border: `1px solid ${V.border}` },
    danger: { background: 'rgba(240,85,85,0.1)', color: V.red, border: '1px solid rgba(240,85,85,0.25)' },
    green:  { background: V.green, color: '#0a0c10', border: 'none' },
  }
  return (
    <button onClick={onClick} style={{ flex: 1, height: 46, borderRadius: 8, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 700, cursor: 'pointer', ...styles[variant], ...style }}>
      {children}
    </button>
  )
}

export default function App() {
  const store = useStore()
  const { data, gq, roomTotal, grandTotal, adjQty, setQty, addItem, addRoom, renameRoom, deleteRoom, restoreBackup } = store

  const [curRoom, setCurRoom] = useState(data.rooms[0])
  const [collapsed, setCollapsed] = useState({})
  const [sheet, setSheet] = useState(null)
  const [toast, showToast] = useToast()

  // Per-sheet state
  const [addItemForm, setAddItemForm] = useState({ cat: '', name: '', hint: '' })
  const [addRoomName, setAddRoomName] = useState('')
  const [qEdit, setQEdit] = useState({ id: null, room: null, val: 0 })
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameVal, setRenameVal] = useState('')
  const [restorePaste, setRestorePaste] = useState('')
  const restoreFileRef = useRef(null)

  const cats = [...new Set(data.items.map(i => i.cat))]
  const activeRoom = data.rooms.includes(curRoom) ? curRoom : data.rooms[0]

  const openRename = (room) => { setRenameTarget(room); setRenameVal(room); setSheet('rename') }

  // Long-press for mobile room rename
  const pressTimer = useRef(null)
  const onTabTouchStart = (room) => { pressTimer.current = setTimeout(() => openRename(room), 600) }
  const onTabTouchEnd = () => clearTimeout(pressTimer.current)

  const handleSaveItem = () => {
    const name = addItemForm.name.trim()
    const cat = (addItemForm.cat || '').trim().toUpperCase()
    if (!name) { showToast('Enter an item name'); return }
    if (!cat) { showToast('Select or type a category'); return }
    addItem(cat, name, addItemForm.hint.trim())
    setSheet(null)
    showToast('Item added ✓')
  }

  const handleSaveRoom = () => {
    const n = addRoomName.trim()
    if (!n) { showToast('Enter a room name'); return }
    if (data.rooms.includes(n)) { showToast('Room already exists'); return }
    addRoom(n)
    setCurRoom(n)
    setSheet(null)
    showToast('Room added ✓')
  }

  const handleRename = () => {
    const n = renameVal.trim()
    if (!n) { showToast('Enter a name'); return }
    if (n === renameTarget) { setSheet(null); return }
    if (data.rooms.includes(n)) { showToast('Name already used'); return }
    renameRoom(renameTarget, n)
    if (curRoom === renameTarget) setCurRoom(n)
    setSheet(null)
    showToast('Renamed ✓')
  }

  const handleDelete = () => {
    if (data.rooms.length <= 1) { showToast("Can't delete only room"); return }
    if (!window.confirm(`Delete "${renameTarget}"?`)) return
    if (curRoom === renameTarget) setCurRoom(data.rooms.find(r => r !== renameTarget))
    deleteRoom(renameTarget)
    setSheet(null)
    showToast('Room deleted')
  }

  const handleExportCSV = () => {
    const rooms = data.rooms
    const header = ['Category', 'Item', 'Spec', ...rooms, 'TOTAL']
    const rows = [header]
    cats.forEach(cat => {
      data.items.filter(i => i.cat === cat).forEach(item => {
        const qtys = rooms.map(r => gq(item.id, r))
        rows.push([cat, item.name, item.hint || '', ...qtys, qtys.reduce((s, v) => s + v, 0)])
      })
    })
    rows.push(['', 'GRAND TOTAL', '', ...rooms.map(r => roomTotal(r)), grandTotal()])
    const csv = rows.map(r => r.map(v => { const s = String(v ?? ''); return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s }).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'electrical_finish_list.csv'
    a.click()
    setSheet(null)
    showToast('CSV downloaded ✓')
  }

  const handleExportBackup = () => {
    const a = document.createElement('a')
    a.href = 'data:application/json,' + encodeURIComponent(JSON.stringify(data, null, 2))
    a.download = `elec_backup_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setSheet(null)
    showToast('Backup saved ✓')
  }

  const handleRestoreFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => setRestorePaste(ev.target.result)
    reader.readAsText(file)
  }

  const handleDoRestore = () => {
    try {
      const parsed = JSON.parse(restorePaste)
      if (!parsed.rooms || !parsed.items) { showToast('Invalid backup file'); return }
      restoreBackup(parsed)
      setCurRoom(parsed.rooms[0])
      setSheet(null)
      showToast('Restored ✓')
    } catch (e) { showToast('Could not parse backup') }
  }

  const handlePrint = () => {
    const ok = printReport({ data, gq, roomTotal, grandTotal })
    if (!ok) showToast('No quantities entered yet')
    else setSheet(null)
  }

  return (
    <div style={{ fontFamily: "'IBM Plex Sans', sans-serif", background: V.bg, color: V.text, display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden' }}>

      {/* ── HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', height: 54, background: V.s1, borderBottom: `1px solid ${V.border}`, flexShrink: 0 }}>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 16, fontWeight: 600, color: V.accent, flex: 1, letterSpacing: -0.5 }}>
          ⚡ ELEC<span style={{ color: V.text2, fontWeight: 400 }}>/LIST</span>
        </div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: V.accent, background: 'rgba(240,192,64,0.1)', border: '1px solid rgba(240,192,64,0.25)', padding: '3px 8px', borderRadius: 20 }}>
          {grandTotal()} units
        </div>
        <button onClick={() => setSheet('export')} title="Export" style={{ width: 34, height: 34, borderRadius: 6, border: `1px solid ${V.border}`, background: V.s2, color: V.text2, cursor: 'pointer', fontSize: 16 }}>⬆</button>
        <button onClick={() => setSheet('summary')} title="Summary" style={{ width: 34, height: 34, borderRadius: 6, border: `1px solid ${V.border}`, background: V.s2, color: V.text2, cursor: 'pointer', fontSize: 18 }}>≡</button>
      </div>

      {/* ── TABS ── */}
      <div style={{ display: 'flex', background: V.s1, borderBottom: `1px solid ${V.border}`, overflowX: 'auto', flexShrink: 0 }}>
        {data.rooms.map(room => {
          const tot = roomTotal(room)
          const active = room === activeRoom
          return (
            <div
              key={room}
              onClick={() => setCurRoom(room)}
              onContextMenu={e => { e.preventDefault(); openRename(room) }}
              onTouchStart={() => onTabTouchStart(room)}
              onTouchEnd={onTabTouchEnd}
              onTouchMove={onTabTouchEnd}
              style={{ flexShrink: 0, padding: '9px 14px', fontSize: 12, fontWeight: 600, color: active ? V.accent : V.text3, cursor: 'pointer', borderBottom: `2px solid ${active ? V.accent : 'transparent'}`, whiteSpace: 'nowrap', fontFamily: "'IBM Plex Mono', monospace", userSelect: 'none' }}
            >
              {room}
              {tot > 0 && <span style={{ display: 'inline-block', background: active ? 'rgba(240,192,64,0.15)' : V.s3, color: active ? V.accent : V.text2, fontSize: 9, padding: '1px 5px', borderRadius: 10, marginLeft: 4 }}>{tot}</span>}
            </div>
          )
        })}
        <div onClick={() => { setAddRoomName(''); setSheet('addRoom') }} style={{ flexShrink: 0, padding: '9px 14px', fontSize: 18, color: V.text3, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>＋</div>
      </div>

      {/* ── ITEM LIST ── */}
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '10px 10px 86px' }}>
        {cats.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: V.text3 }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>⚡</div>
            <p style={{ fontSize: 13, lineHeight: 1.6 }}>No items yet.<br />Tap <strong>+ Add Item</strong> below.</p>
          </div>
        ) : cats.map((cat, ci) => {
          const catItems = data.items.filter(i => i.cat === cat)
          const catTot = catItems.reduce((s, i) => s + gq(i.id, activeRoom), 0)
          const color = CAT_COLORS[ci % CAT_COLORS.length]
          const isCollapsed = collapsed[cat]
          return (
            <div key={cat} style={{ marginBottom: 12 }}>
              <div
                onClick={() => setCollapsed(c => ({ ...c, [cat]: !c[cat] }))}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: V.s2, border: `1px solid ${V.border}`, borderBottom: isCollapsed ? `1px solid ${V.border}` : 'none', borderRadius: isCollapsed ? 10 : '10px 10px 0 0', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 3, height: 14, borderRadius: 2, background: color }} />
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: V.text2, fontFamily: "'IBM Plex Mono', monospace" }}>{cat}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {catTot > 0 && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: V.accent, background: 'rgba(240,192,64,0.08)', border: '1px solid rgba(240,192,64,0.2)', padding: '2px 8px', borderRadius: 20 }}>{catTot}</div>}
                  <div style={{ fontSize: 10, color: V.text3, transition: 'transform 0.2s', transform: isCollapsed ? 'rotate(-90deg)' : 'none' }}>▼</div>
                </div>
              </div>
              {!isCollapsed && (
                <div style={{ border: `1px solid ${V.border}`, borderTop: 'none', borderRadius: '0 0 10px 10px', overflow: 'hidden' }}>
                  {catItems.map((item, idx) => {
                    const qty = gq(item.id, activeRoom)
                    return (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', background: qty > 0 ? V.s2 : V.s1, borderBottom: idx < catItems.length - 1 ? `1px solid ${V.border}` : 'none', minHeight: 54 }}>
                        <div
                          onClick={() => { setQEdit({ id: item.id, room: activeRoom, val: qty }); setSheet('qty') }}
                          style={{ flex: 1, padding: '10px 12px', minWidth: 0, cursor: 'pointer' }}
                        >
                          <div style={{ fontSize: 13, fontWeight: 600, color: V.text, lineHeight: 1.3 }}>{item.name}</div>
                          {item.hint && <div style={{ fontSize: 10, color: V.text3, marginTop: 2, fontFamily: "'IBM Plex Mono', monospace" }}>{item.hint}</div>}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', paddingRight: 10, gap: 2, flexShrink: 0 }}>
                          <button onClick={() => adjQty(item.id, activeRoom, -1)} style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${V.border}`, background: V.s2, color: V.text2, fontSize: 16, cursor: 'pointer' }}>−</button>
                          <div
                            onClick={() => { setQEdit({ id: item.id, room: activeRoom, val: qty }); setSheet('qty') }}
                            style={{ width: 34, textAlign: 'center', fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 600, color: qty > 0 ? V.blue : V.text3, cursor: 'pointer', padding: '4px 0' }}
                          >{qty || ''}</div>
                          <button onClick={() => adjQty(item.id, activeRoom, 1)} style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid rgba(74,143,255,0.3)', background: 'rgba(74,143,255,0.08)', color: V.blue, fontSize: 16, cursor: 'pointer' }}>＋</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── BOTTOM BAR ── */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: V.s1, borderTop: `1px solid ${V.border}`, padding: '10px 12px 20px', display: 'flex', gap: 8, zIndex: 100 }}>
        <button onClick={() => { setAddItemForm({ cat: '', name: '', hint: '' }); setSheet('addItem') }} style={{ flex: 1, height: 44, borderRadius: 10, border: 'none', fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 700, cursor: 'pointer', background: V.blue, color: 'white' }}>＋ Add Item</button>
        <button onClick={() => setSheet('export')} style={{ flex: 0.7, height: 44, borderRadius: 10, border: '1px solid rgba(61,214,140,0.25)', fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 700, cursor: 'pointer', background: 'rgba(61,214,140,0.1)', color: V.green }}>⬆ Export</button>
        <button onClick={handlePrint} style={{ flex: 0.7, height: 44, borderRadius: 10, border: '1px solid rgba(240,192,64,0.25)', fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 700, cursor: 'pointer', background: 'rgba(240,192,64,0.1)', color: V.accent }}>🖨 PDF</button>
      </div>

      {/* ── SHEETS ── */}

      {/* Add Item */}
      <Sheet open={sheet === 'addItem'} onClose={() => setSheet(null)} title="Add Item">
        <Label>Category</Label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 12 }}>
          {cats.map(c => (
            <div key={c} onClick={() => setAddItemForm(f => ({ ...f, cat: f.cat === c ? '' : c }))} style={{ padding: '6px 12px', borderRadius: 20, border: addItemForm.cat === c ? `1px solid ${V.blue}` : `1px solid ${V.border}`, background: addItemForm.cat === c ? 'rgba(74,143,255,0.1)' : V.s2, fontSize: 12, fontWeight: 600, color: addItemForm.cat === c ? V.blue : V.text2, cursor: 'pointer', fontFamily: "'IBM Plex Mono', monospace" }}>{c}</div>
          ))}
        </div>
        <Input placeholder="Or type new category…" value={addItemForm.cat} onChange={e => setAddItemForm(f => ({ ...f, cat: e.target.value }))} />
        <Label>Item Name</Label>
        <Input placeholder="e.g. Lutron Plug / Outlet" value={addItemForm.name} onChange={e => setAddItemForm(f => ({ ...f, name: e.target.value }))} />
        <Label>Spec / Hint (optional)</Label>
        <Input placeholder="e.g. Caseta or Diva series" value={addItemForm.hint} onChange={e => setAddItemForm(f => ({ ...f, hint: e.target.value }))} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="sec" onClick={() => setSheet(null)}>Cancel</Btn>
          <Btn onClick={handleSaveItem}>Add Item</Btn>
        </div>
      </Sheet>

      {/* Add Room */}
      <Sheet open={sheet === 'addRoom'} onClose={() => setSheet(null)} title="Add Room">
        <Label>Room Name</Label>
        <Input placeholder="e.g. Flex Room, Mudroom…" value={addRoomName} onChange={e => setAddRoomName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSaveRoom()} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="sec" onClick={() => setSheet(null)}>Cancel</Btn>
          <Btn onClick={handleSaveRoom}>Add Room</Btn>
        </div>
      </Sheet>

      {/* Qty Editor */}
      <Sheet open={sheet === 'qty'} onClose={() => setSheet(null)} title="">
        {sheet === 'qty' && (() => {
          const item = data.items.find(i => i.id === qEdit.id)
          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 8 }}>
              <div style={{ fontSize: 11, color: V.text2, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 2 }}>{qEdit.room}</div>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 18, textAlign: 'center', color: V.text }}>{item?.name}</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 72, fontWeight: 600, color: V.blue, lineHeight: 1, marginBottom: 18 }}>{qEdit.val}</div>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 18 }}>
                <button onClick={() => setQEdit(q => ({ ...q, val: Math.max(0, q.val - 1) }))} style={{ width: 54, height: 54, borderRadius: 14, border: `1px solid ${V.border2}`, background: V.s2, color: V.text, fontSize: 26, cursor: 'pointer' }}>−</button>
                <input type="number" min="0" inputMode="numeric" value={qEdit.val} onChange={e => setQEdit(q => ({ ...q, val: Math.max(0, parseInt(e.target.value) || 0) }))} style={{ background: V.s2, border: `1px solid ${V.blue}`, borderRadius: 6, padding: '10px 14px', fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, color: V.text, textAlign: 'center', width: 84, outline: 'none' }} />
                <button onClick={() => setQEdit(q => ({ ...q, val: q.val + 1 }))} style={{ width: 54, height: 54, borderRadius: 14, border: `1px solid ${V.border2}`, background: V.s2, color: V.text, fontSize: 26, cursor: 'pointer' }}>＋</button>
              </div>
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <Btn variant="sec" onClick={() => setSheet(null)}>Cancel</Btn>
                <Btn onClick={() => { setQty(qEdit.id, qEdit.room, qEdit.val); setSheet(null) }}>Save</Btn>
              </div>
            </div>
          )
        })()}
      </Sheet>

      {/* Summary */}
      <Sheet open={sheet === 'summary'} onClose={() => setSheet(null)} title="Summary">
        {(() => {
          const active = data.rooms.filter(r => roomTotal(r) > 0)
          if (!active.length) return <p style={{ color: V.text3, fontSize: 13, padding: '20px 0' }}>No quantities entered yet.</p>
          return (
            <>
              {active.map(r => (
                <div key={r} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${V.border}`, fontSize: 13 }}>
                  <div style={{ color: V.text, fontWeight: 600 }}>{r}</div>
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: V.accent, fontSize: 14 }}>{roomTotal(r)}</div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0 4px', fontSize: 15, fontWeight: 700 }}>
                <div>Grand Total</div>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: V.green, fontSize: 24 }}>{grandTotal()}</div>
              </div>
              {(() => {
                const used = data.items.filter(i => data.rooms.reduce((s, r) => s + gq(i.id, r), 0) > 0)
                if (!used.length) return null
                return (
                  <>
                    <div style={{ marginTop: 18, fontSize: 10, fontWeight: 700, color: V.text3, letterSpacing: 1, textTransform: 'uppercase', fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>Item Totals</div>
                    {used.map(item => {
                      const tot = data.rooms.reduce((s, r) => s + gq(item.id, r), 0)
                      return (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${V.border}`, fontSize: 12 }}>
                          <div style={{ color: V.text2 }}>{item.name}</div>
                          <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: V.accent, fontSize: 13 }}>{tot}</div>
                        </div>
                      )
                    })}
                  </>
                )
              })()}
            </>
          )
        })()}
      </Sheet>

      {/* Export */}
      <Sheet open={sheet === 'export'} onClose={() => setSheet(null)} title="Export">
        {[
          { icon: '📊', title: 'CSV / Excel', desc: 'Opens in Numbers or Excel', action: handleExportCSV },
          { icon: '🖨️', title: 'PDF Report', desc: 'Opens print dialog — Save as PDF', action: handlePrint },
          { icon: '💾', title: 'Backup File', desc: 'Save your data · Restore anytime', action: handleExportBackup },
          { icon: '🔄', title: 'Restore Backup', desc: 'Load a previously saved .json backup', action: () => { setRestorePaste(''); setSheet('restore') } },
        ].map(opt => (
          <div key={opt.title} onClick={opt.action} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', background: V.s2, border: `1px solid ${V.border}`, borderRadius: 10, cursor: 'pointer', marginBottom: 10 }}>
            <div style={{ fontSize: 28 }}>{opt.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: V.text, marginBottom: 2 }}>{opt.title}</div>
              <div style={{ fontSize: 11, color: V.text2, fontFamily: "'IBM Plex Mono', monospace" }}>{opt.desc}</div>
            </div>
            <div style={{ color: V.text3, fontSize: 16 }}>›</div>
          </div>
        ))}
      </Sheet>

      {/* Restore */}
      <Sheet open={sheet === 'restore'} onClose={() => setSheet(null)} title="Restore Backup">
        <p style={{ fontSize: 13, color: V.text2, marginBottom: 14, lineHeight: 1.5 }}>Choose a .json backup file or paste the JSON below.</p>
        <input ref={restoreFileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleRestoreFile} />
        <button onClick={() => restoreFileRef.current?.click()} style={{ width: '100%', height: 44, marginBottom: 10, borderRadius: 8, border: `1px solid ${V.border}`, background: V.s2, color: V.text2, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>📂 Choose Backup File</button>
        <Label>Or paste backup JSON</Label>
        <textarea value={restorePaste} onChange={e => setRestorePaste(e.target.value)} style={{ width: '100%', height: 100, background: V.s2, border: `1px solid ${V.border}`, borderRadius: 6, padding: '10px 13px', color: V.text, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, outline: 'none', resize: 'none', marginBottom: 12 }} placeholder='{"rooms":[...],"items":[...],"qty":{}}' />
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="sec" onClick={() => setSheet(null)}>Cancel</Btn>
          <Btn onClick={handleDoRestore}>Restore</Btn>
        </div>
      </Sheet>

      {/* Rename Room */}
      <Sheet open={sheet === 'rename'} onClose={() => setSheet(null)} title="Room Options">
        <Label>Room Name</Label>
        <Input value={renameVal} onChange={e => setRenameVal(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleRename()} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="danger" style={{ flex: 0.6 }} onClick={handleDelete}>Delete</Btn>
          <Btn onClick={handleRename}>Rename</Btn>
        </div>
        <p style={{ fontSize: 11, color: V.text3, marginTop: 10, fontFamily: "'IBM Plex Mono', monospace" }}>Tip: right-click or long-press a room tab to open this menu</p>
      </Sheet>

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 90, left: '50%', transform: 'translateX(-50%)', background: V.text, color: V.bg, fontSize: 12, fontWeight: 700, padding: '8px 16px', borderRadius: 20, zIndex: 400, fontFamily: "'IBM Plex Mono', monospace", whiteSpace: 'nowrap', pointerEvents: 'none' }}>
          {toast}
        </div>
      )}
    </div>
  )
}
