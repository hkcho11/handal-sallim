export const dynamic = "force-dynamic";

import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import { isMonthStr, parseDateStr, todayStrKst, yearOfMonth } from "@/shared/date";
import type { Transaction } from "@/shared/types";
import { CalendarView } from "./CalendarView";

function mockTxs(month: string): Transaction[] {
  const row = (day: string, content: string, amount: number, mainCategory: string, user: string, i: number): Transaction => ({
    date: `${month}-${day}`, content, amount, mainCategory, subCategory: "", paymentMethod: "", user, actualCard: "", rowIndex: 25 + i,
  });
  return [
    row("01", "월급", 3200000, "수입", "현기", 0),
    row("01", "월세", 650000, "고정지출", "공용", 1),
    row("05", "적금", 500000, "저축/투자", "현기", 2),
    row("12", "점심", 12000, "식비", "현기", 3),
    row("12", "카페", 5500, "식비", "진아", 4),
    row("12", "택시", 15000, "교통", "현기", 5),
    row("28", "보험", 120000, "고정지출", "공용", 6),
  ];
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const { month: monthParam } = await searchParams;
  const today = todayStrKst();
  const requested = typeof monthParam === "string" ? monthParam : undefined;
  const month = isMonthStr(requested) ? requested : today.slice(0, 5);

  let txs: Transaction[] = [];
  let incomeName = "수입";
  let savingsName = "저축/투자";
  let hasSheet = true;

  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    txs = mockTxs(month);
  } else {
    try {
      const year = yearOfMonth(month);
      const [settings, tab] = await Promise.all([
        getSpaceSettings(year),
        findMonthlyTab(year, parseDateStr(`${month}-01`)),
      ]);
      incomeName = settings.incomeCategory?.name ?? "";
      savingsName = settings.savingsCategory?.name ?? "";
      hasSheet = !!tab;
      if (tab) txs = await getMonthlyTransactions(year, tab.tabName);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return <main style={{ padding: 16 }}><p style={{ color: "var(--color-danger)" }}>시트 연결 오류: {msg}</p></main>;
    }
  }

  return (
    <CalendarView
      month={month}
      today={today}
      hasSheet={hasSheet}
      incomeName={incomeName}
      // 저축은 캘린더에 표시하지 않는다
      txs={txs.filter((t) => !savingsName || t.mainCategory !== savingsName)}
    />
  );
}
