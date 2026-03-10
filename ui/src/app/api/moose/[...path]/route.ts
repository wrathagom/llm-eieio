import { NextRequest, NextResponse } from "next/server";

const MOOSE_URL = process.env.MOOSE_URL || "http://localhost:4000";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const endpoint = path.join("/");
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `${MOOSE_URL}/consumption/${endpoint}${searchParams ? `?${searchParams}` : ""}`;

  try {
    const res = await fetch(url);
    const contentType = res.headers.get("content-type") || "application/json";
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    return NextResponse.json(
      { error: `Failed to fetch from Moose: ${error}` },
      { status: 502 }
    );
  }
}
