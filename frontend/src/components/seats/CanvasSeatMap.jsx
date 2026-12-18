import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { SEAT_STATUS } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';

const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1750;
const STAGE_CENTER_X = WORLD_WIDTH / 2;
const STAGE_CENTER_Y = 120;
const SPATIAL_CELL_SIZE = 28;

const STATUS_COLORS = {
  [SEAT_STATUS.AVAILABLE]: '#22c55e',
  [SEAT_STATUS.SOLD]: '#ef4444',
  [SEAT_STATUS.HELD]: '#eab308',
  [SEAT_STATUS.SELECTED]: '#3b82f6',
};

/**
 * Computes concentric curved concert stadium geometry for all seats (supports 50,000+ seats at 60fps)
 * and builds an O(1) spatial hash grid for instant hover and click hit-testing.
 */
function buildArenaGeometry(seats, sectionsMeta) {
  if (!seats || seats.length === 0) {
    return {
      points: [],
      grid: new Map(),
      boundsBySection: {},
      rowLabelMarkers: [],
    };
  }

  const orderedSections = [...(sectionsMeta || [])].sort(
    (a, b) => (a.tierOrder || 99) - (b.tierOrder || 99)
  );

  // Group seats by section -> rowIndex
  const bySection = new Map();
  for (let i = 0; i < seats.length; i += 1) {
    const seat = seats[i];
    if (!bySection.has(seat.section)) {
      bySection.set(seat.section, new Map());
    }
    const rowMap = bySection.get(seat.section);
    const rKey = seat.rowIndex ?? seat.row;
    if (!rowMap.has(rKey)) {
      rowMap.set(rKey, []);
    }
    rowMap.get(rKey).push(seat);
  }

  const points = new Array(seats.length);
  const grid = new Map();
  const boundsBySection = {};
  const rowLabelMarkers = [];

  // Concentric radial bands radiating outward from the stage
  const bandConfigs = [
    { startR: 190, endR: 390, maxAngle: Math.PI * 0.52 }, // VIP
    { startR: 430, endR: 720, maxAngle: Math.PI * 0.68 }, // Premium
    { startR: 765, endR: 1120, maxAngle: Math.PI * 0.78 }, // Gold
    { startR: 1165, endR: 1560, maxAngle: Math.PI * 0.86 }, // General
  ];

  const sectionIds =
    orderedSections.length > 0
      ? orderedSections.map((s) => s.id)
      : Array.from(bySection.keys());

  let writeIdx = 0;

  sectionIds.forEach((secId, secIdx) => {
    const rowMap = bySection.get(secId);
    if (!rowMap) return;

    const band = bandConfigs[Math.min(secIdx, bandConfigs.length - 1)];
    const rowKeys = Array.from(rowMap.keys()).sort((a, b) => {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });

    const totalRows = Math.max(1, rowKeys.length);
    const radialStep = (band.endR - band.startR) / Math.max(1, totalRows - 1 || 1);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    rowKeys.forEach((rKey, rIdx) => {
      const rowSeats = rowMap.get(rKey);
      rowSeats.sort((a, b) => (a.seatIndex ?? a.seatNumber) - (b.seatIndex ?? b.seatNumber));

      const radius = totalRows === 1 ? (band.startR + band.endR) / 2 : band.startR + rIdx * radialStep;
      const seatCount = rowSeats.length;

      // Center angle points straight down (+PI/2) from stage at top
      const startAngle = Math.PI / 2 + band.maxAngle / 2;
      const endAngle = Math.PI / 2 - band.maxAngle / 2;
      const angleSpan = startAngle - endAngle;

      // Estimate seat visual radius so dense rows (500 seats) never overlap awkwardly
      const arcLength = radius * angleSpan;
      const pitch = seatCount > 1 ? arcLength / (seatCount - 1) : 20;
      const seatRadius = Math.max(1.8, Math.min(7.5, Math.min(pitch * 0.36, radialStep * 0.36)));

      for (let sIdx = 0; sIdx < seatCount; sIdx += 1) {
        const seat = rowSeats[sIdx];
        const t = seatCount === 1 ? 0.5 : sIdx / (seatCount - 1);
        const angle = startAngle - t * angleSpan;
        const x = STAGE_CENTER_X + Math.cos(angle) * radius;
        const y = STAGE_CENTER_Y + Math.sin(angle) * radius;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        const pt = {
          seat,
          x,
          y,
          r: seatRadius,
        };
        points[writeIdx] = pt;

        const gx = Math.floor(x / SPATIAL_CELL_SIZE);
        const gy = Math.floor(y / SPATIAL_CELL_SIZE);
        const cellKey = `${gx},${gy}`;
        if (!grid.has(cellKey)) {
          grid.set(cellKey, []);
        }
        grid.get(cellKey).push(writeIdx);
        writeIdx += 1;

        if (sIdx === 0) {
          rowLabelMarkers.push({
            label: `${secId} ${seat.row}`,
            section: secId,
            x: x - 14,
            y,
            rowIndex: rIdx,
          });
        }
      }
    });

    boundsBySection[secId] = {
      minX: minX - 40,
      maxX: maxX + 40,
      minY: minY - 40,
      maxY: maxY + 40,
    };
  });

  return {
    points: points.slice(0, writeIdx),
    grid,
    boundsBySection,
    rowLabelMarkers,
  };
}

export function CanvasSeatMap({
  seats = [],
  sections = [],
  activeSection = 'all',
  selectedSeatIdsSet,
  currentUserId,
  isDark = true,
  onToggleSeat,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef({ panX: 0, panY: 0, zoom: 0.45 });
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, basePanX: 0, basePanY: 0 });
  const rafRef = useRef(null);

  const [zoomPercent, setZoomPercent] = useState(45);
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ width: 900, height: 600 });

  const geometry = useMemo(() => buildArenaGeometry(seats, sections), [seats, sections]);

  // Fit either the full arena or the chosen section into the viewport
  const fitView = useCallback(
    (sectionKey = activeSection) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const w = rect.width || 900;
      const h = rect.height || 600;

      let bounds = {
        minX: 40,
        maxX: WORLD_WIDTH - 40,
        minY: 20,
        maxY: WORLD_HEIGHT - 40,
      };

      if (sectionKey !== 'all' && geometry.boundsBySection[sectionKey]) {
        bounds = geometry.boundsBySection[sectionKey];
      }

      const bw = Math.max(100, bounds.maxX - bounds.minX);
      const bh = Math.max(100, bounds.maxY - bounds.minY);
      const zoom = Math.max(0.28, Math.min(3.5, Math.min((w * 0.9) / bw, (h * 0.88) / bh)));
      const cx = (bounds.minX + bounds.maxX) / 2;
      const cy = (bounds.minY + bounds.maxY) / 2;

      cameraRef.current = {
        zoom,
        panX: w / 2 - cx * zoom,
        panY: h / 2 - cy * zoom,
      };
      setZoomPercent(Math.round(zoom * 100));
    },
    [activeSection, geometry]
  );

  // Measure container size via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.max(300, Math.floor(entry.contentRect.width));
      const height = Math.max(420, Math.floor(entry.contentRect.height));
      setCanvasSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Re-fit when section filter or seat dataset changes
  useEffect(() => {
    fitView(activeSection);
  }, [activeSection, seats.length, canvasSize.width, fitView]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvasSize;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Arena canvas backdrop
    ctx.fillStyle = isDark ? '#09090b' : '#f4f4f5';
    ctx.fillRect(0, 0, width, height);

    const { panX, panY, zoom } = cameraRef.current;
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    // Visible world bounds for culling
    const minWorldX = -panX / zoom - 30;
    const maxWorldX = (width - panX) / zoom + 30;
    const minWorldY = -panY / zoom - 30;
    const maxWorldY = (height - panY) / zoom + 30;

    // Draw Stage at top center
    ctx.fillStyle = isDark ? '#18181b' : '#18181b';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = Math.max(1.5, 2 / zoom);
    ctx.beginPath();
    ctx.roundRect(STAGE_CENTER_X - 280, 32, 560, 74, 14);
    ctx.fill();
    ctx.stroke();

    // Stage thrust walkway
    ctx.beginPath();
    ctx.roundRect(STAGE_CENTER_X - 55, 106, 110, 48, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAIN CONCERT STAGE', STAGE_CENTER_X, 69);

    // Section labels in world space
    const labelAlpha = zoom < 1.2 ? 0.75 : 0.35;
    ctx.fillStyle = isDark
      ? `rgba(244, 244, 245, ${labelAlpha})`
      : `rgba(24, 24, 27, ${labelAlpha})`;
    ctx.font = '600 18px Inter, sans-serif';
    const labelYs = { VIP: 175, Premium: 416, Gold: 748, General: 1148 };
    Object.entries(labelYs).forEach(([secId, ly]) => {
      if (geometry.boundsBySection[secId] && (activeSection === 'all' || activeSection === secId)) {
        ctx.fillText(secId.toUpperCase(), STAGE_CENTER_X, ly);
      }
    });

    // Batch seats by status color for ultra-fast rendering (4 draw passes max)
    const buckets = {
      [SEAT_STATUS.AVAILABLE]: [],
      [SEAT_STATUS.SOLD]: [],
      [SEAT_STATUS.HELD]: [],
      [SEAT_STATUS.SELECTED]: [],
    };

    const pts = geometry.points;
    for (let i = 0; i < pts.length; i += 1) {
      const pt = pts[i];
      if (pt.x < minWorldX || pt.x > maxWorldX || pt.y < minWorldY || pt.y > maxWorldY) {
        continue;
      }

      const seat = pt.seat;
      let effectiveStatus = seat.status;
      if (selectedSeatIdsSet.has(seat.id)) {
        effectiveStatus = SEAT_STATUS.SELECTED;
      } else if (
        seat.status === SEAT_STATUS.HELD &&
        currentUserId &&
        seat.heldBy === currentUserId
      ) {
        effectiveStatus = SEAT_STATUS.SELECTED;
      }

      if (!buckets[effectiveStatus]) {
        buckets[SEAT_STATUS.AVAILABLE].push(pt);
      } else {
        buckets[effectiveStatus].push(pt);
      }
    }

    const drawDotScale = zoom < 0.7 ? 1.15 : 1;

    Object.entries(buckets).forEach(([status, list]) => {
      if (list.length === 0) return;
      ctx.fillStyle = STATUS_COLORS[status];
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 1) {
        const pt = list[i];
        const r = pt.r * drawDotScale;
        ctx.rect(pt.x - r, pt.y - r, r * 2, r * 2);
      }
      ctx.fill();
    });

    // Accessible crisp outline + seat number details when zoomed in
    if (zoom >= 1.3) {
      ctx.lineWidth = 1.2 / zoom;
      const selectedList = buckets[SEAT_STATUS.SELECTED];
      if (selectedList.length > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < selectedList.length; i += 1) {
          const pt = selectedList[i];
          const r = pt.r * 1.15;
          ctx.rect(pt.x - r, pt.y - r, r * 2, r * 2);
        }
        ctx.stroke();
      }

      // Draw row labels when zoomed in
      ctx.fillStyle = isDark ? 'rgba(212,212,216,0.75)' : 'rgba(39,39,42,0.8)';
      ctx.font = `600 ${Math.max(5, 10 / zoom)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      for (let i = 0; i < geometry.rowLabelMarkers.length; i += 1) {
        const m = geometry.rowLabelMarkers[i];
        if (m.x < minWorldX || m.x > maxWorldX || m.y < minWorldY || m.y > maxWorldY) continue;
        if (zoom < 2.1 && m.rowIndex % 2 !== 0) continue;
        ctx.fillText(m.label, m.x, m.y);
      }
    }

    // Highlight hovered seat
    if (hoveredInfo?.pt) {
      const pt = hoveredInfo.pt;
      ctx.strokeStyle = isDark ? '#ffffff' : '#09090b';
      ctx.lineWidth = Math.max(1.2, 2 / zoom);
      const hr = pt.r * 1.45;
      ctx.strokeRect(pt.x - hr, pt.y - hr, hr * 2, hr * 2);
    }

    ctx.restore();
  }, [
    activeSection,
    canvasSize,
    currentUserId,
    geometry,
    hoveredInfo,
    isDark,
    selectedSeatIdsSet,
  ]);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawFrame, zoomPercent]);

  const hitTest = useCallback(
    (clientX, clientY) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;

      const { panX, panY, zoom } = cameraRef.current;
      const wx = (sx - panX) / zoom;
      const wy = (sy - panY) / zoom;

      const gx = Math.floor(wx / SPATIAL_CELL_SIZE);
      const gy = Math.floor(wy / SPATIAL_CELL_SIZE);

      let closest = null;
      let bestDistSq = Infinity;
      const hitPad = Math.max(3, 6 / zoom);

      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          const indices = geometry.grid.get(`${gx + dx},${gy + dy}`);
          if (!indices) continue;
          for (let i = 0; i < indices.length; i += 1) {
            const pt = geometry.points[indices[i]];
            const distSq = (pt.x - wx) ** 2 + (pt.y - wy) ** 2;
            const maxR = pt.r + hitPad;
            if (distSq <= maxR * maxR && distSq < bestDistSq) {
              bestDistSq = distSq;
              closest = pt;
            }
          }
        }
      }

      return closest ? { pt: closest, sx, sy } : null;
    },
    [geometry]
  );

  const adjustZoom = (factor, anchorX = canvasSize.width / 2, anchorY = canvasSize.height / 2) => {
    const cam = cameraRef.current;
    const nextZoom = Math.max(0.25, Math.min(7, cam.zoom * factor));
    const wx = (anchorX - cam.panX) / cam.zoom;
    const wy = (anchorY - cam.panY) / cam.zoom;

    cameraRef.current = {
      zoom: nextZoom,
      panX: anchorX - wx * nextZoom,
      panY: anchorY - wy * nextZoom,
    };
    setZoomPercent(Math.round(nextZoom * 100));
    requestAnimationFrame(drawFrame);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.16 : 0.86;
    adjustZoom(factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerDown = (e) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: cameraRef.current.panX,
      basePanY: cameraRef.current.panY,
    };
  };

  const handlePointerMove = (e) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragRef.current.moved = true;
      }
      cameraRef.current.panX = dragRef.current.basePanX + dx;
      cameraRef.current.panY = dragRef.current.basePanY + dy;
      requestAnimationFrame(drawFrame);
      return;
    }

    const hit = hitTest(e.clientX, e.clientY);
    setHoveredInfo(hit);
  };

  const handlePointerUp = (e) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit?.pt?.seat) {
        onToggleSeat?.(hit.pt.seat);
      }
    }
  };

  const hoveredSeat = hoveredInfo?.pt?.seat;
  const hoveredEffectiveStatus = hoveredSeat
    ? selectedSeatIdsSet.has(hoveredSeat.id)
      ? SEAT_STATUS.SELECTED
      : hoveredSeat.status
    : null;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-zinc-950">
      {/* Map Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
          <span className="font-medium">
            Rendering {seats.length.toLocaleString()} seats
          </span>
          <span className="hidden sm:inline text-zinc-400">•</span>
          <span className="hidden sm:inline text-zinc-500 dark:text-zinc-400">
            Scroll to zoom, drag to pan, click green seats to select
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 mr-1">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(1.3)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Zoom in"
            title="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.77)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Zoom out"
            title="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fitView(activeSection)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 dark:border-white/10 px-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Reset zoom"
            title="Fit current view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Fit</span>
          </button>
          <button
            type="button"
            onClick={() => fitView('all')}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 dark:border-white/10 px-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            title="View entire stadium"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Arena</span>
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[470px] sm:h-[580px] w-full select-none overflow-hidden touch-none"
      >
        <canvas
          ref={canvasRef}
          style={{ width: canvasSize.width, height: canvasSize.height }}
          className={`block ${
            hoveredSeat?.status === SEAT_STATUS.AVAILABLE ||
            (hoveredSeat && selectedSeatIdsSet.has(hoveredSeat.id))
              ? 'cursor-pointer'
              : 'cursor-grab active:cursor-grabbing'
          }`}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false;
            setHoveredInfo(null);
          }}
        />

        {/* Floating Tooltip */}
        {hoveredSeat && (
          <div
            className="pointer-events-none absolute z-20 rounded-xl border border-zinc-200 dark:border-white/15 bg-white/95 dark:bg-zinc-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur-xs"
            style={{
              left: Math.min(canvasSize.width - 190, Math.max(12, hoveredInfo.sx + 14)),
              top: Math.max(12, hoveredInfo.sy - 68),
            }}
          >
            <p className="font-semibold text-zinc-950 dark:text-white">
              {hoveredSeat.sectionName || hoveredSeat.section}
            </p>
            <p className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5">
              Row {hoveredSeat.row} • Seat #{hoveredSeat.seatNumber}
            </p>
            <div className="mt-1 flex items-center justify-between gap-4">
              <span className="font-mono font-bold text-rose-500">
                {formatCurrency(hoveredSeat.price)}
              </span>
              <span className="capitalize font-medium text-zinc-500 dark:text-zinc-400">
                {hoveredEffectiveStatus === SEAT_STATUS.SELECTED
                  ? 'Selected'
                  : hoveredEffectiveStatus === SEAT_STATUS.HELD
                  ? 'Held'
                  : hoveredEffectiveStatus === SEAT_STATUS.SOLD
                  ? 'Sold'
                  : 'Available'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
