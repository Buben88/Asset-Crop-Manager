import React, { useRef, useEffect } from 'react';
import type { Format, GlobalLayer } from '../types';
import { drawLayer } from '../canvasUtils';

interface OverviewProps {
  formats: Format[];
  globalLayers: GlobalLayer[];
  showSafeAreas: boolean;
  showCenterGuides: boolean;
  onFormatSelect: (formatId: string) => void;
}

export const Overview: React.FC<OverviewProps> = ({ formats, globalLayers, showSafeAreas, showCenterGuides, onFormatSelect }) => {
  return (
    <div className="flex-grow bg-[var(--md-sys-color-surface-container-low)] p-4 overflow-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {formats.map(format => (
          <FormatPreview
            key={format.id}
            format={format}
            globalLayers={globalLayers}
            showSafeAreas={showSafeAreas}
            showCenterGuides={showCenterGuides}
            onSelect={() => onFormatSelect(format.id)}
          />
        ))}
      </div>
    </div>
  );
};

interface FormatPreviewProps {
  format: Format;
  globalLayers: GlobalLayer[];
  showSafeAreas: boolean;
  showCenterGuides: boolean;
  onSelect: () => void;
}

const FormatPreview: React.FC<FormatPreviewProps> = ({ format, globalLayers, showSafeAreas, showCenterGuides, onSelect }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || globalLayers.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: formatWidth, height: formatHeight, imageState, safeArea } = format;

    const parentWidth = canvas.parentElement?.clientWidth || 300;
    canvas.width = parentWidth;
    canvas.height = parentWidth * (formatHeight / formatWidth);

    const canvasScale = canvas.width / formatWidth;

    ctx.fillStyle = '#201f25'; // --md-sys-color-surface-container
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(canvasScale, canvasScale);

    globalLayers.forEach(layer => {
        const layerState = imageState.layers.find(l => l.id === layer.id);
        if (!layerState) return;
        drawLayer(ctx, layer, layerState, false);
    });

    if (showSafeAreas) {
      ctx.fillStyle = 'rgba(255, 180, 171, 0.2)'; // Faint error color
      const top = safeArea.unit === '%' ? formatHeight * (safeArea.top / 100) : safeArea.top;
      const right = safeArea.unit === '%' ? formatWidth * (safeArea.right / 100) : safeArea.right;
      const bottom = safeArea.unit === '%' ? formatHeight * (safeArea.bottom / 100) : safeArea.bottom;
      const left = safeArea.unit === '%' ? formatWidth * (safeArea.left / 100) : safeArea.left;

      ctx.fillRect(0, 0, formatWidth, top);
      ctx.fillRect(0, formatHeight - bottom, formatWidth, bottom);
      ctx.fillRect(0, top, left, formatHeight - top - bottom);
      ctx.fillRect(formatWidth - right, top, right, formatHeight - top - bottom);
    }

    if (showCenterGuides) {
        ctx.strokeStyle = 'rgba(229, 225, 230, 0.5)'; // on-surface
        ctx.lineWidth = 1 / canvasScale;
        ctx.setLineDash([4 / canvasScale, 4 / canvasScale]);

        // Vertical line
        ctx.beginPath();
        ctx.moveTo(formatWidth / 2, 0);
        ctx.lineTo(formatWidth / 2, formatHeight);
        ctx.stroke();

        // Horizontal line
        ctx.beginPath();
        ctx.moveTo(0, formatHeight / 2);
        ctx.lineTo(formatWidth, formatHeight / 2);
        ctx.stroke();

        ctx.setLineDash([]); // Reset line dash
    }

    ctx.restore();
  }, [format, globalLayers, showSafeAreas, showCenterGuides]);

  const ringClass = format.masterVariantType ? 'ring-2 ring-[var(--md-sys-color-tertiary)]' : '';

  return (
    <div 
        className={`bg-[var(--md-sys-color-surface-container-high)] rounded-2xl p-3 flex flex-col gap-2 cursor-pointer hover:bg-[var(--md-sys-color-surface-container-highest)] transition-colors ${ringClass}`}
        onClick={onSelect}
    >
      <canvas ref={canvasRef} className="w-full rounded-lg" />
      <div className="text-center">
        <p className="font-bold text-[var(--md-sys-color-on-surface)]" title={format.name}>{format.name.length > 20 ? `${format.name.substring(0, 20)}...` : format.name}</p>
        <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">{format.width} x {format.height}px</p>
      </div>
    </div>
  );
};