export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeAttr(value: unknown): string {
  return escapeHtml(value);
}

export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  return `/media/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function formatCentral(iso: string): string {
  const date = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

type LayoutOptions = {
  title: string;
  siteTitle: string;
  body: string;
  path: string;
  extraHead?: string;
  scripts?: string[];
  admin?: boolean;
};

export function layout(options: LayoutOptions): string {
  const scripts = (options.scripts ?? [])
    .map((src) => `<script src="${escapeAttr(src)}" defer></script>`)
    .join("");
  const adminNav = options.admin
    ? `<nav class="admin-nav" aria-label="Admin">
        <a href="/admin">Properties</a>
        <a href="/admin/repairs">Repair requests</a>
        <a href="/admin/properties/new">Add property</a>
        <form method="post" action="/admin/logout" class="inline-form">
          <button type="submit" class="btn btn-ghost">Sign out</button>
        </form>
      </nav>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(options.title)}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/styles.css">
  ${options.extraHead ?? ""}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/">${escapeHtml(options.siteTitle)}</a>
      <nav aria-label="Primary">
        <a class="btn btn-repair" href="/repair">Report a Repair</a>
      </nav>
    </div>
    ${adminNav}
  </header>
  <main id="main" class="wrap">
    ${options.body}
  </main>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <a href="/repair">Report a Repair</a>
      <a href="/accessibility">Accessibility</a>
      <a href="/admin">Admin</a>
    </div>
  </footer>
  ${scripts}
</body>
</html>`;
}

export function htmlResponse(html: string, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(html, { ...init, headers });
}

export function redirect(location: string, headers?: HeadersInit): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: location, ...headers },
  });
}

export function notFound(siteTitle: string): Response {
  return htmlResponse(
    layout({
      title: `Not found · ${siteTitle}`,
      siteTitle,
      path: "",
      body: `<section class="panel">
        <h1>Page not found</h1>
        <p>That page is not available.</p>
        <p><a class="btn" href="/">Back to all properties</a></p>
      </section>`,
    }),
    { status: 404 },
  );
}
