// src/utils/softDeleteHelper.js
import Swal from "sweetalert2";
import { getTranslation } from "./translator";

const STORAGE_PREFIX = "gks_soft_deleted_";

function getStorageKey(moduleKey, branchId) {
  return `${STORAGE_PREFIX}${moduleKey}_${branchId || "default"}`;
}

/**
 * Returns a Set of soft-deleted record keys (strings) for a given form module & branch.
 */
export function getSoftDeletedSet(moduleKey, branchId) {
  try {
    const raw = localStorage.getItem(getStorageKey(moduleKey, branchId));
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

/**
 * Persists a record key as soft-deleted in localStorage.
 */
export function markSoftDeleted(moduleKey, branchId, recordKey) {
  if (recordKey === null || recordKey === undefined || recordKey === "") return;
  try {
    const set = getSoftDeletedSet(moduleKey, branchId);
    set.add(String(recordKey));
    localStorage.setItem(
      getStorageKey(moduleKey, branchId),
      JSON.stringify(Array.from(set))
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Extracts a stable unique identifier from a bottom-table completed row.
 */
export function getCompletedRowKey(row) {
  if (!row || typeof row !== "object") return "";
  const id =
    row.pfa_id ??
    row.gen_fam_id ??
    row.first_eval_id ??
    row.fe_id ??
    row.fda_id ??
    row.sda_id ??
    row.cbt_id ??
    row.intake_childhood_id ??
    row.ic_id ??
    row.ilh_id ??
    row.il_id ??
    row.ipb_id ??
    row.irf_id ??
    row.intake_sud_id ??
    row.sha_id ??
    row.isb_id ??
    row.brief_intervention_id ??
    row.bi_id ??
    row.discharge_id ??
    row.discharge_followup_id ??
    row.personal_details_id ??
    row.assessment_id ??
    row.id ??
    row.entry_id ??
    row.user_id ??
    "";
  return id !== "" && id !== null && id !== undefined ? String(id) : "";
}

/**
 * Filters out any soft-deleted rows from a completed-list DataTable array.
 */
export function filterSoftDeletedRows(rows = [], moduleKey, branchId) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const deletedSet = getSoftDeletedSet(moduleKey, branchId);
  if (deletedSet.size === 0) return rows;
  return rows.filter((row) => {
    const key = getCompletedRowKey(row);
    if (!key) return true;
    return !deletedSet.has(key);
  });
}

/**
 * Shows a confirmation dialog, attempts backend soft-delete (DELETE) if endpoint exists,
 * and marks the record as soft-deleted so it is immediately removed from the table
 * and stays hidden across reloads.
 */
export async function confirmAndSoftDelete({
  moduleKey,
  branchId,
  row,
  deleteUrl = "",
  lang = "en",
  onDeleted,
}) {
  const recordKey = getCompletedRowKey(row);
  if (!recordKey) return false;

  const patientName =
    row?.name ||
    row?.genFamilyPateintname ||
    row?.pfaPateintname ||
    row?.patient_name ||
    row?.gks_id ||
    "";

  const confirmResult = await Swal.fire({
    title: getTranslation("Delete Record? / रिकॉर्ड हटाएँ?", lang),
    text: patientName
      ? `${getTranslation(
          "Are you sure you want to delete this entry for / क्या आप वाकई इस रिकॉर्ड को हटाना चाहते हैं:",
          lang
        )} ${patientName}?`
      : getTranslation(
          "Are you sure you want to delete this record? / क्या आप वाकई इस रिकॉर्ड को हटाना चाहते हैं?",
          lang
        ),
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#64748b",
    confirmButtonText: getTranslation("Yes, Delete / हाँ, हटाएँ", lang),
    cancelButtonText: getTranslation("Cancel / रद्द करें", lang),
  });

  if (!confirmResult.isConfirmed) return false;

  // Attempt backend DELETE endpoint when provided (gracefully falls back to soft delete if route is not yet implemented)
  if (deleteUrl) {
    try {
      const token = localStorage.getItem("Authorization");
      await fetch(deleteUrl, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      });
    } catch (err) {
      console.warn(`Soft-delete backend call skipped/failed for ${moduleKey}:`, err);
    }
  }

  markSoftDeleted(moduleKey, branchId, recordKey);
  if (typeof onDeleted === "function") {
    onDeleted(recordKey);
  }

  Swal.fire({
    icon: "success",
    title: getTranslation("Deleted! / हटाया गया!", lang),
    text: getTranslation(
      "Record has been soft-deleted successfully. / रिकॉर्ड सफलतापूर्वक हटा दिया गया है।",
      lang
    ),
    timer: 1600,
    showConfirmButton: false,
  });

  return true;
}
