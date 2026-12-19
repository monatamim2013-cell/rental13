const MAX_MEDIA_DATA_URL_LEN = 320000;

function encodeCanvasUnderLimit(canvas: HTMLCanvasElement, initialQuality: number): string {
  const qualities = [initialQuality, 0.72, 0.56, 0.42];
  for (const q of qualities) {
    const url = canvas.toDataURL('image/jpeg', q);
    if (url.length <= MAX_MEDIA_DATA_URL_LEN) {
      return url;
    }
  }

  let current = canvas;
  for (let step = 0; step < 3; step += 1) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(160, Math.round(current.width * 0.75));
    scaled.height = Math.max(160, Math.round(current.height * 0.75));
    const ctx = scaled.getContext('2d');
    if (!ctx) break;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, scaled.width, scaled.height);
    ctx.drawImage(current, 0, 0, scaled.width, scaled.height);
    const url = scaled.toDataURL('image/jpeg', 0.6);
    if (url.length <= MAX_MEDIA_DATA_URL_LEN) {
      return url;
    }
    current = scaled;
  }

  return current.toDataURL('image/jpeg', 0.45).slice(0, MAX_MEDIA_DATA_URL_LEN);
}

function computeCenterCropAndOutputSize(
  srcW: number,
  srcH: number,
  maxDim: number,
  targetAspect?: number
): { sx: number; sy: number; sw: number; sh: number; outW: number; outH: number } {
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (targetAspect && targetAspect > 0) {
    const srcAspect = srcW / srcH;
    if (srcAspect > targetAspect) {
      sw = Math.round(srcH * targetAspect);
      sx = Math.max(0, Math.round((srcW - sw) / 2));
    } else if (srcAspect < targetAspect) {
      sh = Math.round(srcW / targetAspect);
      sy = Math.max(0, Math.round((srcH - sh) / 2));
    }
  }

  let outW = sw;
  let outH = sh;
  if (outW > maxDim || outH > maxDim) {
    if (outW >= outH) {
      outH = Math.max(120, Math.round((outH * maxDim) / outW));
      outW = maxDim;
    } else {
      outW = Math.max(120, Math.round((outW * maxDim) / outH));
      outH = maxDim;
    }
  }

  return { sx, sy, sw, sh, outW, outH };
}

export function compressImageFile(
  file: File,
  maxDim = 1280,
  quality = 0.84,
  targetAspect?: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.onload = () => {
        const srcW = img.naturalWidth || img.width || 640;
        const srcH = img.naturalHeight || img.height || 480;
        const { sx, sy, sw, sh, outW, outH } = computeCenterCropAndOutputSize(
          srcW,
          srcH,
          maxDim,
          targetAspect
        );
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر تهيئة معالج الصور'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        resolve(encodeCanvasUnderLimit(canvas, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function compressCanvasVideo(
  video: HTMLVideoElement,
  maxDim = 960,
  quality = 0.84,
  targetAspect?: number,
  mirror = false
): string {
  const srcW = video.videoWidth || 640;
  const srcH = video.videoHeight || 480;
  const { sx, sy, sw, sh, outW, outH } = computeCenterCropAndOutputSize(
    srcW,
    srcH,
    maxDim,
    targetAspect
  );
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  if (mirror) {
    ctx.save();
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();
  } else {
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
  }
  return encodeCanvasUnderLimit(canvas, quality);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}
