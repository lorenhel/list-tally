import { useState, useCallback } from 'react'
import { DEF_ITEMS, DEF_ROOMS, SK } from './data.js'

function loadState() {
  try {
    const raw = localStorage.getItem(SK)
    if (raw) return JSON.parse(raw)
  } catch (e) {}
  return { rooms: [...DEF_ROOMS], items: DEF_ITEMS.map(i => ({ ...i })), qty: {} }
}

function saveState(s) {
  try { localStorage.setItem(SK, JSON.stringify(s)) } catch (e) {}
}

export function useStore() {
  const [data, setData] = useState(() => loadState())

  const persist = useCallback((next) => {
    setData(next)
    saveState(next)
  }, [])

  const gq = (id, room) => data.qty[`${id}_${room}`] || 0

  const roomTotal = (r) => data.items.reduce((s, i) => s + gq(i.id, r), 0)

  const grandTotal = () => data.rooms.reduce((s, r) => s + roomTotal(r), 0)

  const setQty = (id, room, val) => {
    const key = `${id}_${room}`
    persist({ ...data, qty: { ...data.qty, [key]: Math.max(0, val) } })
  }

  const adjQty = (id, room, delta) => setQty(id, room, gq(id, room) + delta)

  const addItem = (cat, name, hint) => {
    const maxId = data.items.reduce((m, i) => Math.max(m, i.id), 0)
    persist({ ...data, items: [...data.items, { id: maxId + 1, cat, name, hint }] })
  }

  const addRoom = (name) => {
    persist({ ...data, rooms: [...data.rooms, name] })
  }

  const renameRoom = (oldName, newName) => {
    const newQty = { ...data.qty }
    data.items.forEach(i => {
      const ok = `${i.id}_${oldName}`, nk = `${i.id}_${newName}`
      if (newQty[ok]) { newQty[nk] = newQty[ok]; delete newQty[ok] }
    })
    persist({
      ...data,
      rooms: data.rooms.map(r => r === oldName ? newName : r),
      qty: newQty,
    })
  }

  const deleteRoom = (name) => {
    const newQty = { ...data.qty }
    data.items.forEach(i => delete newQty[`${i.id}_${name}`])
    persist({ ...data, rooms: data.rooms.filter(r => r !== name), qty: newQty })
  }

  const restoreBackup = (parsed) => {
    const maxId = parsed.items.reduce((m, i) => Math.max(m, i.id), 0)
    persist(parsed)
    return maxId
  }

  return {
    data, gq, roomTotal, grandTotal,
    setQty, adjQty, addItem, addRoom, renameRoom, deleteRoom, restoreBackup,
  }
}
