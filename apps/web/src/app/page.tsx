export const dynamic = "force-dynamic";

import { findMonthlyTab, getMonthlyTransactions } from "@/lib/sheets/monthlyRepo";
import type { SupportedYear } from "@/shared/types";

function todayYear(): SupportedYear {
  const y = new Date().getFullYear();
  return (y >= 2027 ? 2027 : 2026) as SupportedYear;
}

function formatAmount(n: number) {
  return n.toLocaleString("ko-KR") + "원";
}

export default async function HomePage() {
  const year = todayYear();
  const today = new Date();

  let tab;
  let transactions;
  try {
    tab = await findMonthlyTab(year, today);
    transactions = tab ? await getMonthlyTransactions(year, tab.tabName) : [];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return (
      <main style={{ padding: "24px 16px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>한달살림</h1>
        <p style={{ color: "var(--color-danger)", fontSize: 13 }}>
          시트 연결 오류: {msg}
        </p>
        <p style={{ marginTop: 8, color: "var(--color-text-secondary)", fontSize: 12 }}>
          .env.local에 GOOGLE_SERVICE_ACCOUNT_JSON 등 환경변수를 설정하세요.
        </p>
      </main>
    );
  }

  const period = tab
    ? `${tab.periodStart.getMonth() + 1}/${tab.periodStart.getDate()} ~ ${tab.periodEnd.getMonth() + 1}/${tab.periodEnd.getDate()}`
    : "탭 없음";

  const totalExpense = transactions
    .filter((t) => t.mainCategory !== "수입" && t.mainCategory !== "저축/투자")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <main style={{ padding: "16px" }}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>이번 달 내역</h1>
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginTop: 2 }}>
          {tab?.tabName ?? "—"} · {period}
        </p>
      </div>

      <div
        style={{
          background: "var(--color-card)",
          borderRadius: 12,
          padding: "16px",
          marginBottom: 16,
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>이번 달 지출 합계</p>
        <p style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{formatAmount(totalExpense)}</p>
      </div>

      {transactions.length === 0 ? (
        <p style={{ textAlign: "center", color: "var(--color-text-secondary)", marginTop: 48 }}>
          거래 내역이 없습니다
        </p>
      ) : (
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
          {[...transactions].reverse().map((t) => (
            <li
              key={`${t.rowIndex}-${t.date}`}
              style={{
                background: "var(--color-card)",
                borderRadius: 10,
                padding: "12px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              <div>
                <p style={{ fontWeight: 600, fontSize: 14 }}>{t.content}</p>
                <p style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>
                  {t.date} · {t.mainCategory}
                  {t.subCategory ? ` › ${t.subCategory}` : ""} · {t.user}
                </p>
              </div>
              <p style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap" }}>
                {formatAmount(t.amount)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
