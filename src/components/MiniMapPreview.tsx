import React from 'react';
import type { MapData, MapPin } from '../types';

interface MiniMapPreviewProps {
  mapData: MapData;
  pins: MapPin[];
  onOpenFullMap: (pinId: string) => void;
}

export const MiniMapPreview: React.FC<MiniMapPreviewProps> = ({
  mapData,
  pins,
  onOpenFullMap
}) => {
  if (pins.length === 0) return null;
  const primary = pins[0];
  const ingameLayer = mapData.maps?.find((m) => m.id === 'ingame');
  const imgName = ingameLayer ? ingameLayer.image : mapData.mapImage;
  const px = ingameLayer && primary.xInGame !== undefined ? primary.xInGame : primary.x;
  const py = ingameLayer && primary.yInGame !== undefined ? primary.yInGame : primary.y;

  // Zoomed 2.8x centered on the primary pin on the In-Game road map
  const zoom = 2.8;
  const shiftX = (50 - px) * zoom;
  const shiftY = (50 - py) * zoom;

  return (
    <div className="section-block">
      <div className="section-heading">
        <span>In-Game Map ({primary.fastTravel})</span>
        <button
          type="button"
          className="clear-filters-btn"
          onClick={() => onOpenFullMap(primary.id)}
        >
          Open full map
        </button>
      </div>
      <div
        className="minimap-box"
        onClick={() => onOpenFullMap(primary.id)}
        title="Click to open interactive Night City map"
      >
        <div
          className="minimap-stage"
          style={{
            transform: `translate(${shiftX}%, ${shiftY}%) scale(${zoom})`
          }}
        >
          <img
            src={`cp-map://${encodeURIComponent(imgName)}`}
            alt={`In-game map location for ${primary.label}`}
            className="minimap-img"
            draggable={false}
          />
          {pins.map((p) => {
            const x = ingameLayer && p.xInGame !== undefined ? p.xInGame : p.x;
            const y = ingameLayer && p.yInGame !== undefined ? p.yInGame : p.y;
            return (
              <div
                key={p.id}
                className="minimap-dot"
                style={{ left: `${x}%`, top: `${y}%` }}
              />
            );
          })}
        </div>
        <div className="minimap-caption">
          {primary.district} · Fast Travel: {primary.fastTravel}
        </div>
      </div>
    </div>
  );
};
