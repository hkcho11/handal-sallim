// 앱 전체에서 날짜는 시트와 같은 "yy-mm-dd", 월은 "yy-mm" 문자열로 주고받는다.
import type { SupportedYear } from "./types";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function parseDateStr(s: string): Date {
  const [yy, mm, dd] = s.split("-").map(Number);
  return new Date(2000 + yy, mm - 1, dd);
}

export function formatDateStr(d: Date): string {
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** 한국 시간 기준 오늘. 서버(UTC)에서도 날짜가 하루 밀리지 않는다. */
export function todayStrKst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "2-digit", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

/** 시트가 있는 연도(2026·2027)의 "yy-mm"인지 */
export function isMonthStr(s: string | undefined): s is string {
  return !!s && /^(26|27)-(0[1-9]|1[0-2])$/.test(s);
}

/** 지원 범위 안에 실제로 존재하는 "yy-mm-dd"인지 */
export function isDateStr(s: string | undefined): s is string {
  return !!s && /^\d{2}-\d{2}-\d{2}$/.test(s) && isMonthStr(s.slice(0, 5)) && formatDateStr(parseDateStr(s)) === s;
}

export function shiftMonth(month: string, delta: number): string {
  const d = parseDateStr(`${month}-01`);
  return formatDateStr(new Date(d.getFullYear(), d.getMonth() + delta, 1)).slice(0, 5);
}

export function yearOfMonth(month: string): SupportedYear {
  return month.startsWith("27") ? 2027 : 2026;
}
