import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { Format, ImageState, NamingConvention, GlobalLayer, LayerState, AnchorSettings, TextStyle, PresetFormat, Preset, ShapeStyle, AnchorConfig } from './types';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { UploadIcon, EyeIcon, EyeSlashIcon, ZoomInIcon, ZoomOutIcon, GridIcon, PencilSquareIcon, ActualSizeIcon, CenterGuidesIcon, DownloadIcon, AlignObjectsLeftIcon, AlignObjectsCenterIcon, AlignObjectsRightIcon, AlignObjectsTopIcon, AlignObjectsMiddleIcon, AlignObjectsBottomIcon } from './components/Icons';
import { Overview } from './components/Overview';
import { drawLayer } from './canvasUtils';

type Alignment = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

const defaultFormatData: Omit<Format, 'id' | 'imageState'> = {
  name: 'New Format',
  width: 1080,
  height: 1080,
  safeArea: { top: 10, right: 10, bottom: 10, left: 10, unit: '%' },
  quality: 95,
  targetSizeKB: 500,
};

const defaultTextStyle: TextStyle = {
    fontFamily: 'Roboto',
    fontSize: 50,
    fontWeight: 'normal',
    fontStyle: 'normal',
    textAlign: 'left',
    textTransform: 'none',
    textDecoration: 'none',
    color: '#FFFFFF',
    lineHeight: 1.2,
    verticalAlign: 'top',
    shadow: undefined,
};

const defaultShapeStyle: ShapeStyle = {
    shape: 'rectangle',
    fill: { type: 'solid', color: '#bec2ff' }, // primary
    stroke: { type: 'solid', color: '#e5e1e6' }, // on-surface
    strokeWidth: 2,
    borderRadius: 8,
};

const getNewAnchorSettings = (): AnchorSettings => {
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
            portrait: config(),
        }
    };
};


const getInitialLayerSize = (img: HTMLImageElement, formatWidth: number, formatHeight: number) => {
    if (img.width === 0 || img.height === 0) {
      return { width: formatWidth, height: formatHeight };
    }
    const scaleX = formatWidth / img.width;
    const scaleY = formatHeight / img.height;
    const scale = Math.max(scaleX, scaleY);
    return { width: img.width * scale, height: img.height * scale };
}

const scaleLayerState = (
    globalLayer: GlobalLayer,
    sourceLayerState: LayerState,
    sourceFormat: { width: number; height: number },
    destFormat: { width: number; height: number },
): LayerState => {
    // Handle background layer special case to always cover/fill
    if (globalLayer.type === 'background' && globalLayer.image) {
        const { width: bgW, height: bgH } = getInitialLayerSize(globalLayer.image, destFormat.width, destFormat.height);
        return { 
            id: globalLayer.id, 
            x: destFormat.width / 2, 
            y: destFormat.height / 2, 
            width: bgW, 
            height: bgH,
            rotation: 0,
            opacity: 1,
        };
    }

    const scaleFactorW = destFormat.width / sourceFormat.width;
    const scaleFactorH = destFormat.height / sourceFormat.height;
    const avgScaleFactor = Math.sqrt(scaleFactorW * scaleFactorH); 

    const relativeX = sourceLayerState.x / sourceFormat.width;
    const relativeY = sourceLayerState.y / sourceFormat.height;

    const newLayerState: LayerState = {
        ...sourceLayerState,
        id: globalLayer.id,
        x: relativeX * destFormat.width,
        y: relativeY * destFormat.height,
    };

    switch(globalLayer.type) {
        case 'overlay':
            newLayerState.width = sourceLayerState.width * avgScaleFactor;
            newLayerState.height = sourceLayerState.height * avgScaleFactor;
            break;
            
        case 'shape':
            newLayerState.width = sourceLayerState.width * scaleFactorW;
            newLayerState.height = sourceLayerState.height * scaleFactorH;
            if (newLayerState.shapeStyle) {
                newLayerState.shapeStyle = {
                    ...newLayerState.shapeStyle,
                    strokeWidth: Math.max(1, newLayerState.shapeStyle.strokeWidth * avgScaleFactor),
                    borderRadius: (newLayerState.shapeStyle.borderRadius || 0) * avgScaleFactor,
                };
            }
            if (newLayerState.hasText && newLayerState.textStyle) {
                 newLayerState.textStyle.fontSize = Math.max(1, newLayerState.textStyle.fontSize * avgScaleFactor);
            }
            break;

        case 'text':
            newLayerState.width = sourceLayerState.width * scaleFactorW;
            newLayerState.height = sourceLayerState.height * scaleFactorH;
            if (newLayerState.textStyle) {
                newLayerState.textStyle = {
                    ...newLayerState.textStyle,
                    fontSize: Math.max(1, newLayerState.textStyle.fontSize * avgScaleFactor)
                };
            }
            break;
        
        default:
            newLayerState.width = sourceLayerState.width * scaleFactorW;
            newLayerState.height = sourceLayerState.height * scaleFactorH;
            break;
    }

    return newLayerState;
};


const App: React.FC = () => {
  const [globalLayers, setGlobalLayers] = useState<GlobalLayer[]>([]);
  const [originalFileName, setOriginalFileName] = useState<string>('');
  const [formats, setFormats] = useState<Format[]>([]);
  const [activeFormatId, setActiveFormatId] = useState<string | null>(null);
  const [activeMasterVariantType, setActiveMasterVariantType] = useState<'square' | 'landscape' | 'portrait'>('square');
  const [namingConvention, setNamingConvention] = useState<NamingConvention>({
    pattern: '[FORMAT_NAME]',
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  
  // UI State for Editor
  const [isOverviewVisible, setIsOverviewVisible] = useState(false);
  const [showSafeAreas, setShowSafeAreas] = useState(true);
  const [showCenterGuides, setShowCenterGuides] = useState(false);
  const [uiZoom, setUiZoom] = useState(1);
  const [isActualSize, setIsActualSize] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  
  const measureContextRef = useRef<CanvasRenderingContext2D | null>(null);
  const presetLoadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    measureContextRef.current = canvas.getContext('2d');
  }, []);

  const processImageFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const name = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                setOriginalFileName(name);
                
                const backgroundLayer: GlobalLayer = {
                    id: crypto.randomUUID(),
                    name: 'Background',
                    type: 'background',
                    src: img.src,
                    image: img,
                };
                setGlobalLayers([backgroundLayer]);
                setSelection([backgroundLayer.id]);

                const masterFormats: Format[] = [];
                const commonData = {
                    quality: 95,
                    targetSizeKB: 500,
                    safeArea: { top: 10, right: 10, bottom: 10, left: 10, unit: 'px' as const },
                };
                
                const squareMaster: Format = {
                    ...commonData,
                    id: crypto.randomUUID(),
                    name: 'Master Square',
                    width: 1080, height: 1080,
                    masterVariantType: 'square',
                    imageState: { layers: [] }
                };
                
                const landscapeMaster: Format = {
                    ...commonData,
                    id: crypto.randomUUID(),
                    name: 'Master Landscape',
                    width: 1920, height: 1080,
                    masterVariantType: 'landscape',
                    imageState: { layers: [] }
                };
                
                const portraitMaster: Format = {
                    ...commonData,
                    id: crypto.randomUUID(),
                    name: 'Master Portrait',
                    width: 1080, height: 1920,
                    masterVariantType: 'portrait',
                    imageState: { layers: [] }
                };

                masterFormats.push(squareMaster, landscapeMaster, portraitMaster);

                masterFormats.forEach(f => {
                    const { width: bgWidth, height: bgHeight } = getInitialLayerSize(img, f.width, f.height);
                    f.imageState.layers.push({
                        id: backgroundLayer.id,
                        x: f.width / 2, y: f.height / 2,
                        width: bgWidth, height: bgHeight,
                        rotation: 0,
                        opacity: 1,
                    });
                });

                const childFormats = formats.filter(f => !f.masterVariantType);
                const allFormats = [...masterFormats, ...childFormats];

                setFormats(allFormats);
                setActiveFormatId(squareMaster.id);
                setActiveMasterVariantType('square');
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    }
  }

  const getClosestMasterVariantType = (format: Format, allFormats: Format[]): 'square' | 'landscape' | 'portrait' => {
      if (format.width === 0 || format.height === 0) return 'square';
      const formatAR = format.width / format.height;

      const masterVariants = {
          square: allFormats.find(f => f.masterVariantType === 'square'),
          landscape: allFormats.find(f => f.masterVariantType === 'landscape'),
          portrait: allFormats.find(f => f.masterVariantType === 'portrait'),
      };

      if (!masterVariants.square || !masterVariants.landscape || !masterVariants.portrait) return 'square';

      const ar = {
          square: 1,
          landscape: 16/9,
          portrait: 9/16,
      };

      const distances = {
          square: Math.abs(formatAR - ar.square),
          landscape: Math.abs(formatAR - ar.landscape),
          portrait: Math.abs(formatAR - ar.portrait),
      };

      let closest: 'square' | 'landscape' | 'portrait' = 'square';
      if (distances.landscape < distances[closest]) closest = 'landscape';
      if (distances.portrait < distances[closest]) closest = 'portrait';
      
      return closest;
  };
  
  const updateFormatImageState = useCallback((id: string, updatedState: Partial<ImageState>) => {
      setFormats(prevFormats => {
        const formatToUpdate = prevFormats.find(f => f.id === id);
        if (!formatToUpdate) return prevFormats;

        // Update the target format first
        let newFormats = prevFormats.map(f => f.id === id ? { ...f, imageState: { ...f.imageState, ...updatedState }} : f);

        // If it's a master, propagate changes to linked children
        if (formatToUpdate.masterVariantType) {
          const masterType = formatToUpdate.masterVariantType;
          const updatedMaster = newFormats.find(f => f.id === id)!;
          
          newFormats = newFormats.map(childFormat => {
            if (childFormat.sourceMaster === masterType && !childFormat.isDetached) {
              // Resync this child format based on the updated master
              const newChildLayers = updatedMaster.imageState.layers.map(masterLayerState => {
                  const globalLayer = globalLayers.find(gl => gl.id === masterLayerState.id);
                  if (!globalLayer) return { ...masterLayerState, id: masterLayerState.id };
                  return scaleLayerState(globalLayer, masterLayerState, updatedMaster, childFormat);
              });
              return { ...childFormat, imageState: { ...childFormat.imageState, layers: newChildLayers }};
            }
            return childFormat;
          });
        }
        
        return newFormats;
      });
  }, [globalLayers]);

   const addNewFormat = (preset?: PresetFormat) => {
    setFormats(prevFormats => {
        const newFormatData = preset
            ? { ...defaultFormatData, ...preset }
            : { ...defaultFormatData, name: `Format ${prevFormats.filter(f => !f.masterVariantType).length + 1}` };

        const sourceMasterType = getClosestMasterVariantType({ ...newFormatData, id: '', imageState: { layers: [] } }, prevFormats);
        const sourceMaster = prevFormats.find(f => f.masterVariantType === sourceMasterType);
        if (!sourceMaster) {
            console.warn("Could not find a source master format. Cannot add new format.");
            return prevFormats;
        }

        const newFormat: Format = {
            ...newFormatData,
            id: crypto.randomUUID(),
            sourceMaster: sourceMasterType,
            isDetached: false,
            imageState: {
                layers: globalLayers.map(gl => {
                    const masterLayerState = sourceMaster.imageState.layers.find(l => l.id === gl.id);
                    if (!masterLayerState) {
                        return { id: gl.id, x: newFormatData.width / 2, y: newFormatData.height / 2, width: 100, height: 100, rotation: 0, opacity: 1, textStyle: gl.type === 'text' ? defaultTextStyle : undefined, shapeStyle: gl.type === 'shape' ? defaultShapeStyle : undefined };
                    }
                    return scaleLayerState(gl, masterLayerState, sourceMaster, { width: newFormatData.width, height: newFormatData.height });
                })
            },
        };

        setActiveFormatId(newFormat.id);
        return [...prevFormats, newFormat];
    });
  };

  const deleteFormat = (id: string) => {
    const formatToDelete = formats.find(f => f.id === id);
    if (!formatToDelete || formatToDelete.masterVariantType) return;

    const newFormats = formats.filter((f) => f.id !== id);
    setFormats(newFormats);
    if (activeFormatId === id) {
      setActiveFormatId(newFormats.length > 0 ? newFormats[0].id : null);
    }
  };

  const updateFormat = (id: string, updatedFields: Partial<Format>) => {
    setFormats(prevFormats => 
      prevFormats.map((f) => {
        if (f.id === id) {
          const newFormat = { ...f, ...updatedFields };

          const isReattaching = f.isDetached && updatedFields.isDetached === false;
          const isDimensionChange = updatedFields.width !== undefined || updatedFields.height !== undefined;

          const needsResync = (!newFormat.masterVariantType && !newFormat.isDetached) &&
              (isDimensionChange || updatedFields.sourceMaster !== undefined || isReattaching);

          if (needsResync) {
              const autoRecalculateSource = isDimensionChange && updatedFields.sourceMaster === undefined;

              const newSourceMasterType = autoRecalculateSource
                  ? getClosestMasterVariantType(newFormat, prevFormats)
                  : newFormat.sourceMaster;

              newFormat.sourceMaster = newSourceMasterType;

              const sourceMaster = prevFormats.find(fmt => fmt.masterVariantType === newSourceMasterType);
              
              if (sourceMaster) {
                  newFormat.imageState.layers = newFormat.imageState.layers.map(layerState => {
                      const masterLayerState = sourceMaster.imageState.layers.find(l => l.id === layerState.id);
                      const globalLayer = globalLayers.find(gl => gl.id === layerState.id);
                      if (!masterLayerState || !globalLayer) return layerState;

                       return scaleLayerState(globalLayer, masterLayerState, sourceMaster, newFormat);
                  });
              }
          }
          return newFormat;
        }
        return f;
      })
    );
  };

  const updateMasterFormatsFromSquare = (newSquareDim: number) => {
    if (newSquareDim <= 0) return;

    setFormats(prevFormats => {
        const masterSquare = prevFormats.find(f => f.masterVariantType === 'square');
        const masterLandscape = prevFormats.find(f => f.masterVariantType === 'landscape');
        const masterPortrait = prevFormats.find(f => f.masterVariantType === 'portrait');

        if (!masterSquare || !masterLandscape || !masterPortrait) return prevFormats;

        const newLandscapeWidth = Math.round(newSquareDim * 16 / 9);
        const newPortraitHeight = Math.round(newSquareDim * 16 / 9);

        return prevFormats.map(f => {
            if (f.id === masterSquare.id) {
                return { ...f, width: newSquareDim, height: newSquareDim };
            }
            if (f.id === masterLandscape.id) {
                return { ...f, width: newLandscapeWidth, height: newSquareDim };
            }
            if (f.id === masterPortrait.id) {
                return { ...f, width: newSquareDim, height: newPortraitHeight };
            }
            return f;
        });
    });
  };
  
  const syncMasterFromSquare = (targetMasterType: 'landscape' | 'portrait') => {
      setFormats(prevFormats => {
          const masterSquare = prevFormats.find(f => f.masterVariantType === 'square');
          const targetMaster = prevFormats.find(f => f.masterVariantType === targetMasterType);

          if (!masterSquare || !targetMaster) return prevFormats;

          const newLayers: LayerState[] = masterSquare.imageState.layers.map(squareLayer => {
              const globalLayer = globalLayers.find(gl => gl.id === squareLayer.id);
              if (!globalLayer) return squareLayer;
              return scaleLayerState(globalLayer, squareLayer, masterSquare, targetMaster);
          });

          return prevFormats.map(f => {
              if (f.id === targetMaster.id) {
                  return { ...f, imageState: { layers: newLayers } };
              }
              return f;
          });
      });
  };


  const addImageLayer = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const newGlobalLayer: GlobalLayer = {
          id: crypto.randomUUID(),
          name: `Layer ${globalLayers.length}`.substring(0, 10),
          type: 'overlay',
          src,
          image: img,
          anchorSettings: getNewAnchorSettings(),
        };
        setGlobalLayers(prev => [...prev, newGlobalLayer]);
        setSelection([newGlobalLayer.id]);

        setFormats(prevFormats => prevFormats.map(format => {
          const newLayerState: LayerState = {
            id: newGlobalLayer.id,
            x: format.width / 2,
            y: format.height / 2,
            width: img.width > 200 ? 200 : img.width,
            height: img.width > 200 ? 200 * (img.height / img.width) : img.height,
            rotation: 0,
            opacity: 1,
          };
          return { ...format, imageState: { ...format.imageState, layers: [...format.imageState.layers, newLayerState] } };
        }));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const addTextLayer = () => {
    const text = 'Editable Text';
    const newGlobalLayer: GlobalLayer = {
        id: crypto.randomUUID(),
        name: text.substring(0, 10),
        type: 'text',
        text: text,
        anchorSettings: getNewAnchorSettings(),
    };
    setGlobalLayers(prev => [...prev, newGlobalLayer]);
    setSelection([newGlobalLayer.id]);

    setFormats(prevFormats => prevFormats.map(format => {
      let textStyle = defaultTextStyle;
      let boxWidth = format.width * 0.5;
      let boxHeight = format.height * 0.2;

      if(format.masterVariantType !== 'square') {
          const squareMaster = prevFormats.find(f => f.masterVariantType === 'square');
          if (squareMaster) {
              const scaleFactor = format.width / squareMaster.width;
              textStyle = {...textStyle, fontSize: Math.round(textStyle.fontSize * scaleFactor)};
              boxWidth = (squareMaster.width * 0.5) * scaleFactor;
              boxHeight = (squareMaster.height * 0.2) * scaleFactor;
          }
      }

      const newLayerState: LayerState = {
        id: newGlobalLayer.id,
        x: format.width / 2,
        y: format.height / 2,
        width: boxWidth,
        height: boxHeight,
        rotation: 0,
        opacity: 1,
        textStyle: textStyle,
      };
      return { ...format, imageState: { ...format.imageState, layers: [...format.imageState.layers, newLayerState] } };
    }));
  };
  
  const addShapeLayer = () => {
    const newGlobalLayer: GlobalLayer = {
      id: crypto.randomUUID(),
      name: `Shape ${globalLayers.filter(l => l.type === 'shape').length + 1}`,
      type: 'shape',
      shapeStyle: defaultShapeStyle,
      anchorSettings: getNewAnchorSettings(),
    };
    setGlobalLayers(prev => [...prev, newGlobalLayer]);
    setSelection([newGlobalLayer.id]);

    setFormats(prevFormats => prevFormats.map(format => {
      let boxWidth = 200;
      let boxHeight = 200;
      let strokeWidth = defaultShapeStyle.strokeWidth;

      if(format.masterVariantType !== 'square') {
          const squareMaster = prevFormats.find(f => f.masterVariantType === 'square');
          if (squareMaster) {
              const scaleFactor = format.width / squareMaster.width;
              boxWidth *= scaleFactor;
              boxHeight *= scaleFactor;
              strokeWidth *= scaleFactor;
          }
      }

      const newLayerState: LayerState = {
        id: newGlobalLayer.id,
        x: format.width / 2,
        y: format.height / 2,
        width: boxWidth,
        height: boxHeight,
        rotation: 0,
        opacity: 1,
        shapeStyle: {...defaultShapeStyle, strokeWidth: Math.round(strokeWidth)},
        hasText: false,
      };
      return { ...format, imageState: { ...format.imageState, layers: [...format.imageState.layers, newLayerState] } };
    }));
  };

  const duplicateLayer = (idToDuplicate: string) => {
    const layerToDuplicate = globalLayers.find(l => l.id === idToDuplicate);
    if (!layerToDuplicate) return;

    const newLayerId = crypto.randomUUID();
    const newGlobalLayer: GlobalLayer = {
        ...layerToDuplicate,
        id: newLayerId,
        name: `${layerToDuplicate.name} Copy`.substring(0, 10),
        anchorSettings: layerToDuplicate.anchorSettings 
            ? JSON.parse(JSON.stringify(layerToDuplicate.anchorSettings)) 
            : getNewAnchorSettings(),
    };

    const dragIndex = globalLayers.findIndex(l => l.id === idToDuplicate);
    const newGlobalLayers = [...globalLayers];
    newGlobalLayers.splice(dragIndex, 0, newGlobalLayer); 
    setGlobalLayers(newGlobalLayers);

    const newFormats = formats.map(format => {
        const originalLayerState = format.imageState.layers.find(l => l.id === idToDuplicate);
        if (!originalLayerState) return format;

        const newLayerState: LayerState = {
            ...originalLayerState,
            id: newLayerId,
            x: originalLayerState.x + 20,
            y: originalLayerState.y + 20,
        };

        const originalLayerIndex = format.imageState.layers.findIndex(l => l.id === idToDuplicate);
        const newLayers = [...format.imageState.layers];
        newLayers.splice(originalLayerIndex, 0, newLayerState);

        return {
            ...format,
            imageState: { ...format.imageState, layers: newLayers }
        };
    });

    setFormats(newFormats);
    setSelection([newLayerId]);
};


  const removeLayer = (idToRemove: string) => {
    const layerToRemove = globalLayers.find(l => l.id === idToRemove);
    if (!layerToRemove) return;

    if (layerToRemove.type === 'background') {
      setGlobalLayers([]);
      setOriginalFileName('');
      setFormats([]);
      setActiveFormatId(null);
      setSelection([]);
    } else {
      if (selection.includes(idToRemove)) setSelection(prev => prev.filter(id => id !== idToRemove));
      setGlobalLayers(prev => prev.filter(l => l.id !== idToRemove));
      setFormats(prevFormats => prevFormats.map(format => ({
        ...format,
        imageState: { ...format.imageState, layers: format.imageState.layers.filter(l => l.id !== idToRemove), }
      })));
    }
  };

  const reorderLayers = (dragId: string, dropId: string) => {
    setGlobalLayers(prevLayers => {
        const dragIndex = prevLayers.findIndex(l => l.id === dragId);
        const dropIndex = prevLayers.findIndex(l => l.id === dropId);
        if (dragIndex === -1 || dropIndex === -1) return prevLayers;
        
        const newLayers = [...prevLayers];
        const [draggedItem] = newLayers.splice(dragIndex, 1);
        newLayers.splice(dropIndex, 0, draggedItem);
        return newLayers;
    });
  };

  const updateLayer = (id: string, updatedFields: Partial<GlobalLayer>) => {
    const originalLayer = globalLayers.find(l => l.id === id);
    if (!originalLayer) return;

    if ((originalLayer.type === 'text' || originalLayer.type === 'shape') && updatedFields.text !== undefined) {
        updatedFields.name = updatedFields.text.substring(0, 10);
    } else if (originalLayer.type !== 'text' && updatedFields.name !== undefined) {
        updatedFields.name = updatedFields.name.substring(0, 10);
    }

    const updatedGlobalLayer = { ...originalLayer, ...updatedFields } as GlobalLayer;

    setGlobalLayers(prev => prev.map(l => l.id === id ? updatedGlobalLayer : l));
  };
  
  const updateLayerState = (layerId: string, stateUpdate: Partial<LayerState>) => {
    const formatId = activeFormatId;
    if (!formatId) return;
    
    // Special handling for toggling text on a shape
    if (stateUpdate.hasText === true) {
        const layer = globalLayers.find(l => l.id === layerId);
        if (layer && layer.type === 'shape' && !layer.text) {
             updateLayer(layerId, { text: 'New Text' });
        }
        if (!stateUpdate.textStyle) {
            stateUpdate.textStyle = defaultTextStyle;
        }
    }
    
    setFormats(prevFormats => {
        const newFormats = [...prevFormats];
        const activeFormatIndex = newFormats.findIndex(f => f.id === formatId);
        if (activeFormatIndex === -1) return prevFormats;

        let activeFormat = { ...newFormats[activeFormatIndex] };
        activeFormat.imageState = {
            ...activeFormat.imageState,
            layers: activeFormat.imageState.layers.map(l => 
                l.id === layerId ? { ...l, ...stateUpdate } : l
            )
        };
        newFormats[activeFormatIndex] = activeFormat;
        
        if (activeFormat.masterVariantType) {
            updateFormatImageState(activeFormat.id, { layers: activeFormat.imageState.layers });
        }
        
        return newFormats;
    });
  };

  const updateLayerStyle = (layerId: string, styleUpdate: Partial<TextStyle>) => {
    const formatId = activeFormatId;
    if (!formatId) return;

    const globalLayer = globalLayers.find(gl => gl.id === layerId);
    if (!globalLayer) return;

    setFormats(prevFormats => {
        const newFormats = [...prevFormats];
        const activeFormatIndex = newFormats.findIndex(f => f.id === formatId);
        if (activeFormatIndex === -1) return prevFormats;

        let activeFormat = { ...newFormats[activeFormatIndex] };
        activeFormat.imageState = {
            ...activeFormat.imageState,
            layers: activeFormat.imageState.layers.map(l => {
                if (l.id === layerId) {
                    const newTextStyle = { ...(l.textStyle || defaultTextStyle), ...styleUpdate };
                    return { ...l, textStyle: newTextStyle };
                }
                return l;
            })
        };
        newFormats[activeFormatIndex] = activeFormat;

        if (activeFormat.masterVariantType) {
            updateFormatImageState(activeFormat.id, { layers: activeFormat.imageState.layers });
        }
        
        return newFormats;
    });
};

const updateLayerShapeStyle = (layerId: string, styleUpdate: Partial<ShapeStyle>) => {
    const formatId = activeFormatId;
    if (!formatId) return;

    setFormats(prevFormats => {
        const newFormats = [...prevFormats];
        const activeFormatIndex = newFormats.findIndex(f => f.id === formatId);
        if (activeFormatIndex === -1) return prevFormats;

        let activeFormat = { ...newFormats[activeFormatIndex] };
        activeFormat.imageState = {
            ...activeFormat.imageState,
            layers: activeFormat.imageState.layers.map(l => {
                if (l.id === layerId) {
                    const newShapeStyle = { ...l.shapeStyle!, ...styleUpdate };
                    return { ...l, shapeStyle: newShapeStyle };
                }
                return l;
            })
        };
        newFormats[activeFormatIndex] = activeFormat;

        if (activeFormat.masterVariantType) {
            updateFormatImageState(activeFormat.id, { layers: activeFormat.imageState.layers });
        }
        
        return newFormats;
    });
};


  const updateLayerAnchor = (layerId: string, settings: AnchorSettings) => {
      setGlobalLayers(prev => prev.map(l => l.id === layerId ? { ...l, anchorSettings: settings } : l));

      setFormats(prevFormats => prevFormats.map(format => {
        if (format.isDetached) return format;

        const layerState = format.imageState.layers.find(l => l.id === layerId);
        if (!layerState) return format;

        const sourceMaster = format.masterVariantType || format.sourceMaster;
        
        let activeConfig: AnchorConfig | undefined;

        if (settings.customRulesEnabled && sourceMaster) {
            activeConfig = settings.masterConfigs[sourceMaster];
        } else {
            activeConfig = settings.globalConfig;
        }

        if (!activeConfig || !activeConfig.enabled) {
          return format;
        }

        const { vertical, horizontal, verticalMargin, horizontalMargin, unit } = activeConfig;
        const { width: formatWidth, height: formatHeight } = format;
        const { width: layerWidth, height: layerHeight } = layerState;

        let newX, newY;
        
        const hMargin = unit === '%' ? formatWidth * (horizontalMargin / 100) : horizontalMargin;
        const vMargin = unit === '%' ? formatHeight * (verticalMargin / 100) : verticalMargin;

        if (horizontal === 'left') { newX = hMargin + layerWidth / 2; }
        else if (horizontal === 'right') { newX = formatWidth - hMargin - layerWidth / 2; }
        else { newX = formatWidth / 2; }
        
        if (vertical === 'top') { newY = vMargin + layerHeight / 2; }
        else if (vertical === 'bottom') { newY = formatHeight - vMargin - layerHeight / 2; }
        else { newY = formatHeight / 2; }

        const newLayers = format.imageState.layers.map(l => l.id === layerId ? { ...l, x: newX, y: newY } : l);
        return { ...format, imageState: { ...format.imageState, layers: newLayers } };
      }));
  };

  const handleLayerDragEnd = (layerId: string, formatId: string) => {
    const layer = globalLayers.find(l => l.id === layerId);
    const format = formats.find(f => f.id === formatId);

    if (!layer || !format || !layer.anchorSettings) return;

    const { anchorSettings } = layer;
    const layerState = format.imageState.layers.find(l => l.id === layerId);
    if (!layerState) return;

    const sourceMaster = format.masterVariantType || format.sourceMaster;
    
    let activeConfig: AnchorConfig | undefined;
    if (anchorSettings.customRulesEnabled && sourceMaster) {
        activeConfig = anchorSettings.masterConfigs[sourceMaster];
    } else {
        activeConfig = anchorSettings.globalConfig;
    }

    if (activeConfig && activeConfig.enabled && !format.isDetached) {
        // ANCHORING IS ON: Snap the layer back to its defined anchor position.
        const { vertical, horizontal, verticalMargin, horizontalMargin, unit } = activeConfig;
        const { width: formatWidth, height: formatHeight } = format;
        const { width: layerWidth, height: layerHeight } = layerState;

        let newX, newY;
        
        const hMargin = unit === '%' ? formatWidth * (horizontalMargin / 100) : horizontalMargin;
        const vMargin = unit === '%' ? formatHeight * (verticalMargin / 100) : verticalMargin;

        if (horizontal === 'left') { newX = hMargin + layerWidth / 2; }
        else if (horizontal === 'right') { newX = formatWidth - hMargin - layerWidth / 2; }
        else { newX = formatWidth / 2; }
        
        if (vertical === 'top') { newY = vMargin + layerHeight / 2; }
        else if (vertical === 'bottom') { newY = formatHeight - vMargin - layerHeight / 2; }
        else { newY = formatHeight / 2; }

        setFormats(prevFormats => prevFormats.map(f => {
            if (f.id === formatId) {
                const newLayers = f.imageState.layers.map(l => 
                    l.id === layerId ? { ...l, x: newX, y: newY } : l
                );
                return { ...f, imageState: { ...f.imageState, layers: newLayers }};
            }
            return f;
        }));
    }
    // If anchoring is disabled or not applicable, do nothing.
    // The new position from the drag (updated during mouseMove) is preserved.
  };

  const replaceLayerImage = (layerIdToReplace: string, file: File) => {
    if (!file || !file.type.startsWith('image/')) {
        console.error("Invalid file type for layer replacement.");
        return;
    }

    const layerToReplace = globalLayers.find(l => l.id === layerIdToReplace);
    if (layerToReplace && layerToReplace.type === 'background') {
        processImageFile(file);
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        setGlobalLayers(prevLayers =>
          prevLayers.map(layer =>
            layer.id === layerIdToReplace
              ? { ...layer, src, image: img }
              : layer
          )
        );

        setFormats(prevFormats =>
          prevFormats.map(format => {
            const oldLayerState = format.imageState.layers.find(l => l.id === layerIdToReplace);
            if (!oldLayerState) return format;
            const { width: oldWidth, height: oldHeight } = oldLayerState;
            const { naturalWidth: newNaturalWidth, naturalHeight: newNaturalHeight } = img;
            if (newNaturalWidth === 0 || newNaturalHeight === 0) return format;
            
            const newAspectRatio = newNaturalWidth / newNaturalHeight;
            const oldAspectRatio = oldWidth / oldHeight;
            let newWidth, newHeight;

            if (newAspectRatio > oldAspectRatio) {
              newWidth = oldWidth;
              newHeight = oldWidth / newAspectRatio;
            } else {
              newHeight = oldHeight;
              newWidth = oldHeight * newAspectRatio;
            }
            
            const newLayers = format.imageState.layers.map(l =>
              l.id === layerIdToReplace
                ? { ...l, width: newWidth, height: newHeight }
                : l
            );
            return { ...format, imageState: { ...format.imageState, layers: newLayers } };
          })
        );
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleExport = async () => {
    const originalImage = globalLayers.find(l => l.type === 'background');
    if (!originalImage || formats.length === 0) return;

    setIsExporting(true);
    const JSZip = window.JSZip;
    if (!JSZip) {
        alert("Could not create zip file. JSZip library is missing.");
        setIsExporting(false);
        return;
    }
    const zip = new JSZip();

    try {
        const exportableFormats = formats.filter(f => !f.masterVariantType);
        const blobPromises = exportableFormats.map(format => {
            return new Promise<{ blob: Blob, fileName: string }>((resolve, reject) => {
                const offscreenCanvas = document.createElement('canvas');
                offscreenCanvas.width = format.width;
                offscreenCanvas.height = format.height;
                const ctx = offscreenCanvas.getContext('2d');
                if (!ctx) return reject(new Error('Could not get canvas context'));
                
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, format.width, format.height);

                globalLayers.forEach(layer => {
                    const layerState = format.imageState.layers.find(l => l.id === layer.id);
                    if (!layerState) return;
                    drawLayer(ctx, layer, layerState, true);
                });

                const fileName = namingConvention.pattern
                    .replace(/\[FILENAME\]/g, originalFileName)
                    .replace(/\[FORMAT_NAME\]/g, format.name)
                    .replace(/\[DIMENSIONS\]/g, `${format.width}x${format.height}`) + '.jpeg';

                offscreenCanvas.toBlob((blob) => {
                    if (blob) resolve({ blob, fileName });
                    else reject(new Error(`Failed to create blob for format: ${format.name}`));
                }, 'image/jpeg', format.quality / 100);
            });
        });

        const results = await Promise.all(blobPromises);
        for (const { blob, fileName } of results) {
            zip.file(fileName, blob);
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const zipFileName = `${originalFileName || 'exports'}.zip`;
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = zipFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error("Export failed:", error);
        alert("An error occurred during the export process.");
    } finally {
        setIsExporting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (globalLayers.some(l => l.type === 'background')) {
            addImageLayer(file);
        } else {
            processImageFile(file);
        }
        e.dataTransfer.clearData();
    }
  };

  const handleSavePreset = () => {
    const presetFormats: PresetFormat[] = formats
      .filter(f => !f.masterVariantType)
      .map(({ name, width, height, safeArea }) => ({
        name,
        width,
        height,
        safeArea,
      }));
    const preset: Preset = { formats: presetFormats, namingConvention };
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'crop-presets.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const handleLoadPreset = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = e.target?.result as string;
        const preset: Preset = JSON.parse(result);
        if (preset.formats && preset.namingConvention) {
          preset.formats.forEach(pf => addNewFormat(pf));
          setNamingConvention(preset.namingConvention);
        } else {
            alert('Invalid preset file format.');
        }
      } catch (error) {
        console.error('Error loading preset:', error);
        alert('Failed to load preset file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };
  
  const activeFormat = formats.find((f) => f.id === activeFormatId);
  const originalImage = globalLayers.find(l => l.type === 'background')?.image || null;

  const handleZoom = (factor: number) => {
    setIsActualSize(false);
    setUiZoom(z => z * factor);
  };

  const handleActualSizeClick = () => {
    if (isActualSize) {
      setIsActualSize(false);
      setUiZoom(1);
    } else {
      setIsActualSize(true);
    }
  };

  const switchActiveMasterVariant = (type: 'square' | 'landscape' | 'portrait') => {
      const masterFormat = formats.find(f => f.masterVariantType === type);
      if (masterFormat) {
          setActiveMasterVariantType(type);
          setActiveFormatId(masterFormat.id);
      }
  };
  
  const handleFormatSelect = (formatId: string) => {
      setActiveFormatId(formatId);
      setIsOverviewVisible(false);
  }

    const handleAlignment = (alignment: Alignment) => {
        if (!activeFormat || selection.length < 2) return;

        const layerStates = activeFormat.imageState.layers.filter(l => selection.includes(l.id));
        if (layerStates.length < 2) return;

        const bbox = {
            left: Math.min(...layerStates.map(l => l.x - l.width / 2)),
            top: Math.min(...layerStates.map(l => l.y - l.height / 2)),
            right: Math.max(...layerStates.map(l => l.x + l.width / 2)),
            bottom: Math.max(...layerStates.map(l => l.y + l.height / 2)),
            center: 0,
            middle: 0,
        };
        bbox.center = bbox.left + (bbox.right - bbox.left) / 2;
        bbox.middle = bbox.top + (bbox.bottom - bbox.top) / 2;

        const newLayers = activeFormat.imageState.layers.map(layer => {
            if (selection.includes(layer.id)) {
                const newLayer = { ...layer };
                switch (alignment) {
                    case 'left': newLayer.x = bbox.left + layer.width / 2; break;
                    case 'right': newLayer.x = bbox.right - layer.width / 2; break;
                    case 'center': newLayer.x = bbox.center; break;
                    case 'top': newLayer.y = bbox.top + layer.height / 2; break;
                    case 'bottom': newLayer.y = bbox.bottom - layer.height / 2; break;
                    case 'middle': newLayer.y = bbox.middle; break;
                }
                return newLayer;
            }
            return layer;
        });

        updateFormatImageState(activeFormat.id, { layers: newLayers });
    };

  return (
    <div className="h-screen bg-[var(--md-sys-color-surface)]">
      <main className="flex h-full overflow-hidden flex-col md:flex-row">
        <div 
          className="flex-grow flex relative"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
            {!globalLayers.length ? (
                 <div className={`w-full h-full flex items-center justify-center p-4 m-4 border-2 border-dashed rounded-3xl transition-colors ${isDragOver ? 'border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)]/20' : 'border-[var(--md-sys-color-outline)]'}`}>
                    <div className="text-center text-[var(--md-sys-color-on-surface-variant)]">
                        <UploadIcon className="text-6xl mx-auto mb-4"/>
                        <h2 className="text-2xl font-bold text-[var(--md-sys-color-on-surface)]">Drag & Drop an image here</h2>
                    </div>
                </div>
            ) : (
                <>
                    {globalLayers.length > 0 && (
                        <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                            <input type="file" accept=".json" ref={presetLoadInputRef} onChange={handleLoadPreset} className="hidden" />
                            <button onClick={handleSavePreset} className="flex items-center gap-2 px-4 py-2 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full font-medium transition-colors border border-[var(--md-sys-color-outline-variant)] shadow-lg" aria-label="Save Presets">
                                <DownloadIcon className="text-xl" />
                                <span>Save</span>
                            </button>
                            <button onClick={() => presetLoadInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full font-medium transition-colors border border-[var(--md-sys-color-outline-variant)] shadow-lg" aria-label="Load Presets">
                                <UploadIcon className="text-xl" />
                                <span>Load</span>
                            </button>
                        </div>
                    )}
                    {isOverviewVisible ? (
                        <Overview 
                            formats={formats}
                            globalLayers={globalLayers}
                            showSafeAreas={showSafeAreas}
                            showCenterGuides={showCenterGuides}
                            onFormatSelect={handleFormatSelect}
                        />
                    ) : (
                        <Editor
                            format={activeFormat}
                            globalLayers={globalLayers}
                            onFormatUpdate={updateFormatImageState}
                            onLayerDragEnd={handleLayerDragEnd}
                            onUpdateLayer={updateLayer}
                            selection={selection}
                            setSelection={setSelection}
                            uiZoom={uiZoom}
                            isActualSize={isActualSize}
                            showSafeAreas={showSafeAreas}
                            showCenterGuides={showCenterGuides}
                            panOffset={panOffset}
                            setPanOffset={setPanOffset}
                        />
                    )}
                    {originalImage && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-[var(--md-sys-color-surface-container-high)]/80 backdrop-blur-sm shadow-lg rounded-2xl p-1 flex items-center text-sm border border-[var(--md-sys-color-outline-variant)]/50">
                            {!isOverviewVisible && selection.length > 1 && (
                                <>
                                    <div className="flex items-center gap-1" >
                                        <button onClick={() => handleAlignment('left')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Left"><AlignObjectsLeftIcon className="text-xl" /></button>
                                        <button onClick={() => handleAlignment('center')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Center"><AlignObjectsCenterIcon className="text-xl" /></button>
                                        <button onClick={() => handleAlignment('right')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Right"><AlignObjectsRightIcon className="text-xl" /></button>
                                        <button onClick={() => handleAlignment('top')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Top"><AlignObjectsTopIcon className="text-xl" /></button>
                                        <button onClick={() => handleAlignment('middle')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Middle"><AlignObjectsMiddleIcon className="text-xl" /></button>
                                        <button onClick={() => handleAlignment('bottom')} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Align Bottom"><AlignObjectsBottomIcon className="text-xl" /></button>
                                    </div>
                                    <div className="w-px h-5 bg-[var(--md-sys-color-outline-variant)] mx-2"></div>
                                </>
                            )}
                            <div className="flex items-center gap-1">
                                {isOverviewVisible ? (
                                    <button onClick={() => setIsOverviewVisible(false)} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Switch to Edit View"><PencilSquareIcon className="text-xl"/></button>
                                ) : (
                                    <button onClick={() => setIsOverviewVisible(true)} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Switch to Overview"><GridIcon className="text-xl"/></button>
                                )}
                                <button onClick={() => setShowSafeAreas(s => !s)} className={`p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors ${showSafeAreas ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : ''}`} aria-label="Toggle Safe Areas">
                                    {showSafeAreas ? <EyeIcon className="text-xl"/> : <EyeSlashIcon className="text-xl"/>}
                                </button>
                                <button onClick={() => setShowCenterGuides(s => !s)} className={`p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors ${showCenterGuides ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : ''}`} aria-label="Toggle Center Guides">
                                    <CenterGuidesIcon className="text-xl"/>
                                </button>
                            </div>
                            
                            {!isOverviewVisible && (
                                <>
                                    <div className="w-px h-5 bg-[var(--md-sys-color-outline-variant)] mx-2"></div>
                                    
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => handleZoom(1 / 1.2)} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Zoom Out"><ZoomOutIcon className="text-xl"/></button>
                                        <button onClick={() => handleZoom(1.2)} className="p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors" aria-label="Zoom In"><ZoomInIcon className="text-xl"/></button>
                                        <button onClick={handleActualSizeClick} className={`p-2 hover:bg-[var(--md-sys-color-surface-container-highest)] rounded-full transition-colors ${isActualSize ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]' : ''}`} aria-label="Toggle Actual Size">
                                            <ActualSizeIcon className="text-xl"/>
                                        </button>
                                    </div>

                                    {activeFormat?.masterVariantType && (activeFormat.masterVariantType === 'landscape' || activeFormat.masterVariantType === 'portrait') && (
                                        <>
                                            <div className="w-px h-5 bg-[var(--md-sys-color-outline-variant)] mx-2"></div>
                                            <button
                                                onClick={() => syncMasterFromSquare(activeFormat.masterVariantType as 'landscape' | 'portrait')}
                                                className="px-4 py-1.5 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] hover:opacity-90 rounded-full font-medium transition-opacity"
                                                aria-label="Sync from 1:1 Master"
                                            >
                                                SYNC
                                            </button>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
        {!isOverviewVisible && (
            <Sidebar
                formats={formats}
                setFormats={setFormats}
                activeFormatId={activeFormatId}
                setActiveFormatId={setActiveFormatId}
                activeMasterVariantType={activeMasterVariantType}
                onSwitchMasterVariant={switchActiveMasterVariant}
                namingConvention={namingConvention}
                setNamingConvention={setNamingConvention}
                globalLayers={globalLayers}
                onAddImageLayer={addImageLayer}
                onAddTextLayer={addTextLayer}
                onAddShapeLayer={addShapeLayer}
                onRemoveLayer={removeLayer}
                onDuplicateLayer={duplicateLayer}
                onReorderLayers={reorderLayers}
                onUpdateLayer={updateLayer}
                onUpdateLayerState={updateLayerState}
                onUpdateLayerStyle={updateLayerStyle}
                onUpdateLayerShapeStyle={updateLayerShapeStyle}
                onReplaceLayerImage={replaceLayerImage}
                onUpdateLayerAnchor={updateLayerAnchor}
                onExport={handleExport}
                isExporting={isExporting}
                selection={selection}
                setSelection={setSelection}
                originalImage={originalImage}
                onAddNewFormat={addNewFormat}
                onDeleteFormat={deleteFormat}
                onUpdateFormat={updateFormat}
                onUpdateMasterFormatsFromSquare={updateMasterFormatsFromSquare}
                activeFormat={activeFormat}
            />
        )}
      </main>
    </div>
  );
};

export default App;