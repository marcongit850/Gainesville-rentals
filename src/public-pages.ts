import { listPhotos, listPublishedProperties, getPublishedPropertyBySlug, type Property, type PropertyListItem } from "./db";
import { escapeHtml, htmlResponse, layout, mediaUrl, notFound } from "./html";

export function renderAccessibility(env: Env): Response {
  const body = `
    <h1 class="page-title">Accessibility Statement</h1>
    <section class="panel">
      <h2>Our Commitment</h2>
      <p>Gainesville Rentals is committed to ensuring digital accessibility for people with disabilities.
         We continually work to improve the user experience for everyone and to meet
         <a href="https://www.w3.org/TR/WCAG21/" rel="noopener noreferrer" target="_blank">WCAG 2.1 Level AA</a>
         conformance standards.</p>

      <h2>Measures Taken</h2>
      <p>We have taken the following steps to support accessibility:</p>
      <ul>
        <li>Semantic HTML landmarks on every page (header, main, footer, navigation).</li>
        <li>Keyboard-navigable interface with a visible skip-to-content link.</li>
        <li>Meaningful alt text on property photos.</li>
        <li>Sufficient color contrast for text and interactive elements.</li>
        <li>Form fields paired with visible, associated labels.</li>
      </ul>

      <h2>Known Limitations</h2>
      <p>We are aware that some areas of the site may not yet fully meet WCAG 2.1 Level AA.
         We are actively working to identify and address these gaps.</p>

      <h2>Feedback and Assistance</h2>
      <p>If you experience any barrier to access or need assistance with any part of this site,
         please use our <a href="/repair">contact form</a> and describe the issue.
         We aim to respond within two business days.</p>

      <h2>Last Updated</h2>
      <p>December 24, 2026</p>
    </section>
  `;

  return htmlResponse(
    layout({
      title: `Accessibility · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: "/accessibility",
      body,
    }),
  );
}
import { objectExists } from "./media";

function statsLine(property: Property): string {
  const parts: string[] = [];
  if (property.beds != null) parts.push(`${property.beds} bed${property.beds === 1 ? "" : "s"}`);
  if (property.baths != null) parts.push(`${property.baths} bath${property.baths === 1 ? "" : "s"}`);
  if (property.rent != null) parts.push(`$${property.rent.toLocaleString("en-US")}/mo`);
  return parts.join(" · ");
}

function coverKey(property: PropertyListItem | Property, photos: { r2_key: string }[] = []): string | null {
  return property.thumbnail_r2_key || photos[0]?.r2_key || null;
}

export async function renderHome(env: Env): Promise<Response> {
  const properties = await listPublishedProperties(env.DB);
  const cards = await Promise.all(
    properties.map(async (property) => {
      const photos = property.photo_count ? await listPhotos(env.DB, property.id) : [];
      const cover = coverKey(property, photos);
      const coverUrl = mediaUrl(cover);
      const hasVideo = await objectExists(env.MEDIA, property.video_r2_key);
      const stats = statsLine(property);
      const thumb = coverUrl
        ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(property.name)}" loading="lazy" width="800" height="600">`
        : `<div class="thumb-fallback" aria-hidden="true">${escapeHtml(property.name.slice(0, 1))}</div>`;
      return `<a class="card" href="/properties/${escapeHtml(property.slug)}">
        ${thumb}
        <div class="card-body">
          <h2>${escapeHtml(property.name)}</h2>
          <div class="muted">${escapeHtml(property.address)}</div>
          ${stats ? `<div class="muted">${escapeHtml(stats)}</div>` : ""}
          <div class="pills">
            ${hasVideo ? `<span class="pill">Video Tour</span>` : ""}
            ${property.photo_count ? `<span class="pill">${property.photo_count} photo${property.photo_count === 1 ? "" : "s"}</span>` : ""}
          </div>
        </div>
      </a>`;
    }),
  );

  const body = properties.length
    ? `<h1 class="page-title">Properties</h1>
       <div class="grid">${cards.join("")}</div>`
    : `<section class="panel"><h1>Properties</h1><p>No properties are published yet.</p></section>`;

  return htmlResponse(
    layout({
      title: env.SITE_TITLE,
      siteTitle: env.SITE_TITLE,
      path: "/",
      body,
    }),
  );
}

export async function renderProperty(env: Env, slug: string): Promise<Response> {
  const property = await getPublishedPropertyBySlug(env.DB, slug);
  if (!property) return notFound(env.SITE_TITLE);
  const photos = await listPhotos(env.DB, property.id);
  const hasVideo = await objectExists(env.MEDIA, property.video_r2_key);
  const poster = mediaUrl(property.video_poster_r2_key);
  const videoUrl = mediaUrl(property.video_r2_key);
  const stats = [
    property.beds != null ? `${property.beds} beds` : "",
    property.baths != null ? `${property.baths} baths` : "",
    property.sqft != null ? `${property.sqft.toLocaleString("en-US")} sq ft` : "",
    property.rent != null ? `$${property.rent.toLocaleString("en-US")} / month` : "",
  ].filter(Boolean);

  const detailsNeeded = Boolean(
    property.notes || property.description || property.beds != null || property.baths != null || property.sqft != null || property.rent != null,
  );

  const gallery = photos
    .map((photo, index) => {
      const url = mediaUrl(photo.r2_key) ?? "";
      const alt = photo.alt || `${property.name} photo ${index + 1}`;
      return `<button type="button" data-full="${escapeHtml(url)}" data-alt="${escapeHtml(alt)}">
        <img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" width="600" height="600">
      </button>`;
    })
    .join("");

  const body = `
    <p><a class="back-link" href="/">Back to All Properties</a></p>
    <h1 class="page-title">${escapeHtml(property.name)}</h1>
    <p class="muted">${escapeHtml(property.address)}</p>
    <div class="actions">
      ${property.zillow_url ? `<a class="btn" href="${escapeHtml(property.zillow_url)}" rel="noopener noreferrer" target="_blank">View on Zillow</a>` : ""}
    </div>
    ${
      hasVideo && videoUrl
        ? `<video class="video-player" controls playsinline preload="metadata" ${poster ? `poster="${escapeHtml(poster)}"` : ""}>
            <source src="${escapeHtml(videoUrl)}" type="video/mp4">
          </video>`
        : ""
    }
    ${
      detailsNeeded
        ? `<section class="panel">
            <h2>Details &amp; Notes</h2>
            ${stats.length ? `<p>${escapeHtml(stats.join(" · "))}</p>` : ""}
            ${property.description ? `<p>${escapeHtml(property.description)}</p>` : ""}
            ${property.notes ? `<p>${escapeHtml(property.notes)}</p>` : ""}
          </section>`
        : ""
    }
    ${
      photos.length
        ? `<section>
            <h2>Photos</h2>
            <div class="gallery" data-gallery>${gallery}</div>
          </section>
          <div class="lightbox" data-lightbox aria-hidden="true">
            <div class="lightbox-bar">
              <div data-lightbox-counter>1 / ${photos.length}</div>
              <button type="button" data-lightbox-close aria-label="Close">×</button>
            </div>
            <img data-lightbox-image alt="">
            <div class="lightbox-nav">
              <button type="button" data-lightbox-prev aria-label="Previous photo">‹</button>
              <button type="button" data-lightbox-next aria-label="Next photo">›</button>
            </div>
          </div>`
        : ""
    }
  `;

  return htmlResponse(
    layout({
      title: `${property.name} · ${env.SITE_TITLE}`,
      siteTitle: env.SITE_TITLE,
      path: `/properties/${slug}`,
      body,
      scripts: photos.length ? ["/assets/gallery.js"] : [],
    }),
  );
}
