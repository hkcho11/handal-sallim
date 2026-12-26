import { WEEKDAYS } from "@/shared/date";

const navBtn: React.CSSProperties = {
  background: "none", border: "none", fontSize: 22, padding: "4px 10px", color: "var(--color-text)",
};

/** 요일 색: 일요일 빨강, 토요일 파랑 */
export function weekdayColor(dow: number, base = "var(--color-text)"): string {
  return dow === 0 ? "var(--color-sunday)" : dow === 6 ? "var(--color-saturday)" : base;
}

// 월 이동 + 요일 + 날짜 칸 배치. 날짜 칸의 모양은 renderDay로 정한다.
export function MonthGrid({ year, month, onPrev, onNext, prevDisabled, nextDisabled, rowGap = 4, renderDay }: {
  year: number;
  /** 0부터 시작 */
  month: number;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  rowGap?: number;
  renderDay: (date: Date) => React.ReactNode;
}) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button type="button" aria-label="이전 달" onClick={onPrev} disabled={prevDisabled}
          style={{ ...navBtn, opacity: prevDisabled ? 0.25 : 1 }}>‹</button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{year}년 {month + 1}월</span>
        <button type="button" aria-label="다음 달" onClick={onNext} disabled={nextDisabled}
          style={{ ...navBtn, opacity: nextDisabled ? 0.25 : 1 }}>›</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", marginBottom: 6 }}>
        {WEEKDAYS.map((w, i) => (
          <div key={w} style={{
            textAlign: "center", fontSize: 12, padding: "4px 0",
            color: weekdayColor(i, "var(--color-text-secondary)"),
          }}>{w}</div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: `${rowGap}px 0` }}>
        {Array.from({ length: firstWeekday }, (_, i) => <div key={`blank-${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => (
          <div key={i + 1} style={{ display: "flex", justifyContent: "center", minWidth: 0 }}>
            {renderDay(new Date(year, month, i + 1))}
          </div>
        ))}
      </div>
    </>
  );
}
