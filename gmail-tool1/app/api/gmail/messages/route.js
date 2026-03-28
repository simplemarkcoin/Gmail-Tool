import { getServerSession } from "next-auth";
import { getGmailClient, decodeBody, getHeader } from "@/lib/gmail";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: "Not signed in. Please sign in to continue." }, { status: 401 });
    }
    if (!session.accessToken) {
      return Response.json({ error: "Session expired. Please sign in again." }, { status: 401 });
    }

    const gmail = getGmailClient(session.accessToken, session.refreshToken);
    const { searchParams } = new URL(req.url);
    const pageToken = searchParams.get("pageToken") || undefined;
    const messageId = searchParams.get("id");
    const label = searchParams.get("label") || "INBOX";

    if (messageId) {
      const msg = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "full",
      });

      const headers = msg.data.payload?.headers || [];
      const { body, isHtml } = decodeBody(msg.data.payload);

      return Response.json({
        id: msg.data.id,
        from: getHeader(headers, "From"),
        to: getHeader(headers, "To"),
        cc: getHeader(headers, "Cc"),
        subject: getHeader(headers, "Subject"),
        date: getHeader(headers, "Date"),
        body,
        isHtml,
        snippet: msg.data.snippet,
        labelIds: msg.data.labelIds || [],
      });
    }

    const labelMap = {
      inbox: "INBOX",
      starred: "STARRED",
      sent: "SENT",
      trash: "TRASH",
      spam: "SPAM",
    };
    const gmailLabel = labelMap[label.toLowerCase()] || label.toUpperCase();

    const list = await gmail.users.messages.list({
      userId: "me",
      maxResults: 25,
      pageToken,
      labelIds: [gmailLabel],
    });

    if (!list.data.messages || list.data.messages.length === 0) {
      return Response.json({ messages: [], nextPageToken: null });
    }

    const messages = await Promise.all(
      list.data.messages.map(async (msg) => {
        try {
          const detail = await gmail.users.messages.get({
            userId: "me",
            id: msg.id,
            format: "metadata",
            metadataHeaders: ["From", "Subject", "Date", "To"],
          });
          const headers = detail.data.payload?.headers || [];
          return {
            id: msg.id,
            from: getHeader(headers, "From"),
            to: getHeader(headers, "To"),
            subject: getHeader(headers, "Subject"),
            date: getHeader(headers, "Date"),
            snippet: detail.data.snippet || "",
            unread: detail.data.labelIds?.includes("UNREAD") || false,
            starred: detail.data.labelIds?.includes("STARRED") || false,
            labelIds: detail.data.labelIds || [],
          };
        } catch {
          return { id: msg.id, from: "", subject: "", date: "", snippet: "", unread: false, starred: false, labelIds: [] };
        }
      })
    );

    return Response.json({ messages, nextPageToken: list.data.nextPageToken || null });
  } catch (err) {
    console.error("Messages API error:", err);
    const status = err.code === 401 ? 401 : 500;
    return Response.json(
      { error: err.message || "Failed to load messages. Please try again." },
      { status }
    );
  }
}
