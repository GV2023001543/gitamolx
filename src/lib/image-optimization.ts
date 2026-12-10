const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1200;
const MAX_CHAT_IMAGE_DIMENSION = 1000;
const PRODUCT_IMAGE_BYTES = 150 * 1024;
const PRODUCT_THUMBNAIL_BYTES = 40 * 1024;
const CHAT_IMAGE_BYTES = 200 * 1024;

type EncodeOptions = {
  maxBytes: number;
  maxDimension: number;
  filename: string;
};

function canvasBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Your browser couldn't process this image."));
          return;
        }
        if (blob.type !== "image/webp") {
          reject(new Error("WebP image conversion is not supported by this browser."));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality,
    );
  });
}

async function encodeWebp(bitmap: ImageBitmap, options: EncodeOptions) {
  let scale = Math.min(1, options.maxDimension / Math.max(bitmap.width, bitmap.height));

  for (let dimensionAttempt = 0; dimensionAttempt < 5; dimensionAttempt += 1) {
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser couldn't prepare this image.");
    context.drawImage(bitmap, 0, 0, width, height);

    for (const quality of [0.84, 0.76, 0.68, 0.58, 0.48]) {
      const blob = await canvasBlob(canvas, quality);
      if (blob.size <= options.maxBytes) {
        return new File([blob], options.filename.replace(/\.[^.]+$/, ".webp"), {
          type: "image/webp",
          lastModified: Date.now(),
        });
      }
    }

    scale *= 0.8;
  }

  throw new Error("This image could not be compressed enough. Choose a smaller image.");
}

async function loadBitmap(file: File) {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error("The image must be 5 MB or smaller before compression.");
  }
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("This image couldn't be opened. Try a different JPG, PNG, or WebP file.");
  }
}

export async function optimizeChatImage(file: File) {
  const bitmap = await loadBitmap(file);
  try {
    return await encodeWebp(bitmap, {
      maxBytes: CHAT_IMAGE_BYTES,
      maxDimension: MAX_CHAT_IMAGE_DIMENSION,
      filename: file.name,
    });
  } finally {
    bitmap.close();
  }
}

export async function optimizeProductImage(file: File) {
  const bitmap = await loadBitmap(file);
  try {
    const [original, thumbnail] = await Promise.all([
      encodeWebp(bitmap, {
        maxBytes: PRODUCT_IMAGE_BYTES,
        maxDimension: MAX_IMAGE_DIMENSION,
        filename: file.name,
      }),
      encodeWebp(bitmap, {
        maxBytes: PRODUCT_THUMBNAIL_BYTES,
        maxDimension: 300,
        filename: `${file.name.replace(/\.[^.]+$/, "")}-thumbnail.webp`,
      }),
    ]);
    return { original, thumbnail };
  } finally {
    bitmap.close();
  }
}
