const webview = document.getElementById('webview');
const omnibox = document.getElementById('omnibox');

document.getElementById('btn-min').onclick = () => window.desktopBrowser.minimize();
document.getElementById('btn-max').onclick = () => window.desktopBrowser.maximize();
document.getElementById('btn-close').onclick = () => window.desktopBrowser.close();

document.getElementById('btn-back').onclick = () => webview.goBack();
document.getElementById('btn-forward').onclick = () => webview.goForward();
document.getElementById('btn-reload').onclick = () => webview.reload();

async function navigate(raw) {
  const value = raw.trim();
  if (!value) return;
  const config = await window.desktopBrowser.getConfig();
  const isUrl = /^(https?:\/\/|localhost|\w+\.\w+)/i.test(value) && !value.includes(' ');
  const target = isUrl
    ? (/^https?:\/\//i.test(value) ? value : 'https://' + value)
    : config.searchQueryUrl + encodeURIComponent(value);
  webview.loadURL(target);
}

omnibox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') navigate(omnibox.value);
});
document.getElementById('btn-go').onclick = () => navigate(omnibox.value);

webview.addEventListener('did-navigate', (e) => {
  omnibox.value = e.url;
});
