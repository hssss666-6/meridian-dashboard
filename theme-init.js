(function () {
  try {
    var raw = localStorage.getItem('meridian.theme');
    var pref = raw === 'light' || raw === 'dark' ? raw : 'system';
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) document.documentElement.classList.add('dark');
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
})();
