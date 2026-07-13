import React, { useState } from 'react';
import type { Fill, Gradient, Solid } from '../types';

interface ColorPickerProps {
  value: Fill;
  onChange: (value: Fill) => void;
  label: string;
}

const hexToRgba = (hex: string, alpha: number) => {
    if (!hex || !/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) return `rgba(0, 0, 0, ${alpha})`;
    let c = hex.substring(1).split('');
    if (c.length === 3) {
        c = [c[0], c[0], c[1], c[1], c[2], c[2]];
    }
    const i = parseInt(c.join(''), 16);
    const r = (i >> 16) & 255;
    const g = (i >> 8) & 255;
    const b = i & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getPreviewBackground = (value: Fill) => {
    if (value.type === 'solid') {
        return value.color;
    }
    const { angle, stops } = value;
    return `linear-gradient(${angle}deg, ${hexToRgba(stops[0].color, stops[0].opacity)}, ${hexToRgba(stops[1].color, stops[1].opacity)})`;
};


export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange, label }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const isGradient = value.type === 'gradient';

    const handleTypeChange = (type: 'solid' | 'gradient') => {
        if (type === 'solid' && isGradient) {
            onChange({ type: 'solid', color: (value as Gradient).stops[0].color });
        } else if (type === 'gradient' && !isGradient) {
            onChange({
                type: 'gradient',
                angle: 90,
                stops: [
                    { color: (value as Solid).color, opacity: 1 },
                    { color: '#ffffff', opacity: 1 },
                ],
            });
        }
    };

    const handleSolidColorChange = (color: string) => {
        onChange({ type: 'solid', color });
    };

    const handleGradientChange = (part: Partial<Gradient>) => {
        if (isGradient) {
            onChange({ ...value, ...part });
        }
    };

    const handleStopChange = (index: 0 | 1, stopPart: { color?: string; opacity?: number }) => {
        if (isGradient) {
            const newStops = [...(value as Gradient).stops] as [any, any];
            newStops[index] = { ...newStops[index], ...stopPart };
            handleGradientChange({ stops: newStops });
        }
    };

    const solidColor = !isGradient ? (value as Solid).color : '#000000';
    const gradient = isGradient ? (value as Gradient) : null;

    return (
        <div>
             <div 
                className="flex items-center justify-between p-1.5 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-lg cursor-pointer h-[38px]"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <span className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)]">{label}</span>
                <div 
                    className="w-20 h-5 rounded-sm border border-[var(--md-sys-color-outline)]" 
                    style={{ background: getPreviewBackground(value) }} 
                />
            </div>

            {isExpanded && (
                <div className="p-2 mt-1 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-lg space-y-3">
                    <div className="flex bg-[var(--md-sys-color-surface-container-high)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                        <button onClick={() => handleTypeChange('solid')} className={`flex-1 p-1.5 text-xs transition-colors ${!isGradient ? 'bg-[var(--md-sys-color-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-highest)]'}`}>Solid</button>
                        <button onClick={() => handleTypeChange('gradient')} className={`flex-1 p-1.5 text-xs transition-colors ${isGradient ? 'bg-[var(--md-sys-color-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-highest)]'}`}>Gradient</button>
                    </div>
                    
                    {isGradient && gradient ? (
                         <div className="space-y-3">
                            <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Angle</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range" min="0" max="360"
                                        value={gradient.angle}
                                        onChange={e => handleGradientChange({ angle: parseInt(e.target.value, 10) })}
                                        className="w-full"
                                    />
                                    <input
                                        type="number" value={gradient.angle}
                                        onChange={e => handleGradientChange({ angle: parseInt(e.target.value, 10) })}
                                        className="w-16 bg-[var(--md-sys-color-surface-container-high)] p-1 rounded-md border border-[var(--md-sys-color-outline-variant)] text-sm text-center"
                                    />
                                </div>
                            </div>
                            {[0, 1].map(i => (
                                <div key={i} className="space-y-2">
                                    <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block">Color {i + 1}</label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={gradient.stops[i].color}
                                            onChange={e => handleStopChange(i as 0 | 1, { color: e.target.value })}
                                            className="w-10 h-8 bg-transparent p-0 border-none rounded-md appearance-none cursor-pointer"
                                        />
                                        <div className="flex-grow">
                                            <input
                                                type="range" min="0" max="1" step="0.01"
                                                value={gradient.stops[i].opacity}
                                                onChange={e => handleStopChange(i as 0 | 1, { opacity: parseFloat(e.target.value) })}
                                                className="w-full"
                                            />
                                        </div>
                                        <span className="text-xs w-8 text-center">{Math.round(gradient.stops[i].opacity * 100)}%</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <input
                            type="color"
                            value={solidColor}
                            onChange={e => handleSolidColorChange(e.target.value)}
                            className="w-full bg-transparent p-0 h-8 rounded-lg border border-[var(--md-sys-color-outline-variant)] appearance-none cursor-pointer"
                        />
                    )}
                </div>
            )}
        </div>
    );
};