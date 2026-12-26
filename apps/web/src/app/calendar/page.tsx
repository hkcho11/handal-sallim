export const dynamic = "force-dynamic";

import { cache } from "react";
import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import { isMonthStr, parseDateStr, shiftMonth, todayStrKst, yearOfMonth } from "@/shared/date";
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

interface MonthData {
  hasSheet: boolean;
  incomeName: string;
  users: string[];
  /** 저축은 캘린더에 표시하지 않으므로 뺀 내역 */
  txs: Transaction[];
}

// 이번 달과 지난달이 같은 연도 시트면 설정은 한 번만 읽는다
const loadSettings = cache(getSpaceSettings);

async function loadMonth(month: string): Promise<MonthData> {
  if (!isMonthStr(month)) return { hasSheet: false, incomeName: "", users: [], txs: [] };
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    return { hasSheet: true, incomeName: "수입", users: ["진아", "현기"], txs: mockTxs(month).filter((t) => t.mainCategory !== "저축/투자") };
  }
  const year = yearOfMonth(month);
  const [settings, tab] = await Promise.all([
    loadSettings(year),
    findMonthlyTab(year, parseDateStr(`${month}-01`)),
  ]);
  const savingsName = settings.savingsCategory?.name;
  const txs = tab ? await getMonthlyTransactions(year, tab.tabName) : [];
  return {
    hasSheet: !!tab,
    incomeName: settings.incomeCategory?.name ?? "",
    users: settings.users,
    txs: txs.filter((t) => t.date.startsWith(`${month}-`) && (!savingsName || t.mainCategory !== savingsName)),
  };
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

  let cur: MonthData;
  let prev: MonthData;
  try {
    [cur, prev] = await Promise.all([loadMonth(month), loadMonth(shiftMonth(month, -1))]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return <main style={{ padding: 16 }}><p style={{ color: "var(--color-danger)" }}>시트 연결 오류: {msg}</p></main>;
  }

  return (
    <CalendarView
      month={month}
      today={today}
      hasSheet={cur.hasSheet}
      incomeName={cur.incomeName}
      users={cur.users}
      txs={cur.txs}
      prev={prev.txs.length > 0 ? { incomeName: prev.incomeName, txs: prev.txs } : null}
    />
  );
}
