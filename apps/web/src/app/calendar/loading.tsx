import { Skeleton } from "../Skeleton";

// 캘린더(/calendar) 레이아웃을 본뜬 로딩 화면
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="불러오는 중"
      style={{ padding: "20px 16px 36px", maxWidth: 480, margin: "0 auto" }}
    >
      <Skeleton h={48} r={24} style={{ marginBottom: 18 }} />
      <div style={{ padding: "0 4px", marginBottom: 18 }}>
        <Skeleton w={120} h={14} style={{ margin: "2px 0 6px" }} />
        <Skeleton w={250} h={26} style={{ margin: "2px 0" }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[0, 1].map((i) => <Skeleton key={i} h={100} r={16} />)}
      </div>
      <div style={{ background: "var(--color-card)", borderRadius: 20, padding: "16px 6px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
        <Skeleton w={110} h={20} style={{ margin: "6px auto 26px" }} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
          {Array.from({ length: 35 }, (_, i) => <Skeleton key={i} h={56} />)}
        </div>
      </div>
    </main>
  );
}
