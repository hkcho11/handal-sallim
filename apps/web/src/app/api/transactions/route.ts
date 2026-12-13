import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  findMonthlyTab,
  appendTransaction,
  updateTransaction,
  deleteTransaction,
  StaleRowError,
  assertRowMatches,
} from "@/lib/sheets/monthlyRepo";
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
    // 수입·저축은 결제수단이 없다(빈 문자열). 지출의 필수 여부는 입력 폼에서 검사한다.
    typeof b.paymentMethod === "string" &&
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

interface Expected {
  date: string;
  content: string;
  amount: number;
}

interface Target {
  tabName: string;
  rowIndex: number;
  expected: Expected;
}

function validateTarget(t: unknown): t is Target {
  if (typeof t !== "object" || t === null) return false;
  const b = t as Record<string, unknown>;
  const e = b.expected as Record<string, unknown> | undefined;
  return (
    typeof b.tabName === "string" &&
    /^\d{2}\.\d{2}$/.test(b.tabName) &&
    typeof b.rowIndex === "number" &&
    Number.isInteger(b.rowIndex) &&
    typeof e === "object" &&
    e !== null &&
    typeof e.date === "string" &&
    /^\d{2}-\d{2}-\d{2}$/.test(e.date) &&
    typeof e.content === "string" &&
    typeof e.amount === "number"
  );
}

function errorResponse(err: unknown) {
  if (err instanceof StaleRowError) {
    return NextResponse.json({ error: err.message }, { status: 409 });
  }
  const message = err instanceof Error ? err.message : String(err);
  return NextResponse.json({ error: message }, { status: 500 });
}

// body: { tabName, rowIndex, expected, input }
export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다" }, { status: 400 });
  }
  const b = body as { input?: unknown };
  if (!validateTarget(body) || !validateInput(b.input)) {
    return NextResponse.json({ error: "필수 필드가 누락되었거나 형식이 잘못되었습니다" }, { status: 400 });
  }
  const { tabName, rowIndex, expected } = body;
  const input = b.input;

  try {
    const oldYear = parseDateToYear(expected.date);
    const newYear = parseDateToYear(input.date);
    const newTab = await findMonthlyTab(newYear, parseDate(input.date));
    if (!newTab) {
      return NextResponse.json(
        { error: `${input.date} 날짜에 해당하는 월 탭을 찾을 수 없습니다` },
        { status: 404 },
      );
    }

    if (newYear === oldYear && newTab.tabName === tabName) {
      await updateTransaction(oldYear, tabName, rowIndex, expected, input);
      return NextResponse.json({ rowIndex, tabName });
    }

    // 날짜 변경으로 다른 월 탭이 되면: 새 탭에 추가한 뒤 기존 행을 비운다.
    // 기존 행 검증을 먼저 해서 어긋났으면 추가하지 않는다.
    await assertRowMatches(oldYear, tabName, rowIndex, expected);
    await appendTransaction(newYear, newTab.tabName, input);
    await deleteTransaction(oldYear, tabName, rowIndex, expected);
    return NextResponse.json({ tabName: newTab.tabName });
  } catch (err) {
    return errorResponse(err);
  }
}

// body: { tabName, rowIndex, expected }
export async function DELETE(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다" }, { status: 400 });
  }
  if (!validateTarget(body)) {
    return NextResponse.json({ error: "필수 필드가 누락되었거나 형식이 잘못되었습니다" }, { status: 400 });
  }
  try {
    await deleteTransaction(parseDateToYear(body.expected.date), body.tabName, body.rowIndex, body.expected);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
