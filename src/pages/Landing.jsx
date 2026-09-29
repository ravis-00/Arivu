import { Bi, label, errorKannada } from "../i18n/bilingual";
// src/pages/Landing.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../components/Toast";

function Landing() {
  const navigate = useNavigate();
  const bilingual = true;

  const [toastMsg, setToastMsg] = useState("");

  const [isRVKStaff, setIsRVKStaff] = useState("");
  const [visionAnswer, setVisionAnswer] = useState("");
  const [missionAnswer, setMissionAnswer] = useState("");
  const [rvkQ3Answer, setRvkQ3Answer] = useState("");
  const [rvkQ4Answer, setRvkQ4Answer] = useState("");

  const handleStart = (e) => {
    e.preventDefault();

    if (!isRVKStaff || !visionAnswer || !missionAnswer) {
      setToastMsg("Please answer all required verification questions.");
      return;
    }

    if (visionAnswer !== "vision" || missionAnswer !== "mission") {
      setToastMsg(
        "The answers are not correct. If you are a Rashtrotthana staff member, please check with your unit head."
      );
      return;
    }

    if (isRVKStaff === "YES") {
      if (!rvkQ3Answer || !rvkQ4Answer) {
        setToastMsg("Please answer the RVK verification questions.");
        return;
      }

      if (rvkQ3Answer !== "holistic" || rvkQ4Answer !== "bharatiya_values") {
        setToastMsg(
          "The RVK verification answers are not correct. Please check and try again."
        );
        return;
      }
    }

    localStorage.setItem("userType", isRVKStaff === "YES" ? "RVK" : "GENERAL");
    navigate("/assessment");
  };

  return (
    <>
      <div className="hero-page bilingual-ui">
        <div
          style={{
            maxWidth: "900px",
            margin: "40px auto 32px",
            textAlign: "center",
          }}
        >
          <img
            src="/rashtrotthana-logo.png"
            alt="Rashtrotthana Logo"
            className="fade-in-up"
            style={{ height: 140, marginBottom: 16 }}
          />

          <h1
            className="fade-in-up-delay-1"
            style={{ fontSize: "32px", marginBottom: "8px" }}
          ><Bi en="Rashtrotthana Parishat" enabled={bilingual} /></h1>

          <p
            className="fade-in-up-delay-1"
            style={{
              fontSize: "18px",
              marginBottom: "4px",
              color: "#2610eeff",
            }}
          ><Bi en="Quality and Systems are every employee's responsibility." enabled={bilingual} /></p>

          <p
            className="fade-in-up-delay-1"
            style={{
              fontSize: "15px",
              marginBottom: "32px",
              color: "#4b5563",
            }}
          ><Bi en="Welcome to the Arivu – Process Awareness & Certification Application." enabled={bilingual} /></p>

          <div
            className="fade-in-up-delay-2"
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "stretch",
              gap: "22px",
              flexWrap: "wrap",
              marginBottom: "32px",
            }}
          >
            <div
              className="feature-card"
              style={{
                padding: "24px",
                borderRadius: "12px",
                border: "1px solid #e4e4e4",
                background: "#fff7ed",
                minWidth: "260px",
                maxWidth: "320px",
                boxShadow: "0 3px 8px rgba(0, 0, 0, 0.06)",
                textAlign: "center",
              }}
            >
              <div style={{ display: "flex", justifyContent: "center" }}>
                <img
                  src="/icon-awareness.png"
                  alt="Process Awareness"
                  style={{ width: "70px", marginBottom: "16px" }}
                />
              </div>

              <h3 style={{ marginBottom: "10px", fontWeight: 600 }}><Bi en="Process Awareness & Certification" enabled={bilingual} /></h3>

              <p
                style={{
                  fontSize: "14px",
                  color: "#4b5563",
                  lineHeight: 1.6,
                  textAlign: "justify",
                }}
              ><Bi en="Helps employees understand their key responsibilities, SOPs, organizational processes, applicable standards, and the tools and applications used in their work. Staff members who successfully complete the assessment receive a Process Awareness Certification." enabled={bilingual} /></p>
            </div>

            <div
              className="feature-card"
              style={{
                padding: "24px",
                borderRadius: "12px",
                border: "1px solid #e4e4e4",
                background: "#f3fce8",
                minWidth: "260px",
                maxWidth: "320px",
                boxShadow: "0 3px 8px rgba(0, 0, 0, 0.06)",
                textAlign: "center",
              }}
            >
              <div style={{ display: "flex", justifyContent: "center" }}>
                <img
                  src="/icon-improvement.png"
                  alt="Continuous Improvement"
                  style={{ width: "70px", marginBottom: "16px" }}
                />
              </div>

              <h3 style={{ marginBottom: "10px", fontWeight: 600 }}><Bi en="Continuous Improvement" enabled={bilingual} /></h3>

              <p
                style={{
                  fontSize: "14px",
                  color: "#4b5563",
                  lineHeight: 1.6,
                  textAlign: "justify",
                }}
              ><Bi en="Helps improve internal quality systems and identify training needs, supporting continuous organizational development." enabled={bilingual} /></p>
            </div>
          </div>

          <form
            onSubmit={handleStart}
            noValidate
            className="fade-in-up-delay-2"
            style={{
              maxWidth: "560px",
              margin: "0 auto",
              padding: "24px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
              textAlign: "left",
            }}
          >
            <label
              style={{
                fontWeight: "600",
                marginBottom: "8px",
                display: "block",
              }}
            ><Bi en="Verification Questions" enabled={bilingual} /></label>

            <p
              style={{
                fontSize: "14px",
                color: "#4b5563",
                marginBottom: "16px",
              }}
            ><Bi en="Please answer all required questions to confirm you are an authorized staff member." enabled={bilingual} /></p>

            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "600",
              }}
            ><Bi en="Are you working for any of our Rashtrotthana Vidya Kendras?" enabled={bilingual} /></label>

            <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
              <label>
                <input
                  type="radio"
                  name="isRVKStaff"
                  value="YES"
                  checked={isRVKStaff === "YES"}
                  onChange={(e) => setIsRVKStaff(e.target.value)}
                  style={{ marginRight: "6px" }}
                /><Bi en="Yes" enabled={bilingual} /></label>

              <label>
                <input
                  type="radio"
                  name="isRVKStaff"
                  value="NO"
                  checked={isRVKStaff === "NO"}
                  onChange={(e) => setIsRVKStaff(e.target.value)}
                  style={{ marginRight: "6px" }}
                /><Bi en="No" enabled={bilingual} /></label>
            </div>

            <label
              style={{
                display: "block",
                marginBottom: "6px",
                fontWeight: "600",
              }}
            ><Bi en="Vision" enabled={bilingual} /></label>
            <fieldset className="entry-choices" aria-label={label("Vision")}>
<label className="entry-choice"><input type="radio" name="visionAnswer" value="vision" checked={visionAnswer === "vision"} onChange={() => setVisionAnswer("vision")} /><Bi en="Swastha–Susthira Samajanirmanam is our vision." /></label>
<label className="entry-choice"><input type="radio" name="visionAnswer" value="wrong1" checked={visionAnswer === "wrong1"} onChange={() => setVisionAnswer("wrong1")} /><Bi en="Our vision is to compete in market." /></label>
<label className="entry-choice"><input type="radio" name="visionAnswer" value="wrong2" checked={visionAnswer === "wrong2"} onChange={() => setVisionAnswer("wrong2")} /><Bi en="Our vision is to create wealthy society." /></label></fieldset>

            <label
              style={{
                display: "block",
                marginBottom: "6px",
                fontWeight: "600",
              }}
            ><Bi en="Mission" enabled={bilingual} /></label>
            <fieldset className="entry-choices" aria-label={label("Mission")}>
<label className="entry-choice"><input type="radio" name="missionAnswer" value="mission" checked={missionAnswer === "mission"} onChange={() => setMissionAnswer("mission")} /><Bi en="To create models of excellence in all activities and to encourage their widespread adaptation." /></label>
<label className="entry-choice"><input type="radio" name="missionAnswer" value="wrong3" checked={missionAnswer === "wrong3"} onChange={() => setMissionAnswer("wrong3")} /><Bi en="To support communities by promoting sustainable development and lifelong learning." /></label>
<label className="entry-choice"><input type="radio" name="missionAnswer" value="wrong4" checked={missionAnswer === "wrong4"} onChange={() => setMissionAnswer("wrong4")} /><Bi en="To deliver quality services through innovation and teamwork only." /></label></fieldset>

            {isRVKStaff === "YES" && (
              <>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: "600",
                  }}
                ><Bi en="RVK Educational Approach" enabled={bilingual} /></label>
                <fieldset className="entry-choices" aria-label={label("RVK Educational Approach")}>
<label className="entry-choice"><input type="radio" name="rvkQ3Answer" value="wrong5" checked={rvkQ3Answer === "wrong5"} onChange={() => setRvkQ3Answer("wrong5")} /><Bi en="Only academic achievement" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ3Answer" value="wrong6" checked={rvkQ3Answer === "wrong6"} onChange={() => setRvkQ3Answer("wrong6")} /><Bi en="Competitive ranking focus" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ3Answer" value="holistic" checked={rvkQ3Answer === "holistic"} onChange={() => setRvkQ3Answer("holistic")} /><Bi en="Overall development of students through holistic education" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ3Answer" value="wrong7" checked={rvkQ3Answer === "wrong7"} onChange={() => setRvkQ3Answer("wrong7")} /><Bi en="Focus on technology-driven learning only" /></label></fieldset>

                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: "600",
                  }}
                ><Bi en="RVK Values" enabled={bilingual} /></label>
                <fieldset className="entry-choices" aria-label={label("RVK Values")}>
<label className="entry-choice"><input type="radio" name="rvkQ4Answer" value="wrong8" checked={rvkQ4Answer === "wrong8"} onChange={() => setRvkQ4Answer("wrong8")} /><Bi en="Global professional corporate culture" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ4Answer" value="wrong9" checked={rvkQ4Answer === "wrong9"} onChange={() => setRvkQ4Answer("wrong9")} /><Bi en="Excellent western educational practices" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ4Answer" value="wrong10" checked={rvkQ4Answer === "wrong10"} onChange={() => setRvkQ4Answer("wrong10")} /><Bi en="Examination shortcuts" /></label>
<label className="entry-choice"><input type="radio" name="rvkQ4Answer" value="bharatiya_values" checked={rvkQ4Answer === "bharatiya_values"} onChange={() => setRvkQ4Answer("bharatiya_values")} /><Bi en="Traditional, social and cultural values rooted in Bharatiya heritage" /></label></fieldset>
              </>
            )}

            <button type="submit" className="btn-orange"><Bi en="Start" enabled={bilingual} /></button>

            <p
              style={{
                fontSize: "12px",
                textAlign: "center",
                color: "#6b7280",
                marginTop: "14px",
              }}
            >
              © {new Date().getFullYear()} {" "}<Bi en="Rashtrotthana Parishat. All rights reserved." enabled={bilingual} /></p>

            <p
              style={{
                fontSize: "11px",
                textAlign: "center",
                color: "#9ca3af",
              }}
            ><Bi en="Disclaimer: This application is intended only for authorized staff of Rashtrotthana." enabled={bilingual} /></p>
          </form>
        </div>
      </div>

      {toastMsg && <Toast message={<Bi en={toastMsg} kn={errorKannada(toastMsg)} />} onClose={() => setToastMsg("")} />}
    </>
  );
}

export default Landing;
