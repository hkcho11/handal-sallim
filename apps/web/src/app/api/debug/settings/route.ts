import { NextResponse } from "next/server";
import { getSpaceSettings } from "@/lib/sheets/settingsRepo";
import { findMonthlyTab } from "@/lib/sheets/monthlyRepo";

// Phase 2 검증용 임시 route — 운영 전 삭제
export async function GET() {
  try {
    const [settings2026, settings2027] = await Promise.all([
      getSpaceSettings(2026),
      getSpaceSettings(2027),
    ]);

    const today = new Date();
    const tab2026 = await findMonthlyTab(2026, today);
    const tab2027 = await findMonthlyTab(2027, new Date("2027-01-03"));

    return NextResponse.json({
      settings2026: {
        startYear: settings2026.startYear,
        startMonth: settings2026.startMonth,
        monthStartDay: settings2026.monthStartDay,
        users: settings2026.users,
        incomeCategory: settings2026.incomeCategory?.name,
        fixedExpenseCategory: settings2026.fixedExpenseCategory?.name,
        variableCategories: settings2026.variableExpenseCategories.map((c) => c.name),
        paymentMethodCount: settings2026.paymentMethods.length,
      },
      settings2027: {
        startYear: settings2027.startYear,
        startMonth: settings2027.startMonth,
        paymentMethodCount: settings2027.paymentMethods.length,
      },
      tab2026Today: tab2026,
      tab2027Jan3: tab2027,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
