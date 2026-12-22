(function () {
  const loc = document.getElementById("loc");
  const mode = document.getElementById("mode");
  const installBtn = document.getElementById("install");

  if (loc) loc.textContent = location.href;

  // Opener status panel (works on every page, including WebAPK start URL).
  (function () {
    var hasOpener = (window.opener != null);
    var openerType = (window.opener === null ? "null" : typeof window.opener);
    var banner = document.getElementById("opener-banner");
    if (banner) {
      banner.className = hasOpener ? "bad" : "ok";
      banner.innerHTML =
        "hasOpener = " + hasOpener +
        "<span class='sub'>opener type: " + openerType +
        " &middot; window.name: " + (window.name ? window.name : "(empty)") + "</span>";
    }
    console.log("[OPENER-TEST]", JSON.stringify({
      url: location.href,
      hasOpener: (window.opener != null),
      openerType: (window.opener === null ? "null" : typeof window.opener),
      windowName: window.name
    }));
  })();

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (mode) {
    mode.textContent = standalone
      ? "standalone (installed WebAPK / PWA)"
      : "browser (Chrome tab)";
    mode.dataset.kind = standalone ? "app" : "tab";
  }

  const scopeHint = document.getElementById("scope-hint");
  if (scopeHint) {
    scopeHint.innerHTML = standalone
      ? "<strong>Inside installed WebAPK:</strong> tapping an <code>intent://</code> button below exercises the already-in-WebAPK guard (should navigate inside the WebAPK without looping). To test Chrome tab &rarr; WebAPK launch, copy this page URL and paste it into Chrome's address bar."
      : "<strong>Ready to test (Chrome tab inside <code>/app/</code> scope):</strong> tap Button 1 or 2 to test in-scope <code>intent://</code> &rarr; WebAPK launch, or Button 3 for the plain <code>https://</code> negative control.";
  }

  const params = new URLSearchParams(location.search);
  if (params.get("open_from") === "pwa" && params.has("jump_id")) {
    const route = params.get("pwa_redirect_entry");
    const fromScope = params.get("from_scope");
    const ref = document.referrer || "(empty)";
    const isHttpsControl = route === "https_same_scope";
    const passed = isHttpsControl ? !standalone : standalone;
    const summary = isHttpsControl
      ? (standalone
          ? "UNEXPECTED: plain https:// same-scope link launched WebAPK"
          : "PASS: plain https:// same-scope link stayed in Chrome tab")
      : (standalone
          ? "PASS: WebAPK launch succeeded (standalone)"
          : "FAIL: stayed in Chrome tab (WebAPK did not launch)");
    const result = document.getElementById("jump-result");
    if (result) {
      result.hidden = false;
      result.dataset.verdict = passed ? "pass" : "fail";
      result.textContent =
        summary +
        " | Origin: " + (fromScope || "(unspecified)") +
        " | Arrival route: " + (route || "(missing)") +
        " | Referrer: " + ref +
        " | Jump ID: " + params.get("jump_id");
    }
    console.log("[JUMP-RESULT]", JSON.stringify({
      passed: passed,
      standalone: standalone,
      from_scope: fromScope,
      pwa_redirect_entry: route,
      referrer: ref,
      jump_id: params.get("jump_id"),
      url: location.href
    }));
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./" })
      .catch((err) => console.error("SW register failed", err));
  }

  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  }

  window.addEventListener("appinstalled", () => {
    if (installBtn) installBtn.hidden = true;
  });
})();
