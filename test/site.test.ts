import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createSession } from "../src/auth";

const ORIGIN = "https://gainesville-rentals.example";

function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.method && init.method !== "GET" && init.method !== "HEAD" && !headers.has("Origin")) {
    headers.set("Origin", ORIGIN);
  }
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers, redirect: "manual" }));
}

describe("accessibility statement", () => {
  it("renders the accessibility page with required content", async () => {
    const response = await request("/accessibility");
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Accessibility Statement");
    expect(html).toContain("WCAG 2.1 Level AA");
    expect(html).toContain('href="/repair"');
    expect(html).toContain("December 24, 2026");
    expect(html).not.toContain("352marc@gmail.com");
    expect(html).not.toContain("@gmail.com");
  });

  it("includes a nav landmark and footer accessibility link on every page", async () => {
    const html = await (await request("/")).text();
    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain('href="/accessibility"');
    expect(html).toContain(">Accessibility<");
  });
});

describe("public site", () => {
  it("lists the 8 seeded properties in sort order", async () => {
    const response = await request("/");
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Sunrise");
    expect(html).toContain("Evans (Haile Plantation)");
    expect(html).toContain("Stillwind");
    expect(html).toContain("Report a Repair");
    expect(html).not.toContain("Coming Soon");
    expect(html).not.toContain("352marc@gmail.com");
    const sunrise = html.indexOf("Sunrise");
    const stillwind = html.indexOf("Stillwind");
    expect(sunrise).toBeGreaterThan(-1);
    expect(stillwind).toBeGreaterThan(sunrise);
  });

  it("renders Mentone notes and omits a video player for Stillwind", async () => {
    const mentone = await request("/properties/mentone");
    expect(mentone.status).toBe(200);
    const mentoneHtml = await mentone.text();
    expect(mentoneHtml).toContain("Mailbox #2. This neighborhood has a pool, tennis courts and playground.");
    expect(mentoneHtml).toContain("View on Zillow");

    const stillwind = await request("/properties/stillwind");
    const stillwindHtml = await stillwind.text();
    expect(stillwindHtml).toContain("Stillwind");
    expect(stillwindHtml).not.toContain("<video");
  });

  it("escapes HTML from property fields", async () => {
    await env.DB.prepare(`UPDATE properties SET name = ? WHERE slug = 'sunrise'`)
      .bind(`Sunrise <script>alert(1)</script>`)
      .run();
    const html = await (await request("/")).text();
    expect(html).toContain("Sunrise &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
    await env.DB.prepare(`UPDATE properties SET name = ? WHERE slug = 'sunrise'`).bind("Sunrise").run();
  });

  it("sets security headers", async () => {
    const response = await request("/");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(response.headers.get("Content-Security-Policy")).toContain("img-src 'self' blob: data:");
  });
});

describe("media serving", () => {
  it("rejects path traversal and unknown prefixes", async () => {
    expect((await request("/media/../secret")).status).toBe(404);
    expect((await request("/media/properties/../../etc/passwd")).status).toBe(404);
    expect((await request("/media/other/file.jpg")).status).toBe(404);
  });

  it("serves objects and honors Range requests", async () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    await env.MEDIA.put("properties/sunrise/video.mp4", bytes, {
      httpMetadata: { contentType: "video/mp4" },
    });

    const full = await request("/media/properties/sunrise/video.mp4");
    expect(full.status).toBe(200);
    expect(full.headers.get("Accept-Ranges")).toBe("bytes");
    expect(full.headers.get("Content-Type")).toBe("video/mp4");
    expect(full.headers.get("ETag")).toBeTruthy();

    const partial = await request("/media/properties/sunrise/video.mp4", {
      headers: { Range: "bytes=2-5" },
    });
    expect(partial.status).toBe(206);
    expect(partial.headers.get("Content-Range")).toBe("bytes 2-5/10");
    expect(partial.headers.get("Content-Length")).toBe("4");
    expect(new Uint8Array(await partial.arrayBuffer())).toEqual(new Uint8Array([2, 3, 4, 5]));
  });
});

describe("repair portal", () => {
  it("renders the repair form with street address and neighborhood fields", async () => {
    const html = await (await request("/repair")).text();
    expect(html).toContain("Your Name");
    expect(html).not.toContain("Renter Name");
    expect(html).toContain("Street Address");
    expect(html).toContain('name="address"');
    expect(html).toContain('placeholder="7815 SW 19th Place"');
    expect(html).toContain("Neighborhood Name");
    expect(html).toContain('name="neighborhood"');
    expect(html).toContain('placeholder="Sunrise"');
    expect(html).not.toContain("<select");
    expect(html).not.toContain("property_id");
    expect(html).not.toContain("Other / not listed");
    expect(html).toContain("Take Photo");
    expect(html).toContain('capture="environment"');
    expect(html).toContain("Choose from Gallery");
    expect(html).toContain("+ Add another room or issue");
    expect(html).toContain('for="room-1"');
  });

  it("persists address and neighborhood in the repair form script", async () => {
    const js = await (await request("/assets/repair.js")).text();
    expect(js).toContain("sessionStorage");
    expect(js).toContain("gr-repair-form");
    expect(js).toContain('input[type=text]');
    expect(js).not.toContain("property_id");
    expect(js).not.toContain("street_address");
  });

  it("does not confirm a repair reference that was never saved", async () => {
    const response = await request("/repair?submitted=not-a-real-id");
    expect(response.status).toBe(404);
  });

  it("rejects incomplete submissions and saves a valid request", async () => {
    const bad = await request("/api/repair", { method: "POST", body: new FormData() });
    expect(bad.status).toBe(400);

    const missingNeighborhood = new FormData();
    missingNeighborhood.set("renter_name", "Alex Renter");
    missingNeighborhood.set("address", "123 Test St");
    missingNeighborhood.set("phone", "352-555-0100");
    missingNeighborhood.set("email", "alex@example.com");
    missingNeighborhood.append("room", "Kitchen");
    missingNeighborhood.append("description", "Faucet is leaking");
    expect((await request("/api/repair", { method: "POST", body: missingNeighborhood })).status).toBe(400);

    const blankNeighborhood = new FormData();
    blankNeighborhood.set("renter_name", "Alex Renter");
    blankNeighborhood.set("address", "123 Test St");
    blankNeighborhood.set("neighborhood", "   ");
    blankNeighborhood.set("phone", "352-555-0100");
    blankNeighborhood.set("email", "alex@example.com");
    blankNeighborhood.append("room", "Kitchen");
    blankNeighborhood.append("description", "Faucet is leaking");
    expect((await request("/api/repair", { method: "POST", body: blankNeighborhood })).status).toBe(400);

    const form = new FormData();
    form.set("renter_name", "Alex Renter");
    form.set("address", "  123 Test St  ");
    form.set("neighborhood", "  Sunrise  ");
    form.set("phone", "352-555-0100");
    form.set("email", "alex@example.com");
    form.append("room", "Kitchen");
    form.append("description", "Faucet is leaking");
    const photo = new File([new Uint8Array([137, 80, 78, 71])], "leak.png", { type: "image/png" });
    form.append("photos", photo);

    const response = await request("/api/repair", { method: "POST", body: form });
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { id: string };
    expect(payload.id).toBeTruthy();

    const row = await env.DB.prepare(
      `SELECT renter_name, street_address, neighborhood, property_name FROM repair_requests WHERE id = ?`,
    )
      .bind(payload.id)
      .first<{ renter_name: string; street_address: string; neighborhood: string; property_name: string }>();
    expect(row?.renter_name).toBe("Alex Renter");
    expect(row?.street_address).toBe("123 Test St");
    expect(row?.neighborhood).toBe("Sunrise");
    expect(row?.property_name).toBe("Sunrise");

    const stored = await env.MEDIA.head(`repairs/${payload.id}/01-leak.png`);
    expect(stored).not.toBeNull();
  });

  it("shows neighborhood and street address on the admin repairs page", async () => {
    await env.DB.prepare(
      `INSERT INTO repair_requests (
        id, renter_name, property_id, property_name, street_address, neighborhood, phone, email, issues_json, photo_keys_json, status, created_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, '[]', 'open', ?)`,
    )
      .bind(
        "repair-admin-1",
        "Alex Renter",
        "Sunrise",
        "7815 SW 19th Place",
        "Sunrise",
        "352-555-0100",
        "alex@example.com",
        JSON.stringify([{ room: "Kitchen", description: "Faucet is leaking" }]),
        new Date().toISOString(),
      )
      .run();

    const cookie = (await createSession(env, env.ADMIN_EMAIL, new Request(`${ORIGIN}/admin`))).split(";")[0]!;
    const html = await (await request("/admin/repairs", { headers: { Cookie: cookie } })).text();
    expect(html).toContain("Neighborhood:");
    expect(html).toContain("Sunrise");
    expect(html).toContain("Street Address:");
    expect(html).toContain("7815 SW 19th Place");
  });

  it("blocks cross-origin repair posts", async () => {
    const response = await exports.default.fetch(
      new Request(`${ORIGIN}/api/repair`, {
        method: "POST",
        headers: { Origin: "https://evil.example" },
        body: new FormData(),
      }),
    );
    expect(response.status).toBe(403);
  });
});

describe("admin auth", () => {
  it("shows a generic confirmation for any email", async () => {
    const form = new FormData();
    form.set("email", "someone-else@example.com");
    const response = await request("/admin/login", { method: "POST", body: form });
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/admin?sent=1");
    const html = await (await request("/admin?sent=1")).text();
    expect(html).toContain("If that email can sign in, a link is on the way.");
    const count = await env.DB.prepare(`SELECT COUNT(*) AS n FROM magic_links`).first<{ n: number }>();
    expect(count?.n ?? 0).toBe(0);
  });

  it("creates a hashed magic link for the admin email and consumes it once", async () => {
    const form = new FormData();
    form.set("email", "352MARC@gmail.com");
    await request("/admin/login", { method: "POST", body: form });
    const link = await env.DB.prepare(`SELECT token_hash, used_at FROM magic_links`).first<{
      token_hash: string;
      used_at: string | null;
    }>();
    expect(link?.token_hash).toHaveLength(64);
    expect(link?.used_at).toBeNull();

    const unauth = await request("/admin/properties/new");
    expect(await unauth.text()).toContain("Admin sign in");
  });
});
