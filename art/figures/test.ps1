# Renders test pictures one after the other, inside the limit of quiet.ps1: takes one of its places and waits while a game needs the card.
#   powershell -File art/figures/test.ps1 gatorking:0idle0,0windA5
param([string]$What)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path; $cache = Join-Path $here 'cache'; $req = Join-Path $cache 'test.req'; $allow = Join-Path $cache 'allow.txt'; $log = Join-Path $cache 'test.log'
if (Test-Path $req) { 'another test is running'; exit 1 }
Set-Content $req $PID
try {
  $end = (Get-Date).AddMinutes(8)
  do { Start-Sleep 10; $n = if (Test-Path $allow) { [int](Get-Content $allow) } else { 1 } } while ($n -lt 1 -and (Get-Date) -lt $end)
  if ($n -lt 1) { 'a game needs the card, not rendered'; exit 2 }
  $p = Start-Process 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -ArgumentList '--background','--factory-startup','-t','3','--python',('"' + (Join-Path $here 'build.py') + '"'),'--',$What,'--fast' -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $p.PriorityClass = 'Idle'; $p.WaitForExit()
  Get-Content $log, "$log.err" | Select-String '^DONE|art.figures|Error: ' | Select-Object -First 12 | ForEach-Object { $_.Line }
} finally { Remove-Item $req, $log, "$log.err" -Force -Confirm:$false -ErrorAction SilentlyContinue }