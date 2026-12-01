/* =========================================================
   MEDICAL LEARNING HUB
   AUTHENTICATION SYSTEM
   File: www/js/auth.js

   Routine Local Login
   No external database required
========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  let currentStudent = null;
  let initialized = false;

  /* =======================================================
     HELPERS
  ======================================================= */

  function getElement(id) {
    return document.getElementById(id);
  }

  function findElement(ids) {
    for (const id of ids) {
      const element = getElement(id);

      if (element) {
        return element;
      }
    }

    return null;
  }

  function getNameInput() {
    return findElement([
      "student-name",
      "studentName",
      "login-name",
      "name",
      "student-name-input"
    ]);
  }

  function getCodeInput() {
    return findElement([
      "student-code",
      "studentCode",
      "login-code",
      "code",
      "student-code-input"
    ]);
  }

  function getLoginForm() {
    return findElement([
      "login-form",
      "student-login-form",
      "loginForm"
    ]);
  }

  function showLoginScreen() {
    const loginScreen = findElement([
      "login-screen",
      "login-page",
      "login-container"
    ]);

    const mainApp = findElement([
      "main-app",
      "app-container",
      "main-container"
    ]);

    if (loginScreen) {
      loginScreen.style.display = "";
      loginScreen.classList.remove("hidden");
      loginScreen.classList.add("active");
    }

    if (mainApp) {
      mainApp.style.display = "none";
      mainApp.classList.add("hidden");
    }

    document.body.classList.add("logged-out");
    document.body.classList.remove("logged-in");
  }

  function showMainApplication() {
    const loginScreen = findElement([
      "login-screen",
      "login-page",
      "login-container"
    ]);

    const mainApp = findElement([
      "main-app",
      "app-container",
      "main-container"
    ]);

    if (loginScreen) {
      loginScreen.style.display = "none";
      loginScreen.classList.add("hidden");
      loginScreen.classList.remove("active");
    }

    if (mainApp) {
      mainApp.style.display = "";
      mainApp.classList.remove("hidden");
    }

    document.body.classList.remove("logged-out");
    document.body.classList.add("logged-in");
  }

  function showMessage(message, type = "error") {
    if (
      window.MEDApp &&
      typeof window.MEDApp.showToast === "function"
    ) {
      window.MEDApp.showToast(message, type);
      return;
    }

    alert(message);
  }

  function getInitials(name) {
    const value = String(name || "").trim();

    if (!value) {
      return "ط";
    }

    const parts = value.split(/\s+/);

    if (parts.length === 1) {
      return parts[0].substring(0, 2);
    }

    return parts
      .slice(0, 2)
      .map(part => part.charAt(0))
      .join("");
  }

  /* =======================================================
     STUDENT UI
  ======================================================= */

  function updateStudentUI(student) {
    if (!student) return;

    const studentName =
      student.name || "الطالب";

    const initials =
      student.avatar || getInitials(studentName);

    const nameElements = [
      "student-display-name",
      "welcome-student-name",
      "topbar-student-name",
      "student-name-display"
    ];

    nameElements.forEach(id => {
      const element = getElement(id);

      if (element) {
        element.textContent = studentName;
      }
    });

    const avatarElements = [
      "student-avatar",
      "topbar-avatar",
      "student-profile-avatar"
    ];

    avatarElements.forEach(id => {
      const element = getElement(id);

      if (element) {
        element.textContent = initials;
      }
    });

    const roleElement = getElement("student-role");

    if (roleElement) {
      roleElement.textContent =
        student.role === "admin"
          ? "مدير المنصة"
          : "طالب";
    }
  }

  /* =======================================================
     LOGIN
  ======================================================= */

  function login(name, code = "") {
    if (!STORAGE) {
      showMessage(
        "نظام حفظ البيانات غير جاهز. يرجى تحديث الصفحة.",
        "error"
      );

      return {
        success: false,
        message: "Storage unavailable"
      };
    }

    const studentName = String(name || "").trim();
    const studentCode = String(code || "").trim();

    if (!studentName) {
      showMessage(
        "يرجى إدخال اسم الطالب",
        "warning"
      );

      return {
        success: false,
        message: "Student name is required"
      };
    }

    /*
      Routine login:
      No external account or database authentication.
      Code is optional for the current local version.
    */

    const existingStudent =
      STORAGE.getStudent?.() || null;

    const student = {
      id:
        existingStudent?.id ||
        STORAGE.createID?.("student") ||
        ("student_" + Date.now()),

      name: studentName,

      code: studentCode,

      avatar: existingStudent?.avatar || "",

      role:
        existingStudent?.role ||
        "student",

      createdAt:
        existingStudent?.createdAt ||
        new Date().toISOString(),

      lastLogin:
        new Date().toISOString()
    };

    try {
      const saved = STORAGE.saveStudent(student);

      if (!saved) {
        showMessage(
          "تعذر حفظ بيانات الطالب. تحقق من التخزين المحلي.",
          "error"
        );

        return {
          success: false,
          message: "Could not save student"
        };
      }

      currentStudent =
        STORAGE.getStudent() || student;

      showMainApplication();

      updateStudentUI(currentStudent);

      /*
        Notify other application modules
      */

      window.dispatchEvent(
        new CustomEvent("MEDStudentLoggedIn", {
          detail: currentStudent
        })
      );

      showMessage(
        "تم تسجيل الدخول بنجاح",
        "success"
      );

      return {
        success: true,
        student: currentStudent
      };

    } catch (error) {
      console.error(
        "Login error:",
        error
      );

      showMessage(
        "حدث خطأ أثناء تسجيل الدخول",
        "error"
      );

      return {
        success: false,
        message: error.message
      };
    }
  }

  /* =======================================================
     LOGIN FORM
  ======================================================= */

  function setupLoginForm() {
    const form = getLoginForm();

    if (!form) {
      console.warn(
        "Login form was not found."
      );

      return;
    }

    /*
      Prevent duplicate listeners
    */

    if (form.dataset.medAuthBound === "true") {
      return;
    }

    form.dataset.medAuthBound = "true";

    form.addEventListener(
      "submit",
      function (event) {
        event.preventDefault();

        const nameInput = getNameInput();
        const codeInput = getCodeInput();

        const name =
          nameInput?.value?.trim() || "";

        const code =
          codeInput?.value?.trim() || "";

        const result = login(name, code);

        if (result.success) {
          /*
            Clear form after successful login
          */

          if (codeInput) {
            codeInput.value = "";
          }

          /*
            Start application dashboard
          */

          if (
            window.MEDApp &&
            typeof window.MEDApp.navigateTo === "function"
          ) {
            window.MEDApp.navigateTo("dashboard");
          }
        }
      }
    );
  }

  /* =======================================================
     SESSION RESTORATION
  ======================================================= */

  function restoreSession() {
    if (!STORAGE) {
      showLoginScreen();
      return false;
    }

    try {
      const student =
        STORAGE.getStudent?.() || null;

      if (!student || !student.name) {
        currentStudent = null;
        showLoginScreen();

        return false;
      }

      currentStudent = student;

      showMainApplication();

      updateStudentUI(student);

      return true;

    } catch (error) {
      console.error(
        "Session restoration error:",
        error
      );

      currentStudent = null;

      showLoginScreen();

      return false;
    }
  }

  /* =======================================================
     LOGOUT
  ======================================================= */

  function logout() {
    try {
      if (STORAGE) {
        STORAGE.deleteStudent();
      }

      currentStudent = null;

      showLoginScreen();

      /*
        Clear login fields
      */

      const nameInput = getNameInput();
      const codeInput = getCodeInput();

      if (nameInput) {
        nameInput.value = "";
      }

      if (codeInput) {
        codeInput.value = "";
      }

      window.dispatchEvent(
        new CustomEvent("MEDStudentLoggedOut")
      );

      return true;

    } catch (error) {
      console.error(
        "Logout error:",
        error
      );

      showMessage(
        "حدث خطأ أثناء تسجيل الخروج",
        "error"
      );

      return false;
    }
  }

  /* =======================================================
     SESSION FUNCTIONS
  ======================================================= */

  function getCurrentStudent() {
    return (
      currentStudent ||
      STORAGE?.getStudent?.() ||
      null
    );
  }

  function isLoggedIn() {
    const student = getCurrentStudent();

    return !!(
      student &&
      student.name
    );
  }

  /* =======================================================
     INITIALIZATION
  ======================================================= */

  function initialize() {
    if (initialized) {
      return;
    }

    initialized = true;

    setupLoginForm();

    restoreSession();

    console.log(
      "MEDAuth initialized successfully."
    );
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  window.MEDAuth = {

    initialize,
    init: initialize,

    login,
    logout,

    restoreSession,

    getCurrentStudent,
    isLoggedIn,

    updateStudentUI,
    getInitials

  };

  console.log(
    "MEDAuth loaded successfully."
  );

})();
