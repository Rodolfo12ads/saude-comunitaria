import React, { useRef, useEffect } from 'react';
export default function SignaturePad({ onChange, resetKey = 0 }) {
    const ref = useRef(null), active = useRef(null);
    useEffect(() => { const c = ref.current; c?.getContext('2d').clearRect(0, 0, c.width, c.height); active.current = null; }, [resetKey]);
    function point(e) { const c = ref.current, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; }
    function start(e) { if (active.current !== null)
        return; e.preventDefault(); const c = ref.current; active.current = e.pointerId; c.setPointerCapture(e.pointerId); const ctx = c.getContext('2d'), [x, y] = point(e); ctx.strokeStyle = '#17313b'; ctx.fillStyle = '#17313b'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); }
    function move(e) { if (active.current !== e.pointerId)
        return; const ctx = ref.current.getContext('2d'); ctx.lineTo(...point(e)); ctx.stroke(); }
    function end(e) { if (active.current !== e.pointerId)
        return; active.current = null; onChange(ref.current.toDataURL('image/png')); }
    function clear() { const c = ref.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); active.current = null; onChange(''); }
    return <div className="signature-wrap"><canvas ref={ref} width={780} height={240} className="signature-canvas" aria-label="Área para assinar com o dedo ou mouse" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}/><button type="button" className="secondary-btn" onClick={clear}>Limpar assinatura</button></div>;
}
