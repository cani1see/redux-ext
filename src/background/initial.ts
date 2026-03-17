if (import.meta.env.FIREFOX || import.meta.env.CHROME) {
  browser.runtime.onInstalled.addListener((details) => {
    console.log("onInstalled", details);
    const {reason} = details;
    if (reason === "install" || import.meta.env) {
      browser.tabs.create({url: "welcome.html"});
      browser.windows.create({url: "devtools.html", type: "popup", width: 1280, height: 800});
    }
  });
}
