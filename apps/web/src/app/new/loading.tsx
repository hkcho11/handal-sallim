import { Skeleton } from "../Skeleton";

// 거래 입력/수정 폼(/new) 레이아웃을 본뜬 로딩 화면
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="불러오는 중"
      style={{ padding: "16px 16px 36px", maxWidth: 480, margin: "0 auto" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <Skeleton w={110} h={22} />
        <Skeleton w={74} h={38} r={22} />
      </div>
      <Skeleton h={44} style={{ marginBottom: 26 }} />

      {[
        { label: 40, chips: [60, 60, 90] },
        { label: 40, input: true },
        { label: 40, input: true },
        { label: 50, chips: [70, 70, 70, 70] },
        { label: 50, chips: [90, 90, 90] },
      ].map((f, i) => (
        <div key={i} style={{ marginBottom: 22 }}>
          <Skeleton w={f.label} h={14} style={{ marginBottom: 10 }} />
          {f.input ? (
            <Skeleton h={50} r={12} />
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              {f.chips?.map((w, j) => <Skeleton key={j} w={w} h={42} r={12} />)}
            </div>
          )}
        </div>
      ))}
      <Skeleton h={54} r={14} style={{ marginTop: 8 }} />
    </main>
  );
}
