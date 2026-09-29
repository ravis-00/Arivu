import { submitWithRecovery } from "./lib/submitWithRecovery";
// src/api.js

// Verified Arivu V2 development deployment. It contains both the preserved
// legacy routes and the new V2 routes for local/UAT regression testing.
const DEV_BASE_URL =
  "https://script.google.com/macros/s/AKfycbx_TdtzDfDMLDZ-fmG08KXESJXjRgfFlncUocAbtOECsyq3LBKHukDQTmRng9EfVT183A/exec";

const LEGACY_BASE_URL = DEV_BASE_URL;
const V2_BASE_URL = DEV_BASE_URL;
let dashboardSummaryRequest = null;

/**
 * Small helper to build a URL with query params (for GET)
 */
function buildUrl(params, baseUrl = LEGACY_BASE_URL) {
  const url = new URL(baseUrl);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.append(key, String(value));
    }
  });
  return url.toString();
}

// ---- Helpers ----

/**
 * Generic GET helper – expects JSON response from Apps Script.
 */
async function getJson(urlOrParams, baseUrl = LEGACY_BASE_URL) {
  const url =
    typeof urlOrParams === "string"
      ? urlOrParams
      : buildUrl(urlOrParams, baseUrl);

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("GET error", res.status, text);
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Generic POST helper – sends JSON as request body.
 *
 * NOTE:
 * We intentionally do NOT set a custom Content-Type header.
 * This avoids a CORS preflight (OPTIONS) call, and Apps Script
 * can still read the body using e.postData.contents.
 */
async function postJson(data, baseUrl = LEGACY_BASE_URL) {
  const res = await fetch(baseUrl, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("POST error", res.status, text);
    throw new Error(`HTTP ${res.status}`);
  }

  return res.json();
}

// ---- API functions ----

// List of prakalpas (and locations)
export async function fetchPrakalpas() {
  return getJson({ action: "getPrakalpas" });
}

// Questions for a specific prakalpa + employee
export async function fetchQuestions(prakalpaCode, employeeId, location) {
  return getJson({
    action: "getQuestions",
    prakalpaCode,
    employeeId,
    location,
  });
}

// Save quiz result
export async function submitResult(payload) {
  return postJson({
    action: "submitResult",
    ...payload,
  });
}

// Dashboard summary
export async function fetchDashboard() {
  return getJson({ action: "getDashboard" });
}

// (optional later) Fetch certificate info by employee
export async function fetchCertificate(prakalpaCode, employeeId) {
  return getJson({
    action: "getCertificate",
    prakalpaCode,
    employeeId,
  });
}

// Verify certificate by Certificate ID
export async function verifyCertificate(certificateId) {
  return getJson({
    action: "verifyCertificate",
    certificateId,
  });
}

// ---- V2 API functions ----

// Active V2 Prakalpas, locations, roles, tests and eligibility rules.
let assessmentSetupRequest = null;
let assessmentSetupCache = null;
const ASSESSMENT_SETUP_CACHE_MS = 60000;

export async function fetchV2AssessmentSetup() {
  if (assessmentSetupCache && Date.now() < assessmentSetupCache.expiresAt) {
    return JSON.parse(JSON.stringify(assessmentSetupCache.data));
  }
  if (!assessmentSetupRequest) {
    assessmentSetupRequest = getJson(
      { action: "getV2AssessmentSetup" }, V2_BASE_URL
    ).then((response) => {
      if (response.status === "ok") {
        assessmentSetupCache = {
          data: response,
          expiresAt: Date.now() + ASSESSMENT_SETUP_CACHE_MS,
        };
      }
      return response;
    }).finally(() => {
      assessmentSetupRequest = null;
    });
  }
  const response = await assessmentSetupRequest;
  return JSON.parse(JSON.stringify(response));
}

// Creates the attempt and returns participant-safe questions.
export async function startV2Assessment(payload) {
  return postJson(
    {
      action: "startV2Assessment",
      ...payload,
    },
    V2_BASE_URL
  );
}

// Submits selected option codes for server-side scoring.
export async function submitV2Assessment(attemptId, answers, onRecovery) {
  return submitWithRecovery(V2_BASE_URL, attemptId, answers, onRecovery);
}

// Issues or retrieves the certificate for a passed attempt.
export async function issueV2Certificate(attemptId) {
  return postJson(
    {
      action: "issueV2Certificate",
      attemptId,
    },
    V2_BASE_URL
  );
}

// Verifies a V2 certificate using its opaque verification token.
export async function verifyV2Certificate(token) {
  return getJson(
    {
      action: "verifyV2Certificate",
      token,
    },
    V2_BASE_URL
  );
}

// Aggregate-only V2 operational dashboard.
export async function fetchV2DashboardSummary(forceRefresh = false) {
  if (!dashboardSummaryRequest) {
    dashboardSummaryRequest = getJson(
      {
        action: "getV2DashboardSummary",
        forceRefresh: forceRefresh ? "1" : undefined,
      },
      V2_BASE_URL
    ).finally(() => {
      dashboardSummaryRequest = null;
    });
  }
  return dashboardSummaryRequest;
}
