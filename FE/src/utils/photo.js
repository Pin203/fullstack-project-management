export async function preparePhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.");
  }
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Không đọc được ảnh. Hãy chọn ảnh khác.");
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    const { width, height } = image;
    const side = Math.min(width, height);
    ctx.fillStyle = "#151523";
    ctx.fillRect(0, 0, 192, 192);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, 192, 192);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    image.close();
  }
}
