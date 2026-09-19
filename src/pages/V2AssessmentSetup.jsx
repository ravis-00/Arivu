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

        setSetup(response);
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

  async function handleConfirm(event) {
    event.preventDefault();
    setError("");

    if (!prakalpaId) return setError("Please select a Prakalpa.");
    if (!locationId) return setError("Please select a location.");
    if (!roleId) return setError("Please select your role.");
    if (!testId) return setError("Please select an assessment.");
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
      <div className="page-container">
        <div className="card login-card">
          <h2>Assessment Setup</h2>
          <p>Loading available assessments…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="card login-card">
        <h2>Assessment Setup</h2>
        <p>
          Select your Prakalpa, location, role and eligible assessment.
        </p>

        {error && <div className="error-banner">{error}</div>}
        {setup && (
          <form onSubmit={handleConfirm}>
            <div className="form-group">
              <label htmlFor="v2-prakalpa">Prakalpa</label>
              <select
                id="v2-prakalpa"
                value={prakalpaId}
                onChange={(event) => {
                  setPrakalpaId(event.target.value);
                  setLocationId("");
                  setRoleId("");
                  setTestId("");
                }}
              >
                <option value="">Select Prakalpa</option>
                {setup.prakalpas.map((item) => (
                  <option key={item.prakalpaId} value={item.prakalpaId}>
                    {item.prakalpaName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-location">Location</label>
              <select
                id="v2-location"
                value={locationId}
                disabled={!prakalpaId}
                onChange={(event) => {
                  setLocationId(event.target.value);
                  setRoleId("");
                  setTestId("");
                }}
              >
                <option value="">Select Location</option>
                {locations.map((item) => (
                  <option key={item.locationId} value={item.locationId}>
                    {item.locationName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-role">Role</label>
              <select
                id="v2-role"
                value={roleId}
                disabled={!locationId}
                onChange={(event) => {
                  setRoleId(event.target.value);
                  setTestId("");
                }}
              >
                <option value="">Select Role</option>
                {roles.map((item) => (
                  <option key={item.roleId} value={item.roleId}>
                    {item.roleName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="v2-test">Assessment</label>
              <select
                id="v2-test"
                value={testId}
                disabled={!roleId}
                onChange={(event) => setTestId(event.target.value)}
              >
                <option value="">Select Assessment</option>
                {tests.map((item) => (
                  <option key={item.testId} value={item.testId}>
                    {item.displayName}
                  </option>
                ))}
              </select>
            </div>

            {selectedTest && (
              <div className="assessment-summary">
                <strong>{selectedTest.displayName}</strong>
                <span>
                  {selectedTest.totalQuestions} questions · {selectedTest.durationMinutes} minutes · {selectedTest.passPercentage}% pass mark
                </span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="v2-participant-name">Full Name</label>
              <input
                id="v2-participant-name"
                type="text"
                value={participantName}
                onChange={(event) => setParticipantName(event.target.value)}
                placeholder="Enter your full name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="v2-participant-id">
                Employee ID / Mobile Number
              </label>
              <input
                id="v2-participant-id"
                type="text"
                value={participantId}
                onChange={(event) => setParticipantId(event.target.value)}
                placeholder="Enter Employee ID or Mobile Number"
              />
            </div>

            <label className="consent-row">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(event) => setConsentGiven(event.target.checked)}
              />
              <span>
                I confirm that the details entered are correct and consent to
                their use for assessment and certificate generation.
              </span>
            </label>

            <div className="button-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={starting}
              >
                {starting ? "Starting Assessment…" : "Start Assessment"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default V2AssessmentSetup;
