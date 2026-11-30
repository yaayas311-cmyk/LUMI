
/* =========================================================
   MEDICAL LEARNING HUB
   AUTHENTICATION & STUDENT SESSION
   File: www/js/auth.js
   ========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  let currentStudent = null;

  /* =======================================================
     HELPERS
  ======================================================= */

  function getElement(id) {
    return document.getElementById(id);
  }

  function showMessage(message, type = "error") {
    if (
      window.MEDApp &&
      typeof window.MEDApp.showToast === "function"
    ) {
      window.MEDApp.showToast(message, type);
    } else {
      alert(message);
    }
  }

  function getSavedStudent() {
    if (
      STORAGE &&
      typeof STORAGE.getStudent === "function"
    ) {
      return STORAGE.getStudent();
    }

    return null;
  }

  function generateStudentID() {
    if (
      STORAGE &&
      typeof STORAGE.createID === "function"
    ) {
      return STORAGE.createID("student");
    }

    return "student_" + Date.now();
  }

  function safeName(name) {
    return String(name || "").trim();
  }

  function safeCode(code) {
    return String(code || "").trim();
  }

  /* =======================================================
     STUDENT UI
  ======================================================= */

  function getInitials(name) {
    if (!name) return "ST";

    const words = String(name).trim().split(/\s+/);

    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }

    return (
      words[0].charAt(0) +
      words[words.length - 1].charAt(0)
    ).toUpperCase();
  }

  function updateStudentUI(student) {
    if (!student) return;

    const name = student.name || "Student";
    const initials = getInitials(name);

    const elements = [
      "student-avatar",
      "topbar-avatar",
      "user-avatar"
    ];

    elements.forEach(id => {
      const element = getElement(id);

      if (element) {
        element.textContent = initials;
      }
    });

    const nameElements = [
      "student-display-name",
      "welcome-student-name",
      "sidebar-student-name",
      "student-name-display",
      "user-name"
    ];

    nameElements.forEach(id => {
      const element = getElement(id);

      if (element) {
        element.textContent = name;
      }
    });

    document
      .querySelectorAll("[data-student-name]")
      .forEach(element => {
        element.textContent = name;
      });

    document
      .querySelectorAll("[data-student-avatar]")
      .forEach(element => {
        element.textContent = initials;
      });
  }

  /* =======================================================
     LOGIN
  ======================================================= */

  function login(name, code) {
    name = safeName(name);
    code = safeCode(code);

    if (!name) {
      showMessage("يرجى إدخال اسم الطالب", "error");
      return false;
    }

    if (!code) {
      showMessage("يرجى إدخال رمز الدخول", "error");
      return false;
    }

    if (
      !STORAGE ||
      typeof STORAGE.saveStudent !== "function"
    ) {
      console.error("MEDStorage.saveStudent is unavailable");

      showMessage(
        "حدث خطأ في نظام حفظ بيانات الطالب",
        "error"
      );

      return false;
    }

    const now = new Date().toISOString();

    const previousStudent = getSavedStudent();

    const student = {
      id: previousStudent?.id || generateStudentID(),
      name: name,
      code: code,
      loginDate: previousStudent?.loginDate || now,
      lastLogin: now
    };

    try {
      STORAGE.saveStudent(student);

      const savedStudent = getSavedStudent();

      currentStudent = savedStudent || student;

      updateStudentUI(currentStudent);

      document.dispatchEvent(
        new CustomEvent("studentLoggedIn", {
          detail: currentStudent
        })
      );

      return true;

    } catch (error) {
      console.error("Student login error:", error);

      showMessage(
        "تعذر حفظ بيانات تسجيل الدخول",
        "error"
      );

      return false;
    }
  }

  /* =======================================================
     SESSION RESTORE
  ======================================================= */

  function restoreSession() {
    try {
      const student = getSavedStudent();

      if (!student) {
        currentStudent = null;
        return false;
      }

      currentStudent = student;

      updateStudentUI(student);

      document.dispatchEvent(
        new CustomEvent("studentSessionRestored", {
          detail: student
        })
      );

      return true;

    } catch (error) {
      console.error("Session restore error:", error);

      currentStudent = null;

      return false;
    }
  }

  /* =======================================================
     LOGOUT
  ======================================================= */

  function logout() {
    try {
      currentStudent = null;

      if (
        STORAGE &&
        typeof STORAGE.deleteStudent === "function"
      ) {
        STORAGE.deleteStudent();
      }

      const nameInput = getElement("student-name");
      const codeInput = getElement("student-code");

      if (nameInput) {
        nameInput.value = "";
      }

      if (codeInput) {
        codeInput.value = "";
      }

      document.dispatchEvent(
        new CustomEvent("studentLoggedOut")
      );

      return true;

    } catch (error) {
      console.error("Logout error:", error);

      showMessage(
        "حدث خطأ أثناء تسجيل الخروج",
        "error"
      );

      return false;
    }
  }

  /* =======================================================
     CURRENT STUDENT
  ======================================================= */

  function getCurrentStudent() {
    if (currentStudent) {
      return currentStudent;
    }

    const savedStudent = getSavedStudent();

    if (savedStudent) {
      currentStudent = savedStudent;
    }

    return currentStudent;
  }

  function isLoggedIn() {
    const student = getCurrentStudent();

    return !!(
      student &&
      (student.name || student.fullName)
    );
  }

  /* =======================================================
     INITIALIZATION
  ======================================================= */

  function initialize() {
    restoreSession();
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  window.MEDAuth = {
    initialize,
    login,
    logout,
    restoreSession,
    getCurrentStudent,
    isLoggedIn,
    updateStudentUI,
    getInitials
  };

})();
