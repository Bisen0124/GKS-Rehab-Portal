import React, { useEffect, useState } from "react";
import { Badge } from "reactstrap";
import { useBranch } from "../../contexts/BranchContext";

const gksIdCache = new Map();

function extractNumericUserId(data = {}, resolved = {}) {
  const direct =
    resolved.user_id ||
    data.user_id ||
    resolved.patient_id ||
    data.patient_id ||
    null;
  if (direct && /^\d+$/.test(String(direct).trim())) {
    return String(direct).trim();
  }
  const code = String(resolved.custom_code || data.custom_code || "").trim();
  const codeMatch = code.match(/^(\d+)(?:-\d+)?$/);
  if (codeMatch) return codeMatch[1];
  return null;
}

function pickInitialGksId(data = {}, resolved = {}) {
  const candidates = [
    resolved.gks_id,
    data.gks_id,
    resolved.user_gks_id,
    data.user_gks_id,
    resolved.entry_gks_id,
    data.entry_gks_id,
    resolved.custom_code,
    data.custom_code,
    resolved.uid,
    data.uid,
    resolved.user_id,
    data.user_id,
    resolved.id,
    data.id,
  ];
  // Prefer any candidate that already looks like a full GKS ID (starts with GKS_)
  const fullMatch = candidates.find(
    (c) => typeof c === "string" && /^GKS_/i.test(c.trim())
  );
  if (fullMatch) return fullMatch.trim();
  const firstValid = candidates.find(
    (c) => c !== null && c !== undefined && String(c).trim() !== ""
  );
  return firstValid ? String(firstValid).trim() : "";
}

export function useResolvedGksId(data = {}) {
  const branchCtx = useBranch();
  const branchId =
    branchCtx?.selectedBranch?.branch_id ||
    branchCtx?.selectedBranch?.id ||
    branchCtx?.selectedBranch ||
    "";

  const safeData = data && typeof data === "object" ? data : {};
  const resolved = safeData.gen_family || safeData.user || safeData.patient || safeData;
  const initialId = pickInitialGksId(safeData, resolved);
  const numericUserId = extractNumericUserId(safeData, resolved);
  const cacheKey = numericUserId ? `${branchId}_${numericUserId}` : "";

  const [fullGksId, setFullGksId] = useState(() => {
    if (/^GKS_/i.test(initialId)) return initialId;
    if (cacheKey && gksIdCache.has(cacheKey)) {
      return gksIdCache.get(cacheKey);
    }
    return initialId;
  });

  useEffect(() => {
    if (/^GKS_/i.test(initialId)) {
      setFullGksId(initialId);
      return;
    }
    if (cacheKey && gksIdCache.has(cacheKey)) {
      setFullGksId(gksIdCache.get(cacheKey));
      return;
    }
    setFullGksId(initialId);

    if (!numericUserId) return;

    let cancelled = false;
    const token = localStorage.getItem("Authorization");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: token } : {}),
    };
    const primaryUrl = branchId
      ? `https://gks-yjdc.onrender.com/api/users/${numericUserId}?branch_id=${branchId}`
      : `https://gks-yjdc.onrender.com/api/users/${numericUserId}`;

    fetch(primaryUrl, { method: "GET", headers })
      .then((res) => {
        if (res.ok) return res.json();
        if (branchId) {
          return fetch(`https://gks-yjdc.onrender.com/api/users/${numericUserId}`, {
            method: "GET",
            headers,
          }).then((r2) => (r2.ok ? r2.json() : null));
        }
        return null;
      })
      .then((json) => {
        if (cancelled || !json) return;
        const profile = Array.isArray(json.data) ? json.data[0] : json.data || json;
        const resolvedFull =
          profile?.gks_id || profile?.user_gks_id || profile?.user?.gks_id || "";
        if (resolvedFull && /^GKS_/i.test(String(resolvedFull).trim())) {
          const clean = String(resolvedFull).trim();
          gksIdCache.set(cacheKey, clean);
          setFullGksId(clean);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialId, numericUserId, branchId, cacheKey]);

  return fullGksId;
}

export const FullGksIdText = ({ data = {}, fallback = "" }) => {
  const gksId = useResolvedGksId(data);
  return <>{gksId || fallback}</>;
};

const PatientViewHeader = ({ data = {} }) => {
  const resolved = (data && typeof data === "object"
    ? data.gen_family || data.user || data.patient || data
    : {});
  const gksId = useResolvedGksId(data);

  if (!data || typeof data !== "object") return null;

  const patientName =
    resolved.name ||
    resolved.patient_name ||
    resolved.patientName ||
    resolved.user_name ||
    data.name ||
    data.patient_name ||
    "Patient";

  const profilePic =
    resolved.profile_pic ||
    resolved.profile_image ||
    resolved.image ||
    resolved.photo ||
    data.profile_pic ||
    data.profile_image ||
    data.image ||
    "";

  const phone = resolved.phone || resolved.mobile || resolved.patient_phone || data.phone || "";
  const email = resolved.email || resolved.patient_email || data.email || "";
  const gender = resolved.gender || resolved.sex || data.gender || "";
  const dateStr =
    resolved.date_of_assessment ||
    resolved.date_of_admission ||
    resolved.form_fill_date ||
    resolved.dateOfAssessment ||
    resolved.date ||
    data.date_of_assessment ||
    data.date_of_admission ||
    "";

  const initial =
    typeof patientName === "string" && patientName.trim()
      ? patientName.trim().charAt(0).toUpperCase()
      : "P";

  return (
    <div
      className="card shadow-sm border-0 mb-4 patient-view-header"
      style={{
        borderRadius: "14px",
        background: "#ffffff",
        borderLeft: "5px solid #24695c",
        border: "1px solid #e2e8f0",
      }}
    >
      <div className="card-body p-3 p-md-4">
        <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
          {profilePic ? (
            <img
              src={profilePic}
              crossOrigin="anonymous"
              alt="Patient Profile"
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid #24695c",
                boxShadow: "0 4px 12px rgba(36, 105, 92, 0.2)",
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                backgroundColor: "#24695c",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "700",
                fontSize: "30px",
                boxShadow: "0 4px 12px rgba(36, 105, 92, 0.25)",
                flexShrink: 0,
              }}
            >
              {initial}
            </div>
          )}

          <div className="text-center text-sm-start flex-grow-1">
            <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-sm-start gap-2 mb-1">
              <h4 className="mb-0 fw-bold text-dark" style={{ fontSize: "20px" }}>
                {patientName}
              </h4>
              {gksId && (
                <Badge
                  style={{
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: "600",
                    backgroundColor: "#b47b48",
                    color: "#ffffff",
                    padding: "4px 12px",
                  }}
                >
                  GKS ID: {gksId}
                </Badge>
              )}
            </div>

            <div
              className="d-flex flex-wrap align-items-center justify-content-center justify-content-sm-start gap-3 text-muted mt-2"
              style={{ fontSize: "13px" }}
            >
              {phone && (
                <span>
                  📞 <strong>{phone}</strong>
                </span>
              )}
              {email && (
                <span>
                  ✉️ <strong>{email}</strong>
                </span>
              )}
              {gender && (
                <span>
                  👤 <strong>{gender}</strong>
                </span>
              )}
              {dateStr && (
                <span>
                  📅{" "}
                  <strong>
                    {new Date(dateStr).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </strong>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientViewHeader;
