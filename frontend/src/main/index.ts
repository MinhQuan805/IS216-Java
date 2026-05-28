import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

function createWindow(): void {
  // Khởi tạo cửa sổ chính
  const mainWindow = new BrowserWindow({
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // Tải URL hoặc file html tùy theo môi trường dev/prod
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.webContents.on('context-menu', (_, _props) => {
    const { Menu } = require('electron')
    Menu.buildFromTemplate([
      {
        label: 'Inspect',
        click: () => {
          mainWindow.webContents.openDevTools({ mode: 'right' })
        }
      }
    ]).popup()
  })
}

// Khởi chạy khi Electron sẵn sàng
app.whenReady().then(() => {
  // Set UserModelId cho Windows
  electronApp.setAppUserModelId('com.electron')

  // Cấu hình phím tắt cho cửa sổ
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // MacOS activate behavior
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Thoát ứng dụng (ngoại trừ macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})


