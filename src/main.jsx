import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)

/* Round 37: offline + installable. The service worker is network-first for
   navigations, so a fresh deploy always wins online; the cache only takes
   over when there is no connection. A waiting update notifies the app. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller)
            dispatchEvent(new CustomEvent('plainsight-update-ready'))
        })
      })
    }).catch(() => { /* offline support is progressive; the app works without it */ })
  })
}
