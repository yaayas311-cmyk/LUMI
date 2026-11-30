
/* =========================================================
   MEDICAL LEARNING HUB
   ADMIN PANEL
   File: www/js/admin.js
========================================================= */

window.MEDAdmin = (() => {

  const STORAGE = window.MEDStorage;
  const LESSONS = window.MEDLessons;
  const EXAMS = window.MEDExams;

  let currentImage = "";
  let currentEditID = null;

  /* ---------- HELPERS ---------- */

  function esc(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[character]));
  }

  function getPageContainer() {
    return document.getElementById("page-container");
  }

  function getModal() {
    return document.getElementById("modal-container");
  }

  function showToast(message, type = "success") {
    if (window.MEDApp && typeof MEDApp.showToast === "function") {
      MEDApp.showToast(message, type);
      return;
    }

    const container = document.getElementById("toast-container");

    if (!container) {
      alert(message);
      return;
    }

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
  }

  function openModal(title, content, footer = "") {
    const overlay = document.getElementById("modal-overlay");
    const modal = getModal();

    if (!overlay || !modal) {
      alert("Modal container is missing from index.html");
      return;
    }

    modal.innerHTML = `
      <div class="modal-header">
        <h2>${title}</h2>
        <button class="modal-close" onclick="MEDAdmin.closeModal()">×</button>
      </div>

      <div class="modal-body">
        ${content}
      </div>

      ${footer ? `
        <div class="modal-footer">
          ${footer}
        </div>
      ` : ""}
    `;

    overlay.classList.add("active");
    overlay.style.display = "flex";
  }

  function closeModal() {
    const overlay = document.getElementById("modal-overlay");

    if (overlay) {
      overlay.classList.remove("active");
      overlay.style.display = "none";
    }

    currentImage = "";
    currentEditID = null;
  }

  function getSpecialties() {
    return STORAGE.getSpecialties() || [];
  }

  function getLessons() {
    return STORAGE.getLessons() || [];
  }

  function getExams() {
    return STORAGE.getExams() || [];
  }

  function countBySpecialty(items, specialtyID) {
    return items.filter(item =>
      item.specialtyID === specialtyID
    ).length;
  }

  function getImage(item) {
    return item.iconImage || item.image || item.icon || "";
  }

  function getSpecialtyName(specialty) {
    return specialty.nameAr ||
           specialty.titleAr ||
           specialty.name ||
           "تخصص";
  }

  /* ---------- ADMIN DASHBOARD ---------- */

  function render() {
    const container = getPageContainer();

    if (!container) return;

    const specialties = getSpecialties();
    const lessons = getLessons();
    const exams = getExams();

    container.innerHTML = `
      <div class="admin-dashboard">

        <div class="page-heading">
          <div>
            <h1>لوحة الإدارة</h1>
            <p>إدارة محتوى المنصة التعليمية الطبية</p>
          </div>
        </div>

        <div class="stats-grid">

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
              <span>الدروس</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div>
              <strong>${exams.length}</strong>
              <span>الامتحانات</span>
            </div>
          </div>

        </div>

        <div class="admin-section">
          <div class="section-header">
            <div>
              <h2>إدارة التخصصات</h2>
              <p>إضافة تخصص أو تعديل الاسم والصورة</p>
            </div>

            <button class="btn btn-primary"
              onclick="MEDAdmin.openSpecialtyForm()">
              ＋ إضافة تخصص
            </button>
          </div>

          <div class="specialty-grid admin-specialty-grid">
            ${specialties.map(specialty => {
              const image = getImage(specialty);

              return `
                <div class="specialty-card admin-card">

                  <div class="specialty-icon">
                    ${
                      image
                        ? `<img src="${image}" alt="">`
                        : `<span>${esc(specialty.icon || "🎓")}</span>`
                    }
                  </div>

                  <div class="specialty-info">
                    <h3>${esc(getSpecialtyName(specialty))}</h3>
                    <p>
                      ${countBySpecialty(lessons, specialty.id)}
                      درس
                      ·
                      ${countBySpecialty(exams, specialty.id)}
                      امتحان
                    </p>
                  </div>

                  <div class="admin-actions">
                    <button class="btn btn-secondary"
                      onclick="MEDAdmin.openSpecialtyForm('${specialty.id}')">
                      ✏️ تعديل
                    </button>

                    <button class="btn btn-danger"
                      onclick="MEDAdmin.deleteSpecialty('${specialty.id}')">
                      🗑️ حذف
                    </button>
                  </div>

                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="admin-section">
          <div class="section-header">
            <div>
              <h2>إدارة الدروس</h2>
              <p>إضافة الدروس والصور والصفحات التعليمية</p>
            </div>

            <button class="btn btn-primary"
              onclick="MEDAdmin.openLessonForm()">
              ＋ إضافة درس
            </button>
          </div>

          <div class="admin-list">
            ${lessons.length === 0
              ? `<div class="empty-state">
                  <h3>لا توجد دروس بعد</h3>
                  <p>ابدأ بإضافة أول درس إلى المنصة</p>
                </div>`
              : lessons.map(lesson => `
                <div class="admin-list-item">

                  <div class="admin-list-info">
                    <h3>${esc(lesson.titleAr || lesson.nameAr || "درس")}</h3>
                    <p>${esc(lesson.titleEn || "")}</p>
                  </div>

                  <div class="admin-actions">

                    <button class="btn btn-secondary"
                      onclick="MEDAdmin.editLesson('${lesson.id}')">
                      ✏️ تعديل
                    </button>

                    <button class="btn btn-danger"
                      onclick="MEDAdmin.deleteLesson('${lesson.id}')">
                      🗑️ حذف
                    </button>

                  </div>

                </div>
              `).join("")
            }
          </div>
        </div>

        <div class="admin-section">
          <div class="section-header">
            <div>
              <h2>إدارة الامتحانات</h2>
              <p>امتحانات MCQ و True / False لكل تخصص</p>
            </div>

            <button class="btn btn-primary"
              onclick="MEDAdmin.openExamManagement()">
              إدارة الامتحانات
            </button>
          </div>
        </div>

      </div>
    `;
  }

  /* ---------- SPECIALTY MANAGEMENT ---------- */

  function openSpecialtyForm(id = null) {
    currentEditID = id;

    const specialty = id
      ? STORAGE.getSpecialtyByID(id)
      : null;

    currentImage = specialty
      ? getImage(specialty)
      : "";

    openModal(
      id ? "تعديل التخصص" : "إضافة تخصص جديد",
      `
        <form id="specialty-form">

          <div class="form-group">
            <label>اسم التخصص بالعربي</label>
            <input
              type="text"
              id="specialty-name-ar"
              value="${esc(specialty?.nameAr || specialty?.name || "")}"
              required
            >
          </div>

          <div class="form-group">
            <label>اسم التخصص بالإنجليزي</label>
            <input
              type="text"
              id="specialty-name-en"
              value="${esc(specialty?.nameEn || "")}"
            >
          </div>

          <div class="form-group">
            <label>الوصف</label>
            <textarea
              id="specialty-description"
              rows="3"
            >${esc(specialty?.descriptionAr || specialty?.description || "")}</textarea>
          </div>

          <div class="form-group">
            <label>أيقونة التخصص</label>

            <input
              type="text"
              id="specialty-icon"
              value="${esc(specialty?.icon || "🎓")}"
              placeholder="🎓"
            >

            <small>
              يمكنك استخدام Emoji أو إضافة صورة خاصة للتخصص
            </small>
          </div>

          <div class="form-group">
            <label>صورة أيقونة التخصص</label>

            <input
              type="file"
              id="specialty-image"
              accept="image/*"
            >

            <div id="specialty-image-preview"
              class="image-preview">
              ${
                currentImage
                  ? `<img src="${currentImage}" alt="Preview">`
                  : `<div class="image-placeholder">📷 معاينة الصورة</div>`
              }
            </div>

            <button type="button"
              class="btn btn-secondary"
              onclick="MEDAdmin.removeSpecialtyImage()">
              إزالة الصورة
            </button>
          </div>

        </form>
      `,
      `
        <button class="btn btn-secondary"
          onclick="MEDAdmin.closeModal()">
          إلغاء
        </button>

        <button class="btn btn-primary"
          onclick="MEDAdmin.saveSpecialty()">
          حفظ التخصص
        </button>
      `
    );

    const imageInput = document.getElementById("specialty-image");

    imageInput?.addEventListener("change", handleSpecialtyImage);
  }

  function handleSpecialtyImage(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("الملف المختار ليس صورة", "error");
      return;
    }

    const reader = new FileReader();

    reader.onload = event => {
      currentImage = event.target.result;

      const preview = document.getElementById(
        "specialty-image-preview"
      );

      if (preview) {
        preview.innerHTML = `
          <img src="${currentImage}" alt="Preview">
        `;
      }
    };

    reader.readAsDataURL(file);
  }

  function removeSpecialtyImage() {
    currentImage = "";

    const preview = document.getElementById(
      "specialty-image-preview"
    );

    if (preview) {
      preview.innerHTML = `
        <div class="image-placeholder">
          📷 بدون صورة
        </div>
      `;
    }
  }

  function saveSpecialty() {
    const nameAr = document.getElementById(
      "specialty-name-ar"
    )?.value.trim();

    const nameEn = document.getElementById(
      "specialty-name-en"
    )?.value.trim();

    const description = document.getElementById(
      "specialty-description"
    )?.value.trim();

    const icon = document.getElementById(
      "specialty-icon"
    )?.value.trim();

    if (!nameAr) {
      showToast("يرجى كتابة اسم التخصص", "error");
      return;
    }

    const data = {
      nameAr,
      nameEn,
      descriptionAr: description,
      descriptionEn: "",
      icon: icon || "🎓",
      iconImage: currentImage,
      image: currentImage,
      updatedAt: new Date().toISOString()
    };

    try {
      if (currentEditID) {
        STORAGE.updateSpecialty(currentEditID, data);
      } else {
        data.id = STORAGE.createID();
        data.createdAt = new Date().toISOString();
        STORAGE.addSpecialty(data);
      }

      closeModal();
      render();

      showToast("تم حفظ التخصص بنجاح");
    } catch (error) {
      console.error(error);
      showToast("حدث خطأ أثناء حفظ التخصص", "error");
    }
  }

  function deleteSpecialty(id) {
    const specialty = STORAGE.getSpecialtyByID(id);

    if (!specialty) return;

    const confirmed = confirm(
      `هل تريد حذف تخصص "${getSpecialtyName(specialty)}"؟`
    );

    if (!confirmed) return;

    try {
      STORAGE.deleteSpecialty(id);
      render();
      showToast("تم حذف التخصص");
    } catch (error) {
      console.error(error);
      showToast("تعذر حذف التخصص", "error");
    }
  }

  /* ---------- LESSON MANAGEMENT ---------- */

  function openLessonForm(id = null) {
    currentEditID = id;

    const lesson = id
      ? STORAGE.getLessonByID(id)
      : null;

    const specialties = getSpecialties();

    if (!specialties.length) {
      showToast("أضف تخصصاً أولاً", "error");
      return;
    }

    openModal(
      id ? "تعديل الدرس" : "إضافة درس جديد",
      `
        <form id="lesson-form">

          <div class="form-group">
            <label>التخصص</label>

            <select id="lesson-specialty" required>
              ${specialties.map(s => `
                <option value="${s.id}"
                  ${lesson?.specialtyID === s.id ? "selected" : ""}>
                  ${esc(getSpecialtyName(s))}
                </option>
              `).join("")}
            </select>
          </div>

          <div class="form-group">
            <label>عنوان الدرس بالعربي</label>

            <input
              type="text"
              id="lesson-title-ar"
              value="${esc(lesson?.titleAr || lesson?.title || "")}"
              required
            >
          </div>

          <div class="form-group">
            <label>عنوان الدرس بالإنجليزي</label>

            <input
              type="text"
              id="lesson-title-en"
              value="${esc(lesson?.titleEn || "")}"
            >
          </div>

          <div class="form-group">
            <label>وصف الدرس</label>

            <textarea
              id="lesson-description"
              rows="3"
            >${esc(lesson?.descriptionAr || "")}</textarea>
          </div>

          <div class="form-group">
            <label>مستوى الدرس</label>

            <select id="lesson-level">
              <option value="beginner"
                ${lesson?.level === "beginner" ? "selected" : ""}>
                مبتدئ
              </option>

              <option value="intermediate"
                ${lesson?.level === "intermediate" ? "selected" : ""}>
                متوسط
              </option>

              <option value="advanced"
                ${lesson?.level === "advanced" ? "selected" : ""}>
                متقدم
              </option>
            </select>
          </div>

          <div class="form-group">
            <label>مدة الدرس بالدقائق</label>

            <input
              type="number"
              id="lesson-duration"
              min="1"
              value="${lesson?.duration || 20}"
            >
          </div>

          <div class="form-group">
            <label>صورة غلاف الدرس</label>

            <input
              type="file"
              id="lesson-cover"
              accept="image/*"
            >

            <div id="lesson-cover-preview"
              class="image-preview">
              ${
                lesson?.coverImage
                  ? `<img src="${lesson.coverImage}" alt="">`
                  : `<div class="image-placeholder">📚 غلاف الدرس</div>`
              }
            </div>
          </div>

          <div class="form-group">
            <label>محتوى الدرس</label>

            <p class="form-note">
              يمكن إضافة صفحات وصور الدرس لاحقاً من داخل إدارة الدروس.
            </p>
          </div>

        </form>
      `,
      `
        <button class="btn btn-secondary"
          onclick="MEDAdmin.closeModal()">
          إلغاء
        </button>

        <button class="btn btn-primary"
          onclick="MEDAdmin.saveLesson()">
          حفظ الدرس
        </button>
      `
    );

    document.getElementById("lesson-cover")
      ?.addEventListener("change", handleLessonCover);
  }

  function handleLessonCover(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("اختر ملف صورة", "error");
      return;
    }

    const reader = new FileReader();

    reader.onload = event => {
      currentImage = event.target.result;

      const preview = document.getElementById(
        "lesson-cover-preview"
      );

      if (preview) {
        preview.innerHTML = `
          <img src="${currentImage}" alt="">
        `;
      }
    };

    reader.readAsDataURL(file);
  }

  function saveLesson() {
    const specialtyID = document.getElementById(
      "lesson-specialty"
    )?.value;

    const titleAr = document.getElementById(
      "lesson-title-ar"
    )?.value.trim();

    const titleEn = document.getElementById(
      "lesson-title-en"
    )?.value.trim();

    const description = document.getElementById(
      "lesson-description"
    )?.value.trim();

    const level = document.getElementById(
      "lesson-level"
    )?.value;

    const duration = Number(document.getElementById(
      "lesson-duration"
    )?.value || 20);

    if (!specialtyID || !titleAr) {
      showToast("يرجى اختيار التخصص وكتابة عنوان الدرس", "error");
      return;
    }

    const oldLesson = currentEditID
      ? STORAGE.getLessonByID(currentEditID)
      : null;

    const data = {
      specialtyID,
      titleAr,
      titleEn,
      descriptionAr: description,
      level,
      duration,
      coverImage: currentImage || oldLesson?.coverImage || "",
      pages: oldLesson?.pages || [],
      slides: oldLesson?.slides || [],
      updatedAt: new Date().toISOString()
    };

    try {
      if (currentEditID) {
        STORAGE.updateLesson(currentEditID, data);
      } else {
        data.id = STORAGE.createID();
        data.createdAt = new Date().toISOString();
        STORAGE.addLesson(data);
      }

      closeModal();
      render();
      showToast("تم حفظ الدرس");
    } catch (error) {
      console.error(error);
      showToast("تعذر حفظ الدرس", "error");
    }
  }

  function editLesson(id) {
    openLessonForm(id);
  }

  function deleteLesson(id) {
    const lesson = STORAGE.getLessonByID(id);

    if (!lesson) return;

    const confirmed = confirm(
      `هل تريد حذف درس "${lesson.titleAr || lesson.title}"؟`
    );

    if (!confirmed) return;

    try {
      STORAGE.deleteLesson(id);
      render();
      showToast("تم حذف الدرس");
    } catch (error) {
      console.error(error);
      showToast("تعذر حذف الدرس", "error");
    }
  }

  /* ---------- EXAM MANAGEMENT ---------- */

  function openExamManagement() {
    if (EXAMS && typeof EXAMS.renderAdminExams === "function") {
      EXAMS.renderAdminExams();
      return;
    }

    render();
    showToast("ملف الامتحانات غير جاهز", "error");
  }

  /* ---------- PUBLIC API ---------- */

  return {
    render,

    openSpecialtyForm,
    saveSpecialty,
    deleteSpecialty,
    removeSpecialtyImage,

    openLessonForm,
    saveLesson,
    editLesson,
    deleteLesson,

    openExamManagement,

    closeModal
  };

})();
