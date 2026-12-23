import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

export function QrCode({ value, size = 104 }: { value: string; size?: number }) {
  const { count, modules } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    const cells: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) cells.push({ x, y });
      }
    }
    return { count: n, modules: cells };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${count} ${count}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code to join room`}
      style={{ display: 'block' }}
    >
      <rect width={count} height={count} fill="#ffffff" />
      {modules.map((m) => (
        <rect key={`${m.x}-${m.y}`} x={m.x} y={m.y} width={1} height={1} fill="#141312" />
      ))}
    </svg>
  );
}
