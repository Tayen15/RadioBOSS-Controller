import { NextResponse } from "next/server";
import { getLatestRelease } from "@/lib/release";

export const revalidate = 600;

export async function GET() {
  const release = await getLatestRelease();
  return NextResponse.json(release, {
    headers: {
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
    },
  });
}
