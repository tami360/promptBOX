import { app, BrowserWindow, shell, protocol, net, session } from 'electron'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { initDatabase } from './database'
import { setupIpcHandlers } from './ipc-handlers'

// Register custom media:// protocol BEFORE app ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      stream: true,
    },
  },
])

const ALLOWED_EMBED_ORIGINS = [
  'https://www.youtube.com',
  'https://youtube.com',
  'https://www.tiktok.com',
]

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0a0a14',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
    },
  })

  // Block new window popups except for explicit shell.openExternal calls
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // Prevent renderer from navigating away from app
  win.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (devUrl && url.startsWith(devUrl)) return
    if (url.startsWith('file://')) return
    event.preventDefault()
  })

  // Block any redirect that tries to leave the app
  win.webContents.on('will-redirect', (event) => {
    event.preventDefault()
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  initDatabase()
  setupIpcHandlers()

  // Serve local media files via media:// protocol (path-traversal safe)
  protocol.handle('media', (request) => {
    const raw = request.url.slice('media://'.length).split('?')[0]
    const filename = decodeURIComponent(raw)
    // Strict whitelist: UUID + extension only, no slashes or dots in path
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.[a-zA-Z0-9]{2,5}$/.test(filename)) {
      return new Response('Forbidden', { status: 403 })
    }
    const filePath = join(app.getPath('userData'), 'media', filename)
    return net.fetch(pathToFileURL(filePath).toString())
  })

  // Content-Security-Policy for renderer
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const embedSrc = ALLOWED_EMBED_ORIGINS.map(o => o).join(' ')
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          `default-src 'self';` +
          `script-src 'self' 'unsafe-inline';` +
          `style-src 'self' 'unsafe-inline';` +
          `img-src 'self' data: https: media:;` +
          `media-src 'self' media: blob:;` +
          `frame-src ${embedSrc};` +
          `connect-src 'self';` +
          `font-src 'self' data:;`
        ],
      },
    })
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Security: prevent second instances from inheriting elevated privs
app.on('second-instance', () => {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})
