// Автообновление: задача Windows (update.ps1) скачивает новые файлы с GitHub в папку расширения.
// Здесь мы замечаем, что версия в manifest.json на диске стала новее, и перезагружаем расширение.
function checkFiles() {
  fetch(chrome.runtime.getURL('manifest.json') + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (m) {
      if (m.version && m.version !== chrome.runtime.getManifest().version) chrome.runtime.reload();
    })
    .catch(function () {});
}
chrome.alarms.create('zt-check', { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener(checkFiles);
chrome.runtime.onStartup.addListener(checkFiles);
checkFiles();
