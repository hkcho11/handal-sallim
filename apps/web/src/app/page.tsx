export const dynamic = "force-dynamic";

import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import type { Transaction, SpaceSettings, SupportedYear } from "@/shared/types";
import { Dashboard } from "./Dashboard";

function todayYear(): SupportedYear {
  const y = new Date().getFullYear();
  return (y >= 2027 ? 2027 : 2026) as SupportedYear;
}

function mockData() {
  const settings: SpaceSettings = {
    year: 2026, startYear: 2026, startMonth: 1, monthStartDay: 1,
    users: ["현기", "진아"],
    incomeCategory: { name: "수입", rowIndex: 0, subCategories: [] },
    savingsCategory: { name: "저축/투자", rowIndex: 1, subCategories: [] },
    fixedExpenseCategory: { name: "고정지출", rowIndex: 2, subCategories: [] },
    variableExpenseCategories: [
      { name: "식비", rowIndex: 3, subCategories: [] },
      { name: "교통", rowIndex: 4, subCategories: [] },
      { name: "생활", rowIndex: 5, subCategories: [] },
      { name: "문화/여가", rowIndex: 6, subCategories: [] },
    ],
    paymentMethods: [],
  };
  const cur: Transaction[] = [
    { date: "26-11-29", content: "점심", amount: 12000, mainCategory: "식비", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 25 },
    { date: "26-11-28", content: "카페", amount: 5500, mainCategory: "식비", subCategory: "", paymentMethod: "", user: "진아", actualCard: "", rowIndex: 26 },
    { date: "26-11-27", content: "마트", amount: 43000, mainCategory: "식비", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 27 },
    { date: "26-11-26", content: "지하철", amount: 2800, mainCategory: "교통", subCategory: "", paymentMethod: "", user: "진아", actualCard: "", rowIndex: 28 },
    { date: "26-11-25", content: "택시", amount: 15000, mainCategory: "교통", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 29 },
    { date: "26-11-24", content: "생활용품", amount: 32000, mainCategory: "생활", subCategory: "", paymentMethod: "", user: "진아", actualCard: "", rowIndex: 30 },
    { date: "26-11-23", content: "영화", amount: 28000, mainCategory: "문화/여가", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 31 },
    { date: "26-11-01", content: "월급", amount: 3200000, mainCategory: "수입", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 32 },
    { date: "26-11-05", content: "적금", amount: 500000, mainCategory: "저축/투자", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 33 },
  ];
  const prev: Transaction[] = [
    { date: "26-10-20", content: "점심", amount: 10000, mainCategory: "식비", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 25 },
    { date: "26-10-18", content: "마트", amount: 55000, mainCategory: "식비", subCategory: "", paymentMethod: "", user: "진아", actualCard: "", rowIndex: 26 },
    { date: "26-10-15", content: "택시", amount: 8000, mainCategory: "교통", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 27 },
    { date: "26-10-10", content: "의류", amount: 65000, mainCategory: "생활", subCategory: "", paymentMethod: "", user: "진아", actualCard: "", rowIndex: 28 },
    { date: "26-10-05", content: "콘서트", amount: 60000, mainCategory: "문화/여가", subCategory: "", paymentMethod: "", user: "현기", actualCard: "", rowIndex: 29 },
  ];
  return { settings, cur, prev, tabName: "26.11", period: "11/1 ~ 11/30" };
}

export default async function HomePage() {
  const year = todayYear();
  const today = new Date();

  let settings: SpaceSettings;
  let curTxs: Transaction[];
  let prevTxs: Transaction[];
  let tabName: string;
  let period: string;

  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const m = mockData();
    ({ settings, cur: curTxs, prev: prevTxs, tabName, period } = m);
  } else {
    try {
      settings = await getSpaceSettings(year);
      const tab = await findMonthlyTab(year, today);
      if (!tab) return <main style={{ padding: 16 }}><p>이번 달 탭을 찾을 수 없습니다</p></main>;
      tabName = tab.tabName;
      period = `${tab.periodStart.getMonth() + 1}/${tab.periodStart.getDate()} ~ ${tab.periodEnd.getMonth() + 1}/${tab.periodEnd.getDate()}`;
      const prevDate = new Date(tab.periodStart);
      prevDate.setDate(prevDate.getDate() - 1);
      const prevTab = await findMonthlyTab(year, prevDate);
      [curTxs, prevTxs] = await Promise.all([
        getMonthlyTransactions(year, tab.tabName),
        prevTab ? getMonthlyTransactions(year, prevTab.tabName) : Promise.resolve([]),
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return <main style={{ padding: 16 }}><p style={{ color: "var(--color-danger)" }}>시트 연결 오류: {msg}</p></main>;
    }
  }

  return (
    <Dashboard
      curTxs={curTxs}
      prevTxs={prevTxs}
      settings={settings}
      tabName={tabName}
      period={period}
    />
  );
}
