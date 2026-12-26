import type { Transaction } from "@/shared/types";

// 바텀시트 안의 거래 한 줄. 누르면 수정 화면으로 간다.
export function TransactionRow({ tx, meta, amount, onClick }: {
  tx: Transaction;
  meta: string;
  amount: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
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
          {tx.content || tx.mainCategory}
        </p>
        <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 3 }}>{meta}</p>
      </div>
      <span style={{ fontSize: 16, fontWeight: 700, flexShrink: 0 }}>{amount}</span>
    </button>
  );
}
