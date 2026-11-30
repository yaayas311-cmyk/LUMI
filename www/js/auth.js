
/* =========================================================
   MEDICAL LEARNING PLATFORM
   Authentication & Student Session Manager
   File: www/js/auth.js
========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  let currentStudent = null;

  /* ===============================
     DOM HELPERS
  =============================== */

  function getElement(id) {
    return document.getElementById(id);
  }

  function showMessage(message, type = "error") {
    if (window.MEDApp && typeof window.MEDApp.showToast === "function") {
      window.MEDApp.showToast(message, type);
      return;
    }

    alert(message);
  }

  function showLoginPage() {
    const loginPage = getElement("login-page");
    const mainApp = getElement("main-app");

    if (loginPage) {
      loginPage.style.display = "flex";
    }

    if (mainApp) {
      mainApp.style.display = "none";
    }
  }

  function showMainApp() {
    const loginPage = getElement("login-page");
    const mainApp = getElement("main-app");

    if (loginPage) {
      loginPage.style.display = "none";
    }

    if (mainApp) {
      mainApp.style.display = "flex";
    }
  }

  /* ===============================
     STUDENT INFORMATION
  =============================== */

  function getInitials(name) {
    if (!name) return "ST";

    const words = name.trim().split(/\s+/);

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

    const studentName = student.name || "Student";
    const initials = getInitials(studentName);

    const avatar = getElement("student-avatar");
    const topbarAvatar = getElement("topbar-avatar");
    const studentNameElement = getElement("student-display-name");
    const welcomeElement = getElement("welcome-student-name");

    if (avatar) {
      avatar.textContent = initials;
    }

    if (topbarAvatar) {
      topbarAvatar.textContent = initials;
    }

    if (studentNameElement) {
      studentNameElement.textContent = studentName;
    }

    if (welcomeElement) {
      welcomeElement.textContent = studentName;
    }

    document.querySelectorAll("[data-student-name]").forEach(element => {
      element.textContent = studentName;
    });

    document.querySelectorAll("[data-student-avatar]").forEach(element => {
      element.textContent = initials;
    });
  }

  /* ===============================
     LOGIN
  =============================== */

  function login(name, code) {
    name = String(name || "").trim();
    code = String(code || "").trim();

    if (!name) {
      showMessage("يرجى إدخال اسم الطالب");
      return false;
    }

    if (!code) {
      showMessage("يرجى إدخال رمز الدخول");
      return false;
    }

    const student = {
      id: STORAGE.createID("student"),
      name: name,
      code: code,
      loginDate: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };

    STORAGE.saveStudent(student);

    currentStudent = student;

    showMainApp();
    updateStudentUI(student);

    document.dispatchEvent(
      new CustomEvent("studentLoggedIn", {
        detail: student
      })
    );

    return true;
  }

  /* ===============================
     SESSION RESTORE
  =============================== */

  function restoreSession() {
    const savedStudent = STORAGE.getStudent();

    if (!savedStudent) {
      currentStudent = null;
      showLoginPage();
      return false;
    }

    currentStudent = savedStudent;

    showMainApp();
    updateStudentUI(savedStudent);

    document.dispatchEvent(
      new CustomEvent("studentSessionRestored", {
        detail: savedStudent
      })
    );

    return true;
  }

  /* ===============================
     LOGOUT
  =============================== */

  function logout() {
    currentStudent = null;

    STORAGE.deleteStudent();

    showLoginPage();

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
  }

  /* ===============================
     CURRENT STUDENT
  =============================== */

  function getCurrentStudent() {
    if (currentStudent) {
      return currentStudent;
    }

    return STORAGE.getStudent();
  }

  function isLoggedIn() {
    return !!getCurrentStudent();
  }

  /* ===============================
     LOGIN FORM
  =============================== */

  function setupLoginForm() {
    const loginForm = getElement("login-form");

    if (!loginForm) return;

    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const nameInput = getElement("student-name");
      const codeInput = getElement("student-code");

      const name = nameInput ? nameInput.value : "";
      const code = codeInput ? codeInput.value : "";

      login(name, code);
    });
  }

  /* ===============================
     LOGOUT BUTTON
  =============================== */

  function setupLogoutButton() {
    document.addEventListener("click", function (event) {
      const logoutButton = event.target.closest(
        "[data-action='logout'], #logout-button"
      );

      if (!logoutButton) return;

      event.preventDefault();

      const confirmed = confirm("هل تريد تسجيل الخروج؟");

      if (confirmed) {
        logout();
      }
    });
  }

  /* ===============================
     INITIALIZATION
  =============================== */

  function initialize() {
    setupLoginForm();
    setupLogoutButton();
    restoreSession();
  }

  /* ===============================
     PUBLIC API
  =============================== */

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
