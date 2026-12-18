function serverError(res, err) {
  console.error("Lỗi xử lý yêu cầu", {
    name: err?.name,
    code: err?.code,
    method: res.req?.method,
    route: res.req?.route?.path,
    ...(process.env.NODE_ENV === "development" && {
      message: err?.message,
      stack: err?.stack,
    }),
  });
  return res.status(500).json({ error: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau." });
}

module.exports = { serverError };
