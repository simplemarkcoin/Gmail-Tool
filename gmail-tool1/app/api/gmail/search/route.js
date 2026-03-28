import { getServerSession } from "next-auth";
import { getGmailClient, getHeader } from "@/lib/gmail";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: "Not signed in." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");
    if (!query || !query.trim()) {
      return Response.json({ messages: [] });
    }

    const gmail = getGmailClient(session.accessToken, session.refreshToken);

    const list = await gmail.users.messages.list({
      userId: "me",
      q: query,
      maxResults: 20,
    });

    if (!list.data.messages || list.data.messages.length === 0) {
      return Response.json({ messages: [] });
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
    console.error("Search error:", err);
    return Response.json({ error: err.message || "Search failed." }, { status: 500 });
  }
}
