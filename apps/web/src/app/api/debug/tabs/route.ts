import { NextResponse } from "next/server";
import { getSheetsClient } from "@/lib/sheets/client";
import { getSheetId } from "@/lib/sheets/config";

export async function GET() {
  try {
    const sheets = getSheetsClient();
    const { data } = await sheets.spreadsheets.get({
      spreadsheetId: getSheetId(2026),
      fields: "sheets.properties.title",
    });
    const tabs = (data.sheets ?? []).map((s) => s.properties?.title ?? "");
    return NextResponse.json({ tabs });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
