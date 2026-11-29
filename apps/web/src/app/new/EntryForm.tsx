"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SpaceSettings, MainCategory } from "@/shared/types";

type EntryType = "지출" | "수입" | "저축";

interface Props {
  settings: SpaceSettings;
  defaultDate: string;
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 44,
  padding: "0 12px",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 15,
  background: "var(--color-card)",
  color: "var(--color-text)",
  appearance: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 6,
  color: "var(--color-text-secondary)",
};

const fieldStyle: React.CSSProperties = {
  marginBottom: 16,
};

export function EntryForm({ settings, defaultDate }: Props) {
  const router = useRouter();
  const [type, setType] = useState<EntryType>("지출");
  const [date, setDate] = useState(defaultDate);
  const [content, setContent] = useState("");
  const [amount, setAmount] = useState("");
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [user, setUser] = useState(settings.users[0] ?? "");
  const [actualCard, setActualCard] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function categoriesForType(): MainCategory[] {
    if (type === "지출") return settings.variableExpenseCategories;
    if (type === "수입") return settings.incomeCategory ? [settings.incomeCategory] : [];
    return settings.savingsCategory ? [settings.savingsCategory] : [];
  }

  const categories = categoriesForType();
  const selectedMain = categories.find((c) => c.name === mainCategory);
  const subCategories = selectedMain?.subCategories ?? [];

  const selectedPayment = settings.paymentMethods.find((p) => p.name === paymentMethod);
  const isSimplePay = selectedPayment?.type === "간편결제";

  function handleTypeChange(t: EntryType) {
    setType(t);
    setMainCategory("");
    setSubCategory("");
  }

  function handleMainChange(name: string) {
    setMainCategory(name);
    setSubCategory("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const amountNum = parseInt(amount.replace(/,/g, ""), 10);
    if (!amountNum || amountNum <= 0) {
      setError("올바른 금액을 입력하세요");
      return;
    }
    if (!mainCategory) {
      setError("대분류를 선택하세요");
      return;
    }
    if (!paymentMethod && type === "지출") {
      setError("결제수단을 선택하세요");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          content: content.trim() || mainCategory,
          amount: amountNum,
          mainCategory,
          subCategory,
          paymentMethod: type === "지출" ? paymentMethod : "",
          user,
          actualCard: isSimplePay ? actualCard : "",
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "저장 실패");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    } finally {
      setSubmitting(false);
    }
  }

  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "10px 0",
    fontSize: 14,
    fontWeight: active ? 700 : 400,
    color: active ? "var(--color-point)" : "var(--color-text-secondary)",
    borderBottom: `2px solid ${active ? "var(--color-point)" : "transparent"}`,
    background: "none",
    cursor: "pointer",
  });

  return (
    <form onSubmit={handleSubmit}>
      {/* 탭 */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid var(--color-border)",
          marginBottom: 20,
        }}
      >
        {(["지출", "수입", "저축"] as EntryType[]).map((t) => (
          <button key={t} type="button" style={tabStyle(type === t)} onClick={() => handleTypeChange(t)}>
            {t}
          </button>
        ))}
      </div>

      {/* 날짜 */}
      <div style={fieldStyle}>
        <label style={labelStyle}>날짜</label>
        <input
          type="text"
          style={inputStyle}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          placeholder="yy-mm-dd"
          pattern="\d{2}-\d{2}-\d{2}"
          required
        />
      </div>

      {/* 내용 */}
      <div style={fieldStyle}>
        <label style={labelStyle}>내용 (선택)</label>
        <input
          type="text"
          style={inputStyle}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="내용을 입력하세요"
        />
      </div>

      {/* 금액 */}
      <div style={fieldStyle}>
        <label style={labelStyle}>금액 (원)</label>
        <input
          type="text"
          inputMode="numeric"
          style={inputStyle}
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d,]/g, ""))}
          placeholder="0"
          required
        />
      </div>

      {/* 대분류 */}
      <div style={fieldStyle}>
        <label style={labelStyle}>대분류</label>
        <select
          style={inputStyle}
          value={mainCategory}
          onChange={(e) => handleMainChange(e.target.value)}
          required
        >
          <option value="">선택하세요</option>
          {categories.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* 소분류 */}
      {subCategories.length > 0 && (
        <div style={fieldStyle}>
          <label style={labelStyle}>소분류</label>
          <select
            style={inputStyle}
            value={subCategory}
            onChange={(e) => setSubCategory(e.target.value)}
          >
            <option value="">선택하세요</option>
            {subCategories.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 결제수단 (지출만) */}
      {type === "지출" && (
        <div style={fieldStyle}>
          <label style={labelStyle}>결제수단</label>
          <select
            style={inputStyle}
            value={paymentMethod}
            onChange={(e) => { setPaymentMethod(e.target.value); setActualCard(""); }}
            required
          >
            <option value="">선택하세요</option>
            {settings.paymentMethods.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({p.owner})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 실제카드 (간편결제만) */}
      {isSimplePay && (
        <div style={fieldStyle}>
          <label style={labelStyle}>실제 카드</label>
          <input
            type="text"
            style={inputStyle}
            value={actualCard}
            onChange={(e) => setActualCard(e.target.value)}
            placeholder="실제 결제 카드"
          />
        </div>
      )}

      {/* 사용자 */}
      <div style={fieldStyle}>
        <label style={labelStyle}>사용자</label>
        <select style={inputStyle} value={user} onChange={(e) => setUser(e.target.value)} required>
          {settings.users.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p style={{ color: "var(--color-danger)", fontSize: 13, marginBottom: 12 }}>{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        style={{
          width: "100%",
          height: 48,
          background: submitting ? "var(--color-border)" : "var(--color-point)",
          color: "#fff",
          borderRadius: 10,
          fontSize: 16,
          fontWeight: 700,
          cursor: submitting ? "not-allowed" : "pointer",
          marginTop: 4,
        }}
      >
        {submitting ? "저장 중..." : "저장"}
      </button>
    </form>
  );
}
