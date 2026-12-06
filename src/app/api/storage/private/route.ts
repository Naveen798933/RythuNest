import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifySignedPrivateUrl } from "@/lib/storage";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key") || "";
  const expires = Number(searchParams.get("expires") || "0");
  const sig = searchParams.get("sig") || "";

  if (!key || !expires || !sig || !verifySignedPrivateUrl(key, expires, sig)) {
    return NextResponse.json(
      { error: "Invalid or expired signed URL" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    objectKey: key,
    verified: true,
    message: "Private asset access authorized via signed URL.",
  });
}
