import { getServerSession } from "next-auth";
import { getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: "Not signed in. Please sign in to continue." }, { status: 401 });
    }
    if (!session.accessToken) {
      return Response.json({ error: "Session expired. Please sign in again." }, { status: 401 });
    }

    const { to, subject, body, cc, replyToId } = await req.json();

    if (!to || !to.trim()) {
      return Response.json({ error: "Recipient email address is required." }, { status: 400 });
    }
    if (!subject || !subject.trim()) {
      return Response.json({ error: "Subject is required." }, { status: 400 });
    }

    const gmail = getGmailClient(session.accessToken, session.refreshToken);

    // Build RFC 2822 email
    const lines = [
      `To: ${to}`,
      `Subject: ${subject}`,
      `Content-Type: text/plain; charset=utf-8`,
    ];
    if (cc) lines.push(`Cc: ${cc}`);
    if (replyToId) {
      // Fetch the original message to get Message-ID for threading
      try {
        const original = await gmail.users.messages.get({
          userId: "me",
          id: replyToId,
          format: "metadata",
          metadataHeaders: ["Message-ID"],
        });
        const msgId = original.data.payload?.headers?.find(h => h.name === "Message-ID")?.value;
        if (msgId) {
          lines.push(`In-Reply-To: ${msgId}`);
          lines.push(`References: ${msgId}`);
        }
      } catch {
        // Continue without threading headers
      }
    }
    lines.push("", body || "");

    const raw = Buffer.from(lines.join("\r\n")).toString("base64url");

    const res = await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw, ...(replyToId ? { threadId: replyToId } : {}) },
    });

    return Response.json({ success: true, id: res.data.id });
  } catch (err) {
    console.error("Send email error:", err);
    return Response.json(
      { error: err.message || "Failed to send email. Please try again." },
      { status: 500 }
    );
  }
}
