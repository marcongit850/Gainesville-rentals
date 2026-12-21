export type Property = {
  id: number;
  slug: string;
  name: string;
  address: string;
  zillow_url: string | null;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  rent: number | null;
  notes: string | null;
  description: string | null;
  published: number;
  sort_order: number;
  thumbnail_r2_key: string | null;
  video_r2_key: string | null;
  video_poster_r2_key: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyListItem = Property & { photo_count: number };

export type PropertyPhoto = {
  id: number;
  property_id: number;
  r2_key: string;
  sort_order: number;
  alt: string | null;
  created_at: string;
};

export type RepairIssue = { room: string; description: string };

export type RepairRequest = {
  id: string;
  renter_name: string;
  property_id: number | null;
  property_name: string | null;
  street_address: string;
  neighborhood: string;
  phone: string;
  email: string;
  issues_json: string;
  photo_keys_json: string;
  status: string;
  created_at: string;
};

export async function listPublishedProperties(db: D1Database): Promise<PropertyListItem[]> {
  const result = await db
    .prepare(
      `SELECT p.*, COUNT(ph.id) AS photo_count
       FROM properties p
       LEFT JOIN property_photos ph ON ph.property_id = p.id
       WHERE p.published = 1
       GROUP BY p.id
       ORDER BY p.sort_order ASC, p.id ASC`,
    )
    .all<PropertyListItem>();
  return result.results ?? [];
}

export async function listAllProperties(db: D1Database): Promise<PropertyListItem[]> {
  const result = await db
    .prepare(
      `SELECT p.*, COUNT(ph.id) AS photo_count
       FROM properties p
       LEFT JOIN property_photos ph ON ph.property_id = p.id
       GROUP BY p.id
       ORDER BY p.sort_order ASC, p.id ASC`,
    )
    .all<PropertyListItem>();
  return result.results ?? [];
}

export async function getPublishedPropertyBySlug(db: D1Database, slug: string): Promise<Property | null> {
  return (
    (await db.prepare(`SELECT * FROM properties WHERE slug = ? AND published = 1`).bind(slug).first<Property>()) ??
    null
  );
}

export async function getPropertyById(db: D1Database, id: number): Promise<Property | null> {
  return (await db.prepare(`SELECT * FROM properties WHERE id = ?`).bind(id).first<Property>()) ?? null;
}

export async function getPropertyBySlug(db: D1Database, slug: string): Promise<Property | null> {
  return (await db.prepare(`SELECT * FROM properties WHERE slug = ?`).bind(slug).first<Property>()) ?? null;
}

export async function listPhotos(db: D1Database, propertyId: number): Promise<PropertyPhoto[]> {
  const result = await db
    .prepare(`SELECT * FROM property_photos WHERE property_id = ? ORDER BY sort_order ASC, id ASC`)
    .bind(propertyId)
    .all<PropertyPhoto>();
  return result.results ?? [];
}

export async function nextSortOrder(db: D1Database): Promise<number> {
  const row = await db.prepare(`SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM properties`).first<{ max_sort: number }>();
  return (row?.max_sort ?? 0) + 1;
}

export async function listRepairRequests(db: D1Database): Promise<RepairRequest[]> {
  const result = await db
    .prepare(`SELECT * FROM repair_requests ORDER BY created_at DESC, id DESC`)
    .all<RepairRequest>();
  return result.results ?? [];
}

export function parseIssues(json: string): RepairIssue[] {
  try {
    const value = JSON.parse(json) as unknown;
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const room = "room" in item ? String((item as { room: unknown }).room ?? "") : "";
        const description =
          "description" in item ? String((item as { description: unknown }).description ?? "") : "";
        return { room, description };
      })
      .filter((item): item is RepairIssue => Boolean(item && (item.room || item.description)));
  } catch {
    return [];
  }
}

export function parsePhotoKeys(json: string): string[] {
  try {
    const value = JSON.parse(json) as unknown;
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function optionalNumber(value: string | File | null): number | null {
  if (value === null) return null;
  const text = String(value).trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function optionalText(value: string | File | null): string | null {
  if (value === null) return null;
  const text = String(value).trim();
  return text ? text : null;
}
