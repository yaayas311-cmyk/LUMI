
/* =========================================================
   MEDICAL LEARNING PLATFORM
   Lessons & Learning Content Manager
   File: www/js/lessons.js
========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  let currentSpecialty = null;
  let currentLesson = null;
  let currentSlideIndex = 0;

  /* =========================================================
     UTILITIES
  ========================================================= */

  function getElement(id) {
    return document.getElementById(id);
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getLessons() {
    return STORAGE.getLessons() || [];
  }

  function getLesson(id) {
    return STORAGE.getLessonByID(id);
  }

  function getSpecialtyLessons(specialtyID) {
    return STORAGE.getLessonsBySpecialty(specialtyID) || [];
  }

  function createID() {
    return STORAGE.createID("lesson");
  }

  function showMessage(message, type = "info") {
    if (window.MEDApp && typeof window.MEDApp.showToast === "function") {
      window.MEDApp.showToast(message, type);
    } else {
      alert(message);
    }
  }

  /* =========================================================
     IMAGE READER
  ========================================================= */

  function readImage(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        resolve("");
        return;
      }

      if (!file.type.startsWith("image/")) {
        reject(new Error("يرجى اختيار ملف صورة"));
        return;
      }

      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));

      reader.readAsDataURL(file);
    });
  }

  /* =========================================================
     DEFAULT LESSON STRUCTURE
  ========================================================= */

  function normalizeLesson(data) {
    return {
      id: data.id || createID(),

      specialtyID: data.specialtyID || "",

      titleAr: data.titleAr || "",
      titleEn: data.titleEn || "",

      descriptionAr: data.descriptionAr || "",
      descriptionEn: data.descriptionEn || "",

      category: data.category || "lesson",

      coverImage: data.coverImage || "",

      content: data.content || "",

      slides: Array.isArray(data.slides)
        ? data.slides
        : [],

      objectives: Array.isArray(data.objectives)
        ? data.objectives
        : [],

      duration: data.duration || 0,

      difficulty: data.difficulty || "beginner",

      tags: Array.isArray(data.tags)
        ? data.tags
        : [],

      enabled: data.enabled !== false,

      createdAt: data.createdAt || new Date().toISOString(),

      updatedAt: new Date().toISOString()
    };
  }

  /* =========================================================
     ADD LESSON
  ========================================================= */

  function addLesson(data) {
    const lesson = normalizeLesson(data);

    STORAGE.addLesson(lesson);

    document.dispatchEvent(
      new CustomEvent("lessonAdded", {
        detail: lesson
      })
    );

    return lesson;
  }

  /* =========================================================
     UPDATE LESSON
  ========================================================= */

  function updateLesson(id, updates) {
    const lesson = getLesson(id);

    if (!lesson) return false;

    const updated = {
      ...lesson,
      ...updates,
      id,
      updatedAt: new Date().toISOString()
    };

    STORAGE.updateLesson(id, updated);

    document.dispatchEvent(
      new CustomEvent("lessonUpdated", {
        detail: updated
      })
    );

    return updated;
  }

  /* =========================================================
     DELETE LESSON
  ========================================================= */

  function deleteLesson(id) {
    const lesson = getLesson(id);

    if (!lesson) return false;

    const confirmed = confirm(
      `هل تريد حذف الدرس:\n${lesson.titleAr || lesson.titleEn}؟`
    );

    if (!confirmed) return false;

    STORAGE.deleteLesson(id);

    document.dispatchEvent(
      new CustomEvent("lessonDeleted", {
        detail: lesson
      })
    );

    return true;
  }

  /* =========================================================
     SPECIALTY LESSONS PAGE
  ========================================================= */

  function openSpecialty(specialty) {
    if (!specialty) return false;

    currentSpecialty = specialty;

    renderSpecialtyLessonsPage(specialty);

    return true;
  }

  function renderSpecialtyLessonsPage(specialty) {
    const container = getElement("page-container");

    if (!container || !specialty) return;

    const lessons = getSpecialtyLessons(specialty.id)
      .filter(lesson => lesson.enabled !== false);

    container.innerHTML = `
      <section class="specialty-learning-page">

        <div class="specialty-learning-header">

          <button
            class="btn btn-outline"
            id="back-specialties-button">
            ← العودة للتخصصات
          </button>

          <div class="specialty-learning-banner"
               style="${
                 specialty.coverImage
                   ? `background-image:url('${specialty.coverImage}')`
                   : `background:linear-gradient(135deg,
                        ${specialty.color || "#087bc4"},
                        #092c55)`
               }">

            <div class="specialty-learning-banner-content">

              <div class="specialty-learning-icon">

                ${
                  specialty.iconImage
                    ? `<img src="${escapeHTML(specialty.iconImage)}"
                           alt="">`
                    : escapeHTML(specialty.icon || "🩺")
                }

              </div>

              <div>

                <h1>${escapeHTML(specialty.nameAr)}</h1>

                <h2>${escapeHTML(specialty.nameEn)}</h2>

                <p>
                  ${escapeHTML(specialty.descriptionAr || "")}
                </p>

              </div>

            </div>

          </div>

        </div>

        <div class="learning-section-heading">

          <div>
            <h2>الدروس التعليمية</h2>
            <p>اختر درساً لبدء التعلم</p>
          </div>

          <span class="lesson-count">
            ${lessons.length} درس
          </span>

        </div>

        <div class="lessons-grid">

          ${
            lessons.length
              ? lessons.map(createLessonCard).join("")
              : `
                <div class="empty-state">
                  <div class="empty-state-icon">📚</div>
                  <h3>لا توجد دروس حالياً</h3>
                  <p>سيتم إضافة الدروس لهذا التخصص لاحقاً.</p>
                </div>
              `
          }

        </div>

      </section>
    `;

    setupSpecialtyLearningEvents(container);
  }

  /* =========================================================
     LESSON CARD
  ========================================================= */

  function createLessonCard(lesson) {
    const image = lesson.coverImage;

    const progress = STORAGE.getLessonProgress(lesson.id) || {};

    const completed = progress.completed === true;

    return `
      <article class="lesson-card"
               data-lesson-id="${escapeHTML(lesson.id)}">

        <div class="lesson-card-image">

          ${
            image
              ? `<img src="${escapeHTML(image)}"
                     alt="${escapeHTML(lesson.titleAr)}">`
              : `<div class="lesson-placeholder">
                   <span>📚</span>
                 </div>`
          }

          ${
            completed
              ? `<span class="lesson-completed-badge">
                   ✓ مكتمل
                 </span>`
              : ""
          }

        </div>

        <div class="lesson-card-content">

          <div class="lesson-card-title">

            <h3>${escapeHTML(lesson.titleAr)}</h3>

            <p>${escapeHTML(lesson.titleEn)}</p>

          </div>

          <p class="lesson-card-description">
            ${escapeHTML(lesson.descriptionAr || "")}
          </p>

          <div class="lesson-card-meta">

            <span>
              📄 ${lesson.slides?.length || 0} صفحات
            </span>

            <span>
              ⏱️ ${lesson.duration || 0} دقيقة
            </span>

          </div>

          <button
            class="btn btn-primary lesson-open-button"
            data-action="open-lesson"
            data-id="${escapeHTML(lesson.id)}">

            ${completed ? "إعادة الدرس" : "ابدأ الدرس"}

          </button>

        </div>

      </article>
    `;
  }

  /* =========================================================
     SPECIALTY PAGE EVENTS
  ========================================================= */

  function setupSpecialtyLearningEvents(container) {
    const backButton = container.querySelector(
      "#back-specialties-button"
    );

    if (backButton) {
      backButton.addEventListener("click", function () {
        if (window.MEDNavigation) {
          window.MEDNavigation.navigateTo("specialties");
        }
      });
    }

    container.addEventListener("click", function (event) {
      const button = event.target.closest(
        "[data-action='open-lesson']"
      );

      if (!button) return;

      openLesson(button.dataset.id);
    });
  }

  /* =========================================================
     OPEN LESSON
  ========================================================= */

  function openLesson(id) {
    const lesson = getLesson(id);

    if (!lesson) {
      showMessage("الدرس غير موجود");
      return false;
    }

    currentLesson = lesson;
    currentSlideIndex = 0;

    STORAGE.updateLessonProgress(id, {
      opened: true,
      lastOpened: new Date().toISOString()
    });

    renderLessonViewer(lesson);

    document.dispatchEvent(
      new CustomEvent("lessonOpened", {
        detail: lesson
      })
    );

    return lesson;
  }

  /* =========================================================
     LESSON VIEWER
  ========================================================= */

  function renderLessonViewer(lesson) {
    const container = getElement("page-container");

    if (!container) return;

    const slides = lesson.slides || [];

    container.innerHTML = `
      <section class="lesson-viewer">

        <div class="lesson-viewer-top">

          <button
            class="btn btn-outline"
            id="lesson-back-button">
            ← العودة للدروس
          </button>

          <div class="lesson-viewer-title">

            <h1>${escapeHTML(lesson.titleAr)}</h1>

            <p>${escapeHTML(lesson.titleEn)}</p>

          </div>

        </div>

        ${
          lesson.descriptionAr
            ? `<div class="lesson-introduction">
                 ${escapeHTML(lesson.descriptionAr)}
               </div>`
            : ""
        }

        ${
          lesson.objectives?.length
            ? `
              <div class="lesson-objectives">

                <h3>🎯 أهداف الدرس</h3>

                <ul>
                  ${lesson.objectives.map(objective => `
                    <li>${escapeHTML(objective)}</li>
                  `).join("")}
                </ul>

              </div>
            `
            : ""
        }

        <div class="lesson-slide-area"
             id="lesson-slide-area">

          ${
            slides.length
              ? renderSlide(lesson, 0)
              : `
                <div class="empty-state">
                  <h3>لا توجد صفحات لهذا الدرس</h3>
                  <p>يمكن إضافة محتوى وصور من إدارة الدروس.</p>
                </div>
              `
          }

        </div>

        ${
          slides.length
            ? `
              <div class="lesson-navigation">

                <button
                  class="btn btn-outline"
                  id="previous-slide-button"
                  ${slides.length <= 1 ? "disabled" : ""}>
                  ← السابق
                </button>

                <div class="slide-counter"
                     id="slide-counter">
                  1 / ${slides.length}
                </div>

                <button
                  class="btn btn-primary"
                  id="next-slide-button">
                  التالي →
                </button>

              </div>

              <div class="lesson-slide-progress">

                <div class="lesson-slide-progress-bar"
                     id="lesson-slide-progress-bar"
                     style="width:${100 / slides.length}%">
                </div>

              </div>
            `
            : ""
        }

        <div class="lesson-completion-area">

          <button
            class="btn btn-success"
            id="complete-lesson-button">
            ✓ إكمال الدرس
          </button>

        </div>

      </section>
    `;

    setupLessonViewerEvents(container);
  }

  /* =========================================================
     SLIDE CONTENT
  ========================================================= */

  function renderSlide(lesson, index) {
    const slide = lesson.slides?.[index];

    if (!slide) {
      return "";
    }

    return `
      <article class="lesson-slide"
               data-slide-index="${index}">

        <div class="lesson-slide-heading">

          <span class="slide-number">
            ${index + 1}
          </span>

          <div>

            <h2>
              ${escapeHTML(slide.titleAr || `الصفحة ${index + 1}`)}
            </h2>

            ${
              slide.titleEn
                ? `<p>${escapeHTML(slide.titleEn)}</p>`
                : ""
            }

          </div>

        </div>

        ${
          slide.image
            ? `
              <div class="lesson-slide-image">

                <img
                  src="${escapeHTML(slide.image)}"
                  alt="${escapeHTML(slide.titleAr || "")}"
                  loading="lazy">

              </div>
            `
            : ""
        }

        ${
          slide.contentAr
            ? `
              <div class="lesson-slide-text">
                ${escapeHTML(slide.contentAr).replace(/\n/g, "<br>")}
              </div>
            `
            : ""
        }

        ${
          slide.contentEn
            ? `
              <div class="lesson-slide-english">
                ${escapeHTML(slide.contentEn).replace(/\n/g, "<br>")}
              </div>
            `
            : ""
        }

        ${
          slide.points?.length
            ? `
              <div class="lesson-slide-points">

                <h3>📌 النقاط المهمة</h3>

                <ul>
                  ${slide.points.map(point => `
                    <li>${escapeHTML(point)}</li>
                  `).join("")}
                </ul>

              </div>
            `
            : ""
        }

      </article>
    `;
  }

  /* =========================================================
     SLIDE NAVIGATION
  ========================================================= */

  function changeSlide(direction) {
    if (!currentLesson) return;

    const total = currentLesson.slides?.length || 0;

    if (!total) return;

    const newIndex = currentSlideIndex + direction;

    if (newIndex < 0 || newIndex >= total) {
      return;
    }

    currentSlideIndex = newIndex;

    const slideArea = getElement("lesson-slide-area");

    if (slideArea) {
      slideArea.innerHTML = renderSlide(
        currentLesson,
        currentSlideIndex
      );
    }

    updateSlideNavigation();
  }

  function updateSlideNavigation() {
    if (!currentLesson) return;

    const total = currentLesson.slides.length;

    const counter = getElement("slide-counter");
    const previousButton = getElement("previous-slide-button");
    const nextButton = getElement("next-slide-button");
    const progressBar = getElement("lesson-slide-progress-bar");

    if (counter) {
      counter.textContent =
        `${currentSlideIndex + 1} / ${total}`;
    }

    if (previousButton) {
      previousButton.disabled = currentSlideIndex === 0;
    }

    if (nextButton) {
      nextButton.textContent =
        currentSlideIndex === total - 1
          ? "إنهاء العرض"
          : "التالي →";
    }

    if (progressBar) {
      progressBar.style.width =
        `${((currentSlideIndex + 1) / total) * 100}%`;
    }
  }

  /* =========================================================
     LESSON VIEWER EVENTS
  ========================================================= */

  function setupLessonViewerEvents(container) {
    const backButton = container.querySelector(
      "#lesson-back-button"
    );

    const previousButton = container.querySelector(
      "#previous-slide-button"
    );

    const nextButton = container.querySelector(
      "#next-slide-button"
    );

    const completeButton = container.querySelector(
      "#complete-lesson-button"
    );

    if (backButton) {
      backButton.addEventListener("click", function () {
        if (currentSpecialty) {
          renderSpecialtyLessonsPage(currentSpecialty);
        } else if (window.MEDNavigation) {
          window.MEDNavigation.navigateTo("specialties");
        }
      });
    }

    if (previousButton) {
      previousButton.addEventListener("click", function () {
        changeSlide(-1);
      });
    }

    if (nextButton) {
      nextButton.addEventListener("click", function () {
        if (
          currentLesson &&
          currentSlideIndex === currentLesson.slides.length - 1
        ) {
          completeLesson();
        } else {
          changeSlide(1);
        }
      });
    }

    if (completeButton) {
      completeButton.addEventListener("click", completeLesson);
    }

    /* Keyboard navigation */
    document.addEventListener("keydown", function (event) {
      if (!currentLesson) return;

      if (event.key === "ArrowRight") {
        changeSlide(1);
      }

      if (event.key === "ArrowLeft") {
        changeSlide(-1);
      }
    });
  }

  /* =========================================================
     COMPLETE LESSON
  ========================================================= */

  function completeLesson() {
    if (!currentLesson) return;

    STORAGE.completeLesson(currentLesson.id);

    showMessage("🎉 تم إكمال الدرس بنجاح", "success");

    document.dispatchEvent(
      new CustomEvent("lessonCompleted", {
        detail: currentLesson
      })
    );

    if (currentSpecialty) {
      renderSpecialtyLessonsPage(currentSpecialty);
    }
  }

  /* =========================================================
     LESSON ADMINISTRATION
  ========================================================= */

  function renderAdminLessons(container, specialtyID = "") {
    if (!container) return;

    let lessons = getLessons();

    if (specialtyID) {
      lessons = lessons.filter(
        lesson => lesson.specialtyID === specialtyID
      );
    }

    container.innerHTML = `
      <section class="admin-lessons">

        <div class="admin-section-heading">

          <div>
            <h2>إدارة الدروس</h2>
            <p>إضافة وتعديل الدروس التعليمية</p>
          </div>

          <button
            class="btn btn-primary"
            id="admin-add-lesson-button">
            ➕ إضافة درس
          </button>

        </div>

        <div class="admin-lessons-list">

          ${
            lessons.length
              ? lessons.map(lesson => `
                  <div class="admin-lesson-row"
                       data-id="${escapeHTML(lesson.id)}">

                    <div class="admin-lesson-info">

                      ${
                        lesson.coverImage
                          ? `<img src="${escapeHTML(lesson.coverImage)}"
                                 alt="">`
                          : `<div class="admin-lesson-placeholder">📚</div>`
                      }

                      <div>

                        <strong>
                          ${escapeHTML(lesson.titleAr)}
                        </strong>

                        <small>
                          ${escapeHTML(lesson.titleEn)}
                        </small>

                        <small>
                          ${lesson.slides?.length || 0} صفحة
                        </small>

                      </div>

                    </div>

                    <div class="admin-lesson-actions">

                      <button
                        class="btn btn-outline"
                        data-action="edit-lesson"
                        data-id="${escapeHTML(lesson.id)}">
                        ✏️ تعديل
                      </button>

                      <button
                        class="btn btn-danger"
                        data-action="delete-lesson"
                        data-id="${escapeHTML(lesson.id)}">
                        🗑️ حذف
                      </button>

                    </div>

                  </div>
                `).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد دروس</h3>
                  <p>ابدأ بإضافة درس جديد.</p>
                </div>
              `
          }

        </div>

      </section>
    `;

    const addButton = container.querySelector(
      "#admin-add-lesson-button"
    );

    if (addButton) {
      addButton.addEventListener("click", function () {
        openLessonForm(null, specialtyID);
      });
    }

    container.addEventListener("click", function (event) {
      const editButton = event.target.closest(
        "[data-action='edit-lesson']"
      );

      const deleteButton = event.target.closest(
        "[data-action='delete-lesson']"
      );

      if (editButton) {
        openLessonForm(
          getLesson(editButton.dataset.id),
          specialtyID
        );
      }

      if (deleteButton) {
        if (deleteLesson(deleteButton.dataset.id)) {
          renderAdminLessons(container, specialtyID);
        }
      }
    });
  }

  /* =========================================================
     LESSON FORM
  ========================================================= */

  function openLessonForm(lesson = null, specialtyID = "") {
    const specialties = window.MEDSpecialties
      ? window.MEDSpecialties.getSpecialties()
      : [];

    const selectedSpecialtyID =
      lesson?.specialtyID || specialtyID || "";

    const specialtyOptions = specialties.map(specialty => `
      <option
        value="${escapeHTML(specialty.id)}"
        ${specialty.id === selectedSpecialtyID ? "selected" : ""}>
        ${escapeHTML(specialty.nameAr)}
        - ${escapeHTML(specialty.nameEn)}
      </option>
    `).join("");

    const formHTML = `
      <form id="lesson-form">

        <input type="hidden"
               id="lesson-id"
               value="${escapeHTML(lesson?.id || "")}">

        <div class="form-grid">

          <div class="form-group full-width">

            <label>التخصص</label>

            <select id="lesson-specialty-id" required>
              <option value="">اختر التخصص</option>
              ${specialtyOptions}
            </select>

          </div>

          <div class="form-group">

            <label>عنوان الدرس بالعربي</label>

            <input
              type="text"
              id="lesson-title-ar"
              required
              value="${escapeHTML(lesson?.titleAr || "")}">
          </div>

          <div class="form-group">

            <label>Lesson Title in English</label>

            <input
              type="text"
              id="lesson-title-en"
              required
              value="${escapeHTML(lesson?.titleEn || "")}">
          </div>

          <div class="form-group full-width">

            <label>وصف الدرس</label>

            <textarea
              id="lesson-description-ar"
              rows="3">${escapeHTML(lesson?.descriptionAr || "")}</textarea>

          </div>

          <div class="form-group full-width">

            <label>Lesson Description</label>

            <textarea
              id="lesson-description-en"
              rows="3">${escapeHTML(lesson?.descriptionEn || "")}</textarea>

          </div>

          <div class="form-group">

            <label>مدة الدرس بالدقائق</label>

            <input
              type="number"
              id="lesson-duration"
              min="0"
              value="${lesson?.duration || 0}">
          </div>

          <div class="form-group">

            <label>المستوى</label>

            <select id="lesson-difficulty">

              <option value="beginner"
                ${lesson?.difficulty === "beginner" ? "selected" : ""}>
                مبتدئ
              </option>

              <option value="intermediate"
                ${lesson?.difficulty === "intermediate" ? "selected" : ""}>
                متوسط
              </option>

              <option value="advanced"
                ${lesson?.difficulty === "advanced" ? "selected" : ""}>
                متقدم
              </option>

            </select>

          </div>

          <div class="form-group full-width">

            <label>صورة غلاف الدرس</label>

            <input
              type="file"
              id="lesson-cover-file"
              accept="image/*">

            <img
              id="lesson-cover-preview"
              src="${escapeHTML(lesson?.coverImage || "")}"
              class="lesson-cover-preview"
              style="${lesson?.coverImage ? "" : "display:none"}">

          </div>

        </div>

        <div class="lesson-slides-editor">

          <div class="lesson-slides-editor-heading">

            <h3>📖 صفحات الدرس</h3>

            <p>
              يمكنك إضافة عدة صفحات، وكل صفحة يمكن أن تحتوي على
              صورة وشرح عربي وإنكليزي.
            </p>

          </div>

          <div id="lesson-slides-container">

            ${
              lesson?.slides?.length
                ? lesson.slides.map((slide, index) =>
                    createSlideFormHTML(slide, index)
                  ).join("")
                : createSlideFormHTML({}, 0)
            }

          </div>

          <button
            type="button"
            class="btn btn-outline"
            id="add-lesson-slide-button">
            ➕ إضافة صفحة جديدة
          </button>

        </div>

        <div class="form-actions">

          <button
            type="submit"
            class="btn btn-primary">
            💾 حفظ الدرس
          </button>

          <button
            type="button"
            class="btn btn-outline"
            id="cancel-lesson-form">
            إلغاء
          </button>

        </div>

      </form>
    `;

    if (window.MEDApp && typeof window.MEDApp.openModal === "function") {
      window.MEDApp.openModal(
        lesson ? "تعديل الدرس" : "إضافة درس جديد",
        formHTML
      );
    } else {
      openFallbackModal(
        lesson ? "تعديل الدرس" : "إضافة درس جديد",
        formHTML
      );
    }

    setTimeout(() => {
      setupLessonFormEvents(lesson);
    }, 50);
  }

  /* =========================================================
     SLIDE FORM
  ========================================================= */

  function createSlideFormHTML(slide = {}, index = 0) {
    return `
      <div class="lesson-slide-form"
           data-slide-form="${index}">

        <div class="lesson-slide-form-header">

          <h4>صفحة ${index + 1}</h4>

          <button
            type="button"
            class="btn btn-danger remove-slide-button">
            🗑️ حذف الصفحة
          </button>

        </div>

        <div class="form-grid">

          <div class="form-group">

            <label>عنوان الصفحة بالعربي</label>

            <input
              type="text"
              class="slide-title-ar"
              value="${escapeHTML(slide.titleAr || "")}">
          </div>

          <div class="form-group">

            <label>Slide Title in English</label>

            <input
              type="text"
              class="slide-title-en"
              value="${escapeHTML(slide.titleEn || "")}">
          </div>

          <div class="form-group full-width">

            <label>صورة الصفحة</label>

            <input
              type="file"
              class="slide-image-file"
              accept="image/*">

            <img
              class="slide-image-preview"
              src="${escapeHTML(slide.image || "")}"
              style="${slide.image ? "" : "display:none"}">

          </div>

          <div class="form-group full-width">

            <label>الشرح بالعربي</label>

            <textarea
              class="slide-content-ar"
              rows="5">${escapeHTML(slide.contentAr || "")}</textarea>

          </div>

          <div class="form-group full-width">

            <label>Explanation in English</label>

            <textarea
              class="slide-content-en"
              rows="5">${escapeHTML(slide.contentEn || "")}</textarea>

          </div>

          <div class="form-group full-width">

            <label>النقاط المهمة</label>

            <textarea
              class="slide-points"
              rows="3"
              placeholder="كل نقطة في سطر">${escapeHTML((slide.points || []).join("\n"))}</textarea>

          </div>

        </div>

      </div>
    `;
  }

  /* =========================================================
     FORM EVENT SETUP
  ========================================================= */

  function setupLessonFormEvents(existingLesson = null) {
    const form = getElement("lesson-form");

    if (!form) return;

    const coverInput = getElement("lesson-cover-file");
    const coverPreview = getElement("lesson-cover-preview");

    if (coverInput && coverPreview) {
      coverInput.addEventListener("change", async function () {
        if (!this.files[0]) return;

        try {
          const image = await readImage(this.files[0]);

          coverPreview.src = image;
          coverPreview.style.display = "block";
        } catch (error) {
          showMessage(error.message);
        }
      });
    }

    setupSlideImageEvents();

    const addSlideButton = getElement(
      "add-lesson-slide-button"
    );

    if (addSlideButton) {
      addSlideButton.addEventListener("click", function () {
        addSlideForm();
      });
    }

    const cancelButton = getElement(
      "cancel-lesson-form"
    );

    if (cancelButton) {
      cancelButton.addEventListener("click", closeModal);
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      try {
        const id = getElement("lesson-id").value;

        const coverFile = coverInput?.files[0];

        let coverImage = existingLesson?.coverImage || "";

        if (coverFile) {
          coverImage = await readImage(coverFile);
        }

        const slides = await collectSlides(
          existingLesson?.slides || []
        );

        const data = {
          specialtyID: getElement("lesson-specialty-id").value,

          titleAr: getElement("lesson-title-ar").value.trim(),
          titleEn: getElement("lesson-title-en").value.trim(),

          descriptionAr: getElement("lesson-description-ar").value.trim(),
          descriptionEn: getElement("lesson-description-en").value.trim(),

          duration: Number(getElement("lesson-duration").value || 0),

          difficulty: getElement("lesson-difficulty").value,

          coverImage,

          slides,

          enabled: true
        };

        if (!data.specialtyID) {
          showMessage("يرجى اختيار التخصص");
          return;
        }

        if (!data.titleAr || !data.titleEn) {
          showMessage("يرجى إدخال عنوان الدرس");
          return;
        }

        if (id) {
          updateLesson(id, data);
          showMessage("تم تحديث الدرس بنجاح", "success");
        } else {
          addLesson(data);
          showMessage("تم إضافة الدرس بنجاح", "success");
        }

        closeModal();

        const adminContainer = getElement("admin-lessons-container");

        if (adminContainer) {
          renderAdminLessons(adminContainer);
        }

      } catch (error) {
        showMessage(error.message || "حدث خطأ أثناء حفظ الدرس");
      }
    });
  }

  /* =========================================================
     ADD SLIDE FORM
  ========================================================= */

  function addSlideForm() {
    const container = getElement("lesson-slides-container");

    if (!container) return;

    const index = container.querySelectorAll(
      ".lesson-slide-form"
    ).length;

    container.insertAdjacentHTML(
      "beforeend",
      createSlideFormHTML({}, index)
    );

    setupSlideImageEvents();

    setupRemoveSlideEvents();
  }

  /* =========================================================
     SLIDE IMAGE EVENTS
  ========================================================= */

  function setupSlideImageEvents() {
    document.querySelectorAll(".slide-image-file").forEach(input => {
      if (input.dataset.bound === "true") return;

      input.dataset.bound = "true";

      input.addEventListener("change", async function () {
        const file = this.files[0];

        if (!file) return;

        const form = this.closest(".lesson-slide-form");

        const preview = form.querySelector(
          ".slide-image-preview"
        );

        try {
          const image = await readImage(file);

          preview.src = image;
          preview.style.display = "block";
        } catch (error) {
          showMessage(error.message);
        }
      });
    });

    setupRemoveSlideEvents();
  }

  function setupRemoveSlideEvents() {
    document.querySelectorAll(".remove-slide-button").forEach(button => {
      if (button.dataset.bound === "true") return;

      button.dataset.bound = "true";

      button.addEventListener("click", function () {
        const slideForm = this.closest(".lesson-slide-form");

        if (!slideForm) return;

        const allSlides = document.querySelectorAll(
          ".lesson-slide-form"
        );

        if (allSlides.length <= 1) {
          showMessage("يجب أن يحتوي الدرس على صفحة واحدة على الأقل");
          return;
        }

        slideForm.remove();

        updateSlideFormNumbers();
      });
    });
  }

  function updateSlideFormNumbers() {
    document.querySelectorAll(".lesson-slide-form").forEach(
      (slide, index) => {
        const heading = slide.querySelector("h4");

        if (heading) {
          heading.textContent = `صفحة ${index + 1}`;
        }

        slide.dataset.slideForm = index;
      }
    );
  }

  /* =========================================================
     COLLECT SLIDES
  ========================================================= */

  async function collectSlides(existingSlides = []) {
    const forms = document.querySelectorAll(
      ".lesson-slide-form"
    );

    const slides = [];

    for (let index = 0; index < forms.length; index++) {
      const form = forms[index];

      const titleAr = form.querySelector(
        ".slide-title-ar"
      ).value.trim();

      const titleEn = form.querySelector(
        ".slide-title-en"
      ).value.trim();

      const contentAr = form.querySelector(
        ".slide-content-ar"
      ).value.trim();

      const contentEn = form.querySelector(
        ".slide-content-en"
      ).value.trim();

      const pointsText = form.querySelector(
        ".slide-points"
      ).value.trim();

      const imageInput = form.querySelector(
        ".slide-image-file"
      );

      const preview = form.querySelector(
        ".slide-image-preview"
      );

      let image = existingSlides[index]?.image || "";

      if (imageInput?.files[0]) {
        image = await readImage(imageInput.files[0]);
      } else if (preview?.src && preview.style.display !== "none") {
        image = preview.src;
      }

      slides.push({
        titleAr,
        titleEn,
        contentAr,
        contentEn,
        image,

        points: pointsText
          ? pointsText.split("\n")
              .map(point => point.trim())
              .filter(Boolean)
          : []
      });
    }

    return slides;
  }

  /* =========================================================
     MODAL HELPERS
  ========================================================= */

  function openFallbackModal(title, content) {
    const overlay = getElement("modal-overlay");
    const titleElement = getElement("modal-title");
    const contentElement = getElement("modal-content");

    if (!overlay) {
      alert("تعذر فتح النافذة");
      return;
    }

    if (titleElement) {
      titleElement.textContent = title;
    }

    if (contentElement) {
      contentElement.innerHTML = content;
    }

    overlay.classList.add("active");
  }

  function closeModal() {
    if (window.MEDApp && typeof window.MEDApp.closeModal === "function") {
      window.MEDApp.closeModal();
      return;
    }

    const overlay = getElement("modal-overlay");

    if (overlay) {
      overlay.classList.remove("active");
    }
  }

  /* =========================================================
     SEARCH LESSONS
  ========================================================= */

  function searchLessons(query) {
    query = String(query || "").trim().toLowerCase();

    if (!query) return getLessons();

    return getLessons().filter(lesson => {
      return (
        (lesson.titleAr || "").toLowerCase().includes(query) ||
        (lesson.titleEn || "").toLowerCase().includes(query) ||
        (lesson.descriptionAr || "").toLowerCase().includes(query) ||
        (lesson.descriptionEn || "").toLowerCase().includes(query)
      );
    });
  }

  /* =========================================================
     INITIALIZATION
  ========================================================= */

  function initialize() {
    document.addEventListener("specialtyOpened", function (event) {
      openSpecialty(event.detail);
    });
  }

  /* =========================================================
     PUBLIC API
  ========================================================= */

  window.MEDLessons = {
    initialize,

    getLessons,
    getLesson,
    getSpecialtyLessons,

    addLesson,
    updateLesson,
    deleteLesson,

    openSpecialty,
    renderSpecialtyLessonsPage,

    openLesson,
    renderLessonViewer,

    changeSlide,
    completeLesson,

    renderAdminLessons,
    openLessonForm,

    searchLessons,

    readImage
  };

})();
