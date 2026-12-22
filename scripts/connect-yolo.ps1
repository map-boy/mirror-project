# Connects the app to YOLO on Hugging Face. For tests with your own pictures only.
# Run: powershell -ExecutionPolicy Bypass -File scripts\connect-yolo.ps1
# It checks your token, then saves it in .env on this computer. It never shows the token.
param([string]$Space = 'https://map-boy-womirror-vision.hf.space')

$file = Join-Path (Split-Path -Parent $PSScriptRoot) '.env'
$secret = Read-Host 'Paste your Hugging Face READ token (it stays hidden), then press Enter' -AsSecureString
$token = (New-Object System.Net.NetworkCredential('', $secret)).Password.Trim()
if (-not $token) { Write-Output 'STOPPED: no token.'; exit 1 }

Write-Output 'Asking YOLO. If it is asleep this can take a minute.'
$code = 0
try {
  $code = [int](Invoke-WebRequest "$Space/vision-api/health" -Headers @{ Authorization = "Bearer $token" } -UseBasicParsing -TimeoutSec 90).StatusCode
} catch {
  if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
}
if ($code -in 401, 403, 404) { Write-Output "STOPPED: this token does not open the Space (answer $code). Nothing was saved."; exit 1 }

$lines = @(if (Test-Path -LiteralPath $file) { Get-Content -LiteralPath $file })
$lines = @($lines -notmatch '^VISION_(URL|TOKEN)=') + "VISION_URL=$Space" + "VISION_TOKEN=$token"
[IO.File]::WriteAllLines($file, [string[]]$lines)
if ($code -eq 200) { Write-Output 'OK: YOLO answered. The token is saved in .env on this computer only.' }
else { Write-Output "Saved, but YOLO is not awake yet (answer $code). Wait a minute, then reload the app." }
Write-Output 'Now start the app again: pnpm.cmd dev'
