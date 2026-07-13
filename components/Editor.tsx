import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { Format, ImageState, GlobalLayer, LayerState, TextStyle } from '../types';
import { PlusIcon } from './Icons';
import { drawLayer } from '../canvasUtils';

interface EditorProps {
  format: Format | undefined;
  globalLayers: GlobalLayer[];
  onFormatUpdate: (id: string, updatedState: Partial<ImageState>) => void;
  onLayerDragEnd: (layerId: string, formatId: string) => void;
  onUpdateLayer: (id: string, updatedFields: Partial<GlobalLayer>) => void;
  selection: string[];
  setSelection: (selection: string[]) => void;
  uiZoom: number;
  isActualSize: boolean;
  showSafeAreas: boolean;
  showCenterGuides: boolean;
  panOffset: { x: number, y: number };
  setPanOffset: React.Dispatch<React.SetStateAction<{ x: number, y: number }>>;
}

const HANDLE_SIZE = 8; // px in screen space
const HANDLE_KEYS = ['tl', 'tm', 'tr', 'ml', 'mr', 'bl', 'bm', 'br'] as const;
type HandleKey = typeof HANDLE_KEYS[number];

const CURSORS: Record<HandleKey, string> = {
  tl: 'nwse-resize', tr: 'nesw-resize', bl: 'nesw-resize', br: 'nwse-resize',
  tm: 'ns-resize', bm: 'ns-resize', ml: 'ew-resize', mr: 'ew-resize',
};

export const Editor: React.FC<EditorProps> = ({ format, globalLayers, onFormatUpdate, onLayerDragEnd, onUpdateLayer, selection, setSelection, uiZoom, isActualSize, showSafeAreas, showCenterGuides, panOffset, setPanOffset }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<HandleKey | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number, y: number, layersStart: LayerState[] }>({ x: 0, y: 0, layersStart: [] });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [editingTextLayer, setEditingTextLayer] = useState<{ layer: GlobalLayer, state: LayerState} | null>(null);
  const [marquee, setMarquee] = useState<{x1: number, y1: number, x2: number, y2: number} | null>(null);

  useEffect(() => {
    if (selection.length > 0 && !globalLayers.find(l => selection.includes(l.id))) {
      setSelection([]);
    }
  }, [globalLayers, selection, setSelection]);

  const getCanvasScale = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !format) return 1;

    const { width: formatWidth, height: formatHeight } = format;
    if (isActualSize) {
      return 1;
    }
    return Math.min(container.clientWidth / formatWidth, container.clientHeight / formatHeight) * 0.9 * uiZoom;
  }, [containerRef, canvasRef, format, isActualSize, uiZoom]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !format || globalLayers.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { width: formatWidth, height: formatHeight, imageState, safeArea } = format;
    const canvasScale = getCanvasScale();
    
    canvas.width = formatWidth * canvasScale;
    canvas.height = formatHeight * canvasScale;
    
    ctx.fillStyle = '#201f25'; // --md-sys-color-surface-container
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(canvasScale, canvasScale);

    globalLayers.forEach(layer => {
      if(editingTextLayer && layer.id === editingTextLayer.layer.id) return;
      const layerState = imageState.layers.find(l => l.id === layer.id);
      if (!layerState) return;
      drawLayer(ctx, layer, layerState, false);
    });

    if (selection.length > 0 && (!editingTextLayer || !selection.includes(editingTextLayer.layer.id))) {
        selection.forEach(selectedId => {
            const selectedLayerState = imageState.layers.find(l => l.id === selectedId);
            if (selectedLayerState) {
                const {x, y, width, height, rotation} = selectedLayerState;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(rotation * Math.PI / 180);
                ctx.translate(-x, -y);
                
                ctx.strokeStyle = '#bec2ff'; // --md-sys-color-primary
                ctx.lineWidth = 2 / canvasScale;
                ctx.strokeRect(x - width/2, y - height/2, width, height);
                
                if (selection.length === 1) {
                    ctx.fillStyle = '#bec2ff'; // --md-sys-color-primary
                    const handleDrawSize = HANDLE_SIZE / canvasScale;
                    const halfW = width / 2;
                    const halfH = height / 2;
                    const handles = {
                        tl: { x: x - halfW, y: y - halfH }, tm: { x: x, y: y - halfH }, tr: { x: x + halfW, y: y - halfH },
                        ml: { x: x - halfW, y: y }, mr: { x: x + halfW, y: y },
                        bl: { x: x - halfW, y: y + halfH }, bm: { x: x, y: y + halfH }, br: { x: x + halfW, y: y + halfH },
                    };
                    HANDLE_KEYS.forEach(key => {
                        const pos = handles[key as HandleKey];
                        ctx.fillRect(pos.x - handleDrawSize/2, pos.y - handleDrawSize/2, handleDrawSize, handleDrawSize);
                    });
                }
                ctx.restore();
            }
        });
    }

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
        ctx.beginPath();
        ctx.moveTo(formatWidth / 2, 0); ctx.lineTo(formatWidth / 2, formatHeight);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, formatHeight / 2); ctx.lineTo(formatWidth, formatHeight / 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    if (marquee) {
        ctx.strokeStyle = 'rgba(190, 194, 255, 0.8)'; // primary
        ctx.lineWidth = 1 / canvasScale;
        ctx.fillStyle = 'rgba(190, 194, 255, 0.2)'; // primary
        const marqueeWidth = marquee.x2 - marquee.x1;
        const marqueeHeight = marquee.y2 - marquee.y1;
        ctx.fillRect(marquee.x1, marquee.y1, marqueeWidth, marqueeHeight);
        ctx.strokeRect(marquee.x1, marquee.y1, marqueeWidth, marqueeHeight);
    }

    ctx.restore();
  }, [format, globalLayers, uiZoom, showSafeAreas, showCenterGuides, selection, isActualSize, editingTextLayer, getCanvasScale, marquee]);

  useEffect(() => {
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    draw();
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  useEffect(() => {
    if (editingTextLayer && textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.select();
    }
  }, [editingTextLayer]);

  const getMousePos = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas || !format) return { x: 0, y: 0, scaledX: 0, scaledY: 0 };
    const rect = canvas.getBoundingClientRect();
    const scale = getCanvasScale();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return { x, y, scaledX: x / scale, scaledY: y / scale };
  };

  const getHoveredHandle = (e: React.MouseEvent): HandleKey | null => {
      if (selection.length !== 1 || !format) return null;
      const state = format.imageState.layers.find(l => l.id === selection[0]);
      if (!state) return null;

      const { scaledX, scaledY } = getMousePos(e);
      const { x, y, width, height, rotation } = state;
      const scale = getCanvasScale();
      const handleHitboxSize = HANDLE_SIZE * 1.5 / scale;

      const rad = -rotation * Math.PI / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const localMouseX = (scaledX - x) * cos - (scaledY - y) * sin + x;
      const localMouseY = (scaledX - x) * sin + (scaledY - y) * cos + y;

      const halfW = width / 2;
      const halfH = height / 2;
      const handles = {
          tl: { x: x - halfW, y: y - halfH }, tm: { x: x, y: y - halfH }, tr: { x: x + halfW, y: y - halfH },
          ml: { x: x - halfW, y: y }, mr: { x: x + halfW, y: y },
          bl: { x: x - halfW, y: y + halfH }, bm: { x: x, y: y + halfH }, br: { x: x + halfW, y: y + halfH },
      };

      for (const key of HANDLE_KEYS) {
          const pos = handles[key];
          if (Math.abs(localMouseX - pos.x) < handleHitboxSize / 2 && Math.abs(localMouseY - pos.y) < handleHitboxSize / 2) {
              return key;
          }
      }
      return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (editingTextLayer) return;
    const canvas = canvasRef.current;
    if (!format || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const { scaledX, scaledY } = getMousePos(e);

    const isClickOnCanvas = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (!isClickOnCanvas) {
        setSelection([]);
        return;
    }

    if (selection.length === 1) {
        const hoveredHandle = getHoveredHandle(e);
        if (hoveredHandle) {
            const layerState = format.imageState.layers.find(l => l.id === selection[0])!;
            setResizeHandle(hoveredHandle);
            setDragStart({ x: scaledX, y: scaledY, layersStart: [{...layerState}] });
            return;
        }
    }

    const clickedLayer = [...globalLayers].reverse().find(layer => {
        const layerState = format.imageState.layers.find(l => l.id === layer.id);
        if (!layerState) return false;

        const { x, y, width, height, rotation } = layerState;
        const rad = -rotation * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const localMouseX = (scaledX - x) * cos - (scaledY - y) * sin + x;
        const localMouseY = (scaledX - x) * sin + (scaledY - y) * cos + y;

        return localMouseX >= x - width / 2 && localMouseX <= x + width / 2 && 
               localMouseY >= y - height / 2 && localMouseY <= y + height / 2;
    });
    
    if (clickedLayer) {
        const isShiftPressed = e.shiftKey;
        const clickedId = clickedLayer.id;
        const isAlreadySelected = selection.includes(clickedId);
        let newSelection: string[];

        if (isShiftPressed) {
            newSelection = isAlreadySelected ? selection.filter(id => id !== clickedId) : [...selection, clickedId];
        } else {
            newSelection = isAlreadySelected ? selection : [clickedId];
        }
        setSelection(newSelection);
        setIsDragging(true);
        const selectedLayersStates = format.imageState.layers.filter(l => newSelection.includes(l.id));
        setDragStart({ x: scaledX, y: scaledY, layersStart: selectedLayersStates.map(s => ({...s})) });
    } else {
        setSelection([]);
        setIsPanning(false);
        setMarquee({x1: scaledX, y1: scaledY, x2: scaledX, y2: scaledY});
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!format) return;
    const { scaledX, scaledY } = getMousePos(e);

    const clickedLayer = [...globalLayers].reverse().find(layer => {
        const layerState = format.imageState.layers.find(l => l.id === layer.id);
        if (!layerState) return false;
        
        const { x, y, width, height, rotation } = layerState;
        const rad = -rotation * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const localMouseX = (scaledX - x) * cos - (scaledY - y) * sin + x;
        const localMouseY = (scaledX - x) * sin + (scaledY - y) * cos + y;

        return (layer.type === 'text' || layerState.hasText) &&
               localMouseX >= x - width / 2 && localMouseX <= x + width / 2 &&
               localMouseY >= y - height / 2 && localMouseY <= y + height / 2;
    });

    if (clickedLayer) {
        const layerState = format.imageState.layers.find(l => l.id === clickedLayer.id)!;
        setSelection([clickedLayer.id]);
        setIsDragging(false);
        setEditingTextLayer({ layer: clickedLayer, state: layerState });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (editingTextLayer) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { scaledX, scaledY } = getMousePos(e);

    if (isDragging) {
        if (format && selection.length > 0) {
            const dx = scaledX - dragStart.x;
            const dy = scaledY - dragStart.y;
            
            const newLayers = format.imageState.layers.map(l => {
                const startState = dragStart.layersStart.find(s => s.id === l.id);
                if (startState) {
                    return {...l, x: startState.x + dx, y: startState.y + dy};
                }
                return l;
            });
            onFormatUpdate(format.id, { layers: newLayers });
        }
    } else if (resizeHandle && selection.length === 1) {
        const dx = scaledX - dragStart.x;
        const dy = scaledY - dragStart.y;
        const { layersStart } = dragStart;
        const layerStart = layersStart[0];
        let newLayerState: LayerState = {...format.imageState.layers.find(l=>l.id===selection[0])!};

        const rad = layerStart.rotation * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const rotatedDx = dx * cos + dy * sin;
        const rotatedDy = -dx * sin + dy * cos;

        let widthChange = 0;
        let heightChange = 0;

        if (resizeHandle.includes('l')) widthChange = -rotatedDx;
        if (resizeHandle.includes('r')) widthChange = rotatedDx;
        if (resizeHandle.includes('t')) heightChange = -rotatedDy;
        if (resizeHandle.includes('b')) heightChange = rotatedDy;
        
        let potentialWidth = layerStart.width + widthChange * 2;
        let potentialHeight = layerStart.height + heightChange * 2;
        
        if (resizeHandle === 'tm' || resizeHandle === 'bm') potentialWidth = layerStart.width;
        if (resizeHandle === 'ml' || resizeHandle === 'mr') potentialHeight = layerStart.height;
        
        if (e.shiftKey) {
            const aspectRatio = layerStart.width / layerStart.height;
            if (aspectRatio > 0) {
                const widthChanged = Math.abs(widthChange) > 0.001;
                const heightChanged = Math.abs(heightChange) > 0.001;
                if (widthChanged && heightChanged) { // Corner handles
                    if (Math.abs(widthChange) > Math.abs(heightChange)) {
                        potentialHeight = potentialWidth / aspectRatio;
                    } else {
                        potentialWidth = potentialHeight * aspectRatio;
                    }
                } else if (widthChanged) { potentialHeight = potentialWidth / aspectRatio;
                } else if (heightChanged) { potentialWidth = potentialHeight * aspectRatio; }
            }
        }
        
        if (potentialWidth < 10) potentialWidth = 10;
        if (potentialHeight < 10) potentialHeight = 10;
        
        newLayerState.width = potentialWidth;
        newLayerState.height = potentialHeight;
        newLayerState.x = layerStart.x;
        newLayerState.y = layerStart.y;
            
        const newLayers = format.imageState.layers.map(l => l.id === selection[0] ? newLayerState : l);
        onFormatUpdate(format.id, { layers: newLayers });
    } else if (isPanning) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        setPanOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        setPanStart({ x: e.clientX, y: e.clientY });
    } else if (marquee) {
        setMarquee(m => m ? { ...m, x2: scaledX, y2: scaledY } : null);
    } else {
      const handle = getHoveredHandle(e);
      canvas.style.cursor = handle ? CURSORS[handle] : 'grab';
    }
  };

  const handleMouseUp = () => {
    if (marquee && format) {
        const { x1, y1, x2, y2 } = marquee;
        const mLeft = Math.min(x1, x2), mRight = Math.max(x1, x2);
        const mTop = Math.min(y1, y2), mBottom = Math.max(y1, y2);

        const selectedIds = globalLayers.reduce((acc, layer) => {
            const state = format.imageState.layers.find(l => l.id === layer.id);
            if (!state) return acc;
            const lLeft = state.x - state.width / 2, lRight = state.x + state.width / 2;
            const lTop = state.y - state.height / 2, lBottom = state.y + state.height / 2;
            if (lLeft < mRight && lRight > mLeft && lTop < mBottom && lBottom > mTop) {
                acc.push(layer.id);
            }
            return acc;
        }, [] as string[]);
        setSelection(selectedIds);
    } else if ((isDragging || resizeHandle) && selection.length > 0 && format) {
        onLayerDragEnd(selection[0], format.id);
    }
    setIsDragging(false);
    setIsPanning(false);
    setResizeHandle(null);
    setMarquee(null);
  };

  const handleTextEditCommit = (newText: string) => {
      if (editingTextLayer) {
          onUpdateLayer(editingTextLayer.layer.id, { text: newText });
          setEditingTextLayer(null);
      }
  };

  if (globalLayers.length === 0) return null;

  if (!format) {
     return (
        <div className="flex-grow flex items-center justify-center bg-[var(--md-sys-color-surface-container-low)] p-4">
            <div className="text-center text-[var(--md-sys-color-on-surface-variant)]">
                <PlusIcon className="text-6xl mx-auto mb-4"/>
                <h2 className="text-2xl font-bold text-[var(--md-sys-color-on-surface)]">No format selected</h2>
                <p>Add or select a format from the sidebar to begin editing.</p>
            </div>
        </div>
    );
  }

  return (
    <div 
        ref={containerRef} 
        className="flex-grow w-full h-full flex items-center justify-center p-4 overflow-hidden relative"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={handleDoubleClick}
    >
        <div style={{ transform: `translate(${panOffset.x}px, ${panOffset.y}px)` }}>
            <canvas ref={canvasRef} className="rounded-lg shadow-2xl bg-[var(--md-sys-color-surface-container)]" />
            {editingTextLayer && (() => {
                const canvas = canvasRef.current;
                if (!canvas || !format) return null;
                
                const canvasScale = getCanvasScale();
                const { state, layer } = editingTextLayer;
                const textStyle = state.textStyle as TextStyle;
                
                const textareaWidth = state.width * canvasScale;
                const textareaHeight = state.height * canvasScale;
                const textareaX = (state.x - state.width / 2) * canvasScale;
                const textareaY = (state.y - state.height / 2) * canvasScale;

                const style: React.CSSProperties = {
                    position: 'absolute',
                    top: `calc(50% - ${canvas.height / 2}px)`,
                    left: `calc(50% - ${canvas.width / 2}px)`,
                    transform: `translate(${textareaX}px, ${textareaY}px) rotate(${state.rotation}deg)`,
                    transformOrigin: 'top left',
                    width: `${textareaWidth}px`,
                    height: `${textareaHeight}px`,
                    border: '1px dashed #bec2ff', // --md-sys-color-primary
                    background: 'rgba(32, 31, 37, 0.8)', // surface-container with opacity
                    color: textStyle.color,
                    fontFamily: textStyle.fontFamily,
                    fontSize: `${textStyle.fontSize * canvasScale}px`,
                    fontStyle: textStyle.fontStyle,
                    fontWeight: textStyle.fontWeight,
                    textAlign: textStyle.textAlign,
                    textTransform: textStyle.textTransform,
                    lineHeight: textStyle.lineHeight,
                    padding: '2px',
                    resize: 'none',
                    overflowY: 'auto',
                    outline: 'none',
                    boxSizing: 'border-box',
                };

                return (
                    <textarea
                        ref={textareaRef}
                        defaultValue={layer.text}
                        style={style}
                        onBlur={(e) => handleTextEditCommit(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                                handleTextEditCommit((e.target as HTMLTextAreaElement).value);
                            }
                        }}
                    />
                );
            })()}
        </div>
    </div>
  );
};