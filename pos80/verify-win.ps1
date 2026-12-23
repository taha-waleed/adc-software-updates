# Only run in ephemeral CI. Create a local file port and a disposable print queue.
$ErrorActionPreference='Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {throw 'Requires a GitHub-hosted runner'}
$exe = Join-Path $env:RUNNER_TEMP 'MediLabX.Pos80.10.4.28.exe'
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /optimize+ /target:exe "/out:$exe" pos80\Pos80.cs
if ($LASTEXITCODE -ne 0) { throw 'Windows print helper compilation failed' }
node pos80/qa-windows.cjs $exe
if ($LASTEXITCODE -ne 0) { throw 'Encoding checks failed' }
$port = Join-Path $env:RUNNER_TEMP 'receipt-spool.prn'
Start-Service Spooler
if (Get-Printer -Name 'POS-80' -ErrorAction SilentlyContinue) {throw 'Existing queue must not be touched'}
if (!(Get-PrinterDriver -Name 'Generic / Text Only' -ErrorAction SilentlyContinue)) {
  Add-PrinterDriver -Name 'Generic / Text Only'
}
Add-PrinterPort -Name $port
try {
  Add-Printer -Name 'POS-80' -DriverName 'Generic / Text Only' -PortName $port
  try {
    if ((Get-Printer -Name 'POS-80').PortName -ne $port) {throw 'Not a file port'}
    $env:MLX_CI_CAPTURE='POS-80'
    node pos80/qa-windows.cjs $exe $port
    if ($LASTEXITCODE -ne 0) {throw 'Spooler verification failed'}
  } finally { Remove-Printer -Name 'POS-80' }
} finally { Remove-PrinterPort -Name $port }
