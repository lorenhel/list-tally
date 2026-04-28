export function printReport({ data, gq, roomTotal, grandTotal }) {
  const active = data.rooms.filter(r => roomTotal(r) > 0)
  if (!active.length) return false

  const cats = [...new Set(data.items.map(i => i.cat))]
  const now = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  let roomsHtml = ''
  active.forEach(room => {
    const tot = roomTotal(room)
    let rows = ''
    cats.forEach(cat => {
      data.items.filter(i => i.cat === cat).forEach((item, idx) => {
        const qty = gq(item.id, room)
        rows += `<tr>
          <td>${idx === 0 ? `<span class="cat">${cat}</span>` : ''}</td>
          <td><span class="iname">${item.name}</span>${item.hint ? `<br><span class="ihint">${item.hint}</span>` : ''}</td>
          <td class="qty${qty === 0 ? ' zero' : ''}">${qty === 0 ? '—' : qty}</td>
        </tr>`
      })
    })
    roomsHtml += `
      <div class="room">
        <div class="room-hdr">${room}</div>
        <table>
          <thead><tr><th style="width:90px">Category</th><th>Item</th><th style="width:48px;text-align:center">Qty</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="room-ftr">Room Total: ${tot}</div>
      </div>`
  })

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Electrical Finish Schedule</title>
<style>
  body { font-family: Arial, sans-serif; color: #111; padding: 24px; font-size: 12px; }
  h1 { font-size: 20px; font-weight: 800; margin: 0 0 2px; }
  .meta { color: #888; font-size: 10px; margin-bottom: 24px; }
  .room { margin-bottom: 24px; page-break-inside: avoid; }
  .room-hdr { background: #1a1d27; color: #fff; padding: 8px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  table { width: 100%; border-collapse: collapse; border: 1px solid #ccc; border-top: none; }
  th { background: #f5f5f5; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #666; padding: 5px 8px; text-align: left; border-bottom: 1px solid #ddd; }
  td { padding: 6px 8px; font-size: 11px; border-bottom: 1px solid #eee; vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) td { background: #fafafa; }
  .iname { font-weight: 600; }
  .ihint { font-size: 9px; color: #aaa; }
  .cat { font-size: 8px; font-weight: 700; text-transform: uppercase; color: #aaa; white-space: nowrap; }
  .qty { text-align: center; font-size: 13px; font-weight: 700; color: #1a56db; }
  .qty.zero { color: #ccc; font-weight: 400; }
  .room-ftr { background: #eef3ff; border: 1px solid #ccc; border-top: none; padding: 5px 10px; text-align: right; font-size: 10px; font-weight: 700; color: #1a56db; }
  .grand { margin-top: 16px; padding: 14px 16px; background: #1a1d27; display: flex; justify-content: space-between; align-items: center; }
  .grand-lbl { color: #fff; font-size: 13px; font-weight: 700; }
  .grand-num { color: #f0c040; font-size: 22px; font-weight: 700; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <h1>⚡ Electrical Finish Schedule</h1>
  <div class="meta">Generated ${now} &middot; ${active.length} rooms &middot; ${grandTotal()} total units</div>
  ${roomsHtml}
  <div class="grand">
    <div class="grand-lbl">GRAND TOTAL — ALL ROOMS</div>
    <div class="grand-num">${grandTotal()}</div>
  </div>
  <script>window.onload = () => { window.print() }<\/script>
</body>
</html>`

  const w = window.open('', '_blank')
  if (!w) return false
  w.document.write(html)
  w.document.close()
  return true
}
