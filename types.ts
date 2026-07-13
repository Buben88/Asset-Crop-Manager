
export type ColorStop = {
  color: string;
  opacity: number; // 0-1
};

export type Gradient = {
  type: 'gradient';
  angle: number; // degrees
  stops: [ColorStop, ColorStop];
};

export type Solid = {
  type: 'solid';
  color: string;
};

export type Fill = Solid | Gradient;


export interface GlobalLayer {
  id: string;
  name: string;
  type: 'background' | 'overlay' | 'text' | 'shape';
  src?: string;
  image?: HTMLImageElement;
  text?: string;
  anchorSettings?: AnchorSettings;
  shapeStyle?: ShapeStyle;
}

export interface TextShadow {
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textAlign: 'left' | 'center' | 'right';
  textTransform: 'none' | 'uppercase' | 'lowercase';
  textDecoration?: 'none' | 'underline';
  color: string;
  lineHeight?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  shadow?: TextShadow;
}

export interface ShapeStyle {
  shape: 'rectangle' | 'ellipse';
  fill: Fill;
  stroke: Fill;
  strokeWidth: number; // in px
  borderRadius?: number; // for rectangles
}

export interface LayerState {
  id: string; // Corresponds to GlobalLayer id
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number; // 0 to 1, for the whole layer
  rotation: number; // in degrees
  textStyle?: TextStyle;
  shapeStyle?: ShapeStyle;
  hasText?: boolean; // for shapes
}

export interface ImageState {
  layers: LayerState[]; // Render order is array order (index 0 is bottom)
}

export interface SafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit: 'px' | '%';
}

export interface Format {
  id: string;
  name: string;
  width: number;
  height: number;
  safeArea: SafeArea;
  imageState: ImageState;
  quality: number; // Export quality from 1 to 100
  targetSizeKB?: number; // Target file size in KB for export
  masterVariantType?: 'square' | 'landscape' | 'portrait';
  sourceMaster?: 'square' | 'landscape' | 'portrait';
  isDetached?: boolean;
}

export interface NamingConvention {
  pattern: string; // e.g., '[FILENAME]_[FORMAT_NAME]_[DIMENSIONS]'
}

// Preset format for saving/loading, excludes image-specific state
export type PresetFormat = Omit<Format, 'id' | 'imageState' | 'quality' | 'sourceMaster' | 'isDetached' | 'targetSizeKB'>;


export interface Preset {
  formats: PresetFormat[];
  namingConvention: NamingConvention;
}

export interface AnchorConfig {
  enabled: boolean;
  vertical: 'top' | 'bottom' | 'center';
  horizontal: 'left' | 'right' | 'center';
  verticalMargin: number;
  horizontalMargin: number;
  unit: 'px' | '%';
}

export interface AnchorSettings {
  customRulesEnabled: boolean;
  globalConfig: AnchorConfig;
  masterConfigs: {
    square: AnchorConfig;
    landscape: AnchorConfig;
    portrait: AnchorConfig;
  };
}


declare global {
  interface Window {
    JSZip: any;
  }
}