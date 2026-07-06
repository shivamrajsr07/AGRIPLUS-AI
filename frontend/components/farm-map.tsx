"use client";

type MapData = {
  center: [number, number];
  fields: { name: string; lat: number; lng: number; health: number }[];
  markets: { name: string; lat: number; lng: number; price: number }[];
  alerts: { name: string; lat: number; lng: number; risk: number }[];
};

export function FarmMap({ data }: { data: MapData }) {
  const points = [
    ...data.fields.map((item, index) => ({
      kind: "Field",
      label: item.name,
      value: `Health ${item.health}%`,
      tone: "bg-emerald-600",
      x: 26 + index * 22,
      y: 34 + index * 18,
    })),
    ...data.markets.map((item, index) => ({
      kind: "Market",
      label: item.name,
      value: `Rs ${item.price}/qtl`,
      tone: "bg-amber-500",
      x: 66 + index * 8,
      y: 42 + index * 12,
    })),
    ...data.alerts.map((item, index) => ({
      kind: "Alert",
      label: item.name,
      value: `Risk ${item.risk}%`,
      tone: "bg-rose-500",
      x: 48 + index * 12,
      y: 64,
    })),
  ];

  return (
    <div className="farm-map">
      <div className="farm-map-grid" />
      <div className="farm-road farm-road-a" />
      <div className="farm-road farm-road-b" />
      <div className="farm-water" />
      <div className="farm-center">
        <span>Center</span>
        <strong>{data.center[0].toFixed(2)}, {data.center[1].toFixed(2)}</strong>
      </div>
      {points.map((point) => (
        <button
          key={`${point.kind}-${point.label}`}
          className="map-marker group"
          style={{ left: `${point.x}%`, top: `${point.y}%` }}
          title={`${point.kind}: ${point.label} - ${point.value}`}
        >
          <span className={`map-dot ${point.tone}`} />
          <span className="map-popover">
            <span className="block text-xs font-black uppercase tracking-[0.18em] text-slate-500">{point.kind}</span>
            <span className="block font-black text-slate-950">{point.label}</span>
            <span className="block text-sm font-semibold text-slate-600">{point.value}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
