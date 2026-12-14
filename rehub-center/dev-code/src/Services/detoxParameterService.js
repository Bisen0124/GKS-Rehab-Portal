/**
 * Detoxification Assessment Parameters & CIWA Scoring API Service
 * 100% LIVE BACKEND DB API ONLY
 * Base URL: https://gks-yjdc.onrender.com/api/detoxification-ciwa-scoring
 */

import { fetchActiveDetoxSubstances } from "./detoxSubstanceService";

const BASE_URL = "https://gks-yjdc.onrender.com";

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
 * Fetch all Assessment Parameters directly from Backend DB API
 * @param {number|string} branchId
 * @param {string} subId
 * @param {string} search
 * @returns {Promise<Array>}
 */
export const fetchAssessmentParameters = async (branchId = 1, subId = "", search = "") => {
  const targetBranch = branchId || 1;
  const subParam = subId && subId !== "all" ? `&sub_id=${subId}` : "";
  const searchParam = search ? `&search=${encodeURIComponent(search)}` : "";

  // 1. Fetch active substances to map substance names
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

  // 2. Fetch live CIWA scoring bands directly from backend DB API
  try {
    const res = await fetch(
      `${BASE_URL}/api/detoxification-ciwa-scoring?branch_id=${targetBranch}${subParam}${searchParam}`,
      { headers: getAuthHeaders() }
    );

    if (!res.ok) {
      return [];
    }

    const json = await res.json();
    const bands = json.data || (Array.isArray(json) ? json : []);

    if (!Array.isArray(bands) || bands.length === 0) {
      return [];
    }

    // 3. Group live DB bands into assessment parameter groups
    const groups = {};
    bands.forEach((band) => {
      const pName =
        band.parameter_name ||
        band.name ||
        subMap[String(band.sub_id)] ||
        `Parameter #${band.id}`;

      const groupKey = band.parameter_name
        ? `${band.sub_id}_${band.parameter_name}`
        : `${band.sub_id}_${pName}`;

      if (!groups[groupKey]) {
        groups[groupKey] = {
          id: band.id,
          sub_id: band.sub_id,
          substance_name: subMap[String(band.sub_id)] || band.substance_name || `Substance #${band.sub_id}`,
          parameter_name: pName,
          scores: [],
          bandIds: [],
          isActive: band.isActive !== false,
        };
      }

      const scoreDisplay =
        band.min_score === band.max_score ? band.min_score : `${band.min_score}-${band.max_score}`;

      groups[groupKey].scores.push({
        id: band.id,
        score: scoreDisplay,
        min_score: band.min_score,
        max_score: band.max_score,
        severity: band.severity || getScoreSeverity(band.min_score),
        description: band.description || "",
      });
      groups[groupKey].bandIds.push(band.id);
    });

    let result = Object.values(groups);

    // Apply client-side search filter if needed
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.parameter_name.toLowerCase().includes(q) ||
          item.substance_name.toLowerCase().includes(q) ||
          item.scores.some((sc) => sc.description.toLowerCase().includes(q))
      );
    }

    return result;
  } catch (err) {
    console.error("Error fetching live CIWA scoring bands from DB API:", err);
    return [];
  }
};

/**
 * Parse a score row into numeric { min_score, max_score } safely (handles 0 and "1-3" ranges)
 */
const parseScoreBounds = (row) => {
  const raw = row?.score !== undefined && row?.score !== "" ? String(row.score).trim() : "";
  if (raw.includes("-")) {
    const [a, b] = raw.split("-").map((v) => Number(v.trim()));
    const min_score = Number.isFinite(a) ? a : 0;
    const max_score = Number.isFinite(b) ? b : min_score;
    return { min_score, max_score };
  }
  const minVal =
    raw !== "" && Number.isFinite(Number(raw))
      ? Number(raw)
      : Number.isFinite(Number(row?.min_score))
      ? Number(row.min_score)
      : 0;
  const maxVal =
    raw !== "" && Number.isFinite(Number(raw))
      ? Number(raw)
      : Number.isFinite(Number(row?.max_score))
      ? Number(row.max_score)
      : minVal;
  return { min_score: minVal, max_score: maxVal };
};

/**
 * Create a new Assessment Parameter (Posts all score bands directly to DB API)
 * @param {Object} data { sub_id, parameter_name, scores: [{ score, description, severity }] }
 * @param {number|string} branchId
 * @returns {Promise<Array>}
 */
export const createAssessmentParameter = async (data, branchId = 1) => {
  const targetBranch = branchId || 1;
  const createdBands = [];

  for (const row of data.scores) {
    const { min_score: minVal, max_score: maxVal } = parseScoreBounds(row);
    const severityVal = row.severity || getScoreSeverity(minVal);

    const payload = {
      sub_id: Number(data.sub_id),
      min_score: minVal,
      max_score: maxVal,
      severity: severityVal,
      description: row.description ? row.description.trim() : "",
    };

    const res = await fetch(
      `${BASE_URL}/api/detoxification-ciwa-scoring?branch_id=${targetBranch}`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      }
    );

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = json.error || json.message || "Failed to create CIWA scoring band in DB";
      throw new Error(errMsg);
    }
    createdBands.push(json.data || json);
  }

  return createdBands;
};

/**
 * Update an existing Assessment Parameter via DB API
 * - Step 1: Soft-DELETE any removed bands (DELETE /:id)
 * - Step 2: PUT only changed existing bands (avoids 409 on unchanged bands)
 * - Step 3: POST newly added bands and surface 409 / validation errors
 * @param {number|string} id
 * @param {Object} data { sub_id, parameter_name, scores: [...], originalScores?: [...] }
 * @param {number|string} branchId
 * @returns {Promise<Object>}
 */
export const updateAssessmentParameter = async (id, data, branchId = 1) => {
  const targetBranch = branchId || 1;
  const originalScores = Array.isArray(data.originalScores) ? data.originalScores : [];
  const originalById = new Map(
    originalScores
      .filter((s) => s && s.id !== undefined && s.id !== null)
      .map((s) => [String(s.id), s])
  );

  // Step 1: Soft-delete any score bands removed from the form FIRST so freed scores can be re-added
  const keptIds = new Set(
    (data.scores || [])
      .filter((r) => r && r.id !== undefined && r.id !== null)
      .map((r) => String(r.id))
  );

  let changeCount = 0;

  for (const [origId] of originalById.entries()) {
    if (!keptIds.has(origId)) {
      const delRes = await fetch(
        `${BASE_URL}/api/detoxification-ciwa-scoring/${origId}?branch_id=${targetBranch}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );
      if (!delRes.ok && delRes.status !== 404) {
        const delJson = await delRes.json().catch(() => ({}));
        throw new Error(delJson.error || delJson.message || "Failed to delete removed score band");
      }
      changeCount += 1;
    }
  }

  // Step 2: Update changed existing rows (PUT)
  for (const row of data.scores) {
    if (!row.id) continue;
    const { min_score: minVal, max_score: maxVal } = parseScoreBounds(row);
    const nextDesc = row.description ? row.description.trim() : "";
    const orig = originalById.get(String(row.id));

    const origMin = orig ? parseScoreBounds(orig).min_score : null;
    const origMax = orig ? parseScoreBounds(orig).max_score : null;
    const origDesc = orig ? String(orig.description || "").trim() : "";
    const origSeverity = orig ? String(orig.severity || getScoreSeverity(origMin)) : "";
    const nextSeverity =
      orig && origMin === minVal && origMax === maxVal
        ? origSeverity
        : row.severity || getScoreSeverity(minVal);

    const rangeChanged = origMin !== minVal || origMax !== maxVal;
    const severityChanged = origSeverity !== nextSeverity;
    const descChanged = origDesc !== nextDesc;

    // Skip unchanged rows (backend returns 409 "This score is already exist" if nothing changed)
    if (orig && !rangeChanged && !severityChanged && !descChanged) {
      continue;
    }

    const putPayload =
      !rangeChanged && !severityChanged && descChanged
        ? { description: nextDesc }
        : {
            min_score: minVal,
            max_score: maxVal,
            severity: nextSeverity,
            description: nextDesc,
          };

    const res = await fetch(
      `${BASE_URL}/api/detoxification-ciwa-scoring/${row.id}?branch_id=${targetBranch}`,
      {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(putPayload),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || json.message || "Failed to update score band");
    }
    changeCount += 1;
  }

  // Step 3: Create newly added rows (POST)
  for (const row of data.scores) {
    if (row.id) continue;
    const { min_score: minVal, max_score: maxVal } = parseScoreBounds(row);
    const severityVal = row.severity || getScoreSeverity(minVal);

    const res = await fetch(
      `${BASE_URL}/api/detoxification-ciwa-scoring?branch_id=${targetBranch}`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          sub_id: Number(data.sub_id),
          min_score: minVal,
          max_score: maxVal,
          severity: severityVal,
          description: row.description ? row.description.trim() : "",
        }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || json.message || "This score is already exist");
    }
    changeCount += 1;
  }

  return { success: true, changed: changeCount > 0 };
};

/**
 * Delete an Assessment Parameter (Deletes its scoring bands directly from DB API)
 * @param {Object|number|string} paramOrId
 * @param {number|string} branchId
 * @returns {Promise<Object>}
 */
export const deleteAssessmentParameter = async (paramOrId, branchId = 1) => {
  const targetBranch = branchId || 1;

  // If a full parameter object was passed with bandIds
  const bandIds =
    paramOrId && paramOrId.bandIds
      ? paramOrId.bandIds
      : paramOrId && paramOrId.scores
      ? paramOrId.scores.map((s) => s.id).filter(Boolean)
      : [paramOrId];

  for (const bandId of bandIds) {
    try {
      await fetch(
        `${BASE_URL}/api/detoxification-ciwa-scoring/${bandId}?branch_id=${targetBranch}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );
    } catch {
      // ignore individual delete failure
    }
  }

  return { success: true };
};
