import { Bi, label, testKannada, errorKannada } from "../i18n/bilingual";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchV2AssessmentSetup, startV2Assessment } from "../api";

function matchesScope(rule, prakalpaId, locationId, roleId = "") {
  if (rule.prakalpaId && rule.prakalpaId !== prakalpaId) return false;
  if (rule.locationId && rule.locationId !== locationId) return false;
  if (roleId && rule.roleId !== roleId) return false;
  return true;
}

function V2AssessmentSetup() {
  const navigate = useNavigate();
  const bilingual = true;
  const [setup, setSetup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const [prakalpaId, setPrakalpaId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [testId, setTestId] = useState("");
  const [participantName, setParticipantName] = useState("");
  const [participantId, setParticipantId] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [setupResponses, setSetupResponses] = useState({});

  useEffect(() => {
    let cancelled = false;

    async function loadSetup() {
      try {
        const response = await fetchV2AssessmentSetup();
        if (cancelled) return;

        if (response.status !== "ok") {
          setError(response.message || "Unable to load assessment setup.");
          return;
        }

        const isRVKStaff = localStorage.getItem("userType") === "RVK";

const allowedPrakalpas = isRVKStaff
  ? response.prakalpas.filter(
      (item) => item.prakalpaCode === "RVK"
    )
  : response.prakalpas;

setSetup({
  ...response,
  prakalpas: allowedPrakalpas,
});

if (isRVKStaff && allowedPrakalpas.length === 1) {
  setPrakalpaId(allowedPrakalpas[0].prakalpaId);
}
      } catch (loadError) {
        if (cancelled) return;
        console.error("V2 assessment setup error:", loadError);
        setError("Unable to load assessment setup. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSetup();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedPrakalpa = useMemo(
    () => setup?.prakalpas?.find((item) => item.prakalpaId === prakalpaId),
    [setup, prakalpaId]
  );

  const locations = selectedPrakalpa?.locations || [];

  const activeTestIds = useMemo(
    () => new Set((setup?.tests || []).map((test) => test.testId)),
    [setup]
  );

  const roles = useMemo(() => {
    if (!prakalpaId || !locationId) return [];

    const eligibleRoleIds = new Set(
      (setup?.eligibilityRules || [])
        .filter(
          (rule) =>
            activeTestIds.has(rule.testId) &&
            matchesScope(rule, prakalpaId, locationId)
        )
        .map((rule) => rule.roleId)
    );

    return (setup?.roles || [])
      .filter((role) => eligibleRoleIds.has(role.roleId))
      .sort((a, b) => Number(a.displayOrder) - Number(b.displayOrder));
  }, [setup, activeTestIds, prakalpaId, locationId]);

  const tests = useMemo(() => {
    if (!prakalpaId || !locationId || !roleId) return [];

    const eligibleTestIds = new Set(
      (setup?.eligibilityRules || [])
        .filter((rule) =>
          matchesScope(rule, prakalpaId, locationId, roleId)
        )
        .map((rule) => rule.testId)
    );

    return (setup?.tests || []).filter((test) =>
      eligibleTestIds.has(test.testId)
    );
  }, [setup, prakalpaId, locationId, roleId]);

  const selectedLocation = locations.find(
    (item) => item.locationId === locationId
  );
  const selectedRole = roles.find((item) => item.roleId === roleId);
  const selectedTest = tests.find((item) => item.testId === testId);
  const setupFields = selectedTest?.setupFields || [];

  async function handleConfirm(event) {
    event.preventDefault();
    if (starting) return;
    setError("");

    if (!prakalpaId) return setError("Please select a Prakalpa.");
    if (!locationId) return setError("Please select a location.");
    if (!roleId) return setError("Please select your role.");
    if (!testId) return setError("Please select an assessment.");
    if (!selectedPrakalpa || !selectedLocation || !selectedRole || !selectedTest) {
      return setError("Please select an available location, role and assessment.");
    }
    const normalizedSetupResponses = {};
    for (const field of setupFields) {
      if (field.fieldType !== "BOOLEAN" || !field.yesValue || !field.noValue ||
          field.yesValue === field.noValue) {
        return setError("This assessment's setup is unavailable. Please contact the administrator.");
      }
      const value = setupResponses[field.fieldCode] || "";
      if (!value) {
        if (field.required) {
          return setError(`Please select an answer: ${field.labelEn || field.fieldCode}`);
        }
        continue;
      }
      if (value !== field.yesValue && value !== field.noValue) {
        return setError("Please select a valid assessment setup answer.");
      }
      normalizedSetupResponses[field.fieldCode] = value;
    }
    if (!participantName.trim()) return setError("Please enter your full name.");
    if (!participantId.trim()) {
      return setError("Please enter your Employee ID / Mobile Number.");
    }
    if (!consentGiven) {
      return setError("Please provide your consent to continue.");
    }

    const selection = {
      participantId: participantId.trim(),
      participantName: participantName.trim(),
      prakalpaId,
      prakalpaCode: selectedPrakalpa.prakalpaCode,
      prakalpaName: selectedPrakalpa.prakalpaName,
      locationId,
      locationName: selectedLocation.locationName,
      roleId,
      roleName: selectedRole.roleName,
      testId,
      test: selectedTest,
      setupResponses: normalizedSetupResponses,
    };

    setStarting(true);
    try {
      const response = await startV2Assessment({
        participantId: selection.participantId,
        participantName: selection.participantName,
        prakalpaId: selection.prakalpaId,
        locationId: selection.locationId,
        roleId: selection.roleId,
        testId: selection.testId,
        setupResponses: selection.setupResponses,
      });

      if (
        response.status === "ok" &&
        response.outcome === "HISTORICAL_PASS" &&
        response.historicalResult
      ) {
        const historical = response.historicalResult;
        sessionStorage.setItem(
          "arivuLastResult",
          JSON.stringify({
            prakalpaCode:
              historical.prakalpaCode || selection.prakalpaCode,
            prakalpaName:
              historical.prakalpaName || selection.prakalpaName,
            location:
              historical.locationName || selection.locationName,
            employeeName:
              historical.participantName || selection.participantName,
            employeeId:
              historical.participantId || selection.participantId,
            score: historical.score,
            totalQuestions: historical.totalQuestions,
            percentage: historical.percentage,
            passed: historical.passed === true,
            attemptNo: historical.attemptNumber,
            timestamp: historical.assessmentDate,
            certificateNumber: historical.certificateNumber || "",
            testId: historical.testId,
            testName: historical.testName,
            fromBackend: true,
            source: "LEGACY_RESULTS",
          })
        );
        sessionStorage.removeItem("arivuV2Session");
        sessionStorage.removeItem("arivuV2Answers");
        sessionStorage.removeItem("arivuV2Result");
        navigate("/result");
        return;
      }

      if (response.status === "ok" && response.outcome === "EXISTING_V2_PASS") {
        const recovered = response.result;
        if (!recovered?.session || !recovered?.submission?.attemptId ||
            recovered.submission.passed !== true ||
            recovered.session.testId !== selection.testId ||
            String(recovered.session.participantId).trim().toUpperCase() !==
              selection.participantId.trim().toUpperCase()) {
          setError("The previous result could not be loaded. Please contact the administrator.");
          return;
        }
        sessionStorage.setItem("arivuV2Result", JSON.stringify(recovered));
        sessionStorage.removeItem("arivuV2Session");
        sessionStorage.removeItem("arivuV2Answers");
        sessionStorage.removeItem("arivuV2Certificate");
        navigate("/assessment/result");
        return;
      }

      if (response.status !== "ok") {
        const messages = {
          ALREADY_PASSED:
            "You have already passed this assessment and another attempt is not currently allowed.",
          ATTEMPT_ALREADY_IN_PROGRESS:
            "An assessment attempt is already in progress. Please wait for it to expire before starting again.",
          MAXIMUM_ATTEMPTS_REACHED:
            "The maximum number of attempts has been reached for this assessment.",
        };
        setError(
          messages[response.code] ||
            response.message ||
            "Unable to start the assessment."
        );
        return;
      }

      if (!response.attempt?.attemptId || !Array.isArray(response.questions)) {
        setError("The assessment response is incomplete. Please contact the administrator.");
        return;
      }

      const assessmentSession = {
        ...selection,
        attempt: response.attempt,
        test: response.test,
        questions: response.questions,
        deadlineMs: Date.now() + Number(response.test.durationMinutes) * 60 * 1000,
      };

      sessionStorage.setItem(
        "arivuV2Session",
        JSON.stringify(assessmentSession)
      );
      sessionStorage.removeItem("arivuV2Answers");
      sessionStorage.removeItem("arivuV2Result");
      navigate("/assessment/quiz");
    } catch (startError) {
      console.error("Start V2 assessment error:", startError);
      setError("Unable to start the assessment. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container bilingual-ui">
        <div className="card login-card">
          <h2><Bi en="Assessment Setup" enabled={bilingual} /></h2>
          <p><Bi en="Loading available assessments…" enabled={bilingual} /></p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bilingual-ui">
      <div className="card login-card">
        <h2><Bi en="Assessment Setup" enabled={bilingual} /></h2>
        <p><Bi en="Select your Prakalpa, location, role and eligible assessment." enabled={bilingual} /></p>

        {error && <div className="error-banner" role="alert"><Bi en={error} kn={errorKannada(error)} enabled={bilingual} /></div>}
        {setup && (
          <form onSubmit={handleConfirm} noValidate>
            <div className="form-group">
              <label htmlFor="v2-prakalpa"><Bi en="Prakalpa" enabled={bilingual} /></label>
              <select
                id="v2-prakalpa"
                value={prakalpaId}
                onChange={(event) => {
                  setPrakalpaId(event.target.value);
                  setLocationId("");
                  setRoleId("");
                  setTestId("");
                  setSetupResponses({});
                }}
              >
                <option value="">{label("Select Prakalpa", bilingual)}</option>
                {setup.prakalpas.map((item) => (
                  <option key={item.prakalpaId} value={item.prakalpaId}>
                    {label(item.prakalpaName)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-location"><Bi en="Location" enabled={bilingual} /></label>
              <select
                id="v2-location"
                value={locationId}
                disabled={!prakalpaId}
                onChange={(event) => {
                  setLocationId(event.target.value);
                  setRoleId("");
                  setTestId("");
                  setSetupResponses({});
                }}
              >
                <option value="">{label("Select Location", bilingual)}</option>
                {locations.map((item) => (
                  <option key={item.locationId} value={item.locationId}>
                    {label(item.locationName)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-role"><Bi en="Role" enabled={bilingual} /></label>
              <select
                id="v2-role"
                value={roleId}
                disabled={!locationId}
                onChange={(event) => {
                  setRoleId(event.target.value);
                  setTestId("");
                  setSetupResponses({});
                }}
              >
                <option value="">{label("Select Role", bilingual)}</option>
                {roles.map((item) => (
                  <option key={item.roleId} value={item.roleId}>
                    {label(
  item.roleName === "Internal Auditor"
    ? "Internal Quality and Systems Auditor"
    : item.roleName
)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-test"><Bi en="Assessment" enabled={bilingual} /></label>
              <select
                id="v2-test"
                value={testId}
                disabled={!roleId}
                onChange={(event) => {
                  setTestId(event.target.value);
                  setSetupResponses({});
                  setError("");
                }}
              >
                <option value="">{label("Select Assessment", bilingual)}</option>
                {tests.map((item) => (
                  <option key={item.testId} value={item.testId}>
                    {label(item.displayName, true, testKannada(item, item.displayName))}
                  </option>
                ))}
              </select>
            </div>

            {selectedTest && (
              <div className="assessment-summary">
                <strong><Bi en={selectedTest.displayName} kn={testKannada(selectedTest, selectedTest.displayName)} /></strong>
                <span><Bi en={`${selectedTest.totalQuestions} questions · ${selectedTest.durationMinutes} minutes · ${selectedTest.passPercentage}% pass mark`} kn={`${selectedTest.totalQuestions} ಪ್ರಶ್ನೆಗಳು · ${selectedTest.durationMinutes} ನಿಮಿಷಗಳು · ಉತ್ತೀರ್ಣತೆಗೆ ${selectedTest.passPercentage}%`} /></span>
              </div>
            )}

            {setupFields.map((field) => (
              <div className="form-group" key={field.fieldCode}>
                <label htmlFor={`v2-setup-${field.fieldCode}`}>
                  <Bi en={field.labelEn || field.fieldCode} kn={field.labelKn || ""} />{field.required ? " *" : ""}
                </label>
                <select
                  id={`v2-setup-${field.fieldCode}`}
                  value={setupResponses[field.fieldCode] || ""}
                  required={Boolean(field.required)}
                  disabled={starting}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSetupResponses((current) => ({
                      ...current, [field.fieldCode]: value,
                    }));
                    setError("");
                  }}
                >
                  <option value="">{label("Select an answer")}</option>
                  <option value={field.yesValue}>
                    {label("Yes", true, field.yesLabelKn || "ಹೌದು")}
                  </option>
                  <option value={field.noValue}>
                    {label("No", true, field.noLabelKn || "ಇಲ್ಲ")}
                  </option>
                </select>
              </div>
            ))}

            <div className="form-group">
              <label htmlFor="v2-participant-name"><Bi en="Full Name" enabled={bilingual} /></label>
              <input
                id="v2-participant-name"
                type="text"
                value={participantName}
                onChange={(event) => setParticipantName(event.target.value)}
                placeholder={label("Enter your full name")}
              />
            </div>

            <div className="form-group">
              <label htmlFor="v2-participant-id"><Bi en="Employee ID / Mobile Number" enabled={bilingual} /></label>
              <input
                id="v2-participant-id"
                type="text"
                value={participantId}
                onChange={(event) => setParticipantId(event.target.value)}
                placeholder={label("Enter Employee ID or Mobile Number")}
              />
            </div>

            <label className="consent-row">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(event) => setConsentGiven(event.target.checked)}
              />
              <span><Bi en="I confirm that the details entered are correct and consent to their use for assessment and certificate generation." enabled={bilingual} /></span>
            </label>

            <div className="button-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={starting}
              >
                <Bi en={starting ? "Starting Assessment…" : "Start Assessment"} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default V2AssessmentSetup;
