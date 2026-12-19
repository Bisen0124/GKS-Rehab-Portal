import React, {
  useEffect,
  useState,
  Fragment,
  useRef,
} from "react";
import {
  dateOfAssessment,
  tableNumber,
  tableNumber2,
  yes1,
  no1,
  prepared,
  fda,
  mentalBehaviour,
  mentalBehavioursData,
  fdaAdsiction,
  addictionSeverity,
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
  Badge,
} from "reactstrap";
import Input from "../Common/BilingualInput";
import { useBilingualCreate, useBilingualEdit, useBilingualView } from "../../CustomHook/useBilingualFormData";
import DatePicker from "react-datepicker";
import CommonModal from "../UiKits/Modals/common/modal";
import HeaderCard from "../Common/Component/HeaderCard";
import { ActionButtonsGroup, TableActionButton } from "../Common/Component/ActionButtons";
import DataTable from "react-data-table-component";
import { Data } from "../UiKits/Spinners/SpinnerData";
import { toast } from "react-toastify";

import Swal from "sweetalert2"; // ✅ Make sure this is imported at the top

//Calculate age by DOB custom hook
import useCalculateAge from "../../CustomHook/useCalculateAge";

//Show pateint/user common info like name, age and DOB by custom hook
import PatientCommonInfo from "../../CustomHook/PatientCommonInfo";

//editPFA download PDF library
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import html2pdf from "html2pdf.js";

import { useBranch } from "../../contexts/BranchContext";


import Translated from "../Translated";
import { useLang } from "../../contexts/LangContext";
import { getTranslation } from "../../utils/translator";
import UserDetailsModal from "../Common/UserDetailsModal";
import ModalLoading from "../Common/ModalLoading";
import PatientViewHeader from "../Common/PatientViewHeader";
import TableExportButtons from "../Common/TableExportButtons";
import { filterPendingTopTableRows } from "../../utils/tableFilterHelper";
import { confirmAndSoftDelete, filterSoftDeletedRows, getCompletedRowKey } from "../../utils/softDeleteHelper";
import { SaveDraftButton, DraftNoticeBanner } from "../Common/SaveDraftButton";
import { loadDraft, clearDraft, safeDate } from "../../utils/formDraftManager";
import ModalActionButtons from "../Common/ModalActionButtons";
import { validateCompulsoryFields, showApiErrorAlert } from "../../utils/formValidationHelper";

import { printElementAsPdf, downloadElementAsPdf } from "../../utils/pdfPrintHelper";

function FDA() {

   const { lang } = useLang(); // get current language from context

    //Branches selection
    const { selectedBranch } = useBranch();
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
  //Modal
  const [modal, setModal] = useState(false);
  //Loading spinner
  const [isLoading, setIsLoading] = useState(false);



  //This React hook calculates a user's age based on their date of birth (dob) and returns the age on PFA form by create.
  const [selectedUser, setSelectedUser] = useState(null); // User data
  const dob = selectedUser?.dob;
  const patientCalAge = useCalculateAge(dob);
  console.log("DOB", patientCalAge);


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

  //Get All Patient Register Data
  const [searchTextone, setSearchTextone] = useState(
    () => new URLSearchParams(window.location.search).get("search") || ""
  );
  const [filteredDataone, setFilteredDataone] = useState([]);
  const [getfdaData, setfdaData] = useState([]);
  //This search filter for below one table where we are listing all FDA data entered by patient
  const handleSearchChangeone = (e) => {
    setSearchTextone(e.target.value);
  };

  useEffect(() => {
    const q = (searchTextone || "").toLowerCase().trim();
    if (!q) {
      setFilteredDataone(getfdaData);
      return;
    }
    const allRegisterListFilter = getfdaData.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.gks_id?.toLowerCase().includes(q) ||
        item.phone?.toString().includes(q)
    );
    setFilteredDataone(allRegisterListFilter);
  }, [getfdaData, searchTextone]);

  useEffect(() => {
    const token = localStorage.getItem("Authorization");

    if (!selectedBranch) return; // avoid empty branch fetch

    fetch(`https://gks-yjdc.onrender.com/api/fda/all-fda-entries?branch_id=${selectedBranch}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${token}`,
      },
    })
      .then((response) => {
        if (!response.ok)
          throw new Error("Failed to fetch FDA all register user details list");
        return response.json();
      })
      .then((res) => {
        const fdaPatient = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.entries)
          ? res.entries
          : Array.isArray(res?.data?.entries)
          ? res.data.entries
          : [];

        const formattedFDAPatient = fdaPatient.map((item) => ({
          fda_id: item.fda_id,
          user_id: item.user_id,
          branch_id: item.branch_id,
          entry_id: item.entry_id,
          visit_no: item.visit_no,
          date_of_assessment: item.date_of_assessment,
          substance_type_id: item.substance_type_id,
          substance_code: item.substance_code,

          desire_to_quit: item.desire_to_quit,
          lack_control: item.lack_control,
          lack_responsibility: item.lack_responsibility,
          time_purchasing_using: item.time_purchasing_using,
          cravings: item.cravings,
          relationship_problems: item.relationship_problems,
          using_dangerously: item.using_dangerously,
          losing_interest: item.losing_interest,
          increasing_tolerance: item.increasing_tolerance,
          experiencing_withdrawal: item.experiencing_withdrawal,
          addiction_severity_rating: item.addiction_severity_rating,
          asi_total_count: item.asi_total_count,
          diagnose: item.diagnose,
          action: item.action,
          remarks: item.remarks,

          prepared_by: item.prepared_by,
          status: item.status,
          isActive: item.isActive,

          created_by: item.created_by,
          updated_by: item.updated_by,
          created_at: item.created_at,
          updated_at: item.updated_at,

          // Additional joined user & entry data
          name: item.user_name,
          phone: item.phone,
          email: item.email,
          gks_id: item.gks_id,
          admit_date: item.admit_date,
          discharge_date: item.discharge_date,
          discharge_status: item.discharge_status,
          ward_name: item.ward_name,

          substance_description: item.substance_description,
          substance_description_hindi: item.substance_description_hindi,

          created_by_name: item.created_by_name,
          updated_by_name: item.updated_by_name,
        }));

        console.log(formattedFDAPatient);

        setTimeout(() => {
          setfdaData(formattedFDAPatient);
          setFilteredDataone(formattedFDAPatient);
          setstillLoading(false);
        }, 1000);
      })
      .catch((error) => {
        console.error("Error fetching FDA user data:", error);
        setstillLoading(true);
      });
  }, [selectedBranch]);



  const tableColumnsFDAList = [
    { name: `${getTranslation('First Dependency Assessment / प्रथम निर्भरता मूल्यांकन' , lang)}`, selector: (row) => row.fda_id, sortable: true, center: true },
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
    {  name: `${getTranslation('Patient Phone/मरीज़ का फ़ोन' , lang)}`, selector: (row) => row.phone, sortable: true, center: true },
    {
       name: `${getTranslation('Status/स्थिति' , lang)}`,
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => (
        <span style={{ color: row.disabled ? "#999" : "#000" }}>
          <p className="badge bg-success p-2">FDA {row.status}</p>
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
            onClick={() => viewFDAFamily(row.fda_id)}
            title={getTranslation("View/देखना", lang)}
          />
          <TableActionButton
            type="edit"
            onClick={() => handleFDAindividualEdit(row.fda_id)}
            title={getTranslation("Edit/संपादन करना", lang)}
          />
            <TableActionButton
              type="delete"
              onClick={() =>
                confirmAndSoftDelete({
                  moduleKey: "fda",
                  branchId: selectedBranch,
                  row,
                  deleteUrl: `https://gks-yjdc.onrender.com/api/fda/delete-assessment/${row.fda_id}?branch_id=${selectedBranch}`,
                  lang,
                  onDeleted: (key) => {
                    setfdaData((prev) => prev.filter((r) => getCompletedRowKey(r) !== key));
                    setFilteredDataone((prev) => prev.filter((r) => getCompletedRowKey(r) !== key));
                  },
                })
              }
              title={getTranslation("Delete / हटाएँ", lang)}
            />
        </ActionButtonsGroup>
      ),
    },



  ];



  //Registered Patient data
  const [data, setData] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [stillLoading, setstillLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("Authorization");

    if (!selectedBranch) return; // avoid empty branch fetch
  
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
        const users = res.data || []; // <-- Corrected from res.users
  
        const formatted = users.map((user) => {
          const admitDate = user.recent_admit_date
            ? new Date(user.recent_admit_date)
            : null;
          const FDADate = user.recent_fda_date
            ? new Date(user.recent_fda_date)
            : null;


            let isFDACompleted = false;
          let userStatus = (
            <p className="badge bg-warning text-dark p-2">{getTranslation("Pending/लंबित",lang)}</p>
          );
          if (admitDate && FDADate && admitDate > FDADate) {
           isFDACompleted = true;
            userStatus = <p className="badge bg-success p-2">{getTranslation("Completed/पुरा होना।",lang)}</p>;
          }
  
          const dischargeStatus = user.discharge_status_text || "Unknown";
  
          return {
            id: user.user_id,
            gks_id: user.gks_id || "N/A",
            name: user.name,
            status: userStatus,
            isFDACompleted,
            dischargeStatus: user.discharge_status,
            dischargeStatusText: dischargeStatus,
            isReadmission: user.is_readmission,
            recent_fda_id: user.recent_fda_id,
          };
        });
  
        setTimeout(() => {
          setData(formatted);
          setFilteredData(formatted);
          setstillLoading(false);
        }, 1000); // optional delay
      })
      .catch((error) => {
        console.error("Error fetching FDA user data:", error);
        setstillLoading(true);
      });
  }, [selectedBranch]);
  


  //Close all modal handler
  const closePFAModal = () => {
    setModal(false);
    setviewDADataModal(false);
  };

  //Accepting fda form data state (default all 10 ASI rows to "No" so user only toggles "Yes" items)
  const defaultAddictionValues = fdaAdsiction.reduce((acc, { key }) => {
    acc[key] = "No";
    return acc;
  }, {});

  const initialFDAFormData = {
    addiction: {},
    remarks: "",
    prepared_by: "",
    dateOfAssessment: new Date(),
  };

  const [formData, setFormData] = useState(initialFDAFormData);
  const [draftTimestamp, setDraftTimestamp] = useState(null);
  const [currentFDAUserId, setCurrentFDAUserId] = useState(null);

  const handleRadioChange = (key, value) => {
    const normalizedValue = value === "Yes" || value === "हाँ" ? "Yes" : (value === "No" || value === "नहीं" ? "No" : value);
    setFormData((prev) => ({
      ...prev,
      addiction: {
        ...prev.addiction,
        [key]: normalizedValue,
      },
    }));
  };

  const handleAssesmentDateChange = (name, date) => {
    setFormData((prev) => ({
      ...prev,
      [name]: date,
    }));
  };


  //FDA data post/submit hanlder


  //Getting registred patient data into table row 
  const tableColumns = [
    {  name: `${getTranslation('GKS ID/GKS आईडी' , lang)}`, selector: (row) => row.gks_id, sortable: true, center: true },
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
                onClick={() => handleFDAPreFill(row.recent_fda_id)}
                title={getTranslation("Readmission FDA Form/पुनः प्रवेश FDA फॉर्म", lang)}
              />
            )}

            {row.dischargeStatus === 0 && row.isReadmission === 0 && (
              <TableActionButton
                type="create"
                onClick={() => createFDA(row.id)}
                title={getTranslation("Create FDA/एफडीए बनाएं", lang)}
              />
            )}
          </ActionButtonsGroup>
        );
      },
    }



  ];



  const createFDA = async (userId = null) => {
    setModal(true);
    const targetId = userId || currentFDAUserId;
    if (userId) setCurrentFDAUserId(userId);

    if (targetId) {
      const saved = loadDraft("fda", targetId);
      if (saved && saved.data) {
        setFormData(saved.data);
        setDraftTimestamp(saved.savedAt);
      } else {
        setFormData(initialFDAFormData);
        setDraftTimestamp(null);
      }

      const token = localStorage.getItem("Authorization");
      const branch_id = selectedBranch;
  
      try {
        const response = await fetch(`https://gks-yjdc.onrender.com/api/users/${targetId}?branch_id=${branch_id}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
        });
        const data = await response.json();
        if (!response.ok) throw new Error("User fetch failed");
  
        // ✅ store the user object
        setSelectedUser(data.data[0]); 
      } catch (error) {
        console.error("Fetch error:", error);
      }
    }
  };
  


  //WHO code useState
  const [selectedCodes, setSelectedCodes] = useState([]);
  const handleCheckboxChange = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : [...prev, code]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedCodes(mentalBehavioursData.map((item) => item.code));
    } else {
      setSelectedCodes([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const compulsoryFieldDefinitions = [
      {
        label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
        value: formData.dateOfAssessment,
      },
      {
        label: getTranslation("Prepared By / द्वारा तैयार", lang),
        value: formData.prepared_by,
      },
    ];

    if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
      return;
    }

    setIsLoading(true); // Start loader

    const normalizedAddiction = { ...defaultAddictionValues, ...(formData.addiction || {}) };

    const payload = {
      user_id: selectedUser?.user_id, // ✅ corrected
      date_of_assessment: formData.dateOfAssessment?.toISOString(),
      substance_type_id: 1,
      ...buildAsiBackendFields(
        Object.values(normalizedAddiction).filter((v) => v === "Yes").length
      ),
      remarks: formData.remarks,
      prepared_by: formData.prepared_by,
      ...normalizedAddiction,
    };
  
    try {
      const token = localStorage.getItem("Authorization");
      const branch_id = selectedBranch;
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/fda/create-assessment?branch_id=${branch_id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
          body: JSON.stringify(payload),
        }
      );
  
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setIsLoading(false);
        showApiErrorAlert(data, lang, getTranslation("FDA Creation Failed / एफडीए निर्माण विफल", lang));
        return;
      }
  
      setIsLoading(false);
      const userTargetId = selectedUser?.user_id || selectedUser?.id || currentFDAUserId;
      clearDraft("fda", userTargetId);
      setDraftTimestamp(null);
  
      Swal.fire({
        icon: "success",
        title: getTranslation("FDA Created Successfully/FDA सफलतापूर्वक बनाया गया",lang),
        text: getTranslation("The FDA assessment was submitted successfully./एफडीए मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया।",lang),
      }).then(() => setModal(false));
  
      console.log("FDA Data", data);
      console.log("FDA Payload", payload);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      Swal.fire({
        icon: "error",
        title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
        text: getTranslation("Failed to submit. Check console for error./सबमिट नहीं हो सका. कंसोल में एरर चेक करें.",lang),
      });
    }
  };
  


  //Re-Admission FDA Form Handler
  //🔧 Convert DD/MM/YYYY to Date Object:
  const parseDateString = (dateStr) => {
    if (!dateStr) return null;

    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
  };
  const [FDAEditData, setFDAEditData] = useState(null);
  const [FDAeditModal, setFDAeditModal] = useState(false);



//prefill readmission FDA 
const [FDAReadmissionModal, setFDAReadmissionModal] = useState(false);
  const handleFDAPreFill = async (recentFDAiD = null) => {
    setFDAReadmissionModal(true)
    if (typeof recentFDAiD === "object" && recentFDAiD !== null) {
      recentFDAiD = recentFDAiD.recent_fda_id;
    }

    if (!recentFDAiD) {
      console.error("Invalid recentFDAiD provided");
      return;
    }

    console.log("Recent FDA ID:", recentFDAiD);
    const token = localStorage.getItem("Authorization");

    try {
      const branch_id = selectedBranch; // make sure `selectedBranch` comes from your BranchContext
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/fda/assessment/${recentFDAiD}?branch_id=${branch_id}`,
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

      const latestAssessment = data?.data || data?.assessment || data;

      if (!latestAssessment) {
        console.warn("No assessment found for this FDA ID.");
        return;
      }

      setSelectedUser(latestAssessment);
      console.log("Selected User Assessment:", latestAssessment);

      setFDAEditData({
        user_id: latestAssessment.user_id,
        date_of_assessment: new Date(), // Always default readmission to current date

        addictionSeverity: {
          desire_to_quit: latestAssessment.desire_to_quit,
          lack_control: latestAssessment.lack_control,
          lack_responsibility: latestAssessment.lack_responsibility,
          time_purchasing_using: latestAssessment.time_purchasing_using,
          cravings: latestAssessment.cravings,
          relationship_problems: latestAssessment.relationship_problems,
          using_dangerously: latestAssessment.using_dangerously,
          losing_interest: latestAssessment.losing_interest,
          increasing_tolerance: latestAssessment.increasing_tolerance,
          experiencing_withdrawal: latestAssessment.experiencing_withdrawal,
          addiction_severity_rating: latestAssessment.addiction_severity_rating
        },
        remarks: latestAssessment.remarks,
        prepared_by: latestAssessment.prepared_by,
      });


      console.log(FDAEditData?.addictionSeverity)
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };


  //FDA Readmission Hanlder
  const handleFDAReadmission = async () => {
    const compulsoryFieldDefinitions = [
      {
        label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
        value: FDAEditData?.date_of_assessment,
      },
      {
        label: getTranslation("Prepared By / द्वारा तैयार", lang),
        value: FDAEditData?.prepared_by,
      },
    ];

    if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
      return;
    }

    setIsLoading(true); // Start loading

    const normalizedReadmAddiction = {
      ...defaultAddictionValues,
      ...(FDAEditData?.addictionSeverity || {}),
    };

    const payload = {
      user_id: FDAEditData.user_id,
      date_of_assessment: FDAEditData?.date_of_assessment || null,
      substance_type_id: 1,
      desire_to_quit: normalizedReadmAddiction.desire_to_quit || "No",
      lack_control: normalizedReadmAddiction.lack_control || "No",
      lack_responsibility: normalizedReadmAddiction.lack_responsibility || "No",
      time_purchasing_using: normalizedReadmAddiction.time_purchasing_using || "No",
      cravings: normalizedReadmAddiction.cravings || "No",
      relationship_problems: normalizedReadmAddiction.relationship_problems || "No",
      using_dangerously: normalizedReadmAddiction.using_dangerously || "No",
      losing_interest: normalizedReadmAddiction.losing_interest || "No",
      increasing_tolerance: normalizedReadmAddiction.increasing_tolerance || "No",
      experiencing_withdrawal: normalizedReadmAddiction.experiencing_withdrawal || "No",
      ...buildAsiBackendFields(
        Object.values(normalizedReadmAddiction).filter((v) => v === "Yes").length
      ),
      remarks: FDAEditData?.remarks || "",
      prepared_by: FDAEditData?.prepared_by || ""
    };

    try {
      const branch_id = selectedBranch;
      const token = localStorage.getItem("Authorization");
      const response = await fetch(`https://gks-yjdc.onrender.com/api/fda/create-assessment?branch_id=${branch_id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            `${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setIsLoading(false);
        showApiErrorAlert(data, lang, getTranslation("FDA Readmission Failed / एफडीए पुनः प्रवेश विफल", lang));
        return;
      }

      setIsLoading(false);
      Swal.fire({
        icon: "success",
        title: getTranslation("FDA Readmission Created Successfully/FDA पुनः प्रवेश सफलतापूर्वक बनाया गया",lang),
        text: getTranslation("The FDA Reassessment was submitted successfully./FDA पुनः प्रवेश सफलतापूर्वक बनाया गया",lang),
      }).then(() => {
        // This runs after the user clicks "OK"
        setFDAReadmissionModal(false);
      });
      console.log("FAD Readmission Data", data);
      console.log("FAD Readmission Payload", payload);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      Swal.fire({
        icon: "error",
        title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
        text: getTranslation("Failed to submit. Check console for error./सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
      });
    }
  }


  //close view data modal
  const closeUserViewModal = () => {
    setFDAeditModal(false);
    setFDAReadmissionModal(false);
  };

  const [viewFDAData, setviewFDAData] = useState(null)
  const [viewFDADataModal, setviewDADataModal] = useState(false);

  useBilingualCreate(modal, formData, setFormData, lang);
  useBilingualEdit(FDAeditModal || FDAReadmissionModal, FDAEditData, setFDAEditData, lang, "fda");
  useBilingualView(viewFDADataModal, viewFDAData, setviewFDAData, lang, "fda_view");
  const viewFDAFamily = async (FDAID) => {
    if (typeof FDAID === "object" && FDAID !== null) {
      FDAID = FDAID.fda_id || FDAID.id;
    }

    if (!FDAID) {
      console.error("Invalid FDA ID provided");
      return;
    }

    setviewFDAData(null);
    setviewDADataModal(true);
    setIsLoading(true);
    const token = localStorage.getItem("Authorization");

    try {
      const branch_id = selectedBranch;
      let response = await fetch(
        `https://gks-yjdc.onrender.com/api/fda/assessment/${FDAID}?branch_id=${branch_id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
        }
      );

      let data = await response.json();

      if (!response.ok || (!data?.data && !data?.assessment)) {
        const fallback = await fetch(
          `https://gks-yjdc.onrender.com/api/fda/assessment/${FDAID}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `${token}`,
            },
          }
        );
        if (fallback.ok) {
          data = await fallback.json();
        }
      }

      const ViewFdaDataEntry = data?.assessment || data?.data || null;

      if (ViewFdaDataEntry) {
        setviewFDAData(ViewFdaDataEntry);
      }
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };


    // ASI (Severity Scale Breakdown) helper & renderer
    const ASI_SCALE_ROWS = [
      {
        min: 0,
        max: 1,
        range: "0-1",
        diagnose: "No Real Problem / कोई वास्तविक समस्या नहीं",
        action: "Treatment is not Indicated / उपचार की आवश्यकता नहीं है",
        textColor: "#15803d",
        bgColor: "#dcfce7",
      },
      {
        min: 2,
        max: 3,
        range: "2-3",
        diagnose: "Slight Problem / हल्की समस्या",
        action: "Treatment is not Probably Necessary / संभवतः उपचार आवश्यक नहीं है",
        textColor: "#0369a1",
        bgColor: "#e0f2fe",
      },
      {
        min: 4,
        max: 5,
        range: "4-5",
        diagnose: "Moderate Problem / मध्यम समस्या",
        action: "A Treatment Plan Should be Considered / उपचार योजना पर विचार किया जाना चाहिए",
        textColor: "#b45309",
        bgColor: "#fef3c7",
      },
      {
        min: 6,
        max: 7,
        range: "6-7",
        diagnose: "Considerable Difficulty / काफी कठिनाई",
        action: "Begin A Treatment Plan / उपचार योजना शुरू करें",
        textColor: "#c2410c",
        bgColor: "#ffedd5",
      },
      {
        min: 8,
        max: 10,
        range: "8-10",
        diagnose: "Extreme Problem / अत्यधिक समस्या",
        action: "Treatment is Vital / उपचार अत्यंत आवश्यक है",
        textColor: "#b91c1c",
        bgColor: "#fee2e2",
      },
    ];

    const getAsiScaleMatch = (score) => {
      const n = Math.max(0, Math.min(10, Number(score) || 0));
      return ASI_SCALE_ROWS.find((row) => n >= row.min && n <= row.max) || ASI_SCALE_ROWS[0];
    };

    const buildAsiBackendFields = (score) => {
      const count = Math.max(0, Math.min(10, Number(score) || 0));
      const matched = getAsiScaleMatch(count);
      return {
        addiction_severity_rating: count,
        asi_total_count: count,
        diagnose: getTranslation(matched.diagnose, "en"),
        action: getTranslation(matched.action, "en"),
      };
    };

    const getAsiScoreFromViewData = (rec) => {
      if (!rec) return 0;
      const keys = [
        "desire_to_quit",
        "lack_control",
        "lack_responsibility",
        "time_purchasing_using",
        "cravings",
        "relationship_problems",
        "using_dangerously",
        "losing_interest",
        "increasing_tolerance",
        "experiencing_withdrawal",
      ];
      const yesCount = keys.filter((k) => rec[k] === "Yes" || rec[k] === "हाँ").length;
      if (yesCount > 0) return yesCount;
      if (rec.asi_total_count !== null && rec.asi_total_count !== undefined && rec.asi_total_count !== "") {
        const parsedAsi = Number(rec.asi_total_count);
        if (Number.isFinite(parsedAsi) && parsedAsi >= 0) return parsedAsi;
      }
      const numericRating = Number(rec.addiction_severity_rating);
      return Number.isFinite(numericRating) && numericRating >= 0 ? numericRating : 0;
    };

    const renderAsiResultSection = (score) => {
      const numericScore = Math.max(0, Math.min(10, Number(score) || 0));
      const matched = getAsiScaleMatch(numericScore);
      return (
        <div
          className="mt-3 mb-2 p-3 rounded-3 border bg-white"
          style={{ pageBreakInside: "avoid", breakInside: "avoid" }}
        >
          <div className="row g-3 align-items-end mb-3">
            <div className="col-md-3 col-sm-6">
              <Label className="fw-semibold text-dark mb-1" style={{ fontSize: "13px" }}>
                {getTranslation("ASI Total Count / कुल स्कोर", lang)}
              </Label>
              <Input
                type="text"
                readOnly
                value={`${numericScore} / 10`}
                className="form-control fw-bold text-center"
                style={{
                  backgroundColor: matched.bgColor,
                  color: matched.textColor,
                  borderColor: matched.textColor,
                }}
              />
            </div>
            <div className="col-md-4 col-sm-6">
              <Label className="fw-semibold text-dark mb-1" style={{ fontSize: "13px" }}>
                {getTranslation("Diagnose / निदान", lang)}
              </Label>
              <Input
                type="text"
                readOnly
                value={getTranslation(matched.diagnose, lang)}
                className="form-control fw-semibold"
                style={{
                  backgroundColor: matched.bgColor,
                  color: matched.textColor,
                  borderColor: matched.textColor,
                }}
              />
            </div>
            <div className="col-md-5 col-sm-12">
              <Label className="fw-semibold text-dark mb-1" style={{ fontSize: "13px" }}>
                {getTranslation("Action / अनुशंसित कार्रवाई", lang)}
              </Label>
              <Input
                type="text"
                readOnly
                value={getTranslation(matched.action, lang)}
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
                    colSpan="3"
                    className="text-center fw-bold py-2"
                    style={{ backgroundColor: "#fef08a", color: "#1e293b" }}
                  >
                    {getTranslation("ASI (Severity Scale Breakdown) / एएसआई (गंभीरता पैमाना विवरण)", lang)}
                  </th>
                </tr>
                <tr style={{ backgroundColor: "#f1f5f9" }}>
                  <th style={{ width: "16%" }}>{getTranslation("Rating / रेटिंग", lang)}</th>
                  <th style={{ width: "36%" }}>{getTranslation("Diagnose / निदान", lang)}</th>
                  <th style={{ width: "48%" }}>{getTranslation("Action / कार्रवाई", lang)}</th>
                </tr>
              </thead>
              <tbody>
                {ASI_SCALE_ROWS.map((row) => {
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
                      <td>{row.range}</td>
                      <td>{getTranslation(row.diagnose, lang)}</td>
                      <td>{getTranslation(row.action, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </div>
      );
    };

   //PDf view download pdf code handler
    const [pfaDownload, setpfaDownload] = useState(false);
    const handleDownloadPDF = () => {
      const element = pdfRef.current;
      setpfaDownload(true);
  
      // Add a temporary class to scale fonts if needed
      element.classList.add("pdf-scale");
  
      const patientName = viewFDAData?.name || viewFDAData?.patient_name || "Patient";
      const gksId = viewFDAData?.gks_id || viewFDAData?.custom_code || viewFDAData?.uid || viewFDAData?.user_id || "";
      const safeName = String(patientName).trim().replace(/\s+/g, "_");
      const safeId = String(gksId).trim().replace(/\s+/g, "_");

      const opt = {
        margin: [8, 8, 8, 8], // top, left, bottom, right (mm)
        filename: `patient_${safeName}_${safeId || "fda_report"}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          scrollY: 0,
          windowWidth: 1024,
        },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] },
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



    //Edit individual FDA assessment form handler
    const handleFDAindividualEdit = async (editFDAID = null) => {
      setFDAeditModal(true)
      if (typeof editFDAID === "object" && editFDAID !== null) {
        editFDAID = editFDAID.fda_id;
      }
  
      if (!editFDAID) {
        console.error("Invalid editFDAID provided");
        return;
      }
  
      console.log("FDA ID For Edit:", editFDAID);
      const token = localStorage.getItem("Authorization");
  
      try {
        const branch_id = selectedBranch; // make sure `selectedBranch` comes from your BranchContext
        const response = await fetch(
          `https://gks-yjdc.onrender.com/api/fda/assessment/${editFDAID}?branch_id=${branch_id}`,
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
  
        const latestAssessment = data?.data || data?.assessment || data;
  
        if (!latestAssessment) {
          console.warn("No assessment found for this FDA ID.");
          return;
        }
  
        setSelectedUser(latestAssessment);
        console.log("Selected FDA User Assessment for edit:", latestAssessment);
  
        setFDAEditData({
          user_id: latestAssessment.user_id,
          date_of_assessment: latestAssessment.date_of_assessment
            ? parseDateString(latestAssessment.date_of_assessment)
            : "",
  
          addictionSeverity: {
            desire_to_quit: latestAssessment.desire_to_quit,
            lack_control: latestAssessment.lack_control,
            lack_responsibility: latestAssessment.lack_responsibility,
            time_purchasing_using: latestAssessment.time_purchasing_using,
            cravings: latestAssessment.cravings,
            relationship_problems: latestAssessment.relationship_problems,
            using_dangerously: latestAssessment.using_dangerously,
            losing_interest: latestAssessment.losing_interest,
            increasing_tolerance: latestAssessment.increasing_tolerance,
            experiencing_withdrawal: latestAssessment.experiencing_withdrawal,
            addiction_severity_rating: latestAssessment.addiction_severity_rating
          },
          remarks: latestAssessment.remarks,
          prepared_by: latestAssessment.prepared_by,
        });
  
  
        console.log(FDAEditData?.addictionSeverity)
      } catch (error) {
        console.error("Fetch error:", error);
      }
    };


    //Update individual FDA assessment form hanlder
    const handleFDAindividualAssessment = async () => {
      if (!viewFDAData?.fda_id) {
        console.error("FDA ID is not available yet.");
        return;
      }

      const compulsoryFieldDefinitions = [
        {
          label: getTranslation("Prepared By / द्वारा तैयार", lang),
          value: FDAEditData?.prepared_by,
        },
      ];

      if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
        return;
      }
    
      console.log("FDAEditData.fda_id:", viewFDAData.fda_id);
      setIsLoading(true);

      const normalizedEditAddiction = {
        ...defaultAddictionValues,
        ...(FDAEditData?.addictionSeverity || {}),
      };
  
      const payload = {
        // user_id: FDAEditData.user_id,
        // date_of_assessment: FDAEditData?.date_of_assessment || null,
        // substance_type_id: 1,
        desire_to_quit: normalizedEditAddiction.desire_to_quit || "No",
        lack_control: normalizedEditAddiction.lack_control || "No",
        lack_responsibility: normalizedEditAddiction.lack_responsibility || "No",
        time_purchasing_using: normalizedEditAddiction.time_purchasing_using || "No",
        cravings: normalizedEditAddiction.cravings || "No",
        relationship_problems: normalizedEditAddiction.relationship_problems || "No",
        using_dangerously: normalizedEditAddiction.using_dangerously || "No",
        losing_interest: normalizedEditAddiction.losing_interest || "No",
        increasing_tolerance: normalizedEditAddiction.increasing_tolerance || "No",
        experiencing_withdrawal: normalizedEditAddiction.experiencing_withdrawal || "No",
        ...buildAsiBackendFields(
          Object.values(normalizedEditAddiction).filter((v) => v === "Yes").length
        ),
        remarks: FDAEditData?.remarks || "",
        prepared_by: FDAEditData?.prepared_by || ""
      };
  
      try {

        const branch_id = selectedBranch; // make sure `selectedBranch` comes from your BranchContext

        const token = localStorage.getItem("Authorization");
        const response = await fetch(`https://gks-yjdc.onrender.com/api/fda/update-assessment/${viewFDAData.fda_id}?branch_id=${branch_id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization:
              `${token}`,
          },
          body: JSON.stringify(payload),
        });
  
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          setIsLoading(false);
          showApiErrorAlert(data, lang, getTranslation("FDA Update Failed / एफडीए अद्यतन विफल", lang));
          return;
        }

        setIsLoading(false);
        Swal.fire({
          icon: "success",
          title: getTranslation("FDA Update Successfully!/FDA अद्यतन सफलतापूर्वक!",lang),
          text: getTranslation("FDA has been update successfully!/एफडीए को सफलतापूर्वक अद्यतन किया गया है!",lang),
        }).then(() => {
          // This runs after the user clicks "OK"
          setFDAeditModal(false);
        });
        console.log("FAD Update Data", data);
        console.log("FAD Update Payload", payload);
      } catch (err) {
        console.error(err);
        setIsLoading(false);
        Swal.fire({
          icon: "error",
          title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
          text: getTranslation("Failed to submit. Check console for error./सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
        });
      }
    }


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
                        data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "fda", selectedBranch))}
                        columns={tableColumns}
                        filename="FDA_Registration_List"
                        title={getTranslation("First Dependency Assessment Registration List / प्रथम निर्भरता मूल्यांकन पंजीकरण सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "fda", selectedBranch))}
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


      {/* All register data list table start */}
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
                      title={getTranslation("All First Dependency Assessment Data List/सभी प्रथम निर्भरता मूल्यांकन डेटा सूची",lang)}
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
                          value={searchTextone}
                          onChange={handleSearchChangeone}
                        />
                        <span className="input-group-text">
                          <i className="fa fa-search"></i>
                        </span>
                      </InputGroup>
                    </div>
                    <div className="col-md-7 col-12 d-flex justify-content-md-end justify-content-start">
                      <TableExportButtons
                        data={filterSoftDeletedRows(filteredDataone, "fda", selectedBranch)}
                        columns={tableColumnsFDAList}
                        filename="All_FDA_Assessment_List"
                        title={getTranslation("All First Dependency Assessment Data List / सभी प्रथम निर्भरता मूल्यांकन डेटा सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterSoftDeletedRows(filteredDataone, "fda", selectedBranch)}
                      columns={tableColumnsFDAList}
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
      {/* All register data list table end */}

      {/* FDA   */}
      <CommonModal
        isOpen={modal}
        title={getTranslation(fda,lang)}
        toggler={closePFAModal}
        maxWidth="1200px"
      >
        <DraftNoticeBanner
          draftTimestamp={draftTimestamp}
          formKey="fda"
          targetId={selectedUser?.user_id || selectedUser?.id || currentFDAUserId}
          onDiscard={() => {
            setFormData(initialFDAFormData);
            setDraftTimestamp(null);
          }}
        />
        <Form className="theme-form" noValidate onSubmit={handleSubmit}>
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

          <div className="row px-3 pt-4 pb-3">
            {/*Date of Assessment section/परीक्षण की तारीख :*/}
            <div className="col-md-6">
              <FormGroup className="form-group row">
                <Label className="col-sm-12 col-form-label  col-xl-6">
                  {getTranslation(dateOfAssessment,lang)}
                </Label>
                <Col xl="5" sm="12">
                  <div className="input-group">
                    <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                      className="form-control digits"
                      selected={safeDate(formData.dateOfAssessment)}
                      onChange={(date) =>
                        handleAssesmentDateChange(
                          "dateOfAssessment",
                          date
                        )
                      }
                    />
                  </div>
                </Col>
              </FormGroup>
            </div>


          </div>

          {/* <div className="col-md-12 p-3 table-responsive">
            <Table bordered>
              <thead>
                <tr>
                  <th>{getTranslation(tableNumber,lang)}</th>
                  <th style={{ width: "10%" }}>{getTranslation("WHO Code/डब्ल्यूएचओ कोड",lang)}</th>
                  <th>{getTranslation(mentalBehaviour,lang)}</th>
                  <th>
            <input
              type="checkbox"
              checked={
                selectedCodes.length === mentalBehavioursData.length &&
                mentalBehavioursData.length > 0
              }
              onChange={handleSelectAll}
            />
          </th>
                </tr>
              </thead>
              <tbody>
        {mentalBehavioursData.map(({ code, english, hindi, index }) => (
          <tr key={code}>
            <td>
              <input
                type="checkbox"
                checked={selectedCodes.includes(code)}
                onChange={() => handleCheckboxChange(code)}
              />
            </td>
            <td>{index}</td>
            <td>{code}</td>
            <td>
              <div>{getTranslation(english, lang)}</div>
              <div className="text-muted">
                {getTranslation(hindi, lang)}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
            </Table>
          </div> */}
          <div className="col-md-12 p-3 table-responsive">
  <Table bordered>
    <thead>
      <tr>
        {/* SR No */}
        <th>{getTranslation(tableNumber, lang)}</th>

        {/* WHO Code */}
        <th style={{ width: "15%" }}>
          {getTranslation("WHO Code/डब्ल्यूएचओ कोड", lang)}
        </th>

        {/* Mental & Behavioral Disorders */}
        <th>
          {getTranslation(
            "Mental and behavioral disorders due to psychoactive substance use",
            lang
          )}
        </th>

        {/* Select All Checkbox */}
        <th style={{ width: "8%", textAlign: "center" }}>
          <input
            type="checkbox"
            checked={
              selectedCodes.length === mentalBehavioursData.length &&
              mentalBehavioursData.length > 0
            }
            onChange={handleSelectAll}
          />
        </th>
      </tr>
    </thead>

    <tbody>
      {mentalBehavioursData.map(({ code, english, hindi, index }) => (
        <tr key={code}>
          {/* SR No */}
          <td>{index}</td>

          {/* WHO Code */}
          <td>{code}</td>

          {/* Description */}
          <td>
            <div>{getTranslation(english, lang)}</div>
            <div className="text-muted">
              {getTranslation(hindi, lang)}
            </div>
          </td>

          {/* Checkbox */}
          <td style={{ textAlign: "center" }}>
            <input
              type="checkbox"
              checked={selectedCodes.includes(code)}
              onChange={() => handleCheckboxChange(code)}
            
            />
          </td>
        </tr>
      ))}
    </tbody>
  </Table>
</div>




          <div className="col-md-12 p-3 table-responsive">
            <Table bordered>
              <thead>
                <tr>
                  <th>{getTranslation(tableNumber2,lang)}</th>
                  <th>{getTranslation(addictionSeverity,lang)}</th>
                  <th>{getTranslation(yes1,lang)}</th>
                  <th>{getTranslation(no1,lang)}</th>
                </tr>
              </thead>
              <tbody>
                {fdaAdsiction.map(({ key, label }, index) => (
                  <tr key={key}>
                    <td>{index + 1}</td>
                    <td>{getTranslation(label,lang)}</td>
                    {[getTranslation("Yes/हाँ",lang), getTranslation("No/नहीं",lang)].map((value) => {
                      const isYes = value.startsWith("Yes") || value.includes("हाँ");
                      const rawValue = isYes ? "Yes" : "No";
                      const inputId = `addiction_${key}_${rawValue}`;
                      const isChecked = formData.addiction?.[key] === rawValue || formData.addiction?.[key] === value;
                      return (
                        <td key={inputId} className="radio radio-primary">
                          <Input
                            id={inputId}
                            type="radio"
                            className="form-check-input"
                            name={`addiction_${key}`}
                            value={rawValue}
                            checked={isChecked}
                            onChange={() => handleRadioChange(key, rawValue)}
                          />
                          <Label className="form-check-label" for={inputId}>{value}</Label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </Table>
            {renderAsiResultSection(
              Object.values(formData.addiction || {}).filter((v) => v === "Yes").length
            )}
          </div>
          <div className="col-md-12 px-2">
            <FormGroup className="mb-4 mt-4">
              <Label>{getTranslation(Remarks,lang)}</Label>
              <Input
                type="text"
                className="form-control"
                rows="3"
                name="remarks"
                value={formData.remarks}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, remarks: e.target.value }))
                }
              />
            </FormGroup>
          </div>
          <div className="col-md-12 px-2">
            <FormGroup className="mb-4 mt-4">
              <Label>{getTranslation(prepared,lang)}</Label>
              <Input
                type="text"
                className="form-control"
                rows="3"
                name="prepared_by"
                value={formData.prepared_by}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, prepared_by: e.target.value }))
                }
              />
            </FormGroup>
          </div>

          {/* Submit Button & Save Draft */}
          <div className="d-flex align-items-center gap-3 px-2 pb-3 flex-wrap">
            <SaveDraftButton
              formKey="fda"
              targetId={selectedUser?.user_id || selectedUser?.id || currentFDAUserId}
              formData={formData}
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
                getTranslation("Create FDA/एफडीए बनाएं",lang)
              )}
            </Button>
          </div>
        </Form>
      </CommonModal>

      {/* Readmission FDA Edit Modal */}
      <CommonModal
        isOpen={FDAReadmissionModal}
        title={getTranslation("Readmission PFA/पुनः प्रवेश पीएफए",lang)}
        toggler={closeUserViewModal}
        maxWidth="1200px"
      >
        {FDAEditData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={FDAEditData} />
          </div>
        )}
        <form noValidate onSubmit={(e) => {
          e.preventDefault();
          handleFDAReadmission();
        }}>
          <div className="row px-3 pt-4 pb-3">

            <div className="col-md-6">
              <FormGroup className="form-group row">
                <Label className="col-sm-12 col-form-label col-xl-6">
                  Date of Assessment
                </Label>
                <Col xl="5" sm="12">
                  <div className="input-group">
                    <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                      className="form-control digits"
                      selected={safeDate(FDAEditData?.date_of_assessment)}
                      onChange={(date) =>
                        setFDAEditData((prev) => ({
                          ...prev,
                          date_of_assessment: date,
                        }))
                      }
                    />
                  </div>
                </Col>
              </FormGroup>
            </div>
          </div>

          <div className="col-md-12 p-3 table-responsive">
            <Table bordered>
              <thead>
                <tr>
                  <th>{getTranslation(tableNumber2,lang)}</th>
                  <th>{getTranslation(addictionSeverity,lang)}</th>
                  <th>{getTranslation(yes1,lang)}</th>
                  <th>{getTranslation(no1,lang)}</th>
                </tr>
              </thead>
              <tbody>
                {fdaAdsiction.map(({ key, label }, index) => (
                  <tr key={key}>
                    <td>{index + 1}</td>
                    <td>{getTranslation(label,lang)}</td>
                    {[getTranslation("Yes/हाँ",lang), getTranslation("No/नहीं",lang)].map((value) => {
                      const isYes = value.startsWith("Yes") || value.includes("हाँ");
                      const rawValue = isYes ? "Yes" : "No";
                      const inputId = `readmission_addiction_${key}_${rawValue}`;
                      const currentValue = FDAEditData?.addictionSeverity?.[key] || "";
                      const isChecked = currentValue === rawValue || currentValue === value;

                      return (
                        <td key={inputId} className="radio radio-primary">
                          <Input
                            id={inputId}
                            type="radio"
                            name={`readmission_addiction_${key}`}
                            value={rawValue}
                            checked={isChecked}
                            onChange={() =>
                              setFDAEditData((prev) => ({
                                ...prev,
                                addictionSeverity: {
                                  ...prev.addictionSeverity,
                                  [key]: rawValue,
                                },
                              }))
                            }
                          />
                          <Label for={inputId}>{value}</Label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </Table>
            {renderAsiResultSection(
              Object.values(FDAEditData?.addictionSeverity || {}).filter((v) => v === "Yes").length
            )}
          </div>

          <div className="col-md-12">
            <FormGroup className="mb-4 mt-4">
              <Label>{getTranslation("Remarks/टिप्पणी",lang)}</Label>
              <Input
                type="text"
                className="form-control"
                value={FDAEditData?.remarks || ""}
                onChange={(e) =>
                  setFDAEditData((prev) => ({ ...prev, remarks: e.target.value }))
                }
              />
            </FormGroup>
          </div>

          <div className="col-md-12">
            <FormGroup className="mb-4 mt-4">
              <Label>{getTranslation("Prepared By/द्वारा तैयार",lang)}</Label>
              <Input
                type="text"
                className="form-control"
                value={FDAEditData?.prepared_by || ""}
                onChange={(e) =>
                  setFDAEditData((prev) => ({
                    ...prev,
                    prepared_by: e.target.value,
                  }))
                }
              />
            </FormGroup>
          </div>

          {/* Submit Button */}
          <div className="d-flex gap-3">
            <Button color="primary" type="submit" disabled={isLoading}>
              {isLoading ? (
                <span
                  className="spinner-border spinner-border-sm"
                  role="status"
                  aria-hidden="true"
                ></span>
              ) : (
                getTranslation("Recreate FDA/एफडीए का पुनर्निर्माण",lang)
              )}
            </Button>
          </div>

        </form>
      </CommonModal>


      {/* View FDA data into modal start */}
      <CommonModal
        isOpen={viewFDADataModal}
        title={getTranslation("First Dependency Assessment / प्रथम निर्भरता मूल्यांकन", lang)}
        toggler={closePFAModal}
        maxWidth="1100px"
      >
        <div className="p-3 p-md-4 print-area" ref={pdfRef} style={{ background: "#f8fafc" }}>
          {isLoading ? (
            <ModalLoading message={getTranslation("Loading FDA details... / विवरण लोड हो रहा है...", lang)} />
          ) : viewFDAData ? (
            <div>
              <PatientViewHeader data={viewFDAData} />

              {/* Card 1: Patient & Admission Details */}
              <div
                className="card shadow-sm border-0 mb-4"
                style={{
                  borderRadius: "14px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  pageBreakInside: "avoid",
                  breakInside: "avoid",
                }}
              >
                <div
                  className="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between"
                  style={{
                    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                    borderLeft: "5px solid #d56337",
                  }}
                >
                  <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "15px" }}>
                    👤 {getTranslation("Patient & Admission Details / रोगी एवं प्रवेश विवरण", lang)}
                  </h6>
                  <Badge color="light" className="text-muted border px-2 py-1">
                    GKS ID: {viewFDAData.user_gks_id || viewFDAData.entry_gks_id || "-"}
                  </Badge>
                </div>
                <div className="card-body p-3 p-md-4">
                  <div className="row g-3">
                    <div className="col-12 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Name/नाम", lang)}
                        </div>
                        <div className="fw-semibold text-dark text-capitalize mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.name || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Relative Name/रिश्तेदार का नाम", lang)}
                        </div>
                        <div className="fw-semibold text-dark text-capitalize mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.relative_name || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Gender/लिंग", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.gender || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Phone/फ़ोन", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          📞 {viewFDAData.phone || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Email/ईमेल", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          ✉️ {viewFDAData.email || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-sm-6 col-lg-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Visit No/विज़िट नं.", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          #{viewFDAData.visit_no || "1"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Substance & Assessment Criteria */}
              <div
                className="card shadow-sm border-0 mb-4"
                style={{
                  borderRadius: "14px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  pageBreakInside: "avoid",
                  breakInside: "avoid",
                }}
              >
                <div
                  className="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between"
                  style={{
                    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                    borderLeft: "5px solid #d56337",
                  }}
                >
                  <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "15px" }}>
                    🧪 {getTranslation("Substance & Assessment Criteria / पदार्थ एवं मूल्यांकन मानदंड", lang)}
                  </h6>
                </div>
                <div className="card-body p-3 p-md-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Substance Type/पदार्थ का प्रकार", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.substance_description || "-"} {viewFDAData.substance_code ? `(${viewFDAData.substance_code})` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-md-6">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Addiction Severity/लत की गंभीरता", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          <Badge color="warning" className="text-dark">
                            {viewFDAData.addiction_severity_rating || "-"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Desire to Quit/छोड़ने की इच्छा", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.desire_to_quit || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Lack of Control/नियंत्रण का अभाव", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.lack_control || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Lack of Responsibility/जिम्मेदारी का अभाव", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.lack_responsibility || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Time Spent Using/उपयोग में बिताया गया समय", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.time_purchasing_using || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Cravings/लालसा", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.cravings || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Relationship Problems/रिश्ते की समस्याएं", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.relationship_problems || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Using Dangerously/खतरनाक तरीके से उपयोग करना", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.using_dangerously || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Losing Interest/रुचि खोना", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.losing_interest || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-6 col-md-4">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Increasing Tolerance/सहनशीलता में वृद्धि", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.increasing_tolerance || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-md-6">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Experiencing Withdrawal/वापसी का अनुभव", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.experiencing_withdrawal || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-md-6">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Remarks/टिप्पणी", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.remarks || "-"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ASI Severity Scale Breakdown */}
              <div className="mb-4" style={{ pageBreakInside: "avoid", breakInside: "avoid" }}>
                {renderAsiResultSection(getAsiScoreFromViewData(viewFDAData))}
              </div>

              {/* Card 3: Administrative details */}
              <div
                className="card shadow-sm border-0 mb-4"
                style={{
                  borderRadius: "14px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  pageBreakInside: "avoid",
                  breakInside: "avoid",
                }}
              >
                <div
                  className="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between"
                  style={{
                    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                    borderLeft: "5px solid #d56337",
                  }}
                >
                  <h6 className="fw-bold text-dark mb-0" style={{ fontSize: "15px" }}>
                    📝 {getTranslation("Administrative & Staff Details / प्रशासनिक एवं स्टाफ विवरण", lang)}
                  </h6>
                </div>
                <div className="card-body p-3 p-md-4">
                  <div className="row g-3">
                    <div className="col-12 col-sm-6 col-lg-3">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Prepared By/द्वारा तैयार", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.prepared_by || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-lg-3">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Assessment Date/मूल्यांकन तिथि", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          📅 {viewFDAData.date_of_assessment ? new Date(viewFDAData.date_of_assessment).toLocaleDateString() : "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-lg-3">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Created By/के द्वारा बनाई गई", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          {viewFDAData.created_by_name || "-"}
                        </div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-lg-3">
                      <div className="p-2 px-3 rounded-3 bg-light border">
                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                          {getTranslation("Status/स्थिति", lang)}
                        </div>
                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                          <Badge color="light" className="text-dark border">
                            {viewFDAData.status || "-"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-5">
              <p className="text-muted mb-0">
                {getTranslation("No data available/कोई डेटा मौजूद नहीं", lang)}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <ModalActionButtons
          onClose={closePFAModal}
          onPrint={handlePrint}
          onDownload={handleDownloadPDF}
          isDownloading={pfaDownload}
          downloadText={getTranslation("Download PDF / डाउनलोड करें", lang)}
        />
      </CommonModal>
      {/* View FDA data into modal end */}


      {/* Edit FDA individual form data start */}
      <CommonModal
        isOpen={FDAeditModal}
        title={getTranslation("Edit First Dependency Assessment (FDA)/प्रथम निर्भरता मूल्यांकन (FDA) संपादित करें",lang)}
        toggler={closeUserViewModal}
        maxWidth="1200px"
      >
        {FDAEditData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={FDAEditData} />
          </div>
        )}
        <form noValidate onSubmit={(e) => {
          e.preventDefault();
          handleFDAindividualAssessment();
           
        }}>
          <div className="row px-3 pt-4 pb-3">

            <div className="col-md-6">
              <FormGroup className="form-group row">
                <Label className="col-sm-12 col-form-label col-xl-6">
                  {getTranslation("Date of Assessment/मूल्यांकन की तिथि",lang)}
                </Label>
                <Col xl="5" sm="12">
                  <div className="input-group">
                    <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                      className="form-control digits"
                      selected={safeDate(FDAEditData?.date_of_assessment)}
                      onChange={(date) =>
                        setFDAEditData((prev) => ({
                          ...prev,
                          date_of_assessment: date,
                        }))
                      }
                    />
                  </div>
                </Col>
              </FormGroup>
            </div>
          </div>

          <div className="col-md-12 p-3 table-responsive">
            <Table bordered>
              <thead>
                <tr>
                  <th>{getTranslation(tableNumber2,lang)}</th>
                  <th>{getTranslation(addictionSeverity,lang)}</th>
                  <th>{getTranslation(yes1,lang)}</th>
                  <th>{getTranslation(no1,lang)}</th>
                </tr>
              </thead>
              <tbody>
                {fdaAdsiction.map(({ key, label }, index) => (
                  <tr key={key}>
                    <td>{index + 1}</td>
                    <td>{getTranslation(label,lang)}</td>
                    {[
                      { label: getTranslation("Yes/हाँ", lang), rawValue: "Yes" },
                      { label: getTranslation("No/नहीं", lang), rawValue: "No" },
                    ].map(({ label: displayLabel, rawValue }) => {
                      const inputId = `addiction_${key}_${rawValue}_edit`;
                      const currentValue = FDAEditData?.addictionSeverity?.[key] || "";

                      return (
                        <td key={inputId} className="radio radio-primary">
                          <Input
                            id={inputId}
                            type="radio"
                            name={`addiction_${key}_edit`}
                            value={rawValue}
                            checked={currentValue === rawValue}
                            onChange={() =>
                              setFDAEditData((prev) => ({
                                ...prev,
                                addictionSeverity: {
                                  ...prev.addictionSeverity,
                                  [key]: rawValue,
                                },
                              }))
                            }
                          />
                          <Label for={inputId}>{displayLabel}</Label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </Table>
            {renderAsiResultSection(
              Object.values(FDAEditData?.addictionSeverity || {}).filter((v) => v === "Yes").length
            )}
          </div>

          <div className="col-md-12 px-3">
            <FormGroup className="mb-4 mt-4">
              <Label>{getTranslation("Remarks/टिप्पणी",lang)}</Label>
              <Input
                type="text"
                className="form-control"
                value={FDAEditData?.remarks || ""}
                onChange={(e) =>
                  setFDAEditData((prev) => ({ ...prev, remarks: e.target.value }))
                }
              />
            </FormGroup>
          </div>

          <div className="col-md-12 px-3">
            <FormGroup className="mb-4 mt-4">
            <Label>{getTranslation("Prepared By/द्वारा तैयार",lang)}</Label>
              <Input
                type="text"
                className="form-control"
                value={FDAEditData?.prepared_by || ""}
                onChange={(e) =>
                  setFDAEditData((prev) => ({
                    ...prev,
                    prepared_by: e.target.value,
                  }))
                }
              />
            </FormGroup>
          </div>

          {/* Submit Button */}
          <div className="d-flex gap-3 px-3 pt-3 pb-3">
            <Button color="primary" type="submit" disabled={isLoading}>
              {isLoading ? (
                <span
                  className="spinner-border spinner-border-sm"
                  role="status"
                  aria-hidden="true"
                ></span>
              ) : (
                getTranslation("First Dependency Assessment (FDA) Update/प्रथम निर्भरता मूल्यांकन (एफडीए) अद्यतन",lang)
              )}
            </Button>
          </div>

        </form>
      </CommonModal>
       {/* Edit FDA individual form data end */}

      {/* View user details modal */}
      <UserDetailsModal
        isOpen={viewUserDetailsModal}
        userId={selectedViewUserId}
        toggler={() => setViewUserDetailsModal(false)}
      />

    </Fragment>
  )
}

export default FDA;
