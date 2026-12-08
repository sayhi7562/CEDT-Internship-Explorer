import { NextResponse } from "next/server";

const UPSTREAM_ORIGIN = "https://cedtintern.cp.eng.chula.ac.th";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";

function buildBookmarkUrl(sessionId: number, openingId: number): string {
  return `${UPSTREAM_ORIGIN}/api/sessions/${sessionId}/openings/${openingId}/bookmark`;
}

export async function POST(request: Request) {
  let cookie = "";
  let sessionId = 0;
  let openingId = 0;
  let shouldBookmark = false;

  try {
    const body = (await request.json()) as {
      cookie?: string;
      sessionId?: number | string;
      openingId?: number | string;
      shouldBookmark?: boolean;
    };

    cookie = body.cookie?.trim() ?? "";
    const parsedSessionId = Number(body.sessionId);
    const parsedOpeningId = Number(body.openingId);

    if (!cookie) {
      return NextResponse.json(
        { error: "กรุณากรอก cookie ก่อนกด Bookmark" },
        { status: 400 },
      );
    }

    if (!Number.isInteger(parsedSessionId) || parsedSessionId <= 0) {
      return NextResponse.json(
        { error: "รหัส Pool (sessionId) ไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    if (!Number.isInteger(parsedOpeningId) || parsedOpeningId <= 0) {
      return NextResponse.json(
        { error: "รหัสตำแหน่งงาน (openingId) ไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    if (typeof body.shouldBookmark !== "boolean") {
      return NextResponse.json(
        { error: "สถานะ Bookmark ไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    sessionId = parsedSessionId;
    openingId = parsedOpeningId;
    shouldBookmark = body.shouldBookmark;
  } catch {
    return NextResponse.json(
      { error: "รูปแบบข้อมูลไม่ถูกต้อง" },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(buildBookmarkUrl(sessionId, openingId), {
      method: shouldBookmark ? "POST" : "DELETE",
      headers: {
        accept: "application/json, text/plain, */*",
        "accept-language": "th,en;q=0.9",
        cookie,
        origin: UPSTREAM_ORIGIN,
        referer: `${UPSTREAM_ORIGIN}/opening/${openingId}/session/${sessionId}`,
        "user-agent": USER_AGENT,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json(
          { error: "Cookie หมดอายุหรือไม่ถูกต้อง กรุณากรอก Cookie ใหม่" },
          { status: response.status },
        );
      }

      const payload = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;

      return NextResponse.json(
        {
          error:
            payload?.message ??
            payload?.error ??
            `อัปเดต Bookmark ไม่สำเร็จ (HTTP ${response.status})`,
        },
        { status: response.status },
      );
    }

    return NextResponse.json({
      isBookmarked: shouldBookmark,
      openingId,
      sessionId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "อัปเดต Bookmark ไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
