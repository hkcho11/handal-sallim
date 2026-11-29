export const dynamic = "force-dynamic";

import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import type { Transaction, SpaceSettings, SupportedYear } from "@/shared/types";

function todayYear(): SupportedYear {
  const y = new Date().getFullYear();
  return (y >= 2027 ? 2027 : 2026) as SupportedYear;
}

function won(n: number, sign = false) {
  const s = Math.abs(n).toLocaleString("ko-KR");
  if (!sign) return s + "원";
  if (n > 0) return "+" + s + "원";
  if (n < 0) return "−" + s + "원";
  return s + "원";
}

interface Summary {
  income: number;
  savings: number;
  expense: number;
  catMap: Map<string, number>;
}

function summarize(txs: Transaction[], settings: SpaceSettings): Summary {
  const incomeName = settings.incomeCategory?.name ?? "";
  const savingsName = settings.savingsCategory?.name ?? "";
  let income = 0, savings = 0, expense = 0;
  const catMap = new Map<string, number>();
  for (const t of txs) {
    if (t.mainCategory === incomeName) income += t.amount;
    else if (t.mainCategory === savingsName) savings += t.amount;
    else { expense += t.amount; catMap.set(t.mainCategory, (catMap.get(t.mainCategory) ?? 0) + t.amount); }
  }
  return { income, savings, expense, catMap };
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

  const cur = summarize(curTxs, settings);
  const prev = summarize(prevTxs, settings);
  const remaining = cur.income - cur.expense - cur.savings;
  const prevRemaining = prev.income - prev.expense - prev.savings;
  const remainingDiff = remaining - prevRemaining;
  const expenseDiff = cur.expense - prev.expense;

  const catRows = [...new Set([...cur.catMap.keys(), ...prev.catMap.keys()])]
    .map((name) => ({ name, cur: cur.catMap.get(name) ?? 0, prev: prev.catMap.get(name) ?? 0 }))
    .sort((a, b) => b.cur - a.cur);
  const maxCat = Math.max(...catRows.map((r) => r.cur), 1);

  return (
    <main style={{ padding: "16px 16px 24px" }}>
      {/* 헤더 */}
      <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 20 }}>
        {tabName} · {period}
      </p>

      {/* 히어로: 남은 돈 */}
      <div
        style={{
          background: "var(--color-point)",
          borderRadius: 16,
          padding: "24px 20px",
          marginBottom: 12,
          color: "#fff",
        }}
      >
        <p style={{ fontSize: 13, opacity: 0.85, marginBottom: 8 }}>이번 달 남은 돈</p>
        <p style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.5px", marginBottom: 10 }}>
          {won(remaining)}
        </p>
        <div style={{ display: "flex", gap: 16 }}>
          <span style={{ fontSize: 12, opacity: 0.75 }}>
            지출 {won(cur.expense)}
          </span>
          <span style={{ fontSize: 12, opacity: 0.75 }}>
            전달 대비{" "}
            <span style={{ fontWeight: 700, opacity: 1 }}>
              {expenseDiff === 0 ? "변동없음" : expenseDiff > 0 ? `+${won(expenseDiff)} 더 씀` : `${won(Math.abs(expenseDiff))} 덜 씀`}
            </span>
          </span>
        </div>
      </div>

      {/* 수입 / 저축 보조 카드 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 }}>
        {[
          { label: "수입", amount: cur.income, sub: prev.income ? won(cur.income - prev.income, true) + " vs 지난달" : null },
          { label: "저축", amount: cur.savings, sub: prev.savings ? won(cur.savings - prev.savings, true) + " vs 지난달" : null },
        ].map(({ label, amount, sub }) => (
          <div
            key={label}
            style={{
              background: "var(--color-card)",
              borderRadius: 14,
              padding: "16px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}
          >
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 6 }}>{label}</p>
            <p style={{ fontSize: 20, fontWeight: 700 }}>{won(amount)}</p>
            {sub && <p style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 4 }}>{sub}</p>}
          </div>
        ))}
      </div>

      {/* 카테고리별 지출 */}
      <div
        style={{
          background: "var(--color-card)",
          borderRadius: 16,
          padding: "20px 16px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}
      >
        <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 20 }}>카테고리별 지출</p>
        {catRows.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--color-text-secondary)", textAlign: "center", padding: "20px 0" }}>
            지출 내역이 없습니다
          </p>
        ) : (
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 20 }}>
            {catRows.map(({ name, cur: c, prev: p }) => {
              const pct = cur.expense > 0 ? Math.round((c / cur.expense) * 100) : 0;
              const diff = c - p;
              return (
                <li key={name}>
                  {/* 이름 + 금액 행 */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{name}</span>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 16, fontWeight: 700 }}>{won(c)}</span>
                      {p > 0 && (
                        <span
                          style={{
                            fontSize: 11,
                            marginLeft: 6,
                            color: diff > 0 ? "var(--color-danger)" : diff < 0 ? "var(--color-success)" : "var(--color-text-secondary)",
                            fontWeight: 600,
                          }}
                        >
                          {won(diff, true)}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* 이번달 바 */}
                  <div style={{ height: 8, background: "var(--color-bg)", borderRadius: 4, overflow: "hidden", marginBottom: 4 }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.round((c / maxCat) * 100)}%`,
                        background: "var(--color-point)",
                        borderRadius: 4,
                        transition: "width 0.3s",
                      }}
                    />
                  </div>
                  {/* 지난달 바 */}
                  {p > 0 && (
                    <div style={{ height: 4, background: "var(--color-bg)", borderRadius: 2, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.round((p / maxCat) * 100)}%`,
                          background: "var(--color-border)",
                          borderRadius: 2,
                        }}
                      />
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: "var(--color-text-secondary)" }}>이번달 {pct}%</span>
                    {p > 0 && <span style={{ fontSize: 10, color: "var(--color-border)" }}>지난달 {won(p)}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
