import { listPublishedProperties, type RepairIssue } from "./db";
import { sendRepairEmail } from "./email";
import { escapeHtml, htmlResponse, layout } from "./html";
import { sanitizeFilename } from "./media";

const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export async function renderRepair(env: Env, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const submitted = url.searchParams.get("submitted");
  if (submitted) {
    const existing = await env.DB.prepare(`SELECT id FROM repair_requests WHERE id = ?`)
      .bind(submitted)
      .first<{ id: string }>();
    if (!existing) {
      return htmlResponse(
        layout({
          title: `Repair request · ${env.SITE_TITLE}`,
          siteTitle: env.SITE_TITLE,
          path: "/repair",
          body: `<section class="panel">
            <h1>Repair request not found</h1>
            <p>That reference number is not on file. You can send a new request from the button below.</p>
            <p><a class="btn" href="/repair">Report a Repair</a></p>
          </section>`,
        }),
        { status: 404 },
      );
    }
    return htmlResponse(
      layout({
        title: `Repair request received · ${env.SITE_TITLE}`,
        siteTitle: env.SITE_TITLE,
        path: "/repair",
        body: `<section class="panel">
          <h1>Repair request received</h1>
          <p>Thank you. Your reference number is <strong>${escapeHtml(submitted)}</strong>.</p>
          <p>Please keep this number in case you need to follow up.</p>
          <p><a class="btn" href="/">Back to properties</a></p>
        </section>`,
      }),
    );
  }

  const properties = await listPublishedProperties(env.DB);
  const options = properties
    .map(
      (property) =>
        `<option value="${property.id}" data-address="${escapeHtml(property.address)}">${escapeHtml(property.name)} — ${escapeHtml(property.address)}</option>`,
    )
    .join("");

  const body = `
    <h1 class="page-title">Report a Repair</h1>
    <p>Tell us what needs attention. You can add more than one room or issue, and attach photos from your phone.</p>
    <form class="panel" data-repair-form>
      <label for="renter_name">Renter Name</label>
      <input id="renter_name" name="renter_name" type="text" autocomplete="name" required>

      <label for="property_id">Property</label>
      <select id="property_id" name="property_id" required>
        <option value="">Choose a property</option>
        ${options}
        <option value="other" data-address="">Other / not listed</option>
      </select>

      <label for="street_address">Street Address</label>
      <input id="street_address" name="street_address" type="text" autocomplete="street-address" required>

      <label for="phone">Phone Number</label>
      <input id="phone" name="phone" type="tel" autocomplete="tel" required>

      <label for="email">Email Address</label>
      <input id="email" name="email" type="email" autocomplete="email" required>

      <h2>Issues</h2>
      <div data-issues>
        <div class="issue-block" data-issue>
          <label for="room-1">Room / Area</label>
          <input id="room-1" type="text" name="room" required>
          <label for="description-1">Problem Description</label>
          <textarea id="description-1" name="description" required></textarea>
          <button type="button" class="btn btn-ghost" data-remove-issue hidden>Remove this issue</button>
        </div>
      </div>
      <p><button type="button" class="btn btn-secondary" data-add-issue>+ Add another room or issue</button></p>

      <h2>Photos</h2>
      <p class="muted">Up to 6 photos, 10 MB each.</p>
      <div class="photo-actions">
        <label class="file-label" for="photo-camera">Take Photo</label>
        <input class="sr-only" id="photo-camera" type="file" accept="image/*" capture="environment">
        <label class="file-label btn-secondary" for="photo-gallery">Choose from Gallery</label>
        <input class="sr-only" id="photo-gallery" type="file" accept="image/*" multiple>
      </div>
      <div class="preview-list" data-previews></div>

      <p><button class="btn" type="submit">Send repair request</button></p>
    </form>
  `;

  return htmlResponse(
    layout({
      title: `Report a Repair · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/repair",
      body,
      scripts: ["/assets/repair.js"],
    }),
  );
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function submitRepair(env: Env, request: Request, ctx: ExecutionContext): Promise<Response> {
  const form = await request.formData();
  const renterName = String(form.get("renter_name") ?? "").trim();
  const propertyRaw = String(form.get("property_id") ?? "").trim();
  const streetAddress = String(form.get("street_address") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const rooms = form.getAll("room").map((value) => String(value).trim());
  const descriptions = form.getAll("description").map((value) => String(value).trim());

  if (!renterName || !streetAddress || !phone || !email || !isEmail(email)) {
    return Response.json({ error: "Please fill in your name, address, phone, and a valid email." }, { status: 400 });
  }

  const issues: RepairIssue[] = [];
  for (let i = 0; i < Math.max(rooms.length, descriptions.length); i++) {
    const room = rooms[i] ?? "";
    const description = descriptions[i] ?? "";
    if (!room || !description) {
      return Response.json({ error: "Each issue needs a room or area and a problem description." }, { status: 400 });
    }
    issues.push({ room, description });
  }
  if (!issues.length) {
    return Response.json({ error: "Please describe at least one issue." }, { status: 400 });
  }

  let propertyId: number | null = null;
  let propertyName = "Other / not listed";
  if (propertyRaw && propertyRaw !== "other") {
    const id = Number(propertyRaw);
    const property = await env.DB.prepare(`SELECT id, name FROM properties WHERE id = ? AND published = 1`)
      .bind(id)
      .first<{ id: number; name: string }>();
    if (!property) {
      return Response.json({ error: "Please choose a property from the list." }, { status: 400 });
    }
    propertyId = property.id;
    propertyName = property.name;
  }

  const photos = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
  if (photos.length > MAX_PHOTOS) {
    return Response.json({ error: "Please attach no more than 6 photos." }, { status: 400 });
  }
  for (const photo of photos) {
    if (!photo.type.startsWith("image/")) {
      return Response.json({ error: "Only image files can be attached." }, { status: 400 });
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return Response.json({ error: "Each photo must be 10 MB or smaller." }, { status: 400 });
    }
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const photoKeys: string[] = [];

  for (const [index, photo] of photos.entries()) {
    const filename = `${String(index + 1).padStart(2, "0")}-${sanitizeFilename(photo.name || "photo.jpg")}`;
    const key = `repairs/${id}/${filename}`;
    await env.MEDIA.put(key, photo.stream(), {
      httpMetadata: { contentType: photo.type || "image/jpeg" },
    });
    photoKeys.push(key);
  }

  await env.DB.prepare(
    `INSERT INTO repair_requests (
      id, renter_name, property_id, property_name, street_address, phone, email, issues_json, photo_keys_json, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
  )
    .bind(
      id,
      renterName,
      propertyId,
      propertyName,
      streetAddress,
      phone,
      email,
      JSON.stringify(issues),
      JSON.stringify(photoKeys),
      createdAt,
    )
    .run();

  ctx.waitUntil(
    sendRepairEmail(env, request, {
      id,
      renterName,
      propertyName,
      streetAddress,
      phone,
      email,
      issues,
      photoKeys,
      createdAt,
    }),
  );

  return Response.json({ ok: true, id });
}
