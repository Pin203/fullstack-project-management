const test = require("node:test");
const assert = require("node:assert/strict");
const jpeg = require("jpeg-js");
const { avatarUrl, decodeAvatar } = require("../utils/avatar");

function picture(size) {
  return avatarUrl(jpeg.encode({ width: size, height: size, data: Buffer.alloc(size * size * 4) }).data);
}

test("Ảnh đại diện hợp lệ được mã hóa lại", () => {
  const bytes = decodeAvatar(picture(192));
  assert.ok(Buffer.isBuffer(bytes));
  assert.equal(jpeg.decode(bytes).width, 192);
  assert.equal(avatarUrl(null), null);
});

test("Từ chối kích thước sai, dữ liệu lỗi và ảnh quá lớn", () => {
  for (const input of [picture(191), "https://example.com", "data:image/jpeg;base64,eA==",
    avatarUrl(Buffer.alloc(62000)), {}, 42]) {
    assert.equal(decodeAvatar(input), null);
  }
});
