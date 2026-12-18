import mongoose from 'mongoose';
import { SEAT_STATUS } from '../models/Seat.js';

function indexToRowLabel(index) {
  let num = index;
  let label = '';
  while (num >= 0) {
    label = String.fromCharCode((num % 26) + 65) + label;
    num = Math.floor(num / 26) - 1;
  }
  return label;
}

export function buildSeatDocuments(eventId, sections) {
  const objectEventId = new mongoose.Types.ObjectId(eventId);
  const docs = [];

  for (const section of sections) {
    for (let r = 0; r < section.rows; r += 1) {
      const rowLabel = indexToRowLabel(r);
      for (let s = 1; s <= section.seatsPerRow; s += 1) {
        docs.push({
          eventId: objectEventId,
          section: section.name,
          row: rowLabel,
          seatNumber: s,
          price: section.price,
          status: SEAT_STATUS.AVAILABLE,
          holdId: null,
          heldBy: null,
          holdExpiresAt: null,
        });
      }
    }
  }

  return docs;
}
