"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { categoryEmoji } from "@/shared/categoryEmoji";
import { formatDateStr, isMonthStr, parseDateStr, shiftMonth, WEEKDAYS } from "@/shared/date";
import { manwon, signed, won } from "@/shared/format";
import type { Transaction } from "@/shared/types";
import { BottomSheet } from "../BottomSheet";
import { MonthGrid, weekdayColor } from "../MonthGrid";
import FormLoading from "../new/loading";
import { Skeleton } from "../Skeleton";
import { TransactionRow } from "../TransactionRow";
import { ALL_USERS, filterByUser, UserTabs } from "../UserTabs";

const INCOME_COLOR = "var(--color-income)";
const EXPENSE_COLOR = "var(--color-expense)";

interface PrevMonth {
  income: number;
  expense: number;
  /** 지난달 1일부터 오늘과 같은 날짜까지의 지출 */
  expenseToDate: number;
}

interface DayTotal {
  income: number;
  expense: number;
  txs: Transaction[];
}

interface CategoryGroup {
  name: string;
  sign: 1 | -1;
  total: number;
  txs: Transaction[];
}

function summarizePrev(txs: Transaction[], incomeName: string, todayDay: string): PrevMonth {
  const r: PrevMonth = { income: 0, expense: 0, expenseToDate: 0 };
  for (const t of txs) {
    if (t.mainCategory === incomeName) r.income += t.amount;
    else {
      r.expense += t.amount;
      if (t.date.slice(6) <= todayDay) r.expenseToDate += t.amount;
    }
  }
  return r;
}

// 내역을 수정하고 돌아와도 보던 사용자 탭을 유지한다 (새로고침하면 합계로 돌아간다)
let lastView = ALL_USERS;

// 수입을 먼저, 지출은 금액이 큰 대분류부터
function groupByCategory(txs: Transaction[], incomeName: string): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();
  for (const t of txs) {
    const name = t.mainCategory || "기타";
    const g = groups.get(name) ?? { name, sign: t.mainCategory === incomeName ? 1 : -1, total: 0, txs: [] };
    g.total += t.amount;
    g.txs.push(t);
    groups.set(name, g);
  }
  return [...groups.values()].sort((a, b) => b.sign - a.sign || b.total - a.total);
}

// 칸 너비(휴대폰에서 약 48px)를 넘지 않게 자릿수에 따라 글씨를 줄인다
function amountFontSize(text: string): number {
  if (text.length <= 7) return 11;
  if (text.length <= 9) return 10;
  return text.length <= 10 ? 9 : 8;
}

// 지난달 비교 한 문장. 이번 달은 오늘까지만, 지난 달은 한 달 전체를 비교한다.
function Headline({ who, month, today, expense, expenseToDate, prev }: {
  /** 개인 탭이면 "진아의 " 처럼 앞에 붙일 말 */
  who: string;
  month: string;
  today: string;
  expense: number;
  expenseToDate: number;
  prev: PrevMonth | null;
}) {
  const thisMonth = today.slice(0, 5);
  const monthNum = (m: string) => Number(m.slice(3));
  const isCurrent = month === thisMonth;
  const caption = isCurrent
    ? `${who}${monthNum(month)}월 1일 ~ ${Number(today.slice(6))}일 지출`
    : `${who}${monthNum(month)}월 전체 지출`;

  let text: React.ReactNode;
  if (month > thisMonth) {
    text = expense > 0 ? <>예정된 지출이 {manwon(expense)} 있어요</> : "아직 등록된 지출이 없어요";
  } else if (!prev) {
    text = <>{manwon(isCurrent ? expenseToDate : expense)} 썼어요</>;
  } else {
    const diff = isCurrent ? expenseToDate - prev.expenseToDate : expense - prev.expense;
    const base = isCurrent ? "지난달 이맘때" : `${monthNum(shiftMonth(month, -1))}월`;
    text = diff === 0 ? `${base}와 똑같이 썼어요` : (
      <>
        {base}보다{" "}
        <span style={{ color: diff > 0 ? EXPENSE_COLOR : INCOME_COLOR }}>{manwon(diff)} {diff > 0 ? "더" : "덜"}</span> 썼어요
      </>
    );
  }

  return (
    <>
      <p style={{ fontSize: 13, lineHeight: "18px", color: "var(--color-text-secondary)", marginBottom: 4 }}>{caption}</p>
      <h1 style={{ fontSize: 21, lineHeight: "30px", fontWeight: 800, letterSpacing: "-0.03em", wordBreak: "keep-all" }}>{text}</h1>
    </>
  );
}

function DayAmount({ value, color }: { value: number; color: string }) {
  if (value === 0) return null;
  const text = signed(value);
  return (
    <span style={{ fontSize: amountFontSize(text), fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.04em", whiteSpace: "nowrap", color }}>
      {text}
    </span>
  );
}

export function CalendarView({ month, today, hasSheet, incomeName, users, txs: allTxs, prev: prevMonth }: {
  /** "yy-mm" */
  month: string;
  /** 한국 시간 기준 "yy-mm-dd" */
  today: string;
  hasSheet: boolean;
  incomeName: string;
  users: string[];
  txs: Transaction[];
  /** 지난달 내역이 없으면 null */
  prev: { incomeName: string; txs: Transaction[] } | null;
}) {
  const router = useRouter();
  const [monthPending, startMonth] = useTransition();
  const [formPending, startForm] = useTransition();
  // 다음 달 데이터를 기다리는 동안에도 달력은 바로 넘긴다
  const [shownMonth, setShownMonth] = useOptimistic(month);
  const [selected, setSelected] = useState(today);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [view, setView] = useState(lastView);
  function changeView(v: string) {
    lastView = v;
    setView(v);
  }

  const txs = useMemo(() => filterByUser(allTxs, view), [allTxs, view]);
  const prev = useMemo(
    () => prevMonth && summarizePrev(filterByUser(prevMonth.txs, view), prevMonth.incomeName, today.slice(6)),
    [prevMonth, view, today],
  );

  const { days, income, expense, expenseToDate } = useMemo(() => {
    const map = new Map<string, DayTotal>();
    let inSum = 0;
    let exSum = 0;
    let exToDate = 0;
    for (const t of txs) {
      if (!t.date.startsWith(`${month}-`)) continue;
      const d = map.get(t.date) ?? { income: 0, expense: 0, txs: [] };
      if (t.mainCategory === incomeName) { d.income += t.amount; inSum += t.amount; }
      else { d.expense += t.amount; exSum += t.amount; if (t.date <= today) exToDate += t.amount; }
      d.txs.push(t);
      map.set(t.date, d);
    }
    return { days: map, income: inSum, expense: exSum, expenseToDate: exToDate };
  }, [txs, month, incomeName, today]);
  // 아직 오지 않은 달은 예정 금액뿐이라 지난달과 비교하지 않는다
  const compare = month <= today.slice(0, 5) ? prev : null;

  function moveMonth(delta: number) {
    const next = shiftMonth(shownMonth, delta);
    if (!isMonthStr(next)) return;
    startMonth(() => {
      setShownMonth(next);
      router.replace(`/calendar?month=${next}`, { scroll: false });
    });
  }

  function openForm(params: Record<string, string>) {
    startForm(() => router.push(`/new?${new URLSearchParams({ ...params, from: "calendar" })}`));
  }

  const first = parseDateStr(`${shownMonth}-01`);
  const day = days.get(selected);
  const groups = groupByCategory(day?.txs ?? [], incomeName);
  const selectedDate = parseDateStr(selected);

  return (
    <main style={{ padding: "20px 16px 36px", maxWidth: 480, margin: "0 auto" }}>
      <UserTabs users={users} view={view} onChange={changeView} allLabel="합계" style={{ marginBottom: 18 }} />

      {/* 지난달 비교 */}
      <div style={{ padding: "0 4px", marginBottom: 18 }}>
        {monthPending
          ? <><Skeleton w={120} h={14} style={{ margin: "2px 0 6px" }} /><Skeleton w={250} h={26} style={{ margin: "2px 0" }} /></>
          : <Headline who={view === ALL_USERS ? "" : `${view}의 `} month={month} today={today} expense={expense} expenseToDate={expenseToDate} prev={prev} />}
      </div>

      {/* 월 요약 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[
          { label: "수입", amount: income, diff: compare && income - compare.income, color: INCOME_COLOR },
          { label: "지출", amount: -expense, diff: compare && expense - compare.expense, color: EXPENSE_COLOR },
        ].map(({ label, amount, diff, color }) => (
          <div key={label} style={{
            background: "var(--color-card)", borderRadius: 16,
            padding: "16px 14px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)", minWidth: 0,
          }}>
            <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 6 }}>{label}</p>
            {monthPending
              ? <Skeleton w={110} h={24} />
              : <p style={{ fontSize: 18, lineHeight: "24px", fontWeight: 700, letterSpacing: "-0.02em", whiteSpace: "nowrap", color }}>{won(amount, true)}</p>}
            {monthPending
              ? <Skeleton w={90} h={12} style={{ marginTop: 6 }} />
              : diff !== null && (
                <p style={{ fontSize: 12, lineHeight: "18px", letterSpacing: "-0.02em", color: "var(--color-text-secondary)", marginTop: 3 }}>
                  지난달보다 {diff === 0 ? "변동 없음" : `${manwon(diff)} ${diff > 0 ? "많음" : "적음"}`}
                </p>
              )}
          </div>
        ))}
      </div>

      {/* 달력 */}
      <section aria-busy={monthPending} style={{
        background: "var(--color-card)", borderRadius: 20,
        padding: "16px 4px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
      }}>
        <MonthGrid
          year={first.getFullYear()}
          month={first.getMonth()}
          onPrev={() => moveMonth(-1)}
          onNext={() => moveMonth(1)}
          prevDisabled={!isMonthStr(shiftMonth(shownMonth, -1))}
          nextDisabled={!isMonthStr(shiftMonth(shownMonth, 1))}
          renderDay={(date) => {
            const str = formatDateStr(date);
            const total = monthPending ? undefined : days.get(str);
            const isToday = str === today;
            return (
              <button
                type="button"
                disabled={monthPending || !hasSheet}
                aria-label={[
                  `${date.getMonth() + 1}월 ${date.getDate()}일`,
                  total?.income ? `수입 ${won(total.income)}` : "",
                  total?.expense ? `지출 ${won(total.expense)}` : "",
                ].filter(Boolean).join(", ")}
                onClick={() => { setSelected(str); setSheetOpen(true); }}
                style={{
                  width: "100%", minHeight: 58, padding: "2px 0",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 1,
                }}
              >
                <span style={{
                  width: 24, height: 24, borderRadius: "50%", marginBottom: 1,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 14, fontWeight: isToday ? 700 : 400,
                  background: isToday ? "var(--color-point)" : "transparent",
                  color: isToday ? "#fff" : weekdayColor(date.getDay()),
                }}>
                  {date.getDate()}
                </span>
                {/* 오늘 이후(미리 채워진 고정비 등)는 흐리게 */}
                <span style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: str > today ? 0.45 : 1 }}>
                  <DayAmount value={total?.income ?? 0} color={INCOME_COLOR} />
                  <DayAmount value={-(total?.expense ?? 0)} color={EXPENSE_COLOR} />
                </span>
              </button>
            );
          }}
        />
        {!hasSheet && !monthPending && (
          <p style={{ textAlign: "center", padding: "14px 0 4px", fontSize: 14, color: "var(--color-text-secondary)" }}>
            이 달의 시트가 없어요
          </p>
        )}
      </section>

      {/* 하루 상세 */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={`${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일 (${WEEKDAYS[selectedDate.getDay()]})`}
      >
        {groups.length === 0 ? (
          <p style={{ textAlign: "center", padding: "32px 20px", color: "var(--color-text-secondary)", fontSize: 15 }}>
            내역이 없어요
          </p>
        ) : (
          <>
            <div style={{ padding: "0 20px 14px", display: "flex", gap: 16, fontSize: 16, fontWeight: 700 }}>
              {!!day?.income && <span style={{ color: INCOME_COLOR }}>수입 {won(day.income, true)}</span>}
              {!!day?.expense && <span style={{ color: EXPENSE_COLOR }}>지출 {won(-day.expense, true)}</span>}
            </div>
            {groups.map((g) => (
              <div key={g.name}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", background: "var(--color-bg)", fontSize: 14, fontWeight: 700 }}>
                  <span aria-hidden>{categoryEmoji(g.name)}</span>
                  <span style={{ flex: 1 }}>{g.name}</span>
                  <span style={{ color: g.sign > 0 ? INCOME_COLOR : EXPENSE_COLOR }}>{won(g.sign * g.total, true)}</span>
                </div>
                {g.txs.map((t) => (
                  <TransactionRow
                    key={t.rowIndex}
                    tx={t}
                    meta={[t.user, t.subCategory].filter(Boolean).join(" · ")}
                    amount={won(g.sign * t.amount, true)}
                    onClick={() => openForm({ row: String(t.rowIndex), month })}
                  />
                ))}
              </div>
            ))}
          </>
        )}
        <div style={{ padding: "18px 20px 0" }}>
          <button
            type="button"
            onClick={() => openForm({ date: selected })}
            style={{
              width: "100%", height: 50, borderRadius: 14, fontSize: 16, fontWeight: 600,
              background: "var(--color-point)", color: "#fff",
            }}
          >
            이 날짜에 입력
          </button>
        </div>
      </BottomSheet>

      {/* /new가 준비될 때까지 입력 화면의 스켈레톤으로 덮는다 */}
      {formPending && (
        <div data-no-ptr style={{ position: "fixed", inset: 0, zIndex: 400, background: "var(--color-bg)", overflowY: "auto" }}>
          <FormLoading />
        </div>
      )}
    </main>
  );
}
