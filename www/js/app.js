/* =========================================================
   MEDICAL LEARNING HUB
   MAIN APPLICATION — FIXED VERSION
   File: www/js/app.js
========================================================= */

window.MEDApp = (() => {
  "use strict";

  const STORAGE = window.MEDStorage;
  const AUTH = window.MEDAuth;
  const NAV = window.MEDNavigation;
  const SPECIALTIES = window.MEDSpecialties;
  const LESSONS = window.MEDLessons;
  const EXAMS = window.MEDExams;
  const ADMIN = window.MEDAdmin;

  let currentPage = "dashboard";
  let toastTimer = null;
  let navigationBound = false;
  let globalEventsBound = false;

  /* =======================================================
     HELPERS
  ======================================================= */

  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector) {
    return document.querySelectorAll(selector);
  }

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[character]));
  }

  function safeID(value) {
    return String(value || "").replace(/'/g, "\\'");
  }

  function getPageContainer() {
    return $("#page-container");
  }

  function getStudent() {
    try {
      return STORAGE?.getStudent?.() || null;
    } catch (error) {
      console.error("Student data error:", error);
      return null;
    }
  }

  function getStudentName() {
    const student = getStudent();

    return student?.name ||
      student?.fullName ||
      student?.studentName ||
      "الطالب";
  }

  function getSpecialties() {
    try {
      return STORAGE?.getSpecialties?.() || [];
    } catch (error) {
      console.error("Specialties error:", error);
      return [];
    }
  }

  function getLessons() {
    try {
      return STORAGE?.getLessons?.() || [];
    } catch (error) {
      console.error("Lessons error:", error);
      return [];
    }
  }

  function getExams() {
    try {
      return STORAGE?.getExams?.() || [];
    } catch (error) {
      console.error("Exams error:", error);
      return [];
    }
  }

  function getSettings() {
    try {
      return STORAGE?.getSettings?.() || {};
    } catch (error) {
      console.error("Settings error:", error);
      return {};
    }
  }

  function showToast(message, type = "success") {
    const container = $("#toast-container");

    if (!container) {
      console.log(message);
      return;
    }

    clearTimeout(toastTimer);

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    toastTimer = setTimeout(() => {
      toast.remove();
    }, 3500);
  }

  function setTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";

    document.documentElement.setAttribute(
      "data-theme",
      selectedTheme
    );

    document.body.setAttribute(
      "data-theme",
      selectedTheme
    );
  }

  function hideLoadingScreen() {
    const loading = $("#loading-screen");

    if (!loading) return;

    loading.classList.add("hidden");
    loading.style.display = "none";
    loading.style.opacity = "0";
    loading.style.visibility = "hidden";
  }

  function showLoadingScreen() {
    const loading = $("#loading-screen");

    if (!loading) return;

    loading.classList.remove("hidden");
    loading.style.display = "flex";
    loading.style.opacity = "1";
    loading.style.visibility = "visible";
  }

  function hideElement(element) {
    if (!element) return;

    element.classList.add("hidden");
    element.style.display = "none";
  }

  function showElement(element, display = "flex") {
    if (!element) return;

    element.classList.remove("hidden");
    element.style.display = display;
  }

  /* =======================================================
     INITIALIZATION
  ======================================================= */

  function init() {
    console.log("MEDICAL LEARNING HUB initializing...");

    try {
      applySettings();
      bindGlobalEvents();

      if (checkLogin()) {
        startApplication();
      } else {
        showLogin();
      }

      hideLoadingScreen();

      console.log("MEDICAL LEARNING HUB ready");

    } catch (error) {
      console.error("Application initialization failed:", error);

      hideLoadingScreen();
      showLogin();

      showToast(
        "حدث خطأ أثناء تشغيل المنصة. حاول تحديث الصفحة.",
        "error"
      );
    }
  }

  function applySettings() {
    const settings = getSettings();

    setTheme(settings.theme || "dark");
  }

  function checkLogin() {
    try {
      if (AUTH && typeof AUTH.isLoggedIn === "function") {
        return !!AUTH.isLoggedIn();
      }

      if (STORAGE && typeof STORAGE.getStudent === "function") {
        return !!STORAGE.getStudent();
      }

      return false;

    } catch (error) {
      console.error("Login check error:", error);
      return false;
    }
  }

  /* =======================================================
     LOGIN
  ======================================================= */

  function showLogin() {
    const loginPage = $("#login-page");
    const mainApp = $("#main-app");

    showElement(loginPage, "flex");
    hideElement(mainApp);

    hideLoadingScreen();
  }

  function startApplication() {
    const loginPage = $("#login-page");
    const mainApp = $("#main-app");

    hideElement(loginPage);
    showElement(mainApp, "flex");

    updateStudentUI();

    renderPage("dashboard");

    hideLoadingScreen();
  }

  function handleLogin(event) {
    event.preventDefault();

    const name = $("#student-name")?.value.trim();
    const code = $("#student-code")?.value.trim();

    if (!name || !code) {
      showToast(
        "يرجى إدخال اسم الطالب ورمز الدخول",
        "error"
      );
      return;
    }

    let success = false;

    try {
      if (AUTH && typeof AUTH.login === "function") {
        success = !!AUTH.login(name, code);
      } else if (
        STORAGE &&
        typeof STORAGE.saveStudent === "function"
      ) {
        STORAGE.saveStudent({
          name,
          code,
          loginDate: new Date().toISOString()
        });

        success = true;
      }

    } catch (error) {
      console.error("Login error:", error);
      success = false;
    }

    if (!success) {
      showToast("تعذر تسجيل الدخول", "error");
      return;
    }

    showToast("مرحباً بك في المنصة الطبية");

    startApplication();
  }

  function logout() {
    if (!confirm("هل تريد تسجيل الخروج؟")) {
      return;
    }

    try {
      if (AUTH && typeof AUTH.logout === "function") {
        AUTH.logout();
      } else if (
        STORAGE &&
        typeof STORAGE.deleteStudent === "function"
      ) {
        STORAGE.deleteStudent();
      }

    } catch (error) {
      console.error("Logout error:", error);
    }

    closeSidebar();
    showLogin();
  }

  /* =======================================================
     STUDENT UI
  ======================================================= */

  function updateStudentUI() {
    const name = getStudentName();

    const nameElements = [
      $("#student-display-name"),
      $("#student-name-display"),
      $("#user-name"),
      $("#avatar-name"),
      $("#sidebar-student-name")
    ];

    nameElements.forEach(element => {
      if (element) {
        element.textContent = name;
      }
    });

    const avatarElements = [
      $("#user-avatar"),
      $(".topbar-avatar")
    ];

    avatarElements.forEach(avatar => {
      if (avatar) {
        avatar.textContent = name.charAt(0) || "م";
      }
    });
  }

  /* =======================================================
     NAVIGATION
  ======================================================= */

  function bindNavigation() {
    if (navigationBound) return;

    navigationBound = true;

    $$(".nav-item[data-page]").forEach(button => {
      button.addEventListener("click", () => {
        const page = button.dataset.page;

        if (!page) return;

        navigate(page);

        $$(".nav-item").forEach(item => {
          item.classList.remove("active");
        });

        button.classList.add("active");

        closeSidebar();
      });
    });
  }

  function navigate(page) {
    renderPage(page);

    $$(".nav-item").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.page === page
      );
    });
  }

  function renderPage(page) {
    currentPage = page;

    const container = getPageContainer();

    if (!container) {
      console.error("Page container not found");
      return;
    }

    updatePageTitle(page);

    try {
      switch (page) {

        case "dashboard":
          renderDashboard();
          break;

        case "specialties":
          renderSpecialtiesPage();
          break;

        case "learning":
          renderLearningPage();
          break;

        case "practical":
          renderPracticalPage();
          break;

        case "interactive":
          renderInteractivePage();
          break;

        case "exams":
          renderExamsPage();
          break;

        case "library":
          renderLibraryPage();
          break;

        case "favorites":
          renderFavoritesPage();
          break;

        case "notes":
          renderNotesPage();
          break;

        case "admin":
          if (ADMIN && typeof ADMIN.render === "function") {
            ADMIN.render();
          } else {
            renderUnavailable("إدارة المحتوى");
          }
          break;

        case "settings":
          renderSettingsPage();
          break;

        default:
          renderDashboard();
      }

    } catch (error) {
      console.error(`Page rendering error (${page}):`, error);

      container.innerHTML = `
        <div class="empty-state">
          <h2>تعذر تحميل الصفحة</h2>
          <p>حدث خطأ أثناء عرض المحتوى.</p>
          <button class="btn btn-primary"
            onclick="MEDApp.navigate('dashboard')">
            العودة للرئيسية
          </button>
        </div>
      `;
    }
  }

  function updatePageTitle(page) {
    const titles = {
      dashboard: "الرئيسية",
      specialties: "التخصصات الطبية",
      learning: "التعلم",
      practical: "التطبيق العملي",
      interactive: "التعلم التفاعلي",
      exams: "الامتحانات",
      library: "المكتبة",
      favorites: "المفضلة",
      notes: "ملاحظاتي",
      admin: "إدارة المحتوى",
      settings: "الإعدادات"
    };

    const title = $("#current-page-title");

    if (title) {
      title.textContent = titles[page] || "المنصة الطبية";
    }
  }

  /* =======================================================
     DASHBOARD
  ======================================================= */

  function renderDashboard() {
    const container = getPageContainer();

    if (!container) return;

    const specialties = getSpecialties();
    const lessons = getLessons();
    const exams = getExams();

    container.innerHTML = `
      <div class="dashboard-page">

        <section class="hero-section">
          <div class="hero-content">

            <span class="hero-badge">
              MEDICAL LEARNING HUB
            </span>

            <h1>
              مرحباً،
              ${escapeHTML(getStudentName())}
            </h1>

            <p>
              رحلتك التعليمية الطبية تبدأ من هنا
            </p>

            <button class="btn btn-primary"
              onclick="MEDApp.navigate('specialties')">
              ابدأ التعلم ←
            </button>

          </div>
        </section>

        <section class="stats-grid">

          <div class="stat-card">
            <div class="stat-icon">🎓</div>
            <div>
              <strong>${specialties.length}</strong>
              <span>التخصصات</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">📚</div>
            <div>
              <strong>${lessons.length}</strong>
              <span>الدروس التعليمية</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div>
              <strong>${exams.length}</strong>
              <span>الامتحانات</span>
            </div>
          </div>

        </section>

        <section class="dashboard-section">

          <div class="section-header">
            <h2>التخصصات التعليمية</h2>

            <button class="btn btn-secondary"
              onclick="MEDApp.navigate('specialties')">
              عرض الكل
            </button>
          </div>

          <div class="specialty-grid">

            ${specialties.slice(0, 6).map(specialty => {
              const image =
                specialty.iconImage ||
                specialty.image ||
                "";

              return `
                <div class="specialty-card"
                  onclick="MEDApp.openSpecialty('${safeID(specialty.id)}')">

                  <div class="specialty-icon">
                    ${
                      image
                        ? `<img src="${image}" alt="">`
                        : `<span>${escapeHTML(specialty.icon || "🎓")}</span>`
                    }
                  </div>

                  <div class="specialty-info">
                    <h3>
                      ${escapeHTML(
                        specialty.nameAr ||
                        specialty.name ||
                        "التخصص"
                      )}
                    </h3>

                    <p>
                      ${escapeHTML(specialty.nameEn || "")}
                    </p>
                  </div>

                  <span class="card-arrow">←</span>
                </div>
              `;
            }).join("")}

          </div>

          ${
            specialties.length === 0
              ? `
                <div class="empty-state">
                  <h3>لم تتم إضافة تخصصات</h3>
                  <p>يمكن إضافة التخصصات من إدارة المحتوى.</p>
                  <button class="btn btn-primary"
                    onclick="MEDApp.navigate('admin')">
                    إدارة التخصصات
                  </button>
                </div>
              `
              : ""
          }

        </section>

        <section class="dashboard-section">

          <div class="section-header">
            <h2>الوصول السريع</h2>
          </div>

          <div class="quick-actions">

            <button class="quick-action-card"
              onclick="MEDApp.navigate('learning')">
              <span>📚</span>
              <strong>الدروس</strong>
            </button>

            <button class="quick-action-card"
              onclick="MEDApp.navigate('practical')">
              <span>🧪</span>
              <strong>التطبيق العملي</strong>
            </button>

            <button class="quick-action-card"
              onclick="MEDApp.navigate('interactive')">
              <span>🔬</span>
              <strong>التفاعلي</strong>
            </button>

            <button class="quick-action-card"
              onclick="MEDApp.navigate('exams')">
              <span>📝</span>
              <strong>الامتحانات</strong>
            </button>

          </div>

        </section>

      </div>
    `;
  }

  /* =======================================================
     SPECIALTIES
  ======================================================= */

  function renderSpecialtiesPage() {
    const container = getPageContainer();
    const specialties = getSpecialties();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>التخصصات الطبية</h1>
          <p>اختر تخصصك للوصول إلى المحتوى التعليمي</p>
        </div>

        <div class="specialty-grid">

          ${
            specialties.length
              ? specialties.map(specialty => {
                  const image =
                    specialty.iconImage ||
                    specialty.image ||
                    "";

                  return `
                    <div class="specialty-card"
                      onclick="MEDApp.openSpecialty('${safeID(specialty.id)}')">

                      <div class="specialty-icon">
                        ${
                          image
                            ? `<img src="${image}" alt="">`
                            : `<span>${escapeHTML(specialty.icon || "🎓")}</span>`
                        }
                      </div>

                      <div class="specialty-info">
                        <h3>
                          ${escapeHTML(
                            specialty.nameAr ||
                            specialty.name ||
                            ""
                          )}
                        </h3>

                        <p>
                          ${escapeHTML(specialty.nameEn || "")}
                        </p>

                        <small>
                          ${escapeHTML(
                            specialty.descriptionAr ||
                            specialty.description ||
                            ""
                          )}
                        </small>
                      </div>

                      <span class="card-arrow">←</span>

                    </div>
                  `;
                }).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد تخصصات بعد</h3>
                  <p>أضف التخصصات من إدارة المحتوى.</p>
                  <button class="btn btn-primary"
                    onclick="MEDApp.navigate('admin')">
                    إدارة التخصصات
                  </button>
                </div>
              `
          }

        </div>

      </div>
    `;
  }

  function openSpecialty(id) {
    if (!STORAGE) {
      showToast("نظام البيانات غير جاهز", "error");
      return;
    }

    let specialty = null;
    let lessons = [];
    let exams = [];

    try {
      specialty = STORAGE.getSpecialtyByID?.(id);

      lessons =
        STORAGE.getLessonsBySpecialty?.(id) || [];

      exams =
        STORAGE.getExamsBySpecialty?.(id) || [];

    } catch (error) {
      console.error("Specialty loading error:", error);
    }

    if (!specialty) {
      showToast("التخصص غير موجود", "error");
      return;
    }

    const container = getPageContainer();

    container.innerHTML = `
      <div class="specialty-detail-page">

        <button class="btn btn-secondary"
          onclick="MEDApp.navigate('specialties')">
          ← العودة إلى التخصصات
        </button>

        <div class="specialty-hero">

          <div class="specialty-icon large">
            ${
              specialty.iconImage
                ? `<img src="${specialty.iconImage}" alt="">`
                : `<span>${escapeHTML(specialty.icon || "🎓")}</span>`
            }
          </div>

          <div>
            <h1>
              ${escapeHTML(
                specialty.nameAr ||
                specialty.name ||
                ""
              )}
            </h1>

            <h3>
              ${escapeHTML(specialty.nameEn || "")}
            </h3>

            <p>
              ${escapeHTML(
                specialty.descriptionAr ||
                specialty.description ||
                ""
              )}
            </p>
          </div>

        </div>

        <div class="stats-grid">

          <div class="stat-card">
            <strong>${lessons.length}</strong>
            <span>الدروس</span>
          </div>

          <div class="stat-card">
            <strong>${exams.length}</strong>
            <span>الامتحانات</span>
          </div>

        </div>

        <div class="dashboard-section">

          <div class="section-header">
            <h2>دروس التخصص</h2>
          </div>

          <div class="lesson-grid">

            ${
              lessons.length
                ? lessons.map(lesson => `
                    <div class="lesson-card"
                      onclick="MEDApp.openLesson('${safeID(lesson.id)}')">

                      ${
                        lesson.coverImage
                          ? `
                            <div class="lesson-cover">
                              <img src="${lesson.coverImage}" alt="">
                            </div>
                          `
                          : ""
                      }

                      <div class="lesson-card-content">

                        <h3>
                          ${escapeHTML(
                            lesson.titleAr ||
                            lesson.title ||
                            ""
                          )}
                        </h3>

                        <p>
                          ${escapeHTML(lesson.titleEn || "")}
                        </p>

                        <span>
                          ${lesson.duration || 0} دقيقة
                        </span>

                      </div>

                    </div>
                  `).join("")
                : `
                  <div class="empty-state">
                    <h3>لا توجد دروس حالياً</h3>
                    <p>سيتم إضافة الدروس لهذا التخصص قريباً.</p>
                  </div>
                `
            }

          </div>

        </div>

        <div class="dashboard-section">

          <div class="section-header">
            <h2>امتحانات التخصص</h2>
          </div>

          <div class="exam-grid">

            ${
              exams.length
                ? exams.map(exam => `
                    <div class="exam-card"
                      onclick="MEDApp.startExam('${safeID(exam.id)}')">

                      <h3>
                        ${escapeHTML(
                          exam.titleAr ||
                          exam.name ||
                          "امتحان"
                        )}
                      </h3>

                      <p>
                        ${escapeHTML(exam.titleEn || "")}
                      </p>

                      <div class="exam-meta">
                        <span>
                          ${exam.questions?.length || 0} سؤال
                        </span>

                        <span>
                          ${exam.duration || 30} دقيقة
                        </span>
                      </div>

                      <button class="btn btn-primary">
                        بدء الامتحان
                      </button>

                    </div>
                  `).join("")
                : `
                  <div class="empty-state">
                    <h3>لا توجد امتحانات</h3>
                  </div>
                `
            }

          </div>

        </div>

      </div>
    `;
  }

  /* =======================================================
     LEARNING
  ======================================================= */

  function renderLearningPage() {
    const container = getPageContainer();
    const lessons = getLessons();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>التعلم</h1>
          <p>جميع الدروس التعليمية في المنصة</p>
        </div>

        <div class="lesson-grid">

          ${
            lessons.length
              ? lessons.map(lesson => `
                  <div class="lesson-card"
                    onclick="MEDApp.openLesson('${safeID(lesson.id)}')">

                    ${
                      lesson.coverImage
                        ? `
                          <div class="lesson-cover">
                            <img src="${lesson.coverImage}" alt="">
                          </div>
                        `
                        : ""
                    }

                    <div class="lesson-card-content">

                      <h3>
                        ${escapeHTML(
                          lesson.titleAr ||
                          lesson.title ||
                          ""
                        )}
                      </h3>

                      <p>
                        ${escapeHTML(lesson.titleEn || "")}
                      </p>

                      <span>
                        ${lesson.duration || 0} دقيقة
                      </span>

                    </div>

                  </div>
                `).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد دروس بعد</h3>
                  <p>يمكن إضافة الدروس من إدارة المحتوى.</p>
                  <button class="btn btn-primary"
                    onclick="MEDApp.navigate('admin')">
                    إضافة الدروس
                  </button>
                </div>
              `
          }

        </div>

      </div>
    `;
  }

  /* =======================================================
     PRACTICAL
  ======================================================= */

  function renderPracticalPage() {
    const container = getPageContainer();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>التطبيق العملي</h1>
          <p>التعلم من خلال المحاكاة والتجارب العملية</p>
        </div>

        <div class="interactive-grid">

          <div class="interactive-card">
            <div class="interactive-icon">🧪</div>
            <h3>Laboratory Simulation</h3>
            <p>محاكاة العمل داخل المختبر الطبي</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('laboratory')">
              الدخول
            </button>
          </div>

          <div class="interactive-card">
            <div class="interactive-icon">🩸</div>
            <h3>Hematology Practical</h3>
            <p>تعلم تطبيقات علم الدم</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('hematology')">
              الدخول
            </button>
          </div>

          <div class="interactive-card">
            <div class="interactive-icon">🔬</div>
            <h3>Microscopy</h3>
            <p>استكشاف العينات تحت المجهر</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('microscopy')">
              الدخول
            </button>
          </div>

        </div>

      </div>
    `;
  }

  /* =======================================================
     INTERACTIVE
  ======================================================= */

  function renderInteractivePage() {
    const container = getPageContainer();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>التعلم التفاعلي</h1>
          <p>استكشف العلوم الطبية بطريقة تفاعلية</p>
        </div>

        <div class="interactive-grid">

          <div class="interactive-card">
            <div class="interactive-icon">🫀</div>
            <h3>3D Anatomy</h3>
            <p>استكشاف تشريح جسم الإنسان</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('anatomy')">
              استكشاف
            </button>
          </div>

          <div class="interactive-card">
            <div class="interactive-icon">🩸</div>
            <h3>Cell Morphology</h3>
            <p>التعرف على أشكال الخلايا</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('morphology')">
              استكشاف
            </button>
          </div>

          <div class="interactive-card">
            <div class="interactive-icon">🧬</div>
            <h3>Molecular Biology</h3>
            <p>استكشاف الجزيئات والعمليات الحيوية</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('molecular')">
              استكشاف
            </button>
          </div>

          <div class="interactive-card">
            <div class="interactive-icon">💉</div>
            <h3>Injection Simulator</h3>
            <p>محاكاة تعليمية لطرق الحقن</p>
            <button class="btn btn-primary"
              onclick="MEDApp.openInteractive('injection')">
              استكشاف
            </button>
          </div>

        </div>

      </div>
    `;
  }

  function openInteractive(type) {
    const container = getPageContainer();

    const titles = {
      laboratory: "Laboratory Simulation",
      hematology: "Hematology Practical",
      microscopy: "Microscopy",
      anatomy: "3D Anatomy",
      morphology: "Cell Morphology",
      molecular: "Molecular Biology",
      injection: "Injection Simulator"
    };

    const title = titles[type] || "Interactive Module";

    container.innerHTML = `
      <div class="page-content">

        <button class="btn btn-secondary"
          onclick="MEDApp.navigate('interactive')">
          ← العودة
        </button>

        <div class="interactive-detail">

          <div class="interactive-placeholder">

            <div class="interactive-placeholder-icon">🔬</div>

            <h1>${escapeHTML(title)}</h1>

            <p>
              سيتم بناء الوحدة التفاعلية الخاصة بهذا القسم
            </p>

            <div class="coming-soon">
              COMING SOON
            </div>

          </div>

        </div>

      </div>
    `;
  }

  /* =======================================================
     EXAMS
  ======================================================= */

  function renderExamsPage() {
    const container = getPageContainer();
    const exams = getExams();
    const specialties = getSpecialties();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>الامتحانات</h1>
          <p>اختبر معلوماتك الطبية</p>
        </div>

        <div class="exam-grid">

          ${
            exams.length
              ? exams.map(exam => {
                  const specialty = specialties.find(
                    item => item.id === exam.specialtyID
                  );

                  return `
                    <div class="exam-card"
                      onclick="MEDApp.startExam('${safeID(exam.id)}')">

                      <div class="exam-card-icon">📝</div>

                      <h3>
                        ${escapeHTML(
                          exam.titleAr ||
                          exam.name ||
                          ""
                        )}
                      </h3>

                      <p>
                        ${escapeHTML(exam.titleEn || "")}
                      </p>

                      <span class="exam-specialty">
                        ${escapeHTML(
                          specialty?.nameAr ||
                          specialty?.name ||
                          ""
                        )}
                      </span>

                      <div class="exam-meta">
                        <span>
                          ${exam.questions?.length || 0} سؤال
                        </span>

                        <span>
                          ${exam.duration || 30} دقيقة
                        </span>
                      </div>

                      <button class="btn btn-primary">
                        بدء الامتحان
                      </button>

                    </div>
                  `;
                }).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد امتحانات</h3>
                  <p>يمكن إنشاء الامتحانات من إدارة المحتوى.</p>
                  <button class="btn btn-primary"
                    onclick="MEDApp.navigate('admin')">
                    إدارة الامتحانات
                  </button>
                </div>
              `
          }

        </div>

      </div>
    `;
  }

  function startExam(id) {
    if (EXAMS && typeof EXAMS.startExam === "function") {
      try {
        EXAMS.startExam(id);
      } catch (error) {
        console.error("Exam start error:", error);
        showToast("تعذر بدء الامتحان", "error");
      }
    } else {
      showToast("نظام الامتحانات غير جاهز", "error");
    }
  }

  /* =======================================================
     LIBRARY
  ======================================================= */

  function renderLibraryPage() {
    const container = getPageContainer();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>المكتبة الطبية</h1>
          <p>المراجع والمصادر التعليمية</p>
        </div>

        <div class="empty-state">
          <div class="empty-state-icon">📖</div>
          <h3>المكتبة قيد التطوير</h3>
          <p>سيتم إضافة الكتب والمراجع لاحقاً.</p>
        </div>

      </div>
    `;
  }

  /* =======================================================
     FAVORITES
  ======================================================= */

  function renderFavoritesPage() {
    const container = getPageContainer();

    const favorites = STORAGE?.getFavorites?.() || [];

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>المفضلة</h1>
          <p>الدروس التي قمت بحفظها</p>
        </div>

        <div class="lesson-grid">

          ${
            favorites.length
              ? favorites.map(item => `
                  <div class="lesson-card">

                    <h3>
                      ${escapeHTML(item.title || "")}
                    </h3>

                    <p>
                      ${escapeHTML(item.type || "")}
                    </p>

                  </div>
                `).join("")
              : `
                <div class="empty-state">
                  <h3>قائمة المفضلة فارغة</h3>
                </div>
              `
          }

        </div>

      </div>
    `;
  }

  /* =======================================================
     NOTES
  ======================================================= */

  function renderNotesPage() {
    const container = getPageContainer();
    const notes = STORAGE?.getNotes?.() || [];

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>ملاحظاتي</h1>
          <p>ملاحظاتك التعليمية الخاصة</p>
        </div>

        <button class="btn btn-primary"
          onclick="MEDApp.openNoteForm()">
          ＋ إضافة ملاحظة
        </button>

        <div class="notes-grid">

          ${
            notes.length
              ? notes.map(note => `
                  <div class="note-card">

                    <h3>
                      ${escapeHTML(note.title || "ملاحظة")}
                    </h3>

                    <p>
                      ${escapeHTML(note.content || "")}
                    </p>

                    <button class="btn btn-danger"
                      onclick="MEDApp.deleteNote('${safeID(note.id)}')">
                      حذف
                    </button>

                  </div>
                `).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد ملاحظات</h3>
                </div>
              `
          }

        </div>

      </div>
    `;
  }

  function openNoteForm() {
    const overlay = $("#modal-overlay");
    const modal = $("#modal-container");

    if (!overlay || !modal) {
      showToast("نافذة الملاحظات غير متاحة", "error");
      return;
    }

    modal.innerHTML = `
      <div class="modal-header">

        <h2>إضافة ملاحظة</h2>

        <button class="modal-close"
          type="button"
          onclick="MEDApp.closeModal()">
          ×
        </button>

      </div>

      <div class="modal-content">

        <div class="form-group">
          <label for="note-title">عنوان الملاحظة</label>
          <input type="text" id="note-title"
            placeholder="عنوان الملاحظة">
        </div>

        <div class="form-group">
          <label for="note-content">الملاحظة</label>
          <textarea id="note-content"
            rows="6"
            placeholder="اكتب ملاحظتك هنا..."></textarea>
        </div>

      </div>

      <div class="modal-footer">

        <button class="btn btn-secondary"
          onclick="MEDApp.closeModal()">
          إلغاء
        </button>

        <button class="btn btn-primary"
          onclick="MEDApp.saveNote()">
          حفظ
        </button>

      </div>
    `;

    overlay.classList.remove("hidden");
    overlay.classList.add("active");
    overlay.style.display = "flex";
  }

  function saveNote() {
    const title = $("#note-title")?.value.trim();
    const content = $("#note-content")?.value.trim();

    if (!content) {
      showToast("اكتب الملاحظة أولاً", "error");
      return;
    }

    if (!STORAGE || typeof STORAGE.addNote !== "function") {
      showToast("نظام الملاحظات غير جاهز", "error");
      return;
    }

    try {
      STORAGE.addNote({
        title: title || "ملاحظة",
        content,
        createdAt: new Date().toISOString()
      });

      closeModal();
      renderNotesPage();

      showToast("تم حفظ الملاحظة");

    } catch (error) {
      console.error("Save note error:", error);
      showToast("تعذر حفظ الملاحظة", "error");
    }
  }

  function deleteNote(id) {
    if (!confirm("هل تريد حذف الملاحظة؟")) return;

    try {
      STORAGE?.deleteNote?.(id);
      renderNotesPage();
      showToast("تم حذف الملاحظة");

    } catch (error) {
      console.error("Delete note error:", error);
      showToast("تعذر حذف الملاحظة", "error");
    }
  }

  /* =======================================================
     SETTINGS
  ======================================================= */

  function renderSettingsPage() {
    const container = getPageContainer();
    const settings = getSettings();

    container.innerHTML = `
      <div class="page-content">

        <div class="page-heading">
          <h1>الإعدادات</h1>
          <p>إعدادات المنصة</p>
        </div>

        <div class="settings-card">

          <div class="settings-row">
            <div>
              <h3>المظهر</h3>
              <p>تغيير الوضع بين الداكن والفاتح</p>
            </div>

            <select id="theme-setting">
              <option value="dark"
                ${settings.theme === "dark" ? "selected" : ""}>
                داكن
              </option>

              <option value="light"
                ${settings.theme === "light" ? "selected" : ""}>
                فاتح
              </option>
            </select>
          </div>

          <div class="settings-row">
            <div>
              <h3>الإشعارات</h3>
              <p>إظهار إشعارات التطبيق</p>
            </div>

            <input type="checkbox"
              id="notifications-setting"
              ${settings.notifications ? "checked" : ""}>
          </div>

          <div class="settings-row">
            <div>
              <h3>الصوت</h3>
              <p>تفعيل أصوات التطبيق</p>
            </div>

            <input type="checkbox"
              id="sound-setting"
              ${settings.sound ? "checked" : ""}>
          </div>

        </div>

        <div class="settings-card">

          <h2>البيانات</h2>

          <button class="btn btn-secondary"
            onclick="MEDApp.exportBackup()">
            📦 تصدير نسخة احتياطية
          </button>

          <button class="btn btn-secondary"
            onclick="MEDApp.importBackup()">
            📥 استعادة نسخة احتياطية
          </button>

          <button class="btn btn-danger"
            onclick="MEDApp.clearData()">
            🗑️ حذف جميع البيانات
          </button>

        </div>

        <div class="settings-card">

          <h2>حساب الطالب</h2>

          <p>
            ${escapeHTML(getStudentName())}
          </p>

          <button class="btn btn-danger"
            onclick="MEDApp.logout()">
            تسجيل الخروج
          </button>

        </div>

      </div>
    `;

    $("#theme-setting")?.addEventListener("change", event => {
      const theme = event.target.value;

      STORAGE?.updateSettings?.({ theme });

      setTheme(theme);

      showToast("تم تغيير المظهر");
    });

    $("#notifications-setting")?.addEventListener("change", event => {
      STORAGE?.updateSettings?.({
        notifications: event.target.checked
      });
    });

    $("#sound-setting")?.addEventListener("change", event => {
      STORAGE?.updateSettings?.({
        sound: event.target.checked
      });
    });
  }

  /* =======================================================
     BACKUP
  ======================================================= */

  function exportBackup() {
    if (STORAGE && typeof STORAGE.exportBackup === "function") {
      try {
        STORAGE.exportBackup();
        showToast("تم تجهيز النسخة الاحتياطية");

      } catch (error) {
        console.error("Backup export error:", error);
        showToast("تعذر تصدير النسخة الاحتياطية", "error");
      }
    } else {
      showToast("ميزة النسخ الاحتياطي غير جاهزة", "error");
    }
  }

  function importBackup() {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = ".json,application/json";

    input.onchange = event => {
      const file = event.target.files?.[0];

      if (!file) return;

      const reader = new FileReader();

      reader.onload = event => {
        try {
          const backup = JSON.parse(event.target.result);

          if (!STORAGE || typeof STORAGE.restoreBackup !== "function") {
            throw new Error("Restore function unavailable");
          }

          STORAGE.restoreBackup(backup);

          showToast("تم استعادة النسخة الاحتياطية");

          setTimeout(() => {
            location.reload();
          }, 1000);

        } catch (error) {
          console.error("Backup restore error:", error);

          showToast(
            "ملف النسخة الاحتياطية غير صحيح",
            "error"
          );
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }

  function clearData() {
    const confirmed = confirm(
      "تحذير: سيتم حذف جميع بيانات المنصة. هل أنت متأكد؟"
    );

    if (!confirmed) return;

    try {
      if (
        STORAGE &&
        typeof STORAGE.clearAllData === "function"
      ) {
        STORAGE.clearAllData();

        showToast("تم حذف البيانات");

        setTimeout(() => {
          location.reload();
        }, 1000);

      } else {
        showToast("ميزة حذف البيانات غير متاحة", "error");
      }

    } catch (error) {
      console.error("Clear data error:", error);
      showToast("تعذر حذف البيانات", "error");
    }
  }

  /* =======================================================
     MODAL
  ======================================================= */

  function closeModal() {
    const overlay = $("#modal-overlay");

    if (!overlay) return;

    overlay.classList.remove("active");
    overlay.classList.add("hidden");
    overlay.style.display = "none";
  }

  /* =======================================================
     SIDEBAR
  ======================================================= */

  function toggleSidebar() {
    const sidebar = $("#sidebar");
    const overlay = $("#sidebar-overlay");

    if (!sidebar) return;

    sidebar.classList.toggle("open");

    if (overlay) {
      overlay.classList.toggle(
        "active",
        sidebar.classList.contains("open")
      );
    }
  }

  function closeSidebar() {
    const sidebar = $("#sidebar");
    const overlay = $("#sidebar-overlay");

    sidebar?.classList.remove("open");
    overlay?.classList.remove("active");
  }

  /* =======================================================
     EVENTS
  ======================================================= */

  function bindGlobalEvents() {
    if (globalEventsBound) return;

    globalEventsBound = true;

    $("#login-form")?.addEventListener(
      "submit",
      handleLogin
    );

    $("#sidebar-toggle")?.addEventListener(
      "click",
      toggleSidebar
    );

    $("#sidebar-close")?.addEventListener(
      "click",
      closeSidebar
    );

    $("#sidebar-overlay")?.addEventListener(
      "click",
      closeSidebar
    );

    $("#theme-toggle")?.addEventListener(
      "click",
      toggleTheme
    );

    $("#modal-close")?.addEventListener(
      "click",
      closeModal
    );

    $("#modal-overlay")?.addEventListener(
      "click",
      event => {
        if (event.target.id === "modal-overlay") {
          closeModal();
        }
      }
    );

    bindNavigation();

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeModal();
        closeSidebar();
      }
    });
  }

  function toggleTheme() {
    const settings = getSettings();

    const nextTheme =
      settings.theme === "dark"
        ? "light"
        : "dark";

    try {
      STORAGE?.updateSettings?.({
        theme: nextTheme
      });
    } catch (error) {
      console.error("Theme settings error:", error);
    }

    setTheme(nextTheme);

    showToast(
      nextTheme === "dark"
        ? "تم تفعيل الوضع الداكن"
        : "تم تفعيل الوضع الفاتح"
    );
  }

  /* =======================================================
     LESSONS
  ======================================================= */

  function openLesson(id) {
    if (LESSONS && typeof LESSONS.openLesson === "function") {
      try {
        LESSONS.openLesson(id);
      } catch (error) {
        console.error("Lesson opening error:", error);
        showToast("تعذر فتح الدرس", "error");
      }

      return;
    }

    showToast("نظام الدروس غير جاهز", "error");
  }

  /* =======================================================
     UNAVAILABLE
  ======================================================= */

  function renderUnavailable(title) {
    const container = getPageContainer();

    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <h2>${escapeHTML(title)}</h2>
        <p>هذه الصفحة قيد التطوير</p>
      </div>
    `;
  }

  /* =======================================================
     PUBLIC API
  ======================================================= */

  return {
    init,

    showToast,
    navigate,

    renderPage,
    renderDashboard,

    openSpecialty,
    openLesson,
    startExam,
    openInteractive,

    openNoteForm,
    saveNote,
    deleteNote,

    renderSettingsPage,
    exportBackup,
    importBackup,
    clearData,

    closeModal,
    toggleSidebar,
    closeSidebar,

    logout
  };

})();

/* =========================================================
   START APPLICATION
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  MEDApp.init();
});

/* Safety fallback: prevent infinite loading screen */
window.addEventListener("load", () => {
  setTimeout(() => {
    const loading = document.getElementById("loading-screen");

    if (loading) {
      loading.classList.add("hidden");
      loading.style.display = "none";
    }
  }, 2500);
});

/* Report JavaScript errors */
window.addEventListener("error", event => {
  console.error("Global application error:", event.error || event.message);
});

window.addEventListener("unhandledrejection", event => {
  console.error("Unhandled promise rejection:", event.reason);
});
