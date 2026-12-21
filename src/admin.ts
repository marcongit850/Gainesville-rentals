import {
  consumeMagicLink,
  createMagicLink,
  createSession,
  destroySession,
  requireAdmin,
} from "./auth";
import {
  getPropertyById,
  getPropertyBySlug,
  listAllProperties,
  listPhotos,
  listRepairRequests,
  nextSortOrder,
  optionalNumber,
  optionalText,
  parseIssues,
  parsePhotoKeys,
  type Property,
} from "./db";
import { sendMagicLinkEmail } from "./email";
import { escapeHtml, formatCentral, htmlResponse, isValidSlug, layout, mediaUrl, redirect, slugify } from "./html";
import { objectExists, sanitizeFilename } from "./media";

function loginPage(env: Env, message?: string): Response {
  return htmlResponse(
    layout({
      title: `Admin · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/admin",
      body: `<section class="panel">
        <h1>Admin sign in</h1>
        <p>Enter the admin email address. If it matches, a one-time sign-in link will be sent.</p>
        ${message ? `<p class="notice">${escapeHtml(message)}</p>` : ""}
        <form method="post" action="/admin/login">
          <label for="email">Email</label>
          <input id="email" name="email" type="email" autocomplete="username" required>
          <p><button class="btn" type="submit">Email me a sign-in link</button></p>
        </form>
      </section>`,
    }),
  );
}

export async function renderAdminHome(env: Env, request: Request): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) {
    const sent = new URL(request.url).searchParams.get("sent") === "1";
    return loginPage(
      env,
      sent ? "If that email can sign in, a link is on the way. Check your inbox." : undefined,
    );
  }

  const properties = await listAllProperties(env.DB);
  const origin = new URL(request.url).origin;
  const items = await Promise.all(
    properties.map(async (property) => {
      const photos = await listPhotos(env.DB, property.id);
      const cover = mediaUrl(property.thumbnail_r2_key || photos[0]?.r2_key);
      const hasVideo = await objectExists(env.MEDIA, property.video_r2_key);
      const share = `${origin}/properties/${property.slug}`;
      const thumb = cover
        ? `<img src="${escapeHtml(cover)}" alt="">`
        : `<div class="thumb-fallback">${escapeHtml(property.name.slice(0, 1))}</div>`;
      return `<article class="admin-item">
        ${thumb}
        <div>
          <strong>${escapeHtml(property.name)}</strong>
          <div class="muted">${escapeHtml(property.address)}</div>
          <div class="pills">
            <span class="pill">${property.published ? "Published" : "Hidden"}</span>
            <span class="pill">${property.photo_count} photos</span>
            <span class="pill">${hasVideo ? "Video ready" : "No video"}</span>
          </div>
        </div>
        <div class="stack">
          <button type="button" class="btn btn-secondary" data-copy="${escapeHtml(share)}">Copy Share Link</button>
          <a class="btn" href="/admin/properties/${property.id}">Edit</a>
          <form method="post" action="/admin/properties/${property.id}/move" class="inline-form">
            <input type="hidden" name="direction" value="up">
            <button class="btn btn-ghost" type="submit">Move up</button>
          </form>
          <form method="post" action="/admin/properties/${property.id}/move" class="inline-form">
            <input type="hidden" name="direction" value="down">
            <button class="btn btn-ghost" type="submit">Move down</button>
          </form>
          <form method="post" action="/admin/properties/${property.id}/delete" data-confirm="Delete this property and its photos?">
            <button class="btn btn-danger" type="submit">Delete</button>
          </form>
        </div>
      </article>`;
    }),
  );

  return htmlResponse(
    layout({
      title: `Admin · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/admin",
      admin: true,
      scripts: ["/assets/admin.js"],
      body: `<h1 class="page-title">Properties</h1>
        <p><a class="btn" href="/admin/properties/new">Add property</a></p>
        <div class="admin-list">${items.join("") || "<p>No properties yet.</p>"}</div>`,
    }),
  );
}

export async function handleAdminLogin(env: Env, request: Request, ctx: ExecutionContext): Promise<Response> {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email && email === env.ADMIN_EMAIL.trim().toLowerCase()) {
    const token = await createMagicLink(env, email);
    ctx.waitUntil(sendMagicLinkEmail(env, request, token));
  }
  return redirect("/admin?sent=1");
}

export async function handleAdminVerify(env: Env, request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const email = await consumeMagicLink(env, token);
  if (!email) {
    return loginPage(env, "That sign-in link is invalid or has expired. Request a new one.");
  }
  const cookie = await createSession(env, email, request);
  return redirect("/admin", { "Set-Cookie": cookie });
}

export async function handleAdminLogout(env: Env, request: Request): Promise<Response> {
  const cookie = await destroySession(env, request);
  return redirect("/admin", { "Set-Cookie": cookie });
}

function propertyForm(property?: Property): string {
  const value = (field: keyof Property) => escapeHtml(property?.[field] ?? "");
  return `
    <label for="name">Name</label>
    <input id="name" name="name" data-name value="${value("name")}" required>
    <label for="slug">Slug</label>
    <input id="slug" name="slug" data-slug value="${value("slug")}">
    <label for="address">Street address</label>
    <input id="address" name="address" value="${value("address")}" required>
    <label for="zillow_url">Zillow URL</label>
    <input id="zillow_url" name="zillow_url" type="url" value="${value("zillow_url")}">
    <label for="beds">Beds</label>
    <input id="beds" name="beds" type="number" step="0.5" value="${value("beds")}">
    <label for="baths">Baths</label>
    <input id="baths" name="baths" type="number" step="0.5" value="${value("baths")}">
    <label for="sqft">Square feet</label>
    <input id="sqft" name="sqft" type="number" value="${value("sqft")}">
    <label for="rent">Monthly rent</label>
    <input id="rent" name="rent" type="number" value="${value("rent")}">
    <label for="notes">Notes</label>
    <textarea id="notes" name="notes">${value("notes")}</textarea>
    <label for="description">Description</label>
    <textarea id="description" name="description">${value("description")}</textarea>
    <label for="sort_order">Sort order</label>
    <input id="sort_order" name="sort_order" type="number" value="${escapeHtml(property?.sort_order ?? "")}">
    <label><input type="checkbox" name="published" value="1" ${property?.published !== 0 ? "checked" : ""}> Published</label>
  `;
}

export async function renderNewProperty(env: Env, request: Request): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  return htmlResponse(
    layout({
      title: `Add property · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/admin/properties/new",
      admin: true,
      scripts: ["/assets/admin.js"],
      body: `<h1 class="page-title">Add property</h1>
        <form class="panel" method="post" action="/admin/properties">
          ${propertyForm()}
          <p><button class="btn" type="submit">Create property</button></p>
        </form>`,
    }),
  );
}

async function readPropertyForm(form: FormData, fallbackSort: number) {
  const name = String(form.get("name") ?? "").trim();
  const address = String(form.get("address") ?? "").trim();
  let slug = String(form.get("slug") ?? "").trim().toLowerCase();
  if (!slug) slug = slugify(`${name}-${address}`);
  return {
    name,
    address,
    slug,
    zillow_url: optionalText(form.get("zillow_url")),
    beds: optionalNumber(form.get("beds")),
    baths: optionalNumber(form.get("baths")),
    sqft: optionalNumber(form.get("sqft")),
    rent: optionalNumber(form.get("rent")),
    notes: optionalText(form.get("notes")),
    description: optionalText(form.get("description")),
    published: form.get("published") ? 1 : 0,
    sort_order: optionalNumber(form.get("sort_order")) ?? fallbackSort,
  };
}

export async function createProperty(env: Env, request: Request): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const data = await readPropertyForm(await request.formData(), await nextSortOrder(env.DB));
  if (!data.name || !data.address || !isValidSlug(data.slug)) {
    return htmlResponse("Name, address, and a valid slug are required.", { status: 400 });
  }
  const existing = await getPropertyBySlug(env.DB, data.slug);
  if (existing) return htmlResponse("That slug is already in use.", { status: 400 });
  const result = await env.DB.prepare(
    `INSERT INTO properties (slug, name, address, zillow_url, beds, baths, sqft, rent, notes, description, published, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      data.slug,
      data.name,
      data.address,
      data.zillow_url,
      data.beds,
      data.baths,
      data.sqft,
      data.rent,
      data.notes,
      data.description,
      data.published,
      data.sort_order,
    )
    .run();
  return redirect(`/admin/properties/${result.meta.last_row_id}`);
}

export async function renderEditProperty(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const property = await getPropertyById(env.DB, id);
  if (!property) return htmlResponse("Property not found", { status: 404 });
  const photos = await listPhotos(env.DB, id);
  const hasVideo = await objectExists(env.MEDIA, property.video_r2_key);
  const photoItems = photos
    .map((photo, index) => {
      const url = mediaUrl(photo.r2_key) ?? "";
      return `<div class="photo-admin">
        <img src="${escapeHtml(url)}" alt="">
        <div class="stack">
          <div>${property.thumbnail_r2_key === photo.r2_key ? "<strong>Cover thumbnail</strong>" : `Photo ${index + 1}`}</div>
          <form method="post" action="/admin/photos/${photo.id}/cover"><button class="btn btn-secondary" type="submit">Set as cover</button></form>
          <form method="post" action="/admin/photos/${photo.id}/move"><input type="hidden" name="direction" value="up"><button class="btn btn-ghost" type="submit">Move up</button></form>
          <form method="post" action="/admin/photos/${photo.id}/move"><input type="hidden" name="direction" value="down"><button class="btn btn-ghost" type="submit">Move down</button></form>
          <form method="post" action="/admin/photos/${photo.id}/delete" data-confirm="Delete this photo?"><button class="btn btn-danger" type="submit">Delete</button></form>
        </div>
      </div>`;
    })
    .join("");

  return htmlResponse(
    layout({
      title: `Edit ${property.name} · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: `/admin/properties/${id}`,
      admin: true,
      scripts: ["/assets/admin.js"],
      body: `<p><a href="/admin">Back to properties</a></p>
        <h1 class="page-title">Edit ${escapeHtml(property.name)}</h1>
        <form class="panel" method="post" action="/admin/properties/${id}">
          ${propertyForm(property)}
          <p><button class="btn" type="submit">Save changes</button></p>
        </form>
        <section class="panel">
          <h2>Photo manager</h2>
          <form data-photo-upload action="/admin/properties/${id}/photos">
            <label class="file-label" for="admin-photos">Upload photos</label>
            <input id="admin-photos" type="file" accept="image/*" multiple>
            <div class="progress" data-photo-progress><span></span></div>
            <p><button class="btn" type="submit">Start upload</button></p>
          </form>
          <div class="admin-list">${photoItems || "<p>No photos yet.</p>"}</div>
        </section>
        <section class="panel">
          <h2>Video manager</h2>
          <p>${hasVideo ? "A walkthrough video is uploaded." : "No walkthrough video is uploaded yet."}</p>
          ${hasVideo && property.video_r2_key ? `<video class="video-player" controls playsinline preload="metadata" src="${escapeHtml(mediaUrl(property.video_r2_key) ?? "")}"></video>` : ""}
          <form data-video-upload action="/admin/properties/${id}/video">
            <label class="file-label" for="admin-video">Upload or replace video</label>
            <input id="admin-video" type="file" accept="video/mp4,video/quicktime,.mp4,.mov">
            <div class="progress" data-video-progress><span></span></div>
            <p><button class="btn" type="submit">Start video upload</button></p>
          </form>
          ${
            hasVideo
              ? `<form method="post" action="/admin/properties/${id}/video/delete" data-confirm="Remove this video?">
                  <button class="btn btn-danger" type="submit">Remove video</button>
                </form>`
              : ""
          }
        </section>`,
    }),
  );
}

export async function updateProperty(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const property = await getPropertyById(env.DB, id);
  if (!property) return htmlResponse("Property not found", { status: 404 });
  const data = await readPropertyForm(await request.formData(), property.sort_order);
  if (!data.name || !data.address || !isValidSlug(data.slug)) {
    return htmlResponse("Name, address, and a valid slug are required.", { status: 400 });
  }
  const clash = await getPropertyBySlug(env.DB, data.slug);
  if (clash && clash.id !== id) return htmlResponse("That slug is already in use.", { status: 400 });
  await env.DB.prepare(
    `UPDATE properties SET slug=?, name=?, address=?, zillow_url=?, beds=?, baths=?, sqft=?, rent=?, notes=?, description=?, published=?, sort_order=?, updated_at=datetime('now') WHERE id=?`,
  )
    .bind(
      data.slug,
      data.name,
      data.address,
      data.zillow_url,
      data.beds,
      data.baths,
      data.sqft,
      data.rent,
      data.notes,
      data.description,
      data.published,
      data.sort_order,
      id,
    )
    .run();
  return redirect(`/admin/properties/${id}`);
}

export async function deleteProperty(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const property = await getPropertyById(env.DB, id);
  if (!property) return redirect("/admin");
  const photos = await listPhotos(env.DB, id);
  const keys = [
    ...photos.map((photo) => photo.r2_key),
    property.thumbnail_r2_key,
    property.video_r2_key,
    property.video_poster_r2_key,
  ].filter((key): key is string => Boolean(key));
  if (keys.length) await env.MEDIA.delete(keys);
  await env.DB.prepare(`DELETE FROM property_photos WHERE property_id = ?`).bind(id).run();
  await env.DB.prepare(`DELETE FROM properties WHERE id = ?`).bind(id).run();
  return redirect("/admin");
}

export async function moveProperty(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const direction = String((await request.formData()).get("direction") ?? "");
  const properties = await listAllProperties(env.DB);
  const index = properties.findIndex((property) => property.id === id);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index >= 0 && properties[swapWith]) {
    const current = properties[index]!;
    const other = properties[swapWith]!;
    await env.DB.batch([
      env.DB.prepare(`UPDATE properties SET sort_order = ? WHERE id = ?`).bind(other.sort_order, current.id),
      env.DB.prepare(`UPDATE properties SET sort_order = ? WHERE id = ?`).bind(current.sort_order, other.id),
    ]);
  }
  return redirect("/admin");
}

export async function uploadPhotos(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return new Response("Unauthorized", { status: 401 });
  const property = await getPropertyById(env.DB, id);
  if (!property) return new Response("Not found", { status: 404 });
  const form = await request.formData();
  const files = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
  const existing = await listPhotos(env.DB, id);
  let sort = existing.reduce((max, photo) => Math.max(max, photo.sort_order), 0);
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    sort += 1;
    const key = `properties/${property.slug}/photos/${crypto.randomUUID()}-${sanitizeFilename(file.name || "photo.jpg")}`;
    await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type || "image/jpeg" } });
    await env.DB.prepare(`INSERT INTO property_photos (property_id, r2_key, sort_order, alt) VALUES (?, ?, ?, ?)`)
      .bind(id, key, sort, file.name)
      .run();
    if (!property.thumbnail_r2_key && sort === 1) {
      await env.DB.prepare(`UPDATE properties SET thumbnail_r2_key = ? WHERE id = ?`).bind(key, id).run();
      property.thumbnail_r2_key = key;
    }
  }
  return Response.json({ ok: true });
}

export async function setCoverPhoto(env: Env, request: Request, photoId: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const photo = await env.DB.prepare(`SELECT * FROM property_photos WHERE id = ?`)
    .bind(photoId)
    .first<{ id: number; property_id: number; r2_key: string }>();
  if (!photo) return redirect("/admin");
  await env.DB.prepare(`UPDATE properties SET thumbnail_r2_key = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(photo.r2_key, photo.property_id)
    .run();
  return redirect(`/admin/properties/${photo.property_id}`);
}

export async function movePhoto(env: Env, request: Request, photoId: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const photo = await env.DB.prepare(`SELECT * FROM property_photos WHERE id = ?`)
    .bind(photoId)
    .first<{ id: number; property_id: number; sort_order: number }>();
  if (!photo) return redirect("/admin");
  const direction = String((await request.formData()).get("direction") ?? "");
  const photos = await listPhotos(env.DB, photo.property_id);
  const index = photos.findIndex((item) => item.id === photoId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index >= 0 && photos[swapWith]) {
    const other = photos[swapWith]!;
    await env.DB.batch([
      env.DB.prepare(`UPDATE property_photos SET sort_order = ? WHERE id = ?`).bind(other.sort_order, photo.id),
      env.DB.prepare(`UPDATE property_photos SET sort_order = ? WHERE id = ?`).bind(photo.sort_order, other.id),
    ]);
  }
  return redirect(`/admin/properties/${photo.property_id}`);
}

export async function deletePhoto(env: Env, request: Request, photoId: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const photo = await env.DB.prepare(`SELECT * FROM property_photos WHERE id = ?`)
    .bind(photoId)
    .first<{ id: number; property_id: number; r2_key: string }>();
  if (!photo) return redirect("/admin");
  await env.MEDIA.delete(photo.r2_key);
  await env.DB.prepare(`DELETE FROM property_photos WHERE id = ?`).bind(photoId).run();
  const property = await getPropertyById(env.DB, photo.property_id);
  if (property?.thumbnail_r2_key === photo.r2_key) {
    const remaining = await listPhotos(env.DB, photo.property_id);
    await env.DB.prepare(`UPDATE properties SET thumbnail_r2_key = ? WHERE id = ?`)
      .bind(remaining[0]?.r2_key ?? null, photo.property_id)
      .run();
  }
  return redirect(`/admin/properties/${photo.property_id}`);
}

export async function uploadVideo(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return new Response("Unauthorized", { status: 401 });
  const property = await getPropertyById(env.DB, id);
  if (!property) return new Response("Not found", { status: 404 });
  if (!request.body) return new Response("Missing video body", { status: 400 });
  const contentType = request.headers.get("Content-Type") || "video/mp4";
  if (!contentType.startsWith("video/") && contentType !== "application/octet-stream") {
    return new Response("Video file required", { status: 400 });
  }
  const key = `properties/${property.slug}/video.mp4`;
  await env.MEDIA.put(key, request.body, {
    httpMetadata: { contentType: contentType === "video/quicktime" ? "video/mp4" : contentType },
  });
  await env.DB.prepare(`UPDATE properties SET video_r2_key = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(key, id)
    .run();
  return Response.json({ ok: true, key });
}

export async function deleteVideo(env: Env, request: Request, id: number): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const property = await getPropertyById(env.DB, id);
  if (!property) return redirect("/admin");
  if (property.video_r2_key) await env.MEDIA.delete(property.video_r2_key);
  await env.DB.prepare(
    `UPDATE properties SET video_r2_key = NULL, video_poster_r2_key = NULL, updated_at = datetime('now') WHERE id = ?`,
  )
    .bind(id)
    .run();
  return redirect(`/admin/properties/${id}`);
}

export async function renderRepairs(env: Env, request: Request): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const repairs = await listRepairRequests(env.DB);
  const cards = repairs
    .map((repair) => {
      const issues = parseIssues(repair.issues_json);
      const photos = parsePhotoKeys(repair.photo_keys_json);
      return `<article class="panel">
        <h2>${escapeHtml(repair.renter_name)}</h2>
        <p class="muted">${escapeHtml(formatCentral(repair.created_at))} · ${escapeHtml(repair.status)}</p>
        <p><strong>Neighborhood:</strong> ${escapeHtml(repair.neighborhood || repair.property_name || "")}<br>
        <strong>Street Address:</strong> ${escapeHtml(repair.street_address)}<br>
        ${escapeHtml(repair.phone)} · ${escapeHtml(repair.email)}</p>
        <ul>${issues.map((issue) => `<li><strong>${escapeHtml(issue.room)}:</strong> ${escapeHtml(issue.description)}</li>`).join("")}</ul>
        <div class="gallery">${photos
          .map((key) => {
            const url = mediaUrl(key) ?? "";
            return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener"><img src="${escapeHtml(url)}" alt="Repair photo" loading="lazy"></a>`;
          })
          .join("")}</div>
        <form method="post" action="/admin/repairs/${escapeHtml(repair.id)}/status">
          <input type="hidden" name="status" value="${repair.status === "open" ? "resolved" : "open"}">
          <button class="btn btn-secondary" type="submit">${repair.status === "open" ? "Mark resolved" : "Reopen"}</button>
        </form>
      </article>`;
    })
    .join("");

  return htmlResponse(
    layout({
      title: `Repair requests · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/admin/repairs",
      admin: true,
      body: `<h1 class="page-title">Repair requests</h1>${cards || "<p>No repair requests yet.</p>"}`,
    }),
  );
}

export async function updateRepairStatus(env: Env, request: Request, id: string): Promise<Response> {
  const session = await requireAdmin(env, request);
  if (!session) return loginPage(env);
  const status = String((await request.formData()).get("status") ?? "");
  if (status !== "open" && status !== "resolved") return redirect("/admin/repairs");
  await env.DB.prepare(`UPDATE repair_requests SET status = ? WHERE id = ?`).bind(status, id).run();
  return redirect("/admin/repairs");
}
