import type { SupportedYear } from "@/shared/types";

export function getSheetId(year: SupportedYear): string {
  const id = year === 2026 ? process.env.SHEET_ID_2026 : process.env.SHEET_ID_2027;
  if (!id) throw new Error(`SHEET_ID_${year} 환경변수가 설정되지 않았습니다`);
  return id;
}

export const SETTINGS_TAB = "가계부 설정 ⚙️";
export const FIXED_COSTS_TAB = "고정비 💸";

// PRD 4-1. 설정 탭 위치
export const SETTINGS_RANGE = {
  startYear: "F3",
  startMonth: "I3",
  monthStartDay: "L3",
  users: "C7:S7",
  mainCategories: "B10:B40",
  subCategories: "C10:S40",
  paymentMethodNames: "U10:U40",
  paymentMethodTypes: "V10:V40",
  paymentMethodOwners: "W10:W40",
  creditTargets: "X10:X40",
} as const;

// PRD 4-2. 월별 탭 위치
export const MONTHLY_RANGE = {
  periodStart: "Z14",
  periodEnd: "Z15",
  transactions: "P25:X999",
  paymentSummaryStart: "B141:H171",
} as const;

// PRD 4-3. 고정비 탭 위치
export const FIXED_COSTS_RANGE = {
  rows: "C5:K45",
} as const;

// 거래 행(P25:X999) 내 열 오프셋
export const TRANSACTION_COL = {
  date: 0,          // P: yy-mm-dd
  content: 1,       // Q (Q:R 병합)
  amount: 3,        // S
  mainCategory: 4,  // T
  subCategory: 5,   // U
  paymentMethod: 6, // V
  user: 7,          // W
  actualCard: 8,    // X (간편결제일 때만)
} as const;

// PRD 3-3. 대분류 행 인덱스 기준 (설정 탭 10행이 배열 0번)
export const CATEGORY_ROW_TYPE = {
  income: 0,          // 10행: 수입
  savings: 1,         // 11행: 저축/투자
  fixedExpense: 2,    // 12행: 고정지출
  variableStart: 3,   // 13행~: 비고정지출
} as const;
