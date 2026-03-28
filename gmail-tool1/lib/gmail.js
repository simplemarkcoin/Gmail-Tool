import { google } from "googleapis";

export function getGmailClient(accessToken, refreshToken) {
  if (!accessToken) {
    throw new Error("Access token is required. Please sign in again.");
  }

  const redirectUri = process.env.NEXTAUTH_URL
    ? `${process.env.NEXTAUTH_URL}/api/auth/callback/google`
    : "http://localhost:3000/api/auth/callback/google";

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri
  );

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  return google.gmail({ version: "v1", auth: oauth2Client });
}

export function decodeBody(payload) {
  if (!payload) return { body: "", isHtml: false };

  function decode(data) {
    if (!data) return "";
    try {
      return Buffer.from(data, "base64url").toString("utf-8");
    } catch {
      return Buffer.from(data, "base64").toString("utf-8");
    }
  }

  function findPart(parts, mimeType) {
    if (!parts) return null;
    for (const part of parts) {
      if (part.mimeType === mimeType && part.body?.data) return part;
      if (part.parts) {
        const found = findPart(part.parts, mimeType);
        if (found) return found;
      }
    }
    return null;
  }

  if (payload.body?.data) {
    const body = decode(payload.body.data);
    const isHtml =
      payload.mimeType === "text/html" ||
      body.includes("<html") ||
      body.includes("<div") ||
      body.includes("<p");
    return { body, isHtml };
  }

  if (payload.parts) {
    const htmlPart = findPart(payload.parts, "text/html");
    if (htmlPart) return { body: decode(htmlPart.body.data), isHtml: true };
    const plainPart = findPart(payload.parts, "text/plain");
    if (plainPart) return { body: decode(plainPart.body.data), isHtml: false };
  }

  return { body: payload.snippet || "", isHtml: false };
}

export function getHeader(headers = [], name) {
  return (
    headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ||
    ""
  );
}
