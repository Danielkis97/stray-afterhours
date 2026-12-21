# Renders missing boss frames without getting in the way: at most -Max Blender processes, idle priority, few threads.
# When another program needs the graphics card (a game), they are frozen at once and go on a minute after it is quiet.
#   powershell -File art/figures/quiet.ps1 -Kinds fatcat,ratking [-Max 3] [-Beside 1: how many next to a light game]
param([string]$Kinds, [int]$Max = 3, [int]$Busy = 45, [int]$Some = 5, [int]$Beside = 1, [int]$Hours = 10)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path; $cache = Join-Path $here 'cache'
$exe = 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'
Add-Type -Namespace W -Name Nt -MemberDefinition '[DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr h); [DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h);'
# Workers left over from a stopped run (only ones started by this script: background, --queue).
Get-CimInstance Win32_Process -Filter "Name='blender.exe'" | Where-Object { $_.CommandLine -match '--background' -and $_.CommandLine -match 'build\.py' -and $_.CommandLine -match '--queue' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -Confirm:$false }; Start-Sleep 2
Get-ChildItem $cache -Filter *.lock -ErrorAction SilentlyContinue | Remove-Item -Force -Confirm:$false
$work = @(); $frozen = @{}

# The busiest other program on the 3D engine, in percent. Blender, the desktop itself and video decoding do not count.
function Get-OtherLoad {
  $mine = @($work | ForEach-Object { $_.Id }) + @(Get-Process dwm -ErrorAction SilentlyContinue | ForEach-Object { $_.Id }); $sum = @{}
  foreach ($e in (Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue)) {
    if ($e.Name -match '^pid_(\d+)_.*engtype_(3D|Graphics|Compute)' -and $mine -notcontains [int]$Matches[1]) { $sum[$Matches[1]] += [int]$e.UtilizationPercentage }
  }
  $best = @(0, 0); $game = 0      # the busiest of all, and the busiest that is not a browser (a game)
  foreach ($k in $sum.Keys) {
    if ($sum[$k] -gt $best[0]) { $best = @([int]$sum[$k], [int]$k) }
    if ($sum[$k] -gt $game -and (Get-Process -Id $k -ErrorAction SilentlyContinue).ProcessName -notmatch '^(chrome|msedge|msedgewebview2|firefox|opera|brave)$') { $game = [int]$sum[$k] }
  }
  return @($best[0], $best[1], $game)
}
function Start-Worker {
  $a = @('--background', '--factory-startup', '-t', '3', '--python', ('"' + (Join-Path $here 'build.py') + '"'), '--') + ($Kinds -split ',') + @('--fast', '--queue')
  $n = [guid]::NewGuid().ToString('N').Substring(0, 6)
  $p = Start-Process $exe -ArgumentList $a -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $cache "w$n.log") -RedirectStandardError (Join-Path $cache "e$n.log")
  try { $p.PriorityClass = 'Idle' } catch {}
  return $p
}

$quiet = 0; $calm = 0; $allow = -1; $turn = 0; $start = Get-Date; $done = $false
try {
  while (((Get-Date) - $start).TotalHours -lt $Hours) {
    $o = Get-OtherLoad; $load = $o[0]
    if ($load -ge $Busy) { $quiet = 0 } else { $quiet++ }; if ($o[2] -ge $Some) { $calm = 0 } else { $calm++ }
    $want = if ($quiet -lt 12) { 0 } elseif ($calm -lt 12) { $Beside } elseif ($load -ge $Some) { [Math]::Min(2, $Max) } else { $Max }      # 12 quiet looks are about a minute; two beside a video in the browser
    if ($allow -lt 0 -and $load -lt $Busy) { $quiet = 12; $want = $Beside }
    Set-Content (Join-Path $cache 'allow.txt') $want      # a test picture (test.ps1) takes one of these places, it never comes on top
    if ($want -gt 0 -and (Test-Path (Join-Path $cache 'test.req'))) { $want-- }
    if ($want -ne $allow) { $allow = $want; $who = (Get-Process -Id $o[1] -ErrorAction SilentlyContinue).ProcessName; "$(Get-Date -Format HH:mm:ss) others $load % ($who) -> $allow at once" }
    $ended = @($work | Where-Object { $_.HasExited }); if ($ended.Count) { $done = $true }       # a worker only ends when nothing is left
    $work = @($work | Where-Object { -not $_.HasExited })
    if ($done -and -not $work.Count) { break }
    $turn++
    if ($allow -gt 0 -and $work.Count -gt $allow -and $turn % 30 -eq 0) { $work = @($work[1..($work.Count - 1)]) + @($work[0]) }      # take turns every two minutes, so a paused worker's picture still gets done
    for ($i = 0; $i -lt $work.Count; $i++) {
      $p = $work[$i]
      if ($i -ge $allow -and -not $frozen[$p.Id]) { [void][W.Nt]::NtSuspendProcess($p.Handle); $frozen[$p.Id] = 1 }
      elseif ($i -lt $allow -and $frozen[$p.Id]) { [void][W.Nt]::NtResumeProcess($p.Handle); $frozen.Remove($p.Id) }
    }
    if (-not $done -and $work.Count -lt $allow) { $work += Start-Worker }
    Start-Sleep -Seconds 4
  }
} finally { foreach ($p in $work) { if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -Confirm:$false } } }
$err = Get-ChildItem $cache -Filter *.log | Select-String -Pattern 'Error:|build\.py|figures.*line' | Select-Object -First 8 | ForEach-Object { $_.Line }
if ($err) { $err }; foreach ($k in ($Kinds -split ',')) { "READY $k " + @(Get-ChildItem $cache -Filter "$k-*.json").Count }
Get-ChildItem $cache -Filter *.log | Remove-Item -Force -Confirm:$false
