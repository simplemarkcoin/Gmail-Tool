import { getServerSession } from "next-auth";
import { getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: "Not signed in." }, { status: 401 });
    }
    const gmail = getGmailClient(session.accessToken, session.refreshToken);
    const res = await gmail.users.labels.list({ userId: "me" });
    return Response.json(res.data);
  } catch (err) {
    console.error("Labels error:", err);
    return Response.json({ error: err.message || "Failed to load labels." }, { status: 500 });
  }
}
