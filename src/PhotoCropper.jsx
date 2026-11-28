import { useEffect, useRef, useState } from 'react';

const V = 260; // veľkosť výrezu na obrazovke (px)
const OUT = 160; // veľkosť uloženej fotky (px)

// Výber výrezu fotky: posúvanie prstom/myšou, priblíženie posuvníkom, dvoma prstami alebo kolieskom.
export default function PhotoCropper({ file, onCancel, onSave, busy }) {
  const [img, setImg] = useState(null);
  const [err, setErr] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map());
  const gesture = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => {
      setImg(i);
      const s = V / Math.min(i.naturalWidth, i.naturalHeight);
      setZoom(1);
      setPos({ x: (V - i.naturalWidth * s) / 2, y: (V - i.naturalHeight * s) / 2 });
    };
    i.onerror = () => setErr('Tento súbor sa nepodarilo otvoriť ako obrázok.');
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (err) return <p className="error" role="alert">{err}</p>;
  if (!img) return <div className="center-row"><div className="spinner" aria-label="Načítava sa" /></div>;

  const base = V / Math.min(img.naturalWidth, img.naturalHeight);
  const scaleOf = (z) => base * z;
  const clamp = (p, z) => {
    const s = scaleOf(z);
    return {
      x: Math.min(0, Math.max(V - img.naturalWidth * s, p.x)),
      y: Math.min(0, Math.max(V - img.naturalHeight * s, p.y)),
    };
  };
  // priblíženie okolo bodu (cx, cy) vo výreze
  const zoomTo = (z, cx = V / 2, cy = V / 2, from = pos, fromZoom = zoom) => {
    const nz = Math.min(4, Math.max(1, z));
    const k = scaleOf(nz) / scaleOf(fromZoom);
    setZoom(nz);
    setPos(clamp({ x: cx - (cx - from.x) * k, y: cy - (cy - from.y) * k }, nz));
  };

  const local = (e, el) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e, e.currentTarget));
    const pts = [...pointers.current.values()];
    gesture.current = pts.length === 2
      ? { kind: 'pinch', dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom, pos }
      : { kind: 'pan', start: pts[0], pos };
  };
  const onMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, local(e, e.currentTarget));
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    if (g.kind === 'pinch' && pts.length === 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      zoomTo(g.zoom * (d / g.dist), (pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2, g.pos, g.zoom);
    } else if (g.kind === 'pan') {
      setPos(clamp({ x: g.pos.x + pts[0].x - g.start.x, y: g.pos.y + pts[0].y - g.start.y }, zoom));
    }
  };
  const onUp = (e) => {
    pointers.current.delete(e.pointerId);
    const pts = [...pointers.current.values()];
    gesture.current = pts.length === 1 ? { kind: 'pan', start: pts[0], pos } : null;
  };
  const onWheel = (e) => { const p = local(e, e.currentTarget); zoomTo(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), p.x, p.y); };

  const save = () => {
    const s = scaleOf(zoom);
    const canvas = document.createElement('canvas');
    canvas.width = OUT; canvas.height = OUT;
    canvas.getContext('2d').drawImage(img, -pos.x / s, -pos.y / s, V / s, V / s, 0, 0, OUT, OUT);
    onSave(canvas.toDataURL('image/jpeg', 0.85));
  };

  const s = scaleOf(zoom);
  return (
    <div className="stack">
      <div className="cropper" style={{ width: V, height: V }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        <img src={img.src} alt="" draggable={false}
          style={{ width: img.naturalWidth * s, height: img.naturalHeight * s, transform: `translate(${pos.x}px, ${pos.y}px)` }} />
        <div className="cropper-mask" aria-hidden="true" />
      </div>
      <p className="muted small center-text">Posuňte fotku tak, aby bola tvár v kruhu.</p>
      <label className="field">Priblíženie
        <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => zoomTo(Number(e.target.value))} />
      </label>
      <div className="row-buttons">
        <button type="button" className="btn secondary" onClick={onCancel}>Späť</button>
        <button type="button" className="btn primary" disabled={busy} onClick={save}>Uložiť fotku</button>
      </div>
    </div>
  );
}
