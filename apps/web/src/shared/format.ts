/** 원화 표기. sign=true면 부호(+/−)를 붙이고, 아니면 절댓값만 보여준다. */
export function won(n: number, sign = false): string {
  return (sign ? signed(n) : Math.abs(n).toLocaleString("ko-KR")) + "원";
}

/** 만원 단위로 반올림해 읽기 쉽게: 167만원. 1만원 미만은 원 단위 그대로 */
export function manwon(n: number): string {
  const abs = Math.abs(n);
  return abs < 10000 ? won(abs) : `${Math.round(abs / 10000).toLocaleString("ko-KR")}만원`;
}

/** 단위 없이 부호와 숫자만: +3,200,000 / −83,500 */
export function signed(n: number): string {
  const s = Math.abs(n).toLocaleString("ko-KR");
  return n > 0 ? "+" + s : n < 0 ? "−" + s : s;
}
