// Runs before the first paint so the page does not flash the wrong sky.
// Same rules as src/components/theme.ts: a saved "light" or "dark" wins, otherwise the hour decides.
;(function () {
  var saved = null
  try {
    saved = localStorage.getItem('theme')
  } catch {
    // Storage can be blocked; follow the hour.
  }
  var hour = new Date().getHours()
  var preview = new URLSearchParams(location.search).get('gio')
  if (preview !== null && /^\d{1,2}$/.test(preview) && Number(preview) < 24) hour = Number(preview)
  var sky = saved === 'light' ? 'day' : saved === 'dark' ? 'night' : hour >= 5 && hour < 17 ? 'day' : hour >= 17 && hour < 19 ? 'dusk' : 'night'
  document.documentElement.dataset.sky = sky
  document.documentElement.dataset.theme = sky === 'night' ? 'dark' : 'light'
})()
