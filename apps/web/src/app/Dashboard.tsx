"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Transaction, SpaceSettings } from "@/shared/types";

// 눈에 편한 muted 팔레트 — 채도를 낮추고 명도를 맞춤
const CAT_COLORS = [
  "#5C8EE8", // 청명한 파랑
  "#E0835C", // 테라코타
  "#3DAD8A", // 세이지 그린
  "#9875C8", // 라벤더
  "#D96882", // 로즈
  "#D99A28", // 황금 호박
  "#45A8C5", // 하늘색
  "#8A7A65", // 웜 타프
  "#6A8FA5", // 슬레이트 블루
];

function won(n: number, sign = false) {
  const s = Math.abs(n).toLocaleString("ko-KR");
  if (!sign) return s + "원";
  if (n > 0) return "+" + s + "원";
  if (n < 0) return "−" + s + "원";
  return s + "원";
}

function summarize(
  txs: Transaction[],
  incomeName: string,
  savingsName: string,
) {
  let income = 0, savings = 0, expense = 0;
  const catMap = new Map<string, number>();
  for (const t of txs) {
    if (t.mainCategory === incomeName) income += t.amount;
    else if (t.mainCategory === savingsName) savings += t.amount;
    else {
      expense += t.amount;
      catMap.set(t.mainCategory, (catMap.get(t.mainCategory) ?? 0) + t.amount);
    }
  }
  return { income, savings, expense, catMap };
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width={20} height={20} viewBox="0 0 20 20" fill="none"
      style={{ flexShrink: 0, transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "none" }}
    >
      <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// SVG 도넛 차트 — stroke-dasharray 방식
function DonutChart({
  segments,
  total,
}: {
  segments: { pct: number; color: string }[];
  total: number;
}) {
  const cx = 80, cy = 80, r = 58, sw = 22;
  const circ = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div style={{ position: "relative", width: 160, height: 160, flexShrink: 0 }}>
      <svg width={160} height={160} viewBox="0 0 160 160" style={{ display: "block" }}>
        {/* 배경 트랙 */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--color-bg)" strokeWidth={sw} />
        {/* 세그먼트 */}
        {segments.map((seg, i) => {
          const len = (seg.pct / 100) * circ;
          const offset = circ - acc;
          acc += len;
          return (
            <circle
              key={i}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={sw}
              strokeDasharray={`${len.toFixed(2)} ${(circ - len).toFixed(2)}`}
              strokeDashoffset={offset.toFixed(2)}
              style={{ transform: "rotate(-90deg)", transformOrigin: "80px 80px" }}
            />
          );
        })}
      </svg>
      {/* 중앙 텍스트 */}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)", textAlign: "center", pointerEvents: "none",
      }}>
        <p style={{ fontSize: 10, color: "var(--color-text-secondary)", marginBottom: 2 }}>총 지출</p>
        <p style={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>{won(total)}</p>
      </div>
    </div>
  );
}

export interface DashboardProps {
  curTxs: Transaction[];
  prevTxs: Transaction[];
  settings: SpaceSettings;
  tabName: string;
  period: string;
}

export function Dashboard({ curTxs, prevTxs, settings, tabName, period }: DashboardProps) {
  const incomeName = settings.incomeCategory?.name ?? "";
  const savingsName = settings.savingsCategory?.name ?? "";
  const users = settings.users.filter((u) => u !== "공용");

  const [view, setView] = useState("전체");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const filteredCur = useMemo(
    () => (view === "전체" ? curTxs : curTxs.filter((t) => t.user === view || t.user === "공용")),
    [curTxs, view],
  );
  const filteredPrev = useMemo(
    () => (view === "전체" ? prevTxs : prevTxs.filter((t) => t.user === view || t.user === "공용")),
    [prevTxs, view],
  );

  const cur = useMemo(() => summarize(filteredCur, incomeName, savingsName), [filteredCur, incomeName, savingsName]);
  const prev = useMemo(() => summarize(filteredPrev, incomeName, savingsName), [filteredPrev, incomeName, savingsName]);

  const expenseDiff = cur.expense - prev.expense;

  // 카테고리 — 이번달 금액 내림차순, 색상 고정
  const catRows = useMemo(() => {
    const curKeys = [...cur.catMap.entries()].sort((a, b) => b[1] - a[1]);
    const prevOnly = [...prev.catMap.keys()].filter((k) => !cur.catMap.has(k));
    return [
      ...curKeys.map(([name, amount], i) => ({
        name, amount, prev: prev.catMap.get(name) ?? 0,
        color: CAT_COLORS[i % CAT_COLORS.length],
        pct: cur.expense > 0 ? (amount / cur.expense) * 100 : 0,
      })),
      ...prevOnly.map((name, i) => ({
        name, amount: 0, prev: prev.catMap.get(name) ?? 0,
        color: CAT_COLORS[(curKeys.length + i) % CAT_COLORS.length],
        pct: 0,
      })),
    ];
  }, [cur, prev]);

  const tabBtn = (label: string): React.CSSProperties => ({
    flex: 1,
    padding: "10px 0",
    fontSize: 15,
    fontWeight: view === label ? 700 : 400,
    color: view === label ? "var(--color-point)" : "var(--color-text-secondary)",
    background: view === label ? "#fff" : "transparent",
    borderRadius: 20,
    cursor: "pointer",
    border: "none",
    boxShadow: view === label ? "0 1px 6px rgba(0,0,0,0.08)" : "none",
    transition: "all 0.15s",
  });

  return (
    <main style={{ padding: "20px 16px 36px", maxWidth: 480, margin: "0 auto" }}>
      {/* 헤더 */}
      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 16 }}>
        {tabName} · {period}
      </p>

      {/* 사용자 탭 */}
      <div style={{
        display: "flex", gap: 4,
        background: "var(--color-border)",
        borderRadius: 24, padding: 4,
        marginBottom: 20,
      }}>
        {["전체", ...users].map((u) => (
          <button key={u} style={tabBtn(u)} onClick={() => setView(u)}>{u}</button>
        ))}
      </div>

      {/* 히어로 카드 */}
      <div style={{
        background: "linear-gradient(135deg, #4592f8 0%, #2d6fd4 100%)",
        borderRadius: 22, padding: "28px 22px",
        marginBottom: 14, color: "#fff",
      }}>
        <p style={{ fontSize: 14, opacity: 0.85, marginBottom: 10, fontWeight: 500 }}>
          {view === "전체" ? "이번 달 지출" : `${view}의 이번 달 지출`}
        </p>
        <p style={{ fontSize: 36, fontWeight: 800, letterSpacing: "-1.5px", marginBottom: 12 }}>
          {won(cur.expense)}
        </p>
        <p style={{ fontSize: 13, opacity: 0.8 }}>
          {expenseDiff === 0
            ? "지난달과 동일"
            : expenseDiff > 0
            ? `지난달보다 ${won(expenseDiff)} 더 씀`
            : `지난달보다 ${won(Math.abs(expenseDiff))} 덜 씀`}
        </p>
      </div>

      {/* 수입 / 저축 (전체 탭만) */}
      {view === "전체" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[{ label: "수입", amount: cur.income }, { label: "저축", amount: cur.savings }].map(({ label, amount }) => (
            <div key={label} style={{
              background: "var(--color-card)", borderRadius: 16,
              padding: "18px 18px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
            }}>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 6 }}>{label}</p>
              <p style={{ fontSize: 20, fontWeight: 700 }}>{won(amount)}</p>
            </div>
          ))}
        </div>
      )}

      {/* 도넛 차트 + 카테고리 목록 */}
      <div style={{
        background: "var(--color-card)", borderRadius: 22,
        padding: "22px 18px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
      }}>
        <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 22 }}>카테고리별 지출</p>

        {catRows.filter((r) => r.amount > 0).length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--color-text-secondary)", padding: "36px 0" }}>지출 내역 없음</p>
        ) : (
          <>
            {/* 도넛 차트 */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}>
              <DonutChart
                segments={catRows.filter((r) => r.pct > 0).map((r) => ({ pct: r.pct, color: r.color }))}
                total={cur.expense}
              />
            </div>

            {/* 카테고리 목록 */}
            <ul style={{ listStyle: "none" }}>
              {catRows.map(({ name, amount, prev: p, color, pct }, i) => {
                const diff = amount - p;
                const isLast = i === catRows.length - 1;
                const isOpen = expandedCat === name;
                const catTxs = filteredCur.filter(
                  (t) => t.mainCategory === name && t.mainCategory !== incomeName && t.mainCategory !== savingsName,
                );
                return (
                  <li
                    key={name}
                    style={{ borderBottom: isLast && !isOpen ? "none" : "1px solid var(--color-border)" }}
                  >
                    {/* 카테고리 행 — 클릭으로 토글 */}
                    <button
                      onClick={() => setExpandedCat(isOpen ? null : name)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12,
                        width: "100%", padding: "16px 0",
                        background: "none", border: "none", cursor: "pointer", textAlign: "left",
                      }}
                    >
                      <div style={{ width: 4, height: 38, borderRadius: 2, background: color, flexShrink: 0 }} />
                      <span style={{ fontSize: 15, flex: 1, color: "var(--color-text)", fontWeight: 500 }}>{name}</span>
                      <div style={{ textAlign: "right", marginRight: 4 }}>
                        <p style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text)" }}>{won(amount)}</p>
                        <p style={{ fontSize: 13, marginTop: 3 }}>
                          <span style={{ color: "var(--color-text-secondary)" }}>{Math.round(pct)}%</span>
                          {p > 0 && (
                            <span style={{
                              marginLeft: 6, fontWeight: 600,
                              color: diff > 0 ? "var(--color-danger)" : diff < 0 ? "var(--color-success)" : "var(--color-text-secondary)",
                            }}>
                              {won(diff, true)}
                            </span>
                          )}
                        </p>
                      </div>
                        {/* 화살표 */}
                      <span style={{ color: "var(--color-text-secondary)" }}>
                        <ChevronIcon open={isOpen} />
                      </span>
                    </button>

                    {/* 세부 거래 목록 */}
                    {isOpen && (
                      <ul style={{
                        listStyle: "none",
                        margin: "0 0 14px",
                        background: "var(--color-bg)",
                        borderRadius: 14,
                        overflow: "hidden",
                      }}>
                        {catTxs.length === 0 ? (
                          <li style={{ padding: "16px 18px", fontSize: 14, color: "var(--color-text-secondary)" }}>내역 없음</li>
                        ) : (
                          catTxs.map((t, ti) => (
                            <li
                              key={t.rowIndex}
                              style={{
                                borderBottom: ti < catTxs.length - 1 ? "1px solid var(--color-border)" : "none",
                              }}
                            >
                              <Link
                                href={`/new?row=${t.rowIndex}&from=dashboard`}
                                style={{
                                  display: "flex", alignItems: "center", gap: 14,
                                  padding: "14px 18px", color: "inherit", textDecoration: "none",
                                }}
                              >
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: 15, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.content || "—"}</p>
                                <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 4, display: "flex", gap: 6, flexWrap: "wrap" }}>
                                  <span>{t.date}</span>
                                  {t.user && <span>· {t.user}</span>}
                                  {t.subCategory && <span>· {t.subCategory}</span>}
                                </p>
                              </div>
                              <span style={{ fontSize: 16, fontWeight: 700, flexShrink: 0 }}>{won(t.amount)}</span>
                              </Link>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
