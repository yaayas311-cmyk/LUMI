
/* =========================================================
   MEDICAL LEARNING PLATFORM
   Exams Manager
   File: www/js/exams.js
========================================================= */

(function () {
  "use strict";

  const STORAGE = window.MEDStorage;

  let currentExam = null;
  let currentQuestions = [];
  let currentAnswers = {};
  let currentQuestionIndex = 0;
  let examStartTime = null;
  let examTimer = null;
  let remainingSeconds = 0;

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

  function createID() {
    return STORAGE.createID("exam");
  }

  function getExams() {
    return STORAGE.getExams() || [];
  }

  function getExam(id) {
    return STORAGE.getExamByID(id);
  }

  function getSpecialtyExams(specialtyID) {
    return STORAGE.getExamsBySpecialty(specialtyID) || [];
  }

  function showMessage(message, type = "info") {
    if (window.MEDApp && typeof window.MEDApp.showToast === "function") {
      window.MEDApp.showToast(message, type);
    } else {
      alert(message);
    }
  }

  /* =========================================================
     QUESTION NORMALIZATION
  ========================================================= */

  function normalizeQuestion(question) {
    return {
      id: question.id || STORAGE.createID("question"),

      type: question.type || "mcq",

      questionAr: question.questionAr || "",
      questionEn: question.questionEn || "",

      options: Array.isArray(question.options)
        ? question.options
        : [],

      correctAnswer: question.correctAnswer ?? "",

      explanationAr: question.explanationAr || "",
      explanationEn: question.explanationEn || "",

      image: question.image || "",

      points: Number(question.points || 1)
    };
  }

  /* =========================================================
     EXAM NORMALIZATION
  ========================================================= */

  function normalizeExam(data) {
    return {
      id: data.id || createID(),

      specialtyID: data.specialtyID || "",

      titleAr: data.titleAr || "",
      titleEn: data.titleEn || "",

      descriptionAr: data.descriptionAr || "",
      descriptionEn: data.descriptionEn || "",

      questions: Array.isArray(data.questions)
        ? data.questions.map(normalizeQuestion)
        : [],

      duration: Number(data.duration || 30),

      passingScore: Number(data.passingScore || 50),

      showAnswers: data.showAnswers !== false,

      randomizeQuestions: data.randomizeQuestions === true,

      randomizeOptions: data.randomizeOptions === true,

      enabled: data.enabled !== false,

      createdAt: data.createdAt || new Date().toISOString(),

      updatedAt: new Date().toISOString()
    };
  }

  /* =========================================================
     ADD EXAM
  ========================================================= */

  function addExam(data) {
    const exam = normalizeExam(data);

    STORAGE.addExam(exam);

    document.dispatchEvent(
      new CustomEvent("examAdded", {
        detail: exam
      })
    );

    return exam;
  }

  /* =========================================================
     UPDATE EXAM
  ========================================================= */

  function updateExam(id, updates) {
    const existing = getExam(id);

    if (!existing) return false;

    const updated = {
      ...existing,
      ...updates,
      id,
      questions: (updates.questions || existing.questions || [])
        .map(normalizeQuestion),
      updatedAt: new Date().toISOString()
    };

    STORAGE.updateExam(id, updated);

    document.dispatchEvent(
      new CustomEvent("examUpdated", {
        detail: updated
      })
    );

    return updated;
  }

  /* =========================================================
     DELETE EXAM
  ========================================================= */

  function deleteExam(id) {
    const exam = getExam(id);

    if (!exam) return false;

    const confirmed = confirm(
      `هل تريد حذف الامتحان:\n${exam.titleAr || exam.titleEn}؟`
    );

    if (!confirmed) return false;

    STORAGE.deleteExam(id);

    document.dispatchEvent(
      new CustomEvent("examDeleted", {
        detail: exam
      })
    );

    return true;
  }

  /* =========================================================
     EXAM LIST
  ========================================================= */

  function renderExamsPage(container) {
    if (!container) {
      container = getElement("page-container");
    }

    if (!container) return;

    const exams = getExams().filter(
      exam => exam.enabled !== false
    );

    container.innerHTML = `
      <section class="exams-page">

        <div class="page-heading">

          <div>
            <h1>الامتحانات</h1>
            <p>اختبر معلوماتك الطبية</p>
          </div>

        </div>

        <div class="exams-grid">

          ${
            exams.length
              ? exams.map(createExamCard).join("")
              : `
                <div class="empty-state">
                  <div class="empty-state-icon">📝</div>
                  <h3>لا توجد امتحانات حالياً</h3>
                  <p>سيتم إضافة الامتحانات لاحقاً.</p>
                </div>
              `
          }

        </div>

      </section>
    `;

    setupExamListEvents(container);
  }

  /* =========================================================
     EXAM CARD
  ========================================================= */

  function createExamCard(exam) {
    const questionCount = exam.questions?.length || 0;

    const mcqCount = exam.questions?.filter(
      question => question.type === "mcq"
    ).length || 0;

    const tfCount = exam.questions?.filter(
      question => question.type === "truefalse"
    ).length || 0;

    return `
      <article class="exam-card"
               data-exam-id="${escapeHTML(exam.id)}">

        <div class="exam-card-header">
          <div class="exam-card-icon">📝</div>
          <span class="exam-card-badge">Exam</span>
        </div>

        <div class="exam-card-content">

          <h3>${escapeHTML(exam.titleAr)}</h3>

          <p class="exam-card-title-en">
            ${escapeHTML(exam.titleEn)}
          </p>

          <p class="exam-description">
            ${escapeHTML(exam.descriptionAr || "")}
          </p>

          <div class="exam-meta">

            <span>❓ ${questionCount} سؤال</span>

            <span>⏱️ ${exam.duration} دقيقة</span>

            <span>🎯 ${exam.passingScore}% للنجاح</span>

          </div>

          <div class="exam-types">

            <span>MCQ: ${mcqCount}</span>

            <span>True/False: ${tfCount}</span>

          </div>

          <button
            class="btn btn-primary exam-start-button"
            data-action="start-exam"
            data-id="${escapeHTML(exam.id)}">
            بدء الامتحان
          </button>

        </div>

      </article>
    `;
  }

  /* =========================================================
     EXAM LIST EVENTS
  ========================================================= */

  function setupExamListEvents(container) {
    container.addEventListener("click", function (event) {
      const button = event.target.closest(
        "[data-action='start-exam']"
      );

      if (!button) return;

      startExam(button.dataset.id);
    });
  }

  /* =========================================================
     START EXAM
  ========================================================= */

  function startExam(id) {
    const exam = getExam(id);

    if (!exam) {
      showMessage("الامتحان غير موجود");
      return false;
    }

    if (!exam.questions || exam.questions.length === 0) {
      showMessage("هذا الامتحان لا يحتوي على أسئلة");
      return false;
    }

    currentExam = exam;

    currentQuestions = [...exam.questions];

    if (exam.randomizeQuestions) {
      currentQuestions = shuffleArray(currentQuestions);
    }

    currentAnswers = {};

    currentQuestionIndex = 0;

    examStartTime = Date.now();

    remainingSeconds = Number(exam.duration || 30) * 60;

    renderExamInterface();

    startTimer();

    document.dispatchEvent(
      new CustomEvent("examStarted", {
        detail: exam
      })
    );

    return true;
  }

  /* =========================================================
     SHUFFLE
  ========================================================= */

  function shuffleArray(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  /* =========================================================
     EXAM INTERFACE
  ========================================================= */

  function renderExamInterface() {
    const container = getElement("page-container");

    if (!container || !currentExam) return;

    container.innerHTML = `
      <section class="exam-taking-page">

        <div class="exam-taking-header">

          <div>

            <h1>${escapeHTML(currentExam.titleAr)}</h1>

            <p>${escapeHTML(currentExam.titleEn)}</p>

          </div>

          <div class="exam-timer"
               id="exam-timer">
            00:00
          </div>

        </div>

        <div class="exam-progress-container">

          <div class="exam-progress-info">

            <span id="exam-question-counter">
              سؤال 1 من ${currentQuestions.length}
            </span>

            <span id="exam-progress-percent">
              0%
            </span>

          </div>

          <div class="exam-progress-bar">

            <div class="exam-progress-fill"
                 id="exam-progress-fill">
            </div>

          </div>

        </div>

        <div class="exam-question-container"
             id="exam-question-container">

          ${renderQuestion(0)}

        </div>

        <div class="exam-question-navigation">

          <button
            class="btn btn-outline"
            id="exam-previous-button">
            ← السابق
          </button>

          <button
            class="btn btn-outline"
            id="exam-flag-button">
            🚩 مراجعة
          </button>

          <button
            class="btn btn-primary"
            id="exam-next-button">
            التالي →
          </button>

        </div>

        <div class="exam-question-grid"
             id="exam-question-grid">

          ${renderQuestionGrid()}

        </div>

        <div class="exam-submit-area">

          <button
            class="btn btn-danger"
            id="exam-submit-button">
            تسليم الامتحان
          </button>

        </div>

      </section>
    `;

    setupExamInterfaceEvents();

    updateExamNavigation();
  }

  /* =========================================================
     QUESTION RENDER
  ========================================================= */

  function renderQuestion(index) {
    const question = currentQuestions[index];

    if (!question) return "";

    const answer = currentAnswers[question.id];

    const typeLabel = question.type === "truefalse"
      ? "صح أو خطأ"
      : "اختيار من متعدد";

    let optionsHTML = "";

    if (question.type === "truefalse") {
      optionsHTML = `
        <div class="question-options truefalse-options">

          ${createOption(
            question,
            "true",
            "صح",
            "True",
            answer
          )}

          ${createOption(
            question,
            "false",
            "خطأ",
            "False",
            answer
          )}

        </div>
      `;
    } else {
      optionsHTML = `
        <div class="question-options">

          ${
            question.options.map((option, optionIndex) => {
              const optionValue =
                option.value ?? optionIndex;

              const optionTextAr =
                option.textAr ?? option.text ?? "";

              const optionTextEn =
                option.textEn ?? "";

              return createOption(
                question,
                String(optionValue),
                optionTextAr,
                optionTextEn,
                answer
              );
            }).join("")
          }

        </div>
      `;
    }

    return `
      <article class="exam-question-card">

        <div class="exam-question-type">
          ${typeLabel}
        </div>

        <div class="exam-question-heading">

          <span class="exam-question-number">
            ${index + 1}
          </span>

          <div>

            <h2>
              ${escapeHTML(question.questionAr)}
            </h2>

            ${
              question.questionEn
                ? `<p class="exam-question-english">
                     ${escapeHTML(question.questionEn)}
                   </p>`
                : ""
            }

          </div>

        </div>

        ${
          question.image
            ? `
              <div class="exam-question-image">

                <img
                  src="${escapeHTML(question.image)}"
                  alt="Question image">

              </div>
            `
            : ""
        }

        ${optionsHTML}

      </article>
    `;
  }

  /* =========================================================
     OPTION
  ========================================================= */

  function createOption(
    question,
    value,
    textAr,
    textEn,
    selectedAnswer
  ) {
    const selected =
      String(selectedAnswer ?? "") === String(value);

    return `
      <button
        type="button"
        class="question-option ${selected ? "selected" : ""}"
        data-question-id="${escapeHTML(question.id)}"
        data-answer="${escapeHTML(value)}">

        <span class="question-option-radio">
          ${selected ? "●" : ""}
        </span>

        <span class="question-option-content">

          <span class="question-option-ar">
            ${escapeHTML(textAr)}
          </span>

          ${
            textEn
              ? `<span class="question-option-en">
                   ${escapeHTML(textEn)}
                 </span>`
              : ""
          }

        </span>

      </button>
    `;
  }

  /* =========================================================
     ANSWER SELECTION
  ========================================================= */

  function selectAnswer(questionID, answer) {
    currentAnswers[questionID] = answer;

    renderCurrentQuestion();

    updateExamNavigation();

    updateQuestionGrid();
  }

  function renderCurrentQuestion() {
    const container = getElement(
      "exam-question-container"
    );

    if (!container) return;

    container.innerHTML = renderQuestion(
      currentQuestionIndex
    );
  }

  /* =========================================================
     QUESTION GRID
  ========================================================= */

  function renderQuestionGrid() {
    return currentQuestions.map((question, index) => {
      const answered =
        currentAnswers[question.id] !== undefined;

      const active = index === currentQuestionIndex;

      return `
        <button
          type="button"
          class="exam-question-grid-item
                 ${answered ? "answered" : ""}
                 ${active ? "active" : ""}"
          data-question-index="${index}">

          ${index + 1}

        </button>
      `;
    }).join("");
  }

  function updateQuestionGrid() {
    const grid = getElement("exam-question-grid");

    if (!grid) return;

    grid.innerHTML = renderQuestionGrid();
  }

  /* =========================================================
     NAVIGATION
  ========================================================= */

  function goToQuestion(index) {
    if (
      index < 0 ||
      index >= currentQuestions.length
    ) {
      return;
    }

    currentQuestionIndex = index;

    renderCurrentQuestion();

    updateExamNavigation();

    updateQuestionGrid();
  }

  function nextQuestion() {
    if (currentQuestionIndex < currentQuestions.length - 1) {
      goToQuestion(currentQuestionIndex + 1);
    } else {
      showMessage("وصلت إلى آخر سؤال");
    }
  }

  function previousQuestion() {
    if (currentQuestionIndex > 0) {
      goToQuestion(currentQuestionIndex - 1);
    }
  }

  function updateExamNavigation() {
    const previousButton = getElement(
      "exam-previous-button"
    );

    const nextButton = getElement(
      "exam-next-button"
    );

    const counter = getElement(
      "exam-question-counter"
    );

    const percent = getElement(
      "exam-progress-percent"
    );

    const fill = getElement(
      "exam-progress-fill"
    );

    const total = currentQuestions.length;

    const progress =
      ((currentQuestionIndex + 1) / total) * 100;

    if (previousButton) {
      previousButton.disabled =
        currentQuestionIndex === 0;
    }

    if (nextButton) {
      nextButton.textContent =
        currentQuestionIndex === total - 1
          ? "آخر سؤال"
          : "التالي →";
    }

    if (counter) {
      counter.textContent =
        `سؤال ${currentQuestionIndex + 1} من ${total}`;
    }

    if (percent) {
      percent.textContent =
        `${Math.round(progress)}%`;
    }

    if (fill) {
      fill.style.width =
        `${progress}%`;
    }
  }

  /* =========================================================
     FLAG QUESTION
  ========================================================= */

  function toggleFlagQuestion() {
    const question = currentQuestions[
      currentQuestionIndex
    ];

    if (!question) return;

    question.flagged = !question.flagged;

    const button = getElement(
      "exam-flag-button"
    );

    if (button) {
      button.textContent = question.flagged
        ? "🚩 تم وضع علامة"
        : "🚩 مراجعة";
    }

    updateQuestionGrid();
  }

  /* =========================================================
     EXAM EVENTS
  ========================================================= */

  function setupExamInterfaceEvents() {
    const container = getElement(
      "exam-question-container"
    );

    if (container) {
      container.addEventListener("click", function (event) {
        const option = event.target.closest(
          "[data-question-id][data-answer]"
        );

        if (!option) return;

        selectAnswer(
          option.dataset.questionId,
          option.dataset.answer
        );
      });
    }

    const previousButton = getElement(
      "exam-previous-button"
    );

    const nextButton = getElement(
      "exam-next-button"
    );

    const flagButton = getElement(
      "exam-flag-button"
    );

    const submitButton = getElement(
      "exam-submit-button"
    );

    const grid = getElement(
      "exam-question-grid"
    );

    if (previousButton) {
      previousButton.addEventListener(
        "click",
        previousQuestion
      );
    }

    if (nextButton) {
      nextButton.addEventListener(
        "click",
        nextQuestion
      );
    }

    if (flagButton) {
      flagButton.addEventListener(
        "click",
        toggleFlagQuestion
      );
    }

    if (submitButton) {
      submitButton.addEventListener(
        "click",
        confirmSubmitExam
      );
    }

    if (grid) {
      grid.addEventListener("click", function (event) {
        const button = event.target.closest(
          "[data-question-index]"
        );

        if (!button) return;

        goToQuestion(
          Number(button.dataset.questionIndex)
        );
      });
    }
  }

  /* =========================================================
     TIMER
  ========================================================= */

  function startTimer() {
    clearInterval(examTimer);

    updateTimerDisplay();

    examTimer = setInterval(function () {
      remainingSeconds--;

      updateTimerDisplay();

      if (remainingSeconds <= 0) {
        clearInterval(examTimer);

        showMessage("انتهى وقت الامتحان");

        submitExam(true);
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    const timer = getElement("exam-timer");

    if (!timer) return;

    const minutes = Math.floor(
      remainingSeconds / 60
    );

    const seconds = remainingSeconds % 60;

    timer.textContent =
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}`;

    timer.classList.toggle(
      "timer-warning",
      remainingSeconds <= 60
    );
  }

  /* =========================================================
     SUBMIT
  ========================================================= */

  function confirmSubmitExam() {
    const unanswered = currentQuestions.filter(
      question => currentAnswers[question.id] === undefined
    ).length;

    let message = "هل تريد تسليم الامتحان؟";

    if (unanswered > 0) {
      message += `\nلديك ${unanswered} سؤال غير مجاب عليه.`;
    }

    if (confirm(message)) {
      submitExam(false);
    }
  }

  /* =========================================================
     CALCULATE RESULT
  ========================================================= */

  function calculateResult() {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let totalPoints = 0;
    let earnedPoints = 0;

    currentQuestions.forEach(question => {
      const points = Number(question.points || 1);

      totalPoints += points;

      const studentAnswer =
        currentAnswers[question.id];

      if (studentAnswer === undefined) {
        unanswered++;
        return;
      }

      if (
        String(studentAnswer) ===
        String(question.correctAnswer)
      ) {
        correct++;
        earnedPoints += points;
      } else {
        wrong++;
      }
    });

    const percentage = totalPoints > 0
      ? (earnedPoints / totalPoints) * 100
      : 0;

    const passed =
      percentage >= Number(currentExam.passingScore || 50);

    const durationSeconds = examStartTime
      ? Math.floor((Date.now() - examStartTime) / 1000)
      : 0;

    return {
      examID: currentExam.id,
      examTitleAr: currentExam.titleAr,
      examTitleEn: currentExam.titleEn,

      totalQuestions: currentQuestions.length,

      correct,
      wrong,
      unanswered,

      totalPoints,
      earnedPoints,

      percentage: Number(percentage.toFixed(2)),

      passed,

      durationSeconds,

      answers: { ...currentAnswers },

      date: new Date().toISOString()
    };
  }

  /* =========================================================
     SUBMIT EXAM
  ========================================================= */

  function submitExam(timeExpired = false) {
    clearInterval(examTimer);

    examTimer = null;

    if (!currentExam) return;

    const result = calculateResult();

    STORAGE.saveExamResult(result);

    document.dispatchEvent(
      new CustomEvent("examCompleted", {
        detail: result
      })
    );

    renderExamResult(result, timeExpired);
  }

  /* =========================================================
     RESULT PAGE
  ========================================================= */

  function renderExamResult(result, timeExpired = false) {
    const container = getElement("page-container");

    if (!container) return;

    const resultClass = result.passed
      ? "result-passed"
      : "result-failed";

    container.innerHTML = `
      <section class="exam-result-page">

        <div class="exam-result-card ${resultClass}">

          <div class="exam-result-icon">
            ${result.passed ? "🎉" : "📚"}
          </div>

          <h1>
            ${result.passed ? "مبارك! نجحت" : "انتهى الامتحان"}
          </h1>

          ${
            timeExpired
              ? `<p class="exam-time-expired">
                   انتهى الوقت المحدد
                 </p>`
              : ""
          }

          <div class="exam-result-score">

            <strong>
              ${result.percentage}%
            </strong>

            <span>
              ${result.passed ? "ناجح" : "لم تحقق درجة النجاح"}
            </span>

          </div>

          <div class="exam-result-stats">

            <div class="result-stat correct">
              <strong>${result.correct}</strong>
              <span>إجابات صحيحة</span>
            </div>

            <div class="result-stat wrong">
              <strong>${result.wrong}</strong>
              <span>إجابات خاطئة</span>
            </div>

            <div class="result-stat unanswered">
              <strong>${result.unanswered}</strong>
              <span>غير مجابة</span>
            </div>

          </div>

          <div class="exam-result-details">

            <p>
              الدرجة:
              <strong>${result.earnedPoints} / ${result.totalPoints}</strong>
            </p>

            <p>
              درجة النجاح المطلوبة:
              <strong>${currentExam.passingScore}%</strong>
            </p>

          </div>

          <div class="exam-result-actions">

            <button
              class="btn btn-primary"
              id="exam-review-button">
              مراجعة الإجابات
            </button>

            <button
              class="btn btn-outline"
              id="exam-back-button">
              العودة للامتحانات
            </button>

          </div>

        </div>

      </section>
    `;

    setupResultEvents(result);
  }

  /* =========================================================
     RESULT EVENTS
  ========================================================= */

  function setupResultEvents(result) {
    const reviewButton = getElement(
      "exam-review-button"
    );

    const backButton = getElement(
      "exam-back-button"
    );

    if (reviewButton) {
      reviewButton.addEventListener(
        "click",
        function () {
          renderExamReview(result);
        }
      );
    }

    if (backButton) {
      backButton.addEventListener(
        "click",
        function () {
          renderExamsPage();
        }
      );
    }
  }

  /* =========================================================
     REVIEW ANSWERS
  ========================================================= */

  function renderExamReview(result) {
    const container = getElement("page-container");

    if (!container) return;

    const canShowAnswers =
      currentExam.showAnswers !== false;

    container.innerHTML = `
      <section class="exam-review-page">

        <div class="page-heading">

          <div>
            <h1>مراجعة الإجابات</h1>
            <p>${escapeHTML(currentExam.titleAr)}</p>
          </div>

          <button
            class="btn btn-outline"
            id="review-back-button">
            ← العودة للنتيجة
          </button>

        </div>

        <div class="exam-review-list">

          ${
            currentQuestions.map((question, index) => {
              const studentAnswer =
                result.answers[question.id];

              const isCorrect =
                String(studentAnswer) ===
                String(question.correctAnswer);

              const isUnanswered =
                studentAnswer === undefined;

              return `
                <article class="exam-review-question
                  ${isCorrect ? "review-correct" : "review-wrong"}">

                  <div class="review-question-header">

                    <span class="review-question-number">
                      ${index + 1}
                    </span>

                    <span class="review-status">

                      ${
                        isUnanswered
                          ? "غير مجاب"
                          : isCorrect
                            ? "✓ صحيح"
                            : "✗ خطأ"
                      }

                    </span>

                  </div>

                  <h3>
                    ${escapeHTML(question.questionAr)}
                  </h3>

                  ${
                    question.questionEn
                      ? `<p>${escapeHTML(question.questionEn)}</p>`
                      : ""
                  }

                  <div class="review-answer-details">

                    <p>
                      إجابتك:
                      <strong>
                        ${escapeHTML(
                          getAnswerLabel(question, studentAnswer)
                        )}
                      </strong>
                    </p>

                    ${
                      canShowAnswers
                        ? `
                          <p>
                            الإجابة الصحيحة:
                            <strong>
                              ${escapeHTML(
                                getAnswerLabel(
                                  question,
                                  question.correctAnswer
                                )
                              )}
                            </strong>
                          </p>
                        `
                        : ""
                    }

                  </div>

                  ${
                    canShowAnswers && question.explanationAr
                      ? `
                        <div class="review-explanation">
                          <h4>💡 التفسير</h4>
                          <p>
                            ${escapeHTML(question.explanationAr)}
                          </p>
                        </div>
                      `
                      : ""
                  }

                  ${
                    canShowAnswers && question.explanationEn
                      ? `
                        <div class="review-explanation-english">
                          <p>
                            ${escapeHTML(question.explanationEn)}
                          </p>
                        </div>
                      `
                      : ""
                  }

                </article>
              `;
            }).join("")
          }

        </div>

      </section>
    `;

    const backButton = getElement(
      "review-back-button"
    );

    if (backButton) {
      backButton.addEventListener("click", function () {
        renderExamResult(result);
      });
    }
  }

  function getAnswerLabel(question, answer) {
    if (answer === undefined) {
      return "لم تتم الإجابة";
    }

    if (question.type === "truefalse") {
      return answer === "true" || answer === true
        ? "صح"
        : "خطأ";
    }

    const option = question.options?.find(
      item => String(item.value) === String(answer)
    );

    if (!option) {
      const index = Number(answer);

      if (question.options?.[index]) {
        return question.options[index].textAr ||
               question.options[index].text ||
               String(answer);
      }

      return String(answer);
    }

    return option.textAr || option.text || String(answer);
  }

  /* =========================================================
     ADMIN EXAMS
  ========================================================= */

  function renderAdminExams(container, specialtyID = "") {
    if (!container) return;

    let exams = getExams();

    if (specialtyID) {
      exams = exams.filter(
        exam => exam.specialtyID === specialtyID
      );
    }

    container.innerHTML = `
      <section class="admin-exams">

        <div class="admin-section-heading">

          <div>
            <h2>إدارة الامتحانات</h2>
            <p>إنشاء الامتحانات وإدارة الأسئلة</p>
          </div>

          <button
            class="btn btn-primary"
            id="admin-add-exam-button">
            ➕ إنشاء امتحان
          </button>

        </div>

        <div class="admin-exams-list">

          ${
            exams.length
              ? exams.map(exam => `
                  <div class="admin-exam-row"
                       data-id="${escapeHTML(exam.id)}">

                    <div class="admin-exam-info">

                      <div class="admin-exam-icon">
                        📝
                      </div>

                      <div>

                        <strong>
                          ${escapeHTML(exam.titleAr)}
                        </strong>

                        <small>
                          ${escapeHTML(exam.titleEn)}
                        </small>

                        <small>
                          ${exam.questions?.length || 0} سؤال
                        </small>

                      </div>

                    </div>

                    <div class="admin-exam-actions">

                      <button
                        class="btn btn-outline"
                        data-action="edit-exam"
                        data-id="${escapeHTML(exam.id)}">
                        ✏️ تعديل
                      </button>

                      <button
                        class="btn btn-danger"
                        data-action="delete-exam"
                        data-id="${escapeHTML(exam.id)}">
                        🗑️ حذف
                      </button>

                    </div>

                  </div>
                `).join("")
              : `
                <div class="empty-state">
                  <h3>لا توجد امتحانات</h3>
                  <p>أنشئ امتحاناً جديداً.</p>
                </div>
              `
          }

        </div>

      </section>
    `;

    const addButton = getElement(
      "admin-add-exam-button"
    );

    if (addButton) {
      addButton.addEventListener("click", function () {
        openExamForm(null, specialtyID);
      });
    }

    container.addEventListener("click", function (event) {
      const editButton = event.target.closest(
        "[data-action='edit-exam']"
      );

      const deleteButton = event.target.closest(
        "[data-action='delete-exam']"
      );

      if (editButton) {
        openExamForm(
          getExam(editButton.dataset.id),
          specialtyID
        );
      }

      if (deleteButton) {
        if (deleteExam(deleteButton.dataset.id)) {
          renderAdminExams(container, specialtyID);
        }
      }
    });
  }

  /* =========================================================
     EXAM FORM
  ========================================================= */

  function openExamForm(exam = null, specialtyID = "") {
    const specialties = window.MEDSpecialties
      ? window.MEDSpecialties.getSpecialties()
      : [];

    const selectedSpecialty =
      exam?.specialtyID || specialtyID || "";

    const specialtyOptions = specialties.map(specialty => `
      <option
        value="${escapeHTML(specialty.id)}"
        ${specialty.id === selectedSpecialty ? "selected" : ""}>
        ${escapeHTML(specialty.nameAr)}
      </option>
    `).join("");

    const formHTML = `
      <form id="exam-form">

        <input type="hidden"
               id="exam-id"
               value="${escapeHTML(exam?.id || "")}">

        <div class="form-grid">

          <div class="form-group full-width">

            <label>التخصص</label>

            <select id="exam-specialty-id" required>
              <option value="">اختر التخصص</option>
              ${specialtyOptions}
            </select>

          </div>

          <div class="form-group">

            <label>عنوان الامتحان بالعربي</label>

            <input
              type="text"
              id="exam-title-ar"
              required
              value="${escapeHTML(exam?.titleAr || "")}">
          </div>

          <div class="form-group">

            <label>Exam Title in English</label>

            <input
              type="text"
              id="exam-title-en"
              required
              value="${escapeHTML(exam?.titleEn || "")}">
          </div>

          <div class="form-group full-width">

            <label>وصف الامتحان</label>

            <textarea
              id="exam-description-ar"
              rows="3">${escapeHTML(exam?.descriptionAr || "")}</textarea>

          </div>

          <div class="form-group">

            <label>مدة الامتحان بالدقائق</label>

            <input
              type="number"
              id="exam-duration"
              min="1"
              value="${exam?.duration || 30}">
          </div>

          <div class="form-group">

            <label>درجة النجاح (%)</label>

            <input
              type="number"
              id="exam-passing-score"
              min="0"
              max="100"
              value="${exam?.passingScore || 50}">
          </div>

          <div class="form-group">

            <label>
              <input
                type="checkbox"
                id="exam-show-answers"
                ${exam?.showAnswers !== false ? "checked" : ""}>
              إظهار الإجابات الصحيحة بعد الامتحان
            </label>

          </div>

          <div class="form-group">

            <label>
              <input
                type="checkbox"
                id="exam-random-questions"
                ${exam?.randomizeQuestions ? "checked" : ""}>
              ترتيب الأسئلة عشوائياً
            </label>

          </div>

          <div class="form-group">

            <label>
              <input
                type="checkbox"
                id="exam-random-options"
                ${exam?.randomizeOptions ? "checked" : ""}>
              ترتيب الخيارات عشوائياً
            </label>

          </div>

        </div>

        <div class="exam-questions-editor">

          <div class="admin-section-heading">

            <h3>أسئلة الامتحان</h3>

            <div class="question-add-buttons">

              <button
                type="button"
                class="btn btn-outline"
                id="add-mcq-question">
                ➕ MCQ
              </button>

              <button
                type="button"
                class="btn btn-outline"
                id="add-tf-question">
                ➕ True / False
              </button>

            </div>

          </div>

          <div id="exam-questions-container">

            ${
              exam?.questions?.length
                ? exam.questions.map((question, index) =>
                    createQuestionFormHTML(question, index)
                  ).join("")
                : ""
            }

          </div>

        </div>

        <div class="form-actions">

          <button
            type="submit"
            class="btn btn-primary">
            💾 حفظ الامتحان
          </button>

          <button
            type="button"
            class="btn btn-outline"
            id="cancel-exam-form">
            إلغاء
          </button>

        </div>

      </form>
    `;

    openModal(
      exam ? "تعديل الامتحان" : "إنشاء امتحان جديد",
      formHTML
    );

    setTimeout(() => {
      setupExamFormEvents(exam);
    }, 50);
  }

  /* =========================================================
     QUESTION FORM HTML
  ========================================================= */

  function createQuestionFormHTML(question = {}, index = 0) {
    const type = question.type || "mcq";

    return `
      <div class="exam-question-form"
           data-question-form="${index}"
           data-type="${type}">

        <div class="exam-question-form-header">

          <h4>
            سؤال ${index + 1}
            - ${type === "truefalse" ? "True/False" : "MCQ"}
          </h4>

          <button
            type="button"
            class="btn btn-danger remove-question-button">
            🗑️ حذف
          </button>

        </div>

        <div class="form-grid">

          <div class="form-group full-width">

            <label>السؤال بالعربي</label>

            <textarea
              class="question-text-ar"
              rows="3"
              required>${escapeHTML(question.questionAr || "")}</textarea>

          </div>

          <div class="form-group full-width">

            <label>Question in English</label>

            <textarea
              class="question-text-en"
              rows="3">${escapeHTML(question.questionEn || "")}</textarea>

          </div>

          ${
            type === "mcq"
              ? createMCQOptionsHTML(question)
              : createTFOptionsHTML(question)
          }

          <div class="form-group full-width">

            <label>التفسير بالعربي</label>

            <textarea
              class="question-explanation-ar"
              rows="3">${escapeHTML(question.explanationAr || "")}</textarea>

          </div>

          <div class="form-group full-width">

            <label>Explanation in English</label>

            <textarea
              class="question-explanation-en"
              rows="3">${escapeHTML(question.explanationEn || "")}</textarea>

          </div>

          <div class="form-group">

            <label>الدرجة</label>

            <input
              type="number"
              class="question-points"
              min="1"
              value="${question.points || 1}">

          </div>

        </div>

      </div>
    `;
  }

  /* =========================================================
     MCQ OPTIONS
  ========================================================= */

  function createMCQOptionsHTML(question = {}) {
    const options = question.options || [
      { value: "A", textAr: "", textEn: "" },
      { value: "B", textAr: "", textEn: "" },
      { value: "C", textAr: "", textEn: "" },
      { value: "D", textAr: "", textEn: "" }
    ];

    return `
      <div class="form-group full-width">

        <label>خيارات السؤال</label>

        <div class="mcq-options-editor">

          ${options.map((option, index) => `
            <div class="mcq-option-form"
                 data-option="${index}">

              <div class="mcq-option-label">
                ${String.fromCharCode(65 + index)}
              </div>

              <div class="mcq-option-fields">

                <input
                  type="text"
                  class="option-text-ar"
                  placeholder="الخيار بالعربي"
                  value="${escapeHTML(option.textAr || option.text || "")}">

                <input
                  type="text"
                  class="option-text-en"
                  placeholder="Option in English"
                  value="${escapeHTML(option.textEn || "")}">

              </div>

              <label class="correct-option-radio">

                <input
                  type="radio"
                  name="correct-option-${question.id || index}"
                  class="correct-option"
                  value="${escapeHTML(option.value ?? String.fromCharCode(65 + index))}"
                  ${
                    String(question.correctAnswer) ===
                    String(option.value ?? String.fromCharCode(65 + index))
                      ? "checked"
                      : ""
                  }>

                الإجابة الصحيحة

              </label>

            </div>
          `).join("")}

        </div>

      </div>
    `;
  }

  /* =========================================================
     TRUE/FALSE OPTIONS
  ========================================================= */

  function createTFOptionsHTML(question = {}) {
    return `
      <div class="form-group full-width">

        <label>الإجابة الصحيحة</label>

        <div class="tf-correct-answer">

          <label>
            <input
              type="radio"
              name="correct-tf-${question.id || "new"}"
              class="correct-tf-answer"
              value="true"
              ${String(question.correctAnswer) === "true" ? "checked" : ""}>
            صح / True
          </label>

          <label>
            <input
              type="radio"
              name="correct-tf-${question.id || "new"}"
              class="correct-tf-answer"
              value="false"
              ${String(question.correctAnswer) === "false" ? "checked" : ""}>
            خطأ / False
          </label>

        </div>

      </div>
    `;
  }

  /* =========================================================
     ADD QUESTION
  ========================================================= */

  function addQuestionForm(type) {
    const container = getElement(
      "exam-questions-container"
    );

    if (!container) return;

    const index = container.querySelectorAll(
      ".exam-question-form"
    ).length;

    const question = {
      type,
      options: type === "mcq"
        ? [
            { value: "A", textAr: "", textEn: "" },
            { value: "B", textAr: "", textEn: "" },
            { value: "C", textAr: "", textEn: "" },
            { value: "D", textAr: "", textEn: "" }
          ]
        : []
    };

    container.insertAdjacentHTML(
      "beforeend",
      createQuestionFormHTML(question, index)
    );

    setupRemoveQuestionEvents();

    updateQuestionFormNumbers();
  }

  /* =========================================================
     QUESTION FORM EVENTS
  ========================================================= */

  function setupExamFormEvents(existingExam = null) {
    const form = getElement("exam-form");

    if (!form) return;

    getElement("add-mcq-question")?.addEventListener(
      "click",
      () => addQuestionForm("mcq")
    );

    getElement("add-tf-question")?.addEventListener(
      "click",
      () => addQuestionForm("truefalse")
    );

    setupRemoveQuestionEvents();

    getElement("cancel-exam-form")?.addEventListener(
      "click",
      closeModal
    );

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const id = getElement("exam-id").value;

      const questions = collectQuestions();

      if (questions.length === 0) {
        showMessage("يرجى إضافة سؤال واحد على الأقل");
        return;
      }

      const invalidQuestion = questions.find(question => {
        if (!question.questionAr) return true;

        if (question.type === "mcq") {
          return (
            question.options.length < 2 ||
            question.options.some(option => !option.textAr) ||
            question.correctAnswer === ""
          );
        }

        return question.correctAnswer === "";
      });

      if (invalidQuestion) {
        showMessage(
          "يرجى التأكد من كتابة الأسئلة والخيارات وتحديد الإجابة الصحيحة"
        );
        return;
      }

      const data = {
        specialtyID: getElement("exam-specialty-id").value,

        titleAr: getElement("exam-title-ar").value.trim(),
        titleEn: getElement("exam-title-en").value.trim(),

        descriptionAr: getElement("exam-description-ar").value.trim(),

        duration: Number(getElement("exam-duration").value || 30),

        passingScore: Number(
          getElement("exam-passing-score").value || 50
        ),

        showAnswers: getElement("exam-show-answers").checked,

        randomizeQuestions:
          getElement("exam-random-questions").checked,

        randomizeOptions:
          getElement("exam-random-options").checked,

        questions,

        enabled: true
      };

      if (!data.specialtyID) {
        showMessage("يرجى اختيار التخصص");
        return;
      }

      if (!data.titleAr || !data.titleEn) {
        showMessage("يرجى كتابة عنوان الامتحان");
        return;
      }

      if (id) {
        updateExam(id, data);
        showMessage("تم تحديث الامتحان", "success");
      } else {
        addExam(data);
        showMessage("تم إنشاء الامتحان", "success");
      }

      closeModal();

      const adminContainer = getElement(
        "admin-exams-container"
      );

      if (adminContainer) {
        renderAdminExams(adminContainer);
      }
    });
  }

  /* =========================================================
     REMOVE QUESTION
  ========================================================= */

  function setupRemoveQuestionEvents() {
    document.querySelectorAll(
      ".remove-question-button"
    ).forEach(button => {
      if (button.dataset.bound === "true") return;

      button.dataset.bound = "true";

      button.addEventListener("click", function () {
        const questionForm = this.closest(
          ".exam-question-form"
        );

        if (questionForm) {
          questionForm.remove();
          updateQuestionFormNumbers();
        }
      });
    });
  }

  function updateQuestionFormNumbers() {
    document.querySelectorAll(
      ".exam-question-form"
    ).forEach((form, index) => {
      const heading = form.querySelector("h4");

      if (heading) {
        heading.textContent =
          `سؤال ${index + 1} - ` +
          (form.dataset.type === "truefalse"
            ? "True/False"
            : "MCQ");
      }

      form.dataset.questionForm = index;
    });
  }

  /* =========================================================
     COLLECT QUESTIONS
  ========================================================= */

  function collectQuestions() {
    const forms = document.querySelectorAll(
      ".exam-question-form"
    );

    const questions = [];

    forms.forEach(form => {
      const type = form.dataset.type;

      const questionAr = form.querySelector(
        ".question-text-ar"
      ).value.trim();

      const questionEn = form.querySelector(
        ".question-text-en"
      ).value.trim();

      const explanationAr = form.querySelector(
        ".question-explanation-ar"
      ).value.trim();

      const explanationEn = form.querySelector(
        ".question-explanation-en"
      ).value.trim();

      const points = Number(
        form.querySelector(".question-points").value || 1
      );

      let options = [];
      let correctAnswer = "";

      if (type === "mcq") {
        const optionForms = form.querySelectorAll(
          ".mcq-option-form"
        );

        optionForms.forEach((optionForm, index) => {
          const textAr = optionForm.querySelector(
            ".option-text-ar"
          ).value.trim();

          const textEn = optionForm.querySelector(
            ".option-text-en"
          ).value.trim();

          const radio = optionForm.querySelector(
            ".correct-option"
          );

          const value =
            radio?.value || String.fromCharCode(65 + index);

          options.push({
            value,
            textAr,
            textEn
          });

          if (radio?.checked) {
            correctAnswer = value;
          }
        });
      } else {
        const correctRadio = form.querySelector(
          ".correct-tf-answer:checked"
        );

        correctAnswer = correctRadio?.value || "";
      }

      questions.push({
        id: STORAGE.createID("question"),

        type,

        questionAr,
        questionEn,

        options,

        correctAnswer,

        explanationAr,
        explanationEn,

        points
      });
    });

    return questions;
  }

  /* =========================================================
     MODAL
  ========================================================= */

  function openModal(title, content) {
    if (window.MEDApp && typeof window.MEDApp.openModal === "function") {
      window.MEDApp.openModal(title, content);
      return;
    }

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

    getElement("modal-overlay")?.classList.remove("active");
  }

  /* =========================================================
     EXAM HISTORY
  ========================================================= */

  function renderExamHistory(container) {
    if (!container) return;

    const history = STORAGE.getExamHistory() || [];

    container.innerHTML = `
      <section class="exam-history-page">

        <div class="page-heading">

          <div>
            <h1>سجل الامتحانات</h1>
            <p>نتائج الامتحانات السابقة</p>
          </div>

        </div>

        ${
          history.length
            ? `
              <div class="exam-history-list">

                ${history.map(result => `
                  <article class="exam-history-card">

                    <div>
                      <h3>
                        ${escapeHTML(result.examTitleAr || "امتحان")}
                      </h3>

                      <p>
                        ${new Date(result.date).toLocaleDateString("ar")}
                      </p>
                    </div>

                    <div class="exam-history-score">
                      <strong>
                        ${result.percentage}%
                      </strong>

                      <span>
                        ${result.passed ? "ناجح" : "غير ناجح"}
                      </span>
                    </div>

                  </article>
                `).join("")}

              </div>
            `
            : `
              <div class="empty-state">
                <h3>لا يوجد سجل امتحانات</h3>
                <p>عند إكمال امتحان ستظهر نتيجته هنا.</p>
              </div>
            `
        }

      </section>
    `;
  }

  /* =========================================================
     INITIALIZATION
  ========================================================= */

  function initialize() {
    document.addEventListener("pageChanged", function (event) {
      if (event.detail.page === "exams") {
        renderExamsPage();
      }
    });
  }

  /* =========================================================
     PUBLIC API
  ========================================================= */

  window.MEDExams = {
    initialize,

    getExams,
    getExam,
    getSpecialtyExams,

    addExam,
    updateExam,
    deleteExam,

    renderExamsPage,
    renderAdminExams,

    startExam,
    submitExam,
    calculateResult,

    openExamForm,

    renderExamHistory,

    getCurrentExam: function () {
      return currentExam;
    }
  };

})();
