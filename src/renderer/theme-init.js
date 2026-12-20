try { document.documentElement.dataset.theme = localStorage.getItem('cmscout-theme') === 'dark' ? 'dark' : 'light'; } catch (e) { /* light */ }
