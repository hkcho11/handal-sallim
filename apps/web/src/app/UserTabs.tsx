import type { Transaction } from "@/shared/types";

/** 모든 사용자를 합친 보기 */
export const ALL_USERS = "전체";

/** 개인 탭에는 그 사람의 내역과 공용 내역을 함께 보여준다 */
export function filterByUser(txs: Transaction[], view: string): Transaction[] {
  return view === ALL_USERS ? txs : txs.filter((t) => t.user === view || t.user === "공용");
}

export function UserTabs({ users, view, onChange, allLabel = ALL_USERS, style }: {
  users: string[];
  view: string;
  onChange: (view: string) => void;
  allLabel?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div style={{ display: "flex", gap: 4, background: "var(--color-border)", borderRadius: 24, padding: 4, ...style }}>
      {[ALL_USERS, ...users.filter((u) => u !== "공용")].map((u) => {
        const active = view === u;
        return (
          <button
            key={u}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(u)}
            style={{
              flex: 1,
              padding: "10px 0",
              fontSize: 15,
              fontWeight: active ? 700 : 400,
              color: active ? "var(--color-point)" : "var(--color-text-secondary)",
              background: active ? "#fff" : "transparent",
              borderRadius: 20,
              cursor: "pointer",
              border: "none",
              boxShadow: active ? "0 1px 6px rgba(0,0,0,0.08)" : "none",
              transition: "all 0.15s",
            }}
          >
            {u === ALL_USERS ? allLabel : u}
          </button>
        );
      })}
    </div>
  );
}
