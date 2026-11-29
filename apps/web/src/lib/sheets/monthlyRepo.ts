import "server-only";
import { getSheetsClient } from "./client";
import { getSheetId, MONTHLY_RANGE, TRANSACTION_COL } from "./config";
import type { MonthlyTab, Transaction, SupportedYear } from "@/shared/types";

function parseSheetDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  // 시트에 저장된 날짜: "yy-mm-dd" 또는 "yyyy-mm-dd" 형식
  const parts = raw.trim().split("-");
  if (parts.length !== 3) return null;
  let year = parseInt(parts[0], 10);
  if (year < 100) year += 2000;
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return new Date(year, month, day);
}

// PRD 3-1 규칙: 탭 이름이 아니라 Z14~Z15 기간으로 월 탭을 찾는다.
export async function findMonthlyTab(
  year: SupportedYear,
  date: Date,
): Promise<MonthlyTab | null> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSheetId(year);

  const { data: meta } = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties.title",
  });

  const tabNames = (meta.sheets ?? [])
    .map((s) => s.properties?.title ?? "")
    .filter((t) => /^\d{2}\.\d{2}$/.test(t)); // "26.05" 패턴만

  if (tabNames.length === 0) return null;

  const ranges = tabNames.flatMap((t) => [
    `${t}!${MONTHLY_RANGE.periodStart}`,
    `${t}!${MONTHLY_RANGE.periodEnd}`,
  ]);

  const { data } = await sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges,
    valueRenderOption: "FORMATTED_VALUE",
  });

  const vr = data.valueRanges ?? [];

  for (let i = 0; i < tabNames.length; i++) {
    const startRaw = vr[i * 2]?.values?.[0]?.[0] as string | undefined;
    const endRaw = vr[i * 2 + 1]?.values?.[0]?.[0] as string | undefined;
    const periodStart = parseSheetDate(startRaw);
    const periodEnd = parseSheetDate(endRaw);

    if (!periodStart || !periodEnd) continue;

    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (d >= periodStart && d <= periodEnd) {
      return { tabName: tabNames[i], periodStart, periodEnd };
    }
  }

  return null;
}

export async function getMonthlyTransactions(
  year: SupportedYear,
  tabName: string,
): Promise<Transaction[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSheetId(year);

  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${tabName}!${MONTHLY_RANGE.transactions}`,
    valueRenderOption: "FORMATTED_VALUE",
  });

  const rows = (data.values as string[][] | undefined) ?? [];

  return rows
    .map((row, idx) => ({
      date: row[TRANSACTION_COL.date]?.trim() ?? "",
      content: row[TRANSACTION_COL.content]?.trim() ?? "",
      amount: parseInt((row[TRANSACTION_COL.amount] ?? "0").replace(/,/g, ""), 10) || 0,
      mainCategory: row[TRANSACTION_COL.mainCategory]?.trim() ?? "",
      subCategory: row[TRANSACTION_COL.subCategory]?.trim() ?? "",
      paymentMethod: row[TRANSACTION_COL.paymentMethod]?.trim() ?? "",
      user: row[TRANSACTION_COL.user]?.trim() ?? "",
      actualCard: row[TRANSACTION_COL.actualCard]?.trim() ?? "",
      rowIndex: idx + 25, // P25부터 시작
    }))
    .filter((t) => t.date || t.content || t.amount); // 빈 행 제외
}
