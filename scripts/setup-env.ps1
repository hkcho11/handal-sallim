# 사용법: .\scripts\setup-env.ps1 -JsonPath "C:\path\to\service-account.json"
param(
    [Parameter(Mandatory=$true)]
    [string]$JsonPath
)

$envFile = "apps\web\.env.local"
$exampleFile = "apps\web\.env.local.example"

if (-not (Test-Path $JsonPath)) {
    Write-Error "JSON 파일을 찾을 수 없습니다: $JsonPath"
    exit 1
}

# JSON을 한 줄 문자열로 변환 (줄바꿈 제거)
$jsonRaw = Get-Content $JsonPath -Raw -Encoding UTF8
$jsonOneLine = ($jsonRaw -replace "`r`n", "" -replace "`n", "" -replace "`r", "").Trim()

# 유효한 JSON인지 확인
try {
    $null = $jsonOneLine | ConvertFrom-Json
} catch {
    Write-Error "유효한 JSON 파일이 아닙니다."
    exit 1
}

# 서비스 계정 이메일 출력
$email = ($jsonOneLine | ConvertFrom-Json).client_email
Write-Host ""
Write-Host "서비스 계정 이메일:" -ForegroundColor Cyan
Write-Host "  $email" -ForegroundColor Yellow
Write-Host ""
Write-Host "이 이메일을 아래 두 구글시트에 편집자로 추가하세요:" -ForegroundColor Cyan
Write-Host "  - 샛별가계부 2026: https://docs.google.com/spreadsheets/d/1nuxkijV45Hhigf3ByeULWDHF9hySjBycmL3-SQEpU5c"
Write-Host "  - 샛별가계부 2027: https://docs.google.com/spreadsheets/d/1zPFHC66P_PNhbUg8GubknOOOW8Ys8IMQ7aPUVZO3-O4"
Write-Host ""

# 이미 추가했는지 확인
$confirm = Read-Host "두 시트에 모두 추가하셨나요? (y/n)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "시트 공유 후 다시 실행해주세요." -ForegroundColor Yellow
    exit 0
}

# .env.local 작성
$envContent = @"
GOOGLE_SERVICE_ACCOUNT_JSON=$jsonOneLine
SHEET_ID_2026=1nuxkijV45Hhigf3ByeULWDHF9hySjBycmL3-SQEpU5c
SHEET_ID_2027=1zPFHC66P_PNhbUg8GubknOOOW8Ys8IMQ7aPUVZO3-O4
"@

Set-Content -Path $envFile -Value $envContent -Encoding UTF8 -NoNewline
Write-Host ".env.local 생성 완료: $envFile" -ForegroundColor Green
Write-Host ""
Write-Host "연결 테스트 중..." -ForegroundColor Cyan
Write-Host "개발 서버가 실행 중이라면 http://localhost:3000/api/debug/settings 에서 확인하세요."
Write-Host ""
Write-Host "서버가 꺼져 있다면:" -ForegroundColor Yellow
Write-Host "  npx --yes pnpm@12.10.1 --dir apps/web run dev"
