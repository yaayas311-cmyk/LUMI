
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("MEDDesktop", {
  platform: "desktop",

  // معرفة أن التطبيق يعمل على الكمبيوتر
  isDesktop: true,

  // معلومات التطبيق
  appName: "Medical Learning Hub",

  // إصدار المنصة
  version: "1.0.0"
});
