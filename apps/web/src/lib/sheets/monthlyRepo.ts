import "server-only";
import { getSheetsClient } from "./client";
import { getSheetId, MONTHLY_RANGE, TRANSACTION_COL } from "./config";
import type { MonthlyTab, Transaction, TransactionInput, SupportedYear } from "@/shared/types";

function parseSheetDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const s = raw.trim();

  // "2026. 11. 1" 또는 "2026.11.1" — 한국어 로케일 형식
  const dotMatch = s.match(/^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?$/);
  if (dotMatch) {
    return new Date(parseInt(dotMatch[1], 10), parseInt(dotMatch[2], 10) - 1, parseInt(dotMatch[3], 10));
  }

  // "yy-mm-dd" 또는 "yyyy-mm-dd" 형식
  const dashParts = s.split("-");
  if (dashParts.length === 3) {
    let year = parseInt(dashParts[0], 10);
    if (year < 100) year += 2000;
    return new Date(year, parseInt(dashParts[1], 10) - 1, parseInt(dashParts[2], 10));
  }

  return null;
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

// Q:R 병합 셀 고려: P=date, Q=content, R="" (병합), S=amount, T=main, U=sub, V=payment, W=user, X=actualCard
function toSheetRow(input: TransactionInput): string[] {
  return [
    input.date,
    input.content,
    "",
    String(input.amount),
    input.mainCategory,
    input.subCategory,
    input.paymentMethod,
    input.user,
    input.actualCard ?? "",
  ];
}

export class StaleRowError extends Error {
  constructor() {
    super("내역이 다른 곳에서 변경되었습니다. 새로고침 후 다시 시도하세요");
  }
}

// 행 번호만 믿고 덮어쓰면 다른 거래를 망가뜨릴 수 있어, 화면에서 본 값과 시트의 현재 값이 같은지 확인한다.
export async function assertRowMatches(
  year: SupportedYear,
  tabName: string,
  rowIndex: number,
  expected: Pick<TransactionInput, "date" | "content" | "amount">,
): Promise<void> {
  if (!Number.isInteger(rowIndex) || rowIndex < 25 || rowIndex > 999) throw new StaleRowError();
  const sheets = getSheetsClient();
  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId: getSheetId(year),
    range: `${tabName}!P${rowIndex}:X${rowIndex}`,
    valueRenderOption: "FORMATTED_VALUE",
  });
  const row = (data.values as string[][] | undefined)?.[0] ?? [];
  const amount = parseInt((row[TRANSACTION_COL.amount] ?? "0").replace(/,/g, ""), 10) || 0;
  if (
    (row[TRANSACTION_COL.date]?.trim() ?? "") !== expected.date ||
    (row[TRANSACTION_COL.content]?.trim() ?? "") !== expected.content ||
    amount !== expected.amount
  ) {
    throw new StaleRowError();
  }
}

export async function updateTransaction(
  year: SupportedYear,
  tabName: string,
  rowIndex: number,
  expected: Pick<TransactionInput, "date" | "content" | "amount">,
  input: TransactionInput,
): Promise<void> {
  await assertRowMatches(year, tabName, rowIndex, expected);
  await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: getSheetId(year),
    range: `${tabName}!P${rowIndex}:X${rowIndex}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [toSheetRow(input)] },
  });
}

// 행을 삭제하지 않고 내용만 비운다. 시트의 서식·병합·수식 범위가 밀리지 않고,
// 빈 행은 appendTransaction이 다시 채운다.
export async function deleteTransaction(
  year: SupportedYear,
  tabName: string,
  rowIndex: number,
  expected: Pick<TransactionInput, "date" | "content" | "amount">,
): Promise<void> {
  await assertRowMatches(year, tabName, rowIndex, expected);
  await getSheetsClient().spreadsheets.values.clear({
    spreadsheetId: getSheetId(year),
    range: `${tabName}!P${rowIndex}:X${rowIndex}`,
  });
}

// P25:P999에서 date 열이 빈 첫 번째 행에 거래를 추가한다.
export async function appendTransaction(
  year: SupportedYear,
  tabName: string,
  input: TransactionInput,
): Promise<number> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSheetId(year);

  // date 열(P)만 읽어 첫 번째 빈 행 위치 계산
  const { data: colData } = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${tabName}!P25:P999`,
    valueRenderOption: "FORMATTED_VALUE",
  });
  const dateCol = (colData.values as string[][] | undefined) ?? [];
  const firstEmpty = dateCol.findIndex((r) => !r[0]?.trim());
  const rowIndex = (firstEmpty === -1 ? dateCol.length : firstEmpty) + 25;

  const row = toSheetRow(input);

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tabName}!P${rowIndex}:X${rowIndex}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  });

  return rowIndex;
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
