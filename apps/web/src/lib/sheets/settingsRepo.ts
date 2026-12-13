import "server-only";
import { getSheetsClient } from "./client";
import {
  getSheetId,
  SETTINGS_TAB,
  SETTINGS_RANGE,
  CATEGORY_ROW_TYPE,
} from "./config";
import type {
  SpaceSettings,
  MainCategory,
  PaymentMethod,
  PaymentMethodType,
  SupportedYear,
} from "@/shared/types";

function cellValue(values: string[][], row: number, col: number): string {
  return values[row]?.[col]?.trim() ?? "";
}

function parseYear(raw: string): number {
  const n = parseInt(raw, 10);
  if (isNaN(n)) return 2026;
  return n < 100 ? 2000 + n : n;
}

export async function getSpaceSettings(year: SupportedYear): Promise<SpaceSettings> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSheetId(year);

  const { data } = await sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: [
      `${SETTINGS_TAB}!${SETTINGS_RANGE.startYear}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.startMonth}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.monthStartDay}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.users}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.mainCategories}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.subCategories}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.paymentMethodNames}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.paymentMethodTypes}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.paymentMethodOwners}`,
      `${SETTINGS_TAB}!${SETTINGS_RANGE.creditTargets}`,
    ],
  });

  const vr = data.valueRanges ?? [];
  const get = (i: number): string[][] => (vr[i]?.values as string[][] | undefined) ?? [];

  const startYear = parseYear(get(0)[0]?.[0] ?? "");
  const startMonth = parseInt(get(1)[0]?.[0] ?? "1", 10) || 1;
  const monthStartDay = parseInt(get(2)[0]?.[0] ?? "1", 10) || 1;

  const users = (get(3)[0] ?? []).filter(Boolean);

  const mainCatRaw = get(4); // B10:B40 → 31행 단일 열
  const subCatRaw = get(5); // C10:S40 → 31행 × 최대 17열

  const categories: MainCategory[] = [];
  for (let i = 0; i < 31; i++) {
    const name = mainCatRaw[i]?.[0]?.trim() ?? "";
    if (!name) continue;
    const subs = (subCatRaw[i] ?? []).map((s) => s.trim()).filter(Boolean);
    categories.push({ name, rowIndex: i, subCategories: subs });
  }

  const pmNames = get(6);
  const pmTypes = get(7);
  const pmOwners = get(8);
  const pmCredits = get(9);

  const paymentMethods: PaymentMethod[] = [];
  for (let i = 0; i < 31; i++) {
    const name = pmNames[i]?.[0]?.trim() ?? "";
    if (!name) continue;
    const creditRaw = pmCredits[i]?.[0]?.trim() ?? "";
    const creditNum = creditRaw ? parseInt(creditRaw.replace(/,/g, ""), 10) : NaN;
    paymentMethods.push({
      name,
      type: (pmTypes[i]?.[0]?.trim() ?? "") as PaymentMethodType,
      owner: pmOwners[i]?.[0]?.trim() ?? "",
      creditTarget: isNaN(creditNum) ? null : creditNum,
    });
  }

  return {
    year,
    startYear,
    startMonth,
    monthStartDay,
    users,
    incomeCategory: categories[CATEGORY_ROW_TYPE.income] ?? null,
    savingsCategory: categories[CATEGORY_ROW_TYPE.savings] ?? null,
    fixedExpenseCategory: categories[CATEGORY_ROW_TYPE.fixedExpense] ?? null,
    variableExpenseCategories: categories.slice(CATEGORY_ROW_TYPE.variableStart),
    paymentMethods,
  };
}
