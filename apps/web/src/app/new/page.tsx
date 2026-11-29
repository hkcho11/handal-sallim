export const dynamic = "force-dynamic";

import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import type { SupportedYear } from "@/shared/types";
import { EntryForm } from "./EntryForm";

function todayYear(): SupportedYear {
  const y = new Date().getFullYear();
  return (y >= 2027 ? 2027 : 2026) as SupportedYear;
}

function todayStr(): string {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export default async function NewEntryPage() {
  const year = todayYear();

  let settings;
  try {
    settings = await getSpaceSettings(year);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return (
      <main style={{ padding: "24px 16px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>거래 입력</h1>
        <p style={{ color: "var(--color-danger)", fontSize: 13 }}>
          시트 연결 오류: {msg}
        </p>
      </main>
    );
  }

  return (
    <main style={{ padding: "16px" }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>거래 입력</h1>
      <EntryForm settings={settings} defaultDate={todayStr()} />
    </main>
  );
}
