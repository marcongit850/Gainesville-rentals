import { escapeHtml, formatCentral } from "./html";
import type { RepairIssue } from "./db";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export async function sendEmail(env: Env, input: SendEmailInput): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    console.error(JSON.stringify({ message: "RESEND_API_KEY is not configured" }));
    return false;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(JSON.stringify({ message: "Resend send failed", status: response.status, body }));
    return false;
  }
  return true;
}

export async function sendMagicLinkEmail(env: Env, request: Request, token: string): Promise<boolean> {
  const url = new URL(request.url);
  const link = `${url.origin}/admin/verify?token=${encodeURIComponent(token)}`;
  const html = `<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;line-height:1.5;color:#241c16">
  <h1>Sign in to Gainesville Rentals</h1>
  <p>Use this one-time link to open the admin panel. It expires in 15 minutes.</p>
  <p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
  <p>If you did not request this, you can ignore this email.</p>
</body></html>`;
  const text = `Sign in to Gainesville Rentals\n\nUse this one-time link (expires in 15 minutes):\n${link}\n\nIf you did not request this, you can ignore this email.`;
  return sendEmail(env, {
    to: env.ADMIN_EMAIL,
    subject: "Your Gainesville Rentals admin sign-in link",
    html,
    text,
  });
}

export async function sendRepairEmail(
  env: Env,
  request: Request,
  data: {
    id: string;
    renterName: string;
    neighborhood: string;
    streetAddress: string;
    phone: string;
    email: string;
    issues: RepairIssue[];
    photoKeys: string[];
    createdAt: string;
  },
): Promise<boolean> {
  const origin = new URL(request.url).origin;
  const when = formatCentral(data.createdAt);
  const photoLinks = data.photoKeys.map((key) => `${origin}/media/${key}`);
  const issueRows = data.issues
    .map(
      (issue, index) =>
        `<tr><td style="padding:8px;border:1px solid #ddd">${index + 1}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(issue.room)}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(issue.description)}</td></tr>`,
    )
    .join("");
  const photoHtml = photoLinks.length
    ? `<ul>${photoLinks.map((link) => `<li><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></li>`).join("")}</ul>`
    : "<p>No photos attached.</p>";

  const html = `<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;line-height:1.5;color:#241c16">
  <h1>Repair request ${escapeHtml(data.id)}</h1>
  <p>Submitted ${escapeHtml(when)}</p>
  <table style="border-collapse:collapse;width:100%;max-width:640px">
    <tr><th align="left" style="padding:8px;border:1px solid #ddd">Renter</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(data.renterName)}</td></tr>
    <tr><th align="left" style="padding:8px;border:1px solid #ddd">Neighborhood</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(data.neighborhood)}</td></tr>
    <tr><th align="left" style="padding:8px;border:1px solid #ddd">Street Address</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(data.streetAddress)}</td></tr>
    <tr><th align="left" style="padding:8px;border:1px solid #ddd">Phone</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(data.phone)}</td></tr>
    <tr><th align="left" style="padding:8px;border:1px solid #ddd">Email</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(data.email)}</td></tr>
  </table>
  <h2>Issues</h2>
  <table style="border-collapse:collapse;width:100%;max-width:640px">
    <tr><th style="padding:8px;border:1px solid #ddd">#</th><th style="padding:8px;border:1px solid #ddd">Room / area</th><th style="padding:8px;border:1px solid #ddd">Problem</th></tr>
    ${issueRows}
  </table>
  <h2>Photos</h2>
  ${photoHtml}
</body></html>`;

  const text = [
    `Repair request ${data.id}`,
    `Submitted ${when}`,
    `Renter: ${data.renterName}`,
    `Neighborhood: ${data.neighborhood}`,
    `Street Address: ${data.streetAddress}`,
    `Phone: ${data.phone}`,
    `Email: ${data.email}`,
    "",
    "Issues:",
    ...data.issues.map((issue, index) => `${index + 1}. ${issue.room}: ${issue.description}`),
    "",
    "Photos:",
    ...(photoLinks.length ? photoLinks : ["None"]),
  ].join("\n");

  const to = env.REPAIR_EMAIL || env.ADMIN_EMAIL;
  return sendEmail(env, {
    to,
    subject: `Repair request ${data.id} · ${data.neighborhood} · ${data.streetAddress}`,
    html,
    text,
  });
}
