'use client';
import { useRef, useState } from 'react';

export default function SignaturePad({ value, onChange, label }: { value: string; onChange: (signature: string) => void; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  };
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current; const p = point(event); if (!canvas || !p) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    canvas.setPointerCapture(event.pointerId); ctx.beginPath(); ctx.moveTo(p.x, p.y); setDrawing(true);
  };
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current; const p = point(event); if (!canvas || !p) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#172554'; ctx.lineTo(p.x, p.y); ctx.stroke(); onChange(canvas.toDataURL('image/png'));
  };
  const clear = () => { const canvas = canvasRef.current; const ctx = canvas?.getContext('2d'); if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); onChange(''); };
  return <div className="space-y-2"><div className="flex items-center justify-between"><span className="text-sm font-medium">{label}</span><button type="button" onClick={clear} className="text-xs text-purple-700">Clear signature</button></div><canvas ref={canvasRef} width={600} height={120} onPointerDown={start} onPointerMove={move} onPointerUp={() => setDrawing(false)} onPointerCancel={() => setDrawing(false)} className="h-24 w-full touch-none rounded-lg border bg-white" />{value && <span className="sr-only">Signature captured</span>}</div>;
}
