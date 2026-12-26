const q = new URLSearchParams(location.search)
if (import.meta.env.DEV && q.get('view')) import('./viewer.js').then(m => m.viewer(q))
else if (import.meta.env.DEV && q.get('scene')) import('./scenery.js').then(m => m.scenery(q))
else import('./app.js').then(m => m.app(q))
