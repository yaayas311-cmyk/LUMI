/* =========================================================
   MEDICAL LEARNING HUB
   ELECTRON DESKTOP MAIN PROCESS
   File: desktop/main.js
========================================================= */

"use strict";

const {
  app,
  BrowserWindow,
  Menu,
  dialog
} = require("electron");

const path = require("path");

/* =========================================================
   APP CONFIGURATION
========================================================= */

const APP_NAME = "Medical Learning Hub";

let mainWindow = null;

/* =========================================================
   CREATE MAIN WINDOW
========================================================= */

function createMainWindow() {

  mainWindow = new BrowserWindow({

    width: 1440,

    height: 900,

    minWidth: 1024,

    minHeight: 700,

    title: APP_NAME,

    backgroundColor: "#0b1f3a",

    show: false,

    autoHideMenuBar: true,

    webPreferences: {

      nodeIntegration: false,

      contextIsolation: true,

      sandbox: true

    }

  });

  /* =======================================================
     LOAD APPLICATION
  ======================================================= */

  mainWindow.loadFile(
    path.join(__dirname, "../www/index.html")
  );

  /* =======================================================
     SHOW WINDOW WHEN READY
  ======================================================= */

  mainWindow.once("ready-to-show", function () {

    mainWindow.show();

  });

  /* =======================================================
     WINDOW EVENTS
  ======================================================= */

  mainWindow.on("closed", function () {

    mainWindow = null;

  });

}

/* =========================================================
   APPLICATION MENU
========================================================= */

function createApplicationMenu() {

  const template = [

    {
      label: "File",

      submenu: [

        {
          label: "Reload",

          accelerator: "Ctrl+R",

          click: function () {

            if (mainWindow) {

              mainWindow.reload();

            }

          }

        },

        {
          label: "Exit",

          accelerator: "Alt+F4",

          click: function () {

            app.quit();

          }

        }

      ]

    },

    {
      label: "View",

      submenu: [

        {
          label: "Toggle Full Screen",

          accelerator: "F11",

          click: function () {

            if (mainWindow) {

              mainWindow.setFullScreen(
                !mainWindow.isFullScreen()
              );

            }

          }

        },

        {
          label: "Developer Tools",

          accelerator: "Ctrl+Shift+I",

          click: function () {

            if (mainWindow) {

              mainWindow.webContents.openDevTools();

            }

          }

        }

      ]

    },

    {
      label: "Help",

      submenu: [

        {
          label: "About Medical Learning Hub",

          click: async function () {

            await dialog.showMessageBox({

              type: "info",

              title: "About",

              message: APP_NAME,

              detail:
                "منصة تعليمية طبية تفاعلية\n\n" +
                "Medical Learning Hub\n" +
                "Version 1.0.0"

            });

          }

        }

      ]

    }

  ];

  const menu = Menu.buildFromTemplate(template);

  Menu.setApplicationMenu(menu);

}

/* =========================================================
   APP READY
========================================================= */

app.whenReady().then(function () {

  createApplicationMenu();

  createMainWindow();

  app.on("activate", function () {

    if (BrowserWindow.getAllWindows().length === 0) {

      createMainWindow();

    }

  });

});

/* =========================================================
   APP CLOSE
========================================================= */

app.on("window-all-closed", function () {

  if (process.platform !== "darwin") {

    app.quit();

  }

});

/* =========================================================
   SECURITY / EXTERNAL LINKS
========================================================= */

app.on("web-contents-created", function (event, contents) {

  contents.on("will-navigate", function (event, navigationUrl) {

    const currentURL = contents.getURL();

    if (
      navigationUrl !== currentURL &&
      !navigationUrl.startsWith("file://")
    ) {

      event.preventDefault();

    }

  });

});

/* =========================================================
   STARTUP MESSAGE
========================================================= */

console.log(
  "Medical Learning Hub Desktop initialized"
);
