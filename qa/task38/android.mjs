/** Local, synthetic emulator acceptance only. Run from the repo root, on a free Resource Guard slot. */
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { channel } from "node:diagnostics_channel";
import { mkdirSync, writeFileSync, copyFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const sdk = process.env.ANDROID_HOME;
const dir = path.resolve("android/build/task38");
const avds = path.join(dir, "avd");
const out = path.join(dir, "run-" + Date.now());
const apk = path.resolve("android/app/build/outputs/apk");
const app = "uk.thewyj.app.qa.task38.debug";
const port = 19338;
const run = (file, args, opts) => execFileSync(file, args, {
  encoding: "utf8", stdio: "pipe", windowsHide: true, timeout: 30000, ...opts,
});
const until = async (name, condition, timeout = 30000) => {
  const end = Date.now() + timeout;
  do {
    const value = await condition();
    if (value) return value;
    await wait(200);
  } while (Date.now() < end);
  throw new Error("Timeout: " + name);
};

// Trust a temporary loopback certificate only in this debug build. The private
// key travels over an anonymous pipe and is never stored on disk.
export function loopback() {
  const pem = run("pwsh.exe", ["-NoProfile", "-NonInteractive", "-Command", [
    "$ErrorActionPreference='Stop'",
    "$rsa=[Security.Cryptography.RSA]::Create(2048)",
    "$req=[Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=Aeris QA', $rsa, 'SHA256', [Security.Cryptography.RSASignaturePadding]::Pkcs1)",
    "$san=[Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()",
    "$san.AddIpAddress([Net.IPAddress]::Loopback)",
    "$req.CertificateExtensions.Add($san.Build())",
    "$req.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true,$false,0,$true))",
    "$cert=$req.CreateSelfSigned([DateTimeOffset]::Now.AddMinutes(-30),[DateTimeOffset]::Now.AddDays(1))",
    "$cert.ExportCertificatePem()",
    "$rsa.ExportPkcs8PrivateKeyPem()",
  ].join(";")]);
  const start = pem.indexOf("-----BEGIN PRIVATE");
  assert(start > 0);
  return { cert: pem.slice(0, start), key: pem.slice(start) };
}

export function build() {
  const { key, cert } = loopback();
  mkdirSync(path.join(out, "res/raw"), { recursive: true });
  mkdirSync(path.join(out, "res/xml"), { recursive: true });
  mkdirSync(path.join(out, "res/values"), { recursive: true });
  writeFileSync(path.join(out, "res/raw/aeris_qa_ca.pem"), cert);
  copyFileSync("android/app/src/debug/res/values/strings.xml", path.join(out, "res/values/strings.xml"));
  copyFileSync("qa/aeris/d01/host/res/xml/aeris_qa_network_security.xml", path.join(out, "res/xml/network_security_config.xml"));
  const init = path.join(out, "debug.init.gradle");
  writeFileSync(init, [
    "allprojects { p -> if (p.path == ':app') { p.plugins.withId('com.android.application') {",
    "  p.androidComponents.finalizeDsl { dsl ->",
    "    dsl.buildTypes.getByName('debug').applicationIdSuffix = '.qa.task38.debug'",
    "    dsl.sourceSets.getByName('debug').res.setSrcDirs([new File(System.getProperty('room.qa'), 'res')])",
    "  }",
    "} } }",
  ].join("\n"));
  console.log("Debug build", out);
  run("cmd.exe", ["/d", "/c", "gradlew.bat", "--no-daemon", "--no-parallel", "--max-workers=2",
    "-I", init, "-Droom.qa=" + out, "-PTHEWYJ_BASE_URL=https://127.0.0.1:" + port,
    ":app:assembleDebug", ":app:assembleDebugAndroidTest"],
  { cwd: "android", stdio: "inherit", timeout: 600000 });
  return { key, cert };
}

export async function exercise(api, tls) {
  assert([30, 36].includes(api));
  const name = "aeris-task38-api" + api + (api === 30 && process.argv.includes("--stock") ? "-stock" : "");
  const sdkHome = api === 30 && existsSync(path.join(dir, "sdk30/system-images/android-30")) ? path.join(dir, "sdk30") : sdk;
  const serial = "emulator-" + (api === 30 ? 5582 : 5578);
  const adbPath = path.join(sdk, "platform-tools/adb.exe");
  const adb = (...args) => run(adbPath, ["-s", serial, ...args]);
  const shell = (...args) => adb("shell", ...args);
  assert(existsSync(path.join(avds, name + ".ini")), "Create this task's dedicated AVD first");
  assert(!run(adbPath, ["devices"]).includes(serial), "Emulator port is in use");
  const base = path.join(out, "api" + api);
  mkdirSync(base, { recursive: true });
  const report = { api, passes: [] };
  const save = () => writeFileSync(path.join(base, "checks.json"), JSON.stringify(report, null, 2));
  const pass = label => { report.passes.push(label); console.log("PASS", api, label); save(); };
  const completed = channel("http.server.response.finish");
  function recordLogin({ request, response }) {
    if (request.url === "/api/app/login") {
      report.nativeLogin = response.statusCode;
      console.log("Android login HTTP", response.statusCode);
      save();
    }
  }
  const proc = spawn(path.join(sdkHome, "emulator/emulator.exe"),
    ["-avd", name, "-port", serial.split("-")[1], "-no-window", "-no-snapshot", "-no-boot-anim", "-no-audio",
      "-no-metrics", "-cores", "2", "-gpu", "swiftshader", "-feature", "-Vulkan", "-camera-back", "none", "-memory", "3072"], {
      windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ANDROID_AVD_HOME: avds, ANDROID_HOME: sdkHome, ANDROID_SDK_ROOT: sdkHome,
        VK_LOADER_LAYERS_DISABLE: "~implicit~" },
    });
  const diagnostic = data => {
    for (const line of String(data).split(/\r?\n/)) {
      if (/error|failed|panic|WHPX|boot completed|warning|invalid|unable|cannot|unknown option|crash/i.test(line) && !/token|password|cookie|key|secret/i.test(line)) console.log(line.slice(0, 200));
    }
  };
  proc.stderr.on("data", diagnostic);
  proc.stdout.on("data", diagnostic);
  let owned = false, installed = false, reverse = false, site, browser, web, forward;
  try {
    await until("boot", () => {
      assert(proc.exitCode == null, "Emulator exited with " + proc.exitCode);
      try { return shell("getprop", "sys.boot_completed").trim() === "1"; } catch { return false; }
    }, 180000);
    assert.equal(adb("emu", "avd", "name").split(/\r?\n/)[0].trim(), name);
    assert.equal(shell("getprop", "ro.kernel.qemu").trim(), "1");
    assert.equal(Number(shell("getprop", "ro.build.version.sdk")), api);
    owned = true;
    shell("wm", "size", "720x1520");
    shell("wm", "density", "300");
    shell("input", "keyevent", "KEYCODE_WAKEUP");
    shell("wm", "dismiss-keyguard");
    shell("settings", "put", "secure", "show_ime_with_hard_keyboard", "1");
    // Wait for the actual home surface on the dedicated cold-booted AVD.
    await until("Launcher ready", () => shell("dumpsys", "window").split("\n")
      .some(line => line.includes("mCurrentFocus") && /launcher|com.android.systemui/i.test(line)), 90000);
    const provider = () => shell("dumpsys", "webviewupdate").match(/Current WebView package[^\n]+/)?.[0].trim();
    report.webView = provider();
    // Only on this dedicated emulator, and only the exact signed packages
    // extracted and verified from Google's API 36 r7 image. See ANDROID.md.
    const webViewDir = path.join(dir, "official-webview");
    if (api === 30 && !process.argv.includes("--stock") && report.webView?.includes("83.0.4103.106") && existsSync(webViewDir)) {
      report.previousWebView = report.webView;
      for (const [file, hash] of [
        ["library-TrichromeLibrary.apk", "2a58eda6dd7239f1fcff7efeb8835f973d52539c237fc5c65aacfa833259069d"],
        ["data-WebViewGoogle.apk", "f369ca9e7dabe828e2c3a1419d4e1bc165bf75ea98093f8e790e1949818409ce"],
      ]) {
        const target = path.join(webViewDir, file);
        assert.equal(createHash("sha256").update(readFileSync(target)).digest("hex"), hash);
        if (file.startsWith("library-") && shell("dumpsys", "package", "libraries").includes("com.google.android.trichromelibrary version=694313738")) continue;
        assert.match(run(adbPath, ["-s", serial, "install", "-r", "--no-incremental", target], { timeout: 120000 }), /Success/);
        shell("sync");
      }
      report.webView = await until("Updated system WebView", () => {
        const current = provider();
        return current?.includes("133.0.6943.137") && current;
      });
      pass("Signed WebView package update");
    }
    console.log(report.webView);
    for (const file of ["debug/app-debug.apk", "androidTest/debug/app-debug-androidTest.apk"]) {
      assert.match(run(adbPath, ["-s", serial, "install", "-r", path.join(apk, file)], { timeout: 120000 }), /Success/);
    }
    installed = true;
    assert.match(shell("pm", "clear", app), /Success/);
    pass("Dedicated AVD and debug packages");
    const systemUi = shell("dumpsys", "window").split("\n").find(s => s.includes("mCurrentFocus"));
    if (systemUi?.includes("Application Not Responding: com.android.systemui")) {
      const popup = nodes();
      const button = popup.find(n => /text="(Wait|等待)"|resource-id="android:id\/aerr_wait"/.test(n));
      const [,l,t,r,b] = button.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
      shell("input","tap",String((Number(l)+Number(r))>>1),String((Number(t)+Number(b))>>1));
      await until("System UI available", () => !shell("dumpsys", "window").includes("Application Not Responding: com.android.systemui"));
    }
    function nodes() {
      return [...adb("exec-out","uiautomator","dump","/dev/tty").matchAll(/<node [^>]+>/g)].map(m=>m[0]);
    }
    const test = run(adbPath, ["-s", serial, "shell", "am", "instrument", "-w", "-e", "class",
      "uk.thewyj.app.core.web.RoomScreenInstrumentedTest", app + ".test/androidx.test.runner.AndroidJUnitRunner"], { timeout: 160000 });
    writeFileSync(path.join(base, "instrumentation.log"), test);
    if (/OK \(2 tests\)/.test(test)) pass("Native window, lifecycle, screenshot and IndexedDB instrumentation");
    else console.error(test.slice(-1500));
    site = await fixture({ port, tls });
    completed.subscribe(recordLogin);
    assert.equal(site.origin, "https://127.0.0.1:" + port);
    adb("reverse", "tcp:" + port, "tcp:" + port);
    reverse = true;
    const launch = () => shell("am", "start", "-W", "-n", app + "/uk.thewyj.app.MainActivity");
    function bounds(node) {
      assert(node, "Missing native UI node");
      return node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number);
    }
    const tap = (x, y) => shell("input", "tap", String(Math.floor(x)), String(Math.floor(y)));
    const touch = node => {
      const [l,t,r,b] = bounds(node);
      tap((l+r)/2, (t+b)/2);
    };
    const ime = () => /mInputShown=true/.test(shell("dumpsys", "input_method"));
    const back = () => shell("input", "keyevent", "4");
    const type = async value => {
      assert(/^[\w!-]+$/.test(value));
      await wait(600);
      run(adbPath, ["-s", serial, "shell", "-T"], { input: "input text '" + value + "'\n" });
      if (ime()) back();
      await wait(500);
    };
    launch();
    const login = await until("Android sign-in screen", () => {
      const fields = nodes().filter(n => n.includes('class="android.widget.EditText"'));
      if (fields.length === 2) return fields;
    });
    touch(login[0]);
    await type("roompeer38");
    const filled = nodes().filter(n => n.includes('class="android.widget.EditText"'));
    assert(filled[0]?.includes("roompeer38"), "Username input did not reach the native field");
    touch(filled[1]);
    await type(site.password);
    const form = nodes();
    const submit = form.find(n => n.includes('text="安全登录"'));
    assert(submit?.includes('enabled="true"'), "Native submit is not enabled");
    touch(submit);
    await until("Native login HTTP response", () => report.nativeLogin);
    assert.equal(report.nativeLogin, 200);
    if (process.argv.includes("--stock")) {
      assert.match(report.webView, /83\.0\.4103\.106/);
      await until("Native WebView upgrade message", () => nodes().some(n => n.includes("更新 Android System WebView")));
      await wait(4500);
      assert(nodes().some(n => n.includes("更新 Android System WebView")));
      writeFileSync(path.join(base, "upgrade-hint.png"), run(adbPath, ["-s", serial, "exec-out", "screencap", "-p"],
        { encoding: null, maxBuffer: 6400000 }));
      pass("Unsupported WebView upgrade message remains visible");
      assert.match(test, /OK \(2 tests\)/);
      return;
    }
    const pid = shell("pidof", app).trim();
    assert(/^\d+$/.test(pid));
    forward = adb("forward", "tcp:0", "localabstract:webview_devtools_remote_" + pid).trim();
    let viewport;
    const connect = async () => {
      web?.close();
      const target = await until("Debug WebView page", async () => {
        let pages;
        try { pages = await (await fetch("http://127.0.0.1:" + forward + "/json/list")).json(); }
        catch (error) {
          if (error.cause?.code === "UND_ERR_SOCKET" || error.cause?.code === "ECONNRESET") return false;
          throw error;
        }
        return pages.find(p => p.type === "page" && p.url.startsWith(site.origin + "/"));
      });
      viewport = JSON.parse(target.description || "{}");
      web = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => { web.onopen = resolve; web.onerror = reject; });
    };
    await connect();
    pass("Native login and authenticated WebView");
    let id = 0;
    const cdp = (method, params = {}) => new Promise((resolve, reject) => {
      const seq = ++id;
      const timer = setTimeout(() => reject(Error(method + " timeout")), 10000);
      const socket = web;
      function receive(event) {
        const data = JSON.parse(event.data);
        if (data.id !== seq) return;
        socket.removeEventListener("message", receive);
        clearTimeout(timer);
        if (data.error) reject(Error(method + " failed"));
        else resolve(data.result);
      }
      socket.addEventListener("message", receive);
      socket.send(JSON.stringify({ id: seq, method, params }));
    });
    const js = async expression => {
      const data = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (data.exceptionDetails) throw Error("WebView evaluation failed at step " + id);
      return data.result.value;
    };
    const shown = selector => until(selector, () => js("!!document.querySelector('" + selector + "')?.getClientRects().length"));
    const click = selector => js("document.querySelector('" + selector + "').click()");
    const has = text => until("Android message", () => js("document.querySelector('#roomMessages')?.textContent.includes(" + JSON.stringify(text) + ")"));
    const picture = (name, protectedRoom = false) => {
      const file = path.join(base, name + ".png");
      const refusals = () => shell("logcat", "-b", "all", "-d", "-s", "SurfaceFlinger:W")
        .split(/\r?\n/).filter(line => line.includes("FB is protected: PERMISSION_DENIED"));
      const deniedBefore = api === 30 && protectedRoom ? refusals().at(-1) : null;
      const result = spawnSync(adbPath, ["-s", serial, "exec-out", "screencap", "-p"],
        { windowsHide: true, timeout: 20000, maxBuffer: 6400000 });
      if (api === 30 && protectedRoom && !result.stdout.length) {
        const check = spawnSync(adbPath, ["-s", serial, "shell", "-T", "screencap", "-p"], { windowsHide: true, timeout: 20000 });
        assert.equal(check.status, 1);
        assert.equal(check.stdout.length, 0);
        const deniedAfter = refusals().at(-1);
        assert(deniedAfter && deniedAfter !== deniedBefore, "Missing new compositor refusal");
        report.refusals ??= {};
        report.refusals[name] = { status: check.status, bytes: result.stdout.length, event: deniedAfter };
        return null;
      }
      assert.equal(result.status, 0);
      assert.equal(result.stdout.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
      writeFileSync(file, result.stdout);
      return file;
    };
    try {
      await until("SPA ready", () => js("!!window.WYJAndroidNavigation"));
    } catch (startupError) {
      if (api !== 30 || !report.webView?.includes("83.0.4103.106")) throw startupError;
      // Compare the same signed-in emulator and HTTPS origin. Replay only
      // public Pages assets. All API requests stay on the isolated fixture.
      const probes = report.startup = [];
      await cdp("Network.enable");
      await cdp("Network.setBypassServiceWorker", { bypass: true });
      await cdp("Page.enable");
      await cdp("Runtime.enable");
      let probe;
      web.addEventListener("message", async event => {
        const { method, params } = JSON.parse(event.data);
        if (method === "Runtime.exceptionThrown" && probe) {
          const ex = params.exceptionDetails;
          probe.errors.push({ type: ex.exception?.className, file: ex.url?.split("?")[0].split("/").pop(),
            line: ex.lineNumber + 1, column: ex.columnNumber + 1,
            syntax: ex.exception?.description?.match(/^SyntaxError: Unexpected token [^\n]{1,10}/)?.[0] });
          if (!probe.reference && ex.exception?.className === "SyntaxError" && ex.url?.startsWith(site.origin + "/app.js")) {
            await wait(900);
            picture("upgrade-hint");
          }
        }
        if (method !== "Fetch.requestPaused") return;
        const { request, requestId, resourceType } = params;
        const file = resourceType === "Document" ? "index.html" : new URL(request.url).pathname.slice(1);
        if (!probe?.reference || !isAllowedPagesFile(file) || !/\.(html|js)$/.test(file)) {
          return cdp("Fetch.continueRequest", { requestId });
        }
        let body;
        try {
          body = run("git", ["show", probe.reference + ":" + file], { encoding: null, maxBuffer: 6000000 });
        } catch {
          probe.errors.push({ missing: file });
          return cdp("Fetch.failRequest", { requestId, errorReason: "Failed" });
        }
        if (file === "app.js") probe.entryLoaded = true;
        const responseHeaders = [{ name: "Content-Type", value: file.endsWith(".js") ? "text/javascript" : "text/html" }];
        if (file === "index.html") {
          const headers = run("git", ["show", probe.reference + ":_headers"]);
          const csp = headers.match(/Content-Security-Policy: (.+)/)?.[1].trim();
          if (csp) responseHeaders.push({ name: "Content-Security-Policy", value: csp });
        }
        await cdp("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders, body: body.toString("base64") });
      });
      await cdp("Fetch.enable", { patterns: ["Document", "Script"].map(resourceType => ({ urlPattern: site.origin + "/*", resourceType })) });
      for (const reference of [null, "dd8f352", "0e6ad204"]) {
        probe = { reference, errors: [] };
        probes.push(probe);
        await cdp("Page.reload", { ignoreCache: true });
        await wait(3500);
        await until("Document complete", () => js("document.readyState === 'complete'"));
        probe.ready = await js("!!window.WYJAndroidNavigation");
        probe.replaceAll = await js("typeof String.prototype.replaceAll === 'function'");
        console.log("Startup", probe);
        save();
      }
      await cdp("Fetch.disable");
      throw startupError;
    }
    await js("WYJAndroidNavigation.navigate('/tools/temporary-room')");
    await shown("#roomId");
    pass("Android tools route");
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
    const owner = await browser.newPage({ ignoreHTTPSErrors: true, serviceWorkers: "block" });
    await owner.goto(site.origin + "/login");
    await owner.fill("#usernameInput", "roomhost38");
    await owner.fill("#secretInput", site.password);
    await owner.click("#loginSubmitBtn");
    await owner.waitForFunction(() => document.querySelector("#accountBadge")?.textContent.includes("roomhost38"));
    await owner.goto(site.origin + "/tools/temporary-room");
    await owner.fill("#roomTitle", "周末行程");
    await owner.fill("#roomAuthor", "小禾");
    await owner.click("#createTempBtn");
    await owner.locator("#roomChat[open]").waitFor();
    await owner.click("#roomInviteBtn");
    const invite = await owner.inputValue("#roomInviteLink");
    assert(invite.includes("#invite="));
    await owner.click("#closeRoomInfoBtn");
    await js("document.querySelector('#roomId').value=" + JSON.stringify(invite) + ";document.querySelector('#joinRoomAuthor').value='阿言';true");
    await click("#openRoomBtn");
    await shown("#roomChat[open]");
    assert.equal(await js("getComputedStyle(document.querySelector('#roomChat')).display"), "flex");
    await owner.waitForFunction(() => document.querySelector("#roomInfoBtn span").textContent === "2");
    pass("Web owner and Android invite join");
    const offline = async offline => cdp("Network.emulateNetworkConditions", { offline, latency: 0, uploadThroughput: -1, downloadThroughput: -1 });
    await cdp("Network.enable");
    await offline(true);
    const msg = "周六早上九点，植物园南门见。";
    await owner.fill("#roomMessage", msg);
    await owner.click("#postRoomBtn");
    await owner.locator('#roomMessages article[data-status="saved"]').filter({ hasText: msg }).waitFor();
    await owner.context().setOffline(true);
    await offline(false);
    await has(msg);
    pass("Encrypted offline catch-up with Web owner offline");
    await offline(true);
    const webNode = nodes().find(n => n.includes('class="android.webkit.WebView"'));
    const [left, top] = webNode ? bounds(webNode) : [viewport.screenX, viewport.screenY];
    assert(Number.isFinite(left) && Number.isFinite(top));
    const touchWeb = async selector => {
      const [x, y] = await js("(() => {const r=document.querySelector('" + selector + "').getBoundingClientRect();return [(r.x+r.width/2)*devicePixelRatio,(r.y+r.height/2)*devicePixelRatio]})()");
      console.log("Native tap", selector, Math.round(left+x), Math.round(top+y));
      tap(left+x, top+y);
    };
    report.beforeKeyboard = await js("visualViewport.height");
    const imeAt = Date.now();
    await touchWeb("#roomMessage");
    await until("System keyboard", async () => ime() && (await js("visualViewport.height")) < report.beforeKeyboard);
    report.keyboardObservationMs = Date.now() - imeAt;
    await wait(650);
    report.withKeyboard = await js("visualViewport.height");
    save();
    picture("keyboard-open");
    assert(await js("['#postRoomBtn','#roomMessage'].every(id=>{const r=document.querySelector(id).getBoundingClientRect();return r.top>=0 && r.bottom<=visualViewport.height+1})"));
    const reply = "See you there";
    shell("input", "text", "See%syou%sthere");
    await until("Native typing", () => js("document.querySelector('#roomMessage').value === 'See you there'"));
    picture("keyboard");
    await touchWeb("#postRoomBtn");
    await has(reply);
    await until("Offline queue", () => js("!!document.querySelector('#roomMessages article[data-status=pending]')"));
    if (ime()) back();
    await until("IME dismissed", async () => !ime() && (await js("visualViewport.height")) >= report.beforeKeyboard - 1);
    await offline(false);
    await until("Android stored", () => js("!!Array.from(document.querySelectorAll('#roomMessages article[data-status=saved]')).find(m=>m.textContent.includes('See you there'))"));
    await owner.context().setOffline(false);
    await owner.locator("#roomMessages article").filter({ hasText: reply }).waitFor();
    const rows = (await site.db.prepare("SELECT * FROM task38_messages").all()).results;
    assert.equal(rows.length, 2);
    assert(![msg,reply].some(t => JSON.stringify(rows).includes(t)));
    pass("System IME, offline Android queue, Web decrypt and D1 ciphertext");
    await owner.click("#roomInfoBtn");
    const capture = async (label, protectedRoom) => {
      await wait(600);
      const frame = picture(label, protectedRoom);
      const video = "/sdcard/" + label + "-task38.mp4";
      const size = label === "landscape" ? "1140x540" : "540x1140";
      const recorder = spawn(adbPath, ["-s", serial, "shell", "screenrecord", "--time-limit", "5",
        "--size", size, video], { windowsHide: true, stdio: "ignore" });
      const recorded = once(recorder, "exit");
      if (label === "media") {
        await wait(1200);
        await click("#roomZoom");
        await wait(1300);
        await click("#roomZoom");
      } else if (label !== "left") {
        await wait(1200);
        await click("#roomInfoBtn");
        await shown("#roomInfo[open]");
        await wait(1300);
        await click("#closeRoomInfoBtn");
      } else {
        // Static emulator surfaces can otherwise yield just one encoded frame.
        await wait(1200);
        shell("input", "swipe", "550", "1080", "550", "760", "650");
      }
      assert.equal((await recorded)[0], 0);
      const clip = path.join(base, label + ".mp4");
      adb("pull", video, clip);
      const gray = file => {
        const bytes = run("ffmpeg", ["-v","error","-i",file,"-vf","crop=iw*0.8:ih*0.6,scale=8:8",
          "-fps_mode","passthrough","-pix_fmt","gray","-f","rawvideo","-"], { encoding:null });
        assert(bytes.length >= 64 && bytes.length % 64 === 0);
        return { frames: bytes.length / 64, peak: bytes.reduce((a, b) => Math.max(a, b), 0) };
      };
      report[label] = { screenshot: frame ? gray(frame) : { denied: true }, recording: gray(clip) };
      save();
      for (const { peak, denied } of Object.values(report[label])) {
        assert(protectedRoom ? denied || peak < 12 : peak > 60, "Unexpected screen content: " + label);
      }
      pass("OS screenshot and recording " + label);
    };
    await capture("before", false);
    await owner.click("#roomSecureBtn");
    const protectedNow = () => until("Android protected", () => js("document.querySelector('#roomProtection')?.textContent.includes('已开启')"));
    await protectedNow();
    await capture("secure", true);
    if (api === 36) {
      const payload = Buffer.alloc(800000, 65);
      const saveName = "aeris-" + Date.now() + ".txt";
      await owner.setInputFiles("#roomFiles", { name: saveName, mimeType:"text/plain", buffer:payload });
      await owner.click("#roomSubmitFiles");
      await has(saveName);
      await click("[data-open-file]");
      await shown("#roomViewer[open] #roomSave:enabled");
      assert.equal(await js("typeof window.WYJRoomSave"), "object");
      await touchWeb("#roomSave");
      await wait(1800);
      const saveButton = await until("SAF save", () => nodes().find(n =>
        /resource-id="android:id\/button1"|text="(SAVE|Save|保存)"/.test(n)), 16000);
      touch(saveButton);
      await until("SAF saved", () => js("document.querySelector('#roomSaveStatus')?.textContent==='已保存'"));
      const savedBytes = run(adbPath, ["-s", serial, "exec-out", "cat", "/sdcard/Download/" + saveName], { encoding: null });
      assert(savedBytes.equals(payload));
      pass("Web to Android, multi-buffer SAF save, exact bytes");
      await click("#roomExitMedia");
      const imageName = "aeris-" + Date.now() + ".png";
      const image = readFileSync("icon-192.png");
      await owner.setInputFiles("#roomPhotos", { name:imageName, mimeType:"image/png", buffer:image });
      await owner.click("#roomSubmitFiles");
      await has(imageName);
      await click("#roomMessages article:last-child [data-open-file]");
      await shown("#roomStage img");
      await until("Decoded PNG", () => js("document.querySelector('#roomStage img').naturalWidth===192"));
      await capture("media", true);
      await click("#roomExitMedia");
      pass("Protected inline media viewer");
      const extra = "second-" + Date.now() + ".txt";
      shell("cp", "/sdcard/Download/" + saveName, "/sdcard/Download/" + extra);
      shell("am","broadcast","-a","android.intent.action.MEDIA_SCANNER_SCAN_FILE","-d","file:///sdcard/Download/"+extra);
      await touchWeb("#roomAttach");
      await wait(400);
      await touchWeb("[data-pick=roomFiles]");
      await wait(1800);
      const document = await until("Choose saved document", () => nodes().find(n => n.includes(saveName)), 16000);
      const [l,t,r,b] = bounds(document);
      const x = String(Math.floor((l+r)/2)), y = String(Math.floor((t+b)/2));
      shell("input","swipe",x,y,x,y,"950");
      const second = await until("Second document", () => nodes().find(n => n.includes(extra)));
      touch(second);
      await wait(500);
      const confirm = await until("Confirm multiple documents", () => nodes().find(n =>
        /text="(OPEN|Open|打开|SELECT|Select|选择)"|resource-id="android:id\/button1"/.test(n)));
      picture("picker");
      touch(confirm);
      await shown("#roomReview[open]");
      assert.equal(await js("document.querySelectorAll('#roomSelection [data-remove]').length"), 2);
      await click("#roomSelection [data-remove]");
      await shown("#roomSubmitFiles:enabled");
      await js("document.querySelector('#roomCaption').value='Android file';true");
      await click("#roomSubmitFiles");
      const backToWeb = owner.locator("#roomMessages article").filter({hasText:"Android file"});
      await backToWeb.waitFor({timeout:50000});
      await owner.click("#closeRoomInfoBtn");
      await backToWeb.locator("[data-open-file]").click();
      await owner.locator("#roomSave:enabled").waitFor();
      const [download] = await Promise.all([owner.waitForEvent("download"), owner.click("#roomSave")]);
      assert(readFileSync(await download.path()).equals(payload));
      await owner.click("#roomExitMedia");
      await owner.click("#roomInfoBtn");
      pass("System picker, Android to Web, same bytes");
      shell("rm", "/sdcard/Download/" + saveName, "/sdcard/Download/" + extra);
    }
    shell("input", "keyevent", "187");
    await wait(1700);
    picture("overview");
    launch();
    await protectedNow();
    await owner.click("#roomSecureBtn");
    await until("Protection off", () => js("document.querySelector('#roomProtection')?.textContent.includes('未请求')"));
    await capture("unprotected", false);
    await owner.click("#roomSecureBtn");
    await protectedNow();
    back();
    await until("Native back", () => js("!document.querySelector('#roomChat[open]')"));
    await capture("left", false);
    await shown("[data-room-resume]");
    await click("[data-room-resume]");
    await protectedNow();
    await has(msg);
    pass("Back, reopening and resumed protection");
    const rotation = api === 30 ? "set-user-rotation" : "user-rotation";
    shell("wm", rotation, "lock", "1");
    try {
      await wait(2500);
      await connect();
      await until("Landscape WebView", () => js("innerWidth > innerHeight"));
      await shown("#roomId");
      if (!await js("!!document.querySelector('#roomChat[open]')")) {
        await shown("[data-room-resume]");
        await click("[data-room-resume]");
      }
      await protectedNow();
      await has(msg);
      assert(await js("document.querySelector('#postRoomBtn').getBoundingClientRect().bottom <= innerHeight + 1"));
      await capture("landscape", true);
      pass("Protected landscape room after rotation");
    } finally {
      shell("wm", rotation, "free");
    }
    await wait(2000);
    await connect();
    await until("Portrait WebView", () => js("innerHeight > innerWidth"));
    if (!await js("!!document.querySelector('#roomChat[open]')")) {
      await shown("[data-room-resume]");
      await click("[data-room-resume]");
    }
    await protectedNow();
    await owner.click("#closeRoomBtn");
    await owner.click("#confirmRoomActionBtn");
    await until("Closed", () => js("!document.querySelector('#roomChat[open]')"));
    pass("Web owner closes room");
    assert.match(test, /OK \(2 tests\)/);
  } catch (error) {
    if (owned) pictureOnError();
    function pictureOnError() {
      const frame = spawnSync(adbPath, ["-s", serial, "exec-out", "screencap", "-p"],
        { windowsHide:true, timeout:10000, maxBuffer:6400000 });
      if (frame.stdout?.length) writeFileSync(path.join(base, "error.png"), frame.stdout);
    }
    console.error("QA failed at", error.stack?.split("\n").slice(1, 4).join("\n"));
    throw error;
  } finally {
    completed.unsubscribe(recordLogin);
    if (web?.readyState === WebSocket.OPEN) {
      const closed = once(web, "close");
      web.close();
      await Promise.race([closed, wait(2000)]);
    }
    await browser?.close();
    save();
    if (owned) {
      try {
        if (installed) {
          assert.match(run(adbPath, ["-s", serial, "shell", "pm", "clear", app], { timeout: 60000 }), /Success/);
          report.clearedTestPackage = true;
          save();
        }
        if (forward) adb("forward", "--remove", "tcp:" + forward);
        if (reverse) adb("reverse", "--remove", "tcp:" + port);
      } finally {
        await site?.close();
        adb("emu", "kill");
        await until("Emulator exit", () => proc.exitCode != null, 30000);
      }
    } else if (proc.exitCode == null) proc.kill();
  }
}

if (process.argv[1] === import.meta.filename) {
  const targets = process.argv.slice(2).filter(arg => arg !== "--stock").map(Number);
  assert(targets.length > 0 && targets.every(n => [30,36].includes(n)));
  const tls = build();
  for (const api of targets) await exercise(api, tls);
}
