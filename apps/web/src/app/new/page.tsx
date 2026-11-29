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
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    settings = {
      year,
      startYear: 2026,
      startMonth: 1,
      monthStartDay: 1,
      users: ["현기", "진아"],
      incomeCategory: { name: "수입", rowIndex: 0, subCategories: ["월급", "부업"] },
      savingsCategory: { name: "저축/투자", rowIndex: 1, subCategories: ["적금", "주식"] },
      fixedExpenseCategory: { name: "고정지출", rowIndex: 2, subCategories: ["월세", "통신비", "보험"] },
      variableExpenseCategories: [
        { name: "식비", rowIndex: 3, subCategories: ["외식", "카페", "식료품"] },
        { name: "교통", rowIndex: 4, subCategories: ["대중교통", "택시", "주유"] },
        { name: "생활", rowIndex: 5, subCategories: ["생활용품", "의류"] },
      ],
      paymentMethods: [
        { name: "신용카드", type: "신용카드" as const, owner: "현기", creditTarget: null },
        { name: "체크카드", type: "체크카드" as const, owner: "진아", creditTarget: null },
        { name: "카카오페이", type: "간편결제" as const, owner: "현기", creditTarget: null },
      ],
    };
  } else {
    try {
      settings = await getSpaceSettings(year);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return (
        <main style={{ padding: "24px 16px" }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>거래 입력</h1>
          <p style={{ color: "var(--color-danger)", fontSize: 13 }}>시트 연결 오류: {msg}</p>
        </main>
      );
    }
  }

  return (
    <main style={{ padding: "16px" }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>거래 입력</h1>
      <EntryForm settings={settings} defaultDate={todayStr()} />
    </main>
  );
}
