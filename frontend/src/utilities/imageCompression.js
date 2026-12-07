/**
 * Inspects image resolution, average luminance, and Laplacian edge sharpness,
 * and compresses oversized images gently for fast rural mobile uploads.
 */
export async function analyzeAndCompressFlowerImage(file, { maxDimension = 1400, quality = 0.86 } = {}) {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file'));
      el.src = imageUrl;
    });

    const sampleSize = 180;
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = sampleSize;
    probeCanvas.height = sampleSize;
    const probeCtx = probeCanvas.getContext('2d');
    probeCtx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = probeCtx.getImageData(0, 0, sampleSize, sampleSize);

    let luminanceSum = 0;
    const gray = new Float32Array(sampleSize * sampleSize);
    for (let i = 0; i < data.length; i += 4) {
      const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      gray[i / 4] = l;
      luminanceSum += l;
    }
    const meanLuminance = luminanceSum / (sampleSize * sampleSize);

    let laplacianVarianceSum = 0;
    for (let y = 1; y < sampleSize - 1; y += 1) {
      for (let x = 1; x < sampleSize - 1; x += 1) {
        const idx = y * sampleSize + x;
        const lap =
          4 * gray[idx] -
          gray[idx - 1] -
          gray[idx + 1] -
          gray[idx - sampleSize] -
          gray[idx + sampleSize];
        laplacianVarianceSum += lap * lap;
      }
    }
    const sharpnessScore = laplacianVarianceSum / ((sampleSize - 2) * (sampleSize - 2));

    const lowRes = img.width < 320 || img.height < 320;
    const tooDark = meanLuminance < 42;
    const slightlyBlurry = sharpnessScore < 65;

    const qualityReport = {
      width: img.width,
      height: img.height,
      meanLuminance: Math.round(meanLuminance),
      sharpnessScore: Math.round(sharpnessScore),
      status: lowRes || tooDark || slightlyBlurry ? 'warn' : 'pass',
      warnings: [
        ...(lowRes ? ['low_resolution'] : []),
        ...(tooDark ? ['too_dark'] : []),
        ...(slightlyBlurry ? ['blurry'] : []),
      ],
    };

    const needsResize = img.width > maxDimension || img.height > maxDimension || file.size > 1.2 * 1024 * 1024;
    if (!needsResize) {
      return { file, qualityReport, compressed: false };
    }

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.round(img.width * scale);
    const targetH = Math.round(img.height * scale);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const outCtx = outCanvas.getContext('2d');
    outCtx.drawImage(img, 0, 0, targetW, targetH);

    const outMime = file.type === 'image/png' ? 'image/jpeg' : file.type || 'image/jpeg';
    const blob = await new Promise((resolve) => outCanvas.toBlob(resolve, outMime, quality));
    if (!blob || blob.size >= file.size) {
      return { file, qualityReport, compressed: false };
    }

    const cleanName = file.name.replace(/\.[^.]+$/, '') + (outMime === 'image/webp' ? '.webp' : '.jpg');
    const compressedFile = new File([blob], cleanName, { type: outMime });
    return { file: compressedFile, qualityReport, compressed: true };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}
