import React from 'react';
import { MapPin, Layers } from 'lucide-react';
import { LAND_PARCELS } from '../data/mockData';
import { LandParcel } from '../types';

interface ParkMapPickerProps {
  mapX: number;
  mapY: number;
  lng: number;
  lat: number;
  selectedParcelId?: string;
  editable?: boolean;
  compact?: boolean;
  onSelectPoint?: (data: {
    mapX: number;
    mapY: number;
    lng: number;
    lat: number;
    parcel?: LandParcel;
  }) => void;
}

export const ParkMapPicker: React.FC<ParkMapPickerProps> = ({
  mapX,
  mapY,
  lng,
  lat,
  selectedParcelId,
  editable = false,
  compact = false,
  onSelectPoint,
}) => {
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable || !onSelectPoint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(4, Math.min(96, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1))));
    const yPct = Math.max(6, Math.min(94, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1))));
    const nextLng = Number((118.74 + (xPct / 100) * 0.15).toFixed(4));
    const nextLat = Number((32.13 - (yPct / 100) * 0.1).toFixed(4));
    onSelectPoint({ mapX: xPct, mapY: yPct, lng: nextLng, lat: nextLat, parcel: undefined });
  };

  const handleParcelClick = (e: React.MouseEvent, parcel: LandParcel) => {
    e.stopPropagation();
    if (!editable || !onSelectPoint) return;
    onSelectPoint({
      mapX: parcel.x,
      mapY: parcel.y,
      lng: parcel.lng,
      lat: parcel.lat,
      parcel,
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs">
        <div className="flex items-center gap-2 text-slate-700 font-medium">
          <Layers className="w-3.5 h-3.5 text-gov-600" />
          <span>高新区产业空间与意向地块选址图</span>
          {editable && (
            <span className="text-gov-600 bg-gov-50 px-2 py-0.5 rounded border border-gov-200">
              点击地图打点定位，或点击地块直接关联
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400/70 border border-emerald-600" /> 可出让
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-300/80 border border-amber-600" /> 意向锁定
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 border border-slate-500" /> 已供地
          </span>
        </div>
      </div>

      <div className={`relative w-full ${compact ? 'h-56' : 'h-72'} bg-[#eef4fb]`}>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onClick={handleMapClick}
          className={`w-full h-full ${editable ? 'cursor-crosshair' : ''}`}
        >
          {/* Subtle Grid */}
          <defs>
            <pattern id="mapGrid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#dbe7f5" strokeWidth="0.35" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#mapGrid)" />

          {/* Functional Zones */}
          <rect x="6" y="25" width="34" height="32" rx="3" fill="#dbeafe" fillOpacity="0.45" stroke="#93c5fd" strokeWidth="0.4" strokeDasharray="1.5 1" />
          <rect x="54" y="24" width="39" height="54" rx="3" fill="#e0e7ff" fillOpacity="0.45" stroke="#818cf8" strokeWidth="0.4" strokeDasharray="1.5 1" />
          <rect x="34" y="6" width="34" height="22" rx="3" fill="#ccfbf1" fillOpacity="0.45" stroke="#5eead4" strokeWidth="0.4" strokeDasharray="1.5 1" />
          <rect x="16" y="62" width="34" height="28" rx="3" fill="#dcfce7" fillOpacity="0.5" stroke="#86efac" strokeWidth="0.4" strokeDasharray="1.5 1" />

          {/* River */}
          <path d="M 0 58 Q 28 53, 47 62 T 100 84" fill="none" stroke="#93c5fd" strokeWidth="2.8" strokeOpacity="0.65" />

          {/* Main Roads */}
          <path d="M 0 42 L 100 42" stroke="#ffffff" strokeWidth="1.6" />
          <path d="M 48 0 L 48 100" stroke="#ffffff" strokeWidth="1.6" />
          <path d="M 18 10 L 84 86" stroke="#ffffff" strokeWidth="1.1" strokeOpacity="0.8" />

          {/* Land Parcels */}
          {LAND_PARCELS.map((parcel) => {
            const isSelected = selectedParcelId === parcel.id;
            const fill =
              parcel.status === '可出让'
                ? '#34d399'
                : parcel.status === '意向锁定'
                ? '#fbbf24'
                : '#94a3b8';
            const stroke = isSelected
              ? '#1d4ed8'
              : parcel.status === '可出让'
              ? '#059669'
              : parcel.status === '意向锁定'
              ? '#d97706'
              : '#475569';
            return (
              <g
                key={parcel.id}
                onClick={(e) => handleParcelClick(e, parcel)}
                className={editable ? 'cursor-pointer' : ''}
              >
                <rect
                  x={parcel.x - 4.5}
                  y={parcel.y - 3.5}
                  width="9"
                  height="7"
                  rx="1"
                  fill={fill}
                  fillOpacity={isSelected ? 0.9 : 0.65}
                  stroke={stroke}
                  strokeWidth={isSelected ? 0.9 : 0.5}
                />
              </g>
            );
          })}
        </svg>

        {/* Zone Labels (HTML overlay for crisp Chinese text) */}
        <div className="pointer-events-none absolute inset-0 text-[11px] font-medium">
          <div className="absolute left-[8%] top-[27%] text-blue-800/75">高新西区·科创片区</div>
          <div className="absolute left-[56%] top-[26%] text-indigo-800/75">高新东区·智造片区</div>
          <div className="absolute left-[36%] top-[8%] text-teal-800/75">经开北区·临港片区</div>
          <div className="absolute left-[18%] top-[64%] text-emerald-800/75">南部生态产业园</div>

          {/* Parcel Codes */}
          {LAND_PARCELS.map((parcel) => (
            <button
              key={parcel.id}
              type="button"
              onClick={(e) => handleParcelClick(e, parcel)}
              style={{ left: `${parcel.x}%`, top: `${parcel.y}%` }}
              className={`${
                editable ? 'pointer-events-auto cursor-pointer hover:scale-105' : 'pointer-events-none'
              } absolute -translate-x-1/2 -translate-y-1/2 transition-transform`}
              title={`${parcel.name}（${parcel.areaMu}亩 · ${parcel.status}）`}
            >
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shadow-sm whitespace-nowrap ${
                  selectedParcelId === parcel.id
                    ? 'bg-gov-700 text-white ring-2 ring-white'
                    : 'bg-white/90 text-slate-700 border border-slate-300'
                }`}
              >
                {parcel.code.slice(-4)} · {parcel.areaMu}亩
              </span>
            </button>
          ))}

          {/* Active Location Marker */}
          <div
            style={{ left: `${mapX}%`, top: `${mapY}%` }}
            className="absolute -translate-x-1/2 -translate-y-full transition-all duration-200"
          >
            <div className="flex flex-col items-center">
              <div className="px-2 py-0.5 mb-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold shadow whitespace-nowrap">
                项目选址点
              </div>
              <MapPin className="w-6 h-6 text-rose-600 fill-rose-100 drop-shadow" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
        <div>
          自动记录坐标：
          <span className="font-mono font-semibold text-slate-800 ml-1">
            东经 {lng.toFixed(4)}° / 北纬 {lat.toFixed(4)}°
          </span>
        </div>
        {selectedParcelId && (
          <div className="text-gov-700 font-medium">
            已关联地块：{LAND_PARCELS.find((p) => p.id === selectedParcelId)?.name}
          </div>
        )}
      </div>
    </div>
  );
};
