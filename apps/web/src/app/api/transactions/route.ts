import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { findMonthlyTab, appendTransaction } from "@/lib/sheets/monthlyRepo";
import type { SupportedYear, TransactionInput } from "@/shared/types";

function parseDateToYear(dateStr: string): SupportedYear {
  const yy = parseInt(dateStr.split("-")[0] ?? "26", 10);
  const full = yy < 100 ? 2000 + yy : yy;
  return (full === 2027 ? 2027 : 2026) as SupportedYear;
}

function parseDate(dateStr: string): Date {
  const parts = dateStr.split("-").map(Number);
  const yy = parts[0] ?? 26;
  const mm = parts[1] ?? 1;
  const dd = parts[2] ?? 1;
  const full = yy < 100 ? 2000 + yy : yy;
  return new Date(full, mm - 1, dd);
}

function validateInput(body: unknown): body is TransactionInput {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.date === "string" &&
    /^\d{2}-\d{2}-\d{2}$/.test(b.date) &&
    typeof b.content === "string" &&
    b.content.trim() !== "" &&
    typeof b.amount === "number" &&
    Number.isInteger(b.amount) &&
    b.amount > 0 &&
    typeof b.mainCategory === "string" &&
    b.mainCategory.trim() !== "" &&
    typeof b.subCategory === "string" &&
    typeof b.paymentMethod === "string" &&
    b.paymentMethod.trim() !== "" &&
    typeof b.user === "string" &&
    b.user.trim() !== ""
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다" }, { status: 400 });
  }

  if (!validateInput(body)) {
    return NextResponse.json({ error: "필수 필드가 누락되었거나 형식이 잘못되었습니다" }, { status: 400 });
  }

  try {
    const year = parseDateToYear(body.date);
    const date = parseDate(body.date);

    const tab = await findMonthlyTab(year, date);
    if (!tab) {
      return NextResponse.json(
        { error: `${body.date} 날짜에 해당하는 월 탭을 찾을 수 없습니다` },
        { status: 404 },
      );
    }

    const rowIndex = await appendTransaction(year, tab.tabName, body);

    return NextResponse.json({ rowIndex, tabName: tab.tabName }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
