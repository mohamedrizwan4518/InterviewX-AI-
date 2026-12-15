# Safe Submission / Backup ZIP Script (Excludes .env, .venv, node_modules, .git, *.db)
param(
    [string]$OutZip = "..\InterviewX-AI-Clean-Submission.zip"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot\..").Path
$tempStage = Join-Path $env:TEMP ("interviewx_stage_" + [guid]::NewGuid().ToString("N").Substring(0, 8))

Write-Host "Staging clean submission without secrets or OS-specific binaries..."
New-Item -ItemType Directory -Path $tempStage -Force | Out-Null

$excludeDirs = @(".git", ".venv", "venv", "node_modules", "__pycache__", ".pytest_cache", "dist", "uploads", ".mypy_cache")
$excludeFiles = @(".env", "*.db", "*.sqlite", "*.sqlite3", "*.log", "*.pyc")

robocopy $root $tempStage /E /XD $excludeDirs /XF $excludeFiles | Out-Null
if ($LASTEXITCODE -ge 8) {
    throw "Robocopy failed with exit code $LASTEXITCODE"
}

$destPath = Join-Path $root $OutZip
if (Test-Path $destPath) { Remove-Item $destPath -Force }
Compress-Archive -Path "$tempStage\*" -DestinationPath $destPath -Force
Remove-Item $tempStage -Recurse -Force

Write-Host "Created clean ZIP safely (no .env included): $destPath"
