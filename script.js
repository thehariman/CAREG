/**
 * Thiranex LinkedIn Promoter Program - Campus Ambassador Registration
 * Plain JavaScript (no frameworks, no build tools)
 */

// ============================================================================
// CONFIGURATION: Paste your deployed Google Apps Script Web App URL below
// ============================================================================
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwJjwx7x0PnemSppX9wqAEbwRuBQ9eoRFYlsqor4vLNQZnNmcF7lY_wEHnH759hvvdv/exec";

(function () {
  "use strict";

  // DOM Elements
  const form = document.getElementById("registrationForm");
  const fullNameInput = document.getElementById("fullName");
  const mobileInput = document.getElementById("mobile");
  const emailInput = document.getElementById("email");
  const collegeInput = document.getElementById("college");
  const courseYearInput = document.getElementById("courseYear");
  const cityStateInput = document.getElementById("cityState");
  const linkedinUrlInput = document.getElementById("linkedinUrl");
  const signatureNameInput = document.getElementById("signatureName");

  const acceptAllCheckbox = document.getElementById("acceptAllRules");
  const ruleCheckboxes = Array.from(document.querySelectorAll(".rule-checkbox"));
  const finalDeclarationCheckbox = document.getElementById("finalDeclaration");

  const canvas = document.getElementById("signatureCanvas");
  const sigWrap = document.getElementById("signaturePadWrap");
  const clearSigBtn = document.getElementById("clearSignatureBtn");
  const istPreviewEl = document.getElementById("istPreview");

  const submitBtn = document.getElementById("submitBtn");
  const btnSpinner = document.getElementById("btnSpinner");
  const submitBtnText = document.getElementById("submitBtnText");
  const submitHint = document.getElementById("submitHint");
  const submitErrorBanner = document.getElementById("submitErrorBanner");
  const submitErrorText = document.getElementById("submitErrorText");
  const retryBtn = document.getElementById("retryBtn");

  const successSection = document.getElementById("successSection");
  const successTitle = document.getElementById("successTitle");
  const successSubtitle = document.getElementById("successSubtitle");
  const displayUniqueId = document.getElementById("displayUniqueId");
  const copyIdBtn = document.getElementById("copyIdBtn");
  const copyFeedback = document.getElementById("copyFeedback");
  const downloadPdfAgainBtn = document.getElementById("downloadPdfAgainBtn");

  const stepItems = Array.from(document.querySelectorAll(".step-item"));
  document.getElementById("footerYear").textContent = new Date().getFullYear();

  // State
  let isSubmitting = false;
  let hasSignature = false;
  let isDrawing = false;
  let lastPoint = null;
  let lastPdfData = null; // { base64, fileName, driveUrl }
  const touchedFields = new Set();

  // ==========================================================================
  // IST Timestamp Preview
  // ==========================================================================
  function getFormattedIST() {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date()) + " IST";
  }

  function updateISTPreview() {
    istPreviewEl.textContent = getFormattedIST();
  }
  updateISTPreview();
  setInterval(updateISTPreview, 1000);

  // ==========================================================================
  // Signature Pad (Touch + Mouse + High-DPI)
  // ==========================================================================
  const ctx = canvas.getContext("2d");

  function resizeCanvas() {
    const rect = sigWrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    // Save existing drawing if already signed
    let snapshot = null;
    if (hasSignature && canvas.width > 0 && canvas.height > 0) {
      snapshot = canvas.toDataURL("image/png");
    }

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#0A2259";

    if (snapshot) {
      const img = new Image();
      img.onload = function () {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = snapshot;
    }
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function startDraw(e) {
    if (e.cancelable) e.preventDefault();
    isDrawing = true;
    lastPoint = getPointerPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    // Draw a dot in case user just taps
    ctx.lineTo(lastPoint.x + 0.01, lastPoint.y + 0.01);
    ctx.stroke();

    if (!hasSignature) {
      hasSignature = true;
      sigWrap.classList.add("is-signed");
      sigWrap.classList.remove("is-invalid");
      setError("signature", "");
      updateSubmitState();
    }
  }

  function moveDraw(e) {
    if (!isDrawing) return;
    if (e.cancelable) e.preventDefault();
    const pos = getPointerPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPoint = pos;
  }

  function endDraw(e) {
    if (!isDrawing) return;
    if (e && e.cancelable) e.preventDefault();
    isDrawing = false;
    lastPoint = null;
  }

  // Mouse events
  canvas.addEventListener("mousedown", startDraw);
  window.addEventListener("mousemove", moveDraw);
  window.addEventListener("mouseup", endDraw);

  // Touch events (passive: false prevents page scroll while drawing)
  canvas.addEventListener("touchstart", startDraw, { passive: false });
  canvas.addEventListener("touchmove", moveDraw, { passive: false });
  canvas.addEventListener("touchend", endDraw, { passive: false });
  canvas.addEventListener("touchcancel", endDraw, { passive: false });

  clearSigBtn.addEventListener("click", function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasSignature = false;
    sigWrap.classList.remove("is-signed");
    touchedFields.add("signature");
    validateSignature(true);
    updateSubmitState();
  });

  // ==========================================================================
  // Validation Helpers
  // ==========================================================================
  function setError(fieldId, message) {
    const errEl = document.getElementById("err-" + fieldId);
    if (errEl) errEl.textContent = message;
    const inputEl = document.getElementById(fieldId);
    if (inputEl && inputEl.tagName === "INPUT") {
      inputEl.classList.toggle("is-invalid", Boolean(message));
    }
  }

  function validateField(name, showError) {
    let error = "";
    const val = (document.getElementById(name).value || "").trim();

    switch (name) {
      case "fullName":
        if (!val) error = "Please enter your full name.";
        else if (val.length < 2) error = "Full name must be at least 2 characters.";
        break;

      case "mobile": {
        const digits = val.replace(/\D/g, "");
        if (!digits) error = "Please enter your 10-digit mobile number.";
        else if (!/^[6-9]\d{9}$/.test(digits)) {
          error = "Enter a valid 10-digit Indian mobile number (starting with 6-9).";
        }
        break;
      }

      case "email":
        if (!val) error = "Please enter your email address.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
          error = "Please enter a valid email address.";
        }
        break;

      case "college":
        if (!val) error = "Please enter your college or university name.";
        break;

      case "courseYear":
        if (!val) error = "Please enter your course and year (e.g., BCA - 3rd Year).";
        break;

      case "cityState":
        if (!val) error = "Please enter your city and state.";
        break;

      case "linkedinUrl":
        if (!val) {
          error = "Please enter your LinkedIn profile URL.";
        } else if (
          !/^https:\/\/(www\.)?linkedin\.com\/.+/i.test(val)
        ) {
          error = "URL must start with https://www.linkedin.com/ or https://linkedin.com/";
        }
        break;

      case "signatureName": {
        const fullNameVal = fullNameInput.value.trim();
        if (!val) {
          error = "Please type your full name to confirm your signature.";
        } else if (fullNameVal && val.toLowerCase() !== fullNameVal.toLowerCase()) {
          error = "Typed name must match your Full Name in Step 1.";
        }
        break;
      }
    }

    if (showError) {
      setError(name, error);
    } else if (!error) {
      setError(name, "");
    }
    return error === "";
  }

  function validateSignature(showError) {
    if (!hasSignature) {
      if (showError) {
        sigWrap.classList.add("is-invalid");
        setError("signature", "Please draw your signature above.");
      }
      return false;
    }
    sigWrap.classList.remove("is-invalid");
    setError("signature", "");
    return true;
  }

  function validateRules(showError) {
    const allTicked = ruleCheckboxes.every((cb) => cb.checked);
    if (showError) {
      setError("rules", allTicked ? "" : "Please read and accept all 9 program rules.");
    } else if (allTicked) {
      setError("rules", "");
    }
    return allTicked;
  }

  function validateDeclaration(showError) {
    const checked = finalDeclarationCheckbox.checked;
    if (showError) {
      setError("finalDeclaration", checked ? "" : "Please tick the final declaration to proceed.");
    } else if (checked) {
      setError("finalDeclaration", "");
    }
    return checked;
  }

  const textFieldNames = [
    "fullName",
    "mobile",
    "email",
    "college",
    "courseYear",
    "cityState",
    "linkedinUrl",
    "signatureName",
  ];

  // Restrict mobile input to digits only
  mobileInput.addEventListener("input", function () {
    this.value = this.value.replace(/\D/g, "").slice(0, 10);
  });

  textFieldNames.forEach(function (name) {
    const el = document.getElementById(name);
    el.addEventListener("blur", function () {
      touchedFields.add(name);
      validateField(name, true);
      updateSubmitState();
    });
    el.addEventListener("input", function () {
      if (touchedFields.has(name)) {
        validateField(name, true);
      } else {
        validateField(name, false);
      }
      if (name === "fullName" && touchedFields.has("signatureName")) {
        validateField("signatureName", true);
      }
      updateSubmitState();
    });
  });

  // ==========================================================================
  // Rules Checkboxes + Master "Accept All"
  // ==========================================================================
  function syncCheckboxCardStyles() {
    ruleCheckboxes.forEach(function (cb) {
      cb.closest(".checkbox-card").classList.toggle("is-checked", cb.checked);
    });
    acceptAllCheckbox.closest(".checkbox-card").classList.toggle("is-checked", acceptAllCheckbox.checked);
    finalDeclarationCheckbox.closest(".checkbox-card").classList.toggle("is-checked", finalDeclarationCheckbox.checked);
  }

  acceptAllCheckbox.addEventListener("change", function () {
    const check = acceptAllCheckbox.checked;
    ruleCheckboxes.forEach(function (cb) {
      cb.checked = check;
    });
    syncCheckboxCardStyles();
    validateRules(true);
    updateSubmitState();
  });

  ruleCheckboxes.forEach(function (cb) {
    cb.addEventListener("change", function () {
      acceptAllCheckbox.checked = ruleCheckboxes.every((item) => item.checked);
      syncCheckboxCardStyles();
      validateRules(false);
      updateSubmitState();
    });
  });

  finalDeclarationCheckbox.addEventListener("change", function () {
    syncCheckboxCardStyles();
    validateDeclaration(true);
    updateSubmitState();
  });

  // ==========================================================================
  // Step Progress & Submit Button State
  // ==========================================================================
  function checkStep1Complete() {
    const step1Fields = ["fullName", "mobile", "email", "college", "courseYear", "cityState", "linkedinUrl"];
    return step1Fields.every((name) => validateField(name, false));
  }

  function checkStep2Complete() {
    return validateRules(false);
  }

  function checkStep3Complete() {
    return validateSignature(false) && validateField("signatureName", false) && validateDeclaration(false);
  }

  function updateProgressIndicator() {
    const s1 = checkStep1Complete();
    const s2 = checkStep2Complete();
    const s3 = checkStep3Complete();

    stepItems.forEach(function (item) {
      const stepNum = Number(item.dataset.step);
      item.classList.remove("is-active", "is-done");
      if (stepNum === 1) {
        item.classList.add(s1 ? "is-done" : "is-active");
      } else if (stepNum === 2) {
        if (s2) item.classList.add("is-done");
        else if (s1) item.classList.add("is-active");
      } else if (stepNum === 3) {
        if (s3) item.classList.add("is-done");
        else if (s1 && s2) item.classList.add("is-active");
      }
    });
  }

  function updateSubmitState() {
    const allValid = checkStep1Complete() && checkStep2Complete() && checkStep3Complete();
    submitBtn.disabled = !allValid || isSubmitting;
    submitHint.hidden = allValid;
    updateProgressIndicator();
  }

  // ==========================================================================
  // Validate All & Smooth Scroll to First Error
  // ==========================================================================
  function validateAllAndScroll() {
    let firstErrorEl = null;

    textFieldNames.forEach(function (name) {
      touchedFields.add(name);
      const ok = validateField(name, true);
      if (!ok && !firstErrorEl) {
        firstErrorEl = document.getElementById(name);
      }
    });

    if (!validateRules(true) && !firstErrorEl) {
      firstErrorEl = document.getElementById("section-rules");
    }

    if (!validateSignature(true) && !firstErrorEl) {
      firstErrorEl = sigWrap;
    }

    if (!validateDeclaration(true) && !firstErrorEl) {
      firstErrorEl = finalDeclarationCheckbox.closest(".checkbox-card");
    }

    if (firstErrorEl) {
      firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof firstErrorEl.focus === "function") {
        firstErrorEl.focus({ preventScroll: true });
      }
      return false;
    }
    return true;
  }

  // ==========================================================================
  // PDF Download Helper (with iOS Safari fallback)
  // ==========================================================================
  function triggerPdfDownload(base64Data, fileName) {
    const byteChars = atob(base64Data);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNumbers[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: "application/pdf" });
    const blobUrl = URL.createObjectURL(blob);

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const supportsDownload = "download" in document.createElement("a");

    if (isIOS || !supportsDownload) {
      window.open(blobUrl, "_blank");
    } else {
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName || "Rules_Acceptance_Certificate.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setTimeout(function () {
      URL.revokeObjectURL(blobUrl);
    }, 60000);
  }

  // ==========================================================================
  // Form Submission
  // ==========================================================================
  async function submitRegistration() {
    if (isSubmitting) return;
    if (!validateAllAndScroll()) return;

    if (!WEB_APP_URL || WEB_APP_URL === "PASTE_YOUR_WEB_APP_URL_HERE") {
      submitErrorText.textContent =
        "Backend Web App URL is not configured yet. Please paste your Google Apps Script URL in script.js.";
      submitErrorBanner.hidden = false;
      return;
    }

    isSubmitting = true;
    submitErrorBanner.hidden = true;
    submitBtn.disabled = true;
    btnSpinner.hidden = false;
    submitBtnText.textContent = "Submitting & Generating PDF...";

    const payload = {
      fullName: fullNameInput.value.trim(),
      mobile: mobileInput.value.trim(),
      email: emailInput.value.trim(),
      college: collegeInput.value.trim(),
      courseYear: courseYearInput.value.trim(),
      cityState: cityStateInput.value.trim(),
      linkedinUrl: linkedinUrlInput.value.trim(),
      signatureName: signatureNameInput.value.trim(),
      signatureBase64: canvas.toDataURL("image/png"),
      acceptedAtIST: getFormattedIST(),
    };

    try {
      const response = await fetch(WEB_APP_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Server returned HTTP " + response.status);
      }

      const result = await response.json();
      if (!result || !result.success) {
        throw new Error((result && result.message) || "Registration failed on the server.");
      }

      // Store PDF data for "Download PDF Again"
      lastPdfData = {
        base64: result.pdfBase64,
        fileName: result.fileName,
        driveUrl: result.driveUrl,
      };

      // Update Success Screen
      displayUniqueId.textContent = result.id;
      if (result.duplicate) {
        successTitle.textContent = "Already Registered";
        successSubtitle.textContent =
          "You are already registered. Your ID is " + result.id + ". You can download your PDF certificate again below.";
      } else {
        successTitle.textContent = "Registration Successful!";
        successSubtitle.textContent =
          "Welcome to the Thiranex LinkedIn Online Promoter Program.";
      }

      // Switch view to success screen
      form.hidden = true;
      successSection.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Automatically trigger PDF download
      if (result.pdfBase64) {
        triggerPdfDownload(result.pdfBase64, result.fileName);
      }
    } catch (err) {
      submitErrorText.textContent =
        err.message || "Unable to complete registration. Please check your internet connection and try again.";
      submitErrorBanner.hidden = false;
    } finally {
      isSubmitting = false;
      btnSpinner.hidden = true;
      submitBtnText.textContent = "Accept Rules & Register";
      updateSubmitState();
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    submitRegistration();
  });

  retryBtn.addEventListener("click", function () {
    submitRegistration();
  });

  // ==========================================================================
  // Success Screen Actions (Copy ID & Download PDF Again)
  // ==========================================================================
  copyIdBtn.addEventListener("click", async function () {
    const idText = displayUniqueId.textContent.trim();
    try {
      await navigator.clipboard.writeText(idText);
      copyFeedback.textContent = "Copied " + idText + " to clipboard!";
    } catch (_) {
      // Fallback for older browsers
      const temp = document.createElement("textarea");
      temp.value = idText;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      copyFeedback.textContent = "Copied " + idText + " to clipboard!";
    }
    setTimeout(function () {
      copyFeedback.textContent = "";
    }, 3000);
  });

  downloadPdfAgainBtn.addEventListener("click", function () {
    if (lastPdfData && lastPdfData.base64) {
      triggerPdfDownload(lastPdfData.base64, lastPdfData.fileName);
    } else if (lastPdfData && lastPdfData.driveUrl) {
      window.open(lastPdfData.driveUrl, "_blank");
    }
  });
})();
