import { formatCurrency, formatEventDate, formatEventTime } from './formatters';

/**
 * Downloads a self-contained printable HTML E-Ticket file that opens cleanly
 * in any browser and can be saved as PDF via the browser's Print dialog.
 */
export function downloadDemoTicket(booking) {
  if (!booking) return;

  const event = booking.event || {};
  const seats = Array.isArray(booking.seats) ? booking.seats : [];
  const reference = booking.bookingReference || booking.id || booking._id || 'VEN-TICKET';
  const eventTitle = event.title || booking.eventTitle || 'Live Concert';
  const artist = event.artist || booking.artist || 'Featured Artist';
  const venue = event.venue || booking.venue || 'Main Arena';
  const city = event.city || booking.city || '';
  const dateStr = formatEventDate(event.date || booking.eventDate);
  const timeStr = formatEventTime(event.date || booking.eventDate);
  const totalStr = formatCurrency(booking.totalAmount);

  const seatRows = seats
    .map(
      (s) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;">${escapeHtml(s.sectionName || s.section || 'General')}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;">Row ${escapeHtml(s.row || '-')}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;font-weight:600;">${escapeHtml(s.seatNumber || s.label || s.id)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;text-align:right;">${formatCurrency(s.price)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Venuora Ticket - ${escapeHtml(reference)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f4f4f5; color: #09090b; margin: 0; padding: 32px; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden; }
    .header { background: #09090b; color: #fff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: #f43f5e; font-weight: 700; }
    .title { font-size: 24px; font-weight: 700; margin: 6px 0 2px; }
    .sub { color: #a1a1aa; font-size: 14px; margin: 0; }
    .ref { text-align: right; }
    .ref-label { font-size: 11px; text-transform: uppercase; color: #a1a1aa; letter-spacing: 0.08em; }
    .ref-code { font-family: monospace; font-size: 16px; font-weight: 700; margin-top: 4px; }
    .body { padding: 28px 32px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
    .meta-label { font-size: 11px; text-transform: uppercase; color: #71717a; letter-spacing: 0.06em; }
    .meta-val { font-size: 14px; font-weight: 600; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th { text-align: left; padding: 8px 12px; background: #f4f4f5; font-size: 12px; text-transform: uppercase; color: #52525b; }
    .total { display: flex; justify-content: space-between; padding: 18px 12px 0; font-size: 18px; font-weight: 700; }
    .footer { background: #fafafa; border-top: 1px dashed #d4d4d8; padding: 18px 32px; font-size: 12px; color: #71717a; display: flex; justify-content: space-between; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="brand">Venuora Live • Official E-Ticket</div>
        <div class="title">${escapeHtml(eventTitle)}</div>
        <p class="sub">${escapeHtml(artist)}</p>
      </div>
      <div class="ref">
        <div class="ref-label">Booking Reference</div>
        <div class="ref-code">${escapeHtml(reference)}</div>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div class="meta-label">Date &amp; Time</div>
          <div class="meta-val">${escapeHtml(dateStr)}${timeStr ? ` • ${escapeHtml(timeStr)}` : ''}</div>
        </div>
        <div>
          <div class="meta-label">Venue</div>
          <div class="meta-val">${escapeHtml(venue)}${city ? `, ${escapeHtml(city)}` : ''}</div>
        </div>
        <div>
          <div class="meta-label">Status</div>
          <div class="meta-val">${escapeHtml((booking.status || 'CONFIRMED').toUpperCase())}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Section</th>
            <th>Row</th>
            <th>Seat</th>
            <th style="text-align:right;">Price</th>
          </tr>
        </thead>
        <tbody>${seatRows}</tbody>
      </table>
      <div class="total">
        <span>Total Paid</span>
        <span>${escapeHtml(totalStr)}</span>
      </div>
    </div>
    <div class="footer">
      <span>Present this pass at venue entry.</span>
      <span>${booking.isDemo ? 'DEMO TICKET (SIMULATED)' : 'VERIFIED BOOKING'}</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `venuora-ticket-${String(reference).replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
