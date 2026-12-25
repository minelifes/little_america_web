import { useMemo } from "react";
import { code128 } from "../../coupons/code128";

export default function Barcode({ code, height }: { code: string; height: number }) {
  const { bars, width } = useMemo(() => code128(code), [code]);
  return (
    <svg
      viewBox={`0 0 ${width} 10`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Штрихкод ${code}`}
      style={{ display: "block", width: "100%", height }}
    >
      {bars.map(([x, w]) => (
        <rect key={x} x={x} width={w} height={10} fill="#000000" />
      ))}
    </svg>
  );
}
