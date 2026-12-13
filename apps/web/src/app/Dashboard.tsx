"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Transaction, SpaceSettings } from "@/shared/types";
import { categoryEmoji } from "@/shared/categoryEmoji";

// 따뜻한 파스텔 톤. 이웃한 색끼리는 색상이 멀리 떨어지도록 배열
const CAT_COLORS = [
  "#F4A98B", // 피치
  "#A8C8E8", // 파우더 블루
  "#F2C879", // 버터
  "#C9A8E0", // 라일락
  "#9FCFA4", // 세이지
  "#F0A0A8", // 로즈
  "#8FCFC0", // 민트
  "#F6B97A", // 살구
  "#B5B3E6", // 페리윙클
  "#D4C48A", // 카키
  "#E8B4C8", // 핑크
  "#E0A98F", // 클레이
];

function won(n: number, sign = false) {
  const s = Math.abs(n).toLocaleString("ko-KR");
  if (!sign) return s + "원";
  if (n > 0) return "+" + s + "원";
  if (n < 0) return "−" + s + "원";
  return s + "원";
}

const UNCATEGORIZED = "기타";

interface Summary {
  income: number;
  savings: number;
  expense: number;
  fixed: Map<string, number>; // 고정지출: 소분류별
  variable: Map<string, number>; // 그 외 지출: 대분류별
  fixedTotal: number;
  variableTotal: number;
}

function summarize(
  txs: Transaction[],
  incomeName: string,
  savingsName: string,
  fixedName: string,
): Summary {
  const r: Summary = {
    income: 0, savings: 0, expense: 0,
    fixed: new Map(), variable: new Map(), fixedTotal: 0, variableTotal: 0,
  };
  for (const t of txs) {
    if (t.mainCategory === incomeName) r.income += t.amount;
    else if (t.mainCategory === savingsName) r.savings += t.amount;
    else {
      r.expense += t.amount;
      if (fixedName && t.mainCategory === fixedName) {
        const key = t.subCategory || UNCATEGORIZED;
        r.fixed.set(key, (r.fixed.get(key) ?? 0) + t.amount);
        r.fixedTotal += t.amount;
      } else {
        r.variable.set(t.mainCategory, (r.variable.get(t.mainCategory) ?? 0) + t.amount);
        r.variableTotal += t.amount;
      }
    }
  }
  return r;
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

// 금액 내림차순. 지난달에만 있던 분류는 이번 달 0원으로 뒤에 붙인다.
function buildRows(
  curMap: Map<string, number>,
  prevMap: Map<string, number>,
  total: number,
  colorOf: (name: string) => string,
): BarRow[] {
  const names = [...new Set([...curMap.keys(), ...prevMap.keys()])];
  return names
    .map((name) => {
      const amount = curMap.get(name) ?? 0;
      return { name, amount, prev: prevMap.get(name) ?? 0, pct: total > 0 ? (amount / total) * 100 : 0, color: colorOf(name) };
    })
    .sort((a, b) => b.amount - a.amount || b.prev - a.prev);
}

type SectionKind = "fixed" | "variable";

interface BarRow {
  name: string;
  amount: number;
  prev: number;
  pct: number;
  color: string;
}

const OTHERS = "__others__";
const SHOW_MAX = 5; // 한 섹션에 막대로 보여줄 최대 항목 수
const SHOW_COVER = 80; // 누적 비율이 이 값(%)에 닿을 때까지 보여준다

function pickTop(rows: BarRow[]): { top: BarRow[]; rest: BarRow[] } {
  const top: BarRow[] = [];
  let acc = 0;
  for (const r of rows) {
    if (r.amount <= 0 || top.length >= SHOW_MAX || acc >= SHOW_COVER) break;
    top.push(r);
    acc += r.pct;
  }
  const rest = rows.filter((r) => !top.includes(r));
  // 남는 게 하나뿐이면 "그 외 1개"로 접지 않고 그대로 보여준다
  if (rest.length === 1 && rest[0].amount > 0) return { top: [...top, rest[0]], rest: [] };
  return { top, rest };
}

function DiffText({ diff, prev }: { diff: number; prev: number }) {
  if (prev <= 0) return null;
  return (
    <span style={{
      fontWeight: 600,
      color: diff > 0 ? "var(--color-danger)" : diff < 0 ? "var(--color-success)" : "var(--color-text-secondary)",
    }}>
      지난달 대비 {won(diff, true)}
    </span>
  );
}

// 분류 하나 = 한 줄: 이름 · 가로 막대(섹션 최대값 기준) · 비율. 누르면 금액과 상세 내역이 펼쳐진다.
function BarSection({
  title, total, rows, expanded, onToggle, txsFor, accent,
}: {
  title: string;
  total: number;
  rows: BarRow[];
  expanded: Set<string>;
  onToggle: (name: string) => void;
  txsFor: (name: string) => Transaction[];
  accent: string;
}) {
  const { top, rest } = pickTop(rows);
  const max = Math.max(1, ...top.map((r) => r.amount));
  const restAmount = rest.reduce((s, r) => s + r.amount, 0);
  const restPct = total > 0 ? (restAmount / total) * 100 : 0;
  const restShown = rest.filter((r) => r.amount > 0);

  const lineStyle: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "5px 0", textAlign: "left",
  };

  return (
    <section style={{
      background: "var(--color-card)", borderRadius: 20,
      padding: "16px 16px 6px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)", marginBottom: 12,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: accent }}>{title}</h2>
        <span style={{ fontSize: 17, fontWeight: 800 }}>{won(total)}</span>
      </div>

      {top.length === 0 ? (
        <p style={{ textAlign: "center", color: "var(--color-text-secondary)", padding: "22px 0" }}>지출 내역 없음</p>
      ) : (
        <ul style={{ listStyle: "none" }}>
          {top.map((r) => {
            const isOpen = expanded.has(r.name);
            const txs = isOpen ? txsFor(r.name) : [];
            return (
              <li key={r.name}>
                <button onClick={() => onToggle(r.name)} aria-expanded={isOpen} style={lineStyle}>
                  <span style={{ width: 96, flexShrink: 0, display: "flex", alignItems: "center", gap: 5, fontSize: 13, fontWeight: 500, lineHeight: 1.25, color: "var(--color-text)" }}>
                    <span aria-hidden style={{ fontSize: 15, flexShrink: 0 }}>{categoryEmoji(r.name)}</span>
                    <span style={{ wordBreak: "keep-all" }}>{r.name}</span>
                  </span>
                  <div style={{ flex: 1, minWidth: 0, height: 16, background: "var(--color-bg)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: `${Math.max(3, (r.amount / max) * 100)}%`, height: "100%", background: r.color, borderRadius: 4, transition: "width 0.3s" }} />
                  </div>
                  <span style={{ width: 38, flexShrink: 0, textAlign: "right", fontSize: 13, fontWeight: 700 }}>
                    {Math.round(r.pct)}%
                  </span>
                  <span style={{ color: "var(--color-text-secondary)", marginRight: -4 }}><ChevronIcon open={isOpen} /></span>
                </button>

                {isOpen && (
                  <div style={{ margin: "0 0 10px", background: "var(--color-bg)", borderRadius: 14, overflow: "hidden" }}>
                    <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, borderBottom: "1px solid var(--color-border)" }}>
                      <span style={{ fontSize: 16, fontWeight: 800 }}>{won(r.amount)}</span>
                      <span style={{ fontSize: 12 }}><DiffText diff={r.amount - r.prev} prev={r.prev} /></span>
                    </div>
                    <ul style={{ listStyle: "none" }}>
                      {txs.length === 0 ? (
                        <li style={{ padding: "14px 16px", fontSize: 14, color: "var(--color-text-secondary)" }}>내역 없음</li>
                      ) : (
                        txs.map((t, ti) => (
                          <li key={t.rowIndex} style={{ borderBottom: ti < txs.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                            <Link
                              href={`/new?row=${t.rowIndex}&from=dashboard`}
                              style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", color: "inherit", textDecoration: "none" }}
                            >
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: 14, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.content || "—"}</p>
                                <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginTop: 3, display: "flex", gap: 6, flexWrap: "wrap" }}>
                                  <span>{t.date}</span>
                                  {t.user && <span>· {t.user}</span>}
                                  {t.mainCategory && <span>· {t.mainCategory}</span>}
                                  {t.subCategory && <span>· {t.subCategory}</span>}
                                </p>
                              </div>
                              <span style={{ fontSize: 15, fontWeight: 700, flexShrink: 0 }}>{won(t.amount)}</span>
                            </Link>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}

          {restShown.length > 0 && (
            <li>
              <button onClick={() => onToggle(OTHERS)} aria-expanded={expanded.has(OTHERS)} style={lineStyle}>
                <span style={{ flex: 1, fontSize: 13, color: "var(--color-text-secondary)" }}>
                  그 외 {restShown.length}개 · {Math.round(restPct)}%
                </span>
                <span style={{ color: "var(--color-text-secondary)", marginRight: -4 }}><ChevronIcon open={expanded.has(OTHERS)} /></span>
              </button>
              {expanded.has(OTHERS) && (
                <ul style={{ listStyle: "none", margin: "0 0 10px", background: "var(--color-bg)", borderRadius: 14, overflow: "hidden" }}>
                  {restShown.map((r, ri) => (
                    <li key={r.name} style={{
                      display: "flex", alignItems: "center", gap: 10, padding: "11px 16px",
                      borderBottom: ri < restShown.length - 1 ? "1px solid var(--color-border)" : "none",
                    }}>
                      <span aria-hidden style={{ fontSize: 15 }}>{categoryEmoji(r.name)}</span>
                      <span style={{ flex: 1, fontSize: 14 }}>{r.name}</span>
                      <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{Math.round(r.pct)}%</span>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>{won(r.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )}
        </ul>
      )}
    </section>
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
  const fixedName = settings.fixedExpenseCategory?.name ?? "";
  const users = settings.users.filter((u) => u !== "공용");

  const [view, setView] = useState("전체");
  // 고정지출·변동지출 섹션의 항목을 동시에 여러 개 펼칠 수 있다
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  function toggle(kind: SectionKind, name: string) {
    const key = `${kind}:${name}`;
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const filteredCur = useMemo(
    () => (view === "전체" ? curTxs : curTxs.filter((t) => t.user === view || t.user === "공용")),
    [curTxs, view],
  );
  const filteredPrev = useMemo(
    () => (view === "전체" ? prevTxs : prevTxs.filter((t) => t.user === view || t.user === "공용")),
    [prevTxs, view],
  );

  const cur = useMemo(() => summarize(filteredCur, incomeName, savingsName, fixedName), [filteredCur, incomeName, savingsName, fixedName]);
  const prev = useMemo(() => summarize(filteredPrev, incomeName, savingsName, fixedName), [filteredPrev, incomeName, savingsName, fixedName]);

  const expenseDiff = cur.expense - prev.expense;

  // 분류별 색은 설정 시트의 분류 순서로 고정(월·순위가 바뀌어도 같은 분류는 같은 색)
  const colorOf = useMemo(() => {
    const order = [
      ...(settings.fixedExpenseCategory?.subCategories ?? []),
      ...settings.variableExpenseCategories.map((c) => c.name),
    ];
    return (name: string) => {
      const i = order.indexOf(name);
      if (i !== -1) return CAT_COLORS[i % CAT_COLORS.length];
      // 설정에 없는 분류(예: 기타)는 이름으로 색을 정한다
      let h = 0;
      for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      return CAT_COLORS[h % CAT_COLORS.length];
    };
  }, [settings]);

  const fixedRows = useMemo(() => buildRows(cur.fixed, prev.fixed, cur.fixedTotal, colorOf), [cur, prev, colorOf]);
  const variableRows = useMemo(() => buildRows(cur.variable, prev.variable, cur.variableTotal, colorOf), [cur, prev, colorOf]);

  const isExpense = (t: Transaction) => t.mainCategory !== incomeName && t.mainCategory !== savingsName;
  const fixedTxs = (name: string) =>
    filteredCur.filter((t) => isExpense(t) && t.mainCategory === fixedName && (t.subCategory || UNCATEGORIZED) === name);
  const variableTxs = (name: string) =>
    filteredCur.filter((t) => isExpense(t) && t.mainCategory !== fixedName && t.mainCategory === name);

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

      {/* 고정지출: 소분류별 */}
      <BarSection
        title="고정지출"
        accent="var(--color-point)"
        total={cur.fixedTotal}
        rows={fixedRows}
        expanded={new Set([...expanded].filter((k) => k.startsWith("fixed:")).map((k) => k.slice(6)))}
        onToggle={(n) => toggle("fixed", n)}
        txsFor={fixedTxs}
      />

      {/* 변동지출: 대분류별 */}
      <BarSection
        title="변동지출"
        accent="#E0835C"
        total={cur.variableTotal}
        rows={variableRows}
        expanded={new Set([...expanded].filter((k) => k.startsWith("variable:")).map((k) => k.slice(9)))}
        onToggle={(n) => toggle("variable", n)}
        txsFor={variableTxs}
      />
    </main>
  );
}
