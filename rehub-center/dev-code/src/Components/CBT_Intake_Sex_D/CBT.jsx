import React, { Fragment, useState, useEffect, useRef} from "react";
import {
  DatePickers,
  SelectDateWithTime,
  CustomDateFormat,
  TodayButton,
  DisableDaysOfWeek,
  SpecificDateRange,
  MinDate,
  MaxDate,
  DateRange,
  InlineVersion,
  DisableDatepicker,
  SelectTimeOnly,
  Default,
  patientFirstAssessment,
  dateOfAdmission,
  dateOfAssessment,
  patientName,
  patientSex,
  patientAge,
  dependentTo,
  substanceUsePattern,
  last30DaysQuantity,
  tableNumber,
  genralPhysicalExamination,
  Observation,
  anyMedicalHistory,
  anyBloodTransfusionHistory,
  mentionIfAny,
  tableNumber2,
  complicationDetails,
  yes,
  no,
  ulcers,
  respiratoryProblem,
  jaundice,
  Haematemesis,
  mentionIfAny2,
  tableNumber3,
  neurological,
  yes1,
  male,
  female,
  other,
  no1,
  otherAbdominalComplaints,
  cardiovascular,
  seizure,
  epilepsy,
  delirium,
  shaking,
  memory,
  neuropathy,
  blackout,
  consent,
  name,
  relationship,
  signature,
  anyOtherFindings,
  prepared,
  CognitiveTitle,
  Questions,
  MaximumScore,
  PatientScore,
  Cognitivequestions,
  CognitivequestionsTotal,
  Spaceforwork,
  Remarks,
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
  
  Table,
  Button,
  InputGroup,
  Spinner,
} from "reactstrap";
import Input from "../Common/BilingualInput";
import { useBilingualCreate, useBilingualEdit, useBilingualView } from "../../CustomHook/useBilingualFormData";
import { H5 } from "../../AbstractElements";
import DatePicker from "react-datepicker";
import CommonModal from "../UiKits/Modals/common/modal";
import HeaderCard from "../Common/Component/HeaderCard";
import { ActionButtonsGroup, TableActionButton } from "../Common/Component/ActionButtons";
import DataTable from "react-data-table-component";
import Swal from "sweetalert2"; // ✅ Make sure this is imported at the top

import { Data } from "../UiKits/Spinners/SpinnerData";
import { toast } from "react-toastify";


//Calculate age by DOB custom hook
import useCalculateAge from "../../CustomHook/useCalculateAge";

//Show pateint/user common info like name, age and DOB by custom hook
import PatientCommonInfo from "../../CustomHook/PatientCommonInfo";

//editPFA download PDF library
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import html2pdf from "html2pdf.js";

import { useBranch } from "../../contexts/BranchContext";
import PatientViewHeader from "../Common/PatientViewHeader";

import Translated from "../Translated";
import { useLang } from "../../contexts/LangContext";
import { getTranslation } from "../../utils/translator";

import TableExportButtons from "../Common/TableExportButtons";
import { filterPendingTopTableRows } from "../../utils/tableFilterHelper";
import { confirmAndSoftDelete, filterSoftDeletedRows, getCompletedRowKey } from "../../utils/softDeleteHelper";
import { SaveDraftButton, DraftNoticeBanner } from "../Common/SaveDraftButton";
import { loadDraft, clearDraft, safeDate } from "../../utils/formDraftManager";
import ModalActionButtons from "../Common/ModalActionButtons";
import UserDetailsModal from "../Common/UserDetailsModal";
import { validateCompulsoryFields, showApiErrorAlert } from "../../utils/formValidationHelper";
import VoiceTextarea from "../VoiceTextarea/VoiceTextarea";
import { printElementAsPdf, downloadElementAsPdf } from "../../utils/pdfPrintHelper";

function CBT() {

   const { lang } = useLang(); // get current language from context

  //Branches selections
  const {selectedBranch}=useBranch();
  const [viewUserDetailsModal, setViewUserDetailsModal] = useState(false);
  const [selectedViewUserId, setSelectedViewUserId] = useState(null);

  const handleViewUserDetails = (userId) => {
    setSelectedViewUserId(userId);
    setViewUserDetailsModal(true);
  };

  const pdfRef = useRef();
   //spinner extract from other file
    const selectedSpinner = Data.find(
      (item) => item.spinnerClass === "loader-37"
    );


    //PDf view download pdf code handler
        const [pfaDownload, setpfaDownload] = useState(false);
        const handleDownloadPDF = () => {
          const element = pdfRef.current;
          setpfaDownload(true);
      
          // Add a temporary class to scale fonts if needed
          element.classList.add("pdf-scale");
      
          const patientName = viewCBTData?.name || viewCBTData?.patient_name || "Patient";
          const gksId = viewCBTData?.gks_id || viewCBTData?.custom_code || viewCBTData?.uid || viewCBTData?.user_id || "";
          const safeName = String(patientName).trim().replace(/\s+/g, "_");
          const safeId = String(gksId).trim().replace(/\s+/g, "_");

          const opt = {
            margin: [10, 10, 10, 10], // top, left, bottom, right
            filename: `patient_${safeName}_${safeId || "cbt_report"}.pdf`,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              scrollY: 0,
            },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          };
      
          downloadElementAsPdf(element, opt?.filename || 'report.pdf')
            .then(() => {
              toast.success("Download complete!");
              element.classList.remove("pdf-scale");
      
              setTimeout(() => {
                setpfaDownload(false);
              }, 2000);
            });
        };


  //Modal
  const [modal, setModal] = useState(false);
  //Loading spinner
  const [isLoading, setIsLoading] = useState(false);

  //This React hook calculates a user's age based on their date of birth (dob) and returns the age on PFA form by create.
  const [selectedUser, setSelectedUser] = useState(null); // User data
  const dob = selectedUser?.dob;
  const patientCalAge = useCalculateAge(dob);
  console.log("DOB", patientCalAge);

  {/*First Table Registered Patient List Start */ }

  //Search filter on register datalist
  const [searchText, setSearchText] = useState("");
  const [filteredData, setFilteredData] = useState([]);
  //This search filter for above table where we are listing all register user list from user API
  const handleSearchChange = (e) => {
    const value = e.target.value.toLowerCase();
    setSearchText(value);

    const filtered = data.filter((item) =>
      item.name.toLowerCase().includes(value)
    );

    setFilteredData(filtered);
  };

  //Registered Patient data
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [data, setData] = useState([]);
  const [stillLoading, setstillLoading] = useState(true);
  useEffect(() => {
    if (!selectedBranch) return; // avoid empty branch fetch
    const token = localStorage.getItem("Authorization");

    fetch(`https://gks-yjdc.onrender.com/api/users?branch_id=${selectedBranch}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${token}`,
      },
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch FDA user details");
        return response.json();
      })
      .then((res) => {
        const users = res.data || [];

        const formatted = users.map((user) => {
          const admitDate = user.recent_admit_date
            ? new Date(user.recent_admit_date)
            : null;
          const CBTDate = user.recent_cbt_date
            ? new Date(user.recent_cbt_date)
            : null;

            let isCBTCompleted = false;

          let userStatus = <p className="badge bg-warning text-dark p-2">{getTranslation("Pending/लंबित",lang)}</p>;

          if (admitDate && CBTDate && admitDate > CBTDate) {
            isCBTCompleted = true;
            userStatus = <p className="badge bg-success p-2">{getTranslation("Completed/पुरा होना।",lang)}</p>;
          }

          // const dischargeStatusText = user.discharge_status_text || "Unknown";

          return {
            id: user.user_id,
            gks_id: user.gks_id || "N/A",
            name: user.name,
            status: userStatus,
            isCBTCompleted,
            dischargeStatus: user.discharge_status,
            dischargeStatusText: user.discharge_status_text,
            isReadmission: user.is_readmission,
            // recent_sda_id: user.recent_sda_id,
            recent_cbt_id: user.recent_cbt_id
          };
        });

        setTimeout(() => {
          setData(formatted);
          setFilteredData(formatted);
          setstillLoading(false);
        }, 1000); // You can reduce this to 1s
      })
      .catch((error) => {
        console.error("Error fetching PFA user data:", error);
        setstillLoading(true);
      });
  }, [selectedBranch, refreshTrigger]);


  //Getting registred patient data into table row 
  const tableColumns = [
    { name: `${getTranslation('GKS ID/GKS आईडी' , lang)}`, selector: (row) => row.gks_id, sortable: true, center: true },
    {
     name: `${getTranslation('Patient name/रोगी का नाम' , lang)}`,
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
      name: `${getTranslation('Action/क्रिया' , lang)}`,
      center: true,
      cell: (row) => {
        // Hide all actions if discharged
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

            {/* Show Edit only if not discharged and readmission */}
            {row.dischargeStatus === 0 && row.isReadmission === 1 && (
              <TableActionButton
                type="edit"
                onClick={() => handleCBTPreFill(row.recent_cbt_id)}
                title={getTranslation("Readmission CBT Form/पुनः प्रवेश सीबीटी फॉर्म", lang)}
              />
            )}

            {row.dischargeStatus === 0 && row.isReadmission === 0 && (
              <TableActionButton
                type="create"
                onClick={() => createCBTHandler(row.id)}
                title={getTranslation("Create CBT/सीबीटी बनाएं", lang)}
              />
            )}
          </ActionButtonsGroup>
        );
      },
    }



  ];
  {/*First Table Registered Patient List end */ }


  {/*Second Table Registered Patient List Start */ }

  //Search filter on register datalist
  const [searchTextSecondTbl, setsearchTextSecondTbl] = useState(
    () => new URLSearchParams(window.location.search).get("search") || ""
  );
  const [filteredSecondTblData, setFilteredSecondTblData] = useState([]);
  //This search filter for above table where we are listing all register user list from user API
  const handleSearchSecondTbl = (e) => {
    setsearchTextSecondTbl(e.target.value);
  };

  //Registered Patient data list in taable format
  const [dataSecondTbl, setDataSecondTbl] = useState([]);

  useEffect(() => {
    const q = (searchTextSecondTbl || "").toLowerCase().trim();
    if (!q) {
      setFilteredSecondTblData(dataSecondTbl);
      return;
    }
    const filteredsecondTbl = dataSecondTbl.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.gks_id?.toLowerCase().includes(q) ||
        item.phone?.toString().includes(q)
    );
    setFilteredSecondTblData(filteredsecondTbl);
  }, [dataSecondTbl, searchTextSecondTbl]);
  useEffect(() => {
    const token = localStorage.getItem("Authorization");

    if (!selectedBranch) return; // avoid empty branch fetch

    fetch(`https://gks-yjdc.onrender.com/api/cbt/all-cbt-entries?branch_id=${selectedBranch}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${token}`,
      },
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch CBT entries");
        return response.json();
      })
      .then((res) => {
        const entries = Array.isArray(res?.entries)
          ? res.entries
          : Array.isArray(res?.data)
          ? res.data
          : [];

        console.log("CBT Response =>", res);

        const formatted = entries
          .map((entry) => {
            const isCompleted =
              Boolean(entry.cbt_id) ||
              String(entry.status || "").toLowerCase() === "completed";

            const userStatus = isCompleted ? (
              <p className="badge bg-success p-2 mb-0">
                {getTranslation("Completed/पूर्ण", lang)}
              </p>
            ) : (
              <p className="badge bg-warning text-dark p-2 mb-0">
                {getTranslation("Pending/लंबित", lang)}
              </p>
            );

            const dischargeStatusVal =
              entry.entry?.discharge_status ?? entry.discharge_status ?? 0;
            const dischargeStatusText =
              dischargeStatusVal === 1 ? "Discharged" : "Not Discharged";

            return {
              id: entry.user?.user_id || entry.user_id || "N/A",
              gks_id: entry.user?.gks_id || entry.gks_id || "N/A",
              name: entry.user?.name || entry.name || entry.patient_name || "N/A",
              status: userStatus,
              dischargeStatus: dischargeStatusVal,
              dischargeStatusText: dischargeStatusText,
              isReadmission: false,
              recent_sda_id: entry.cbt_id || "N/A",
              ward: entry.entry?.ward_name || entry.ward_name || "N/A",
              phone: entry.user?.phone || entry.phone || "N/A",
              email: entry.user?.email || entry.email || "N/A",
              cbt_id: entry?.cbt_id || "N/A",
            };
          })
          .sort((a, b) => (Number(b.cbt_id) || 0) - (Number(a.cbt_id) || 0));

        setDataSecondTbl(formatted);
        setFilteredSecondTblData(formatted);
        setstillLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching CBT entries:", error);
        setstillLoading(false);
      });
  }, [selectedBranch, refreshTrigger]);


  //Getting registred patient data into table row 
  const tableColumnsSecoundTbl = [
    { name: getTranslation("Cognitive Behavioral Test ID / संज्ञानात्मक व्यवहार परीक्षण ID", lang), selector: (row) => row.cbt_id, sortable: true, center: true },
    { name: `${getTranslation('GKS ID/GKS आईडी' , lang)}`, selector: (row) => row.gks_id, sortable: true, center: true },
    {
      name: `${getTranslation('Patient name/रोगी का नाम' , lang)}`,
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

    {  name: `${getTranslation('Email/ईमेल' , lang)}`, selector: (row) => row.email, sortable: true, center: true },
    { name: `${getTranslation('Patient Phone/मरीज़ का फ़ोन' , lang)}`, selector: (row) => row.phone, sortable: true, center: true },

    {
      name: `${getTranslation('Status/स्थिति' , lang)}`,
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => (
        <span style={{ color: row.disabled ? "#999" : "#000" }}>
          {row.status}
        </span>
      ),
    },
    {
        name: `${getTranslation('Action/क्रिया' , lang)}`,
        center: true,
        cell: (row) => (
          <ActionButtonsGroup>
            <TableActionButton
              type="view"
              onClick={() => ViewCBTindividualData(row.cbt_id)}
              title={getTranslation("View/देखना", lang)}
            />
            <TableActionButton
              type="edit"
              onClick={() => handleEditCBTIndividualData(row.cbt_id)}
              title={getTranslation("Edit/संपादन करना", lang)}
            />
            <TableActionButton
              type="delete"
              onClick={() =>
                confirmAndSoftDelete({
                  moduleKey: "cbt",
                  branchId: selectedBranch,
                  row,
                  deleteUrl: `https://gks-yjdc.onrender.com/api/cbt/delete-assessment/${row.cbt_id}?branch_id=${selectedBranch}`,
                  lang,
                  onDeleted: (key) => {
                    setDataSecondTbl((prev) => prev.filter((r) => getCompletedRowKey(r) !== key));
                    setFilteredSecondTblData((prev) => prev.filter((r) => getCompletedRowKey(r) !== key));
                  },
                })
              }
              title={getTranslation("Delete / हटाएँ", lang)}
            />
          </ActionButtonsGroup>
        ),
      },

  ];

  {/*Second Table Registered Patient List End */ }






  //Date of Assessment State
  const [startDateOfAssessment, setstartDateOfAssessment] = useState(
    new Date()
  );
  const handleChangeAssessment = (date) => {
    setstartDateOfAssessment(date);
    console.log("Date of Assessment", date);
  };

  //Questions
  const [patientScores, setPatientScores] = useState({});
  // Handle score change (allows 0 and clearing the input)
  const handleScoreChange = (id, maxScore, value) => {
    if (value === "") {
      setPatientScores((prev) => ({ ...prev, [id]: "" }));
      return;
    }
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) return;
    const score = Math.min(Math.max(parsed, 0), maxScore);
    setPatientScores((prev) => ({ ...prev, [id]: score }));
  };


  // Calculate total score
  const totalScore = Cognitivequestions.reduce(
    (sum, q) => sum + (Number(patientScores[q.id]) || 0),
    0
  );

  // CBT Test Interpretation breakdown (matches FDA Severity Scale Breakdown design)
  const CBT_INTERPRETATION_ROWS = [
    {
      min: 0,
      max: 10,
      range: "Below 10 / 10 से कम",
      interpretation: "Impaired / क्षीण",
      textColor: "#b91c1c",
      bgColor: "#fee2e2",
    },
    {
      min: 11,
      max: 24,
      range: "11 to 24 / 11 से 24",
      interpretation: "Normal / सामान्य",
      textColor: "#b45309",
      bgColor: "#fef3c7",
    },
    {
      min: 25,
      max: 30,
      range: "25 to 30 / 25 से 30",
      interpretation: "Intact / पूर्णतः स्वस्थ",
      textColor: "#15803d",
      bgColor: "#dcfce7",
    },
  ];

  const getCbtInterpretationMatch = (score) => {
    const n = Math.max(0, Math.min(30, Number(score) || 0));
    return (
      CBT_INTERPRETATION_ROWS.find((row) => n >= row.min && n <= row.max) ||
      CBT_INTERPRETATION_ROWS[0]
    );
  };

  const renderCbtInterpretationSection = (score) => {
    const numericScore = Math.max(0, Math.min(30, Number(score) || 0));
    const matched = getCbtInterpretationMatch(numericScore);
    return (
      <div
        className="mt-3 mb-2 p-3 rounded-3 border bg-white"
        style={{ pageBreakInside: "avoid", breakInside: "avoid" }}
      >
        <div className="row g-3 align-items-end mb-3">
          <div className="col-md-4 col-sm-6">
            <Label className="fw-semibold text-dark mb-1" style={{ fontSize: "13px" }}>
              {getTranslation("Total Score / कुल स्कोर", lang)}
            </Label>
            <Input
              type="text"
              readOnly
              value={`${numericScore} / 30`}
              className="form-control fw-bold text-center"
              style={{
                backgroundColor: matched.bgColor,
                color: matched.textColor,
                borderColor: matched.textColor,
              }}
            />
          </div>
          <div className="col-md-8 col-sm-6">
            <Label className="fw-semibold text-dark mb-1" style={{ fontSize: "13px" }}>
              {getTranslation("Test Interpretation / परीक्षण व्याख्या", lang)}
            </Label>
            <Input
              type="text"
              readOnly
              value={getTranslation(matched.interpretation, lang)}
              className="form-control fw-semibold"
              style={{
                backgroundColor: matched.bgColor,
                color: matched.textColor,
                borderColor: matched.textColor,
              }}
            />
          </div>
        </div>

        <div className="table-responsive">
          <Table bordered size="sm" className="mb-0" style={{ fontSize: "12.5px" }}>
            <thead>
              <tr>
                <th
                  colSpan="2"
                  className="text-center fw-bold py-2"
                  style={{ backgroundColor: "#fef08a", color: "#1e293b" }}
                >
                  {getTranslation("Test Interpretation / परीक्षण व्याख्या", lang)}
                </th>
              </tr>
              <tr style={{ backgroundColor: "#f1f5f9" }}>
                <th style={{ width: "40%" }}>{getTranslation("Score / स्कोर", lang)}</th>
                <th style={{ width: "60%" }}>{getTranslation("Interpretation / व्याख्या", lang)}</th>
              </tr>
            </thead>
            <tbody>
              {CBT_INTERPRETATION_ROWS.map((row) => {
                const isActive = numericScore >= row.min && numericScore <= row.max;
                return (
                  <tr
                    key={row.range}
                    style={
                      isActive
                        ? {
                            backgroundColor: row.bgColor,
                            color: row.textColor,
                            fontWeight: 700,
                          }
                        : undefined
                    }
                  >
                    <td>{getTranslation(row.range, lang)}</td>
                    <td>{getTranslation(row.interpretation, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      </div>
    );
  };


  //Create CBT form handler
  const [draftTimestamp, setDraftTimestamp] = useState(null);
  const [currentCBTUserId, setCurrentCBTUserId] = useState(null);

  const createCBTHandler = async (userId = null) => {
    console.log("CBT =>", userId);
    setModal(true);
    const targetId = userId || currentCBTUserId;
    if (userId) setCurrentCBTUserId(userId);

    if (targetId) {
      const saved = loadDraft("cbt", targetId);
      if (saved && saved.data) {
        if (saved.data.patientScores) setPatientScores(saved.data.patientScores);
        if (saved.data.spaceForWork !== undefined) setSpaceForWork(saved.data.spaceForWork);
        if (saved.data.remarks !== undefined) setRemarks(saved.data.remarks);
        if (saved.data.preparedBy !== undefined) setPreparedBy(saved.data.preparedBy);
        if (saved.data.startDateOfAssessment) setstartDateOfAssessment(new Date(saved.data.startDateOfAssessment));
        setDraftTimestamp(saved.savedAt);
      } else {
        setPatientScores({});
        setSpaceForWork("");
        setRemarks("");
        setPreparedBy("");
        setDraftTimestamp(null);
      }

      const token = localStorage.getItem("Authorization");
      try {
        const branch_id = selectedBranch; // make sure `selectedBranch` 
        const response = await fetch(`https://gks-yjdc.onrender.com/api/users/${targetId}?branch_id=${branch_id}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
        });
        const result = await response.json();
        console.log("API Response:", result);
        if (!response.ok) throw new Error("User fetch failed");
        // ✅ Pick the first user object from response
        if (result.success && result.data && result.data.length > 0) {
          setSelectedUser(result.data[0]);
        }
        else {
          console.error("No user found in response");
        }
      } catch (error) {
        console.error("Fetch error:", error);
      }
    }
  }


  //Close all modal handler
  const closePFAModal = () => {
    setModal(false);
    setCBTpreefillModal(false);
    setCBTDataModal(false);
    setCBTindividuallUpdateDataModal(false);
  };


  const [spaceForWork, setSpaceForWork] = useState("");
  const [remarks, setRemarks] = useState("");
  const [preparedBy, setPreparedBy] = useState("");


  const handleSubmitCBT = async (e) => {
    e.preventDefault();

    const compulsoryFieldDefinitions = [
      {
        label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
        value: startDateOfAssessment,
      },
      {
        label: getTranslation("Prepared By / द्वारा तैयार", lang),
        value: preparedBy,
      },
    ];

    if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
      return;
    }

    setIsLoading(true);

    const resolvedCBTUserId =
      (Array.isArray(selectedUser)
        ? selectedUser[0]?.user_id || selectedUser[0]?.id
        : selectedUser?.user_id || selectedUser?.id) || currentCBTUserId;

    const payload = {
      user_id: resolvedCBTUserId ? Number(resolvedCBTUserId) : undefined, // From PatientCommonInfo
      date_of_assessment: startDateOfAssessment
        ? startDateOfAssessment.toISOString().split("T")[0]
        : "",

      orientation_score: patientScores[1] || 0,
      word_recall_score: patientScores[2] || 0,
      months_backwards_score: patientScores[3] || 0,
      serial_3_score: patientScores[4] || 0,
      serial_7_score: patientScores[5] || 0,
      backward_counting_score: patientScores[6] || 0,
      dinner_question_score: patientScores[7] || 0,
      breakfast_question_score: patientScores[8] || 0,
      independence_day_score: patientScores[9] || 0,
      object_naming_score: patientScores[10] || 0,
      written_instruction_score: patientScores[11] || 0,
      prime_minister_score: patientScores[12] || 0,
      chief_minister_score: patientScores[13] || 0,

      space_for_work: spaceForWork,
      remarks: remarks,
      prepared_by: preparedBy,
    };

    console.log("CBT Payload =>", payload);

    //Create CBT POST API

    try {
      const branch_id = selectedBranch;
      const token = localStorage.getItem("Authorization");
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/cbt/create-assessment?branch_id=${branch_id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();
      if (!response.ok) {
        setIsLoading(false);
        showApiErrorAlert(
          result,
          lang,
          getTranslation("Error submitting CBT!/सीबीटी सबमिट करने में त्रुटि!", lang)
        );
        return;
      }

      const userTargetId = selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentCBTUserId;
      clearDraft("cbt", userTargetId);
      setDraftTimestamp(null);
      setRefreshTrigger((prev) => prev + 1);

      Swal.fire({
        icon: "success",
        title: getTranslation("CBT Assessment Success!/सीबीटी मूल्यांकन सफल!",lang),
        text: getTranslation("CBT Assessment submitted successfully/CBT मूल्यांकन सफलतापूर्वक सबमिट किया गया",lang),
      }).then(() => {
        // This runs after the user clicks "OK"
        setModal(false);
      });
      console.log("CBT Success:", result);
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
        text: error?.message || getTranslation("Error submitting CBT!/सीबीटी सबमिट करने में त्रुटि!", lang),
      });
    } finally {
      setIsLoading(false);
    }
  };


  //CBT form pree fill by click on pencil icon handler
  const [CBTpreefillData, setCBTpreefillData] = useState(null);
  const [CBTpreefillModal, setCBTpreefillModal]=useState(false);
  const handleCBTPreFill = async (recentCBTid)=>{
    setCBTpreefillModal(true);
    if (typeof recentCBTid === "object" && recentCBTid !== null) {
      recentCBTid = recentCBTid.recent_cbt_id;
  }

  if (!recentCBTid) {
      console.error("Invalid recentCBTid provided");
      return;
  }

  console.log("recentCBTid =>", recentCBTid);

  const token = localStorage.getItem("Authorization");
  
          try {
            const branch_id = selectedBranch; // make sure `selectedBranch` 
              const response = await fetch(
                  `https://gks-yjdc.onrender.com/api/cbt/assessment/${recentCBTid}?branch_id=${branch_id}`,
                  {
                      method: "GET",
                      headers: {
                          "Content-Type": "application/json",
                          Authorization: `${token}`,
                      },
                  }
              );
  
              const data = await response.json();
  
              if (!response.ok) {
                  console.error("User fetch error:", data);
                  return;
              }
  
              const latestAssessment = data.assessment || data;
  
              console.log("CBT => ", latestAssessment);
  
              if (!latestAssessment) {
                  console.warn("No assessment found for this CBT ID.");
                  return;
              }
  
              setCBTpreefillData({
                user_id: latestAssessment.user_id,
                date_of_assessment: new Date(), // Always default readmission to current date
                substance_details: latestAssessment.substance_details?.map((item) => ({
                  substance_id: item.substance_id,
                  substance_name: item.substance_name,
                  ever_used: item.ever_used,
                  duration: item.duration,
                  current_use: item.current_use,
                  current_use_pattern: item.current_use_pattern,
                  usual_dose: item.usual_dose,
                  remarks: item.remarks,
                })) || [],
                consent: latestAssessment.consent,
                signature: latestAssessment.signature,
              
                // New fields added from CBT assessment response
                cbt_id: latestAssessment.cbt_id,
                branch_id: latestAssessment.branch_id,
                entry_id: latestAssessment.entry_id,
                visit_no: latestAssessment.visit_no,
                orientation_score: latestAssessment.orientation_score,
                word_recall_score: latestAssessment.word_recall_score,
                months_backwards_score: latestAssessment.months_backwards_score,
                serial_3_score: latestAssessment.serial_3_score,
                serial_7_score: latestAssessment.serial_7_score,
                backward_counting_score: latestAssessment.backward_counting_score,
                dinner_question_score: latestAssessment.dinner_question_score,
                breakfast_question_score: latestAssessment.breakfast_question_score,
                independence_day_score: latestAssessment.independence_day_score,
                object_naming_score: latestAssessment.object_naming_score,
                written_instruction_score: latestAssessment.written_instruction_score,
                prime_minister_score: latestAssessment.prime_minister_score,
                chief_minister_score: latestAssessment.chief_minister_score,
                total_score: latestAssessment.total_score,
                space_for_work: latestAssessment.space_for_work,
                remarks: latestAssessment.remarks,
                prepared_by: latestAssessment.prepared_by,
                status: latestAssessment.status,
              });

              console.log("CBTpreefillData =>" ,CBTpreefillData);
              console.log("Date Of Assssment =>" ,CBTpreefillData.date_of_assessment);

          } catch (error) {
              console.error("Fetch error:", error);
          }
  }


  //CBT readmission form hanlder
  const handleReadmissionCBT = async (e) => {
    e.preventDefault();
    setIsLoading(true);
  
    const payload = {
      user_id: CBTpreefillData.user_id,
      date_of_assessment: CBTpreefillData.date_of_assessment
        ? new Date(CBTpreefillData.date_of_assessment).toISOString().split("T")[0]
        : "",
  
      orientation_score: CBTpreefillData.orientation_score || 0,
      word_recall_score: CBTpreefillData.word_recall_score || 0,
      months_backwards_score: CBTpreefillData.months_backwards_score || 0,
      serial_3_score: CBTpreefillData.serial_3_score || 0,
      serial_7_score: CBTpreefillData.serial_7_score || 0,
      backward_counting_score: CBTpreefillData.backward_counting_score || 0,
      dinner_question_score: CBTpreefillData.dinner_question_score || 0,
      breakfast_question_score: CBTpreefillData.breakfast_question_score || 0,
      independence_day_score: CBTpreefillData.independence_day_score || 0,
      object_naming_score: CBTpreefillData.object_naming_score || 0,
      written_instruction_score: CBTpreefillData.written_instruction_score || 0,
      prime_minister_score: CBTpreefillData.prime_minister_score || 0,
      chief_minister_score: CBTpreefillData.chief_minister_score || 0,
  
      total_score: CBTpreefillData.total_score || 0,
      space_for_work: CBTpreefillData.space_for_work || "",
      remarks: CBTpreefillData.remarks || "",
      prepared_by: CBTpreefillData.prepared_by || "",
    };
  
    console.log("CBT Payload =>", payload);
  //Readmission CBT API
    try {
      const branch_id = selectedBranch;
      const token = localStorage.getItem("Authorization");
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/cbt/create-assessment?branch_id=${branch_id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
          body: JSON.stringify(payload),
        }
      );
  
      const result = await response.json();

      console.log("readmission cbt result", result);

      if (!response.ok) {
        showApiErrorAlert(
          result,
          lang,
          getTranslation("Error submitting CBT!/सीबीटी सबमिट करने में त्रुटि!", lang)
        );
        return;
      }

      Swal.fire({
        icon: "success",
        title: getTranslation("CBT Readmission Assessment Success!/सीबीटी पुनः प्रवेश मूल्यांकन सफल!",lang),
        text: getTranslation("CBT Readmission Assessment Created successfully/CBT पुनः प्रवेश मूल्यांकन सफलतापूर्वक बनाया गया",lang),
      }).then(() => {
        setRefreshTrigger((prev) => prev + 1);
        setCBTpreefillModal(false); // Close the modal
      });
    } catch (error) {
      console.error("Fetch error:", error);
      Swal.fire({
        icon: "error",
        title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
        text: error?.message || getTranslation("Error submitting CBT!/सीबीटी सबमिट करने में त्रुटि!", lang),
      });
    } finally {
      setIsLoading(false);
    }
  };
  


  //🔧 Convert DD/MM/YYYY to Date Object:
  const parseDateString = (dateStr) => {
    if (!dateStr) return null;

    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
};


// View cbt individual form data hanlder
const [viewCBTDataModal,setCBTDataModal]=useState(false);
const [viewCBTData,setCBTData]=useState(null);
const ViewCBTindividualData = async (CBTID) =>{
  setCBTDataModal(true);
  if (typeof CBTID === "object" && CBTID !== null) {
    CBTID = CBTID.cbt_id;
  }

  console.log("CBTID =>" , CBTID);

  if (!CBTID) {
    console.error("Invalid CBTID provided to toggle");
    return;
  }
  const token = localStorage.getItem("Authorization");
  try {
    const branch_id = selectedBranch; // make sure `selectedBranch` 
    const response = await fetch(
        `https://gks-yjdc.onrender.com/api/cbt/assessment/${CBTID}?branch_id=${branch_id}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `${token}`,
            },
        }
    );

    const data = await response.json();

    if (!response.ok) {
        console.error("Fetch error:", data);
        return;
    }

    const ViewCBTDataEntry = data.assessment || null;

    if (!ViewCBTDataEntry) {
        console.warn("No CBT View assessment data found.");
        return;
    }

    setCBTData(ViewCBTDataEntry); // ✅ Correct
    console.log("CBT Data Fetched:", ViewCBTDataEntry.name); // ✅ Log the correct data
    console.log("CBT Data Fetched:", ViewCBTDataEntry.relative_name); // ✅ Log the correct data
     
} catch (error) {
    console.error("Fetch error:", error);
} finally {
    setIsLoading(false);
}
}


// Edit cbt individual form data handler
const [CBTindividuallUpdateData, setCBTindividuallUpdateData] = useState(null);
const [CBTindividuallUpdateDataModal, setCBTindividuallUpdateDataModal]=useState(false);

  useBilingualEdit(CBTpreefillModal, CBTpreefillData, setCBTpreefillData, lang, "cbt_prefill");
  useBilingualEdit(CBTindividuallUpdateDataModal, CBTindividuallUpdateData, setCBTindividuallUpdateData, lang, "cbt_edit");
  useBilingualView(viewCBTDataModal, viewCBTData, setCBTData, lang, "cbt_view");
const handleEditCBTIndividualData = async (CBTID)=>{
  setCBTindividuallUpdateDataModal(true);
  if (typeof CBTID === "object" && CBTID !== null) {
    CBTID = CBTID.cbt_id;
}

if (!CBTID) {
    console.error("Invalid CBTID provided");
    return;
}

console.log("CBTID =>", CBTID);

const token = localStorage.getItem("Authorization");

        try {
          const branch_id = selectedBranch; // make sure `selectedBranch` 
            const response = await fetch(
                `https://gks-yjdc.onrender.com/api/cbt/assessment/${CBTID}?branch_id=${branch_id}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                console.error("User fetch error:", data);
                return;
            }

            const latestAssessment = data.assessment || data;

            console.log("CBT => ", latestAssessment);

            if (!latestAssessment) {
                console.warn("No assessment found for this CBT ID.");
                return;
            }

            setCBTindividuallUpdateData({
              user_id: latestAssessment.user_id,
              date_of_assessment: latestAssessment.date_of_assessment
                ? parseDateString(latestAssessment.date_of_assessment)
                : "",
              substance_details: latestAssessment.substance_details?.map((item) => ({
                substance_id: item.substance_id,
                substance_name: item.substance_name,
                ever_used: item.ever_used,
                duration: item.duration,
                current_use: item.current_use,
                current_use_pattern: item.current_use_pattern,
                usual_dose: item.usual_dose,
                remarks: item.remarks,
              })) || [],
              consent: latestAssessment.consent,
              signature: latestAssessment.signature,
            
              // New fields added from CBT assessment response
              cbt_id: latestAssessment.cbt_id,
              branch_id: latestAssessment.branch_id,
              entry_id: latestAssessment.entry_id,
              visit_no: latestAssessment.visit_no,
              orientation_score: latestAssessment.orientation_score,
              word_recall_score: latestAssessment.word_recall_score,
              months_backwards_score: latestAssessment.months_backwards_score,
              serial_3_score: latestAssessment.serial_3_score,
              serial_7_score: latestAssessment.serial_7_score,
              backward_counting_score: latestAssessment.backward_counting_score,
              dinner_question_score: latestAssessment.dinner_question_score,
              breakfast_question_score: latestAssessment.breakfast_question_score,
              independence_day_score: latestAssessment.independence_day_score,
              object_naming_score: latestAssessment.object_naming_score,
              written_instruction_score: latestAssessment.written_instruction_score,
              prime_minister_score: latestAssessment.prime_minister_score,
              chief_minister_score: latestAssessment.chief_minister_score,
              total_score: latestAssessment.total_score,
              space_for_work: latestAssessment.space_for_work,
              remarks: latestAssessment.remarks,
              prepared_by: latestAssessment.prepared_by,
              status: latestAssessment.status,
            });

            console.log("CBTpreefillData =>" ,CBTindividuallUpdateData);
            console.log("Date Of Assssment =>" ,CBTindividuallUpdateData.date_of_assessment);

        } catch (error) {
            console.error("Fetch error:", error);
        }
}



 //CBT update form hanlder
 const handleUpdateCBTAssessment = async (e) => {
  e.preventDefault();
  setIsLoading(true);

  const cbtIdToUpdate = CBTindividuallUpdateData?.cbt_id || viewCBTData?.cbt_id;
  if (!cbtIdToUpdate) {
    setIsLoading(false);
    Swal.fire({
      icon: "error",
      title: getTranslation("Error Updating CBT!/सीबीटी अपडेट करने में त्रुटि!", lang),
      text: "CBT assessment ID is missing.",
    });
    return;
  }

  const formattedDate = CBTindividuallUpdateData.date_of_assessment
    ? new Date(CBTindividuallUpdateData.date_of_assessment).toISOString().split("T")[0]
    : "";

  const payload = {
    user_id: CBTindividuallUpdateData.user_id,
    date_of_assessment: formattedDate,
    orientation_score: Number(CBTindividuallUpdateData.orientation_score) || 0,
    word_recall_score: Number(CBTindividuallUpdateData.word_recall_score) || 0,
    months_backwards_score: Number(CBTindividuallUpdateData.months_backwards_score) || 0,
    serial_3_score: Number(CBTindividuallUpdateData.serial_3_score) || 0,
    serial_7_score: Number(CBTindividuallUpdateData.serial_7_score) || 0,
    backward_counting_score: Number(CBTindividuallUpdateData.backward_counting_score) || 0,
    dinner_question_score: Number(CBTindividuallUpdateData.dinner_question_score) || 0,
    breakfast_question_score: Number(CBTindividuallUpdateData.breakfast_question_score) || 0,
    independence_day_score: Number(CBTindividuallUpdateData.independence_day_score) || 0,
    object_naming_score: Number(CBTindividuallUpdateData.object_naming_score) || 0,
    written_instruction_score: Number(CBTindividuallUpdateData.written_instruction_score) || 0,
    prime_minister_score: Number(CBTindividuallUpdateData.prime_minister_score) || 0,
    chief_minister_score: Number(CBTindividuallUpdateData.chief_minister_score) || 0,
    total_score: Number(CBTindividuallUpdateData.total_score) || 0,
    space_for_work: CBTindividuallUpdateData.space_for_work || "",
    remarks: CBTindividuallUpdateData.remarks || "",
    prepared_by: CBTindividuallUpdateData.prepared_by || "",
  };

  console.log("CBT Updated Assessment Payload =>", payload);
  try {
    const branch_id = selectedBranch;
    const token = localStorage.getItem("Authorization");
    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/cbt/update-assessment/${cbtIdToUpdate}?branch_id=${branch_id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    console.log("Updated cbt result", result);

    if (!response.ok) {
      showApiErrorAlert(
        result,
        lang,
        getTranslation("Error Updating CBT!/सीबीटी अपडेट करने में त्रुटि!", lang)
      );
      return;
    }

    Swal.fire({
      icon: "success",
      title: getTranslation("CBT Assessment Update!/सीबीटी मूल्यांकन अद्यतन!",lang),
      text: getTranslation("CBT Assessment has been update/सीबीटी मूल्यांकन अद्यतन किया गया है/सीबीटी मूल्यांकन अद्यतन/सीबीटी मूल्यांकन अद्यतन किया गया है",lang),
    }).then(() => {
      setRefreshTrigger((prev) => prev + 1);
      setCBTindividuallUpdateDataModal(false); // Close the modal
    });
  } catch (error) {
    console.error("Fetch error:", error);
    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
      text: error?.message || getTranslation("Error Updating CBT!/सीबीटी अपडेट करने में त्रुटि!", lang),
    });
  } finally {
    setIsLoading(false);
  }
};


   //Print viewable form data handler
             const handlePrint = () => printElementAsPdf(pdfRef.current);

  return (


    <Fragment>


      {/* register user data into data table format start */}
      <Container fluid={true} className="datatables">
        <Row>
          <Col sm="12">
            <CardBody>
              {/* Register pateint list/user list */}
              <Card>
                {/* <HeaderCard title="User Data Table with Multiple Selection" /> */}
                <CardBody>
                  <div class="d-flex pb-2 justify-content-between">
                    <HeaderCard
                      title={getTranslation("Registered Patient List/पंजीकृत रोगी सूची",lang)}
                      className="p-0"
                    />
                  </div>
                  <div className="row pb-3 align-items-center">
                    <div className="col-md-5 col-12 mb-2 mb-md-0">
                      <InputGroup>
                        <Input
                          className="form-control"
                          type="text"
                          placeholder={getTranslation("Search......./खोज.......",lang)}
                          value={searchText}
                          onChange={handleSearchChange}
                        />
                        <span className="input-group-text">
                          <i className="fa fa-search"></i>
                        </span>
                      </InputGroup>
                    </div>
                    <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                      <TableExportButtons
                        data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(dataSecondTbl, "cbt", selectedBranch))}
                        columns={tableColumns}
                        filename="CBT_Registration_List"
                        title={getTranslation("Cognitive Behavioral Test Registration List / सीबीटी पंजीकरण सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(dataSecondTbl, "cbt", selectedBranch))}
                      columns={tableColumns}
                      striped
                      center
                      highlightOnHover
                      pagination
                      persistTableHead
                      // onSelectedRowsChange={handleRowSelected}
                      // selectableRowDisabled={selectableRowDisabled}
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
      {/* register user data into data table format end */}

      {/* CBT all user entries data list into data table start */}

      <Container fluid={true} className="datatables">
                <Row>
                    <Col sm="12">
                        <CardBody>
                            {/* Register pateint list/user list */}
                            <Card>
                                {/* <HeaderCard title="User Data Table with Multiple Selection" /> */}
                                <CardBody>
                                    <div class="d-flex pb-2 justify-content-between">
                                        <HeaderCard
                                            title={getTranslation("All Cognitive Behavioral Test Patient List/सभी संज्ञानात्मक व्यवहार परीक्षण रोगी सूची",lang)}
                                            className="p-0"
                                        />
                                    </div>
                                    <div className="row pb-3 align-items-center">
                                        <div className="col-md-5 col-12 mb-2 mb-md-0">
                                            <InputGroup>
                                                <Input
                                                    className="form-control"
                                                    type="text"
                                                    placeholder={getTranslation("Search......./खोज.......",lang)}
                                                    value={searchTextSecondTbl}
                                                    onChange={handleSearchSecondTbl}
                                                />
                                                <span className="input-group-text">
                                                    <i className="fa fa-search"></i>
                                                </span>
                                            </InputGroup>
                                        </div>
                                        <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                                            <TableExportButtons
                                                data={filterSoftDeletedRows(filteredSecondTblData, "cbt", selectedBranch)}
                                                columns={tableColumnsSecoundTbl}
                                                filename="All_CBT_Patient_List"
                                                title={getTranslation("All Cognitive Behavioral Test Patient List / सभी संज्ञानात्मक व्यवहार परीक्षण रोगी सूची", lang)}
                                            />
                                        </div>
                                    </div>
                                    {stillLoading ? (
                                        <div className="loading-text">
                                            {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                                        </div>
                                    ) : (
                                        <DataTable
                                            data={filterSoftDeletedRows(filteredSecondTblData, "cbt", selectedBranch)}
                                            columns={tableColumnsSecoundTbl}
                                            striped
                                            center
                                            highlightOnHover
                                            pagination
                                            persistTableHead
                                            // onSelectedRowsChange={handleRowSelected}
                                            // selectableRowDisabled={selectableRowDisabled}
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

      {/* CBT all user entries data list into data table end */}


{/* Create and submit CBT from start  */}
      <CommonModal
        isOpen={modal}
        title={getTranslation(CognitiveTitle,lang)}
        toggler={closePFAModal}
        maxWidth="1200px"
      >

        <div className="cbt__wrapper">
          <DraftNoticeBanner
            draftTimestamp={draftTimestamp}
            formKey="cbt"
            targetId={selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentCBTUserId}
            onDiscard={() => {
              setPatientScores({});
              setSpaceForWork("");
              setRemarks("");
              setPreparedBy("");
              setDraftTimestamp(null);
            }}
          />
          <Form className="theme-form" onSubmit={handleSubmitCBT}>
            <PatientCommonInfo
              selectedUser={selectedUser}
              labels={{
                name: getTranslation("Patient name/प्रयासक का नाम :",lang),
                sex: getTranslation("Gender/प्रयासक का लिंग :",lang),
                age: getTranslation("Age/प्रयासक का उम्र :",lang),
                date_of_admission: getTranslation("Date of Admission/प्रवेश की तिथि :",lang),
                ageValue: patientCalAge,
              }}
            />
            <div className="row px-3">


              {/*Date of Assessment section/परीक्षण की तारीख :*/}
              <div className="col-md-12 mt-4">
                <FormGroup className="form-group row">
                  <Label className="col-sm-12 col-form-label col-xl-3">
                    {getTranslation(dateOfAssessment,lang)}
                  </Label>
                  <Col xl="5" sm="12">
                    <div className="input-group">
                      <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                        className="form-control digits"
                        selected={safeDate(startDateOfAssessment)}
                        onChange={handleChangeAssessment}
                      />
                    </div>
                  </Col>
                </FormGroup>
              </div>
            </div>
            {/* Questions */}
            <div className="table-responsive px-3">
              <Table bordered>
                <thead>
                  <tr>
                    <th>{getTranslation(tableNumber,lang)}</th>
                    <th>{getTranslation(Questions,lang)}</th>
                    <th>{getTranslation(MaximumScore,lang)}</th>
                    <th>{getTranslation(PatientScore,lang)}</th>
                  </tr>
                </thead>
                <tbody>
                  {Cognitivequestions.map((q, index) => (
                    <tr key={q.id}>
                      <td>{index + 1}</td>
                      <td>{getTranslation(q.question,lang)}</td>
                      <td>{q.maxScore}</td>
                      <td>
                        <Input
                          type="number"
                          min="0"
                          max={q.maxScore}
                          value={patientScores[q.id] ?? ""}
                          onChange={(e) =>
                            handleScoreChange(q.id, q.maxScore, e.target.value)
                          }
                          className="form-control"
                        />
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td></td>
                    <td>{getTranslation(CognitivequestionsTotal,lang)}</td>
                    <td>{30}</td>
                    <td>{totalScore}</td>
                  </tr>
                </tbody>
              </Table>
              {renderCbtInterpretationSection(totalScore)}
            </div>
            <div className="row px-3">
              <div className="col-md-12 mt-4">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(Spaceforwork,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    value={spaceForWork}
                    onChange={(e) => setSpaceForWork(e.target.value)}
                  /> */}

<VoiceTextarea
   className="form-control"
   rows="3"
   value={spaceForWork}
   onChange={(e) => setSpaceForWork(e.target.value)}
/>

                </FormGroup>
              </div>
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(Remarks,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  /> */}

<VoiceTextarea
 className="form-control"
 rows="3"
 value={remarks}
 onChange={(e) => setRemarks(e.target.value)}
/>

                </FormGroup>
              </div>
              <div className="col-md-12">
                <Label>{getTranslation(prepared,lang)}</Label>
                <Input
                  type="text"
                  className="form-control"
                  value={preparedBy}
                  onChange={(e) => setPreparedBy(e.target.value)}
                />
              </div>
            </div>
            {/* Submit Button & Save Draft */}
            <div className="d-flex align-items-center gap-3 mt-4 mb-3 px-3 flex-wrap">
              <SaveDraftButton
                formKey="cbt"
                targetId={selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentCBTUserId}
                formData={{ patientScores, spaceForWork, remarks, preparedBy, startDateOfAssessment }}
                onDraftSaved={() => setDraftTimestamp(Date.now())}
                style={{ height: "38px", padding: "6px 16px" }}
              />

              <Button color="primary" type="submit" disabled={isLoading}>
                {isLoading ? (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  ></span>
                ) : (
                  getTranslation("Create Cognitive Behavioral Test (CBT)/संज्ञानात्मक व्यवहार परीक्षण (सीबीटी) बनाएं",lang)
                )}
              </Button>
            </div>
          </Form>
        </div>
      </CommonModal>
{/* Create and submit CBT from end  */}


{/* Pre-fill readmisson CBT from start  */}
<CommonModal
        isOpen={CBTpreefillModal}
        title={getTranslation(`Edit ${CognitiveTitle}`,lang)}
        toggler={closePFAModal}
        maxWidth="1200px"
      >
        {CBTpreefillData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={CBTpreefillData} />
          </div>
        )}

        <div className="cbt__wrapper">
        {CBTpreefillData && (
        <Form className="theme-form" onSubmit={handleReadmissionCBT}>
  {/* <PatientCommonInfo
    selectedUser={selectedUser}
    labels={{
      name: "Patient name/प्रयासक का नाम :",
      sex: "Gender/प्रयासक का लिंग :",
      age: "Age/प्रयासक का उम्र :",
      date_of_admission: "Date of Admission/प्रवेश की तिथि :",
      ageValue: patientCalAge,
    }}
  /> */}

  <div className="row">
    {/* Date of Assessment */}
    <div className="col-md-12 mt-4">
      <FormGroup className="form-group row">
        <Label className="col-sm-12 col-form-label col-xl-3">
          {getTranslation(dateOfAssessment,lang)}
        </Label>
        <Col xl="5" sm="12">
          <div className="input-group">
            <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
              className="form-control digits"
              selected={safeDate(CBTpreefillData?.date_of_assessment)}
              onChange={(date) =>
                setCBTpreefillData({
                  ...CBTpreefillData,
                  date_of_assessment: date,
                })
              }
            />
          </div>
        </Col>
      </FormGroup>
    </div>
  </div>

  {/* Questions Table */}
  <div className="table-responsive">
    <Table bordered>
      <thead>
        <tr>
          <th>{getTranslation(tableNumber,lang)}</th>
          <th>{getTranslation(Questions,lang)}</th>
          <th>{getTranslation(MaximumScore,lang)}</th>
          <th>{getTranslation(PatientScore,lang)}</th>
        </tr>
      </thead>
      <tbody>
        {Cognitivequestions.map((q, index) => {
          const scoreKeys = [
            "orientation_score",
            "word_recall_score",
            "months_backwards_score",
            "serial_3_score",
            "serial_7_score",
            "backward_counting_score",
            "dinner_question_score",
            "breakfast_question_score",
            "independence_day_score",
            "object_naming_score",
            "written_instruction_score",
            "prime_minister_score",
            "chief_minister_score",
          ];
          const score_key = scoreKeys[index];
          return (
            <tr key={q.id}>
              <td>{index + 1}</td>
              <td>{getTranslation(q.question,lang)}</td>
              <td>{q.maxScore}</td>
              <td>
                <Input
                  type="number"
                  min="0"
                  max={q.maxScore}
                  value={CBTpreefillData[score_key] ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      const updatedData = {
                        ...CBTpreefillData,
                        [score_key]: "",
                      };
                      updatedData.total_score = scoreKeys.reduce(
                        (sum, key) => sum + (Number(updatedData[key]) || 0),
                        0
                      );
                      setCBTpreefillData(updatedData);
                      return;
                    }
                    const val = parseInt(raw, 10);
                    if (!isNaN(val) && val >= 0 && val <= q.maxScore) {
                      const updatedData = {
                        ...CBTpreefillData,
                        [score_key]: val,
                      };
                      updatedData.total_score = scoreKeys.reduce(
                        (sum, key) => sum + (Number(updatedData[key]) || 0),
                        0
                      );
                      setCBTpreefillData(updatedData);
                    }
                  }}
                  className="form-control"
                />
              </td>
            </tr>
          );
        })}
        <tr>
          <td></td>
          <td>{getTranslation(CognitivequestionsTotal,lang)}</td>
          <td>30</td>
          <td>{CBTpreefillData.total_score || 0}</td>
        </tr>
      </tbody>
    </Table>
    {renderCbtInterpretationSection(CBTpreefillData.total_score || 0)}
  </div>
  <div className="row">
    {/* Each editable field */}
    <div className="col-md-12 mt-4">
      <FormGroup className="mb-0">
        <Label>{getTranslation(Spaceforwork,lang)}</Label>
        {/* <Input
          type="textarea"
          className="form-control"
          rows="3"
          value={CBTpreefillData?.space_for_work || ""}
          onChange={(e) =>
            setCBTpreefillData({
              ...CBTpreefillData,
              space_for_work: e.target.value,
            })
          }
        /> */}

<VoiceTextarea
   className="form-control"
   rows="3"
   value={CBTpreefillData?.space_for_work || ""}
   onChange={(e) =>
     setCBTpreefillData({
       ...CBTpreefillData,
       space_for_work: e.target.value,
     })
   }
/>

      </FormGroup>
    </div>
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(Remarks,lang)}</Label>
        {/* <Input
          type="textarea"
          className="form-control"
          rows="3"
          value={CBTpreefillData?.remarks || ""}
          onChange={(e) =>
            setCBTpreefillData({
              ...CBTpreefillData,
              remarks: e.target.value,
            })
          }
        /> */}

<VoiceTextarea
   className="form-control"
   rows="3"
   value={CBTpreefillData?.remarks || ""}
   onChange={(e) =>
     setCBTpreefillData({
       ...CBTpreefillData,
       remarks: e.target.value,
     })
   }
/>

      </FormGroup>
    </div>
    <div className="col-md-12">
      <Label>{getTranslation(prepared,lang)}</Label>
      <Input
        type="text"
        className="form-control"
        value={CBTpreefillData?.prepared_by || ""}
        onChange={(e) =>
          setCBTpreefillData({
            ...CBTpreefillData,
            prepared_by: e.target.value,
          })
        }
      />
    </div>
  </div>

  {/* Submit Button */}
  <div className="d-flex gap-3 mt-4 mb-3">
    <Button color="primary" type="submit" disabled={isLoading}>
      {isLoading ? (
        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
      ) : (
        getTranslation("Readmission Cognitive Behavioral Test (CBT)/पुनः प्रवेश संज्ञानात्मक व्यवहार परीक्षण (सीबीटी)",lang)
      )}
    </Button>
  </div>
</Form>
)}

        </div>
      </CommonModal>
{/* Pre-fill readmisson CBT from end  */}


{/* View/Display CBT form data start */}
<CommonModal
        isOpen={viewCBTDataModal}
        title={getTranslation(`View ${CognitiveTitle}`,lang)}
        toggler={closePFAModal}
        maxWidth="1200px"
      >
 <Col sm="12">
 
 {viewCBTData && (
  <div className="table-responsive p-4" ref={pdfRef} style={{ background: "#f8fafc" }}>
    <PatientViewHeader data={viewCBTData} />
    <h4
      style={{
        textAlign: "center",
        textDecoration: "underline",
        padding: "20px 0",
      }}
    >
      {getTranslation(CognitiveTitle,lang)}
    </h4>
    <Table bordered className="table-striped">
      <tbody>
        <tr>
          <th>{getTranslation("Patient Name/रोगी का नाम",lang)}</th>
          <td>{viewCBTData.name}</td>
          <th>{getTranslation("Gender/लिंग",lang)}</th>
          <td>{viewCBTData.gender}</td>
        </tr>
        <tr>
          <th>{getTranslation("Phone/फ़ोन",lang)}</th>
          <td>{viewCBTData.phone}</td>
          <th>{getTranslation("Email/ईमेल",lang)}</th>
          <td>{viewCBTData.email}</td>
        </tr>
        <tr>
          <th>{getTranslation("Date of Birth/जन्म तिथि",lang)}</th>
          <td>{new Date(viewCBTData.dob).toLocaleDateString()}</td>
          <th>{getTranslation("Date of Assessment/मूल्यांकन की तिथि",lang)}</th>
          <td>{new Date(viewCBTData.date_of_assessment).toLocaleDateString()}</td>
        </tr>
        <tr>
          <th>{getTranslation("Entry ID/प्रविष्टि आईडी",lang)}</th>
          <td>{viewCBTData.entry_gks_id}</td>
          <th>{getTranslation("Visit No/विज़िट नं.",lang)}</th>
          <td>{viewCBTData.visit_no}</td>
        </tr>
        <tr>
          <th>{getTranslation("Prepared By/द्वारा तैयार",lang)}</th>
          <td colSpan={3}>{viewCBTData.prepared_by}</td>
        </tr>
        <tr>
          <th colSpan={4} className="bg-light text-center">
            <strong>{getTranslation("Individual Cognitive Scores/व्यक्तिगत संज्ञानात्मक स्कोर",lang)}</strong>
          </th>
        </tr>
        <tr>
          <td>{getTranslation("Orientation/अभिविन्यास",lang)}</td>
          <td>{viewCBTData.orientation_score}</td>
          <td>{getTranslation("Word Recall/शब्द स्मरण",lang)}</td>
          <td>{viewCBTData.word_recall_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Months Backward/महीने पीछे",lang)}</td>
          <td>{viewCBTData.months_backwards_score}</td>
          <td>{getTranslation("Serial 3/धारावाहिक 3",lang)}</td>
          <td>{viewCBTData.serial_3_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Serial 7/सीरियल 7",lang)}</td>
          <td>{viewCBTData.serial_7_score}</td>
          <td>{getTranslation("Backward Counting/पीछे की ओर गिनती",lang)}</td>
          <td>{viewCBTData.backward_counting_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Dinner Question/रात्रिभोज प्रश्न",lang)}</td>
          <td>{viewCBTData.dinner_question_score}</td>
          <td>{getTranslation("Breakfast Question/नाश्ते का प्रश्न",lang)}</td>
          <td>{viewCBTData.breakfast_question_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Independence Day/स्वतंत्रता दिवस",lang)}</td>
          <td>{viewCBTData.independence_day_score}</td>
          <td>{getTranslation("Object Naming/ऑब्जेक्ट नामकरण",lang)}</td>
          <td>{viewCBTData.object_naming_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Written Instruction/लिखित निर्देश",lang)}</td>
          <td>{viewCBTData.written_instruction_score}</td>
          <td>{getTranslation("Prime Minister/प्रधान मंत्री",lang)}</td>
          <td>{viewCBTData.prime_minister_score}</td>
        </tr>
        <tr>
          <td>{getTranslation("Chief Minister/मुख्यमंत्री",lang)}</td>
          <td>{viewCBTData.chief_minister_score}</td>
          <td><strong>{getTranslation("Total Score/कुल स्कोर",lang)}</strong></td>
          <td><strong>{viewCBTData.total_score}</strong></td>
        </tr>
        <tr>
          <th>{getTranslation("Space for Work/कार्य के लिए स्थान",lang)}</th>
          <td colSpan={3}>{viewCBTData.space_for_work}</td>
        </tr>
        <tr>
          <th>{getTranslation("Remarks/टिप्पणी",lang)}</th>
          <td colSpan={3}>{viewCBTData.remarks}</td>
        </tr>
        <tr>
          <th>{getTranslation("Status/स्थिति",lang)}</th>
          <td>{viewCBTData.status}</td>
          <th>{getTranslation("Created By/के द्वारा बनाई गई",lang)}</th>
          <td>{viewCBTData.created_by_name}</td>
        </tr>
      </tbody>
    </Table>
    {renderCbtInterpretationSection(viewCBTData.total_score || 0)}
  </div>
)}

        <ModalActionButtons
          onClose={closePFAModal}
          onPrint={handlePrint}
          onDownload={handleDownloadPDF}
          isDownloading={pfaDownload}
          downloadText={getTranslation("Download CBT / संज्ञानात्मक व्यवहार परीक्षण डाउनलोड करें", lang)}
        />
      </Col>
    </CommonModal>
      
      {/* View/Display CBT form data end */}



      {/* Update/Edit individual CBT from start  */}
<CommonModal
        isOpen={CBTindividuallUpdateDataModal}
        title={getTranslation(`Update ${CognitiveTitle}`,lang)}
        toggler={closePFAModal}
        maxWidth="1200px"
      >
        {CBTindividuallUpdateData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={CBTindividuallUpdateData} />
          </div>
        )}

        <div className="cbt__wrapper">
        {CBTindividuallUpdateData && (
        <Form className="theme-form px-3" onSubmit={handleUpdateCBTAssessment}>
  {/* <PatientCommonInfo
    selectedUser={selectedUser}
    labels={{
      name: "Patient name/प्रयासक का नाम :",
      sex: "Gender/प्रयासक का लिंग :",
      age: "Age/प्रयासक का उम्र :",
      date_of_admission: "Date of Admission/प्रवेश की तिथि :",
      ageValue: patientCalAge,
    }}
  /> */}

  <div className="row">
    {/* Date of Assessment */}
    <div className="col-md-12 mt-4">
      <FormGroup className="form-group row">
        <Label className="col-sm-12 col-form-label col-xl-3">
          {getTranslation(dateOfAssessment,lang)}
        </Label>
        <Col xl="5" sm="12">
          <div className="input-group">
            <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
              className="form-control digits"
              selected={safeDate(CBTindividuallUpdateData?.date_of_assessment)}
              onChange={(date) =>
                setCBTindividuallUpdateData({
                  ...CBTindividuallUpdateData,
                  date_of_assessment: date,
                })
              }
            />
          </div>
        </Col>
      </FormGroup>
    </div>
  </div>

  {/* Questions Table */}
  <div className="table-responsive">
    <Table bordered>
      <thead>
        <tr>
          <th>{getTranslation(tableNumber,lang)}</th>
          <th>{getTranslation(Questions,lang)}</th>
          <th>{getTranslation(MaximumScore,lang)}</th>
          <th>{getTranslation(PatientScore,lang)}</th>
        </tr>
      </thead>
      <tbody>
        {Cognitivequestions.map((q, index) => {
          const scoreKeys = [
            "orientation_score",
            "word_recall_score",
            "months_backwards_score",
            "serial_3_score",
            "serial_7_score",
            "backward_counting_score",
            "dinner_question_score",
            "breakfast_question_score",
            "independence_day_score",
            "object_naming_score",
            "written_instruction_score",
            "prime_minister_score",
            "chief_minister_score",
          ];
          const score_key = scoreKeys[index];
          return (
            <tr key={q.id}>
              <td>{index + 1}</td>
              <td>{getTranslation(q.question,lang)}</td>
              <td>{q.maxScore}</td>
              <td>
                <Input
                  type="number"
                  min="0"
                  max={q.maxScore}
                  value={CBTindividuallUpdateData[score_key] ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      const updatedData = {
                        ...CBTindividuallUpdateData,
                        [score_key]: "",
                      };
                      updatedData.total_score = scoreKeys.reduce(
                        (sum, key) => sum + (Number(updatedData[key]) || 0),
                        0
                      );
                      setCBTindividuallUpdateData(updatedData);
                      return;
                    }
                    const val = parseInt(raw, 10);
                    if (!isNaN(val) && val >= 0 && val <= q.maxScore) {
                      const updatedData = {
                        ...CBTindividuallUpdateData,
                        [score_key]: val,
                      };
                      updatedData.total_score = scoreKeys.reduce(
                        (sum, key) => sum + (Number(updatedData[key]) || 0),
                        0
                      );
                      setCBTindividuallUpdateData(updatedData);
                    }
                  }}
                  className="form-control"
                />
              </td>
            </tr>
          );
        })}
        <tr>
          <td></td>
          <td>{getTranslation(CognitivequestionsTotal,lang)}</td>
          <td>30</td>
          <td>{CBTindividuallUpdateData.total_score || 0}</td>
        </tr>
      </tbody>
    </Table>
    {renderCbtInterpretationSection(CBTindividuallUpdateData.total_score || 0)}
  </div>
  <div className="row">
    {/* Each editable field */}
    <div className="col-md-12 mt-4">
      <FormGroup className="mb-0">
        <Label>{getTranslation(Spaceforwork,lang)}</Label>
        {/* <Input
          type="textarea"
          className="form-control"
          rows="3"
          value={CBTindividuallUpdateData?.space_for_work || ""}
          onChange={(e) =>
            setCBTindividuallUpdateData({
              ...CBTindividuallUpdateData,
              space_for_work: e.target.value,
            })
          }
        /> */}


<VoiceTextarea
   className="form-control"
   rows="3"
   value={CBTindividuallUpdateData?.space_for_work || ""}
   onChange={(e) =>
     setCBTindividuallUpdateData({
       ...CBTindividuallUpdateData,
       space_for_work: e.target.value,
     })
   }
/>

      </FormGroup>
    </div>
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(Remarks,lang)}</Label>
        {/* <Input
          type="textarea"
          className="form-control"
          rows="3"
          value={CBTindividuallUpdateData?.remarks || ""}
          onChange={(e) =>
            setCBTindividuallUpdateData({
              ...CBTindividuallUpdateData,
              remarks: e.target.value,
            })
          }
        /> */}

<VoiceTextarea
  className="form-control"
  rows="3"
  value={CBTindividuallUpdateData?.remarks || ""}
  onChange={(e) =>
    setCBTindividuallUpdateData({
      ...CBTindividuallUpdateData,
      remarks: e.target.value,
    })
  }
/>

      </FormGroup>
    </div>
    <div className="col-md-12">
      <Label>{getTranslation(prepared,lang)}</Label>
      <Input
        type="text"
        className="form-control"
        value={CBTindividuallUpdateData?.prepared_by || ""}
        onChange={(e) =>
          setCBTindividuallUpdateData({
            ...CBTindividuallUpdateData,
            prepared_by: e.target.value,
          })
        }
      />
    </div>
  </div>

  {/* Submit Button */}
  <div className="d-flex gap-3 mt-4 mb-3">
    <Button color="primary" type="submit" disabled={isLoading}>
      {isLoading ? (
        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
      ) : (
       getTranslation("Update Cognitive Behavioral Test (CBT)/संज्ञानात्मक व्यवहार परीक्षण (सीबीटी) को अपडेट करें",lang)
      )}
    </Button>
  </div>
</Form>
)}

        </div>
      </CommonModal>
{/* Update/Edit individual CBT from end  */}

      {/* View user details modal */}
      <UserDetailsModal
        isOpen={viewUserDetailsModal}
        userId={selectedViewUserId}
        toggler={() => setViewUserDetailsModal(false)}
      />

    </Fragment>
  );
}

export default CBT;
