export type SupportedYear = 2026 | 2027;

export interface SubCategory {
  name: string;
  mainCategoryIndex: number;
}

export interface MainCategory {
  name: string;
  rowIndex: number;
  subCategories: string[];
}

export interface PaymentMethod {
  name: string;
  type: PaymentMethodType;
  owner: string;
  creditTarget: number | null;
}

export type PaymentMethodType =
  | "신용카드"
  | "체크카드"
  | "간편결제"
  | "계좌"
  | "현금"
  | "";

export interface SpaceSettings {
  year: SupportedYear;
  startYear: number;
  startMonth: number;
  monthStartDay: number;
  users: string[];
  incomeCategory: MainCategory | null;
  savingsCategory: MainCategory | null;
  fixedExpenseCategory: MainCategory | null;
  variableExpenseCategories: MainCategory[];
  paymentMethods: PaymentMethod[];
}

export interface Transaction {
  date: string;
  content: string;
  amount: number;
  mainCategory: string;
  subCategory: string;
  paymentMethod: string;
  user: string;
  actualCard: string;
  rowIndex: number;
}

export interface MonthlyTab {
  tabName: string;
  periodStart: Date;
  periodEnd: Date;
}

export interface TransactionInput {
  date: string;          // "yy-mm-dd"
  content: string;
  amount: number;        // 원 단위 정수
  mainCategory: string;
  subCategory: string;
  paymentMethod: string;
  user: string;
  actualCard?: string;   // 간편결제일 때만
}
