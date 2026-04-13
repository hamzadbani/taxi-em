import { NextRequest, NextResponse } from "next/server";

function upstreamBase(): string {
  return (process.env.API_UPSTREAM_URL || "http://127.0.0.1:9090").replace(
    /\/$/,
    ""
  );
}

function forwardAuth(from: NextRequest): Headers {
  const out = new Headers();
  const a = from.headers.get("authorization");
  if (a) {
    out.set("Authorization", a);
  }
  return out;
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: true, message: "Invalid driver id" },
      { status: 400 }
    );
  }
  const r = await fetch(`${upstreamBase()}/api/drivers/${id}/photo`, {
    method: "GET",
    headers: forwardAuth(req),
  });
  const buf = await r.arrayBuffer();
  const ct = r.headers.get("content-type") ?? "application/octet-stream";
  const headers = new Headers();
  headers.set("Content-Type", ct);
  const cc = r.headers.get("cache-control");
  if (cc) {
    headers.set("Cache-Control", cc);
  }
  return new NextResponse(buf, { status: r.status, headers });
}

/**
 * Proxies multipart uploads to PHP. Next dev rewrites can mishandle multipart
 * bodies to an external upstream; this handler re-sends FormData from Node.
 */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: true, message: "Invalid driver id" },
      { status: 400 }
    );
  }
  const formData = await req.formData();
  const r = await fetch(`${upstreamBase()}/api/drivers/${id}/photo`, {
    method: "POST",
    headers: forwardAuth(req),
    body: formData,
  });
  const text = await r.text();
  return new NextResponse(text, {
    status: r.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: true, message: "Invalid driver id" },
      { status: 400 }
    );
  }
  const r = await fetch(`${upstreamBase()}/api/drivers/${id}/photo`, {
    method: "DELETE",
    headers: forwardAuth(req),
  });
  const text = await r.text();
  return new NextResponse(text, {
    status: r.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
