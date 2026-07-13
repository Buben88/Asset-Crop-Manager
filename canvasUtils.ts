import type { GlobalLayer, LayerState, Fill } from './types';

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

const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
    if (width < 2 * radius) radius = width / 2;
    if (height < 2 * radius) radius = height / 2;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
};

const getGradientCoords = (width: number, height: number, angle: number) => {
    const angleRad = ((angle - 90) % 360) * Math.PI / 180;
    const length = Math.abs(width * Math.cos(angleRad)) + Math.abs(height * Math.sin(angleRad));
    const x1 = -Math.cos(angleRad) * length / 2;
    const y1 = -Math.sin(angleRad) * length / 2;
    return { x1, y1, x2: -x1, y2: -y1 };
}

const getFillStyle = (ctx: CanvasRenderingContext2D, fill: Fill, x: number, y: number, width: number, height: number): string | CanvasGradient => {
    if (fill.type === 'solid') {
        return fill.color;
    }
    const coords = getGradientCoords(width, height, fill.angle);
    const grd = ctx.createLinearGradient(x + coords.x1, y + coords.y1, x + coords.x2, y + coords.y2);
    grd.addColorStop(0, hexToRgba(fill.stops[0].color, fill.stops[0].opacity));
    grd.addColorStop(1, hexToRgba(fill.stops[1].color, fill.stops[1].opacity));
    return grd;
}

const drawTextOnCanvas = (ctx: CanvasRenderingContext2D, layer: GlobalLayer, state: LayerState, isExporting: boolean) => {
    const { text } = layer;
    const { x, y, width, height, textStyle } = state;
    if (!text || !textStyle) return;

    ctx.save();

    // Set styles
    ctx.font = `${textStyle.fontStyle} ${textStyle.fontWeight} ${textStyle.fontSize}px ${textStyle.fontFamily}`;
    ctx.fillStyle = textStyle.color;
    ctx.textAlign = textStyle.textAlign as CanvasTextAlign;
    ctx.textBaseline = 'middle';

    // Prepare text
    let renderText = text;
    if (textStyle.textTransform === 'uppercase') renderText = renderText.toUpperCase();
    if (textStyle.textTransform === 'lowercase') renderText = renderText.toLowerCase();

    const manualLines = renderText.split('\n');
    const finalLines: string[] = [];
    const lineHeight = textStyle.fontSize * (textStyle.lineHeight || 1.2);

    // Word wrap for each manual line
    manualLines.forEach(manualLine => {
        const words = manualLine.split(' ');
        let currentLine = words[0] || '';
        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const testLine = currentLine + ' ' + word;
            const metrics = ctx.measureText(testLine);
            if (metrics.width > width && i > 0) {
                finalLines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        }
        finalLines.push(currentLine);
    });

    // Vertical alignment
    const textBlockHeight = finalLines.length * lineHeight;
    let startY;
    const vAlign = textStyle.verticalAlign || 'top';
    if (vAlign === 'top') {
        startY = y - height / 2 + lineHeight / 2;
    } else if (vAlign === 'middle') {
        startY = y - textBlockHeight / 2 + lineHeight / 2;
    } else { // bottom
        startY = y + height / 2 - textBlockHeight + lineHeight / 2;
    }
    
    // Horizontal alignment
    let lineX;
    if (textStyle.textAlign === 'left') {
        lineX = x - width / 2;
    } else if (textStyle.textAlign === 'right') {
        lineX = x + width / 2;
    } else {
        lineX = x;
    }
    
    // Apply shadow
    if (textStyle.shadow) {
        const { color, blur, offsetX, offsetY, opacity } = textStyle.shadow;
        ctx.shadowColor = hexToRgba(color, opacity);
        ctx.shadowBlur = blur;
        ctx.shadowOffsetX = offsetX;
        ctx.shadowOffsetY = offsetY;
    }

    // Draw text
    finalLines.forEach((line, index) => {
        ctx.fillText(line, lineX, startY + index * lineHeight);
    });

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Draw underline
    if (textStyle.textDecoration === 'underline') {
        ctx.strokeStyle = textStyle.color;
        ctx.lineWidth = Math.max(1, textStyle.fontSize / 15);
        ctx.beginPath();
        finalLines.forEach((line, index) => {
            const metrics = ctx.measureText(line);
            const lineY = startY + index * lineHeight + textStyle.fontSize / 2 + ctx.lineWidth;
            
            let lineStartX = lineX;
            if (ctx.textAlign === 'center') {
                lineStartX = lineX - metrics.width / 2;
            } else if (ctx.textAlign === 'right') {
                lineStartX = lineX - metrics.width;
            }
            ctx.moveTo(lineStartX, lineY);
            ctx.lineTo(lineStartX + metrics.width, lineY);
        });
        ctx.stroke();
    }
    
    // Draw overflow indicator only for pure text layers and only in the editor
    if (!isExporting && layer.type === 'text' && textBlockHeight > height) {
        ctx.strokeStyle = '#ffb4ab'; // M3 Error Color
        ctx.lineWidth = 1;
        ctx.strokeRect(x - width/2, y - height/2, width, height);
    }

    ctx.restore();
}

const drawShapeOnCanvas = (ctx: CanvasRenderingContext2D, layer: GlobalLayer, state: LayerState, isExporting: boolean) => {
    const { x, y, width, height, rotation, opacity, shapeStyle, hasText } = state;
    if (!shapeStyle) return;

    ctx.save();
    
    ctx.globalAlpha = opacity;
    
    ctx.translate(x, y);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.translate(-x, -y);

    const halfW = width / 2;
    const halfH = height / 2;
    const rectX = x - halfW;
    const rectY = y - halfH;

    // Prepare shape path
    switch(shapeStyle.shape) {
        case 'rectangle':
            drawRoundedRect(ctx, rectX, rectY, width, height, shapeStyle.borderRadius || 0);
            break;
        case 'ellipse':
            ctx.beginPath();
            ctx.ellipse(x, y, halfW, halfH, 0, 0, 2 * Math.PI);
            break;
    }

    // Fill
    ctx.fillStyle = getFillStyle(ctx, shapeStyle.fill, x, y, width, height);
    ctx.fill();
    
    // Stroke
    if (shapeStyle.strokeWidth > 0) {
        ctx.strokeStyle = getFillStyle(ctx, shapeStyle.stroke, x, y, width, height);
        ctx.lineWidth = shapeStyle.strokeWidth;
        ctx.stroke();
    }
    
    ctx.restore(); // Restore before drawing text to avoid rotating the text inside

    if (hasText) {
        drawTextOnCanvas(ctx, layer, state, isExporting);
    }
}

const drawImageOnCanvas = (ctx: CanvasRenderingContext2D, layer: GlobalLayer, state: LayerState) => {
    if (!layer.image) return;
    const { x, y, width, height, rotation, opacity } = state;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.translate(-x, -y);
    ctx.drawImage(layer.image, x - width/2, y - height/2, width, height);
    ctx.restore();
};

export const drawLayer = (ctx: CanvasRenderingContext2D, layer: GlobalLayer, state: LayerState, isExporting = false) => {
    switch (layer.type) {
        case 'background':
        case 'overlay':
            drawImageOnCanvas(ctx, layer, state);
            break;
        case 'text':
            drawTextOnCanvas(ctx, layer, state, isExporting);
            break;
        case 'shape':
            drawShapeOnCanvas(ctx, layer, state, isExporting);
            break;
    }
};