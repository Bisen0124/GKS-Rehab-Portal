import React, { Fragment, useState, useEffect, useRef } from "react";
import {
  patientPersonalInformation,
} from "../../Constant";
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  Form,
  FormGroup,
  Label,
  
  InputGroup,
  Button,
  Table,
  Spinner,
} from "reactstrap";
import Input from "../Common/BilingualInput";
import { useBilingualCreate, useBilingualEdit, useBilingualView } from "../../CustomHook/useBilingualFormData";
import CommonModal from "../UiKits/Modals/common/modal";
import HeaderCard from "../Common/Component/HeaderCard";
import { ActionButtonsGroup, TableActionButton } from "../Common/Component/ActionButtons";
import DataTable from "react-data-table-component";
import Swal from "sweetalert2";

//Calculate age by DOB custom hook
import useCalculateAge from "../../CustomHook/useCalculateAge";

//Show patient/user common info like name, age and DOB by custom hook
import PatientCommonInfo from "../../CustomHook/PatientCommonInfo";

import { useBranch } from "../../contexts/BranchContext";
import { useLang } from "../../contexts/LangContext";
import { getTranslation } from "../../utils/translator";
import UserDetailsModal from "../Common/UserDetailsModal";
import TableExportButtons from "../Common/TableExportButtons";
import { filterPendingTopTableRows } from "../../utils/tableFilterHelper";
import { SaveDraftButton, DraftNoticeBanner } from "../Common/SaveDraftButton";
import { loadDraft, clearDraft, safeDate } from "../../utils/formDraftManager";
import ModalActionButtons from "../Common/ModalActionButtons";
import { validateCompulsoryFields, showApiErrorAlert } from "../../utils/formValidationHelper";
import html2pdf from "html2pdf.js";
import { printElementAsPdf, downloadElementAsPdf } from "../../utils/pdfPrintHelper";

const BASE_URL = "https://gks-yjdc.onrender.com";

const getTodayDate = () => new Date().toISOString().split("T")[0];

const getInitialFormData = () => ({
  date_of_form_filling: getTodayDate(),
  occupation: "",
  father_name: "",
  father_occupation: "",
  marital_status: "",
  religion: "",
  duration_of_interview: "",
  living_situation: "",
});

const initialFormData = getInitialFormData();

//Pull a scalar error message out of any backend response shape (message, error, errors[])
const extractErrorMessage = (result, response) => {
  if (!result) return `Request failed with status ${response?.status || "unknown"}`;
  if (result.message) return result.message;
  if (result.error) return result.error;
  if (Array.isArray(result.errors) && result.errors.length) {
    return result.errors
      .map((e) => (typeof e === "string" ? e : e.message || JSON.stringify(e)))
      .join(", ");
  }
  return `Request failed with status ${response?.status || "unknown"}`;
};

function PersonalDetails() {
  const { lang } = useLang();
  const { selectedBranch } = useBranch();
  const branchId =
    selectedBranch?.branch_id || selectedBranch?.id || selectedBranch || "";

  console.log("branchId =>", branchId);

  // ─── Modal states ────────────────────────────────────────────────────────────
  const [modal, setModal] = useState(false);         // Create / Edit modal
  const [viewModal, setViewModal] = useState(false); // View (read-only) modal
  const [viewUserDetailsModal, setViewUserDetailsModal] = useState(false);
  const [selectedViewUserId, setSelectedViewUserId] = useState(null);

  const handleViewUserDetails = (userId) => {
    setSelectedViewUserId(userId);
    setViewUserDetailsModal(true);
  };

  // ─── Loading states ───────────────────────────────────────────────────────────
  const [isLoading, setIsLoading] = useState(false);
  const [stillLoading, setstillLoading] = useState(true);
  const [viewLoading, setViewLoading] = useState(false);

  // ─── Selected user for PatientCommonInfo header ───────────────────────────────
  const [selectedUser, setSelectedUser] = useState(null);
  const dob = selectedUser?.dob;
  const patientCalAge = useCalculateAge(dob);

  // ─── View-modal data ──────────────────────────────────────────────────────────
  const [viewData, setViewData] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const pdfRef = useRef();

  const handlePrint = () => printElementAsPdf(pdfRef.current);

  const handleDownloadPDF = () => {
    const element = pdfRef.current;
    if (!element) return;
    setIsDownloading(true);
    const opt = {
      margin: [10, 10, 10, 10],
      filename: `Personal_Details_${selectedUser?.name || "Patient"}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };
    downloadElementAsPdf(element, opt?.filename || 'report.pdf')
      .then(() => setIsDownloading(false))
      .catch((err) => {
        console.error("PDF download error:", err);
        setIsDownloading(false);
      });
  };

  // ─── Create / Edit form state ─────────────────────────────────────────────────
  const [formData, setFormData] = useState(initialFormData);

  useBilingualEdit(modal, formData, setFormData, lang, "pd_form");
  useBilingualView(viewModal, viewData, setViewData, lang, "pd_view");
  const [isEditMode, setIsEditMode] = useState(false);
  const [personalDetailsId, setPersonalDetailsId] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  // ─── Table 1 – Registered Patient List ───────────────────────────────────────
  const [searchText, setSearchText] = useState("");
  const [filteredData, setFilteredData] = useState([]);
  const [data, setData] = useState([]);

  const handleSearchChange = (e) => {
    const value = e.target.value.toLowerCase();
    setSearchText(value);
    setFilteredData(data.filter((item) => item.name.toLowerCase().includes(value)));
  };

  // ─── Table 2 – All PD Entries List ───────────────────────────────────────────
  const [pdListSearchText, setPdListSearchText] = useState("");
  const [allPDEntries, setAllPDEntries] = useState([]);
  const [pdFilterData, setPdFilterData] = useState([]);

  const handlePDListSearchChange = (e) => {
    const value = e.target.value.toLowerCase();
    setPdListSearchText(value);
    const filtered = allPDEntries.filter((item) =>
      item.name?.toLowerCase().includes(value) ||
      item.gks_id?.toLowerCase().includes(value) ||
      item.personal_details_id?.toString().includes(value) ||
      item.user_id?.toString().includes(value)
    );
    setPdFilterData(filtered);
  };

  // ─── Common auth headers ──────────────────────────────────────────────────────
  const getAuthHeaders = () => {
    const token = localStorage.getItem("Authorization");
    if (!branchId) {
      console.warn("PersonalDetails: no branchId resolved from selectedBranch =>", selectedBranch);
    }
    return {
      "Content-Type": "application/json",
      Authorization: `${token}`,
      "x-target-branch": branchId,
    };
  };

  // ─── Fetch Table 1 (registered users) ────────────────────────────────────────
  const fetchUsers = () => {
    if (!branchId) return;
    const token = localStorage.getItem("Authorization");

    fetch(`${BASE_URL}/api/users?branch_id=${branchId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${token}`,
      },
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch user details");
        return response.json();
      })
      .then((res) => {
        const users = res.data || [];
        const formatted = users.map((user) => {
          const admitDate = user.recent_admit_date ? new Date(user.recent_admit_date) : null;
          const CBTDate = user.recent_cbt_date ? new Date(user.recent_cbt_date) : null;

          let isCBTCompleted = false;
          let userStatus = (
            <p className="badge bg-warning text-dark p-2">
              {getTranslation("Pending/लंबित", lang)}
            </p>
          );

          if (admitDate && CBTDate && admitDate > CBTDate) {
            isCBTCompleted = true;
            userStatus = (
              <p className="badge bg-success p-2">
                {getTranslation("Completed/पुरा होना।", lang)}
              </p>
            );
          }

          return {
            id: user.user_id,
            gks_id: user.gks_id || "N/A",
            name: user.name,
            status: userStatus,
            isCBTCompleted,
            dischargeStatus: user.discharge_status,
            dischargeStatusText: user.discharge_status_text,
            isReadmission: user.is_readmission,
            recent_cbt_id: user.recent_cbt_id,
          };
        });

        setTimeout(() => {
          setData(formatted);
          setFilteredData(formatted);
          setstillLoading(false);
        }, 1000);
      })
      .catch((error) => {
        console.error("Error fetching PD user data:", error);
        setstillLoading(true);
      });
  };

  // ─── Fetch Table 2 (all PD entries) ──────────────────────────────────────────
  const fetchAllPDEntries = () => {
    if (!branchId) return;
    const token = localStorage.getItem("Authorization");

    fetch(`${BASE_URL}/api/personal-details/all-entries?branch_id=${branchId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${token}`,
        "x-target-branch": branchId,
      },
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch PD entries");
        return response.json();
      })
      .then((res) => {
        const entries = res.data || [];

        const formatted = entries.map((item) => ({
          personal_details_id: item.personal_details_id,
          user_id: item.user?.user_id || item.user_id,
          name: item.user?.name || item.name || "N/A",
          gks_id: item.user?.gks_id || item.gks_id || "N/A",
          phone: item.user?.phone || item.phone || "N/A",
          email: item.user?.email || item.email || "N/A",
          status: item.status || "Completed",
          date_of_form_filling: item.date_of_form_filling || "",
          occupation: item.occupation || "",
          occupation_others: item.occupation_others || "",
          father_name: item.father_name || "",
          father_occupation: item.father_occupation || "",
          father_occupation_others: item.father_occupation_others || "",
          marital_status: item.marital_status || "",
          religion: item.religion || "",
          duration_of_interview: item.duration_of_interview || "",
          living_situation: item.living_situation || "",
          living_situation_others: item.living_situation_others || "",
        }));

        setAllPDEntries(formatted);
        setPdFilterData(formatted);
      })
      .catch((error) => {
        console.error("Error fetching PD entries:", error);
      });
  };

  useEffect(() => {
    fetchUsers();
    fetchAllPDEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  // ─── Table 1 columns (Registered Patient List) ───────────────────────────────
  const tableColumns = [
    {
      name: `${getTranslation("GKS ID/GKS आईडी", lang)}`,
      selector: (row) => row.gks_id,
      sortable: true,
      center: true,
    },
    {
      name: `${getTranslation("Patient name/रोगी का नाम", lang)}`,
      selector: (row) => row.name,
      sortable: true,
      cell: (row) => (
        <span
          style={{
            color: row.disabled ? "#999" : "#000",
            fontStyle: row.disabled ? "italic" : "normal",
          }}
        >
          {row.name} {row.disabled && "(disabled)"}
        </span>
      ),
    },
    {
      name: `${getTranslation("Action/क्रिया", lang)}`,
      center: true,
      cell: (row) => {
        if (row.dischargeStatus === 1) {
          return (
            <span
              className="badge bg-light text-secondary border px-2 py-1"
              style={{ fontSize: "11.5px", fontWeight: 500 }}
            >
              {getTranslation("Previous step is pending / पिछला चरण लंबित है", lang)}
            </span>
          );
        }

        return (
          <ActionButtonsGroup>
            <TableActionButton
              type="view"
              onClick={() => handleViewUserDetails(row.id)}
              title={getTranslation("View/देखना", lang)}
            />

            {row.dischargeStatus === 0 && row.isReadmission === 1 && (
              <TableActionButton
                type="edit"
                title={getTranslation(
                  "Readmission CBT Form/पुनः प्रवेश सीबीटी फॉर्म",
                  lang
                )}
              />
            )}

            {row.dischargeStatus === 0 && row.isReadmission === 0 && (
              <TableActionButton
                type="create"
                onClick={() => createPDHandler(row.id)}
                title={getTranslation(
                  "Create Personal Data Form/व्यक्तिगत डेटा फ़ॉर्म बनाएँ",
                  lang
                )}
              />
            )}
          </ActionButtonsGroup>
        );
      },
    },
  ];

  // ─── Table 2 columns (All PD Entries List) ───────────────────────────────────
  const tablePDPatientListColumns = [
    {
      name: "PD ID/व्यक्तिगत विवरण आईडी",
      selector: (row) => row.personal_details_id,
      sortable: true,
      center: true,
    },
    {
      name: `${getTranslation("GKS ID/GKS आईडी", lang)}`,
      selector: (row) => row.gks_id,
      sortable: true,
      center: true,
    },
    {
      name: `${getTranslation("Patient name/रोगी का नाम", lang)}`,
      selector: (row) => row.name,
      sortable: true,
      cell: (row) => (
        <span
          style={{
            color: row.disabled ? "#999" : "#000",
            fontStyle: row.disabled ? "italic" : "normal",
          }}
        >
          {row.name} {row.disabled && "(disabled)"}
        </span>
      ),
    },
    {
      name: `${getTranslation("Status/स्थिति", lang)}`,
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => (
        <span style={{ color: row.disabled ? "#999" : "#000" }}>
          <p className="badge bg-success p-2">PD {row.status}</p>
        </span>
      ),
    },
    {
      name: `${getTranslation("Action/क्रिया", lang)}`,
      center: true,
      cell: (row) => (
        <ActionButtonsGroup>
          <TableActionButton
            type="view"
            onClick={() => viewPDToggle(row.user_id)}
            title={getTranslation("View/देखना", lang)}
          />
          <TableActionButton
            type="edit"
            onClick={() => editPDHandler(row.user_id)}
            title={getTranslation("Edit/संपादन करना", lang)}
          />
          <TableActionButton
            type="delete"
            onClick={() => deletePDHandler(row.user_id)}
            title={getTranslation(
              "Delete Personal Data Form/व्यक्तिगत डेटा फ़ॉर्म हटाएँ",
              lang
            )}
          />
        </ActionButtonsGroup>
      ),
    },
  ];

  // ─── View PD Toggle ───────────────────────────────────────────────────────────
  const viewPDToggle = async (userId) => {
    if (!userId) return;
    setViewModal(true);
    setViewLoading(true);
    setViewData(null);

    try {
      const response = await fetch(
        `${BASE_URL}/api/personal-details/latest-assessment/${userId}?branch_id=${branchId}`,
        { method: "GET", headers: getAuthHeaders() }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch Personal Details");
      }
      setViewData(result.data || null);
    } catch (error) {
      console.error("View fetch error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Error/त्रुटि", lang),
        text: error.message,
      });
      setViewModal(false);
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewModal(false);
    setViewData(null);
  };

  // ─── Reset form ───────────────────────────────────────────────────────────────
  const resetForm = () => {
    setFormData(getInitialFormData());
    setIsEditMode(false);
    setPersonalDetailsId(null);
  };

  // ─── Fetch user common info (for form header) ─────────────────────────────────
  const fetchUserCommonInfo = async (userId) => {
    const token = localStorage.getItem("Authorization");
    const branch_id = selectedBranch;
    try {
      const response = await fetch(
        `${BASE_URL}/api/users/${userId}?branch_id=${branch_id}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error("User fetch failed");
      if (result.success && result.data && result.data.length > 0) {
        setSelectedUser(result.data[0]);
      } else {
        console.error("No user found in response");
      }
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };

  const [draftTimestamp, setDraftTimestamp] = useState(null);

  // ─── CREATE flow ──────────────────────────────────────────────────────────────
  const createPDHandler = async (userId = null) => {
    resetForm();
    setCurrentUserId(userId);
    setModal(true);
    if (userId) {
      const saved = loadDraft("personal_details", userId);
      if (saved && saved.data) {
        setFormData(saved.data);
        setDraftTimestamp(saved.savedAt);
      } else {
        setFormData(getInitialFormData());
        setDraftTimestamp(null);
      }
      await fetchUserCommonInfo(userId);
    }
  };

  // ─── EDIT flow ────────────────────────────────────────────────────────────────
  const editPDHandler = async (userId) => {
    setModal(true);
    setIsEditMode(true);
    setCurrentUserId(userId);
    await fetchUserCommonInfo(userId);

    try {
      const response = await fetch(
        `${BASE_URL}/api/personal-details/latest-assessment/${userId}?branch_id=${branchId}`,
        { method: "GET", headers: getAuthHeaders() }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch latest Personal Details assessment");
      }

      const record = result.data || {};
      setPersonalDetailsId(record.personal_details_id);
      setFormData({
        date_of_form_filling: record.date_of_form_filling
          ? record.date_of_form_filling.split("T")[0]
          : getTodayDate(),
        occupation: combineDropdownWithOtherFromApi(
          record.occupation,
          record.occupation_others
        ),
        father_name: record.father_name || "",
        father_occupation: combineDropdownWithOtherFromApi(
          record.father_occupation,
          record.father_occupation_others
        ),
        marital_status: record.marital_status || "",
        religion: record.religion || "",
        duration_of_interview: record.duration_of_interview || "",
        living_situation: combineDropdownWithOtherFromApi(
          record.living_situation,
          record.living_situation_others
        ),
      });
    } catch (error) {
      console.error("Edit fetch error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Error/त्रुटि", lang),
        text:
          error.message ||
          getTranslation(
            "Unable to load Personal Details form/व्यक्तिगत डेटा फ़ॉर्म लोड नहीं हो सका",
            lang
          ),
      });
      closeAllModal();
    }
  };

  // ─── Dropdown + "Other" description helpers (matching Gen Family) ───────────
  const OCCUPATION_PRESETS = [
    "Business",
    "Student",
    "Family Business",
    "Farming",
    "NA",
  ];

  const LIVING_SITUATION_PRESETS = ["Single", "With Family", "Joint Family"];

  const parseDropdownWithOther = (rawVal, presets) => {
    const str = String(rawVal || "");
    const trimmed = str.trim();
    if (!trimmed) return { selectVal: "", otherText: "" };
    if (presets.includes(trimmed)) {
      return { selectVal: trimmed, otherText: "" };
    }
    if (/^Other(s)?\s*:/i.test(str)) {
      return {
        selectVal: "Other",
        otherText: str.replace(/^Other(s)?\s*:\s?/i, ""),
      };
    }
    if (/^Other(s)?$/i.test(trimmed)) {
      return { selectVal: "Other", otherText: "" };
    }
    return { selectVal: "Other", otherText: str };
  };

  const formatDropdownWithOther = (selectVal, otherText) => {
    if (selectVal !== "Other") return selectVal || "";
    const raw = String(otherText || "");
    return raw ? `Other: ${raw}` : "Other";
  };

  const combineDropdownWithOtherFromApi = (mainVal, othersVal) => {
    const main = String(mainVal || "").trim();
    const oth = String(othersVal || "").trim();
    if (/^Other(s)?$/i.test(main) && oth) {
      return `Other: ${oth}`;
    }
    return main;
  };

  const splitDropdownWithOtherForApi = (rawVal, presets, mainKey, othersKey) => {
    const { selectVal, otherText } = parseDropdownWithOther(rawVal, presets);
    if (selectVal === "Other") {
      const cleanOther = String(otherText || "").trim();
      return {
        [mainKey]: "Others",
        [othersKey]: cleanOther || null,
      };
    }
    return {
      [mainKey]: selectVal || "",
      [othersKey]: null,
    };
  };

  // ─── Generic controlled-input handler ────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ─── CREATE / UPDATE submit ───────────────────────────────────────────────────
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const compulsoryFieldDefinitions = [
      {
        label: getTranslation("Date of Form Filling / फॉर्म भरने की तिथि", lang),
        value: formData.date_of_form_filling,
      },
      {
        label: getTranslation("Occupation / व्यवसाय", lang),
        value: formData.occupation,
      },
      {
        label: getTranslation("Marital Status / वैवाहिक स्थिति", lang),
        value: formData.marital_status,
      },
      {
        label: getTranslation("Father's Name / पिता का नाम", lang),
        value: formData.father_name,
      },
      {
        label: getTranslation("Living Situation / रहने की स्थिति", lang),
        value: formData.living_situation,
      },
    ];

    if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
      return;
    }

    setIsLoading(true);
    try {
      const isUpdate = isEditMode && personalDetailsId;
      const url = isUpdate
        ? `${BASE_URL}/api/personal-details/update-assessment/${personalDetailsId}?branch_id=${branchId}`
        : `${BASE_URL}/api/personal-details/create-assessment?branch_id=${branchId}`;

      const structuredFields = {
        ...formData,
        ...splitDropdownWithOtherForApi(
          formData.occupation,
          OCCUPATION_PRESETS,
          "occupation",
          "occupation_others"
        ),
        ...splitDropdownWithOtherForApi(
          formData.father_occupation,
          OCCUPATION_PRESETS,
          "father_occupation",
          "father_occupation_others"
        ),
        ...splitDropdownWithOtherForApi(
          formData.living_situation,
          LIVING_SITUATION_PRESETS,
          "living_situation",
          "living_situation_others"
        ),
      };

      const payload = isUpdate
        ? { branch_id: branchId, ...structuredFields }
        : { user_id: currentUserId, branch_id: branchId, ...structuredFields };

      const response = await fetch(url, {
        method: isUpdate ? "PUT" : "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      console.log("Status:", response.status);
      console.log("Payload Sent:", payload);
      console.log("Response:", result);

      if (!response.ok) {
        showApiErrorAlert(result, lang, getTranslation("Failed to save personal details / व्यक्तिगत विवरण सहेजने में विफल", lang));
        return;
      }

      Swal.fire({
        icon: "success",
        title: getTranslation("Success/सफलता", lang),
        text: isUpdate
          ? getTranslation(
              "Personal Details updated successfully/व्यक्तिगत विवरण सफलतापूर्वक अद्यतन किया गया",
              lang
            )
          : getTranslation(
              "Personal Details created successfully/व्यक्तिगत विवरण सफलतापूर्वक बनाया गया",
              lang
            ),
        timer: 1800,
        showConfirmButton: false,
      });

      if (!isEditMode && currentUserId) {
        clearDraft("personal_details", currentUserId);
        setDraftTimestamp(null);
      }

      closeAllModal();
      fetchUsers();
      fetchAllPDEntries();
    } catch (error) {
      console.error("Submit error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Error/त्रुटि", lang),
        text: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ─── DELETE flow ──────────────────────────────────────────────────────────────
  const deletePDHandler = async (userId) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: getTranslation("Are you sure?/क्या आप सुनिश्चित हैं?", lang),
      text: getTranslation(
        "This will delete the Personal Details form for this patient./यह इस रोगी के व्यक्तिगत विवरण फ़ॉर्म को हटा देगा।",
        lang
      ),
      showCancelButton: true,
      confirmButtonText: getTranslation("Yes, delete it/हाँ, हटाएँ", lang),
      cancelButtonText: getTranslation("Cancel/रद्द करें", lang),
      confirmButtonColor: "#d33",
    });

    if (!confirm.isConfirmed) return;

    try {
      const lookupResponse = await fetch(
        `${BASE_URL}/api/personal-details/latest-assessment/${userId}?branch_id=${branchId}`,
        { method: "GET", headers: getAuthHeaders() }
      );
      const lookupResult = await lookupResponse.json();
      if (!lookupResponse.ok || !lookupResult.success || !lookupResult.data) {
        throw new Error(
          lookupResult.message || "No Personal Details assessment found to delete"
        );
      }

      const idToDelete = lookupResult.data.personal_details_id;

      const deleteResponse = await fetch(
        `${BASE_URL}/api/personal-details/delete-assessment/${idToDelete}?branch_id=${branchId}`,
        { method: "DELETE", headers: getAuthHeaders() }
      );
      const deleteResult = await deleteResponse.json();
      if (!deleteResponse.ok || !deleteResult.success) {
        throw new Error(
          deleteResult.message || "Failed to delete Personal Details assessment"
        );
      }

      Swal.fire({
        icon: "success",
        title: getTranslation("Deleted/हटाया गया", lang),
        text: getTranslation(
          "Personal Details form deleted successfully/व्यक्तिगत विवरण फ़ॉर्म सफलतापूर्वक हटाया गया",
          lang
        ),
        timer: 1800,
        showConfirmButton: false,
      });

      fetchUsers();
      fetchAllPDEntries();
    } catch (error) {
      console.error("Delete error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Error/त्रुटि", lang),
        text: error.message,
      });
    }
  };

  // ─── Close create/edit modal ──────────────────────────────────────────────────
  const closeAllModal = () => {
    setModal(false);
    setSelectedUser(null);
    setCurrentUserId(null);
    resetForm();
  };

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <Fragment>

      {/* ── Table 1: Registered Patient List ─────────────────────────────────── */}
      <Container fluid={true} className="datatables">
        <Row>
          <Col sm="12">
            <CardBody>
              <Card>
                <CardBody>
                  <div className="d-flex pb-2 justify-content-between">
                    <HeaderCard
                      title={getTranslation(
                        "Registered Patient List/पंजीकृत रोगी सूची",
                        lang
                      )}
                      className="p-0"
                    />
                  </div>
                  <div className="row pb-3 align-items-center">
                    <div className="col-md-5 col-12 mb-2 mb-md-0">
                      <InputGroup>
                        <Input
                          className="form-control"
                          type="text"
                          placeholder={getTranslation(
                            "Search......./खोज.......",
                            lang
                          )}
                          value={searchText}
                          onChange={handleSearchChange}
                        />
                        <span className="input-group-text">
                          <i className="fa fa-search" />
                        </span>
                      </InputGroup>
                    </div>
                    <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                      <TableExportButtons
                        data={filterPendingTopTableRows(filteredData, allPDEntries)}
                        columns={tableColumns}
                        filename="Personal_Details_Registration_List"
                        title={getTranslation("Personal Details Registration List / व्यक्तिगत विवरण पंजीकरण सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation(
                        "Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",
                        lang
                      )}
                    </div>
                  ) : (
                    <DataTable
                      data={filterPendingTopTableRows(filteredData, allPDEntries)}
                      columns={tableColumns}
                      striped
                      center
                      highlightOnHover
                      pagination
                      persistTableHead
                      conditionalRowStyles={[
                        {
                          when: (row) => row.disabled,
                          style: {
                            backgroundColor: "#f5f5f5",
                            color: "#999",
                            pointerEvents: "none",
                          },
                        },
                      ]}
                    />
                  )}
                </CardBody>
              </Card>

              {/* ── Table 2: All PD Entries List ──────────────────────────────── */}
              <Card>
                <CardBody>
                  <div className="d-flex pb-2 justify-content-between">
                    <HeaderCard
                      title={getTranslation(
                        "All Patient Personal Details (PD) List/सभी रोगी व्यक्तिगत विवरण (पीडी) सूची",
                        lang
                      )}
                      className="p-0"
                    />
                  </div>
                  <div className="row pb-3 align-items-center">
                    <div className="col-md-5 col-12 mb-2 mb-md-0">
                      <InputGroup>
                        <Input
                          className="form-control"
                          type="text"
                          placeholder={getTranslation(
                            "Search......./खोज.......",
                            lang
                          )}
                          value={pdListSearchText}
                          onChange={handlePDListSearchChange}
                        />
                        <span className="input-group-text">
                          <i className="fa fa-search" />
                        </span>
                      </InputGroup>
                    </div>
                    <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                      <TableExportButtons
                        data={pdFilterData}
                        columns={tablePDPatientListColumns}
                        filename="All_Personal_Details_List"
                        title={getTranslation("All Patient Personal Details (PD) List / सभी रोगी व्यक्तिगत विवरण (पीडी) सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation(
                        "Data is fetching from server. Please wait.../सर्वर से डेटा लिया जा रहा है। कृपया इंतज़ार करें...",
                        lang
                      )}
                    </div>
                  ) : (
                    <DataTable
                      data={pdFilterData}
                      columns={tablePDPatientListColumns}
                      striped
                      center
                      highlightOnHover
                      pagination
                      persistTableHead
                      conditionalRowStyles={[
                        {
                          when: (row) => row.disabled,
                          style: {
                            backgroundColor: "#f5f5f5",
                            color: "#999",
                            pointerEvents: "none",
                          },
                        },
                      ]}
                    />
                  )}
                </CardBody>
              </Card>
            </CardBody>
          </Col>
        </Row>
      </Container>

      {/* ── Create / Edit PD Form Modal ────────────────────────────────────────── */}
      <CommonModal
        isOpen={modal}
        title={
          isEditMode
            ? getTranslation(
                "Edit Personal Information/व्यक्तिगत जानकारी संपादित करें",
                lang
              )
            : getTranslation(patientPersonalInformation, lang)
        }
        toggler={closeAllModal}
        maxWidth="1200px"
      >
        <div className="cbt__wrapper">
          {!isEditMode && (
            <DraftNoticeBanner
              draftTimestamp={draftTimestamp}
              formKey="personal_details"
              targetId={currentUserId}
              onDiscard={() => {
                resetForm();
                setDraftTimestamp(null);
              }}
            />
          )}
          <Form className="theme-form" noValidate onSubmit={handleFormSubmit}>
            <PatientCommonInfo
              selectedUser={selectedUser}
              labels={{
                name: getTranslation("Patient name/प्रयासक का नाम :", lang),
                sex: getTranslation("Gender/प्रयासक का लिंग :", lang),
                age: getTranslation("Age/प्रयासक का उम्र :", lang),
                date_of_admission: getTranslation(
                  "Date of Admission/प्रवेश की तिथि :",
                  lang
                ),
                ageValue: patientCalAge,
              }}
            />

            <div className="row">
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation(
                      "Date of Form Filling / फॉर्म भरने की तिथि",
                      lang
                    )}
                  </Label>
                  <Input
                    type="date"
                    name="date_of_form_filling"
                    value={formData.date_of_form_filling}
                    onChange={handleInputChange}
                  />
                </FormGroup>
              </div>
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Marital Status / वैवाहिक स्थिति", lang)}
                  </Label>
                  <Input
                    type="select"
                    name="marital_status"
                    value={formData.marital_status}
                    onChange={handleInputChange}
                  >
                    <option value="">
                      {getTranslation("Select/चुनें", lang)}
                    </option>
                    <option value="Single">
                      {getTranslation("Single/अविवाहित", lang)}
                    </option>
                    <option value="Married">
                      {getTranslation("Married/विवाहित", lang)}
                    </option>
                    <option value="Divorced">
                      {getTranslation("Divorced/तलाकशुदा", lang)}
                    </option>
                    <option value="Widowed">
                      {getTranslation("Widowed/विधवा/विधुर", lang)}
                    </option>
                    <option value="Separated">
                      {getTranslation("Separated/अलग हुआ", lang)}
                    </option>
                  </Input>
                </FormGroup>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Occupation / व्यवसाय", lang)}
                  </Label>
                  {(() => {
                    const { selectVal, otherText } = parseDropdownWithOther(
                      formData.occupation,
                      OCCUPATION_PRESETS
                    );
                    return (
                      <>
                        <Input
                          type="select"
                          name="occupation"
                          value={selectVal}
                          onChange={(e) => {
                            const nextSelect = e.target.value;
                            const nextVal = formatDropdownWithOther(
                              nextSelect,
                              nextSelect === "Other" ? otherText : ""
                            );
                            setFormData((prev) => ({
                              ...prev,
                              occupation: nextVal,
                            }));
                          }}
                        >
                          <option value="">
                            {getTranslation("Select / चुनें", lang)}
                          </option>
                          <option value="Business">
                            {getTranslation("Business / व्यापार", lang)}
                          </option>
                          <option value="Student">
                            {getTranslation("Student / विद्यार्थी", lang)}
                          </option>
                          <option value="Family Business">
                            {getTranslation(
                              "Family Business / पारिवारिक व्यवसाय",
                              lang
                            )}
                          </option>
                          <option value="Farming">
                            {getTranslation("Farming / खेती", lang)}
                          </option>
                          <option value="NA">
                            {getTranslation("NA / लागू नहीं", lang)}
                          </option>
                          <option value="Other">
                            {getTranslation("Other / अन्य", lang)}
                          </option>
                        </Input>
                        {selectVal === "Other" && (
                          <Input
                            type="textarea"
                            rows="2"
                            className="form-control mt-2"
                            name="occupation_other"
                            placeholder={getTranslation(
                              "Describe occupation... / व्यवसाय का विवरण लिखें...",
                              lang
                            )}
                            value={otherText}
                            onChange={(e) => {
                              const nextVal = formatDropdownWithOther(
                                "Other",
                                e.target.value
                              );
                              setFormData((prev) => ({
                                ...prev,
                                occupation: nextVal,
                              }));
                            }}
                          />
                        )}
                      </>
                    );
                  })()}
                </FormGroup>
              </div>
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Father's Occupation / पिता का पेशा", lang)}
                  </Label>
                  {(() => {
                    const { selectVal, otherText } = parseDropdownWithOther(
                      formData.father_occupation,
                      OCCUPATION_PRESETS
                    );
                    return (
                      <>
                        <Input
                          type="select"
                          name="father_occupation"
                          value={selectVal}
                          onChange={(e) => {
                            const nextSelect = e.target.value;
                            const nextVal = formatDropdownWithOther(
                              nextSelect,
                              nextSelect === "Other" ? otherText : ""
                            );
                            setFormData((prev) => ({
                              ...prev,
                              father_occupation: nextVal,
                            }));
                          }}
                        >
                          <option value="">
                            {getTranslation("Select / चुनें", lang)}
                          </option>
                          <option value="Business">
                            {getTranslation("Business / व्यापार", lang)}
                          </option>
                          <option value="Student">
                            {getTranslation("Student / विद्यार्थी", lang)}
                          </option>
                          <option value="Family Business">
                            {getTranslation(
                              "Family Business / पारिवारिक व्यवसाय",
                              lang
                            )}
                          </option>
                          <option value="Farming">
                            {getTranslation("Farming / खेती", lang)}
                          </option>
                          <option value="NA">
                            {getTranslation("NA / लागू नहीं", lang)}
                          </option>
                          <option value="Other">
                            {getTranslation("Other / अन्य", lang)}
                          </option>
                        </Input>
                        {selectVal === "Other" && (
                          <Input
                            type="textarea"
                            rows="2"
                            className="form-control mt-2"
                            name="father_occupation_other"
                            placeholder={getTranslation(
                              "Describe father's occupation... / पिता के पेशे का विवरण लिखें...",
                              lang
                            )}
                            value={otherText}
                            onChange={(e) => {
                              const nextVal = formatDropdownWithOther(
                                "Other",
                                e.target.value
                              );
                              setFormData((prev) => ({
                                ...prev,
                                father_occupation: nextVal,
                              }));
                            }}
                          />
                        )}
                      </>
                    );
                  })()}
                </FormGroup>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Father's Name / पिता का नाम", lang)}
                  </Label>
                  <Input
                    type="text"
                    name="father_name"
                    value={formData.father_name}
                    onChange={handleInputChange}
                  />
                </FormGroup>
              </div>
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Religion / धर्म", lang)}
                  </Label>
                  <Input
                    type="text"
                    name="religion"
                    value={formData.religion}
                    onChange={handleInputChange}
                  />
                </FormGroup>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6">
                <FormGroup className="form-group">
                  <Label>
                    {getTranslation("Living Situation / रहने की स्थिति", lang)}
                  </Label>
                  {(() => {
                    const { selectVal, otherText } = parseDropdownWithOther(
                      formData.living_situation,
                      LIVING_SITUATION_PRESETS
                    );
                    return (
                      <>
                        <Input
                          type="select"
                          name="living_situation"
                          value={selectVal}
                          onChange={(e) => {
                            const nextSelect = e.target.value;
                            const nextVal = formatDropdownWithOther(
                              nextSelect,
                              nextSelect === "Other" ? otherText : ""
                            );
                            setFormData((prev) => ({
                              ...prev,
                              living_situation: nextVal,
                            }));
                          }}
                        >
                          <option value="">
                            {getTranslation("Select / चुनें", lang)}
                          </option>
                          <option value="Single">
                            {getTranslation("Single / अकेला", lang)}
                          </option>
                          <option value="With Family">
                            {getTranslation("With Family / परिवार के साथ", lang)}
                          </option>
                          <option value="Joint Family">
                            {getTranslation(
                              "Joint Family / संयुक्त परिवार",
                              lang
                            )}
                          </option>
                          <option value="Other">
                            {getTranslation("Other / अन्य", lang)}
                          </option>
                        </Input>
                        {selectVal === "Other" && (
                          <Input
                            type="textarea"
                            rows="2"
                            className="form-control mt-2"
                            name="living_situation_other"
                            placeholder={getTranslation(
                              "Describe living situation... / रहने की स्थिति का विवरण लिखें...",
                              lang
                            )}
                            value={otherText}
                            onChange={(e) => {
                              const nextVal = formatDropdownWithOther(
                                "Other",
                                e.target.value
                              );
                              setFormData((prev) => ({
                                ...prev,
                                living_situation: nextVal,
                              }));
                            }}
                          />
                        )}
                      </>
                    );
                  })()}
                </FormGroup>
              </div>
            </div>

            <div className="d-flex align-items-center gap-3 mt-4 mb-3 px-3 flex-wrap">
              {!isEditMode && (
                <SaveDraftButton
                  formKey="personal_details"
                  targetId={currentUserId}
                  formData={formData}
                  onDraftSaved={() => setDraftTimestamp(Date.now())}
                  style={{ height: "38px", padding: "6px 16px" }}
                />
              )}

              <Button color="primary" type="submit" disabled={isLoading}>
                {isLoading ? (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                ) : isEditMode ? (
                  getTranslation(
                    "Update Personal Data Form/व्यक्तिगत डेटा फ़ॉर्म अद्यतन करें",
                    lang
                  )
                ) : (
                  getTranslation(
                    "Create Personal Data Form/व्यक्तिगत डेटा फ़ॉर्म बनाएँ",
                    lang
                  )
                )}
              </Button>
            </div>
          </Form>
        </div>
      </CommonModal>

      {/* ── View PD Modal (read-only) ──────────────────────────────────────────── */}
      <CommonModal
        isOpen={viewModal}
        title={getTranslation(
          "View Personal Details / व्यक्तिगत विवरण देखें",
          lang
        )}
        toggler={closeViewModal}
        maxWidth="900px"
      >
        <Col sm="12">
          <div className="table-responsive p-4">
            <div ref={pdfRef} id="personal-details-pdf" className="p-3">
              <h4
                style={{
                  textAlign: "center",
                  textDecoration: "underline",
                  padding: "10px 0 20px 0",
                }}
              >
                {getTranslation(
                  "Personal Details Form / व्यक्तिगत विवरण फ़ॉर्म",
                  lang
                )}
              </h4>

              <Table size="sm" className="table-bordered">
                <tbody style={{ fontSize: "14px" }}>
                  {viewLoading ? (
                    <tr>
                      <td colSpan="2" className="text-center py-4">
                        <Spinner className="spinner-border" />
                      </td>
                    </tr>
                  ) : viewData ? (
                    <>
                      {[
                        {
                          label: getTranslation(
                            "Date of Form Filling / फॉर्म भरने की तिथि",
                            lang
                          ),
                          value: viewData.date_of_form_filling
                            ? new Date(
                                viewData.date_of_form_filling
                              ).toLocaleDateString("en-IN")
                            : "—",
                        },
                        {
                          label: getTranslation("Occupation / व्यवसाय", lang),
                          value:
                            combineDropdownWithOtherFromApi(
                              viewData.occupation,
                              viewData.occupation_others
                            ) || "—",
                        },
                        {
                          label: getTranslation(
                            "Marital Status / वैवाहिक स्थिति",
                            lang
                          ),
                          value: viewData.marital_status || "—",
                        },
                        {
                          label: getTranslation(
                            "Father's Name / पिता का नाम",
                            lang
                          ),
                          value: viewData.father_name || "—",
                        },
                        {
                          label: getTranslation(
                            "Father's Occupation / पिता का पेशा",
                            lang
                          ),
                          value:
                            combineDropdownWithOtherFromApi(
                              viewData.father_occupation,
                              viewData.father_occupation_others
                            ) || "—",
                        },
                        {
                          label: getTranslation("Religion / धर्म", lang),
                          value: viewData.religion || "—",
                        },
                        {
                          label: getTranslation(
                            "Living Situation / रहने की स्थिति",
                            lang
                          ),
                          value:
                            combineDropdownWithOtherFromApi(
                              viewData.living_situation,
                              viewData.living_situation_others
                            ) || "—",
                        },
                      ].map((item, i) => (
                        <tr key={i}>
                          <td className="fw-semibold p-3" style={{ width: "40%" }}>
                            {item.label}
                          </td>
                          <td className="p-3">{item.value}</td>
                        </tr>
                      ))}
                    </>
                  ) : (
                    <tr>
                      <td colSpan="2" className="text-center py-4">
                        {getTranslation(
                          "No data available / कोई डेटा मौजूद नहीं",
                          lang
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          </div>

          <ModalActionButtons
            onClose={closeViewModal}
            onPrint={handlePrint}
            onDownload={handleDownloadPDF}
            isDownloading={isDownloading}
            downloadText={getTranslation("Download PDF / डाउनलोड करें", lang)}
          />
        </Col>
      </CommonModal>

      {/* View user details modal */}
      <UserDetailsModal
        isOpen={viewUserDetailsModal}
        userId={selectedViewUserId}
        toggler={() => setViewUserDetailsModal(false)}
      />
    </Fragment>
  );
}

export default PersonalDetails;