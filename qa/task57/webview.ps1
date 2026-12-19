param([string] $Origin, [string] $Result)
$ErrorActionPreference = 'Stop'
if ($Origin -notmatch '^http://127\.0\.0\.1:\d+$') { throw 'Only a loopback fixture is allowed' }
$dir = $env:WEBVIEW2_SDK_DIR
if (!$dir) { $dir = "$env:ProgramFiles\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin" }
$env:Path = "$dir;$env:Path"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Path "$dir\Microsoft.Web.WebView2.Core.dll"
Add-Type -Path "$dir\Microsoft.Web.WebView2.WinForms.dll"
function Wait-ViewResult($Task) {
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  while (!$Task.IsCompleted) {
    if ([DateTime]::UtcNow -gt $deadline) {throw 'WebView timeout'}
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 20
  }
  return $Task.GetAwaiter().GetResult()
}
$form = New-Object System.Windows.Forms.Form
$form.ShowInTaskbar = $false
$form.StartPosition = 'Manual'
$form.Location = New-Object System.Drawing.Point(-12000,-12000)
$form.ClientSize = New-Object System.Drawing.Size(420,820)
$view = New-Object Microsoft.Web.WebView2.WinForms.WebView2
$view.Dock = 'Fill'
$form.Controls.Add($view)
try {
  $form.Show()
  $data = Join-Path (Get-Location) ('.wrangler\task57\wv-' + [Guid]::NewGuid().ToString())
  $instance = Wait-ViewResult ([Microsoft.Web.WebView2.Core.CoreWebView2Environment]::CreateAsync($null,$data,$null))
  Wait-ViewResult ($view.EnsureCoreWebView2Async($instance)) | Out-Null
  $view.CoreWebView2.Navigate("$Origin/login")
  $results = @()
  foreach ($id in @('loginSubmitBtn','registerForm')) {
    $deadline = [DateTime]::UtcNow.AddSeconds(50)
    do {
      if ([DateTime]::UtcNow -gt $deadline) {throw "Missing $id"}
      [System.Windows.Forms.Application]::DoEvents()
      Start-Sleep -Milliseconds 80
      $json = Wait-ViewResult ($view.ExecuteScriptAsync("document.documentElement.dataset.bootState==='ready' && document.getElementById('$id')?.getClientRects().length>0 ? {path:location.pathname,version:navigator.userAgent,policy:document.documentElement.dataset.interfacePolicy,ms:performance.now(),width:innerWidth} : null"))
    } until ($json -and $json -ne 'null')
    $results += ($json | ConvertFrom-Json)
    if ($id -eq 'loginSubmitBtn') {
      Wait-ViewResult ($view.ExecuteScriptAsync("document.getElementById('showRegisterBtn').click()")) | Out-Null
    }
  }
  $results | ConvertTo-Json | Set-Content -Encoding UTF8 -LiteralPath $Result
} finally {
  $view.Dispose()
  $form.Dispose()
}
