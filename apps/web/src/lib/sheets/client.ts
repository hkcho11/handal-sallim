import "server-only";
import { google } from "googleapis";
import type { sheets_v4 } from "googleapis";

interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
}

let cachedClient: sheets_v4.Sheets | null = null;

export function getSheetsClient(): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;

  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!json) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON 환경변수가 설정되지 않았습니다");
  }

  const { client_email, private_key } = JSON.parse(json) as ServiceAccountCredentials;

  const auth = new google.auth.JWT({
    email: client_email,
    key: private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  cachedClient = google.sheets({ version: "v4", auth });
  return cachedClient;
}
