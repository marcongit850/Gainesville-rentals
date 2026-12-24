import {
  createProperty,
  deletePhoto,
  deleteProperty,
  deleteVideo,
  handleAdminLogin,
  handleAdminLogout,
  handleAdminVerify,
  movePhoto,
  moveProperty,
  renderAdminHome,
  renderEditProperty,
  renderNewProperty,
  renderRepairs,
  setCoverPhoto,
  updateProperty,
  updateRepairStatus,
  uploadPhotos,
  uploadVideo,
} from "./admin";
import { ADMIN_JS, GALLERY_JS, REPAIR_JS, STYLES_CSS, assetResponse } from "./assets";
import { serveMedia } from "./media";
import { renderAccessibility, renderHome, renderProperty } from "./public-pages";
import { renderRepair, submitRepair } from "./repair";
import { applySecurityHeaders, forbidden, originAllowed } from "./security";
import { notFound, redirect } from "./html";

function isMutating(method: string): boolean {
  return method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
}

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/favicon.svg" || path === "/favicon.ico") {
    return new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#b4532a"/><path d="M12 30 L32 14 L52 30 V52 H12 Z" fill="#fffdf9"/></svg>`,
      { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } },
    );
  }
  if (path === "/assets/styles.css") return assetResponse(STYLES_CSS, "text/css; charset=utf-8");
  if (path === "/assets/gallery.js") return assetResponse(GALLERY_JS, "text/javascript; charset=utf-8");
  if (path === "/assets/repair.js") return assetResponse(REPAIR_JS, "text/javascript; charset=utf-8");
  if (path === "/assets/admin.js") return assetResponse(ADMIN_JS, "text/javascript; charset=utf-8");

  if (path.startsWith("/media/")) {
    return serveMedia(request, env, path.slice("/media/".length));
  }

  if (isMutating(request.method) && !originAllowed(request)) {
    return forbidden();
  }

  if (path === "/" && request.method === "GET") return renderHome(env);
  if (path === "/accessibility" && request.method === "GET") return renderAccessibility(env);
  if (path === "/repair" && request.method === "GET") return renderRepair(env, request);
  if (path === "/api/repair" && request.method === "POST") return submitRepair(env, request, ctx);

  const propertyMatch = path.match(/^\/properties\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  if (propertyMatch && request.method === "GET") return renderProperty(env, propertyMatch[1]!);

  if (path === "/admin" && request.method === "GET") return renderAdminHome(env, request);
  if (path === "/admin/login" && request.method === "GET") return redirect("/admin");
  if (path === "/admin/login" && request.method === "POST") return handleAdminLogin(env, request, ctx);
  if (path === "/admin/verify" && request.method === "GET") return handleAdminVerify(env, request);
  if (path === "/admin/logout" && request.method === "POST") return handleAdminLogout(env, request);
  if (path === "/admin/repairs" && request.method === "GET") return renderRepairs(env, request);
  if (path === "/admin/properties/new" && request.method === "GET") return renderNewProperty(env, request);
  if (path === "/admin/properties" && request.method === "POST") return createProperty(env, request);

  const editMatch = path.match(/^\/admin\/properties\/(\d+)$/);
  if (editMatch && request.method === "GET") return renderEditProperty(env, request, Number(editMatch[1]));
  if (editMatch && request.method === "POST") return updateProperty(env, request, Number(editMatch[1]));

  const deleteMatch = path.match(/^\/admin\/properties\/(\d+)\/delete$/);
  if (deleteMatch && request.method === "POST") return deleteProperty(env, request, Number(deleteMatch[1]));

  const moveMatch = path.match(/^\/admin\/properties\/(\d+)\/move$/);
  if (moveMatch && request.method === "POST") return moveProperty(env, request, Number(moveMatch[1]));

  const photosMatch = path.match(/^\/admin\/properties\/(\d+)\/photos$/);
  if (photosMatch && request.method === "POST") return uploadPhotos(env, request, Number(photosMatch[1]));

  const videoMatch = path.match(/^\/admin\/properties\/(\d+)\/video$/);
  if (videoMatch && request.method === "PUT") return uploadVideo(env, request, Number(videoMatch[1]));

  const videoDeleteMatch = path.match(/^\/admin\/properties\/(\d+)\/video\/delete$/);
  if (videoDeleteMatch && request.method === "POST") return deleteVideo(env, request, Number(videoDeleteMatch[1]));

  const coverMatch = path.match(/^\/admin\/photos\/(\d+)\/cover$/);
  if (coverMatch && request.method === "POST") return setCoverPhoto(env, request, Number(coverMatch[1]));

  const photoMoveMatch = path.match(/^\/admin\/photos\/(\d+)\/move$/);
  if (photoMoveMatch && request.method === "POST") return movePhoto(env, request, Number(photoMoveMatch[1]));

  const photoDeleteMatch = path.match(/^\/admin\/photos\/(\d+)\/delete$/);
  if (photoDeleteMatch && request.method === "POST") return deletePhoto(env, request, Number(photoDeleteMatch[1]));

  const repairStatusMatch = path.match(/^\/admin\/repairs\/([0-9a-f-]+)\/status$/);
  if (repairStatusMatch && request.method === "POST") {
    return updateRepairStatus(env, request, repairStatusMatch[1]!);
  }

  return notFound(env.SITE_TITLE);
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    try {
      const response = await route(request, env, ctx);
      return applySecurityHeaders(response, request);
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "unhandled error",
          error: error instanceof Error ? error.message : String(error),
          path: new URL(request.url).pathname,
        }),
      );
      return applySecurityHeaders(new Response("Internal server error", { status: 500 }), request);
    }
  },
} satisfies ExportedHandler<Env>;
