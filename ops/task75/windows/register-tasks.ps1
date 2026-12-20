<#
.SYNOPSIS
  Template generator for Aeris Task75 Windows Task Scheduler jobs.
  Does NOT auto-register or enable tasks unless explicitly invoked with -Apply.
  Auto-cleanup remains formally disabled (T75_ENABLE_AUTO_CLEANUP=false).
#>
[CmdletBinding(SupportsShouldProcess=$true)]
param(
  [string]$RepoRoot = "",
  [switch]$Apply
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
  $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
}

$tasks = @(
  @{ Name = 'Aeris-Task75-DailyFull'; Trigger = 'Daily at 03:00 (Asia/Shanghai)'; Args = '-B scripts/task75/run.py daily' },
  @{ Name = 'Aeris-Task75-HourlyFinance'; Trigger = 'Hourly at :05 UTC'; Args = '-B scripts/task75/ops_cli.py scheduler-status' },
  @{ Name = 'Aeris-Task75-BiweeklyDrill'; Trigger = 'Days 1 and 15 at 04:00 (Asia/Shanghai)'; Args = '-B scripts/task75/ops_cli.py task74-export --format json' }
)

Write-Output "Task75 Windows Scheduler Plan (auto-cleanup DISABLED, production promotion DISABLED):"
foreach ($t in $tasks) {
  Write-Output ("  - {0} | {1} | py -3 {2}" -f $t.Name, $t.Trigger, $t.Args)
}

if (-not $Apply) {
  Write-Output "Dry-run complete. No scheduled tasks were created or enabled."
  exit 0
}

Write-Error "Production scheduler activation requires owner approval and unattended Drive credentials. Refusing automatic registration."
exit 1
