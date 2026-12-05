// Share only concurrent reads. A later request always gets fresh product data.
type ProductResponse = { body: ArrayBuffer; status: number; statusText: string; headers: Headers };
let pending: Promise<ProductResponse> | null = null;
const TIMEOUT_MS = 15000;

function startRequest() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Product catalog timed out", "TimeoutError")), TIMEOUT_MS);
  const request = fetch("/api/products", { cache: "no-store", signal: controller.signal })
    .then(async response => ({
      body: await response.arrayBuffer(),
      status: response.status,
      statusText: response.statusText,
      headers: new Headers(response.headers),
    }))
    .finally(() => {
      clearTimeout(timer);
      if (pending === request) pending = null;
    });
  pending = request;
  return request;
}

export function fetchPublicProducts(signal?: AbortSignal): Promise<Response> {
  if (signal?.aborted) return Promise.reject(signal.reason);
  const request = pending ?? startRequest();
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    signal?.addEventListener("abort", onAbort, { once: true });
    const cleanup = () => signal?.removeEventListener("abort", onAbort);
    request.then(data => {
      cleanup();
      if (signal?.aborted) { onAbort(); return; }
      // A separate body per consumer; never share a consumed Response stream.
      const body = [204, 205, 304].includes(data.status) ? null : data.body.slice(0);
      resolve(new Response(body, { status: data.status, statusText: data.statusText, headers: data.headers }));
    }, error => {
      cleanup();
      reject(error);
    });
  });
}
