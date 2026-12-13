import { Skeleton } from "./Skeleton";

const card: React.CSSProperties = {
  background: "var(--color-card)",
  borderRadius: 22,
  boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
};

// 대시보드(/) 레이아웃을 그대로 본뜬 로딩 화면
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="불러오는 중"
      style={{ padding: "20px 16px 36px", maxWidth: 480, margin: "0 auto" }}
    >
      <Skeleton w={120} h={14} style={{ marginBottom: 16 }} />
      <Skeleton h={48} r={24} style={{ marginBottom: 20 }} />

      <div style={{ ...card, padding: "28px 22px", marginBottom: 14 }}>
        <Skeleton w={100} h={14} style={{ marginBottom: 14 }} />
        <Skeleton w={200} h={38} style={{ marginBottom: 14 }} />
        <Skeleton w={150} h={13} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ ...card, borderRadius: 16, padding: 18 }}>
            <Skeleton w={40} h={13} style={{ marginBottom: 10 }} />
            <Skeleton w={110} h={22} />
          </div>
        ))}
      </div>

      {[5, 4].map((n, k) => (
        <div key={k} style={{ ...card, borderRadius: 20, padding: "16px 16px 6px", marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <Skeleton w={60} h={16} />
            <Skeleton w={100} h={16} />
          </div>
          {Array.from({ length: n }, (_, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "5px 0" }}>
              <Skeleton w={96} h={13} />
              <Skeleton h={16} r={4} style={{ flex: 1 }} />
              <Skeleton w={38} h={13} />
            </div>
          ))}
        </div>
      ))}
    </main>
  );
}
