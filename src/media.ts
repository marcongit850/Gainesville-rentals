const ALLOWED_PREFIXES = ["properties/", "repairs/"];

export function normalizeMediaKey(raw: string): string | null {
  let key = raw.replace(/^\/+/, "");
  try {
    key = decodeURIComponent(key);
  } catch {
    return null;
  }
  if (!key || key.includes("..") || key.includes("\\") || key.includes("\0")) return null;
  if (key.startsWith("/") || key.includes("//")) return null;
  if (!ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))) return null;
  return key;
}

function contentTypeForKey(key: string, fallback?: string | null): string {
  if (fallback) return fallback;
  const lower = key.toLowerCase();
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".heic")) return "image/heic";
  return "application/octet-stream";
}

function cacheControlForKey(key: string): string {
  if (key.startsWith("repairs/")) return "private, max-age=3600";
  return "public, max-age=86400";
}

export async function serveMedia(request: Request, env: Env, rawKey: string): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const key = normalizeMediaKey(rawKey);
  if (!key) {
    return new Response("Not found", { status: 404 });
  }

  const rangeHeaders = request.headers.has("If-Range") ? undefined : request.headers;

  let object: R2ObjectBody | null;
  try {
    object = await env.MEDIA.get(key, request.method === "HEAD" ? undefined : { range: rangeHeaders });
  } catch (error) {
    if (error instanceof Error && error.message.endsWith("(10039)")) {
      const head = await env.MEDIA.head(key);
      if (head === null) return new Response("Not found", { status: 404 });
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: { "Content-Range": `bytes */${head.size}`, "Accept-Ranges": "bytes" },
      });
    }
    throw error;
  }

  if (object === null) {
    if (request.method === "HEAD") {
      const head = await env.MEDIA.head(key);
      if (head === null) return new Response("Not found", { status: 404 });
      const headers = headersForObject(head, key, head.size);
      return new Response(null, { status: 200, headers });
    }
    return new Response("Not found", { status: 404 });
  }

  const range = object.range;
  const isPartial =
    range &&
    "offset" in range &&
    typeof range.offset === "number" &&
    typeof range.length === "number" &&
    range.length > 0 &&
    range.length < object.size;

  const length = isPartial && range && "length" in range && typeof range.length === "number" ? range.length : object.size;
  const headers = headersForObject(object, key, length);

  if (isPartial && range && "offset" in range && typeof range.offset === "number" && typeof range.length === "number") {
    const end = range.offset + range.length - 1;
    headers.set("Content-Range", `bytes ${range.offset}-${end}/${object.size}`);
    if (request.method === "HEAD") return new Response(null, { status: 206, headers });
    return new Response(object.body, { status: 206, headers });
  }

  if (request.method === "HEAD") return new Response(null, { status: 200, headers });
  return new Response(object.body, { status: 200, headers });
}

function headersForObject(object: R2Object, key: string, contentLength: number): Headers {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", contentTypeForKey(key, object.httpMetadata?.contentType));
  }
  headers.set("ETag", object.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Length", String(contentLength));
  headers.set("Cache-Control", cacheControlForKey(key));
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

export async function objectExists(bucket: R2Bucket, key: string | null | undefined): Promise<boolean> {
  if (!key) return false;
  const head = await bucket.head(key);
  return head !== null;
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 80) || "file";
}
