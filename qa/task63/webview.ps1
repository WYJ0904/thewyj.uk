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
  $data = Join-Path (Get-Location) ('.wrangler\task63\webview\wv-' + [Guid]::NewGuid().ToString())
  $instance = Wait-ViewResult ([Microsoft.Web.WebView2.Core.CoreWebView2Environment]::CreateAsync($null,$data,$null))
  Wait-ViewResult ($view.EnsureCoreWebView2Async($instance)) | Out-Null
  $view.CoreWebView2.Navigate("$Origin/login")
  function Invoke-ViewScript([string] $Source) {
    $json = Wait-ViewResult ($view.ExecuteScriptAsync($Source))
    if ($json -and $json -ne 'null') { return ($json | ConvertFrom-Json) }
  }
  function Wait-ViewCondition([string] $Condition) {
    $deadline = [DateTime]::UtcNow.AddSeconds(35)
    do {
      [System.Windows.Forms.Application]::DoEvents()
      Start-Sleep -Milliseconds 70
      if ([DateTime]::UtcNow -gt $deadline) { throw "WebView2 condition failed $Condition" }
    } until (Invoke-ViewScript $Condition)
  }
  Wait-ViewCondition "document.documentElement.dataset.bootState==='ready' && !!document.getElementById('usernameInput')"
  $secret = [Console]::ReadLine() | ConvertTo-Json -Compress
  Invoke-ViewScript "document.querySelector('#usernameInput').value='aeris37a'; document.querySelector('#secretInput').value=$secret; document.querySelector('#loginSubmitBtn').click()" | Out-Null
  Wait-ViewCondition "document.querySelector('#accountBadge')?.textContent.includes('aeris37a')"
  $view.CoreWebView2.Navigate("$Origin/finance")
  Wait-ViewCondition "location.pathname==='/finance' && document.getElementById('financeTabLedger')?.getClientRects().length>0"
  Invoke-ViewScript "document.getElementById('financeTabLedger').click()" | Out-Null
  Wait-ViewCondition "document.querySelectorAll('[data-finance-transaction]').length===100 && document.getElementById('financeSyncStatus').dataset.tone==='success'"
  Invoke-ViewScript "document.querySelector('[data-finance-transaction]').scrollIntoView({block:'center',behavior:'instant'})" | Out-Null
  Wait-ViewCondition "!document.querySelector('[data-flip-moving]')"
  $test = @'
    const list = document.querySelector("#financeTransactionList");
    const field = document.querySelector("#financeDirectionFilter");
    const change = v => {
      field.value=v;
      field.dispatchEvent(new Event("change",{bubbles:true}));
      return list.querySelectorAll("[data-flip-moving]").length;
    };
    window.result = {version:navigator.userAgent,width:innerWidth,rows:list.childElementCount,
      moving:change("expense"),first:list.firstElementChild.dataset.financeTransaction};
'@
  Invoke-ViewScript $test | Out-Null
  Wait-ViewCondition "window.result && !document.querySelector('[data-flip-moving]')"
  $resultData = Invoke-ViewScript "document.documentElement.dataset.androidReducedMotion='true'; result.rest=list.querySelectorAll('[data-flip-moving]').length; result.reduced=change(''); result"
  $resultData | ConvertTo-Json | Set-Content -Encoding UTF8 -LiteralPath $Result
} finally {
  $view.Dispose()
  $form.Dispose()
}
