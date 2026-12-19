// Windows WebView2 in a disposable, offscreen WinForms host. Never attaches to another profile.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

export async function webview(out, run) {
  const dir = await mkdtemp(resolve(out, "webview-"));
  const host = String.raw`
$ErrorActionPreference = 'Stop'
$sdk = $env:WEBVIEW2_SDK_DIR
if (!$sdk) { $sdk = "$env:ProgramFiles\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin" }
$env:Path = "$sdk;$env:Path"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Path "$sdk\Microsoft.Web.WebView2.Core.dll"
Add-Type -Path "$sdk\Microsoft.Web.WebView2.WinForms.dll"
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
  $view.Source = [Uri]'about:blank#task59'
  $stop = Join-Path $env:WEBVIEW2_USER_DATA_FOLDER 'stop'
  $hide = Join-Path $env:WEBVIEW2_USER_DATA_FOLDER 'background'
  $deadline = [DateTime]::UtcNow.AddMinutes(3)
  while (!(Test-Path -LiteralPath $stop) -and [DateTime]::UtcNow -lt $deadline) {
    $visible = !(Test-Path -LiteralPath $hide)
    if ($view.Visible -ne $visible) { $view.Visible = $visible }
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 15
  }
} finally {
  $view.Dispose()
  $form.Dispose()
}`;
  const child = spawn("powershell.exe", ["-NoProfile","-STA","-Command",host], {
    windowsHide:true, stdio:["ignore","ignore","inherit"],
    env:{...process.env, WEBVIEW2_USER_DATA_FOLDER:dir, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:"--remote-debugging-port=0"},
  });
  const closed = once(child, "close");
  let browser;
  try {
    let port;
    for (let i = 0; i < 180 && child.exitCode === null; i++) {
      try {
        port = Number((await readFile(resolve(dir,"EBWebView","DevToolsActivePort"),"utf8")).split("\n")[0]);
        if (port) break;
      } catch (e) { if (e.code !== "ENOENT") throw e; }
      await delay(150);
    }
    if (!port) throw new Error("WebView2 did not expose a local test port");
    // Keep native WinForms visibility. Playwright's default focus override masks backgrounding.
    browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {noDefaults:true});
    const ctx = browser.contexts()[0];
    const page = ctx.pages()[0] ?? await ctx.waitForEvent("page", {timeout:10000});
    await page.waitForURL("about:blank#task59", {timeout:10000});
    const marker = resolve(dir, "background");
    return await run(page, async () => {
      await writeFile(marker, "");
      await delay(600);
      await rm(marker);
    });
  } finally {
    await browser?.close();
    await writeFile(resolve(dir,"stop"), "");
    await closed;
    await rm(dir, {recursive:true, force:true, maxRetries:8, retryDelay:300});
  }
}
