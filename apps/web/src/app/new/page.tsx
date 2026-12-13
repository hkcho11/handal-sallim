export const dynamic = "force-dynamic";

import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import type { SupportedYear, Transaction } from "@/shared/types";
import { EntryForm } from "./EntryForm";

function todayYear(): SupportedYear {
  const y = new Date().getFullYear();
  return (y >= 2027 ? 2027 : 2026) as SupportedYear;
}

function dateToStr(d: Date): string {
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

const MOCK_RECENT: Transaction[] = [
  { date: "26-11-29", content: "점심", amount: 12000, mainCategory: "식비", subCategory: "외식", paymentMethod: "신용카드", user: "현기", actualCard: "", rowIndex: 31 },
  { date: "26-11-29", content: "카페", amount: 5500, mainCategory: "식비", subCategory: "카페", paymentMethod: "카카오페이", user: "진아", actualCard: "", rowIndex: 30 },
  { date: "26-11-28", content: "마트", amount: 43000, mainCategory: "식비", subCategory: "식료품", paymentMethod: "체크카드", user: "현기", actualCard: "", rowIndex: 29 },
  { date: "26-11-27", content: "지하철", amount: 2800, mainCategory: "교통", subCategory: "대중교통", paymentMethod: "체크카드", user: "진아", actualCard: "", rowIndex: 28 },
  { date: "26-11-26", content: "생활용품", amount: 32000, mainCategory: "생활", subCategory: "", paymentMethod: "신용카드", user: "진아", actualCard: "", rowIndex: 27 },
];

export default async function NewEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ row?: string; from?: string }>;
}) {
  const { row, from } = await searchParams;
  const editRow = row ? parseInt(row, 10) : NaN;
  const year = todayYear();
  const today = new Date();

  let settings;
  let recentTxs: Transaction[] = [];
  let periodStart = dateToStr(today);
  let editing: { tx: Transaction; tabName: string } | undefined;

  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    settings = {
      year,
      startYear: 2026,
      startMonth: 1,
      monthStartDay: 1,
      users: ["현기", "진아"],
      incomeCategory: { name: "수입", rowIndex: 0, subCategories: ["월급", "부업"] },
      savingsCategory: { name: "저축/투자", rowIndex: 1, subCategories: ["적금", "주식"] },
      fixedExpenseCategory: { name: "고정지출", rowIndex: 2, subCategories: ["월세", "통신비", "보험"] },
      variableExpenseCategories: [
        { name: "식비", rowIndex: 3, subCategories: ["외식", "카페", "식료품"] },
        { name: "교통", rowIndex: 4, subCategories: ["대중교통", "택시", "주유"] },
        { name: "생활", rowIndex: 5, subCategories: ["생활용품", "의류"] },
      ],
      paymentMethods: [
        { name: "신용카드", type: "신용카드" as const, owner: "현기", creditTarget: null },
        { name: "체크카드", type: "체크카드" as const, owner: "진아", creditTarget: null },
        { name: "카카오페이", type: "간편결제" as const, owner: "현기", creditTarget: null },
      ],
    };
    periodStart = "26-11-01";
    // 목업: 최신순
    recentTxs = [...MOCK_RECENT].reverse();
    const mockTx = recentTxs.find((t) => t.rowIndex === editRow);
    if (mockTx) editing = { tx: mockTx, tabName: "26.11" };
  } else {
    try {
      const [settingsData, tab] = await Promise.all([
        getSpaceSettings(year),
        findMonthlyTab(year, today),
      ]);
      settings = settingsData;

      if (tab) {
        periodStart = dateToStr(tab.periodStart);
        const allTxs = await getMonthlyTransactions(year, tab.tabName);
        // 현재 정산 기간 내 거래만, 최신순
        recentTxs = allTxs
          .filter((t) => t.date >= periodStart)
          .reverse();
        const target = allTxs.find((t) => t.rowIndex === editRow);
        if (target) editing = { tx: target, tabName: tab.tabName };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return (
        <main style={{ padding: "24px 16px" }}>
          <p style={{ color: "var(--color-danger)", fontSize: 14 }}>시트 연결 오류: {msg}</p>
        </main>
      );
    }
  }

  // 기본 날짜 = 오늘 이전 날짜 중 가장 최근 내역의 날짜 (없으면 오늘).
  // 고정비 등으로 미래 날짜 행이 미리 채워져 있으므로 오늘 이후 날짜는 건너뛴다.
  const todayStr = dateToStr(today);
  const defaultDate = recentTxs
    .map((t) => t.date)
    .filter((d) => d <= todayStr)
    .reduce((max, d) => (d > max ? d : max), "") || todayStr;

  return (
    <main style={{ padding: "16px 16px 36px", maxWidth: 480, margin: "0 auto" }}>
      <EntryForm
        key={editing ? editing.tx.rowIndex : "new"}
        editing={editing}
        returnTo={from === "dashboard" ? "dashboard" : "form"}
        settings={settings}
        defaultDate={defaultDate}
        recentTxs={recentTxs}
        periodStart={periodStart}
      />
    </main>
  );
}
