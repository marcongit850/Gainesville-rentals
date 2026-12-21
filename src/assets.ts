export const STYLES_CSS = `
:root {
  --bg: #f3eee6;
  --card: #fffdf9;
  --ink: #241c16;
  --muted: #6a5c52;
  --line: #e2d5c6;
  --accent: #b4532a;
  --accent-dark: #8b3d1c;
  --ok: #2c6b4d;
  --shadow: 0 10px 30px rgba(36, 28, 22, 0.08);
  --radius: 18px;
  --tap: 48px;
}
* { box-sizing: border-box; }
html { font-size: 18px; }
body {
  margin: 0;
  color: var(--ink);
  background: var(--bg);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  line-height: 1.5;
}
img, video { max-width: 100%; display: block; }
a { color: var(--accent-dark); }
.skip-link {
  position: absolute;
  left: -999px;
  top: 0;
}
.skip-link:focus { left: 12px; background: #fff; padding: 8px 12px; z-index: 20; }
.wrap { width: min(1120px, calc(100% - 32px)); margin: 0 auto; }
.site-header {
  background: var(--card);
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  z-index: 10;
}
.header-inner, .footer-inner, .admin-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 72px;
}
.header-inner { flex-wrap: wrap; padding: 12px 0; }
.brand { white-space: nowrap; }
.btn-repair { flex-shrink: 0; }
@media (max-width: 520px) {
  .btn-repair { width: 100%; }
}
.brand {
  font-size: 1.25rem;
  font-weight: 750;
  color: var(--ink);
  text-decoration: none;
}
.admin-nav {
  width: min(1120px, calc(100% - 32px));
  margin: 0 auto 12px;
  flex-wrap: wrap;
  min-height: auto;
  justify-content: flex-start;
}
.admin-nav a { font-weight: 650; text-decoration: none; }
.site-footer {
  margin-top: 48px;
  border-top: 1px solid var(--line);
  color: var(--muted);
}
.footer-inner { min-height: 72px; }
.site-footer a, .back-link {
  display: inline-flex;
  align-items: center;
  min-height: var(--tap);
  padding: 0 4px;
}
.btn, button, .file-label, select, input, textarea {
  font: inherit;
}
.btn, button.btn, .file-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--tap);
  padding: 0 18px;
  border-radius: 999px;
  border: 0;
  background: var(--accent);
  color: #fff;
  text-decoration: none;
  font-weight: 700;
  cursor: pointer;
}
.btn-repair { background: var(--accent); color: #fff; }
.btn-secondary { background: #efe4d6; color: var(--ink); }
.btn-ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); }
.btn-danger { background: #8f2d2d; }
.grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
  padding: 24px 0 8px;
}
.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow);
  color: inherit;
  text-decoration: none;
}
.card img, .thumb-fallback {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  background: #e7dccf;
}
.thumb-fallback {
  display: grid;
  place-items: center;
  font-size: 2rem;
  font-weight: 750;
  color: var(--muted);
}
.card-body { padding: 16px 18px 20px; }
.card h2 { margin: 0 0 6px; font-size: 1.35rem; }
.muted { color: var(--muted); }
.pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.pill {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  background: #f3e6d8;
  font-size: 0.9rem;
  font-weight: 650;
}
.panel {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 22px;
  margin: 20px 0;
  box-shadow: var(--shadow);
}
.page-title { margin: 24px 0 8px; font-size: clamp(1.8rem, 4vw, 2.4rem); }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 16px 0; }
.video-player {
  width: 100%;
  border-radius: 16px;
  background: #000;
  margin: 8px 0 20px;
}
.gallery {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.gallery button {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  border-radius: 12px;
  overflow: hidden;
}
.gallery img { width: 100%; aspect-ratio: 1; object-fit: cover; }
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(12, 10, 8, 0.92);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 30;
  padding: 16px;
}
.lightbox.open { display: flex; }
.lightbox img { max-height: 82vh; max-width: 100%; object-fit: contain; }
.lightbox-bar {
  position: absolute;
  left: 0; right: 0; top: 0;
  display: flex;
  justify-content: space-between;
  padding: 12px;
}
.lightbox button {
  min-width: var(--tap);
  min-height: var(--tap);
  border: 0;
  border-radius: 999px;
  background: rgba(255,255,255,0.16);
  color: #fff;
  font-size: 1.4rem;
}
.lightbox-nav {
  position: absolute;
  inset: auto 12px 18px;
  display: flex;
  justify-content: space-between;
}
label { display: block; font-weight: 700; margin: 14px 0 6px; }
input, select, textarea {
  width: 100%;
  min-height: var(--tap);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 12px;
  background: #fff;
}
textarea { min-height: 110px; resize: vertical; }
.issue-block {
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 12px;
  margin: 12px 0;
  background: #fff;
}
.photo-actions, .preview-list, .admin-list { display: grid; gap: 12px; }
.preview-item, .admin-item, .photo-admin {
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 12px;
  align-items: center;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 10px;
}
.preview-item img, .admin-item img, .photo-admin img, .admin-item .thumb-fallback {
  width: 88px;
  height: 88px;
  object-fit: cover;
  border-radius: 10px;
}
.badge-attached {
  display: inline-block;
  background: #dcefe4;
  color: var(--ok);
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.85rem;
  font-weight: 700;
}
.progress {
  width: 100%;
  height: 12px;
  background: #eadfd2;
  border-radius: 999px;
  overflow: hidden;
}
.progress > span { display: block; height: 100%; width: 0; background: var(--accent); }
.inline-form { display: inline; }
.stack { display: grid; gap: 10px; }
.notice { padding: 12px 14px; border-radius: 12px; background: #efe4d6; }
.error { background: #f8dddd; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
@media (min-width: 720px) {
  .grid { grid-template-columns: repeat(2, 1fr); }
  .gallery { grid-template-columns: repeat(3, 1fr); }
  .admin-item { grid-template-columns: 110px 1fr auto; }
}
@media (min-width: 1024px) {
  .grid { grid-template-columns: repeat(3, 1fr); }
  .gallery { grid-template-columns: repeat(4, 1fr); }
}
`;

export const GALLERY_JS = `
(function () {
  var root = document.querySelector("[data-gallery]");
  if (!root) return;
  var buttons = Array.prototype.slice.call(root.querySelectorAll("[data-full]"));
  var lightbox = document.querySelector("[data-lightbox]");
  if (!lightbox || !buttons.length) return;
  var image = lightbox.querySelector("[data-lightbox-image]");
  var counter = lightbox.querySelector("[data-lightbox-counter]");
  var index = 0;
  var startX = 0;

  function show(next) {
    index = (next + buttons.length) % buttons.length;
    var src = buttons[index].getAttribute("data-full");
    image.setAttribute("src", src);
    image.setAttribute("alt", buttons[index].getAttribute("data-alt") || "");
    counter.textContent = (index + 1) + " / " + buttons.length;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }
  function close() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }
  buttons.forEach(function (button, i) {
    button.addEventListener("click", function () { show(i); });
  });
  lightbox.querySelector("[data-lightbox-close]").addEventListener("click", close);
  lightbox.querySelector("[data-lightbox-prev]").addEventListener("click", function () { show(index - 1); });
  lightbox.querySelector("[data-lightbox-next]").addEventListener("click", function () { show(index + 1); });
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) close();
  });
  document.addEventListener("keydown", function (event) {
    if (!lightbox.classList.contains("open")) return;
    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
  lightbox.addEventListener("touchstart", function (event) {
    startX = event.changedTouches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener("touchend", function (event) {
    var dx = event.changedTouches[0].clientX - startX;
    if (Math.abs(dx) < 40) return;
    if (dx > 0) show(index - 1);
    else show(index + 1);
  }, { passive: true });
})();
`;

export const REPAIR_JS = `
(function () {
  var form = document.querySelector("[data-repair-form]");
  if (!form) return;
  var storageKey = "gr-repair-form";
  var maxPhotos = 6;
  var maxBytes = 10 * 1024 * 1024;
  var files = [];
  var issues = form.querySelector("[data-issues]");
  var preview = form.querySelector("[data-previews]");
  var propertySelect = form.querySelector("[name=property_id]");
  var addressInput = form.querySelector("[name=street_address]");
  var cameraInput = document.getElementById("photo-camera");
  var galleryInput = document.getElementById("photo-gallery");

  function fieldValues() {
    var data = {};
    Array.prototype.forEach.call(form.querySelectorAll("input[type=text], input[type=tel], input[type=email], select, textarea"), function (el) {
      if (!el.name) return;
      if (el.name === "room" || el.name === "description") return;
      data[el.name] = el.value;
    });
    data.issues = Array.prototype.map.call(issues.querySelectorAll("[data-issue]"), function (block) {
      return {
        room: block.querySelector("[name=room]").value,
        description: block.querySelector("[name=description]").value
      };
    });
    return data;
  }

  function save() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(fieldValues())); } catch (e) {}
  }

  function restore() {
    var raw = null;
    try { raw = sessionStorage.getItem(storageKey); } catch (e) {}
    if (!raw) return;
    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    Object.keys(data).forEach(function (key) {
      if (key === "issues") return;
      var el = form.querySelector("[name='" + key + "']");
      if (el) el.value = data[key];
    });
    if (Array.isArray(data.issues) && data.issues.length) {
      issues.innerHTML = "";
      data.issues.forEach(function (issue) { addIssue(issue.room, issue.description); });
    }
  }

  function addIssue(room, description) {
    var block = document.createElement("div");
    block.className = "issue-block";
    block.setAttribute("data-issue", "");
    var n = issues.querySelectorAll("[data-issue]").length + 1;
    block.innerHTML = '<label for="room-' + n + '">Room / Area</label><input id="room-' + n + '" type="text" name="room" required>' +
      '<label for="description-' + n + '">Problem Description</label><textarea id="description-' + n + '" name="description" required></textarea>' +
      '<button type="button" class="btn btn-ghost" data-remove-issue>Remove this issue</button>';
    block.querySelector("[name=room]").value = room || "";
    block.querySelector("[name=description]").value = description || "";
    issues.appendChild(block);
    updateRemoveButtons();
  }

  function updateRemoveButtons() {
    var blocks = issues.querySelectorAll("[data-issue]");
    Array.prototype.forEach.call(blocks, function (block) {
      var btn = block.querySelector("[data-remove-issue]");
      btn.hidden = blocks.length < 2;
    });
  }

  function renderPreviews() {
    preview.innerHTML = "";
    files.forEach(function (file, index) {
      var item = document.createElement("div");
      item.className = "preview-item";
      var img = document.createElement("img");
      img.alt = file.name;
      img.src = URL.createObjectURL(file);
      var meta = document.createElement("div");
      meta.innerHTML = '<div class="badge-attached">Attached</div><div></div>';
      meta.querySelector("div:last-child").textContent = file.name;
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-ghost";
      remove.textContent = "Remove";
      remove.addEventListener("click", function () {
        files.splice(index, 1);
        renderPreviews();
      });
      meta.appendChild(remove);
      item.appendChild(img);
      item.appendChild(meta);
      preview.appendChild(item);
    });
  }

  function addFiles(list) {
    Array.prototype.forEach.call(list, function (file) {
      if (files.length >= maxPhotos) return;
      if (!file.type.startsWith("image/")) {
        alert("Please attach image files only.");
        return;
      }
      if (file.size > maxBytes) {
        alert(file.name + " is larger than 10 MB. Please choose a smaller photo.");
        return;
      }
      files.push(file);
    });
    if (files.length >= maxPhotos) {
      cameraInput.disabled = true;
      galleryInput.disabled = true;
    } else {
      cameraInput.disabled = false;
      galleryInput.disabled = false;
    }
    renderPreviews();
  }

  restore();
  form.addEventListener("input", save);
  form.addEventListener("change", save);
  form.querySelector("[data-add-issue]").addEventListener("click", function () {
    addIssue("", "");
    save();
  });
  issues.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-remove-issue]");
    if (!btn) return;
    btn.closest("[data-issue]").remove();
    updateRemoveButtons();
    save();
  });
  propertySelect.addEventListener("change", function () {
    var option = propertySelect.options[propertySelect.selectedIndex];
    var address = option.getAttribute("data-address") || "";
    if (propertySelect.value === "other") addressInput.value = "";
    else if (address) addressInput.value = address;
    save();
  });
  cameraInput.addEventListener("change", function () {
    addFiles(cameraInput.files);
    cameraInput.value = "";
  });
  galleryInput.addEventListener("change", function () {
    addFiles(galleryInput.files);
    galleryInput.value = "";
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    save();
    var body = new FormData();
    var values = fieldValues();
    Object.keys(values).forEach(function (key) {
      if (key === "issues") return;
      body.append(key, values[key]);
    });
    values.issues.forEach(function (issue) {
      body.append("room", issue.room);
      body.append("description", issue.description);
    });
    files.forEach(function (file) { body.append("photos", file, file.name); });
    var submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    fetch("/api/repair", { method: "POST", body: body, credentials: "same-origin" })
      .then(function (response) { return response.json().then(function (data) { return { ok: response.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error(result.data.error || "Could not send the repair request.");
        try { sessionStorage.removeItem(storageKey); } catch (e) {}
        window.location.href = "/repair?submitted=" + encodeURIComponent(result.data.id);
      })
      .catch(function (error) {
        submit.disabled = false;
        alert(error.message);
      });
  });
})();
`;

export const ADMIN_JS = `
(function () {
  document.querySelectorAll("form[data-confirm]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      if (!confirm(form.getAttribute("data-confirm") || "Are you sure?")) event.preventDefault();
    });
  });

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-copy") || "";
      navigator.clipboard.writeText(value).then(function () {
        var original = button.textContent;
        button.textContent = "Copied!";
        setTimeout(function () { button.textContent = original; }, 1600);
      });
    });
  });

  var nameInput = document.querySelector("[data-name]");
  var slugInput = document.querySelector("[data-slug]");
  if (nameInput && slugInput && !slugInput.value) {
    nameInput.addEventListener("input", function () {
      if (slugInput.getAttribute("data-touched") === "1") return;
      slugInput.value = nameInput.value.toLowerCase().trim().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    });
    slugInput.addEventListener("input", function () { slugInput.setAttribute("data-touched", "1"); });
  }

  var photoForm = document.querySelector("[data-photo-upload]");
  if (photoForm) {
    photoForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = photoForm.querySelector("input[type=file]");
      if (!input.files.length) return;
      var bar = document.querySelector("[data-photo-progress] span");
      var body = new FormData();
      Array.prototype.forEach.call(input.files, function (file) { body.append("photos", file, file.name); });
      var xhr = new XMLHttpRequest();
      xhr.open("POST", photoForm.getAttribute("action"));
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable && bar) bar.style.width = Math.round((e.loaded / e.total) * 100) + "%";
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 400) window.location.reload();
        else alert("Photo upload failed.");
      };
      xhr.send(body);
    });
  }

  var videoForm = document.querySelector("[data-video-upload]");
  if (videoForm) {
    videoForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = videoForm.querySelector("input[type=file]");
      var file = input.files[0];
      if (!file) return;
      var bar = document.querySelector("[data-video-progress] span");
      var xhr = new XMLHttpRequest();
      xhr.open("PUT", videoForm.getAttribute("action"));
      xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable && bar) bar.style.width = Math.round((e.loaded / e.total) * 100) + "%";
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 400) window.location.reload();
        else alert("Video upload failed. Files larger than the host upload limit need to be compressed first.");
      };
      xhr.send(file);
    });
  }
})();
`;

export function assetResponse(body: string, contentType: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
