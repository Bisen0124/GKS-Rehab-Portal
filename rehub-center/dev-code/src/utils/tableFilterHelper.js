// src/utils/tableFilterHelper.js

/**
 * Filters out patients from the top "Create / Readmission" table if:
 * 1) They are currently discharged (not yet re-admitted), OR
 * 2) They already have a completed entry for their current admission in the bottom "Completed List" table.
 * Preserves readmitted patients (discharge_status = 0, isReadmission = 1) whose previous completed entry belongs to an earlier visit.
 */
export function filterPendingTopTableRows(topRows = [], completedRows = []) {
  if (!Array.isArray(topRows) || topRows.length === 0) return [];

  // Always hide discharged patients from top Create tables until they are re-admitted
  const activeTopRows = topRows.filter((top) => {
    if (!top || typeof top !== "object") return false;
    const isDischarged =
      Number(
        top.dischargeStatus ??
          top.discharge_status ??
          top.entry?.discharge_status ??
          top.is_discharged ??
          0
      ) === 1 ||
      String(top.dischargeStatusText || top.discharge_status_text || "")
        .trim()
        .toLowerCase() === "discharged";
    return !isDischarged;
  });

  if (!Array.isArray(completedRows) || completedRows.length === 0) return activeTopRows;

  return activeTopRows.filter((top) => {
    const topEntryId = top.entry_id || top.recent_entry_id || top.entryId || top.entry?.entry_id || null;
    const topUserId = String(
      top.user_id || top.userId || top.patient_id || top.id || top.user?.user_id || ""
    ).trim();
    const topGksId = String(top.gks_id || top.gksId || top.user?.gks_id || "").trim().toLowerCase();
    const isReadmission = Number(top.isReadmission ?? top.is_readmission ?? 0) === 1;

    const hasCompletedCurrentVisit = completedRows.some((comp) => {
      if (!comp || typeof comp !== "object") return false;
      const compEntryId = comp.entry_id || comp.entryId || comp.entry?.entry_id || null;
      const compUserId = String(
        comp.user_id ||
          comp.userId ||
          comp.patient_id ||
          comp.user?.user_id ||
          comp.user?.id ||
          comp.entry?.user_id ||
          ""
      ).trim();
      const compGksId = String(
        comp.gks_id || comp.gksId || comp.user?.gks_id || comp.patient?.gks_id || ""
      )
        .trim()
        .toLowerCase();
      const compDischarged =
        Number(
          comp.dischargeStatus ?? comp.discharge_status ?? comp.entry?.discharge_status ?? 0
        ) === 1;

      const sameUser =
        (topUserId && compUserId && topUserId === compUserId) ||
        (topGksId && topGksId !== "n/a" && compGksId && topGksId === compGksId);

      if (!sameUser) return false;

      // Exact entry_id match is authoritative for multi-visit/readmission tracking
      if (topEntryId && compEntryId) {
        return String(topEntryId) === String(compEntryId);
      }

      // If completed row belongs to an active (non-discharged) admission, hide from top table
      if (!compDischarged) return true;

      // For non-readmitted (first-visit) rows, any completed record means done
      if (!isReadmission) return true;

      return false;
    });

    return !hasCompletedCurrentVisit;
  });
}
