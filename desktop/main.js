
const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: "#0b1f3a",
    title: "Medical Learning Hub | المنصة الطبية التعليمية",

    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  // تحميل واجهة المنصة
  mainWindow.loadFile(path.join(__dirname, "../www/index.html"));

  // إظهار النافذة بعد اكتمال التحميل
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // عند إغلاق النافذة
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// تشغيل التطبيق
app.whenReady().then(() => {
  createWindow();

  // قائمة التطبيق
  Menu.setApplicationMenu(null);

  // دعم macOS
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// إغلاق التطبيق عند إغلاق جميع النوافذ
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
