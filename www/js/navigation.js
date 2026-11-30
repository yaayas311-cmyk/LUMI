
/* =========================================================
   MEDICAL LEARNING PLATFORM
   Navigation Manager
   File: www/js/navigation.js
========================================================= */

(function () {
  "use strict";

  const pages = {
    dashboard: {
      title: "الرئيسية",
      englishTitle: "Dashboard",
      icon: "🏠"
    },

    specialties: {
      title: "التخصصات الطبية",
      englishTitle: "Medical Specialties",
      icon: "🩺"
    },

    learning: {
      title: "التعلم والدروس",
      englishTitle: "Learning & Lessons",
      icon: "📚"
    },

    practical: {
      title: "التدريب العملي",
      englishTitle: "Practical Training",
      icon: "🔬"
    },

    interactive: {
      title: "التعلم التفاعلي",
      englishTitle: "Interactive Learning",
      icon: "🧬"
    },

    exams: {
      title: "الامتحانات",
      englishTitle: "Exams",
      icon: "📝"
    },

    library: {
      title: "المكتبة الطبية",
      englishTitle: "Medical Library",
      icon: "📖"
    },

    favorites: {
      title: "المفضلة",
      englishTitle: "Favorites",
      icon: "⭐"
    },

    notes: {
      title: "ملاحظاتي",
      englishTitle: "My Notes",
      icon: "🗒️"
    },

    admin: {
      title: "إدارة المنصة",
      englishTitle: "Platform Administration",
      icon: "⚙️"
    },

    settings: {
      title: "الإعدادات",
      englishTitle: "Settings",
      icon: "🔧"
    }
  };

  let currentPage = "dashboard";

  /* ===============================
     ELEMENTS
  =============================== */

  function getElement(id) {
    return document.getElementById(id);
  }

  /* ===============================
     PAGE TITLE
  =============================== */

  function updatePageTitle(pageKey) {
    const page = pages[pageKey];

    if (!page) return;

    const titleElement = getElement("current-page-title");

    if (titleElement) {
      titleElement.textContent = page.title;
    }

    document.title =
      page.title + " | Medical Learning Platform";
  }

  /* ===============================
     ACTIVE NAVIGATION
  =============================== */

  function updateActiveNavigation(pageKey) {
    document.querySelectorAll("[data-page]").forEach(button => {
      const buttonPage = button.dataset.page;

      button.classList.toggle(
        "active",
        buttonPage === pageKey
      );
    });
  }

  /* ===============================
     PAGE NAVIGATION
  =============================== */

  function navigateTo(pageKey) {
    if (!pages[pageKey]) {
      console.warn("Unknown page:", pageKey);
      return false;
    }

    currentPage = pageKey;

    updatePageTitle(pageKey);
    updateActiveNavigation(pageKey);

    closeSidebar();

    document.dispatchEvent(
      new CustomEvent("pageChanged", {
        detail: {
          page: pageKey,
          pageInfo: pages[pageKey]
        }
      })
    );

    return true;
  }

  /* ===============================
     SIDEBAR
  =============================== */

  function getSidebar() {
    return getElement("sidebar");
  }

  function createSidebarOverlay() {
    let overlay = getElement("sidebar-overlay");

    if (overlay) return overlay;

    overlay = document.createElement("div");

    overlay.id = "sidebar-overlay";
    overlay.className = "sidebar-overlay";

    document.body.appendChild(overlay);

    overlay.addEventListener("click", closeSidebar);

    return overlay;
  }

  function openSidebar() {
    const sidebar = getSidebar();

    if (!sidebar) return;

    const overlay = createSidebarOverlay();

    sidebar.classList.add("open");
    overlay.classList.add("active");

    document.body.classList.add("sidebar-open");
  }

  function closeSidebar() {
    const sidebar = getSidebar();
    const overlay = getElement("sidebar-overlay");

    if (sidebar) {
      sidebar.classList.remove("open");
    }

    if (overlay) {
      overlay.classList.remove("active");
    }

    document.body.classList.remove("sidebar-open");
  }

  function toggleSidebar() {
    const sidebar = getSidebar();

    if (!sidebar) return;

    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  /* ===============================
     EVENT LISTENERS
  =============================== */

  function setupNavigationButtons() {
    document.querySelectorAll("[data-page]").forEach(button => {
      button.addEventListener("click", function () {
        const pageKey = this.dataset.page;

        navigateTo(pageKey);
      });
    });
  }

  function setupSidebarToggle() {
    const toggleButton = getElement("sidebar-toggle");

    if (!toggleButton) return;

    toggleButton.addEventListener("click", toggleSidebar);
  }

  function setupKeyboardNavigation() {
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeSidebar();
      }
    });
  }

  /* ===============================
     INITIALIZATION
  =============================== */

  function initialize() {
    setupNavigationButtons();
    setupSidebarToggle();
    setupKeyboardNavigation();

    navigateTo("dashboard");
  }

  /* ===============================
     PUBLIC API
  =============================== */

  window.MEDNavigation = {
    initialize,
    navigateTo,
    openSidebar,
    closeSidebar,
    toggleSidebar,
    getCurrentPage: function () {
      return currentPage;
    },
    getPages: function () {
      return pages;
    }
  };

})();
