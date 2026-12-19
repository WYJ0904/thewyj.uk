# Run via browser.mjs webview. The synthetic login is supplied over stdin.
param([string]$Origin, [string]$Result)
$ErrorActionPreference = 'Stop'
if ($Origin -notmatch '^http://127\.0\.0\.1:\d+$') { throw 'Only the local fixture is allowed' }
$dir = $env:WEBVIEW2_SDK_DIR
if (!$dir) { $dir = "$env:ProgramFiles\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin" }
$env:Path = "$dir;$env:Path"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Path "$dir\Microsoft.Web.WebView2.Core.dll"
Add-Type -Path "$dir\Microsoft.Web.WebView2.WinForms.dll"
function Wait-ViewTask($Task) {
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  while (!$Task.IsCompleted) {
    if ([DateTime]::UtcNow -gt $deadline) { throw 'WebView timeout' }
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 10
  }
  return $Task.GetAwaiter().GetResult()
}
function Invoke-ViewScript([string]$Code) {
  $value = Wait-ViewTask ($view.ExecuteScriptAsync($Code))
  if ($value) { return $value | ConvertFrom-Json }
}
function Wait-ViewState([string]$Condition) {
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  do {
    if ([DateTime]::UtcNow -gt $deadline) {
      Invoke-ViewScript "({path:location.pathname,boot:document.documentElement.dataset.bootState,subview:document.querySelector('#financeWorkspace')?.dataset.financeActiveTab,rows:document.querySelectorAll('.finance-transaction').length})" | Write-Output
      throw "Missing $Condition"
    }
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 80
  } until (Invoke-ViewScript "Boolean($Condition)")
}
function Send-ViewTouch($Kind,$Points) {
  $inputJson = @{type=$Kind; touchPoints=$Points} | ConvertTo-Json -Depth 4 -Compress
  Wait-ViewTask ($view.CoreWebView2.CallDevToolsProtocolMethodAsync('Input.dispatchTouchEvent',$inputJson)) | Out-Null
}
function Test-RowSwipe([string]$Selector) {
  Wait-ViewState "document.querySelector('$Selector')?.getClientRects().length"
  Invoke-ViewScript "document.querySelector('$Selector').scrollIntoView({block:'center',behavior:'instant'})" | Out-Null
  Start-Sleep -Milliseconds 500
  $pt = Invoke-ViewScript "(()=>{const r=document.querySelector('$Selector').getBoundingClientRect();return {x:r.left+r.width*.6,y:r.top+32}})()"
  Send-ViewTouch 'touchStart' @(@{x=$pt.x; y=$pt.y})
  foreach ($delta in @(12,34,60,95,115)) {
    Send-ViewTouch 'touchMove' @(@{x=($pt.x-$delta); y=$pt.y})
  }
  Send-ViewTouch 'touchEnd' @()
  Wait-ViewState "document.querySelector('$Selector .swipe-action:enabled')"
  $item = Invoke-ViewScript "(()=>{const b=document.querySelector('.swipe-action');return {label:b.textContent,width:b.offsetWidth,count:document.querySelectorAll('.swipe-action').length}})()"
  if ($item.width -lt 44 -or $item.count -ne 1) { throw 'Incorrect button geometry or count' }
  return $item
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
  $data = Join-Path (Get-Location) ('.wrangler\task64\wv-' + [Guid]::NewGuid().ToString())
  $instance = Wait-ViewTask ([Microsoft.Web.WebView2.Core.CoreWebView2Environment]::CreateAsync($null,$data,$null))
  Wait-ViewTask ($view.EnsureCoreWebView2Async($instance)) | Out-Null
  $view.CoreWebView2.Navigate("$Origin/login")
  Wait-ViewState "document.documentElement.dataset.bootState==='ready' && document.querySelector('#loginSubmitBtn')?.offsetWidth"
  $secret = [Console]::ReadLine() | ConvertTo-Json -Compress
  Invoke-ViewScript "document.querySelector('#usernameInput').value='aeris37a';document.querySelector('#secretInput').value=$secret;document.querySelector('#loginSubmitBtn').click()"
  Wait-ViewState "document.querySelector('#accountBadge')?.textContent.includes('aeris37a')"
  Invoke-ViewScript "document.querySelector('#notificationBellBtn').click()"
  Wait-ViewState "document.querySelector('.nc-item') && document.querySelector('[data-nc-progress]').hidden"
  $notice = Test-RowSwipe '#task27Inbox .nc-item'
  Invoke-ViewScript "document.querySelector('#task27Inbox [data-task27-close]').click()"
  Wait-ViewState "!document.querySelector('.swipe-action')"
  $view.CoreWebView2.Navigate("$Origin/finance")
  Wait-ViewState "location.pathname==='/finance' && document.documentElement.dataset.bootState==='ready' && document.querySelector('#financeTabLedger')?.offsetWidth"
  Invoke-ViewScript "document.querySelector('#financeTabLedger').click()"
  Wait-ViewState "document.querySelector('#financePanelLedger')?.offsetWidth"
  $ledger = Test-RowSwipe '#financeTransactionList .finance-transaction'
  Invoke-ViewScript "document.querySelector('.swipe-action').click()"
  Wait-ViewState "document.querySelector('#financeTransactionModal')?.offsetWidth && document.querySelector('#financeTransactionId')?.value && !document.querySelector('.swipe-action')"
  @{version=$instance.BrowserVersionString; width=(Invoke-ViewScript 'innerWidth'); notice=$notice; ledger=$ledger; edited=$true} |
    ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $Result -Encoding UTF8
} finally {
  $view.Dispose()
  $form.Dispose()
}
