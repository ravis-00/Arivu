import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchV2DashboardSummary } from "../api";

function formatPercent(value) {
  const number = Number(value) || 0;
  return `${formatDecimal(number)}%`;
}

function formatDecimal(value) {
  const number = Number(value) || 0;
  return number.toFixed(1).replace(/\.0$/, "");
}

function SummaryCard({ label, value, note }) {
  return (
    <div className="v2-dashboard-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function V2Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState("overall");

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const response = await fetchV2DashboardSummary(refreshKey > 0);
        if (cancelled) return;
        if (response.status !== "ok") {
          setError(response.message || "Unable to load the assessment dashboard.");
          return;
        }
        setData(response);
      } catch (loadError) {
        if (cancelled) return;
        console.error("Assessment dashboard error:", loadError);
        setError("Unable to load the dashboard. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (loading && !data) {
    return (
      <div className="page-container">
        <div className="card">
          <h2>Assessment Dashboard</h2>
          <p>Loading assessment data…</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const certificates = summary.certificates || {};
  const tests = data?.tests || [];
  const prakalpas = data?.prakalpas || [];
  const groups = data?.groups || [];
  const dashboardTabs = [
    { id: "overall", label: "Overall" },
    { id: "prakalpa", label: "Prakalpa Performance" },
    { id: "assessment", label: "Assessment Performance" },
    { id: "groups", label: "Submitted Groups" },
  ];

  return (
    <div className="v2-dashboard-page">
      <div className="v2-dashboard-heading">
        <div>
          <h1>Assessment Dashboard</h1>
          <p>Assessment performance by Prakalpa, assessment and location</p>
        </div>
        <div className="v2-dashboard-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/assessment")}
          >
            Start Assessment
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {data && (
        <>
          <div
            role="tablist"
            aria-label="Dashboard sections"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 18,
            }}
          >
            {dashboardTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`btn ${
                  activeTab === tab.id ? "btn-primary" : "btn-secondary"
                }`}
                style={{ flex: "1 1 180px", width: "auto" }}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "overall" && (
            <>
          <section className="v2-dashboard-grid" aria-label="Dashboard summary">
            <SummaryCard label="Active Tests" value={summary.activeTests || 0} />
            <SummaryCard
              label="Submitted Attempts"
              value={summary.submittedAttempts || 0}
              note={`${summary.uniqueParticipantTests || 0} employee-assessment combinations`}
            />
            <SummaryCard
              label="Participants"
              value={summary.uniqueSubmittedParticipants || 0}
              note="Unique submitted participants"
            />
            <SummaryCard
              label="Employee Completion Rate"
              value={formatPercent(summary.employeeTestCompletionRate)}
              note={`${summary.passedEmployeeTests || 0} completed · ${summary.employeeTestsNotYetPassed || 0} not yet passed`}
            />
            <SummaryCard
              label="Attempt Pass Rate"
              value={formatPercent(summary.passRate)}
              note={`${summary.passedAttempts || 0} passed attempts · ${summary.failedAttempts || 0} failed attempts`}
            />
            <SummaryCard
              label="Average Attempts"
              value={formatDecimal(summary.averageAttempts)}
              note="Submitted attempts per employee-assessment"
            />
            <SummaryCard
              label="Average Score"
              value={formatPercent(summary.averagePercentage)}
              note="Across all submitted attempts"
            />
            <SummaryCard
              label="Certificates"
              value={certificates.total || 0}
              note="Verified certificates issued"
            />
          </section>

            </>
          )}

          {activeTab === "prakalpa" && (
          <section className="v2-dashboard-section">
            <h2>Prakalpa Performance</h2>
            <p>
              Completion measures employees who have passed; attempt pass rate
              and average attempts help identify training and question complexity.
            </p>
            <div className="v2-dashboard-table-wrap">
              <table className="v2-dashboard-table">
                <thead>
                  <tr>
                    <th>Prakalpa</th>
                    <th>Submitted</th>
                    <th>Participants</th>
                    <th>Completed</th>
                    <th>Not Yet Passed</th>
                    <th>Completion Rate</th>
                    <th>Avg. Attempts</th>
                    <th>Attempt Pass Rate</th>
                    <th>Avg. Score</th>
                  </tr>
                </thead>
                <tbody>
                  {prakalpas.map((prakalpa) => (
                    <tr key={prakalpa.prakalpaId}>
                      <td>
                        <strong>{prakalpa.prakalpaName}</strong>
                        <small>{prakalpa.prakalpaCode}</small>
                      </td>
                      <td>{prakalpa.submittedAttempts}</td>
                      <td>{prakalpa.uniqueParticipants}</td>
                      <td>{prakalpa.passedEmployeeTests}</td>
                      <td>{prakalpa.employeeTestsNotYetPassed}</td>
                      <td>{formatPercent(prakalpa.employeeTestCompletionRate)}</td>
                      <td>{formatDecimal(prakalpa.averageAttempts)}</td>
                      <td>{formatPercent(prakalpa.passRate)}</td>
                      <td>{formatPercent(prakalpa.averagePercentage)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          )}

          {activeTab === "assessment" && (
          <section className="v2-dashboard-section">
            <h2>Assessment Performance</h2>
            <p>All active assessments are shown, including those with no submissions.</p>
            <div className="v2-dashboard-table-wrap">
              <table className="v2-dashboard-table">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Group</th>
                    <th>Submitted</th>
                    <th>Participants</th>
                    <th>Completed</th>
                    <th>Not Yet Passed</th>
                    <th>Completion Rate</th>
                    <th>Avg. Attempts</th>
                    <th>Attempt Pass Rate</th>
                    <th>Avg. Score</th>
                    <th>Max Attempts</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((test) => (
                    <tr key={test.testId}>
                      <td>
                        <strong>{test.testName}</strong>
                        <small>{test.testCode}</small>
                      </td>
                      <td>{test.dashboardGroup}</td>
                      <td>{test.submittedAttempts}</td>
                      <td>{test.uniqueParticipants}</td>
                      <td>{test.passedEmployeeTests}</td>
                      <td>{test.employeeTestsNotYetPassed}</td>
                      <td>{formatPercent(test.employeeTestCompletionRate)}</td>
                      <td>{formatDecimal(test.averageAttempts)}</td>
                      <td>{formatPercent(test.passRate)}</td>
                      <td>{formatPercent(test.averagePercentage)}</td>
                      <td>{test.highestAttemptNumber || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          )}

          {activeTab === "groups" && (
          <section className="v2-dashboard-section">
            <h2>Submitted Groups</h2>
            <p>Aggregate results by Prakalpa, location, role and assessment.</p>
            {groups.length === 0 ? (
              <div className="v2-empty-state">No submitted group data is available.</div>
            ) : (
              <div className="v2-dashboard-table-wrap">
                <table className="v2-dashboard-table">
                  <thead>
                    <tr>
                      <th>Prakalpa</th>
                      <th>Location</th>
                      <th>Role</th>
                      <th>Assessment</th>
                      <th>Submitted</th>
                      <th>Participants</th>
                      <th>Completion Rate</th>
                      <th>Avg. Attempts</th>
                      <th>Attempt Pass Rate</th>
                      <th>Avg. Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((group) => (
                      <tr
                        key={`${group.prakalpaId}-${group.locationId}-${group.roleId}-${group.testId}`}
                      >
                        <td>{group.prakalpaName}</td>
                        <td>{group.locationName}</td>
                        <td>{group.roleName}</td>
                        <td>{group.testName}</td>
                        <td>{group.submittedAttempts}</td>
                        <td>{group.uniqueParticipants}</td>
                        <td>{formatPercent(group.employeeTestCompletionRate)}</td>
                        <td>{formatDecimal(group.averageAttempts)}</td>
                        <td>{formatPercent(group.passRate)}</td>
                        <td>{formatPercent(group.averagePercentage)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          )}

          <p className="v2-dashboard-generated">
            Generated: {data.generatedAt || "—"}
          </p>
        </>
      )}
    </div>
  );
}

export default V2Dashboard;
