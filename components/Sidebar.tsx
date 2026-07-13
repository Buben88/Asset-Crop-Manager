import React, { useRef, useState, useEffect, useCallback } from 'react';
import type { Format, NamingConvention, Preset, PresetFormat, GlobalLayer, AnchorSettings, TextStyle, LayerState, ShapeStyle, Fill, TextShadow, AnchorConfig } from '../types';
import { PlusIcon, TrashIcon, DownloadIcon, UploadIcon, ExportIcon, Bars3Icon, ChevronDownIcon, TextIcon, BoldIcon, ItalicIcon, AlignLeftIcon, AlignCenterIcon, AlignRightIcon, UppercaseIcon, LowercaseIcon, ImagePlusIcon, TextPlusIcon, SquareIcon, LandscapeIcon, PortraitIcon, ArrowPathIcon, DocumentDuplicateIcon, LinkIcon, ChainBrokenIcon, VerticalAlignTopIcon, VerticalAlignMiddleIcon, VerticalAlignBottomIcon, ShapeIcon, RectangleIcon, EllipseIcon, UnderlineIcon } from './Icons';
import { ColorPicker } from './ColorPicker';
import { socialPresets, bannerPresets } from '../presets';
import { drawLayer } from '../canvasUtils';

interface SidebarProps {
  formats: Format[];
  setFormats: React.Dispatch<React.SetStateAction<Format[]>>;
  activeFormatId: string | null;
  setActiveFormatId: React.Dispatch<React.SetStateAction<string | null>>;
  activeMasterVariantType: 'square' | 'landscape' | 'portrait';
  onSwitchMasterVariant: (type: 'square' | 'landscape' | 'portrait') => void;
  namingConvention: NamingConvention;
  setNamingConvention: React.Dispatch<React.SetStateAction<NamingConvention>>;
  globalLayers: GlobalLayer[];
  onAddImageLayer: (file: File) => void;
  onAddTextLayer: () => void;
  onAddShapeLayer: () => void;
  onRemoveLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onReorderLayers: (dragId: string, dropId: string) => void;
  onUpdateLayer: (id: string, updatedFields: Partial<GlobalLayer>) => void;
  onUpdateLayerState: (layerId: string, stateUpdate: Partial<LayerState>) => void;
  onUpdateLayerStyle: (layerId: string, styleUpdate: Partial<TextStyle>) => void;
  onUpdateLayerShapeStyle: (layerId: string, styleUpdate: Partial<ShapeStyle>) => void;
  onReplaceLayerImage: (id: string, file: File) => void;
  onUpdateLayerAnchor: (layerId: string, settings: AnchorSettings) => void;
  onExport: () => void;
  isExporting: boolean;
  selection: string[];
  // FIX: Updated the type definition for the `setSelection` prop to correctly accept a state update function.
  setSelection: React.Dispatch<React.SetStateAction<string[]>>;
  originalImage: HTMLImageElement | null;
  onAddNewFormat: (preset?: PresetFormat) => void;
  onDeleteFormat: (id: string) => void;
  onUpdateFormat: (id: string, updatedFields: Partial<Format>) => void;
  onUpdateMasterFormatsFromSquare: (newDim: number) => void;
  activeFormat: Format | undefined;
}

const DebounceInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { onDebouncedChange: (value: string) => void; delay?: number }> = ({ onDebouncedChange, delay = 500, ...props }) => {
    const [value, setValue] = useState(props.value || '');
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
        setValue(props.value || '');
    }, [props.value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setValue(newValue);

        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }

        timerRef.current = window.setTimeout(() => {
            onDebouncedChange(newValue);
        }, delay);
    };

    return <input {...props} value={value} onChange={handleChange} />;
};


export const Sidebar: React.FC<SidebarProps> = ({
  formats,
  activeFormatId,
  setActiveFormatId,
  activeMasterVariantType,
  onSwitchMasterVariant,
  namingConvention,
  setNamingConvention,
  globalLayers,
  onAddImageLayer,
  onAddTextLayer,
  onAddShapeLayer,
  onRemoveLayer,
  onDuplicateLayer,
  onReorderLayers,
  onUpdateLayer,
  onUpdateLayerState,
  onUpdateLayerStyle,
  onUpdateLayerShapeStyle,
  onReplaceLayerImage,
  onUpdateLayerAnchor,
  onExport,
  isExporting,
  selection,
  setSelection,
  originalImage,
  onAddNewFormat,
  onDeleteFormat,
  onUpdateFormat,
  onUpdateMasterFormatsFromSquare,
  activeFormat,
}) => {
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const activeFormatFromList = formats.find(f => f.id === activeFormatId);
  const [isPresetMenuOpen, setIsPresetMenuOpen] = useState(false);
  const presetMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (presetMenuRef.current && !presetMenuRef.current.contains(event.target as Node)) {
            setIsPresetMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [presetMenuRef]);

  const handlePresetSelect = (preset: PresetFormat) => {
    onAddNewFormat(preset);
    setIsPresetMenuOpen(false);
  }

  const handleBulkPresetAdd = (presets: PresetFormat[], groupName: string, isSocial: boolean) => {
    presets.forEach(preset => {
      const newName = isSocial ? `${groupName} ${preset.name}` : preset.name;
      onAddNewFormat({ ...preset, name: newName });
    });
    setIsPresetMenuOpen(false);
  };

  const handleOverlayFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onAddImageLayer(file);
    }
    event.target.value = ''; // Reset input
  };
  
  const handleLayerSelect = (e: React.MouseEvent, layerId: string) => {
    if (e.shiftKey) {
        setSelection(prev => {
            if (prev.includes(layerId)) {
                return prev.filter(id => id !== layerId);
            } else {
                return [...prev, layerId];
            }
        });
    } else {
        setSelection([layerId]);
    }
  };

  return (
    <aside className="w-full md:w-96 bg-[var(--md-sys-color-surface-container)] flex flex-col h-full border-l border-[var(--md-sys-color-outline-variant)]">
      <div className="flex-grow p-4 overflow-y-auto">
        <div className="space-y-6">
          <div>
            <div className="space-y-3">
              {globalLayers.length > 0 && (
                <MasterFormatSwitcher
                  activeMasterVariantType={activeMasterVariantType}
                  onSwitch={onSwitchMasterVariant}
                  formats={formats}
                  onUpdateMasterFormatsFromSquare={onUpdateMasterFormatsFromSquare}
                  onUpdateFormat={onUpdateFormat}
                />
              )}
              {formats.filter(f => !f.masterVariantType).map((format) => (
                <FormatItem
                  key={format.id}
                  format={format}
                  isActive={format.id === activeFormatId}
                  onSelect={() => setActiveFormatId(format.id)}
                  onUpdate={onUpdateFormat}
                  onDelete={onDeleteFormat}
                  globalLayers={globalLayers}
                />
              ))}
            </div>
            <div className="mt-4 flex shadow-lg rounded-full">
                <button
                    onClick={() => onAddNewFormat()}
                    className="flex-grow flex items-center justify-center gap-2 px-6 py-3 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-90 rounded-l-full font-medium transition-opacity disabled:bg-[var(--md-sys-color-surface-container-highest)] disabled:text-[var(--md-sys-color-on-surface-variant)] disabled:cursor-not-allowed"
                    disabled={globalLayers.length === 0}
                >
                    Add Format
                </button>
                <div className="relative" ref={presetMenuRef}>
                    <button
                        onClick={() => setIsPresetMenuOpen(prev => !prev)}
                        className="h-full px-4 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-90 rounded-r-full disabled:bg-[var(--md-sys-color-surface-container-highest)] disabled:cursor-not-allowed flex items-center border-l border-[var(--md-sys-color-on-primary)]/20"
                        disabled={globalLayers.length === 0}
                        aria-label="Add format from preset"
                    >
                        <ChevronDownIcon className={`text-xl transition-transform ${isPresetMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isPresetMenuOpen && (
                        <div className="absolute top-full right-0 mt-2 w-80 bg-[var(--md-sys-color-surface-container-high)] rounded-2xl shadow-lg z-30 border border-[var(--md-sys-color-outline-variant)] max-h-[70vh] overflow-y-auto">
                            <div className="p-2">
                                <h4 className="text-xs font-bold text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wider px-2 pb-1">Social Media</h4>
                                {Object.entries(socialPresets).map(([platform, presets], index) => (
                                    <div key={platform} className={`pt-2 ${index > 0 ? 'mt-2 border-t border-[var(--md-sys-color-outline-variant)]/50' : ''}`}>
                                        <h5 className="px-2 py-1 text-sm font-semibold text-[var(--md-sys-color-on-surface)]">{platform}</h5>
                                        <ul>
                                            <li>
                                                <button 
                                                    onClick={() => handleBulkPresetAdd(presets, platform, true)}
                                                    className="w-full text-left px-2 py-1.5 text-sm font-semibold text-[var(--md-sys-color-primary)] rounded-lg hover:bg-[var(--md-sys-color-primary)] hover:text-[var(--md-sys-color-on-primary)]"
                                                >
                                                    Bulk Generation
                                                </button>
                                            </li>
                                            {presets.map(preset => (
                                                <li key={`${platform}-${preset.name}`}>
                                                    <button 
                                                        onClick={() => handlePresetSelect({ ...preset, name: `${platform} ${preset.name}` })} 
                                                        className="w-full text-left pl-4 pr-2 py-1.5 text-sm rounded-lg hover:bg-[var(--md-sys-color-primary)] hover:text-[var(--md-sys-color-on-primary)] flex justify-between"
                                                    >
                                                        <span>{preset.name}</span>
                                                        <span className="text-[var(--md-sys-color-on-surface-variant)]">{preset.width}x{preset.height}</span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                            <div className="p-2 border-t border-[var(--md-sys-color-outline-variant)]">
                                <h4 className="text-xs font-bold text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wider px-2 pb-1">Banner Ads</h4>
                                {Object.entries(bannerPresets).map(([group, presets], index) => (
                                    <div key={group} className={`pt-2 ${index > 0 ? 'mt-2 border-t border-[var(--md-sys-color-outline-variant)]/50' : ''}`}>
                                        <h5 className="px-2 py-1 text-sm font-semibold text-[var(--md-sys-color-on-surface)]">{group}</h5>
                                        <ul>
                                            <li>
                                                <button 
                                                    onClick={() => handleBulkPresetAdd(presets, group, false)}
                                                    className="w-full text-left px-2 py-1.5 text-sm font-semibold text-[var(--md-sys-color-primary)] rounded-lg hover:bg-[var(--md-sys-color-primary)] hover:text-[var(--md-sys-color-on-primary)]"
                                                >
                                                    Bulk Generation
                                                </button>
                                            </li>
                                            {presets.map(preset => (
                                                <li key={preset.name}>
                                                    <button onClick={() => handlePresetSelect(preset)} className="w-full text-left pl-4 pr-2 py-1.5 text-sm rounded-lg hover:bg-[var(--md-sys-color-primary)] hover:text-[var(--md-sys-color-on-primary)] flex justify-between">
                                                        <span>{preset.name}</span>
                                                        <span className="text-[var(--md-sys-color-on-surface-variant)]">{preset.width}x{preset.height}</span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
          </div>

          <div className="border-t border-[var(--md-sys-color-outline-variant)] pt-6">
            <h3 className="text-lg font-semibold mb-3 px-1">Layers</h3>
            <div className="space-y-2">
                {[...globalLayers].reverse().map(layer => (
                    <LayerItem 
                        key={layer.id}
                        layer={layer}
                        isSelected={selection.includes(layer.id)}
                        isMultiSelect={selection.length > 1}
                        activeFormat={activeFormat}
                        onSelect={(e) => handleLayerSelect(e, layer.id)}
                        onRemove={onRemoveLayer}
                        onDuplicateLayer={onDuplicateLayer}
                        onReorder={onReorderLayers}
                        onUpdateLayer={onUpdateLayer}
                        onUpdateLayerState={onUpdateLayerState}
                        onUpdateLayerStyle={onUpdateLayerStyle}
                        onUpdateLayerShapeStyle={onUpdateLayerShapeStyle}
                        onReplaceLayerImage={onReplaceLayerImage}
                        onUpdateLayerAnchor={onUpdateLayerAnchor}
                    />
                ))}
            </div>
             <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                    onClick={() => overlayInputRef.current?.click()}
                    className="py-2.5 bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] hover:opacity-90 rounded-xl font-medium transition-opacity text-center"
                    aria-label="Add Image Layer"
                >
                    Image
                </button>
                <button
                    onClick={onAddTextLayer}
                    className="py-2.5 bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] hover:opacity-90 rounded-xl font-medium transition-opacity text-center"
                    aria-label="Add Text Layer"
                >
                    Text
                </button>
                 <button
                    onClick={onAddShapeLayer}
                    className="py-2.5 bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] hover:opacity-90 rounded-xl font-medium transition-opacity text-center"
                    aria-label="Add Shape Layer"
                >
                    Shape
                </button>
            </div>
             <input type="file" accept="image/png, image/jpeg" ref={overlayInputRef} onChange={handleOverlayFileChange} className="hidden" />
          </div>
          
          <div className="border-t border-[var(--md-sys-color-outline-variant)] pt-6">
            <h3 className="text-lg font-semibold mb-3 px-1">Export</h3>
            <div className="mb-4">
                <label className="text-sm font-medium mb-2 block px-1" htmlFor="naming-convention-input">Naming Convention</label>
                <input
                  id="naming-convention-input"
                  type="text"
                  value={namingConvention.pattern}
                  onChange={(e) => setNamingConvention({ pattern: e.target.value })}
                  className="w-full bg-[var(--md-sys-color-surface-container-highest)] border-b-2 border-b-[var(--md-sys-color-on-surface-variant)] rounded-t-lg px-4 py-3 focus:outline-none focus:border-b-[var(--md-sys-color-primary)] transition-colors"
                />
            </div>
             <button
                onClick={onExport}
                disabled={!originalImage || formats.length === 0 || isExporting}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] rounded-full font-medium transition-opacity hover:opacity-90 disabled:bg-[var(--md-sys-color-surface-container-highest)] disabled:text-[var(--md-sys-color-on-surface-variant)] disabled:cursor-not-allowed shadow-lg"
            >
                <ExportIcon className="text-xl" />
                {isExporting ? 'Exporting...' : 'Export All'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

const MasterFormatSwitcher: React.FC<{
    activeMasterVariantType: 'square' | 'landscape' | 'portrait';
    onSwitch: (type: 'square' | 'landscape' | 'portrait') => void;
    formats: Format[];
    onUpdateMasterFormatsFromSquare: (newDim: number) => void;
    onUpdateFormat: (id: string, updatedFields: Partial<Format>) => void;
}> = ({ activeMasterVariantType, onSwitch, formats, onUpdateMasterFormatsFromSquare, onUpdateFormat }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    
    const masterSquare = formats.find(f => f.masterVariantType === 'square');
    const masterLandscape = formats.find(f => f.masterVariantType === 'landscape');
    const masterPortrait = formats.find(f => f.masterVariantType === 'portrait');
    
    const handleSquareChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newDim = parseInt(e.target.value, 10) || 0;
        onUpdateMasterFormatsFromSquare(newDim);
    };
    
    return (
        <div className="bg-[var(--md-sys-color-tertiary-container)]/30 p-3 rounded-2xl ring-1 ring-[var(--md-sys-color-tertiary-container)]">
            <div className="flex items-center justify-between">
                <h4 className="font-bold text-lg text-[var(--md-sys-color-on-tertiary-container)]">Master Formats</h4>
                <button onClick={() => setIsExpanded(!isExpanded)} className="p-1 text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]" aria-label="Toggle master format details">
                    <ChevronDownIcon className={`text-xl transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </button>
            </div>
            <div className="flex items-center justify-around gap-2 bg-[var(--md-sys-color-surface-container)] p-1 mt-2 rounded-xl">
                 <button onClick={() => onSwitch('square')} className={`p-2 rounded-lg transition-colors w-full ${activeMasterVariantType === 'square' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Master 1:1"><SquareIcon className="text-xl mx-auto"/></button>
                 <button onClick={() => onSwitch('landscape')} className={`p-2 rounded-lg transition-colors w-full ${activeMasterVariantType === 'landscape' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Master 16:9"><LandscapeIcon className="text-xl mx-auto"/></button>
                 <button onClick={() => onSwitch('portrait')} className={`p-2 rounded-lg transition-colors w-full ${activeMasterVariantType === 'portrait' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Master 9:16"><PortraitIcon className="text-xl mx-auto"/></button>
            </div>
            {isExpanded && masterSquare && masterLandscape && masterPortrait && (
                 <div className="mt-3 pt-3 border-t border-[var(--md-sys-color-tertiary-container)]/30 space-y-4">
                    <div className="space-y-3">
                        <label className="text-sm font-semibold text-[var(--md-sys-color-on-surface)] block" htmlFor={`master-sq-w`}>Square (1:1)</label>
                        <div className="grid grid-cols-2 gap-3">
                             <input type="number" id={`master-sq-w`} value={masterSquare.width} onChange={handleSquareChange} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm" placeholder="Width"/>
                             <input type="number" value={masterSquare.height} readOnly className="w-full bg-[var(--md-sys-color-surface-container)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-[var(--md-sys-color-on-surface-variant)]" placeholder="Height"/>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">Safe Area</h4>
                                <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                                    <button onClick={() => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, unit: 'px' }})} className={`px-3 py-1 text-xs ${masterSquare.safeArea.unit === 'px' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>px</button>
                                    <button onClick={() => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, unit: '%' }})} className={`px-3 py-1 text-xs ${masterSquare.safeArea.unit === '%' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>%</button>
                                </div>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <input type="number" placeholder="T" value={masterSquare.safeArea.top} onChange={e => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, top: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Top Safe Area"/>
                                <input type="number" placeholder="R" value={masterSquare.safeArea.right} onChange={e => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, right: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Right Safe Area"/>
                                <input type="number" placeholder="B" value={masterSquare.safeArea.bottom} onChange={e => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, bottom: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Bottom Safe Area"/>
                                <input type="number" placeholder="L" value={masterSquare.safeArea.left} onChange={e => onUpdateFormat(masterSquare.id, { safeArea: { ...masterSquare.safeArea, left: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Left Safe Area"/>
                            </div>
                        </div>
                    </div>
                     <div className="space-y-3 pt-4 border-t border-[var(--md-sys-color-outline-variant)]">
                        <label className="text-sm font-semibold text-[var(--md-sys-color-on-surface)] block">Landscape (16:9)</label>
                        <div className="grid grid-cols-2 gap-3">
                            <input type="number" value={masterLandscape.width} readOnly className="w-full bg-[var(--md-sys-color-surface-container)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-[var(--md-sys-color-on-surface-variant)]" placeholder="Width"/>
                            <input type="number" value={masterLandscape.height} readOnly className="w-full bg-[var(--md-sys-color-surface-container)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-[var(--md-sys-color-on-surface-variant)]" placeholder="Height"/>
                        </div>
                        <div>
                           <div className="flex justify-between items-center mb-2">
                                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">Safe Area</h4>
                                <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                                    <button onClick={() => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, unit: 'px' }})} className={`px-3 py-1 text-xs ${masterLandscape.safeArea.unit === 'px' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>px</button>
                                    <button onClick={() => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, unit: '%' }})} className={`px-3 py-1 text-xs ${masterLandscape.safeArea.unit === '%' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>%</button>
                                </div>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <input type="number" placeholder="T" value={masterLandscape.safeArea.top} onChange={e => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, top: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Top Safe Area"/>
                                <input type="number" placeholder="R" value={masterLandscape.safeArea.right} onChange={e => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, right: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Right Safe Area"/>
                                <input type="number" placeholder="B" value={masterLandscape.safeArea.bottom} onChange={e => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, bottom: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Bottom Safe Area"/>
                                <input type="number" placeholder="L" value={masterLandscape.safeArea.left} onChange={e => onUpdateFormat(masterLandscape.id, { safeArea: { ...masterLandscape.safeArea, left: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Left Safe Area"/>
                            </div>
                        </div>
                    </div>
                     <div className="space-y-3 pt-4 border-t border-[var(--md-sys-color-outline-variant)]">
                        <label className="text-sm font-semibold text-[var(--md-sys-color-on-surface)] block">Portrait (9:16)</label>
                        <div className="grid grid-cols-2 gap-3">
                             <input type="number" value={masterPortrait.width} readOnly className="w-full bg-[var(--md-sys-color-surface-container)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-[var(--md-sys-color-on-surface-variant)]" placeholder="Width"/>
                             <input type="number" value={masterPortrait.height} readOnly className="w-full bg-[var(--md-sys-color-surface-container)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-[var(--md-sys-color-on-surface-variant)]" placeholder="Height"/>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">Safe Area</h4>
                                <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                                    <button onClick={() => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, unit: 'px' }})} className={`px-3 py-1 text-xs ${masterPortrait.safeArea.unit === 'px' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>px</button>
                                    <button onClick={() => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, unit: '%' }})} className={`px-3 py-1 text-xs ${masterPortrait.safeArea.unit === '%' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>%</button>
                                </div>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <input type="number" placeholder="T" value={masterPortrait.safeArea.top} onChange={e => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, top: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Top Safe Area"/>
                                <input type="number" placeholder="R" value={masterPortrait.safeArea.right} onChange={e => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, right: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Right Safe Area"/>
                                <input type="number" placeholder="B" value={masterPortrait.safeArea.bottom} onChange={e => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, bottom: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Bottom Safe Area"/>
                                <input type="number" placeholder="L" value={masterPortrait.safeArea.left} onChange={e => onUpdateFormat(masterPortrait.id, { safeArea: { ...masterPortrait.safeArea, left: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-high)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Left Safe Area"/>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

interface FormatItemProps {
    format: Format;
    isActive: boolean;
    onSelect: () => void;
    onUpdate: (id: string, updatedFields: Partial<Format>) => void;
    onDelete: (id: string) => void;
    globalLayers: GlobalLayer[];
}

const FormatItem: React.FC<FormatItemProps> = ({ format, isActive, onSelect, onUpdate, onDelete, globalLayers }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [estimatedSize, setEstimatedSize] = useState('');
    const [isCalculatingQuality, setIsCalculatingQuality] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const calculationController = useRef<AbortController | null>(null);
    
    const getCanvasBlob = useCallback((quality: number): Promise<Blob | null> => {
        return new Promise((resolve) => {
            const offscreenCanvas = document.createElement('canvas');
            offscreenCanvas.width = format.width;
            offscreenCanvas.height = format.height;
            const ctx = offscreenCanvas.getContext('2d', { alpha: false });
            if (!ctx) return resolve(null);

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, format.width, format.height);

            globalLayers.forEach(layer => {
                const layerState = format.imageState.layers.find(l => l.id === layer.id);
                if (!layerState) return;
                drawLayer(ctx, layer, layerState);
            });
            offscreenCanvas.toBlob(resolve, 'image/jpeg', quality / 100);
        });
    }, [format, globalLayers]);
    
    const findQualityForTargetSize = useCallback(async (targetKB: number, signal: AbortController['signal']) => {
        setIsCalculatingQuality(true);
        const targetBytes = targetKB * 1024;
        let low = 1, high = 100, bestQuality = 95;
        let closestBlob: Blob | null = null;
    
        for (let i = 0; i < 7; i++) { // 7 iterations for binary search is enough for 1-100 range
             if (signal.aborted) {
                setIsCalculatingQuality(false);
                return;
            }
            const mid = Math.round((low + high) / 2);
            const blob = await getCanvasBlob(mid);
            if (!blob) break;
    
            if (Math.abs(blob.size - targetBytes) < Math.abs((closestBlob?.size || Infinity) - targetBytes)) {
                closestBlob = blob;
                bestQuality = mid;
            }
    
            if (blob.size > targetBytes) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }
        
        onUpdate(format.id, { quality: bestQuality });
        setIsCalculatingQuality(false);
    }, [getCanvasBlob, onUpdate, format.id]);
    
    const handleTargetSizeChange = (value: string) => {
        const newSize = parseInt(value, 10);
        if (calculationController.current) {
            calculationController.current.abort();
        }
        onUpdate(format.id, { targetSizeKB: isNaN(newSize) ? undefined : newSize });
        if (!isNaN(newSize) && newSize > 0) {
            calculationController.current = new AbortController();
            findQualityForTargetSize(newSize, calculationController.current.signal);
        }
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || globalLayers.length === 0) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const { width, height, imageState } = format;
        if (width === 0 || height === 0) return;
        canvas.width = 100;
        canvas.height = 100 * (height / width);
        ctx.fillStyle = '#27272a'; // zinc-800
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const scale = canvas.width / width;
        ctx.save();
        ctx.scale(scale, scale);
        globalLayers.forEach(layer => {
            const layerState = imageState.layers.find(ls => ls.id === layer.id);
            if(!layerState) return;
            drawLayer(ctx, layer, layerState, false);
        });
        ctx.restore();
    }, [format, globalLayers]);
    
    useEffect(() => {
        let isMounted = true;
        const updateEstimatedSize = async () => {
            if (!isActive || globalLayers.length === 0) return;
            const blob = await getCanvasBlob(format.quality);
            if (isMounted && blob) {
                setEstimatedSize((blob.size / 1024).toFixed(1));
            } else if (isMounted) {
                setEstimatedSize('N/A');
            }
        };
        const handler = setTimeout(updateEstimatedSize, 250);
        return () => {
            isMounted = false;
            clearTimeout(handler);
        };
    }, [format, globalLayers, isActive, getCanvasBlob]);

    const isMaster = !!format.masterVariantType;
    const bgClass = isActive ? 'bg-[var(--md-sys-color-primary-container)]' : 'bg-[var(--md-sys-color-surface-container-high)] hover:bg-[var(--md-sys-color-surface-container-highest)]';
    let ringClass = isActive ? 'ring-2 ring-[var(--md-sys-color-primary)]' : 'ring-1 ring-transparent';
    
    return (
        <div className={`group relative p-3 rounded-2xl transition-all duration-200 ${bgClass} ${ringClass}`}>
            <div className="flex items-start gap-4">
                <canvas ref={canvasRef} className="w-16 h-16 bg-[var(--md-sys-color-surface-container)] rounded-lg flex-shrink-0 object-cover cursor-pointer" onClick={onSelect} />
                <div className="flex-grow cursor-pointer pt-1" onClick={onSelect}>
                    <div className="flex items-center gap-2 mb-1">
                        {isEditing ? (
                            <input
                                type="text"
                                value={format.name}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => onUpdate(format.id, { name: e.target.value })}
                                onBlur={() => setIsEditing(false)}
                                onKeyDown={(e) => e.key === 'Enter' && setIsEditing(false)}
                                className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-1 rounded text-lg font-bold"
                                autoFocus
                            />
                        ) : (
                            <h4 className={`font-bold text-lg ${isActive ? 'text-[var(--md-sys-color-on-primary-container)]' : 'text-[var(--md-sys-color-on-surface)]'}`} onDoubleClick={() => setIsEditing(true)} title={`${format.name} (Double-click to rename)`}>{format.name.length > 10 ? `${format.name.substring(0, 10)}...` : format.name}</h4>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">{format.width} x {format.height}px</p>
                    </div>
                </div>
            </div>
            
             {!isMaster && (
                <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(format.id); }} 
                    className="absolute top-2 right-2 p-1.5 text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-error)] bg-transparent hover:bg-[var(--md-sys-color-error)]/10 rounded-full transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Delete format ${format.name}`}
                >
                    <TrashIcon className="text-base" />
                </button>
             )}

             {isActive && (
                <div className="mt-4 pt-4 border-t border-[var(--md-sys-color-outline-variant)]/50 space-y-4">
                    {!isMaster && (
                         <div>
                             <div className={`grid grid-cols-4 gap-1 rounded-full overflow-hidden border border-[var(--md-sys-color-outline-variant)]`}>
                                {(['square', 'landscape', 'portrait'] as const).map(type => {
                                    const Icon = { square: SquareIcon, landscape: LandscapeIcon, portrait: PortraitIcon }[type];
                                    return <button 
                                        key={type} 
                                        onClick={() => onUpdate(format.id, { sourceMaster: type })}
                                        className={`p-1.5 transition-colors ${format.sourceMaster === type && !format.isDetached ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]' : `bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-bright)]`} ${format.isDetached ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        disabled={!!format.isDetached}
                                        aria-label={`Source: ${type}`}
                                    ><Icon className="text-base mx-auto"/></button>
                                })}
                                <button 
                                    onClick={() => onUpdate(format.id, { isDetached: !format.isDetached })} 
                                    className={`p-1.5 transition-colors ${format.isDetached ? 'bg-red-800 hover:bg-red-700' : `bg-[var(--md-sys-color-surface-container-highest)] hover:bg-[var(--md-sys-color-surface-bright)]`}`} 
                                    aria-label={format.isDetached ? 'Link to master' : 'Detach from master'}
                                >
                                    {format.isDetached ? <ChainBrokenIcon className="text-xl mx-auto text-red-300"/> : <LinkIcon className="text-xl mx-auto text-[var(--md-sys-color-on-surface-variant)]"/>}
                                </button>
                            </div>
                        </div>
                    )}
                    <div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="relative">
                                <label htmlFor={`format-width-${format.id}`} className="sr-only">Width</label>
                                <input id={`format-width-${format.id}`} type="number" value={format.width} onChange={(e) => onUpdate(format.id, { width: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 pr-14 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm" disabled={isMaster}/>
                                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Width</span>
                            </div>
                            <div className="relative">
                                <label htmlFor={`format-height-${format.id}`} className="sr-only">Height</label>
                                <input id={`format-height-${format.id}`} type="number" value={format.height} onChange={(e) => onUpdate(format.id, { height: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 pr-16 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm" disabled={isMaster}/>
                                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Height</span>
                            </div>
                        </div>
                    </div>
                     <div>
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)]">Safe Area</h4>
                            <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                                <button onClick={() => onUpdate(format.id, { safeArea: { ...format.safeArea, unit: 'px' }})} className={`px-3 py-1 text-xs ${format.safeArea.unit === 'px' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>px</button>
                                <button onClick={() => onUpdate(format.id, { safeArea: { ...format.safeArea, unit: '%' }})} className={`px-3 py-1 text-xs ${format.safeArea.unit === '%' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>%</button>
                            </div>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                            <input type="number" placeholder="T" value={format.safeArea.top} onChange={e => onUpdate(format.id, { safeArea: { ...format.safeArea, top: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Top Safe Area"/>
                            <input type="number" placeholder="R" value={format.safeArea.right} onChange={e => onUpdate(format.id, { safeArea: { ...format.safeArea, right: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Right Safe Area"/>
                            <input type="number" placeholder="B" value={format.safeArea.bottom} onChange={e => onUpdate(format.id, { safeArea: { ...format.safeArea, bottom: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Bottom Safe Area"/>
                            <input type="number" placeholder="L" value={format.safeArea.left} onChange={e => onUpdate(format.id, { safeArea: { ...format.safeArea, left: Number(e.target.value) }})} className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-center" aria-label="Left Safe Area"/>
                        </div>
                    </div>
                    <div>
                        <label htmlFor={`target-size-${format.id}`} className="sr-only">Target Size (KB)</label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Size</span>
                             <DebounceInput
                                id={`target-size-${format.id}`}
                                type="number"
                                value={format.targetSizeKB}
                                onDebouncedChange={handleTargetSizeChange}
                                placeholder={estimatedSize}
                                className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-2 pl-[50px] pr-10 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm text-right"
                                aria-label={`Quality will be adjusted to meet target size. Current quality: ${format.quality}%.`}
                            />
                            <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">KB</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const TextControlPanel: React.FC<{
    textStyle: TextStyle;
    text: string;
    onTextStyleChange: (style: Partial<TextStyle>) => void;
    onTextChange: (text: string) => void;
}> = ({ textStyle, text, onTextStyleChange, onTextChange }) => {
    const shadow = textStyle.shadow;

    const handleShadowChange = (shadowProps: Partial<TextShadow>) => {
        const defaultShadow: TextShadow = { color: '#000000', blur: 5, offsetX: 2, offsetY: 2, opacity: 0.5 };
        onTextStyleChange({ shadow: { ...(textStyle.shadow || defaultShadow), ...shadowProps } });
    };

    const toggleShadow = () => {
        if (textStyle.shadow) {
            onTextStyleChange({ shadow: undefined });
        } else {
            onTextStyleChange({
                shadow: { color: '#000000', blur: 5, offsetX: 2, offsetY: 2, opacity: 0.5 }
            });
        }
    };
    
    return (
        <div className="space-y-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
            <div>
                <label htmlFor="text-content-area" className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Text Content</label>
                <textarea
                    id="text-content-area"
                    value={text}
                    onChange={(e) => onTextChange(e.target.value)}
                    className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm"
                    rows={3}
                />
            </div>
            <div className="space-y-3">
                <div>
                    <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="font-family-select">Font Family</label>
                    <select
                        id="font-family-select"
                        value={textStyle.fontFamily}
                        onChange={e => onTextStyleChange({ fontFamily: e.target.value })}
                        className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm"
                    >
                        <optgroup label="Web Safe">
                            <option>Arial</option>
                            <option>Verdana</option>
                            <option>Georgia</option>
                            <option>Times New Roman</option>
                            <option>Courier New</option>
                            <option>Impact</option>
                        </optgroup>
                        <optgroup label="Google Fonts">
                            <option>Lato</option>
                            <option>Roboto</option>
                            <option>Open Sans</option>
                            <option>Montserrat</option>
                            <option>Oswald</option>
                            <option>Source Sans Pro</option>
                            <option>Raleway</option>
                            <option>PT Sans</option>
                            <option>Lora</option>
                            <option>Playfair Display</option>
                            <option>Merriweather</option>
                            <option>Inconsolata</option>
                        </optgroup>
                    </select>
                </div>
                <div>
                    <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="font-size-input">Font Size</label>
                     <div className="flex items-center gap-3">
                        <input
                            type="range"
                            min="8" max="500"
                            value={textStyle.fontSize}
                            onChange={e => onTextStyleChange({ fontSize: parseInt(e.target.value, 10) || 0 })}
                            className="w-full"
                            aria-label="Font size range"
                        />
                        <input
                            id="font-size-input"
                            type="number"
                            value={textStyle.fontSize}
                            onChange={e => onTextStyleChange({ fontSize: parseInt(e.target.value, 10) || 0 })}
                            className="w-20 bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="line-height-input">Line Ht</label>
                        <input id="line-height-input" type="number" step="0.1" value={textStyle.lineHeight || 1.2} onChange={e => onTextStyleChange({ lineHeight: parseFloat(e.target.value) || 1.2 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="text-color-input">Color</label>
                        <input id="text-color-input" type="color" value={textStyle.color} onChange={e => onTextStyleChange({ color: e.target.value })} className="w-full bg-transparent p-0 h-[38px] rounded-lg border border-[var(--md-sys-color-outline-variant)] appearance-none cursor-pointer" />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <h4 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Style</h4>
                        <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                            <button onClick={() => onTextStyleChange({ fontWeight: textStyle.fontWeight === 'bold' ? 'normal' : 'bold' })} className={`flex-1 p-1.5 transition-colors ${textStyle.fontWeight === 'bold' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Toggle bold"><BoldIcon className="text-base mx-auto"/></button>
                            <button onClick={() => onTextStyleChange({ fontStyle: textStyle.fontStyle === 'italic' ? 'normal' : 'italic' })} className={`flex-1 p-1.5 transition-colors ${textStyle.fontStyle === 'italic' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Toggle italic"><ItalicIcon className="text-base mx-auto"/></button>
                            <button onClick={() => onTextStyleChange({ textDecoration: textStyle.textDecoration === 'underline' ? 'none' : 'underline' })} className={`flex-1 p-1.5 transition-colors ${textStyle.textDecoration === 'underline' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Toggle underline"><UnderlineIcon className="text-base mx-auto"/></button>
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Case</h4>
                        <div className="flex bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                            <button onClick={() => onTextStyleChange({ textTransform: textStyle.textTransform === 'uppercase' ? 'none' : 'uppercase' })} className={`flex-1 p-1.5 transition-colors ${textStyle.textTransform === 'uppercase' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Uppercase"><UppercaseIcon className="text-base mx-auto"/></button>
                            <button onClick={() => onTextStyleChange({ textTransform: textStyle.textTransform === 'lowercase' ? 'none' : 'lowercase' })} className={`flex-1 p-1.5 transition-colors ${textStyle.textTransform === 'lowercase' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Lowercase"><LowercaseIcon className="text-base mx-auto"/></button>
                        </div>
                    </div>
                </div>
                <div>
                    <h4 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Alignment</h4>
                    <div className="grid grid-cols-3 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                        <button onClick={() => onTextStyleChange({ textAlign: 'left'})} className={`p-1.5 transition-colors ${(textStyle.textAlign || 'left') === 'left' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Align left"><AlignLeftIcon className="text-xl mx-auto"/></button>
                        <button onClick={() => onTextStyleChange({ textAlign: 'center'})} className={`p-1.5 transition-colors ${textStyle.textAlign === 'center' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Align center"><AlignCenterIcon className="text-xl mx-auto"/></button>
                        <button onClick={() => onTextStyleChange({ textAlign: 'right'})} className={`p-1.5 transition-colors ${textStyle.textAlign === 'right' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Align right"><AlignRightIcon className="text-xl mx-auto"/></button>
                    </div>
                </div>
                <div>
                    <h4 className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1">Vertical Align</h4>
                    <div className="grid grid-cols-3 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                        <button onClick={() => onTextStyleChange({ verticalAlign: 'top'})} className={`p-1.5 transition-colors ${(textStyle.verticalAlign || 'top') === 'top' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Vertical align top"><VerticalAlignTopIcon className="text-xl mx-auto"/></button>
                        <button onClick={() => onTextStyleChange({ verticalAlign: 'middle'})} className={`p-1.5 transition-colors ${textStyle.verticalAlign === 'middle' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Vertical align middle"><VerticalAlignMiddleIcon className="text-xl mx-auto"/></button>
                        <button onClick={() => onTextStyleChange({ verticalAlign: 'bottom'})} className={`p-1.5 transition-colors ${textStyle.verticalAlign === 'bottom' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Vertical align bottom"><VerticalAlignBottomIcon className="text-xl mx-auto"/></button>
                    </div>
                </div>
            </div>
             <div className="pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)] flex justify-between items-center">
                    <span>Shadow</span>
                    <button 
                        onClick={toggleShadow}
                        className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${shadow ? 'bg-[var(--md-sys-color-primary)]' : 'bg-[var(--md-sys-color-surface-container-highest)]'}`}
                        aria-pressed={!!shadow}
                        aria-label="Toggle text shadow"
                    >
                        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${shadow ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </h4>
                {shadow && (
                    <div className="mt-3 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                             <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="shadow-color">Color</label>
                                <input id="shadow-color" type="color" value={shadow.color} onChange={e => handleShadowChange({ color: e.target.value })} className="w-full bg-transparent p-0 h-[38px] rounded-lg border border-[var(--md-sys-color-outline-variant)] appearance-none cursor-pointer" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="shadow-opacity">Opacity ({Math.round(shadow.opacity * 100)}%)</label>
                                <input id="shadow-opacity" type="range" min="0" max="1" step="0.01" value={shadow.opacity} onChange={e => handleShadowChange({ opacity: parseFloat(e.target.value) })} className="w-full mt-2" />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                             <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="shadow-blur">Blur</label>
                                <input id="shadow-blur" type="number" min="0" value={shadow.blur} onChange={e => handleShadowChange({ blur: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="shadow-offset-x">Offset X</label>
                                <input id="shadow-offset-x" type="number" value={shadow.offsetX} onChange={e => handleShadowChange({ offsetX: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] block mb-1" htmlFor="shadow-offset-y">Offset Y</label>
                                <input id="shadow-offset-y" type="number" value={shadow.offsetY} onChange={e => handleShadowChange({ offsetY: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const getDefaultAnchorSettings = (): AnchorSettings => {
    const config = (): AnchorConfig => ({ 
        enabled: false, 
        vertical: 'center', 
        horizontal: 'center', 
        verticalMargin: 10, 
        horizontalMargin: 10, 
        unit: '%' 
    });
    return { 
        customRulesEnabled: false, 
        globalConfig: config(), 
        masterConfigs: { 
            square: config(), 
            landscape: config(), 
            portrait: config() 
        } 
    };
};

const LayerSizeControls: React.FC<{
    layer: GlobalLayer;
    layerState: LayerState;
    activeFormat: Format;
    onUpdateLayerState: (layerId: string, stateUpdate: Partial<LayerState>) => void;
}> = ({ layer, layerState, activeFormat, onUpdateLayerState }) => {

    const handleSizeChange = (newValueStr: string) => {
        const newWidth = Number(newValueStr);
        if (isNaN(newWidth) || newWidth <= 0) return;

        let update: Partial<LayerState> = { width: newWidth };
        const oldWidth = layerState.width;
        const oldHeight = layerState.height;
        if (oldWidth > 0 && (layer.type === 'overlay' || layer.type === 'background')) {
            const aspectRatio = oldHeight / oldWidth;
            update.height = newWidth * aspectRatio;
        }

        if (layer.anchorSettings) {
            const { anchorSettings } = layer;
            const sourceMaster = activeFormat.masterVariantType || activeFormat.sourceMaster;
            const anchorConfig = (anchorSettings.customRulesEnabled && sourceMaster)
                ? anchorSettings.masterConfigs[sourceMaster]
                : anchorSettings.globalConfig;

            if (anchorConfig?.enabled && !activeFormat.isDetached) {
                const { vertical, horizontal, verticalMargin, horizontalMargin, unit } = anchorConfig;
                const { width: formatWidth, height: formatHeight } = activeFormat;
                let newX = layerState.x;
                let newY = layerState.y;

                const hMargin = unit === '%' ? formatWidth * (horizontalMargin / 100) : horizontalMargin;
                const vMargin = unit === '%' ? formatHeight * (verticalMargin / 100) : verticalMargin;

                const newHeight = update.height || oldHeight;

                if (horizontal === 'left') newX = hMargin + newWidth / 2;
                else if (horizontal === 'right') newX = formatWidth - hMargin - newWidth / 2;
                if (vertical === 'top') newY = vMargin + newHeight / 2;
                else if (vertical === 'bottom') newY = formatHeight - vMargin - newHeight / 2;
                
                update.x = newX;
                update.y = newY;
            }
        }
        onUpdateLayerState(layer.id, update);
    };

    const getMinMax = () => {
        if(layer.image) return { min: 50, max: Math.max(activeFormat.width * 3, layer.image.naturalWidth)};
        return { min: 50, max: 1000 };
    };

    const value = layerState.width;
    const { min, max } = getMinMax();
    const label = 'Width';

    return (
        <div className="space-y-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
             <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)] block">{label}</h4>
             <div className="flex items-center gap-3">
                 <input
                     type="range"
                     min={min}
                     max={max}
                     value={value}
                     onChange={e => handleSizeChange(e.target.value)}
                     className="w-full"
                     aria-label={label}
                 />
                 <input 
                     type="number"
                     value={Math.round(value)}
                     onChange={e => handleSizeChange(e.target.value)}
                     className="w-20 bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] text-sm"
                     aria-label={`${label} value`}
                 />
             </div>
        </div>
    );
};

const LayerItem: React.FC<{
    layer: GlobalLayer;
    isSelected: boolean;
    isMultiSelect: boolean;
    activeFormat: Format | undefined;
    onSelect: (event: React.MouseEvent) => void;
    onRemove: (id:string) => void;
    onDuplicateLayer: (id: string) => void;
    onReorder: (dragId: string, dropId: string) => void;
    onUpdateLayer: (id: string, updatedFields: Partial<GlobalLayer>) => void;
    onUpdateLayerState: (layerId: string, stateUpdate: Partial<LayerState>) => void;
    onUpdateLayerStyle: (layerId: string, styleUpdate: Partial<TextStyle>) => void;
    onUpdateLayerShapeStyle: (layerId: string, styleUpdate: Partial<ShapeStyle>) => void;
    onReplaceLayerImage: (id: string, file: File) => void;
    onUpdateLayerAnchor: (layerId: string, settings: AnchorSettings) => void;
}> = ({ layer, isSelected, isMultiSelect, activeFormat, onSelect, onRemove, onDuplicateLayer, onReorder, onUpdateLayer, onUpdateLayerState, onUpdateLayerStyle, onUpdateLayerShapeStyle, onReplaceLayerImage, onUpdateLayerAnchor }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const replaceInputRef = useRef<HTMLInputElement>(null);
    const [editingMaster, setEditingMaster] = useState<'square' | 'landscape' | 'portrait'>('square');
    
    const isTextLayer = layer.type === 'text';
    const isShapeLayer = layer.type === 'shape';
    const currentLayerState = activeFormat?.imageState.layers.find(l => l.id === layer.id);
    const textStyle = currentLayerState?.textStyle;
    const shapeStyle = currentLayerState?.shapeStyle;
    
    const anchorSettings = layer.anchorSettings || getDefaultAnchorSettings();

    useEffect(() => {
        if (isExpanded && activeFormat) {
            const currentMasterType = activeFormat.masterVariantType || activeFormat.sourceMaster;
            if (currentMasterType) {
                setEditingMaster(currentMasterType);
            }
        }
    }, [isExpanded, activeFormat]);

    const handleAnchorSettingsChange = (part: Partial<AnchorSettings>) => {
        onUpdateLayerAnchor(layer.id, { ...anchorSettings, ...part });
    };

    const handleAnchorConfigChange = (
        configType: 'global' | 'square' | 'landscape' | 'portrait', 
        part: Partial<AnchorConfig>
    ) => {
        if (!activeFormat || !currentLayerState) return;

        const newSettings: AnchorSettings = JSON.parse(JSON.stringify(anchorSettings));
        
        let targetConfig: AnchorConfig;
        
        if (configType === 'global') {
            targetConfig = { ...newSettings.globalConfig, ...part };
            newSettings.globalConfig = targetConfig;
        } else {
            targetConfig = { ...newSettings.masterConfigs[configType], ...part };
            newSettings.masterConfigs[configType] = targetConfig;
        }

        // Handle unit conversion when only unit is changed
        if (part.unit && Object.keys(part).length === 1) {
            const oldUnit = (configType === 'global' ? anchorSettings.globalConfig : anchorSettings.masterConfigs[configType]).unit;
            if (part.unit !== oldUnit) {
                 const oldVMargin = targetConfig.verticalMargin;
                 const oldHMargin = targetConfig.horizontalMargin;
                if (part.unit === '%') { // px to %
                    targetConfig.verticalMargin = parseFloat(((oldVMargin / activeFormat.height) * 100).toFixed(1)) || 0;
                    targetConfig.horizontalMargin = parseFloat(((oldHMargin / activeFormat.width) * 100).toFixed(1)) || 0;
                } else { // % to px
                    targetConfig.verticalMargin = Math.round((oldVMargin / 100) * activeFormat.height);
                    targetConfig.horizontalMargin = Math.round((oldHMargin / 100) * activeFormat.width);
                }
            }
        }

        onUpdateLayerAnchor(layer.id, newSettings);
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        e.dataTransfer.setData('layerId', layer.id);
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => {
            if (ref.current) ref.current.style.opacity = '0.5';
        }, 0);
    };

    const handleDragEnd = () => {
        if (ref.current) ref.current.style.opacity = '1';
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const dragId = e.dataTransfer.getData('layerId');
        if (dragId && dragId !== layer.id) {
            onReorder(dragId, layer.id);
        }
    };
    
    const handleReplaceFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onReplaceLayerImage(layer.id, file);
        }
        event.target.value = ''; // Reset input
    };
    
    const handleTextStyleChange = (style: Partial<TextStyle>) => {
        onUpdateLayerStyle(layer.id, style);
    }

    const handleShapeStyleChange = (style: Partial<ShapeStyle>) => {
        if(isShapeLayer && shapeStyle) {
            onUpdateLayerShapeStyle(layer.id, style);
        }
    }
    
    const showReplaceButton = layer.type === 'overlay' || layer.type === 'background';
    const showDuplicateButton = layer.type === 'text' || layer.type === 'shape';
    const showRemoveButton = true; // All layers can be removed

    const handleExpandToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isMultiSelect) return;
        setIsExpanded(!isExpanded);
    };

    const iconColorClass = isSelected ? 'text-[var(--md-sys-color-on-primary-container)]' : 'text-[var(--md-sys-color-on-surface-variant)]';
    const textColorClass = isSelected ? 'text-[var(--md-sys-color-on-primary-container)]' : 'text-[var(--md-sys-color-on-surface)]';


    return (
        <div>
            <input type="file" accept="image/png, image/jpeg" ref={replaceInputRef} onChange={handleReplaceFileChange} className="hidden" />
            <div
                ref={ref}
                draggable={!isEditing}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={!isEditing ? (e) => onSelect(e) : undefined}
                className={`flex items-center gap-3 p-2 transition-all duration-150 cursor-pointer ${isSelected ? 'bg-[var(--md-sys-color-primary-container)] ring-2 ring-[var(--md-sys-color-primary)]' : 'bg-[var(--md-sys-color-surface-container-high)] hover:bg-[var(--md-sys-color-surface-container-highest)]'} ${isExpanded && !isMultiSelect ? 'rounded-t-2xl' : 'rounded-2xl'}`}
            >
                <Bars3Icon className={`text-xl ${iconColorClass} flex-shrink-0 cursor-move`} />
                {isTextLayer ? (
                    <div className="w-10 h-10 bg-[var(--md-sys-color-surface-container)] rounded-lg flex items-center justify-center">
                        <TextIcon className="text-2xl text-[var(--md-sys-color-on-surface-variant)]"/>
                    </div>
                ) : isShapeLayer ? (
                    <div className="w-10 h-10 bg-[var(--md-sys-color-surface-container)] rounded-lg flex items-center justify-center">
                        <ShapeIcon className="text-2xl text-[var(--md-sys-color-on-surface-variant)]"/>
                    </div>
                ) : (
                    <img src={layer.src} className="w-10 h-10 bg-[var(--md-sys-color-surface-container)] rounded-lg object-contain" />
                )}
                <div 
                    className="flex-grow text-sm font-medium" 
                    onDoubleClick={() => { if (!isTextLayer) setIsEditing(true)}}
                    title={!isTextLayer ? "Double-click to edit" : ""}
                >
                    {isEditing && !isTextLayer ? (
                        <input
                            type="text"
                            value={layer.name}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onUpdateLayer(layer.id, { name: e.target.value })}
                            onBlur={() => setIsEditing(false)}
                            onKeyDown={(e) => { if (e.key === 'Enter') setIsEditing(false); }}
                            className="w-full bg-[var(--md-sys-color-surface-container-highest)] p-1 rounded"
                            autoFocus
                        />
                    ) : (
                         <p className={`truncate ${textColorClass}`} title={isTextLayer || (isShapeLayer && currentLayerState?.hasText) ? layer.text : layer.name}>{layer.name}</p>
                    )}
                </div>
                 
                 {showReplaceButton && (
                    <button onClick={(e) => { e.stopPropagation(); replaceInputRef.current?.click(); }} className={`p-2 rounded-full ${iconColorClass} hover:bg-white/10 transition-colors`} aria-label="Replace Image">
                        <ArrowPathIcon className="text-xl" />
                    </button>
                 )}

                 {showDuplicateButton && (
                    <button onClick={(e) => { e.stopPropagation(); onDuplicateLayer(layer.id); }} className={`p-2 rounded-full ${iconColorClass} hover:bg-white/10 transition-colors`} aria-label="Duplicate Layer">
                        <DocumentDuplicateIcon className="text-xl" />
                    </button>
                 )}

                {showRemoveButton && (
                    <button onClick={(e) => { e.stopPropagation(); onRemove(layer.id); }} className={`p-2 rounded-full ${iconColorClass} hover:bg-white/10 transition-colors`} aria-label="Remove Layer">
                        <TrashIcon className="text-xl" />
                    </button>
                )}


                 <button onClick={handleExpandToggle} className={`p-2 rounded-full ${iconColorClass} hover:bg-white/10 transition-colors`} aria-label="Toggle layer details">
                    <ChevronDownIcon className={`text-xl transition-transform ${isExpanded && !isMultiSelect ? 'rotate-180' : ''}`} />
                </button>
            </div>
            {isExpanded && !isMultiSelect && currentLayerState && activeFormat && (
                <div className="bg-[var(--md-sys-color-surface-container-high)] p-3 rounded-b-2xl space-y-4">
                    {layer.image && <p className='text-xs text-[var(--md-sys-color-on-surface-variant)]'>Original Dimensions: {layer.image.naturalWidth} x {layer.image.naturalHeight}px</p>}
                    
                    {layer.type === 'overlay' && (
                        <LayerSizeControls 
                            layer={layer} 
                            layerState={currentLayerState} 
                            activeFormat={activeFormat}
                            onUpdateLayerState={onUpdateLayerState}
                        />
                    )}

                    {isTextLayer && textStyle && (
                        <TextControlPanel
                            textStyle={textStyle}
                            text={layer.text || ''}
                            onTextStyleChange={handleTextStyleChange}
                            onTextChange={(text) => onUpdateLayer(layer.id, { text })}
                        />
                    )}

                    {isShapeLayer && shapeStyle && (
                        <div className="space-y-3">
                             <div className="grid grid-cols-2 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                                <button onClick={() => handleShapeStyleChange({ shape: 'rectangle'})} className={`p-1.5 transition-colors ${shapeStyle.shape === 'rectangle' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Set shape to rectangle"><RectangleIcon className="text-xl mx-auto"/></button>
                                <button onClick={() => handleShapeStyleChange({ shape: 'ellipse'})} className={`p-1.5 transition-colors ${shapeStyle.shape === 'ellipse' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`} aria-label="Set shape to ellipse"><EllipseIcon className="text-xl mx-auto"/></button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                               <div className="relative">
                                    <label htmlFor={`shape-width-${layer.id}`} className="sr-only">Shape Width</label>
                                    <input id={`shape-width-${layer.id}`} type="number" value={Math.round(currentLayerState.width)} onChange={e => onUpdateLayerState(layer.id, { width: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-14 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                     <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Width</span>
                                </div>
                                <div className="relative">
                                    <label htmlFor={`shape-height-${layer.id}`} className="sr-only">Shape Height</label>
                                    <input id={`shape-height-${layer.id}`} type="number" value={Math.round(currentLayerState.height)} onChange={e => onUpdateLayerState(layer.id, { height: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-14 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Height</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="relative">
                                     <label htmlFor={`shape-rotation-${layer.id}`} className="sr-only">Shape Rotation</label>
                                    <input id={`shape-rotation-${layer.id}`} type="number" min="-360" max="360" value={currentLayerState.rotation} onChange={e => onUpdateLayerState(layer.id, { rotation: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-16 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Rotation</span>
                                </div>
                                <div className="relative">
                                    <label htmlFor={`shape-opacity-${layer.id}`} className="sr-only">Shape Opacity</label>
                                    <input id={`shape-opacity-${layer.id}`} type="number" min="0" max="100" value={Math.round(currentLayerState.opacity * 100)} onChange={e => onUpdateLayerState(layer.id, { opacity: (parseInt(e.target.value, 10) || 0) / 100 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-16 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Opacity</span>
                                </div>
                            </div>

                            <div className="space-y-3 pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
                                <div className="grid grid-cols-2 gap-3">
                                    <ColorPicker label="Fill" value={shapeStyle.fill} onChange={fill => handleShapeStyleChange({ fill })} />
                                    <ColorPicker label="Stroke" value={shapeStyle.stroke} onChange={stroke => handleShapeStyleChange({ stroke })} />
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="relative">
                                        <label htmlFor={`stroke-width-${layer.id}`} className="sr-only">Stroke width</label>
                                        <input id={`stroke-width-${layer.id}`} type="number" min="0" value={shapeStyle.strokeWidth} onChange={e => handleShapeStyleChange({ strokeWidth: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-16 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                        <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Stroke</span>
                                    </div>
                                    {shapeStyle.shape === 'rectangle' && (
                                        <div className="relative">
                                            <label htmlFor={`border-radius-${layer.id}`} className="sr-only">Border radius</label>
                                            <input id={`border-radius-${layer.id}`} type="number" min="0" value={shapeStyle.borderRadius || 0} onChange={e => handleShapeStyleChange({ borderRadius: parseInt(e.target.value, 10) || 0 })} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 pr-16 rounded-lg border border-[var(--md-sys-color-outline-variant)]" />
                                            <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-[var(--md-sys-color-on-surface-variant)] pointer-events-none">Radius</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                             <div className="pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
                                <h4 className="text-sm font-semibold flex justify-between items-center text-[var(--md-sys-color-on-surface-variant)]">
                                    <span>Add Text</span>
                                    <button 
                                        onClick={() => onUpdateLayerState(layer.id, { hasText: !currentLayerState.hasText })}
                                        className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${currentLayerState.hasText ? 'bg-[var(--md-sys-color-primary)]' : 'bg-[var(--md-sys-color-surface-container-highest)]'}`}
                                        aria-pressed={!!currentLayerState.hasText}
                                        aria-label="Add text to shape"
                                    >
                                        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${currentLayerState.hasText ? 'translate-x-6' : 'translate-x-1'}`} />
                                    </button>
                                </h4>
                                {currentLayerState.hasText && textStyle && (
                                     <TextControlPanel
                                        textStyle={textStyle}
                                        text={layer.text || ''}
                                        onTextStyleChange={handleTextStyleChange}
                                        onTextChange={(text) => onUpdateLayer(layer.id, { text })}
                                    />
                                )}
                            </div>
                        </div>
                    )}


                    {layer.type !== 'background' && (
                        <div className="pt-3 border-t border-[var(--md-sys-color-outline-variant)]">
                            <div className="flex justify-between items-center">
                                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)]">Add Rules</h4>
                                <button 
                                    onClick={() => handleAnchorSettingsChange({ customRulesEnabled: !anchorSettings.customRulesEnabled })}
                                    className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${anchorSettings.customRulesEnabled ? 'bg-[var(--md-sys-color-primary)]' : 'bg-[var(--md-sys-color-surface-container-highest)]'}`}
                                    aria-label="Enable custom rules per master format"
                                    aria-pressed={anchorSettings.customRulesEnabled}
                                >
                                    <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${anchorSettings.customRulesEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                </button>
                            </div>
                            
                            {anchorSettings.customRulesEnabled ? (
                                <div className="mt-3">
                                    <div className="grid grid-cols-3 gap-1 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden mb-3">
                                        {(['square', 'landscape', 'portrait'] as const).map(type => {
                                            const Icon = { square: SquareIcon, landscape: LandscapeIcon, portrait: PortraitIcon }[type];
                                            return (
                                                <button 
                                                    key={type} 
                                                    onClick={() => setEditingMaster(type)}
                                                    className={`p-1.5 transition-colors ${editingMaster === type ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}
                                                    aria-label={`Edit rules for ${type} format`}
                                                >
                                                    <Icon className="text-xl mx-auto"/>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <AnchorControls 
                                        config={anchorSettings.masterConfigs[editingMaster]}
                                        onConfigChange={(part) => handleAnchorConfigChange(editingMaster, part)}
                                        activeFormat={activeFormat}
                                        currentLayerState={currentLayerState}
                                    />
                                </div>
                            ) : (
                                <div className="mt-3">
                                    <AnchorControls 
                                        config={anchorSettings.globalConfig}
                                        onConfigChange={(part) => handleAnchorConfigChange('global', part)}
                                        activeFormat={activeFormat}
                                        currentLayerState={currentLayerState}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const AnchorControls: React.FC<{
    config: AnchorConfig;
    onConfigChange: (part: Partial<AnchorConfig>) => void;
    activeFormat: Format | undefined;
    currentLayerState: LayerState | undefined;
}> = ({ config, onConfigChange, activeFormat, currentLayerState }) => {

    const handleUnitChange = (unit: 'px' | '%') => {
        if (!activeFormat || !currentLayerState || unit === config.unit) return;
        
        let newConfig = { ...config, unit };

        if (unit === '%') { // px to %
            newConfig.verticalMargin = parseFloat(((config.verticalMargin / activeFormat.height) * 100).toFixed(1)) || 0;
            newConfig.horizontalMargin = parseFloat(((config.horizontalMargin / activeFormat.width) * 100).toFixed(1)) || 0;
        } else { // % to px
            newConfig.verticalMargin = Math.round((config.verticalMargin / 100) * activeFormat.height);
            newConfig.horizontalMargin = Math.round((config.horizontalMargin / 100) * activeFormat.width);
        }
        onConfigChange(newConfig);
    };

    return (
        <div className="space-y-3">
             <div className="flex justify-between items-center">
                <h4 className="text-sm font-semibold text-[var(--md-sys-color-on-surface-variant)]">Anchoring</h4>
                <button 
                    onClick={() => onConfigChange({ enabled: !config.enabled })}
                    className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${config.enabled ? 'bg-[var(--md-sys-color-primary)]' : 'bg-[var(--md-sys-color-surface-container-highest)]'}`}
                    aria-pressed={config.enabled}
                    aria-label="Toggle anchoring"
                >
                    <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${config.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
            </div>
            {config.enabled && (
                <div className="flex items-end gap-4">
                    <div className="grid grid-cols-3 grid-rows-3 gap-1 w-16 h-16 bg-[var(--md-sys-color-surface-container)] p-1 rounded-lg flex-shrink-0">
                        {(['top', 'center', 'bottom'] as const).flatMap(v => 
                            (['left', 'center', 'right'] as const).map(h => (
                                <button
                                    key={`${v}-${h}`}
                                    onClick={() => onConfigChange({ vertical: v, horizontal: h })}
                                    className={`flex items-center justify-center rounded-sm transition-colors ${config.vertical === v && config.horizontal === h ? 'bg-[var(--md-sys-color-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}
                                    aria-label={`Anchor to ${v} ${h}`}
                                >
                                    <div className="w-2 h-2 bg-[var(--md-sys-color-on-surface-variant)] rounded-full"></div>
                                </button>
                            ))
                        )}
                    </div>
                    <div className="flex-grow grid grid-cols-[1fr_auto] gap-2 items-stretch">
                        <div className="space-y-2 text-xs">
                            <div className="flex items-center gap-2">
                                <label htmlFor="v-margin-input" className="w-4 font-medium text-[var(--md-sys-color-on-surface-variant)] text-center">V</label>
                                <input id="v-margin-input" type="number" value={config.verticalMargin} onChange={e => onConfigChange({ verticalMargin: parseFloat(e.target.value) || 0 })} disabled={config.vertical === 'center'} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] disabled:opacity-50" aria-label={`Vertical Margin (${config.unit})`}/>
                            </div>
                            <div className="flex items-center gap-2">
                                <label htmlFor="h-margin-input" className="w-4 font-medium text-[var(--md-sys-color-on-surface-variant)] text-center">H</label>
                                <input id="h-margin-input" type="number" value={config.horizontalMargin} onChange={e => onConfigChange({ horizontalMargin: parseFloat(e.target.value) || 0 })} disabled={config.horizontal === 'center'} className="w-full bg-[var(--md-sys-color-surface-container)] p-1.5 rounded-lg border border-[var(--md-sys-color-outline-variant)] disabled:opacity-50" aria-label={`Horizontal Margin (${config.unit})`}/>
                            </div>
                        </div>
                        <div className="flex flex-col bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] rounded-full overflow-hidden">
                            <button onClick={() => handleUnitChange('px' )} className={`flex-grow px-2 transition-colors text-xs ${config.unit === 'px' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>px</button>
                            <button onClick={() => handleUnitChange('%' )} className={`flex-grow px-2 transition-colors text-xs ${config.unit === '%' ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : 'hover:bg-[var(--md-sys-color-surface-container-high)]'}`}>%</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};