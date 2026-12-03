import React, { useEffect, useState } from "react";
import { Badge } from "reactstrap";
import { useBranch } from "../contexts/BranchContext";

const userProfileCache = new Map();

function computeAgeFromDob(dob) {
  if (!dob) return "";
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 && age < 130 ? String(age) : "";
}

const PatientCommonInfo = ({ selectedUser = [], labels = {} }) => {
  const branchCtx = useBranch();
  const branchId =
    branchCtx?.selectedBranch?.branch_id ||
    branchCtx?.selectedBranch?.id ||
    branchCtx?.selectedBranch ||
    "";

  const rawUser =
    Array.isArray(selectedUser) && selectedUser.length > 0
      ? selectedUser[0]
      : selectedUser || {};

  const flatUser = rawUser?.gen_family || rawUser?.user || rawUser?.patient || rawUser || {};

  const customCodeIdMatch = String(
    flatUser?.custom_code || rawUser?.custom_code || ""
  )
    .trim()
    .match(/^(\d+)(?:-\d+)?$/);

  const resolvedUserId =
    flatUser?.user_id ||
    rawUser?.user_id ||
    flatUser?.patient_id ||
    rawUser?.patient_id ||
    (flatUser?.gks_id ? flatUser?.id : null) ||
    (customCodeIdMatch ? customCodeIdMatch[1] : null) ||
    null;

  const [fetchedProfile, setFetchedProfile] = useState(() =>
    resolvedUserId && userProfileCache.has(`${branchId}_${resolvedUserId}`)
      ? userProfileCache.get(`${branchId}_${resolvedUserId}`)
      : null
  );

  useEffect(() => {
    if (!resolvedUserId) {
      setFetchedProfile(null);
      return;
    }

    const uidKey = `${branchId}_${resolvedUserId}`;
    if (userProfileCache.has(uidKey)) {
      setFetchedProfile(userProfileCache.get(uidKey));
      return;
    }

    // Check if we already have all key fields including full gks_id
    const hasName = Boolean(flatUser?.name || flatUser?.patient_name || flatUser?.user_name || labels?.nameValue);
    const hasFullGks = Boolean(
      flatUser?.gks_id ||
        rawUser?.gks_id ||
        flatUser?.user_gks_id ||
        rawUser?.user_gks_id
    );
    const hasGender = Boolean(flatUser?.gender || rawUser?.gender || labels?.genderValue);
    const hasAge = Boolean(
      labels?.ageValue ||
        flatUser?.age ||
        rawUser?.age ||
        flatUser?.dob ||
        rawUser?.dob
    );
    const hasAdmit = Boolean(
      flatUser?.date_of_admission ||
        flatUser?.admit_date ||
        rawUser?.date_of_admission ||
        rawUser?.admit_date ||
        labels?.dateValue
    );

    if (hasName && hasFullGks && hasGender && hasAge && hasAdmit) {
      return;
    }

    let cancelled = false;
    const token = localStorage.getItem("Authorization");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: token } : {}),
    };
    const primaryUrl = branchId
      ? `https://gks-yjdc.onrender.com/api/users/${resolvedUserId}?branch_id=${branchId}`
      : `https://gks-yjdc.onrender.com/api/users/${resolvedUserId}`;

    fetch(primaryUrl, { method: "GET", headers })
      .then((res) => {
        if (res.ok) return res.json();
        if (branchId) {
          return fetch(`https://gks-yjdc.onrender.com/api/users/${resolvedUserId}`, {
            method: "GET",
            headers,
          }).then((r2) => (r2.ok ? r2.json() : null));
        }
        return null;
      })
      .then((json) => {
        if (cancelled || !json) return;
        const profile = Array.isArray(json.data) ? json.data[0] : json.data || json;
        if (profile && typeof profile === "object") {
          userProfileCache.set(uidKey, profile);
          setFetchedProfile(profile);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [resolvedUserId, branchId]);

  const user = {
    ...(fetchedProfile || {}),
    ...(rawUser && typeof rawUser === "object" ? rawUser : {}),
    ...(flatUser && typeof flatUser === "object" ? flatUser : {}),
  };

  const hasAnyPatientInfo = Boolean(
    resolvedUserId ||
      user?.name ||
      user?.patient_name ||
      user?.user_name ||
      fetchedProfile?.name ||
      labels?.nameValue
  );
  if (!hasAnyPatientInfo) return null;

  const patientName =
    user?.name ||
    user?.patient_name ||
    user?.user_name ||
    fetchedProfile?.name ||
    labels?.nameValue ||
    "N/A";

  const initial =
    typeof patientName === "string" && patientName.trim()
      ? patientName.trim().charAt(0).toUpperCase()
      : "P";

  const gksId =
    user?.gks_id ||
    user?.user_gks_id ||
    user?.entry_gks_id ||
    fetchedProfile?.gks_id ||
    labels?.gks_id ||
    labels?.gksId ||
    user?.custom_code ||
    fetchedProfile?.custom_code ||
    user?.uid ||
    user?.user_id ||
    "";

  const profilePic =
    user?.profile_pic ||
    user?.profile_image ||
    fetchedProfile?.profile_pic ||
    fetchedProfile?.profile_image ||
    user?.image ||
    user?.photo ||
    labels?.profile_pic ||
    labels?.profile_image ||
    "";

  const admissionDateRaw =
    user?.date_of_admission ||
    user?.admit_date ||
    user?.recent_admit_date ||
    fetchedProfile?.date_of_admission ||
    fetchedProfile?.admit_date ||
    "";

  const computedAge =
    labels?.ageValue ||
    user?.age ||
    fetchedProfile?.age ||
    computeAgeFromDob(user?.dob || fetchedProfile?.dob);

  const genderDisplay =
    user?.gender || fetchedProfile?.gender || labels?.genderValue || "N/A";

  return (
    <div
      className="p-3 mb-4 rounded-3 border shadow-sm"
      style={{
        background: "#ffffff",
        borderLeft: "5px solid #24695c",
        borderRadius: "12px",
      }}
    >
      <div className="d-flex align-items-center gap-3">
        {/* Patient Profile / Avatar */}
        <div className="flex-shrink-0 d-flex align-items-center justify-content-center">
          {profilePic ? (
            <img
              src={profilePic}
              crossOrigin="anonymous"
              alt="Patient Profile"
              style={{
                width: "50px",
                height: "50px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "2.5px solid #24695c",
                boxShadow: "0 2px 8px rgba(36, 105, 92, 0.25)",
                display: "block",
              }}
            />
          ) : (
            <div
              style={{
                width: "50px",
                height: "50px",
                borderRadius: "50%",
                backgroundColor: "#24695c",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "700",
                fontSize: "20px",
                boxShadow: "0 2px 8px rgba(36, 105, 92, 0.25)",
              }}
            >
              {initial}
            </div>
          )}
        </div>

        {/* Patient Details Grid */}
        <div className="flex-grow-1">
          <div className="row g-2 align-items-center">
            {/* Patient Name */}
            <div className="col-12 col-sm-6 col-lg-3">
              <div
                className="text-muted text-uppercase fw-semibold"
                style={{ fontSize: "11px", letterSpacing: "0.5px" }}
              >
                {labels?.name || "Patient Name"}
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                <div
                  className="fw-bold text-dark text-capitalize text-truncate"
                  style={{ fontSize: "14.5px", maxWidth: "180px" }}
                >
                  {patientName}
                </div>
                {gksId && (
                  <Badge
                    style={{
                      borderRadius: "8px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: "#b47b48",
                      color: "#ffffff",
                      padding: "3px 8px",
                      letterSpacing: "0.3px",
                    }}
                  >
                    GKS ID: {gksId}
                  </Badge>
                )}
              </div>
            </div>

            {/* Date of Admission */}
            <div className="col-6 col-sm-6 col-lg-3">
              <div
                className="text-muted text-uppercase fw-semibold"
                style={{ fontSize: "11px", letterSpacing: "0.5px" }}
              >
                {labels?.date_of_admission || "Date of Admission"}
              </div>
              <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                📅{" "}
                {admissionDateRaw && !isNaN(new Date(admissionDateRaw).getTime())
                  ? new Date(admissionDateRaw).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : labels?.dateValue || "N/A"}
              </div>
            </div>

            {/* Gender */}
            <div className="col-6 col-sm-6 col-lg-3">
              <div
                className="text-muted text-uppercase fw-semibold"
                style={{ fontSize: "11px", letterSpacing: "0.5px" }}
              >
                {labels?.sex || "Gender"}
              </div>
              <div className="mt-1">
                <Badge
                  color="light"
                  className="text-dark border px-2 py-1 fw-semibold"
                  style={{ fontSize: "12px", borderRadius: "6px" }}
                >
                  {genderDisplay}
                </Badge>
              </div>
            </div>

            {/* Age */}
            <div className="col-6 col-sm-6 col-lg-3">
              <div
                className="text-muted text-uppercase fw-semibold"
                style={{ fontSize: "11px", letterSpacing: "0.5px" }}
              >
                {labels?.age || "Age"}
              </div>
              <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                {computedAge ? `${computedAge} Yrs` : "N/A"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientCommonInfo;
