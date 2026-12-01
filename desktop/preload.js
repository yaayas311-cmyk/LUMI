/* =========================================================
   MEDICAL LEARNING HUB
   ELECTRON PRELOAD
   File: desktop/preload.js
========================================================= */

"use strict";

const { contextBridge } = require("electron");

/* =========================================================
   SAFE API BRIDGE
========================================================= */

contextBridge.exposeInMainWorld("MEDDesktop", {

    /* Application information */
    getAppInfo: function () {

        return {
            name: "Medical Learning Hub",
            version: "1.0.0",
            platform: process.platform,
            desktop: true
        };

    },

    /* Platform detection */
    isDesktop: true,

    /* Current operating system */
    platform: process.platform,

    /* Application version */
    version: "1.0.0"

});

/* =========================================================
   INITIALIZATION
========================================================= */

console.log("MEDDesktop Preload initialized");
