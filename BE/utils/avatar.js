const jpeg = require("jpeg-js");
const prefix = "data:image/jpeg;base64,";

function avatarUrl(bytes) {
  return bytes ? prefix + bytes.toString("base64") : null;
}

// Chỉ nhận ảnh đã thu nhỏ. Mã hóa lại để bỏ metadata và phần dữ liệu thừa.
function decodeAvatar(value) {
  if (typeof value !== "string" || !value.startsWith(prefix)) return null;
  const bytes = Buffer.from(value.slice(prefix.length), "base64");
  if (!bytes.length || bytes.length > 60 * 1024) return null;
  try {
    const image = jpeg.decode(bytes, {
      maxResolutionInMP: 0.04, maxMemoryUsageInMB: 8, tolerantDecoding: false,
    });
    if (image.width !== 192 || image.height !== 192) return null;
    const photo = jpeg.encode(image, 85).data;
    return photo.length <= 65535 ? photo : null;
  } catch {
    return null;
  }
}

module.exports = { avatarUrl, decodeAvatar };
