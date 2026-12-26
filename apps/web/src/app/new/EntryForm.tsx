"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "../ConfirmDialog";
import DashboardLoading from "../loading";
import FormLoading from "./loading";
import type { SpaceSettings, MainCategory, Transaction, PaymentMethod } from "@/shared/types";

type EntryType = "지출" | "수입" | "저축";

// --- 유틸 ---
function parseDateStr(s: string): Date {
  const [yy, mm, dd] = s.split("-").map(Number);
  return new Date(2000 + yy, mm - 1, dd);
}
function formatDateStr(d: Date): string {
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}
function won(n: number) { return n.toLocaleString("ko-KR") + "원"; }

// --- 캐러셀 선택 ---
function CarouselSelect({ options, value, onChange }: {
  options: { label: string; value: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      className="no-scrollbar"
      style={{
        display: "flex",
        gap: 8,
        overflowX: "auto",
        scrollSnapType: "x mandatory",
        paddingBottom: 2,
      }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            style={{
              flexShrink: 0,
              scrollSnapAlign: "start",
              padding: "9px 16px",
              borderRadius: 12,
              border: `1.5px solid ${active ? "var(--color-point)" : "var(--color-border)"}`,
              background: active ? "var(--color-point)" : "var(--color-card)",
              color: active ? "#fff" : "var(--color-text)",
              fontSize: 16,
              fontWeight: active ? 600 : 400,
              cursor: "pointer",
              whiteSpace: "nowrap",
              boxShadow: active ? "0 2px 8px rgba(69,146,248,0.25)" : "none",
              transition: "all 0.15s",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// --- 바텀 시트 공통 ---
function BottomSheet({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div
        data-no-ptr
        onClick={onClose}
        style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.45)",
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
          transition: "opacity 0.25s",
          zIndex: 200,
        }}
      />
      <div data-no-ptr style={{
        position: "fixed", left: 0, right: 0, bottom: 0,
        background: "var(--color-card)",
        borderRadius: "22px 22px 0 0",
        zIndex: 201,
        transform: open ? "translateY(0)" : "translateY(100%)",
        transition: "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)",
        maxHeight: "88vh",
        display: "flex",
        flexDirection: "column",
      }}>
        {/* 핸들 바 */}
        <div style={{ display: "flex", justifyContent: "center", padding: "14px 0 4px" }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--color-border)" }} />
        </div>
        {/* 헤더 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 20px 16px" }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{title}</span>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "var(--color-bg)", border: "none", borderRadius: "50%",
              fontSize: 18, color: "var(--color-text-secondary)", cursor: "pointer",
            }}
          >×</button>
        </div>
        <div style={{ overflowY: "auto", flex: 1, paddingBottom: 36 }}>
          {children}
        </div>
      </div>
    </>
  );
}

// --- 미니 캘린더 ---
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function MiniCalendar({ selected, onChange, periodStart, onClose }: {
  selected: string;
  onChange: (d: string) => void;
  periodStart: string;
  onClose: () => void;
}) {
  const selDate = parseDateStr(selected);
  const [viewYear, setViewYear] = useState(selDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selDate.getMonth());

  const today = new Date();
  const pStart = parseDateStr(periodStart);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  function prevMonth() {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  }

  return (
    <div style={{ padding: "0 20px 20px" }}>
      {/* 월 이동 */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button type="button" onClick={prevMonth}
          style={{ background: "none", border: "none", fontSize: 22, padding: "4px 10px", cursor: "pointer", color: "var(--color-text)" }}>
          ‹
        </button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{viewYear}년 {viewMonth + 1}월</span>
        <button type="button" onClick={nextMonth}
          style={{ background: "none", border: "none", fontSize: 22, padding: "4px 10px", cursor: "pointer", color: "var(--color-text)" }}>
          ›
        </button>
      </div>

      {/* 요일 헤더 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 6 }}>
        {WEEKDAYS.map((w, i) => (
          <div key={w} style={{
            textAlign: "center", fontSize: 12, padding: "4px 0",
            color: i === 0 ? "#e05260" : i === 6 ? "var(--color-point)" : "var(--color-text-secondary)",
          }}>{w}</div>
        ))}
      </div>

      {/* 날짜 그리드 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px 0" }}>
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const thisDate = new Date(viewYear, viewMonth, day);
          const str = formatDateStr(thisDate);
          const isSelected = str === selected;
          const isToday = thisDate.toDateString() === today.toDateString();
          const isFuture = thisDate > today;
          const isInPeriod = thisDate >= pStart && thisDate <= today;
          const dow = thisDate.getDay();

          return (
            <div key={i} style={{ display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                disabled={isFuture}
                onClick={() => { onChange(str); onClose(); }}
                style={{
                  width: 38, height: 38,
                  borderRadius: "50%",
                  border: isToday && !isSelected ? "1.5px solid var(--color-point)" : "none",
                  background: isSelected ? "var(--color-point)" : isInPeriod ? "#eef3ff" : "transparent",
                  color: isSelected
                    ? "#fff"
                    : isFuture
                    ? "var(--color-border)"
                    : dow === 0
                    ? "#e05260"
                    : dow === 6
                    ? "var(--color-point)"
                    : "var(--color-text)",
                  fontSize: 15,
                  fontWeight: isSelected || isToday ? 700 : 400,
                  cursor: isFuture ? "default" : "pointer",
                }}
              >
                {day}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- 날짜 선택 (오늘/어제/달력) ---
function DatePicker({ value, onChange, periodStart }: {
  value: string;
  onChange: (d: string) => void;
  periodStart: string;
}) {
  const [showCal, setShowCal] = useState(false);
  const todayStr = formatDateStr(new Date());
  const yesterdayStr = formatDateStr(new Date(Date.now() - 86400000));

  const isToday = value === todayStr;
  const isYesterday = value === yesterdayStr;
  const isOther = !isToday && !isYesterday;

  const chip = (active: boolean): React.CSSProperties => ({
    flexShrink: 0,
    padding: "9px 16px",
    borderRadius: 12,
    border: `1.5px solid ${active ? "var(--color-point)" : "var(--color-border)"}`,
    background: active ? "var(--color-point)" : "var(--color-card)",
    color: active ? "#fff" : "var(--color-text)",
    fontSize: 16,
    fontWeight: active ? 600 : 400,
    cursor: "pointer",
    whiteSpace: "nowrap" as const,
    boxShadow: active ? "0 2px 8px rgba(69,146,248,0.25)" : "none",
    transition: "all 0.15s",
  });

  return (
    <>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" style={chip(isToday)} onClick={() => onChange(todayStr)}>오늘</button>
        <button type="button" style={chip(isYesterday)} onClick={() => onChange(yesterdayStr)}>어제</button>
        <button type="button" style={chip(isOther)} onClick={() => setShowCal(true)}>
          {isOther ? value : "날짜 선택"}
        </button>
      </div>

      <BottomSheet open={showCal} onClose={() => setShowCal(false)} title="날짜 선택">
        <MiniCalendar
          selected={value}
          onChange={onChange}
          periodStart={periodStart}
          onClose={() => setShowCal(false)}
        />
      </BottomSheet>
    </>
  );
}

// --- 결제수단 선택: 자주 쓴 것 칩 + 전체 목록 바텀시트 ---
function PaymentPicker({ label, sheetTitle, methods, recentTxs, value, onChange }: {
  label: string;
  sheetTitle: string;
  methods: PaymentMethod[];
  recentTxs: Transaction[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);

  // 이번 달 사용 횟수 상위 3개를 빠른 선택 칩으로
  const counts = new Map<string, number>();
  for (const t of recentTxs) {
    if (t.paymentMethod) counts.set(t.paymentMethod, (counts.get(t.paymentMethod) ?? 0) + 1);
  }
  const quick = methods
    .filter((m) => counts.has(m.name))
    .sort((a, b) => (counts.get(b.name) ?? 0) - (counts.get(a.name) ?? 0))
    .slice(0, 3)
    .map((m) => m.name);
  // 선택된 값이 칩에 없으면 맨 앞에 보여준다
  const chips = value && !quick.includes(value) ? [value, ...quick.slice(0, 2)] : quick;

  const chip = (active: boolean): React.CSSProperties => ({
    flexShrink: 0,
    padding: "9px 16px",
    borderRadius: 12,
    border: `1.5px solid ${active ? "var(--color-point)" : "var(--color-border)"}`,
    background: active ? "var(--color-point)" : "var(--color-card)",
    color: active ? "#fff" : "var(--color-text)",
    fontSize: 16,
    fontWeight: active ? 600 : 400,
    cursor: "pointer",
    whiteSpace: "nowrap",
    boxShadow: active ? "0 2px 8px rgba(69,146,248,0.25)" : "none",
    transition: "all 0.15s",
  });

  // 종류별 그룹 (설정 시트 순서 유지)
  const groups: { type: string; items: PaymentMethod[] }[] = [];
  for (const m of methods) {
    const type = m.type || "기타";
    let g = groups.find((x) => x.type === type);
    if (!g) { g = { type, items: [] }; groups.push(g); }
    g.items.push(m);
  }

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-secondary)" }}>{label}</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{ fontSize: 14, fontWeight: 600, color: "var(--color-point)", padding: "4px 0 4px 12px" }}
        >
          전체 보기 ›
        </button>
      </div>
      <div className="no-scrollbar" style={{ display: "flex", gap: 8, overflowX: "auto" }}>
        {chips.map((name) => (
          <button key={name} type="button" style={chip(value === name)} onClick={() => onChange(name)}>
            {name}
          </button>
        ))}
      </div>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={sheetTitle}>
        {groups.map((g) => (
          <div key={g.type}>
            <div style={{ padding: "10px 20px 6px", background: "var(--color-bg)" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-secondary)" }}>{g.type}</span>
            </div>
            {g.items.map((m) => {
              const active = m.name === value;
              return (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => { onChange(m.name); setOpen(false); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    width: "100%", textAlign: "left", padding: "15px 20px",
                    borderBottom: "1px solid var(--color-border)",
                    background: active ? "#eef3ff" : "none",
                  }}
                >
                  <span style={{ flex: 1, fontSize: 16, fontWeight: active ? 700 : 400, color: "var(--color-text)" }}>
                    {m.name}
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{m.owner}</span>
                  {active && <span style={{ color: "var(--color-point)", fontWeight: 700 }}>✓</span>}
                </button>
              );
            })}
          </div>
        ))}
      </BottomSheet>
    </>
  );
}

// --- 최근 내역 바텀 시트 ---
function RecentSheet({ open, onClose, txs, onSelect }: {
  open: boolean;
  onClose: () => void;
  txs: Transaction[];
  onSelect: (t: Transaction) => void;
}) {
  // 날짜별 그룹
  const grouped: Record<string, Transaction[]> = {};
  for (const t of txs) {
    if (!grouped[t.date]) grouped[t.date] = [];
    grouped[t.date].push(t);
  }
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <BottomSheet open={open} onClose={onClose} title="이번 달 내역 (눌러서 수정)">
      {sortedDates.length === 0 ? (
        <p style={{ textAlign: "center", padding: "40px 20px", color: "var(--color-text-secondary)", fontSize: 15 }}>
          아직 입력한 내역이 없어요
        </p>
      ) : (
        sortedDates.map((dateKey) => (
          <div key={dateKey}>
            <div style={{ padding: "10px 20px 6px", background: "var(--color-bg)" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-secondary)" }}>{dateKey}</span>
            </div>
            {grouped[dateKey].map((t) => (
              <button
                key={t.rowIndex}
                type="button"
                onClick={() => onSelect(t)}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  width: "100%", textAlign: "left",
                  padding: "14px 20px",
                  background: "none", border: "none", cursor: "pointer",
                  borderBottom: "1px solid var(--color-border)",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 15, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {t.content || t.mainCategory}
                  </p>
                  <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 3 }}>
                    {t.user} · {t.mainCategory}{t.subCategory ? ` · ${t.subCategory}` : ""}
                  </p>
                </div>
                <span style={{ fontSize: 16, fontWeight: 700, flexShrink: 0 }}>{won(t.amount)}</span>
              </button>
            ))}
          </div>
        ))
      )}
    </BottomSheet>
  );
}

// --- 메인 폼 ---
interface Props {
  settings: SpaceSettings;
  defaultDate: string;
  recentTxs: Transaction[];
  periodStart: string;
  /** 수정 모드: 기존 내역을 폼에 채우고 저장/삭제를 PATCH/DELETE로 보낸다 */
  editing?: { tx: Transaction; tabName: string };
  /** 수정 저장·삭제·취소 후 돌아갈 곳 (들어온 경로) */
  returnTo?: "dashboard" | "form";
}

const label: React.CSSProperties = {
  display: "block",
  fontSize: 14,
  fontWeight: 500,
  marginBottom: 10,
  color: "var(--color-text-secondary)",
};

const field: React.CSSProperties = { marginBottom: 22 };

const textInput: React.CSSProperties = {
  width: "100%",
  height: 50,
  padding: "0 14px",
  border: "1.5px solid var(--color-border)",
  borderRadius: 12,
  fontSize: 16,
  fontWeight: 400,
  background: "var(--color-card)",
  color: "var(--color-text)",
  appearance: "none",
};

export function EntryForm({ settings, defaultDate, recentTxs, periodStart, editing, returnTo = "form" }: Props) {
  const router = useRouter();
  const tx = editing?.tx;
  const [type, setType] = useState<EntryType>(
    tx?.mainCategory && tx.mainCategory === settings.incomeCategory?.name
      ? "수입"
      : tx?.mainCategory && tx.mainCategory === settings.savingsCategory?.name
      ? "저축"
      : "지출",
  );
  const [date, setDate] = useState(tx?.date ?? defaultDate);
  const [content, setContent] = useState(tx?.content ?? "");
  const [amount, setAmount] = useState(tx ? String(tx.amount) : "");
  const [mainCategory, setMainCategory] = useState(tx?.mainCategory ?? "");
  const [subCategory, setSubCategory] = useState(tx?.subCategory ?? "");
  const [paymentMethod, setPaymentMethod] = useState(tx?.paymentMethod ?? "");
  // 결제수단에 소유자가 없을 때만 직접 고르는 사용자
  const [manualUser, setManualUser] = useState(tx?.user ?? "");
  const [actualCard, setActualCard] = useState(tx?.actualCard ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showRecent, setShowRecent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  // 화면 이동이 끝날 때까지(= 다음 화면 데이터가 준비될 때까지) 다음 화면의 스켈레톤을 덮어 보여준다.
  // loading.tsx는 같은 /new 안에서 쿼리만 바뀌는 이동에는 뜨지 않아 직접 처리한다.
  const [navPending, startNav] = useTransition();
  const [navTarget, setNavTarget] = useState<"dashboard" | "form">("form");

  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  function goBack() {
    if (returnTo === "dashboard") go("/", "dashboard");
    else go("/new", "form");
  }

  function go(href: string, target: "dashboard" | "form") {
    setNavTarget(target);
    startNav(() => {
      router.push(href);
      router.refresh();
    });
  }

  function categoriesForType(): MainCategory[] {
    if (type === "지출") return [
      ...(settings.fixedExpenseCategory ? [settings.fixedExpenseCategory] : []),
      ...settings.variableExpenseCategories,
    ];
    if (type === "수입") return settings.incomeCategory ? [settings.incomeCategory] : [];
    return settings.savingsCategory ? [settings.savingsCategory] : [];
  }

  const categories = categoriesForType();
  const selectedMain = categories.find((c) => c.name === mainCategory);
  const subCategories = selectedMain?.subCategories ?? [];
  const selectedPayment = settings.paymentMethods.find((p) => p.name === paymentMethod);
  // 사용자는 결제수단의 소유자(설정 탭)로 자동 지정한다.
  // 수정 시 결제수단을 그대로 두면 시트에 기록된 사용자를 바꾸지 않는다.
  const owner = selectedPayment?.owner ?? "";
  const keepsOriginalUser = !!tx?.user && paymentMethod === tx.paymentMethod;
  const user = owner ? (keepsOriginalUser ? tx.user : owner) : manualUser;
  const isSimplePay = type === "지출" && selectedPayment?.type === "간편결제";

  // 수입·저축도 지출과 같이 설정된 결제수단 전체에서 고른다
  const methodOptions = settings.paymentMethods;
  const paymentLabel = type === "지출" ? "결제수단" : "입금 계좌";
  const paymentRequired = methodOptions.length > 0;
  const needsUserPick = !owner && (!!paymentMethod || !paymentRequired);

  // 수정 모드에서 원본과 달라진 값이 있는지
  const dirty =
    !!tx &&
    (date !== tx.date ||
      content !== tx.content ||
      (parseInt(amount.replace(/,/g, ""), 10) || 0) !== tx.amount ||
      mainCategory !== tx.mainCategory ||
      subCategory !== tx.subCategory ||
      paymentMethod !== tx.paymentMethod ||
      user !== tx.user ||
      actualCard !== tx.actualCard);

  function handleTypeChange(t: EntryType) {
    setType(t);
    setMainCategory("");
    setSubCategory("");
    setPaymentMethod(""); // 지출 결제수단과 수입·저축 계좌는 목록이 달라 초기화
    setActualCard("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amountNum = parseInt(amount.replace(/,/g, ""), 10);
    if (!amountNum || amountNum <= 0) { setError("올바른 금액을 입력하세요"); return; }
    if (!mainCategory) { setError("대분류를 선택하세요"); return; }
    if (!paymentMethod && paymentRequired) { setError(type === "지출" ? "결제수단을 선택하세요" : "입금 계좌를 선택하세요"); return; }
    if (!user) { setError("사용자를 선택하세요"); return; }

    setSubmitting(true);
    try {
      const input = {
        date,
        content: content.trim() || mainCategory,
        amount: amountNum,
        mainCategory,
        subCategory,
        paymentMethod,
        user,
        actualCard: isSimplePay ? actualCard : "",
      };
      const res = await fetch("/api/transactions", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...target(editing), input } : input),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "저장 실패");
      }
      if (editing) {
        goBack();
        return;
      }
      // 신규 입력: 화면에 남아 연속 입력. 날짜·결제수단(사용자)은 유지하고 나머지를 비운다.
      setContent("");
      setAmount("");
      setMainCategory("");
      setSubCategory("");
      setActualCard("");
      setToast("저장됐어요");
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh(); // 내역 시트에 방금 입력한 내역 반영
      setSubmitting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
      setSubmitting(false);
    }
  }

  function target(e: NonNullable<Props["editing"]>) {
    return {
      tabName: e.tabName,
      rowIndex: e.tx.rowIndex,
      expected: { date: e.tx.date, content: e.tx.content, amount: e.tx.amount },
    };
  }

  async function handleDelete() {
    if (!editing) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target(editing)),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "삭제 실패");
      }
      goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
      setConfirmDelete(false);
      setSubmitting(false);
    }
  }

  const typeTabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "12px 0",
    fontSize: 16,
    fontWeight: active ? 600 : 400,
    color: active ? "var(--color-point)" : "var(--color-text-secondary)",
    borderBottom: `2px solid ${active ? "var(--color-point)" : "transparent"}`,
    background: "none",
    cursor: "pointer",
  });

  return (
    <>
      {/* 헤더: 왼쪽 빈 열과 오른쪽(내역) 열을 같은 폭(1fr)으로 두어 제목이 정확히 가운데 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", marginBottom: 22 }}>
        <div aria-hidden />
        <h1 style={{ fontSize: 18, fontWeight: 700 }}>{editing ? "거래 수정" : "거래 입력"}</h1>
        <button
          type="button"
          onClick={() => setShowRecent(true)}
          style={{
            justifySelf: "end",
            display: "flex", alignItems: "center", gap: 6,
            padding: "9px 16px",
            background: "var(--color-card)",
            border: "1.5px solid var(--color-border)",
            borderRadius: 22,
            fontSize: 14, fontWeight: 600,
            color: "var(--color-text)",
            cursor: "pointer",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          <svg width={15} height={15} viewBox="0 0 20 20" fill="none">
            <path d="M3 5h14M3 10h14M3 15h8" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
          </svg>
          내역
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <fieldset
          disabled={submitting || navPending}
          style={{ border: "none", minWidth: 0, opacity: submitting || navPending ? 0.55 : 1, transition: "opacity 0.15s" }}
        >
        {/* 지출/수입/저축 탭 */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--color-border)", marginBottom: 26 }}>
          {(["지출", "수입", "저축"] as EntryType[]).map((t) => (
            <button key={t} type="button" style={typeTabStyle(type === t)} onClick={() => handleTypeChange(t)}>{t}</button>
          ))}
        </div>

        {/* 날짜 */}
        <div style={field}>
          <label style={{ ...label, marginBottom: 10 }}>
            날짜{"  "}
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)", fontWeight: 400, letterSpacing: 0 }}>
              {(() => {
                const d = new Date();
                const yy = String(d.getFullYear()).slice(-2);
                const mm = String(d.getMonth() + 1).padStart(2, "0");
                const dd = String(d.getDate()).padStart(2, "0");
                return `${yy}/${mm}/${dd}`;
              })()}
            </span>
          </label>
          <DatePicker value={date} onChange={setDate} periodStart={periodStart} />
        </div>

        {/* 내용 */}
        <div style={field}>
          <label style={label}>내용 <span style={{ fontWeight: 400, letterSpacing: 0 }}>(선택)</span></label>
          <input type="text" style={textInput} value={content}
            onChange={(e) => setContent(e.target.value)} placeholder="내용을 입력하세요" />
        </div>

        {/* 금액 */}
        <div style={field}>
          <label style={label}>금액</label>
          <input type="text" inputMode="numeric"
            style={{ ...textInput, fontSize: 22, fontWeight: 700 }}
            value={amount ? Number(amount).toLocaleString("ko-KR") : ""}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 12))}
            placeholder="0" required />
        </div>

        {/* 대분류 */}
        <div style={field}>
          <label style={label}>대분류</label>
          <CarouselSelect
            options={categories.map((c) => ({ label: c.name, value: c.name }))}
            value={mainCategory}
            onChange={(v) => { setMainCategory(v); setSubCategory(""); }}
          />
        </div>

        {/* 소분류 */}
        {subCategories.length > 0 && (
          <div style={field}>
            <label style={label}>소분류</label>
            <CarouselSelect
              options={subCategories.map((s) => ({ label: s, value: s }))}
              value={subCategory}
              onChange={setSubCategory}
            />
          </div>
        )}

        {/* 결제수단(지출) / 입금 계좌(수입·저축) */}
        {methodOptions.length > 0 && (
          <div style={field}>
            <PaymentPicker
              label={paymentLabel}
              sheetTitle={`${paymentLabel} 선택`}
              methods={methodOptions}
              recentTxs={recentTxs}
              value={paymentMethod}
              onChange={(v) => { setPaymentMethod(v); setActualCard(""); }}
            />
            {owner && (
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 8 }}>사용자: {user}</p>
            )}
          </div>
        )}

        {/* 실제카드 */}
        {isSimplePay && (
          <div style={field}>
            <label style={label}>실제 카드</label>
            <input type="text" style={textInput} value={actualCard}
              onChange={(e) => setActualCard(e.target.value)} placeholder="실제 결제 카드" />
          </div>
        )}

        {/* 사용자: 결제수단에 소유자가 없을 때만 직접 선택 */}
        {needsUserPick && (
          <div style={field}>
            <label style={label}>사용자</label>
            <CarouselSelect
              options={settings.users.map((u) => ({ label: u, value: u }))}
              value={manualUser}
              onChange={setManualUser}
            />
          </div>
        )}

        {error && <p style={{ color: "var(--color-danger)", fontSize: 14, marginBottom: 14 }}>{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          style={{
            width: "100%", height: 54,
            background: submitting ? "var(--color-border)" : "var(--color-point)",
            color: "#fff", borderRadius: 14,
            fontSize: 16, fontWeight: 600,
            cursor: submitting ? "not-allowed" : "pointer",
            marginTop: 8,
          }}
        >
          {submitting ? "저장 중..." : editing ? "수정 저장" : "저장"}
        </button>

        {editing && (
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => (dirty ? setConfirmCancel(true) : goBack())}
              style={{
                flex: 1, height: 50, borderRadius: 14, fontSize: 15, fontWeight: 600,
                background: "var(--color-card)", border: "1.5px solid var(--color-border)",
                color: "var(--color-text)", cursor: "pointer",
              }}
            >
              수정 취소
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmDelete(true)}
              style={{
                flex: 1, height: 50, borderRadius: 14, fontSize: 15, fontWeight: 600,
                background: "var(--color-card)", border: "1.5px solid var(--color-danger)",
                color: "var(--color-danger)", cursor: "pointer",
              }}
            >
              삭제
            </button>
          </div>
        )}
        </fieldset>
      </form>

      {editing && (
        <ConfirmDialog
          open={confirmCancel}
          title="수정을 취소할까요?"
          message="바꾼 내용은 저장되지 않아요."
          confirmLabel="취소하고 나가기"
          cancelLabel="계속 수정"
          onConfirm={() => { setConfirmCancel(false); goBack(); }}
          onCancel={() => setConfirmCancel(false)}
        />
      )}

      {editing && (
        <ConfirmDialog
          open={confirmDelete}
          danger
          busy={submitting}
          title="이 내역을 삭제할까요?"
          message={`${editing.tx.date} · ${editing.tx.content || editing.tx.mainCategory} · ${won(editing.tx.amount)}\n삭제하면 시트에서 지워져요.`}
          confirmLabel="삭제"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          style={{
            position: "fixed", top: 18, left: "50%", transform: "translateX(-50%)", zIndex: 350,
            background: "var(--color-text)", color: "#fff",
            padding: "12px 20px", borderRadius: 22, fontSize: 14, fontWeight: 600,
            boxShadow: "0 6px 20px rgba(0,0,0,0.2)", animation: "dialog-pop 0.18s ease-out",
          }}
        >
          ✓ {toast}
        </div>
      )}

      {navPending && (
        <div data-no-ptr style={{ position: "fixed", inset: 0, zIndex: 400, background: "var(--color-bg)", overflowY: "auto" }}>
          {navTarget === "dashboard" ? <DashboardLoading /> : <FormLoading />}
        </div>
      )}

      {/* 최근 내역 바텀 시트 */}
      <RecentSheet
        open={showRecent}
        onClose={() => setShowRecent(false)}
        txs={recentTxs}
        onSelect={(t) => go(`/new?row=${t.rowIndex}`, "form")}
      />
    </>
  );
}
