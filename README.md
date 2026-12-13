# 한달살림

샛별가계부(구글시트)를 데이터 소스로 사용하는 모바일 웹앱.
수입·지출·저축 입력 및 대시보드를 제공합니다.

## 구성

- `apps/web`: Next.js App Router, TypeScript 웹
- 데이터: 구글시트 2026·2027 (Google Sheets API + Service Account)
- 배포: Vercel 무료 티어

## 로컬 실행

```powershell
# 1. .env.local 작성 (.env.local.example 참고)
copy apps\web\.env.local.example apps\web\.env.local
# GOOGLE_SERVICE_ACCOUNT_JSON, SHEET_ID_2026, SHEET_ID_2027 채우기

# 2. 패키지 설치
npx --yes pnpm@12.10.1 --dir apps/web install --frozen-lockfile

# 3. 개발 서버 시작
npx --yes pnpm@12.10.1 --dir apps/web run dev
```

웹: http://localhost:3000

## 검사

```powershell
npx --yes pnpm@12.10.1 --dir apps/web run format:check
npx --yes pnpm@12.10.1 --dir apps/web run lint
npx --yes pnpm@12.10.1 --dir apps/web run typecheck
npx --yes pnpm@12.10.1 --dir apps/web run build
```

## Google Service Account 설정

1. Google Cloud Console → Google Sheets API 활성화
2. IAM → 서비스 계정 생성 → JSON 키 다운로드
3. 샛별가계부 2026·2027 시트에 서비스 계정 이메일을 편집자로 추가
4. JSON 내용을 한 줄로 직렬화해 `GOOGLE_SERVICE_ACCOUNT_JSON` 환경변수에 설정
   ```powershell
   # JSON 파일을 한 줄 문자열로 변환하는 방법
   (Get-Content service-account.json -Raw) -replace "`r`n","" -replace "`n",""
   ```

## 기획

기획서: `docs/PRD.md`
