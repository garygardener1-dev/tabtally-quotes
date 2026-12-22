export interface ResizedImageResult {
  base64: string;
  width: number;
  height: number;
  sizeKb: number;
}

/**
 * Resizes and compresses an uploaded company logo via HTML Canvas to max 300px width
 * so Base64 logo storage in localStorage and cloud backup stays lightweight.
 */
export function resizeLogoFile(file: File, maxWidth = 300): Promise<ResizedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please upload a PNG, JPG, or WebP image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context is not available in this browser.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        let base64: string;
        if (file.type === 'image/png') {
          base64 = canvas.toDataURL('image/png');
          if (base64.length > 65 * 1024) {
            const webp = canvas.toDataURL('image/webp', 0.85);
            if (webp.startsWith('data:image/webp') && webp.length < base64.length) {
              base64 = webp;
            } else {
              ctx.globalCompositeOperation = 'destination-over';
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, targetWidth, targetHeight);
              base64 = canvas.toDataURL('image/jpeg', 0.84);
            }
          }
        } else {
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          base64 = canvas.toDataURL('image/jpeg', 0.84);
        }

        const sizeKb = Math.max(1, Math.round((base64.length * 0.75) / 1024));
        resolve({
          base64,
          width: targetWidth,
          height: targetHeight,
          sizeKb,
        });
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Resizes and compresses a job-site photo for Quote/Estimate attachments (max 900px, JPEG 0.76)
 * so photos look crisp inside PDFs while staying compact (~40-80 KB each) for offline storage.
 */
export function resizeJobPhotoFile(
  file: File,
  maxDimension = 900
): Promise<ResizedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid photo (JPG, PNG, HEIC/WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const largest = Math.max(img.width, img.height);
        const scale = largest > maxDimension ? maxDimension / largest : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context is not available in this browser.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const base64 = canvas.toDataURL('image/jpeg', 0.76);
        const sizeKb = Math.max(1, Math.round((base64.length * 0.75) / 1024));
        resolve({
          base64,
          width: targetWidth,
          height: targetHeight,
          sizeKb,
        });
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}
