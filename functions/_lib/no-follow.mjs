// Workerd rejects redirect: "error" before dispatch. Probe without any I/O.
// All callers must reject non-2xx and redirected responses before reading data.
export const noFollow = (() => {
  try {
    new Request("https://example.invalid/", { redirect: "error" });
    return "error";
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return "manual";
  }
})();
