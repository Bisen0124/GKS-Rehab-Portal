/**
 * Detoxification Assessment Parameters API Service
 * 100% LIVE BACKEND DB API ONLY
 * Base URL: https://gks-yjdc.onrender.com/api/detoxification-assessment-parameters
 */

import { fetchActiveDetoxSubstances } from "./detoxSubstanceService";

const BASE_URL = "https://gks-yjdc.onrender.com";
const API_PATH = `${BASE_URL}/api/detoxification-assessment-parameters`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("Authorization") || "";
  return {
    "Content-Type": "application/json",
    Authorization: token,
  };
};

/**
 * Determine severity label from score value
 */
export const getScoreSeverity = (score) => {
  const num = Number(score);
  if (num === 0) return "None";
  if (num <= 2) return "Mild";
  if (num <= 4) return "Moderate";
  return "Severe";
};

/**
 * Normalize raw score array from API ({ score_value, criteria_desc }) into UI-friendly shape
 */
const normalizeScores = (rawScore) => {
  let list = rawScore;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];

  return list
    .map((item) => {
      const val = Number(
        item.score_value !== undefined
          ? item.score_value
          : item.score !== undefined
          ? item.score
          : item.min_score ?? 0
      );
      const desc = String(
        item.criteria_desc !== undefined
          ? item.criteria_desc
          : item.description ?? ""
      ).trim();
      return {
        score: val,
        score_value: val,
        min_score: val,
        max_score: val,
        severity: getScoreSeverity(val),
        description: desc,
        criteria_desc: desc,
      };
    })
    .sort((a, b) => a.score_value - b.score_value);
};

/**
 * Convert UI score rows into API payload array: [{ score_value: <int>, criteria_desc: "<text>" }]
 */
const toApiScoreArray = (scores = []) =>
  scores
    .filter((s) => s && String(s.score ?? s.score_value ?? "").trim() !== "" && String(s.description ?? s.criteria_desc ?? "").trim() !== "")
    .map((s) => ({
      score_value: Math.trunc(Number(s.score !== undefined ? s.score : s.score_value)),
      criteria_desc: String(s.description !== undefined ? s.description : s.criteria_desc || "").trim(),
    }))
    .sort((a, b) => a.score_value - b.score_value);

const extractApiError = (json, fallback) => {
  if (json?.details && Array.isArray(json.details) && json.details.length > 0) {
    return json.details.map((d) => d.message || d).join(", ");
  }
  return json?.error || json?.message || fallback;
};

/**
 * 2) Get All Active Assessment Parameters
 * GET /api/detoxification-assessment-parameters?branch_id=<id>&sub_id=...&search=...
 */
export const fetchAssessmentParameters = async (branchId = 1, subId = "", search = "") => {
  const targetBranch = branchId || 1;
  const params = new URLSearchParams({ branch_id: String(targetBranch) });
  if (subId && subId !== "all") params.append("sub_id", String(subId));
  if (search && search.trim()) params.append("search", search.trim());

  // Fetch active substances as fallback map for substance_name
  const subMap = {};
  try {
    const subs = await fetchActiveDetoxSubstances(targetBranch);
    if (Array.isArray(subs)) {
      subs.forEach((s) => {
        subMap[String(s.id || s.sub_id)] = s.name;
      });
    }
  } catch {
    // ignore
  }

  try {
    const res = await fetch(`${API_PATH}?${params.toString()}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      return [];
    }

    const json = await res.json().catch(() => ({}));
    const rows = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
      ? json
      : [];

    return rows.map((row) => {
      const paramName = row.assessment_parameter || row.parameter_name || "";
      return {
        id: row.id,
        sub_id: row.sub_id,
        substance_name:
          row.substance_name ||
          subMap[String(row.sub_id)] ||
          `Substance #${row.sub_id}`,
        parameter_name: paramName,
        assessment_parameter: paramName,
        scores: normalizeScores(row.score),
        branch_id: row.branch_id,
        branch_name: row.branch_name || "",
        isActive: row.isActive !== 0 && row.isActive !== false,
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });
  } catch (err) {
    console.error("Error fetching assessment parameters:", err);
    return [];
  }
};

/**
 * 1) Create Assessment Parameter
 * POST /api/detoxification-assessment-parameters?branch_id=<id>
 * Payload: { sub_id, assessment_parameter, score: [{ score_value, criteria_desc }] }
 */
export const createAssessmentParameter = async (data, branchId = 1) => {
  const targetBranch = branchId || 1;
  const payload = {
    sub_id: Number(data.sub_id),
    assessment_parameter: String(
      data.assessment_parameter || data.parameter_name || ""
    ).trim(),
    score: toApiScoreArray(data.scores || data.score),
  };

  const res = await fetch(`${API_PATH}?branch_id=${targetBranch}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractApiError(json, "Failed to create assessment parameter"));
  }

  return json.data || json;
};

/**
 * 5/6/7) Update Assessment Parameter
 * PUT /api/detoxification-assessment-parameters/:id?branch_id=<id>
 * Payload: { assessment_parameter, score: [{ score_value, criteria_desc }] }
 * Note: sub_id cannot be changed; score is replaced as a whole.
 */
export const updateAssessmentParameter = async (id, data, branchId = 1) => {
  const targetBranch = branchId || 1;
  const payload = {};

  const nextName = String(
    data.assessment_parameter || data.parameter_name || ""
  ).trim();
  const nextScore = toApiScoreArray(data.scores || data.score);

  if (nextName) {
    payload.assessment_parameter = nextName;
  }
  if (nextScore.length > 0) {
    payload.score = nextScore;
  }

  const res = await fetch(`${API_PATH}/${id}?branch_id=${targetBranch}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractApiError(json, "Failed to update assessment parameter"));
  }

  return json.data || json;
};

/**
 * 8) Restore Deleted Assessment Parameter
 * PUT /api/detoxification-assessment-parameters/:id?branch_id=<id>
 * Payload: { isActive: true }
 */
export const restoreAssessmentParameter = async (id, branchId = 1) => {
  const targetBranch = branchId || 1;
  const res = await fetch(`${API_PATH}/${id}?branch_id=${targetBranch}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ isActive: true }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractApiError(json, "Failed to restore assessment parameter"));
  }

  return json.data || json;
};

/**
 * 9) Delete Assessment Parameter (soft delete)
 * DELETE /api/detoxification-assessment-parameters/:id?branch_id=<id>
 */
export const deleteAssessmentParameter = async (paramOrId, branchId = 1) => {
  const targetBranch = branchId || 1;
  const id = typeof paramOrId === "object" && paramOrId !== null ? paramOrId.id : paramOrId;

  const res = await fetch(`${API_PATH}/${id}?branch_id=${targetBranch}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractApiError(json, "Failed to delete assessment parameter"));
  }

  return json.data || json;
};
