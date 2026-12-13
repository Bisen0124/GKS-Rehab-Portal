import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  InputGroup,
  Input,
  Button,
  Badge,
  FormGroup,
  Label,
  Spinner,
} from "reactstrap";
import DataTable from "react-data-table-component";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import HeaderCard from "../Common/Component/HeaderCard";
import CommonModal from "../UiKits/Modals/common/modal";
import TableExportButtons from "../Common/TableExportButtons";
import { ActionButtonsGroup, TableActionButton } from "../Common/Component/ActionButtons";
import { getTranslation } from "../../utils/translator";
import { showApiErrorAlert } from "../../utils/formValidationHelper";

const BASE_URL = "https://gks-yjdc.onrender.com/api/patient-weekly-progress";

const PROGRESS_FIELDS = [
  { key: "cleanness", label: "Cleanness / स्वच्छता" },
  { key: "sleep", label: "Sleep / नींद" },
  { key: "classes", label: "Classes / कक्षाएँ" },
  { key: "behavior", label: "Behavior / व्यवहार" },
  { key: "physical_activity", label: "Physical Activity / शारीरिक गतिविधि" },
];

const getDateOffsetStr = (daysAgo = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const getTodayStr = () => getDateOffsetStr(0);

const formatDateShort = (val) => {
  if (!val) return "—";
  const str = String(val).split("T")[0];
  const d = new Date(str);
  if (isNaN(d.getTime())) return str;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const renderYesNoBadge = (val) => {
  if (val === "Yes") return <Badge color="success" className="px-2 py-1">Yes</Badge>;
  if (val === "No") return <Badge color="danger" className="px-2 py-1">No</Badge>;
  return <span className="text-muted">—</span>;
};

const PatientWeeklyProgressTab = ({ selectedBranch, lang, customTableStyles }) => {
  const [sheetRows, setSheetRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [dueOnly, setDueOnly] = useState(false);

  // Create / Update Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState({
    progress_id: null,
    date_of_assessment: getTodayStr(),
    cleanness: "Yes",
    sleep: "Yes",
    classes: "Yes",
    behavior: "Yes",
    physical_activity: "Yes",
    remarks: "",
    prepared_by: "",
  });

  // View History Modal
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewPatient, setViewPatient] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyFilterMode, setHistoryFilterMode] = useState("all"); // "all" | "weekly" | "monthly" | "custom"
  const [historyDateFrom, setHistoryDateFrom] = useState("");
  const [historyDateTo, setHistoryDateTo] = useState("");
  const [historyDateError, setHistoryDateError] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const applyHistoryPreset = (mode) => {
    setHistoryFilterMode(mode);
    setHistoryDateError("");
    if (mode === "all") {
      setHistoryDateFrom("");
      setHistoryDateTo("");
    } else if (mode === "weekly") {
      setHistoryDateFrom(getDateOffsetStr(6));
      setHistoryDateTo(getTodayStr());
    } else if (mode === "monthly") {
      setHistoryDateFrom(getDateOffsetStr(29));
      setHistoryDateTo(getTodayStr());
    }
  };

  const handleHistoryDateChange = (field, value) => {
    const today = getTodayStr();
    const nextFrom = field === "from" ? value : historyDateFrom;
    const nextTo = field === "to" ? value : historyDateTo;

    setHistoryFilterMode("custom");
    if (field === "from") setHistoryDateFrom(value);
    if (field === "to") setHistoryDateTo(value);

    if (value && value > today) {
      setHistoryDateError(
        getTranslation(
          "Future date is not allowed. Please select today or an earlier date. / भविष्य की तिथि मान्य नहीं है।",
          lang
        )
      );
      return;
    }
    if (nextFrom && nextTo && nextFrom > nextTo) {
      setHistoryDateError(
        getTranslation(
          "From Date cannot be later than To Date. / प्रारंभ तिथि, अंतिम तिथि के बाद नहीं हो सकती।",
          lang
        )
      );
      return;
    }
    setHistoryDateError("");
  };

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `${localStorage.getItem("Authorization")}`,
  });

  const fetchWeeklySheet = useCallback(async () => {
    if (!selectedBranch) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        branch_id: String(selectedBranch),
        limit: "100",
        ...(dueOnly ? { due_only: "true" } : {}),
      });
      const res = await fetch(`${BASE_URL}/weekly-sheet?${qs.toString()}`, {
        method: "GET",
        headers: getHeaders(),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.entries)
          ? json.entries
          : [];
        setSheetRows(list);
      }
    } catch (err) {
      console.error("Failed to fetch weekly progress sheet:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedBranch, dueOnly]);

  useEffect(() => {
    fetchWeeklySheet();
  }, [fetchWeeklySheet]);

  const openProgressForm = (row, specificEntry = null) => {
    setSelectedPatient(row);
    const defaultPreparedBy = localStorage.getItem("Name") || "";
    if (specificEntry) {
      const pid = specificEntry.progress_id || specificEntry.weekly_progress_id || specificEntry.id || null;
      setFormState({
        progress_id: pid,
        date_of_assessment: specificEntry.date_of_assessment
          ? String(specificEntry.date_of_assessment).split("T")[0]
          : getTodayStr(),
        cleanness: specificEntry.cleanness || "Yes",
        sleep: specificEntry.sleep || "Yes",
        classes: specificEntry.classes || "Yes",
        behavior: specificEntry.behavior || "Yes",
        physical_activity: specificEntry.physical_activity || "Yes",
        remarks: specificEntry.remarks || "",
        prepared_by: specificEntry.prepared_by || defaultPreparedBy,
      });
    } else {
      const today = getTodayStr();
      const latestDate = row?.date_of_assessment ? String(row.date_of_assessment).split("T")[0] : "";
      const latestId = row?.progress_id || row?.weekly_progress_id || row?.latest_progress_id || null;
      setFormState({
        progress_id: latestId && latestDate === today ? latestId : null,
        date_of_assessment: today,
        cleanness: row?.cleanness || "Yes",
        sleep: row?.sleep || "Yes",
        classes: row?.classes || "Yes",
        behavior: row?.behavior || "Yes",
        physical_activity: row?.physical_activity || "Yes",
        remarks: latestDate === today ? row?.remarks || "" : "",
        prepared_by: row?.prepared_by || defaultPreparedBy,
      });
    }
    setFormModalOpen(true);
  };

  const handleSaveProgress = async (e) => {
    e.preventDefault();
    const userId = selectedPatient?.user_id || selectedPatient?.id;
    if (!userId) return;

    setSaving(true);
    try {
      const dateStr = formState.date_of_assessment || getTodayStr();
      const bodyPayload = {
        date_of_assessment: dateStr,
        patient_name: selectedPatient?.patient_name || selectedPatient?.name || undefined,
        cleanness: formState.cleanness,
        sleep: formState.sleep,
        classes: formState.classes,
        behavior: formState.behavior,
        physical_activity: formState.physical_activity,
        remarks: String(formState.remarks || "").trim() || null,
        ...(String(formState.prepared_by || "").trim()
          ? { prepared_by: formState.prepared_by.trim() }
          : {}),
      };

      let res;
      let wasUpdate = Boolean(formState.progress_id);

      if (formState.progress_id) {
        res = await fetch(
          `${BASE_URL}/update-progress/${formState.progress_id}?branch_id=${selectedBranch}`,
          {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(bodyPayload),
          }
        );
      } else {
        res = await fetch(`${BASE_URL}/create-progress?branch_id=${selectedBranch}`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ user_id: Number(userId), ...bodyPayload }),
        });

        // If 409 (already exists for this date), look up progress_id for that date and PUT update
        if (res.status === 409) {
          const histRes = await fetch(
            `${BASE_URL}/user-progress/${userId}?branch_id=${selectedBranch}&limit=50`,
            { method: "GET", headers: getHeaders() }
          ).catch(() => null);
          const histJson = histRes && histRes.ok ? await histRes.json().catch(() => null) : null;
          const list = Array.isArray(histJson?.data) ? histJson.data : [];
          const match = list.find(
            (r) => String(r.date_of_assessment || "").split("T")[0] === dateStr
          );
          const matchedId = match?.progress_id || match?.weekly_progress_id || match?.id;
          if (matchedId) {
            res = await fetch(
              `${BASE_URL}/update-progress/${matchedId}?branch_id=${selectedBranch}`,
              {
                method: "PUT",
                headers: getHeaders(),
                body: JSON.stringify(bodyPayload),
              }
            );
            wasUpdate = true;
          }
        }
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        showApiErrorAlert(
          json,
          lang,
          getTranslation("Failed to save Weekly Progress / साप्ताहिक प्रगति सहेजने में विफल", lang)
        );
        return;
      }

      setFormModalOpen(false);
      fetchWeeklySheet();
      Swal.fire({
        icon: "success",
        title: wasUpdate
          ? getTranslation("Weekly Progress Updated / साप्ताहिक प्रगति अपडेट की गई", lang)
          : getTranslation("Weekly Progress Recorded / साप्ताहिक प्रगति दर्ज की गई", lang),
        text: `${selectedPatient?.patient_name || selectedPatient?.name || "Patient"} (${dateStr})`,
      });
    } catch (err) {
      console.error("Save weekly progress error:", err);
      Swal.fire({
        icon: "error",
        title: getTranslation("Network Error / नेटवर्क त्रुटि", lang),
        text: err?.message || "Failed to save Weekly Progress",
      });
    } finally {
      setSaving(false);
    }
  };

  const openViewHistory = async (row) => {
    const userId = row?.user_id || row?.id;
    setViewPatient(row);
    setHistoryRows([]);
    setHistoryFilterMode("all");
    setHistoryDateFrom("");
    setHistoryDateTo("");
    setHistoryDateError("");
    setHistorySearch("");
    setViewModalOpen(true);
    if (!userId) return;

    setHistoryLoading(true);
    try {
      const res = await fetch(
        `${BASE_URL}/user-progress/${userId}?branch_id=${selectedBranch}&limit=100`,
        { method: "GET", headers: getHeaders() }
      );
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setHistoryRows(Array.isArray(json?.data) ? json.data : []);
      }
    } catch (err) {
      console.error("Failed to fetch patient weekly progress history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteProgress = async (progressId) => {
    if (!progressId) return;
    const confirmRes = await Swal.fire({
      title: getTranslation("Delete Progress Entry? / प्रगति रिकॉर्ड हटाएँ?", lang),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: getTranslation("Yes, Delete / हाँ, हटाएँ", lang),
      cancelButtonText: getTranslation("Cancel / रद्द करें", lang),
    });
    if (!confirmRes.isConfirmed) return;

    try {
      const res = await fetch(
        `${BASE_URL}/delete-progress/${progressId}?branch_id=${selectedBranch}`,
        { method: "DELETE", headers: getHeaders() }
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        showApiErrorAlert(errJson, lang, getTranslation("Failed to delete entry", lang));
        return;
      }
      setHistoryRows((prev) =>
        prev.filter((r) => String(r.progress_id || r.weekly_progress_id || r.id) !== String(progressId))
      );
      fetchWeeklySheet();
      toast.success(getTranslation("Progress entry deleted / प्रगति रिकॉर्ड हटाया गया", lang));
    } catch (err) {
      console.error("Delete weekly progress error:", err);
    }
  };

  const filteredRows = sheetRows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      String(r.name || r.patient_name || "").toLowerCase().includes(q) ||
      String(r.gks_id || "").toLowerCase().includes(q) ||
      String(r.phone || "").toLowerCase().includes(q) ||
      String(r.ward_name || "").toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      name: getTranslation("GKS ID / जीकेएस आईडी", lang),
      selector: (row) => row.gks_id || "—",
      sortable: true,
    },
    {
      name: getTranslation("Patient Name / रोगी का नाम", lang),
      selector: (row) => row.name || row.patient_name || "—",
      sortable: true,
      cell: (row) => <span className="fw-semibold text-dark">{row.name || row.patient_name || "—"}</span>,
    },
    {
      name: getTranslation("Recent Date / हाल की तिथि", lang),
      selector: (row) => row.date_of_assessment || "",
      sortable: true,
      center: true,
      cell: (row) => formatDateShort(row.date_of_assessment),
    },
    {
      name: getTranslation("Cleanness / स्वच्छता", lang),
      center: true,
      cell: (row) => renderYesNoBadge(row.cleanness),
    },
    {
      name: getTranslation("Sleep / नींद", lang),
      center: true,
      cell: (row) => renderYesNoBadge(row.sleep),
    },
    {
      name: getTranslation("Classes / कक्षाएँ", lang),
      center: true,
      cell: (row) => renderYesNoBadge(row.classes),
    },
    {
      name: getTranslation("Behavior / व्यवहार", lang),
      center: true,
      cell: (row) => renderYesNoBadge(row.behavior),
    },
    {
      name: getTranslation("Physical Activity / गतिविधि", lang),
      center: true,
      cell: (row) => renderYesNoBadge(row.physical_activity),
    },
    {
      name: getTranslation("Status / स्थिति", lang),
      center: true,
      cell: (row) =>
        row.is_due || !row.date_of_assessment ? (
          <Badge color="warning" className="text-dark px-2 py-1">
            {getTranslation("Due / लंबित", lang)}
          </Badge>
        ) : (
          <Badge color="success" className="px-2 py-1">
            {getTranslation("Updated / अद्यतन", lang)}
          </Badge>
        ),
    },
    {
      name: getTranslation("Action / क्रिया", lang),
      center: true,
      cell: (row) => (
        <ActionButtonsGroup>
          <TableActionButton
            type="view"
            onClick={() => openViewHistory(row)}
            title={getTranslation("View Progress History / प्रगति इतिहास देखें", lang)}
          />
          <TableActionButton
            type={row.date_of_assessment ? "edit" : "create"}
            onClick={() => openProgressForm(row)}
            title={getTranslation("Record / Update Weekly Progress / प्रगति दर्ज/अपडेट करें", lang)}
          />
        </ActionButtonsGroup>
      ),
    },
  ];

  return (
    <Container fluid={true} className="datatables">
      <Row>
        <Col sm="12">
          <Card>
            <CardBody>
              <div className="d-flex pb-2 justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <HeaderCard
                    title={getTranslation("Patient Weekly Progress / रोगी साप्ताहिक प्रगति", lang)}
                    className="p-0 mb-1"
                  />
                  <small className="text-muted">
                    {getTranslation(
                      "Track Cleanness, Sleep, Classes, Behavior & Physical Activity (daily or weekly updates)",
                      lang
                    )}
                  </small>
                </div>
                <div className="form-check">
                  <input
                    id="pwp_due_only"
                    type="checkbox"
                    className="form-check-input"
                    checked={dueOnly}
                    onChange={(e) => setDueOnly(e.target.checked)}
                  />
                  <label htmlFor="pwp_due_only" className="form-check-label fw-semibold" style={{ cursor: "pointer" }}>
                    {getTranslation("Due Only (7+ days) / केवल लंबित", lang)}
                  </label>
                </div>
              </div>

              <div className="row pb-3 pt-2 align-items-center">
                <div className="col-md-5 col-12 mb-2 mb-md-0">
                  <InputGroup>
                    <Input
                      className="form-control"
                      type="text"
                      placeholder={getTranslation("Search patient by name, GKS ID, phone...", lang)}
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                    />
                    <span className="input-group-text">
                      <i className="fa fa-search"></i>
                    </span>
                  </InputGroup>
                </div>
                <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                  <TableExportButtons
                    data={filteredRows}
                    columns={columns}
                    filename="Patient_Weekly_Progress"
                    title={getTranslation("Patient Weekly Progress", lang)}
                  />
                </div>
              </div>

              {loading ? (
                <div className="text-center py-4">
                  <Spinner color="primary" size="sm" className="me-2" />
                  {getTranslation("Loading weekly progress... / लोड हो रहा है...", lang)}
                </div>
              ) : (
                <DataTable
                  data={filteredRows}
                  columns={columns}
                  striped
                  center
                  highlightOnHover
                  pagination
                  persistTableHead
                  customStyles={customTableStyles}
                />
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Create / Update Weekly Progress Modal */}
      <CommonModal
        isOpen={formModalOpen}
        title={
          formState.progress_id
            ? getTranslation("Update Patient Weekly Progress / साप्ताहिक प्रगति अपडेट करें", lang)
            : getTranslation("Record Patient Weekly Progress / साप्ताहिक प्रगति दर्ज करें", lang)
        }
        toggler={() => setFormModalOpen(false)}
        maxWidth="700px"
      >
        <div className="p-3">
          {selectedPatient && (
            <div className="mb-3 p-2 px-3 rounded border bg-light d-flex justify-content-between flex-wrap gap-2">
              <span>
                <strong>{getTranslation("Patient:", lang)}</strong>{" "}
                {selectedPatient.name || selectedPatient.patient_name}
              </span>
              <Badge color="secondary">{selectedPatient.gks_id || "—"}</Badge>
            </div>
          )}

          <form onSubmit={handleSaveProgress}>
            <Row className="g-3 mb-3">
              <Col md="6">
                <FormGroup className="mb-0">
                  <Label className="fw-semibold">
                    {getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang)}
                  </Label>
                  <Input
                    type="date"
                    max={getTodayStr()}
                    value={formState.date_of_assessment}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setFormState((prev) => ({
                        ...prev,
                        date_of_assessment: nextDate,
                        // If user picks a different date, treat as a new entry (POST) so previous dates stay in history
                        progress_id: nextDate === prev.date_of_assessment ? prev.progress_id : null,
                      }));
                    }}
                    required
                  />
                </FormGroup>
              </Col>
              <Col md="6">
                <FormGroup className="mb-0">
                  <Label className="fw-semibold">
                    {getTranslation("Prepared By / द्वारा तैयार", lang)}
                  </Label>
                  <Input
                    type="text"
                    placeholder={getTranslation("Staff / Nurse Name", lang)}
                    value={formState.prepared_by}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, prepared_by: e.target.value }))
                    }
                  />
                </FormGroup>
              </Col>
            </Row>

            <div className="table-responsive mb-3">
              <table className="table table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>{getTranslation("Parameter / मानदंड", lang)}</th>
                    <th className="text-center" style={{ width: "35%" }}>
                      {getTranslation("Yes / No", lang)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {PROGRESS_FIELDS.map((field) => (
                    <tr key={field.key}>
                      <td className="fw-semibold">{getTranslation(field.label, lang)}</td>
                      <td className="text-center">
                        <div className="d-inline-flex gap-4 justify-content-center">
                          {["Yes", "No"].map((opt) => (
                            <label
                              key={opt}
                              className="d-inline-flex align-items-center mb-0"
                              style={{ cursor: "pointer" }}
                            >
                              <input
                                type="radio"
                                name={`pwp_${field.key}`}
                                value={opt}
                                checked={formState[field.key] === opt}
                                onChange={() =>
                                  setFormState((prev) => ({ ...prev, [field.key]: opt }))
                                }
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <FormGroup className="mb-3">
              <Label className="fw-semibold">{getTranslation("Remarks / टिप्पणी", lang)}</Label>
              <Input
                type="textarea"
                rows="2"
                placeholder={getTranslation("Optional remarks...", lang)}
                value={formState.remarks}
                onChange={(e) => setFormState((prev) => ({ ...prev, remarks: e.target.value }))}
              />
            </FormGroup>

            <div className="d-flex justify-content-end gap-2">
              <Button color="secondary" type="button" onClick={() => setFormModalOpen(false)}>
                {getTranslation("Cancel / रद्द करें", lang)}
              </Button>
              <Button color="primary" type="submit" disabled={saving}>
                {saving ? (
                  <Spinner size="sm" />
                ) : formState.progress_id ? (
                  getTranslation("Update Progress / प्रगति अपडेट करें", lang)
                ) : (
                  getTranslation("Save Progress / प्रगति सहेजें", lang)
                )}
              </Button>
            </div>
          </form>
        </div>
      </CommonModal>

      {/* View Patient Weekly Progress History Modal */}
      <CommonModal
        isOpen={viewModalOpen}
        title={getTranslation("Patient Weekly Progress History / साप्ताहिक प्रगति इतिहास", lang)}
        toggler={() => setViewModalOpen(false)}
        maxWidth="1120px"
      >
        {(() => {
          const todayStr = getTodayStr();
          const filteredHistoryRows = historyDateError
            ? []
            : historyRows.filter((rec) => {
                const recDate = String(rec.date_of_assessment || "").split("T")[0];
                if (recDate) {
                  if (historyDateFrom && recDate < historyDateFrom) return false;
                  if (historyDateTo && recDate > historyDateTo) return false;
                }
                const q = historySearch.toLowerCase().trim();
                if (q) {
                  const hay = [
                    formatDateShort(rec.date_of_assessment),
                    rec.date_of_assessment,
                    rec.cleanness,
                    rec.sleep,
                    rec.classes,
                    rec.behavior,
                    rec.physical_activity,
                    rec.remarks,
                    rec.prepared_by,
                  ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });

          const countYes = (key) =>
            filteredHistoryRows.filter(
              (rec) => String(rec[key] || "").toLowerCase() === "yes"
            ).length;

          const historySummaryItems = [
            { key: "cleanness", label: getTranslation("Cleanness", lang), count: countYes("cleanness") },
            { key: "sleep", label: getTranslation("Sleep", lang), count: countYes("sleep") },
            { key: "classes", label: getTranslation("Classes", lang), count: countYes("classes") },
            { key: "behavior", label: getTranslation("Behavior", lang), count: countYes("behavior") },
            { key: "physical_activity", label: getTranslation("Activity", lang), count: countYes("physical_activity") },
          ];

          const historyColumns = [
            {
              name: "#",
              width: "55px",
              center: true,
              cell: (row, idx) => filteredHistoryRows.length - idx,
            },
            {
              name: getTranslation("Date", lang),
              selector: (row) => String(row.date_of_assessment || "").split("T")[0],
              sortable: true,
              width: "120px",
              cell: (row) => (
                <span style={{ whiteSpace: "nowrap" }}>
                  {formatDateShort(row.date_of_assessment)}
                </span>
              ),
            },
            {
              name: getTranslation("Cleanness", lang),
              selector: (row) => row.cleanness || "",
              sortable: true,
              center: true,
              width: "105px",
              cell: (row) => renderYesNoBadge(row.cleanness),
            },
            {
              name: getTranslation("Sleep", lang),
              selector: (row) => row.sleep || "",
              sortable: true,
              center: true,
              width: "90px",
              cell: (row) => renderYesNoBadge(row.sleep),
            },
            {
              name: getTranslation("Classes", lang),
              selector: (row) => row.classes || "",
              sortable: true,
              center: true,
              width: "95px",
              cell: (row) => renderYesNoBadge(row.classes),
            },
            {
              name: getTranslation("Behavior", lang),
              selector: (row) => row.behavior || "",
              sortable: true,
              center: true,
              width: "95px",
              cell: (row) => renderYesNoBadge(row.behavior),
            },
            {
              name: getTranslation("Activity", lang),
              selector: (row) => row.physical_activity || "",
              sortable: true,
              center: true,
              width: "95px",
              cell: (row) => renderYesNoBadge(row.physical_activity),
            },
            {
              name: getTranslation("Remarks", lang),
              selector: (row) => row.remarks || "—",
              wrap: true,
              minWidth: "160px",
            },
            {
              name: getTranslation("Prepared By", lang),
              selector: (row) => row.prepared_by || "—",
              sortable: true,
              width: "125px",
              wrap: true,
            },
            {
              name: getTranslation("Action", lang),
              center: true,
              width: "110px",
              cell: (rec) => {
                const pid = rec.progress_id || rec.weekly_progress_id || rec.id;
                return (
                  <ActionButtonsGroup>
                    {pid && (
                      <TableActionButton
                        type="edit"
                        onClick={() => {
                          setViewModalOpen(false);
                          openProgressForm(viewPatient, rec);
                        }}
                        title={getTranslation("Edit / संपादित करें", lang)}
                      />
                    )}
                    {pid && (
                      <TableActionButton
                        type="delete"
                        onClick={() => handleDeleteProgress(pid)}
                        title={getTranslation("Delete / हटाएँ", lang)}
                      />
                    )}
                  </ActionButtonsGroup>
                );
              },
            },
          ];

          return (
            <div className="p-3">
              {viewPatient && (
                <div className="mb-3 p-2 px-3 rounded border bg-light d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span className="text-dark">
                    <strong className="text-dark">{viewPatient.name || viewPatient.patient_name}</strong>{" "}
                    <Badge color="secondary" className="ms-1">
                      {viewPatient.gks_id || "—"}
                    </Badge>
                  </span>
                  <Badge color="primary" className="px-2 py-1">
                    {filteredHistoryRows.length} {getTranslation("Update(s) Recorded / अपडेट दर्ज", lang)}
                  </Badge>
                </div>
              )}

              {/* Weekly / Monthly / Custom Date Filter Bar */}
              <div
                className="mb-3 p-3 rounded-3 border"
                style={{ backgroundColor: "#f8fafc", borderColor: "#e2e8f0" }}
              >
                <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
                  <div>
                    <div
                      className="text-muted text-uppercase fw-semibold mb-1"
                      style={{ fontSize: "11px", letterSpacing: "0.4px" }}
                    >
                      {getTranslation("Quick Period Filter / अवधि फ़िल्टर", lang)}
                    </div>
                    <div className="btn-group btn-group-sm" role="group">
                      {[
                        { key: "all", label: getTranslation("All / सभी", lang) },
                        { key: "weekly", label: getTranslation("Weekly (7 Days) / साप्ताहिक", lang) },
                        { key: "monthly", label: getTranslation("Monthly (30 Days) / मासिक", lang) },
                      ].map((tab) => {
                        const active = historyFilterMode === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            className="btn btn-sm fw-semibold"
                            onClick={() => applyHistoryPreset(tab.key)}
                            style={{
                              backgroundColor: active ? "#24695c" : "#ffffff",
                              color: active ? "#ffffff" : "#334155",
                              border: "1px solid #cbd5e1",
                              padding: "6px 12px",
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-end gap-2">
                    <div>
                      <label className="form-label mb-1 fw-semibold text-dark" style={{ fontSize: "11.5px" }}>
                        {getTranslation("From Date / प्रारंभ तिथि", lang)}
                      </label>
                      <Input
                        type="date"
                        bsSize="sm"
                        max={historyDateTo || todayStr}
                        value={historyDateFrom}
                        invalid={Boolean(historyDateError)}
                        onChange={(e) => handleHistoryDateChange("from", e.target.value)}
                        style={{ minWidth: "145px" }}
                      />
                    </div>
                    <div>
                      <label className="form-label mb-1 fw-semibold text-dark" style={{ fontSize: "11.5px" }}>
                        {getTranslation("To Date / अंतिम तिथि", lang)}
                      </label>
                      <Input
                        type="date"
                        bsSize="sm"
                        min={historyDateFrom || undefined}
                        max={todayStr}
                        value={historyDateTo}
                        invalid={Boolean(historyDateError)}
                        onChange={(e) => handleHistoryDateChange("to", e.target.value)}
                        style={{ minWidth: "145px" }}
                      />
                    </div>
                    {(historyFilterMode !== "all" || historyDateFrom || historyDateTo) && (
                      <Button
                        color="secondary"
                        outline
                        size="sm"
                        type="button"
                        onClick={() => applyHistoryPreset("all")}
                        style={{ height: "31px" }}
                      >
                        {getTranslation("Reset / रीसेट", lang)}
                      </Button>
                    )}
                  </div>
                </div>

                {historyDateError && (
                  <div className="mt-2 text-danger fw-semibold" style={{ fontSize: "12px" }}>
                    <i className="fa fa-exclamation-circle me-1"></i>
                    {historyDateError}
                  </div>
                )}
              </div>

              {/* Search + Export Toolbar */}
              <div className="row pb-3 align-items-center g-2">
                <div className="col-md-5 col-12">
                  <InputGroup size="sm">
                    <Input
                      type="text"
                      placeholder={getTranslation("Search date, remarks, prepared by...", lang)}
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                    />
                    <span className="input-group-text">
                      <i className="fa fa-search"></i>
                    </span>
                  </InputGroup>
                </div>
                <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                  <TableExportButtons
                    data={filteredHistoryRows}
                    columns={historyColumns}
                    filename={`Weekly_Progress_${viewPatient?.gks_id || "History"}`}
                    title={getTranslation("Patient Weekly Progress History", lang)}
                  />
                </div>
              </div>

              {historyLoading ? (
                <div className="text-center py-4">
                  <Spinner color="primary" size="sm" className="me-2" />
                  {getTranslation("Loading history...", lang)}
                </div>
              ) : filteredHistoryRows.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  {historyDateError
                    ? getTranslation("Please fix the date range to view records.", lang)
                    : historyRows.length === 0
                    ? getTranslation("No progress entries recorded yet. / अभी तक कोई प्रगति दर्ज नहीं की गई है।", lang)
                    : getTranslation("No progress entries found in the selected date range. / चयनित अवधि में कोई रिकॉर्ड नहीं मिला।", lang)}
                </div>
              ) : (
                <>
                  <DataTable
                    data={filteredHistoryRows}
                    columns={historyColumns}
                    striped
                    highlightOnHover
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 20, 50]}
                    persistTableHead
                    customStyles={customTableStyles}
                  />

                  {/* Total Yes Count Summary Bar */}
                  <div
                    className="mt-3 p-2 px-3 rounded-3 border d-flex flex-wrap align-items-center justify-content-between gap-2"
                    style={{ backgroundColor: "#f8fafc", borderColor: "#cbd5e1" }}
                  >
                    <span className="fw-bold text-dark" style={{ fontSize: "12.5px" }}>
                      {getTranslation("Total Yes Count / कुल हाँ गणना:", lang)}
                    </span>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      {historySummaryItems.map((item) => (
                        <div
                          key={item.key}
                          className="d-inline-flex align-items-center gap-2 px-2 py-1 rounded-2 bg-white border"
                          style={{ fontSize: "12px" }}
                        >
                          <span className="fw-semibold text-dark">{item.label}</span>
                          <span
                            className="badge"
                            style={{
                              backgroundColor: "#dcfce7",
                              color: "#166534",
                              border: "1px solid #86efac",
                              fontSize: "11.5px",
                              fontWeight: 700,
                            }}
                          >
                            Yes: {item.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="d-flex justify-content-end mt-3">
                <Button color="primary" size="sm" onClick={() => setViewModalOpen(false)}>
                  {getTranslation("Close / बंद करें", lang)}
                </Button>
              </div>
            </div>
          );
        })()}
      </CommonModal>
    </Container>
  );
};

export default PatientWeeklyProgressTab;
