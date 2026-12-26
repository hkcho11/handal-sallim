/** 원화 표기. sign=true면 부호(+/−)를 붙이고, 아니면 절댓값만 보여준다. */
export function won(n: number, sign = false): string {
  return (sign ? signed(n) : Math.abs(n).toLocaleString("ko-KR")) + "원";
}

/** 단위 없이 부호와 숫자만: +3,200,000 / −83,500 */
export function signed(n: number): string {
  const s = Math.abs(n).toLocaleString("ko-KR");
  return n > 0 ? "+" + s : n < 0 ? "−" + s : s;
}
