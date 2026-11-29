import { NextResponse } from "next/server";
import { getSheetsClient } from "@/lib/sheets/client";
import { getSheetId, MONTHLY_RANGE } from "@/lib/sheets/config";

export async function GET() {
  try {
    const sheets = getSheetsClient();
    const spreadsheetId = getSheetId(2026);

    const { data } = await sheets.spreadsheets.values.batchGet({
      spreadsheetId,
      ranges: ["26.11!Z14", "26.11!Z15"],
      valueRenderOption: "FORMATTED_VALUE",
    });

    const vr = data.valueRanges ?? [];
    return NextResponse.json({
      Z14: vr[0]?.values?.[0]?.[0] ?? null,
      Z15: vr[1]?.values?.[0]?.[0] ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
