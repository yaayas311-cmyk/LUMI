
/* =========================================================
   MEDICAL LEARNING PLATFORM
   Medical Specialties Manager
   File: www/js/specialties.js
========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  const DEFAULT_SPECIALTIES = [
    {
      id: "medicine",
      nameAr: "الطب",
      nameEn: "Medicine",
      descriptionAr: "دراسة الطب البشري والتشخيص والعلاج.",
      descriptionEn: "Human medicine, diagnosis and treatment.",
      icon: "🩺",
      iconImage: "",
      coverImage: "",
      color: "#0b7fba",
      enabled: true
    },
    {
      id: "dentistry",
      nameAr: "طب الأسنان",
      nameEn: "Dentistry",
      descriptionAr: "علوم الأسنان والفم والتشخيص والعلاج.",
      descriptionEn: "Dental and oral health sciences.",
      icon: "🦷",
      iconImage: "",
      coverImage: "",
      color: "#16a085",
      enabled: true
    },
    {
      id: "pharmacy",
      nameAr: "الصيدلة",
      nameEn: "Pharmacy",
      descriptionAr: "علم الأدوية والصيدلة السريرية.",
      descriptionEn: "Pharmaceutical and clinical sciences.",
      icon: "💊",
      iconImage: "",
      coverImage: "",
      color: "#8b5cf6",
      enabled: true
    },
    {
      id: "laboratory",
      nameAr: "المختبرات الطبية",
      nameEn: "Medical Laboratory",
      descriptionAr: "التحاليل الطبية والتشخيص المختبري.",
      descriptionEn: "Medical laboratory diagnostics.",
      icon: "🔬",
      iconImage: "",
      coverImage: "",
      color: "#0891b2",
      enabled: true
    },
    {
      id: "nursing",
      nameAr: "التمريض",
      nameEn: "Nursing",
      descriptionAr: "الرعاية الصحية والتمريض السريري.",
      descriptionEn: "Clinical nursing and healthcare.",
      icon: "🩹",
      iconImage: "",
      coverImage: "",
      color: "#e76f51",
      enabled: true
    }
  ];

  let selectedSpecialty = null;

  /* =========================================================
     UTILITIES
  ========================================================= */

  function createID() {
    return STORAGE.createID("specialty");
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getSpecialties() {
    return STORAGE.getSpecialties() || [];
  }

  function getSpecialty(id) {
    return STORAGE.getSpecialtyByID(id);
  }

  function saveSpecialties(list) {
    STORAGE.saveSpecialties(list);
  }

  /* =========================================================
     INITIAL DATA
  ========================================================= */

  function initializeDefaultSpecialties() {
    const existing = getSpecialties();

    if (existing.length > 0) {
      return existing;
    }

    saveSpecialties(DEFAULT_SPECIALTIES);

    return DEFAULT_SPECIALTIES;
  }

  /* =========================================================
     IMAGE UPLOAD
  ========================================================= */

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        resolve("");
        return;
      }

      if (!file.type.startsWith("image/")) {
        reject(new Error("الملف المحدد ليس صورة"));
        return;
      }

      const reader = new FileReader();

      reader.onload = function () {
        resolve(reader.result);
      };

      reader.onerror = function () {
        reject(new Error("تعذر قراءة الصورة"));
      };

      reader.readAsDataURL(file);
    });
  }

  /* =========================================================
     ADD SPECIALTY
  ========================================================= */

  function addSpecialty(data) {
    const specialties = getSpecialties();

    const specialty = {
      id: data.id || createID(),

      nameAr: data.nameAr || "",
      nameEn: data.nameEn || "",

      descriptionAr: data.descriptionAr || "",
      descriptionEn: data.descriptionEn || "",

      icon: data.icon || "🩺",
      iconImage: data.iconImage || "",
      coverImage: data.coverImage || "",

      color: data.color || "#0b7fba",

      enabled: data.enabled !== false,

      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    specialties.push(specialty);

    saveSpecialties(specialties);

    document.dispatchEvent(
      new CustomEvent("specialtyAdded", {
        detail: specialty
      })
    );

    return specialty;
  }

  /* =========================================================
     UPDATE SPECIALTY
  ========================================================= */

  function updateSpecialty(id, updates) {
    const specialties = getSpecialties();

    const index = specialties.findIndex(item => item.id === id);

    if (index === -1) {
      return false;
    }

    specialties[index] = {
      ...specialties[index],
      ...updates,
      id: id,
      updatedAt: new Date().toISOString()
    };

    saveSpecialties(specialties);

    document.dispatchEvent(
      new CustomEvent("specialtyUpdated", {
        detail: specialties[index]
      })
    );

    return specialties[index];
  }

  /* =========================================================
     DELETE SPECIALTY
  ========================================================= */

  function deleteSpecialty(id) {
    const specialty = getSpecialty(id);

    if (!specialty) {
      return false;
    }

    const confirmed = confirm(
      `هل تريد حذف تخصص ${specialty.nameAr || specialty.nameEn}؟`
    );

    if (!confirmed) {
      return false;
    }

    const specialties = getSpecialties().filter(
      item => item.id !== id
    );

    saveSpecialties(specialties);

    document.dispatchEvent(
      new CustomEvent("specialtyDeleted", {
        detail: specialty
      })
    );

    return true;
  }

  /* =========================================================
     ENABLE / DISABLE SPECIALTY
  ========================================================= */

  function toggleSpecialty(id) {
    const specialty = getSpecialty(id);

    if (!specialty) {
      return false;
    }

    return updateSpecialty(id, {
      enabled: !specialty.enabled
    });
  }

  /* =========================================================
     SPECIALTY CARD
  ========================================================= */

  function createSpecialtyCard(specialty) {
    const cover = specialty.coverImage;

    const iconContent = specialty.iconImage
      ? `<img src="${escapeHTML(specialty.iconImage)}"
              class="specialty-icon-image"
              alt="${escapeHTML(specialty.nameAr)}">`
      : `<span class="specialty-emoji">${escapeHTML(specialty.icon || "🩺")}</span>`;

    const coverStyle = cover
      ? `background-image:url('${cover}')`
      : `background:linear-gradient(135deg,
          ${specialty.color || "#0b7fba"},
          #0b1f3a)`;

    return `
      <article class="specialty-card"
               data-specialty-id="${escapeHTML(specialty.id)}">

        <div class="specialty-card-cover"
             style="${coverStyle}">

          <div class="specialty-card-icon">
            ${iconContent}
          </div>

          ${
            specialty.enabled
              ? `<span class="specialty-status active">
                   متاح
                 </span>`
              : `<span class="specialty-status inactive">
                   غير متاح
                 </span>`
          }

        </div>

        <div class="specialty-card-content">

          <h3>
            ${escapeHTML(specialty.nameAr)}
          </h3>

          <p class="specialty-card-en">
            ${escapeHTML(specialty.nameEn)}
          </p>

          <p class="specialty-description">
            ${escapeHTML(specialty.descriptionAr)}
          </p>

          <div class="specialty-card-actions">

            <button
              class="btn btn-primary specialty-open-btn"
              data-action="open-specialty"
              data-id="${escapeHTML(specialty.id)}">
              فتح التخصص
            </button>

            <button
              class="btn btn-outline specialty-edit-btn"
              data-action="edit-specialty"
              data-id="${escapeHTML(specialty.id)}">
              ✏️ تعديل
            </button>

          </div>

        </div>

      </article>
    `;
  }

  /* =========================================================
     SPECIALTIES PAGE
  ========================================================= */

  function renderSpecialtiesPage(container) {
    if (!container) {
      container = document.getElementById("page-container");
    }

    if (!container) return;

    const specialties = getSpecialties();

    container.innerHTML = `
      <section class="specialties-page">

        <div class="page-heading">

          <div>
            <h1>التخصصات الطبية</h1>

            <p>
              استكشف التخصصات الطبية والتعليمية
              وابدأ رحلتك التعليمية.
            </p>
          </div>

          <div class="page-heading-actions">

            <button
              class="btn btn-primary"
              id="add-specialty-button">
              ➕ إضافة تخصص
            </button>

          </div>

        </div>

        <div class="specialties-grid"
             id="specialties-grid">

          ${
            specialties.length
              ? specialties
                  .filter(item => item.enabled !== false)
                  .map(createSpecialtyCard)
                  .join("")
              : `
                <div class="empty-state">
                  <div class="empty-state-icon">🩺</div>
                  <h3>لا توجد تخصصات</h3>
                  <p>يمكنك إضافة تخصص جديد من الإدارة.</p>
                </div>
              `
          }

        </div>

      </section>
    `;

    setupSpecialtyPageEvents(container);
  }

  /* =========================================================
     SPECIALTY EDIT FORM
  ========================================================= */

  function getSpecialtyFormHTML(specialty = null) {
    const isEditing = !!specialty;

    return `
      <form id="specialty-form"
            class="specialty-form">

        <input type="hidden"
               id="specialty-id"
               value="${escapeHTML(specialty?.id || "")}">

        <div class="form-grid">

          <div class="form-group">
            <label>اسم التخصص بالعربي</label>

            <input
              type="text"
              id="specialty-name-ar"
              required
              value="${escapeHTML(specialty?.nameAr || "")}"
              placeholder="مثال: المختبرات الطبية">
          </div>

          <div class="form-group">
            <label>Specialty Name in English</label>

            <input
              type="text"
              id="specialty-name-en"
              required
              value="${escapeHTML(specialty?.nameEn || "")}"
              placeholder="Medical Laboratory">
          </div>

          <div class="form-group full-width">
            <label>الوصف بالعربي</label>

            <textarea
              id="specialty-description-ar"
              rows="3"
              placeholder="وصف التخصص">${escapeHTML(specialty?.descriptionAr || "")}</textarea>
          </div>

          <div class="form-group full-width">
            <label>Description in English</label>

            <textarea
              id="specialty-description-en"
              rows="3"
              placeholder="Specialty description">${escapeHTML(specialty?.descriptionEn || "")}</textarea>
          </div>

          <div class="form-group">
            <label>الأيقونة Emoji</label>

            <input
              type="text"
              id="specialty-emoji"
              value="${escapeHTML(specialty?.icon || "🩺")}"
              placeholder="🩺">
          </div>

          <div class="form-group">
            <label>لون التخصص</label>

            <input
              type="color"
              id="specialty-color"
              value="${escapeHTML(specialty?.color || "#0b7fba")}">
          </div>

          <div class="form-group full-width">

            <label>صورة أيقونة التخصص</label>

            <input
              type="file"
              id="specialty-icon-file"
              accept="image/*">

            <div class="image-preview-container">
              <img
                id="specialty-icon-preview"
                src="${escapeHTML(specialty?.iconImage || "")}"
                alt="Icon preview"
                class="specialty-image-preview"
                style="${specialty?.iconImage ? "" : "display:none"}">
            </div>

          </div>

          <div class="form-group full-width">

            <label>صورة غلاف التخصص</label>

            <input
              type="file"
              id="specialty-cover-file"
              accept="image/*">

            <div class="image-preview-container">
              <img
                id="specialty-cover-preview"
                src="${escapeHTML(specialty?.coverImage || "")}"
                alt="Cover preview"
                class="specialty-cover-preview"
                style="${specialty?.coverImage ? "" : "display:none"}">
            </div>

          </div>

        </div>

        <div class="form-actions">

          <button type="submit"
                  class="btn btn-primary">
            ${isEditing ? "💾 حفظ التعديلات" : "➕ إضافة التخصص"}
          </button>

          <button type="button"
                  class="btn btn-outline"
                  id="cancel-specialty-form">
            إلغاء
          </button>

        </div>

      </form>
    `;
  }

  /* =========================================================
     IMAGE PREVIEW
  ========================================================= */

  function setupImagePreview(inputID, previewID) {
    const input = document.getElementById(inputID);
    const preview = document.getElementById(previewID);

    if (!input || !preview) return;

    input.addEventListener("change", async function () {
      const file = this.files?.[0];

      if (!file) return;

      try {
        const imageData = await readImageFile(file);

        preview.src = imageData;
        preview.style.display = "block";
      } catch (error) {
        alert(error.message);
      }
    });
  }

  /* =========================================================
     OPEN MODAL
  ========================================================= */

  function openSpecialtyForm(specialty = null) {
    selectedSpecialty = specialty;

    if (window.MEDApp && typeof window.MEDApp.openModal === "function") {
      window.MEDApp.openModal(
        specialty ? "تعديل التخصص" : "إضافة تخصص جديد",
        getSpecialtyFormHTML(specialty)
      );
    } else {
      openFallbackModal(
        specialty ? "تعديل التخصص" : "إضافة تخصص جديد",
        getSpecialtyFormHTML(specialty)
      );
    }

    setTimeout(() => {
      setupImagePreview(
        "specialty-icon-file",
        "specialty-icon-preview"
      );

      setupImagePreview(
        "specialty-cover-file",
        "specialty-cover-preview"
      );

      setupSpecialtyFormEvents();
    }, 50);
  }

  /* =========================================================
     FALLBACK MODAL
  ========================================================= */

  function openFallbackModal(title, content) {
    const overlay = document.getElementById("modal-overlay");
    const modal = document.getElementById("modal-container");
    const modalTitle = document.getElementById("modal-title");
    const modalContent = document.getElementById("modal-content");

    if (!overlay || !modal) {
      alert("تعذر فتح نافذة التخصص");
      return;
    }

    if (modalTitle) {
      modalTitle.textContent = title;
    }

    if (modalContent) {
      modalContent.innerHTML = content;
    }

    overlay.classList.add("active");
  }

  /* =========================================================
     FORM EVENTS
  ========================================================= */

  function setupSpecialtyFormEvents() {
    const form = document.getElementById("specialty-form");

    if (!form) return;

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const id = document.getElementById("specialty-id").value;

      const nameAr = document.getElementById(
        "specialty-name-ar"
      ).value.trim();

      const nameEn = document.getElementById(
        "specialty-name-en"
      ).value.trim();

      const descriptionAr = document.getElementById(
        "specialty-description-ar"
      ).value.trim();

      const descriptionEn = document.getElementById(
        "specialty-description-en"
      ).value.trim();

      const icon = document.getElementById(
        "specialty-emoji"
      ).value.trim();

      const color = document.getElementById(
        "specialty-color"
      ).value;

      const iconFile = document.getElementById(
        "specialty-icon-file"
      ).files[0];

      const coverFile = document.getElementById(
        "specialty-cover-file"
      ).files[0];

      try {
        let iconImage = selectedSpecialty?.iconImage || "";
        let coverImage = selectedSpecialty?.coverImage || "";

        if (iconFile) {
          iconImage = await readImageFile(iconFile);
        }

        if (coverFile) {
          coverImage = await readImageFile(coverFile);
        }

        const data = {
          nameAr,
          nameEn,
          descriptionAr,
          descriptionEn,
          icon,
          iconImage,
          coverImage,
          color,
          enabled: true
        };

        if (id) {
          updateSpecialty(id, data);
          showMessage("تم تحديث التخصص بنجاح", "success");
        } else {
          addSpecialty(data);
          showMessage("تم إضافة التخصص بنجاح", "success");
        }

        closeModal();
        renderSpecialtiesPage();

      } catch (error) {
        showMessage(error.message || "حدث خطأ أثناء حفظ التخصص");
      }
    });

    const cancelButton = document.getElementById(
      "cancel-specialty-form"
    );

    if (cancelButton) {
      cancelButton.addEventListener("click", closeModal);
    }
  }

  /* =========================================================
     CLOSE MODAL
  ========================================================= */

  function closeModal() {
    if (window.MEDApp && typeof window.MEDApp.closeModal === "function") {
      window.MEDApp.closeModal();
      return;
    }

    const overlay = document.getElementById("modal-overlay");

    if (overlay) {
      overlay.classList.remove("active");
    }
  }

  /* =========================================================
     PAGE EVENTS
  ========================================================= */

  function setupSpecialtyPageEvents(container) {
    const addButton = container.querySelector(
      "#add-specialty-button"
    );

    if (addButton) {
      addButton.addEventListener("click", function () {
        openSpecialtyForm();
      });
    }

    container.addEventListener("click", function (event) {
      const openButton = event.target.closest(
        "[data-action='open-specialty']"
      );

      const editButton = event.target.closest(
        "[data-action='edit-specialty']"
      );

      if (openButton) {
        openSpecialty(openButton.dataset.id);
      }

      if (editButton) {
        const specialty = getSpecialty(editButton.dataset.id);

        if (specialty) {
          openSpecialtyForm(specialty);
        }
      }
    });
  }

  /* =========================================================
     OPEN SPECIALTY
  ========================================================= */

  function openSpecialty(id) {
    const specialty = getSpecialty(id);

    if (!specialty) {
      showMessage("التخصص غير موجود");
      return false;
    }

    document.dispatchEvent(
      new CustomEvent("specialtyOpened", {
        detail: specialty
      })
    );

    /*
      Later:
      The lessons module will open the selected specialty.
    */

    if (window.MEDLessons &&
        typeof window.MEDLessons.openSpecialty === "function") {
      window.MEDLessons.openSpecialty(specialty);
    }

    return specialty;
  }

  /* =========================================================
     ADMIN MANAGEMENT
  ========================================================= */

  function renderAdminSpecialties(container) {
    if (!container) return;

    const specialties = getSpecialties();

    container.innerHTML = `
      <div class="admin-specialties">

        <div class="admin-section-heading">

          <h2>إدارة التخصصات</h2>

          <button
            class="btn btn-primary"
            id="admin-add-specialty">
            ➕ إضافة تخصص
          </button>

        </div>

        <div class="admin-specialty-list">

          ${specialties.map(specialty => `
            <div class="admin-specialty-row"
                 data-id="${escapeHTML(specialty.id)}">

              <div class="admin-specialty-info">

                ${
                  specialty.iconImage
                    ? `<img src="${escapeHTML(specialty.iconImage)}"
                           class="admin-specialty-icon">`
                    : `<span class="admin-specialty-emoji">
                         ${escapeHTML(specialty.icon)}
                       </span>`
                }

                <div>
                  <strong>${escapeHTML(specialty.nameAr)}</strong>
                  <small>${escapeHTML(specialty.nameEn)}</small>
                </div>

              </div>

              <div class="admin-specialty-actions">

                <button
                  class="btn btn-outline"
                  data-action="edit-specialty"
                  data-id="${escapeHTML(specialty.id)}">
                  ✏️
                </button>

                <button
                  class="btn btn-outline"
                  data-action="toggle-specialty"
                  data-id="${escapeHTML(specialty.id)}">
                  ${specialty.enabled ? "👁️" : "🚫"}
                </button>

                <button
                  class="btn btn-danger"
                  data-action="delete-specialty"
                  data-id="${escapeHTML(specialty.id)}">
                  🗑️
                </button>

              </div>

            </div>
          `).join("")}

        </div>

      </div>
    `;

    const addButton = container.querySelector(
      "#admin-add-specialty"
    );

    if (addButton) {
      addButton.addEventListener("click", openSpecialtyForm);
    }

    container.addEventListener("click", function (event) {
      const edit = event.target.closest(
        "[data-action='edit-specialty']"
      );

      const toggle = event.target.closest(
        "[data-action='toggle-specialty']"
      );

      const remove = event.target.closest(
        "[data-action='delete-specialty']"
      );

      if (edit) {
        openSpecialtyForm(getSpecialty(edit.dataset.id));
      }

      if (toggle) {
        toggleSpecialty(toggle.dataset.id);
        renderAdminSpecialties(container);
      }

      if (remove) {
        if (deleteSpecialty(remove.dataset.id)) {
          renderAdminSpecialties(container);
        }
      }
    });
  }

  /* =========================================================
     TOAST
  ========================================================= */

  function showMessage(message, type = "info") {
    if (window.MEDApp && typeof window.MEDApp.showToast === "function") {
      window.MEDApp.showToast(message, type);
      return;
    }

    alert(message);
  }

  /* =========================================================
     INITIALIZATION
  ========================================================= */

  function initialize() {
    initializeDefaultSpecialties();

    document.addEventListener("pageChanged", function (event) {
      if (event.detail.page === "specialties") {
        renderSpecialtiesPage();
      }
    });
  }

  /* =========================================================
     PUBLIC API
  ========================================================= */

  window.MEDSpecialties = {
    initialize,

    getSpecialties,
    getSpecialty,

    addSpecialty,
    updateSpecialty,
    deleteSpecialty,
    toggleSpecialty,

    renderSpecialtiesPage,
    renderAdminSpecialties,

    openSpecialty,
    openSpecialtyForm,

    readImageFile,
    createSpecialtyCard
  };

})();
