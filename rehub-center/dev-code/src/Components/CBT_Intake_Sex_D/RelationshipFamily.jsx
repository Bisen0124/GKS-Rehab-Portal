import { Fragment, React, useState, useRef, useEffect } from "react";
import {
  Form,
  FormGroup,
  Label,
  
  Col,
  Button,
  Row,
  Container,
  Card,
  CardBody,
  InputGroup,
  Table,
  Spinner,
} from "reactstrap";
import Input from "../Common/BilingualInput";
import { useBilingualCreate, useBilingualEdit, useBilingualView } from "../../CustomHook/useBilingualFormData";
import {
  yes,
  no,
  consent,
  name,
  relationship,
  signature,
  prepared,
  cheifAction,
  relationshipFamilyStatus,
  relationshipStatus,
  MarriageArrangement,
  afterMerriageLife,
  isThereInterference,
  nameisThere,
  relationisThere,
  livingStatus,
  AnyPhysicalDisorder,
  familyHistorySubstanceAbuse,
  anyOtherPlsMention,
  ifAnyDisorder,
  anyOtherPlsMention1,
  currentStatus,
  howWasBonding,
  familyBehaviorPatient,
  monitoringFamily,
  ralationshipFamilyMember,
  childhood,
  birthConditions,
  parentingHistory,
  wasThereAnyConflict,
  socialityWhere,
  highRiskBehavior,
  whatWasImpect,
  hasAnyoneEverAbused,
  academicsOccupationalDetails,
  EducationStatus,
  OcuStatus,
  ifDropout,
  studyWorkDetails,
  Hobbies1,
  extraSkills,
  achievemntInLife,
  socialBehavior,
  socialBehavior1,
  withWhomSpendFreeTime,
  howManyFriends,
  howMuchDependent,
  whoClosedWellWisher,
  legalHistory,
  domesticViolence,
  reasonBehindDomesticViolence,
  substanceStatus,
  ifThereIsAnyCriminalCase,
  specificCaseDetails,
  currentCaseStatus,
  ifWentToJail,
  patientBeh,
  whatIsTheMostImportantThing,
  lifeAim,
  patientBehavior,
  patientBehaviorFormattedList,
  relationisAge,
  friendSocialStatus,
  tableNumber,
  dateOfAssessment,
} from "../../Constant";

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

import { Btn, H5, Breadcrumbs, H4 } from "../../AbstractElements";

import Translated from "../Translated";
import { useLang } from "../../contexts/LangContext";
import { getTranslation } from "../../utils/translator";
import UserDetailsModal from "../Common/UserDetailsModal";
import PatientViewHeader from "../Common/PatientViewHeader";
import TableExportButtons from "../Common/TableExportButtons";
import { filterPendingTopTableRows } from "../../utils/tableFilterHelper";
import { confirmAndSoftDelete, filterSoftDeletedRows, getCompletedRowKey } from "../../utils/softDeleteHelper";
import { SaveDraftButton, DraftNoticeBanner } from "../Common/SaveDraftButton";
import { loadDraft, clearDraft, safeDate } from "../../utils/formDraftManager";
import ModalActionButtons from "../Common/ModalActionButtons";
import { validateCompulsoryFields, showApiErrorAlert } from "../../utils/formValidationHelper";

import VoiceTextarea from "../VoiceTextarea/VoiceTextarea";

import { printElementAsPdf, downloadElementAsPdf } from "../../utils/pdfPrintHelper";

function RelationshipFamily() {

   const { lang } = useLang(); // get current language from context

  //Branches selection
  const { selectedBranch } = useBranch();
  const [viewUserDetailsModal, setViewUserDetailsModal] = useState(false);
  const [selectedViewUserId, setSelectedViewUserId] = useState(null);

  const handleViewUserDetails = (userId) => {
    setSelectedViewUserId(userId);
    setViewUserDetailsModal(true);
  };

  //Pring vide data in pdf format
  const pdfRef = useRef();

  //This React hook calculates a user's age based on their date of birth (dob) and returns the age on PFA form by create.
  const [selectedUser, setSelectedUser] = useState(null); // User data
  const dob = selectedUser?.dob;
  const patientCalAge = useCalculateAge(dob);
  console.log("DOB", patientCalAge);

  //spinner extract from other file
  const selectedSpinner = Data.find(
    (item) => item.spinnerClass === "loader-37"
  );
  //Loading spinner
  const [isLoading, setIsLoading] = useState(false);

  //All registered data list for creating SUD brif form
  //Registered Patient data
  const [data, setData] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [stillLoading, setstillLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("Authorization");

    if (!selectedBranch) return; // avoid empty branch fetch

    fetch(
      `https://gks-yjdc.onrender.com/api/users?branch_id=${selectedBranch}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      }
    )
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
          const IRFDate = user.recent_irf_date
            ? new Date(user.recent_irf_date)
            : null;

            let isIRFCompleted = false;
          let userStatus = (
            <p className="badge bg-warning text-dark p-2">{getTranslation("Pending/लंबित",lang)}</p>
          );
          if (admitDate && IRFDate && admitDate > IRFDate) {
             isIRFCompleted = true;
            userStatus = <p className="badge bg-success p-2">{getTranslation("Completed/पुरा होना।",lang)}</p>;
          }

          const dischargeStatus = user.discharge_status_text || "Unknown";

          return {
            id: user.user_id,
            gks_id: user.gks_id || "N/A",
            IRFrecentIds: user.recent_irf_id,
            name: user.name,
            status: userStatus,
            isIRFCompleted,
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
  //Getting registred patient data into table row
  const tableColumns = [
    {
      name: `${getTranslation('GKS ID/GKS आईडी' , lang)}`,
      selector: (row) => row.gks_id,
      sortable: true,
      center: true,
    },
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
                onClick={() => handleIRFprefill(row.IRFrecentIds)}
                title={getTranslation("Readmission Relationship & Family Status Form/पुनः प्रवेश संबंध और पारिवारिक स्थिति प्रपत्र", lang)}
              />
            )}

            {row.dischargeStatus === 0 && row.isReadmission === 0 && (
              <TableActionButton
                type="create"
                onClick={() => createIRFForm(row.id)}
                title={getTranslation("Create Relationship Family Form/संबंध परिवार फ़ॉर्म बनाएँ", lang)}
              />
            )}
          </ActionButtonsGroup>
        );
      },
    },
  ];

  //Get All Patient SUD Register Data
  const [searchTextone, setSearchTextone] = useState("");
  const [filteredDataone, setFilteredDataone] = useState([]);
  const [getfdaData, setfdaData] = useState([]);
  //This search filter for below one table where we are listing all FDA data entered by patient
  const handleSearchChangeone = (e) => {
    const value = e.target.value.toLowerCase();
    setSearchTextone(value);

    const allRegisterListFilter = getfdaData.filter((item) =>
      item.name.toLowerCase().includes(value)
    );

    setFilteredDataone(allRegisterListFilter);
  };

  useEffect(() => {
    const token = localStorage.getItem("Authorization");

    if (!selectedBranch) return; // avoid empty branch fetch

    fetch(
      `https://gks-yjdc.onrender.com/api/irf/all-entries?branch_id=${selectedBranch}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      }
    )
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch IRF entries list");
        return response.json();
      })
      .then((res) => {
        const irfEntries = Array.isArray(res?.entries)
          ? res.entries
          : Array.isArray(res?.data)
          ? res.data
          : [];

        const formattedIRFPatients = irfEntries.map((item) => ({
          // Top level
          irf_id: item.irf_id,
          status: item.status,

          // User details
          user_id: item.user?.user_id || null,
          name: item.user?.name || "",
          phone: item.user?.phone || "",
          email: item.user?.email || "",

          // Entry details
          entry_id: item.entry?.entry_id || null,
          visit_no: item.entry?.visit_no || null,
          admit_date: item.entry?.admit_date || null,
          discharge_date: item.entry?.discharge_date || null,
          discharge_status: item.entry?.discharge_status || null,
          ward_name: item.entry?.ward_name || "",

          // Assessment
          date_of_assessment: item.assessment?.date_of_assessment || null,
          relationship_status: item.assessment?.relationship_status || "",
          marriage_arrangement: item.assessment?.marriage_arrangement || "",
          after_marriage_status: item.assessment?.after_marriage_status || "",

          // Family Information
          family_members: item.family_information?.family_members || [],
          disorder_desc: item.family_information?.disorder_desc || "",
          family_history_details: item.family_information
            ?.family_history_details || {
            father_side: {},
            mother_side: {},
          },
          any_other_father_side_mention:
            item.family_information?.any_other_father_side_mention || "",
          any_other_mother_side_mention:
            item.family_information?.any_other_mother_side_mention || "",
          psych_problem_desc: item.family_information?.psych_problem_desc || "",

          // Current Status
          current_status: item.current_status?.current_status || "",
          bonding_relation_with_user:
            item.current_status?.bonding_relation_with_user || "",
          family_behavior_with_patient:
            item.current_status?.family_behavior_with_patient || "",
          head_of_family: item.current_status?.head_of_family || "",
          family_relationships: item.current_status?.family_relationships || "",

          // Audit info
          created_by: item.audit?.created_by || "",
          updated_by: item.audit?.updated_by || "",
          created_at: item.audit?.created_at || null,
          updated_at: item.audit?.updated_at || null,
        }));

        console.log("Formatted IRF Patients:", formattedIRFPatients);

        setTimeout(() => {
          setfdaData(formattedIRFPatients);
          setFilteredDataone(formattedIRFPatients);
          setstillLoading(false);
        }, 500);
      })
      .catch((error) => {
        console.error("Error fetching IRF entries:", error);
        setstillLoading(true);
      });
  }, [selectedBranch]);

  const tableColumnsFDAList = [
    {
      name: `${getTranslation('Relationship & Family Status ID / रिश्ते और पारिवारिक स्थिति ID' , lang)}`,
      selector: (row) => row.irf_id,
      sortable: true,
      center: true,
    },
    // { name: "GKS ID", selector: (row) => row.gks_id, sortable: true, center: true },
    {
     name: `${getTranslation('Patient Phone/मरीज़ का फ़ोन' , lang)}`,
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
     name: `${getTranslation('Email/ईमेल' , lang)}`,
      selector: (row) => row.email,
      sortable: true,
      center: true,
    },
    {
     name: `${getTranslation('Patient Phone/मरीज़ का फ़ोन' , lang)}`,
      selector: (row) => row.phone,
      sortable: true,
      center: true,
    },
    {
      name: `${getTranslation('Status/स्थिति' , lang)}`,
      selector: (row) => row.status,
      sortable: true,
      cell: (row) => (
        <span style={{ color: row.disabled ? "#999" : "#000" }}>
          <p className="badge bg-success p-2">IRF {row.status}</p>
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
            onClick={() => viewIRFFormData(row.irf_id)}
            title={getTranslation("View/देखना", lang)}
          />
          <TableActionButton
            type="edit"
            onClick={() => handleIRFIndividualEdit(row.irf_id)}
            title={getTranslation("Edit/संपादन करना", lang)}
          />
            <TableActionButton
              type="delete"
              onClick={() =>
                confirmAndSoftDelete({
                  moduleKey: "irf",
                  branchId: selectedBranch,
                  row,
                  deleteUrl: `https://gks-yjdc.onrender.com/api/irf/delete-assessment/${row.irf_id}?branch_id=${selectedBranch}`,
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

  //Create IRF brief form function start
  const [isIRFModalOpen, setIsIRFModalOpen] = useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState(null);
  const [currentIRFUserId, setCurrentIRFUserId] = useState(null);

  const initialIRFFormData = {
    dateOfAssessment: new Date(),
    relationship_status: "",
    marriage_arrangement: "",
    after_marriage_status: "",
    family_members: [
      {
        name: "",
        relation: "",
        age: "",
        living_status: "",
        physical_disorder: "",
      },
    ],
    disorder_desc: "",
    family_history_data: {
      mother_side: {
        grandmother: { alcohol: "No", substance: "No", psych: "No" },
        grandfather: { alcohol: "No", substance: "No", psych: "No" },
        mother: { alcohol: "No", substance: "No", psych: "No" },
        aunt: { alcohol: "No", substance: "No", psych: "No" }, // 👈 MUST exist
        uncle: { alcohol: "No", substance: "No", psych: "No" }, // 👈 MUST exist
      },
      father_side: {
        grandmother: { alcohol: "No", substance: "No", psych: "No" },
        grandfather: { alcohol: "No", substance: "No", psych: "No" },
        father: { alcohol: "No", substance: "No", psych: "No" },
        aunt: { alcohol: "No", substance: "No", psych: "No" }, // 👈 MUST exist
        uncle: { alcohol: "No", substance: "No", psych: "No" }, // 👈 MUST exist
      },
    },
    any_other_mother_side_mention: "",
    any_other_father_side_mention: "",
    psych_problem_desc: "",
    current_status: "",
    relationship_with_user: "",
    family_behavior: "",
    head_of_family: "",
    relationships_with_family: "",
  };

  const createIRFForm = async (userId = null) => {
    setIsIRFModalOpen(true);
    const targetId = userId || currentIRFUserId;
    if (userId) setCurrentIRFUserId(userId);

    if (targetId) {
      const saved = loadDraft("relationship_family", targetId);
      if (saved && saved.data) {
        setFormData(saved.data);
        setDraftTimestamp(saved.savedAt);
      } else {
        setFormData(initialIRFFormData);
        setDraftTimestamp(null);
      }

      const token = localStorage.getItem("Authorization");
      const branch_id = selectedBranch;

      try {
        const response = await fetch(
          `https://gks-yjdc.onrender.com/api/users/${targetId}?branch_id=${branch_id}`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `${token}`,
            },
          }
        );
        const data = await response.json();
        if (!response.ok) throw new Error("User fetch failed");

        // ✅ store the user object
        setSelectedUser(data.data[0]);
      } catch (error) {
        console.error("Fetch error:", error);
      }
    }
  };
  //Create IRF brief form function end

  //Submit IRF form handler start
  // ✅ State
  const [formData, setFormData] = useState(initialIRFFormData);

  //Get data value
  const handleAssesmentDateChange = (name, date) => {
    setFormData((prev) => ({
      ...prev,
      [name]: date,
    }));
  };

  // ✅ Generic input/textarea handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ✅ Family members table handler
  const handleMemberInputChange = (index, e) => {
    const { name, value } = e.target;
    const updated = [...formData.family_members];
    updated[index][name] = value;
    setFormData((prev) => ({
      ...prev,
      family_members: updated,
    }));
  };

  // ✅ Family history handler (checkboxes)
  const handleFamilyHistoryChange = (side, member, field, value) => {
    setFormData((prev) => ({
      ...prev,
      family_history_data: {
        ...prev.family_history_data,
        [side]: {
          ...prev.family_history_data[side],
          [member]: {
            ...prev.family_history_data[side][member],
            [field]: value,
          },
        },
      },
    }));
  };

  // Family history for "if any" text inputs
  // const handleFamilyHistoryIfAny = (side, value) => {
  //   setFormData((prev) => ({
  //     ...prev,
  //     family_history_data: {
  //       ...prev.family_history_data,
  //       [side]: {
  //         ...prev.family_history_data[side],
  //         [`${side}_if_any`]: value,
  //       },
  //     },
  //   }));
  // };

  // ✅ Add/remove family members
  const addInterferenceRow = () => {
    setFormData((prev) => ({
      ...prev,
      family_members: [
        ...prev.family_members,
        {
          name: "",
          relation: "",
          age: "",
          living_status: "",
          physical_disorder: "",
        },
      ],
    }));
  };

  const removeInterferenceRow = (index) => {
    const updated = [...formData.family_members];
    updated.splice(index, 1);
    setFormData((prev) => ({
      ...prev,
      family_members: updated,
    }));
  };

  // IRF Submit handler start
  const SubmitIRFFormHandler = async (e) => {
    e.preventDefault();

    const compulsoryFieldDefinitions = [
      {
        label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
        value: formData.dateOfAssessment,
      },
      {
        label: getTranslation("Relationship Status / रिश्ते की स्थिति", lang),
        value: formData.relationship_status,
      },
      {
        label: getTranslation("Head of Family / परिवार का मुखिया", lang),
        value: formData.head_of_family,
      },
      {
        label: getTranslation("Relationships with Family / परिवार के साथ संबंध", lang),
        value: formData.family_relationships || formData.relationships_with_family,
      },
    ];

    if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
      return;
    }

    setIsLoading(true); // Start loader

    // 🛠️ Construct payload in correct format
    const payload = {
      user_id: selectedUser?.user_id,
      date_of_assessment: formData.dateOfAssessment
        ?.toISOString()
        .split("T")[0], // "YYYY-MM-DD"
      relationship_status: formData.relationship_status || "",
      marriage_arrangement: formData.marriage_arrangement || "",
      after_marriage_status: formData.after_marriage_status || "",

      // ✅ Array of family members
      family_members:
        formData.family_members?.map((member) => ({
          name: member.name || "",
          relation: member.relation || "",
          age: member.age || "",
          living_status: member.living_status || "",
          physical_disorder: member.physical_disorder || "",
        })) || [],

      disorder_desc: formData.disorder_desc || "",

      // ✅ Family History Details (structured)
      family_history_details: {
        father_side: {
          grandmother: {
            alcohol:
              formData.family_history_data?.father_side?.grandmother?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.father_side?.grandmother
                ?.substance || "No",
            psych:
              formData.family_history_data?.father_side?.grandmother?.psych ||
              "No",
          },
          grandfather: {
            alcohol:
              formData.family_history_data?.father_side?.grandfather?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.father_side?.grandfather
                ?.substance || "No",
            psych:
              formData.family_history_data?.father_side?.grandfather?.psych ||
              "No",
          },
          father: {
            alcohol:
              formData.family_history_data?.father_side?.father?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.father_side?.father?.substance ||
              "No",
            psych:
              formData.family_history_data?.father_side?.father?.psych || "No",
          },
          aunt: {
            alcohol:
              formData.family_history_data?.father_side?.aunt?.alcohol || "No",
            substance:
              formData.family_history_data?.father_side?.aunt?.substance ||
              "No",
            psych:
              formData.family_history_data?.father_side?.aunt?.psych || "No",
          },
          uncle: {
            alcohol:
              formData.family_history_data?.father_side?.uncle?.alcohol || "No",
            substance:
              formData.family_history_data?.father_side?.uncle?.substance ||
              "No",
            psych:
              formData.family_history_data?.father_side?.uncle?.psych || "No",
          },
        },
        mother_side: {
          grandmother: {
            alcohol:
              formData.family_history_data?.mother_side?.grandmother?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.mother_side?.grandmother
                ?.substance || "No",
            psych:
              formData.family_history_data?.mother_side?.grandmother?.psych ||
              "No",
          },
          grandfather: {
            alcohol:
              formData.family_history_data?.mother_side?.grandfather?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.mother_side?.grandfather
                ?.substance || "No",
            psych:
              formData.family_history_data?.mother_side?.grandfather?.psych ||
              "No",
          },
          mother: {
            alcohol:
              formData.family_history_data?.mother_side?.mother?.alcohol ||
              "No",
            substance:
              formData.family_history_data?.mother_side?.mother?.substance ||
              "No",
            psych:
              formData.family_history_data?.mother_side?.mother?.psych || "No",
          },
          aunt: {
            alcohol:
              formData.family_history_data?.mother_side?.aunt?.alcohol || "No",
            substance:
              formData.family_history_data?.mother_side?.aunt?.substance ||
              "No",
            psych:
              formData.family_history_data?.mother_side?.aunt?.psych || "No",
          },
          uncle: {
            alcohol:
              formData.family_history_data?.mother_side?.uncle?.alcohol || "No",
            substance:
              formData.family_history_data?.mother_side?.uncle?.substance ||
              "No",
            psych:
              formData.family_history_data?.mother_side?.uncle?.psych || "No",
          },
        },
      },

      any_other_father_side_mention:
        formData.any_other_father_side_mention || "",
      any_other_mother_side_mention:
        formData.any_other_mother_side_mention || "",
      psych_problem_desc: formData.psych_problem_desc || "",
      current_status: formData.current_status || "",
      bonding_relation_with_user: formData.bonding_relation_with_user || "",
      family_behavior_with_patient: formData.family_behavior_with_patient || "",
      head_of_family: formData.head_of_family || "",
      family_relationships: formData.family_relationships || "",
    };

    console.log("📦 IRF Payload:", payload);

    try {
      const token = localStorage.getItem("Authorization");
      const branch_id = selectedBranch;

      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/irf/create-assessment?branch_id=${branch_id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setIsLoading(false);
        showApiErrorAlert(
          data,
          lang,
          getTranslation("Failed to submit IRF. Check console for error./IRF सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.", lang)
        );
        return;
      }

      setIsLoading(false);
      const userTargetId = selectedUser?.user_id || selectedUser?.id || currentIRFUserId;
      clearDraft("relationship_family", userTargetId);
      setDraftTimestamp(null);

      Swal.fire({
        icon: "success",
        title: getTranslation("IRF Created Successfully/IRF सफलतापूर्वक बनाया गया",lang),
        text: getTranslation("The IRF assessment was submitted successfully./आईआरएफ मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया।",lang),
      }).then(() => setIsIRFModalOpen(false));

      console.log("✅ IRF Data:", data);
    } catch (err) {
      console.error("❌ IRF Submit Error:", err);
      setIsLoading(false);

      Swal.fire({
        icon: "error",
        title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
        text: err?.message || getTranslation("Failed to submit IRF. Check console for error./IRF सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
      });
    }
  };
  // IRF Submit handler end

  //IRF view hanlder start
  const [viewIRFData, setViewIRFData] = useState(null);
  const [viewIRFModal, setviewIRFModal] = useState(false);
  const viewIRFFormData = async (IRFID) => {
    setviewIRFModal(true);
    console.log("IRF ID =>", IRFID);

    if (typeof IRFID === "object" && IRFID !== null) {
      IRFID = IRFID.intake_sud_id;
    }

    if (!IRFID) {
      console.error("Invalid IRF ID provided");
      return;
    }

    setIsLoading(true);
    const token = localStorage.getItem("Authorization");

    try {
      const branch_id = selectedBranch;
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/irf/assessment/${IRFID}?branch_id=${branch_id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${token}`,
          },
        }
      );

      const data = await response.json();
      console.log("Raw API Response:", data); // ✅ always log the full response

      if (!response.ok) {
        console.error("Fetch error:", data);
        return;
      }

      // ✅ fix: pick from data.data
      const ViewIRFDataEntry = data.data || null;
      console.log("Extracted IRF View Data Entry:", ViewIRFDataEntry); // ✅ should show full assessment object

      if (!ViewIRFDataEntry) {
        console.warn("No IRF assessment data found.");
        return;
      }

      setViewIRFData(ViewIRFDataEntry);
      console.log("IRF Data Fetched ID:", ViewIRFDataEntry.intake_sud_id);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };
  //IRF view hanlder end

  // IRF edit handler start
  const [IRFEditData, setIRFEditData] = useState(null);
  const [IRFEditModal, setIRFEditModal] = useState(false);

  const handleIRFIndividualEdit = async (editIRFID = null) => {
    setIRFEditModal(true);

    if (typeof editIRFID === "object" && editIRFID !== null) {
      editIRFID = editIRFID.irf_id;
    }

    if (!editIRFID) {
      console.error("Invalid IRF ID provided");
      return;
    }

    console.log("IRF ID For Edit:", editIRFID);
    const token = localStorage.getItem("Authorization");

    try {
      const branch_id = selectedBranch;
      const response = await fetch(
        `https://gks-yjdc.onrender.com/api/irf/assessment/${editIRFID}?branch_id=${branch_id}`,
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

      const latestAssessment = data.data || null;

      if (!latestAssessment) {
        console.warn("No assessment found for this IRF ID.");
        return;
      }

      setSelectedUser(latestAssessment);
      console.log("Selected IRF Assessment for edit:", latestAssessment);

      // ✅ Map IRF payload into your form structure
      setIRFEditData({
        irf_id: latestAssessment.irf_id,
        user_id: latestAssessment.user_id,
        entry_id: latestAssessment.entry_id,
        branch_id: latestAssessment.branch_id,
        visit_no: latestAssessment.visit_no,

        date_of_assessment: latestAssessment.date_of_assessment
          ? new Date(latestAssessment.date_of_assessment)
          : "",

        relationship_status: latestAssessment.relationship_status || "",
        marriage_arrangement: latestAssessment.marriage_arrangement || "",
        after_marriage_status: latestAssessment.after_marriage_status || "",

        // ✅ Family members
        family_members: latestAssessment.family_members || [],

        disorder_desc: latestAssessment.disorder_desc || "",

        // ✅ Family history
        family_history_details: latestAssessment.family_history_details || {
          father_side: {},
          mother_side: {},
        },

        any_other_father_side_mention:
          latestAssessment.any_other_father_side_mention || "",
        any_other_mother_side_mention:
          latestAssessment.any_other_mother_side_mention || "",

        psych_problem_desc: latestAssessment.psych_problem_desc || "",
        current_status: latestAssessment.current_status || "",
        bonding_relation_with_user:
          latestAssessment.bonding_relation_with_user || "",
        family_behavior_with_patient:
          latestAssessment.family_behavior_with_patient || "",
        head_of_family: latestAssessment.head_of_family || "",
        family_relationships: latestAssessment.family_relationships || "",

        status: latestAssessment.status,
        isActive: latestAssessment.isActive,
        created_by: latestAssessment.created_by,
        updated_by: latestAssessment.updated_by,
        created_at: latestAssessment.created_at,
        updated_at: latestAssessment.updated_at,

        // User details from API
        name: latestAssessment.name,
        relative_name: latestAssessment.relative_name,
        gender: latestAssessment.gender,
        phone: latestAssessment.phone,
        email: latestAssessment.email,
        dob: latestAssessment.dob,
        custom_code: latestAssessment.custom_code,
        discharge_status: latestAssessment.discharge_status,
        ward_name: latestAssessment.ward_name,
      });

      console.log("Mapped IRF Edit Data:", latestAssessment);
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };
  // IRF edit handler end



// ✅ Update IRF form Assessment Handler
const handleIRFUpdate = async () => {
  if (!IRFEditData?.irf_id) {
    console.error("IRF ID is not available yet.");
    return;
  }

  console.log("IRF ID for update:", IRFEditData.irf_id);
  setIsLoading(true);

  // ✅ Build payload from IRFEditData
  const payload = {
    user_id: IRFEditData?.user_id,
    date_of_assessment: IRFEditData?.date_of_assessment
      ? new Date(IRFEditData.date_of_assessment).toISOString().split("T")[0]
      : null,

    relationship_status: IRFEditData?.relationship_status || "",
    marriage_arrangement: IRFEditData?.marriage_arrangement || "",
    after_marriage_status: IRFEditData?.after_marriage_status || "",

    // ✅ Family Members Array
    family_members:
      IRFEditData?.family_members?.map((m) => ({
        name: m.name || "",
        relation: m.relation || "",
        age: m.age || "",
        living_status: m.living_status || "",
        physical_disorder: m.physical_disorder || "",
      })) || [],

    disorder_desc: IRFEditData?.disorder_desc || "",

    // ✅ Family History Details (father_side + mother_side)
    family_history_details: {
      father_side: IRFEditData?.family_history_details?.father_side || {},
      mother_side: IRFEditData?.family_history_details?.mother_side || {},
    },

    any_other_father_side_mention:
      IRFEditData?.any_other_father_side_mention || "",
    any_other_mother_side_mention:
      IRFEditData?.any_other_mother_side_mention || "",

    psych_problem_desc: IRFEditData?.psych_problem_desc || "",
    current_status: IRFEditData?.current_status || "",
    bonding_relation_with_user:
      IRFEditData?.bonding_relation_with_user || "",
    family_behavior_with_patient:
      IRFEditData?.family_behavior_with_patient || "",
    head_of_family: IRFEditData?.head_of_family || "",
    family_relationships: IRFEditData?.family_relationships || "",
  };

  try {
    const branch_id = selectedBranch; // from BranchContext
    const token = localStorage.getItem("Authorization");

    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/irf/update-assessment/${IRFEditData.irf_id}?branch_id=${branch_id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      setIsLoading(false);
      showApiErrorAlert(
        data,
        lang,
        getTranslation("Failed to update IRF assessment. Check console for details./Failed to update IRF assessment. Check console for details.", lang)
      );
      return;
    }

    console.log("✅ IRF Update Response:", data);
    console.log("📦 IRF Update Payload Sent:", payload);

    setIsLoading(false);

    Swal.fire({
      icon: "success",
      title: getTranslation("IRF Update Successful!/आईआरएफ अपडेट सफल!",lang),
      text: getTranslation("IRF assessment has been updated successfully!/आईआरएफ मूल्यांकन सफलतापूर्वक अद्यतन किया गया है!",lang),
    }).then(() => {
      setIRFEditModal(false); // ✅ Close modal after success
    });
  } catch (err) {
    console.error("❌ IRF Update Error:", err);
    setIsLoading(false);

    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
      text: err?.message || getTranslation("Failed to update IRF assessment. Check console for details./Failed to update IRF assessment. Check console for details.",lang),
    });
  }
};



//Prefill IRF form data by IRF id handler start
const [IRFPrefillData, setIRFPrefillData] = useState({});
const [IRFPrefillModal, setIRFPrefillModal] = useState(false);

  useBilingualCreate(isIRFModalOpen, formData, setFormData, lang);
  useBilingualEdit(IRFEditModal, IRFEditData, setIRFEditData, lang, "irf_edit");
  useBilingualEdit(IRFPrefillModal, IRFPrefillData, setIRFPrefillData, lang, "irf_prefill");
  useBilingualView(viewIRFModal, viewIRFData, setViewIRFData, lang, "irf_view");

const handleIRFprefill = async (prefillIRFID = null) => {
  setIRFPrefillModal(true);
  console.log("IRF Readmission Modal Opened");

  if (typeof prefillIRFID === "object" && prefillIRFID !== null) {
    prefillIRFID = prefillIRFID.irf_id; // ✅ use IRF ID
  }

  if (!prefillIRFID) {
    console.error("Invalid prefillIRFID provided");
    return;
  }

  console.log("IRF ID For Readmission Prefill:", prefillIRFID);
  const token = localStorage.getItem("Authorization");

  try {
    const branch_id = selectedBranch;
    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/irf/assessment/${prefillIRFID}?branch_id=${branch_id}`,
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

    const latestAssessment = data.data || null;

    if (!latestAssessment) {
      console.warn("No IRF record found for this ID.");
      return;
    }

    setSelectedUser(latestAssessment);
    console.log("Selected IRF User for readmission:", latestAssessment);

    // Map fetched API data into state for inputs
    setIRFPrefillData({
      irf_id: latestAssessment.irf_id,
      user_id: latestAssessment.user_id,
      entry_id: latestAssessment.entry_id,
      branch_id: latestAssessment.branch_id,
      visit_no: latestAssessment.visit_no,

      date_of_assessment: new Date(), // Always default readmission to current date

      marital_status: latestAssessment.marital_status || "",
      marriage_arrangement: latestAssessment.marriage_arrangement || "",
      post_marriage_life: latestAssessment.post_marriage_life || "",
      living_status: latestAssessment.living_status || "",
      family_conflict_interference:
        latestAssessment.family_conflict_interference || "",
      family_conflict_details: latestAssessment.family_conflict_details || "",
      physical_illness_father_side:
        latestAssessment.physical_illness_father_side || "",
      physical_illness_mother_side:
        latestAssessment.physical_illness_mother_side || "",
      any_other_physical_illness:
        latestAssessment.any_other_physical_illness || "",
      substance_dependence_father_side:
        latestAssessment.substance_dependence_father_side || "",
      substance_dependence_mother_side:
        latestAssessment.substance_dependence_mother_side || "",
      any_other_substance_dependence:
        latestAssessment.any_other_substance_dependence || "",
      psychiatric_problem_father_side:
        latestAssessment.psychiatric_problem_father_side || "",
      psychiatric_problem_mother_side:
        latestAssessment.psychiatric_problem_mother_side || "",
      any_other_psychiatric_problem:
        latestAssessment.any_other_psychiatric_problem || "",
      any_other_father_side_mention:
        latestAssessment.any_other_father_side_mention || "",
      any_other_mother_side_mention:
        latestAssessment.any_other_mother_side_mention || "",
      psych_problem_desc: latestAssessment.psych_problem_desc || "",
      current_status: latestAssessment.current_status || "",
      bonding_relation_with_user:
        latestAssessment.bonding_relation_with_user || "",
      family_behavior_with_patient:
        latestAssessment.family_behavior_with_patient || "",
      head_of_family: latestAssessment.head_of_family || "",
      family_relationships: latestAssessment.family_relationships || "",
    });

    console.log("✅ Final Prefilled Readmission IRF Data:", latestAssessment);
  } catch (error) {
    console.error("Fetch error:", error);
  }
};


// IRF readmission submit handler start
const SubmitIRFReadmissionFormHandler = async (e) => {
  e.preventDefault();
  setIsLoading(true);

  const payload = {
    user_id: selectedUser?.user_id || "",
    branch_id: selectedBranch,
    date_of_assessment: IRFPrefillData.date_of_assessment || "",
    marital_status: IRFPrefillData.marital_status || "",
    marriage_arrangement: IRFPrefillData.marriage_arrangement || "",
    post_marriage_life: IRFPrefillData.post_marriage_life || "",
    living_status: IRFPrefillData.living_status || "",
    family_conflict_interference:
      IRFPrefillData.family_conflict_interference || "",
    family_conflict_details: IRFPrefillData.family_conflict_details || "",
    physical_illness_father_side:
      IRFPrefillData.physical_illness_father_side || "",
    physical_illness_mother_side:
      IRFPrefillData.physical_illness_mother_side || "",
    any_other_physical_illness:
      IRFPrefillData.any_other_physical_illness || "",
    substance_dependence_father_side:
      IRFPrefillData.substance_dependence_father_side || "",
    substance_dependence_mother_side:
      IRFPrefillData.substance_dependence_mother_side || "",
    any_other_substance_dependence:
      IRFPrefillData.any_other_substance_dependence || "",
    psychiatric_problem_father_side:
      IRFPrefillData.psychiatric_problem_father_side || "",
    psychiatric_problem_mother_side:
      IRFPrefillData.psychiatric_problem_mother_side || "",
    any_other_psychiatric_problem:
      IRFPrefillData.any_other_psychiatric_problem || "",
    any_other_father_side_mention:
      IRFPrefillData.any_other_father_side_mention || "",
    any_other_mother_side_mention:
      IRFPrefillData.any_other_mother_side_mention || "",
    psych_problem_desc: IRFPrefillData.psych_problem_desc || "",
    current_status: IRFPrefillData.current_status || "",
    bonding_relation_with_user:
      IRFPrefillData.bonding_relation_with_user || "",
    family_behavior_with_patient:
      IRFPrefillData.family_behavior_with_patient || "",
    head_of_family: IRFPrefillData.head_of_family || "",
    family_relationships: IRFPrefillData.family_relationships || "",
  };

  console.log("📦 IRF Payload:", payload);

  try {
    const token = localStorage.getItem("Authorization");
    const branch_id = selectedBranch;

    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/irf/create-assessment?branch_id=${branch_id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      setIsLoading(false);
      showApiErrorAlert(
        data,
        lang,
        getTranslation("Failed to submit IRF. Check console for error./IRF सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.", lang)
      );
      return;
    }

    setIsLoading(false);

    Swal.fire({
      icon: "success",
      title: getTranslation("IRF Created Successfully/IRF सफलतापूर्वक बनाया गया",lang),
      text: getTranslation("The IRF assessment was submitted successfully./आईआरएफ मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया।",lang),
    }).then(() => setIRFPrefillModal(false));

    console.log("✅ IRF Data:", data);
  } catch (err) {
    console.error("❌ IRF Submit Error:", err);
    setIsLoading(false);

    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
      text: err?.message || getTranslation("Failed to submit IRF. Check console for error./IRF सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
    });
  }
};
// IRF readmission submit handler end




  //Close all modal handler
  const closeAllmodal = () => {
    setIsIRFModalOpen(false);
    setviewIRFModal(false);
    setIRFEditModal(false);
    setIRFPrefillModal(false);
  };

  //PDf view download pdf code handler
  const [pfaDownload, setpfaDownload] = useState(false);
  const handleDownloadPDF = () => {
    const element = pdfRef.current;
    setpfaDownload(true);

    // Add a temporary class to scale fonts if needed
    element.classList.add("pdf-scale");

    const patientName = viewIRFFormData?.name || viewIRFFormData?.patient_name || "Patient";
    const gksId = viewIRFFormData?.gks_id || viewIRFFormData?.custom_code || viewIRFFormData?.uid || viewIRFFormData?.user_id || "";
    const safeName = String(patientName).trim().replace(/\s+/g, "_");
    const safeId = String(gksId).trim().replace(/\s+/g, "_");

    const opt = {
      margin: [10, 10, 10, 10], // top, left, bottom, right
      filename: `patient_${safeName}_${safeId || "relationship_report"}.pdf`,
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
        toast.success(getTranslation("Download complete!/डाउनलोड पूर्ण!",lang));
        element.classList.remove("pdf-scale");

        setTimeout(() => {
          setpfaDownload(false);
        }, 2000);
      });
  };

 //Print viewable form data handler
               const handlePrint = () => printElementAsPdf(pdfRef.current);

  //Submit IRF from handler end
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
                        data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "irf", selectedBranch))}
                        columns={tableColumns}
                        filename="Relationship_Family_Registration_List"
                        title={getTranslation("Relationship & Family Status Registration List / संबंध और पारिवारिक स्थिति पंजीकरण सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                     {getTranslation(" Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "irf", selectedBranch))}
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
                    <HeaderCard title={getTranslation("All Relationship & Family Status Patient Data List/सभी संबंध और पारिवारिक स्थिति रोगी डेटा सूची",lang)} className="p-0" />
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
                        data={filterSoftDeletedRows(filteredDataone, "irf", selectedBranch)}
                        columns={tableColumnsFDAList}
                        filename="All_Relationship_Family_Patient_List"
                        title={getTranslation("All Relationship & Family Status Patient Data List / सभी संबंध और पारिवारिक स्थिति रोगी डेटा सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterSoftDeletedRows(filteredDataone, "irf", selectedBranch)}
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

      {/* IRF create form start */}
      <CommonModal
        isOpen={isIRFModalOpen}
        title={getTranslation(`Create ${relationshipFamilyStatus}`,lang)}
        toggler={closeAllmodal}
        maxWidth="1200px"
      >
        <DraftNoticeBanner
          draftTimestamp={draftTimestamp}
          formKey="relationship_family"
          targetId={selectedUser?.user_id || selectedUser?.id || currentIRFUserId}
          onDiscard={() => {
            setFormData(initialIRFFormData);
            setDraftTimestamp(null);
          }}
        />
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
          <form onSubmit={SubmitIRFFormHandler}>
            <div className="row">
              <div class="col-md-12 mb-3">
                <Label className="col-sm-12 col-form-label  col-xl-6">
                  {getTranslation(dateOfAssessment,lang)}
                </Label>
                <Col xl="5" sm="12">
                  <div className="input-group">
                    <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                      className="form-control digits"
                      selected={safeDate(formData.dateOfAssessment)}
                      onChange={(date) =>
                        handleAssesmentDateChange("dateOfAssessment", date)
                      }
                    />
                  </div>
                </Col>
              </div>

              {/* Relationship Status */}
              <div className="col-md-6">
                <Label htmlFor="marital_status">{getTranslation(relationshipStatus,lang)}</Label>
                {/* <Input
                  type="textarea"
                  className="form-control"
                  rows="3"
                  name="relationship_status"
                  value={formData.relationship_status}
                  onChange={handleChange}
                /> */}

{/* <VoiceTextarea
    className="form-control"
    rows="3"
    name="relationship_status"
    value={formData.relationship_status}
    onChange={handleChange}
/> */}

<select
  className="form-control"
  name="relationship_status"
  value={formData.relationship_status}
  onChange={handleChange}
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Single">
    {getTranslation("Single / सिंगल", lang)}
  </option>

  <option value="Married">
    {getTranslation("Married / शादीशुदा", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग", lang)}
  </option>

  <option value="Widower">
    {getTranslation("Widower / विधवा", lang)}
  </option>

  <option value="Commited">
    {getTranslation("Commited / कमिटेड", lang)}
  </option>

  <option value="Broked up">
    {getTranslation("Broked up / ब्रेक अप", lang)}
  </option>
</select>


              </div>

              {/* Marriage Arrangement */}
              <div className="col-md-6">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(MarriageArrangement,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="marriage_arrangement"
                    value={formData.marriage_arrangement}
                    onChange={handleChange}
                  /> */}

{/* <VoiceTextarea
    className="form-control"
    rows="3"
    name="relationship_status"
    value={formData.relationship_status}
    onChange={handleChange}
/> */}

<select
  className="form-control"
  name="marriage_arrangement"
  value={formData.marriage_arrangement}
  onChange={handleChange}
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="NA">
    {getTranslation("NA / ना", lang)}
  </option>

  <option value="Arrange">
    {getTranslation("Arrange / व्यवस्था", lang)}
  </option>

  <option value="Love">
    {getTranslation("Love / प्यार", lang)}
  </option>

  <option value="Love Cum Arrange">
    {getTranslation("Love Cum Arrange / प्यार सह व्यवस्था", lang)}
  </option>
</select>


                </FormGroup>
              </div>

              {/* After Marriage Life */}
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(afterMerriageLife,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="after_marriage_status"
                    value={formData.after_marriage_status}
                    onChange={handleChange}
                  /> */}

<VoiceTextarea
    className="form-control"
    rows="3"
    name="after_marriage_status"
    value={formData.after_marriage_status}
    onChange={handleChange}
/>

                </FormGroup>
              </div>

              {/* Members Table */}
              <div className="col-md-12">
                <h5 className="fw-bold mb-2">{getTranslation("Family Details / परिवार का विवरण", lang)}</h5>
                <div className="table-responsive">
                  <Table bordered>
                    <thead>
                      <tr>
                        <th scope="col">{getTranslation(nameisThere,lang)}</th>
                        <th scope="col">{getTranslation(relationisThere,lang)}</th>
                        <th scope="col">{getTranslation(relationisAge,lang)}</th>
                        <th scope="col">{getTranslation(livingStatus,lang)}</th>
                        <th scope="col">{getTranslation(AnyPhysicalDisorder,lang)}</th>
                        <th scope="col">{getTranslation(cheifAction,lang)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.family_members.map((inter, index) => (
                        <tr key={index}>
                          <td>
                            <Input
                              type="text"
                              name="name"
                              value={inter.name}
                              onChange={(e) =>
                                handleMemberInputChange(index, e)
                              }
                              placeholder="Name / नाम "
                            />
                          </td>
                          <td>
                            <Input
                              type="text"
                              name="relation"
                              value={inter.relation}
                              onChange={(e) =>
                                handleMemberInputChange(index, e)
                              }
                              placeholder="Relation / संबंध "
                            />
                          </td>
                          <td>
                            <Input
                              type="text"
                              name="age"
                              value={inter.age}
                              onChange={(e) =>
                                handleMemberInputChange(index, e)
                              }
                              placeholder="age / आयु "
                            />
                          </td>
                          <td>
                            <Input
                              type="text"
                              name="living_status"
                              value={inter.living_status}
                              onChange={(e) =>
                                handleMemberInputChange(index, e)
                              }
                              placeholder="Living Status / रहने की स्तिथि"
                            />
                          </td>
                          <td>
                            <Input
                              type="text"
                              name="physical_disorder"
                              value={inter.physical_disorder}
                              onChange={(e) =>
                                handleMemberInputChange(index, e)
                              }
                              placeholder="Any physical Disorder & disease कोई भी शारीरिक विकार एवं रोग"
                            />
                          </td>
                          <td>
                            {index > 0 && (
                              <Button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => removeInterferenceRow(index)}
                              >
                                {getTranslation("Remove/निकालना",lang)}
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>

                  <Button
                    type="button"
                    className="btn btn-secondary mt-4 mb-3"
                    onClick={addInterferenceRow}
                  >
                    {getTranslation("+ Add More/+ और जोड़ें",lang)}
                  </Button>
                </div>

                <FormGroup className="mb-0">
                  <Label>{getTranslation(ifAnyDisorder,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="disorder_desc"
                    value={formData.disorder_desc}
                    onChange={handleChange}
                  /> */}

<VoiceTextarea
   className="form-control"
   rows="3"
   name="disorder_desc"
   value={formData.disorder_desc}
   onChange={handleChange}
/>

                </FormGroup>
              </div>

               
              <div className="col-md-12 mb-4">
                <div className="table-responsive">
                  <p className="mt-3 mb-3">{getTranslation(familyHistorySubstanceAbuse,lang)}</p>

                  <Table bordered>
                    <thead>
                      <tr>
                        <th>{getTranslation("Mother Side/मातृ पक्ष",lang)}</th>
                        <th>{getTranslation("NA / लागू नहीं", lang)}</th>
                        <th>{getTranslation("substance/पदार्थ",lang)}</th>
                        <th>{getTranslation("Psych/साइक",lang)}</th>
                        <th>{getTranslation("Father Side/पिता पक्ष",lang)}</th>
                        <th>{getTranslation("NA / लागू नहीं", lang)}</th>
                        <th>{getTranslation("substance/पदार्थ",lang)}</th>
                        <th>{getTranslation("Psych/साइक",lang)}</th>
                      </tr>
                    </thead>

                    <tbody>
                      {/* Grandmother */}
                      <tr>
                        <td>{getTranslation("Grandmother/दादी",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandmother.alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandmother",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandmother.substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandmother",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandmother.psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandmother",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>

                        <td>{getTranslation("Grandmother/दादी",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandmother.alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandmother",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandmother.substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandmother",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandmother.psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandmother",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                      </tr>

                      {/* Grandfather */}
                      <tr>
                        <td>{getTranslation("Grandfather/दादाजी",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandfather.alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandfather",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandfather.substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandfather",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side
                                .grandfather.psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "grandfather",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>

                        <td>{getTranslation("Grandfather/दादाजी",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandfather.alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandfather",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandfather.substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandfather",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side
                                .grandfather.psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "grandfather",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                      </tr>

                      {/* Mother / Father */}
                      <tr>
                        <td>{getTranslation("Mother/माँ",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.mother
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "mother",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.mother
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "mother",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.mother
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "mother",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>

                        <td>{getTranslation("Father/पिता",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.father
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "father",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.father
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "father",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.father
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "father",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                      </tr>

                      {/* Aunt */}
                      <tr>
                        <td>{getTranslation("Aunt / मामी",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.aunt
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "aunt",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.aunt
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "aunt",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.aunt
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "aunt",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>

                        <td>{getTranslation("Aunt / चाची",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.aunt
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "aunt",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.aunt
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "aunt",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.aunt
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "aunt",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                      </tr>

                      {/* Uncle */}
                      <tr>
                        <td>{getTranslation("Uncle / मामा",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.uncle
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "uncle",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.uncle
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "uncle",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.mother_side.uncle
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "mother_side",
                                "uncle",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>

                        <td>{getTranslation("Uncle / चाचा",lang)}</td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.uncle
                                .alcohol === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "uncle",
                                "alcohol",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.uncle
                                .substance === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "uncle",
                                "substance",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                        <td>
                          <Input
                            type="checkbox"
                            className="checkbox_animated"
                            checked={
                              formData.family_history_data.father_side.uncle
                                .psych === "Yes"
                            }
                            onChange={(e) =>
                              handleFamilyHistoryChange(
                                "father_side",
                                "uncle",
                                "psych",
                                e.target.checked ? "Yes" : "No"
                              )
                            }
                          />
                        </td>
                      </tr>

                      {/* Any Other */}
                      <tr>
                        {/* Mother side */}
                        <td>{getTranslation(anyOtherPlsMention,lang)}</td>
                        <td colSpan={3}>
                          <Input
                            type="text"
                            placeholder="If any from mother side"
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                any_other_mother_side_mention: e.target.value,
                              })
                            }
                          />
                        </td>

                        {/* Father side */}
                        <td>{getTranslation(anyOtherPlsMention,lang)}</td>
                        <td colSpan={3}>
                          <Input
                            type="text"
                            placeholder="If any from father side"
                            value={formData.any_other_father_side_mention}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                any_other_father_side_mention: e.target.value,
                              })
                            }
                          />
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </div>
              </div>

              {/* Psychological Problem */}
              <div className="col-md-12 mt-3">
                <Label>{getTranslation(anyOtherPlsMention1,lang)}</Label>
                {/* <Input
                  type="textarea"
                  className="form-control"
                  rows="3"
                  name="psych_problem_desc"
                  value={formData.psych_problem_desc}
                  onChange={handleChange}
                /> */}

<VoiceTextarea
    className="form-control"
    rows="3"
    name="psych_problem_desc"
    value={formData.psych_problem_desc}
    onChange={handleChange}
/>

              </div>

              {/* Current Status */}
              <div className="col-md-12 mt-3 mb-3">
                <Label>{getTranslation(currentStatus,lang)}</Label>
                {/* <Input
                  type="text"
                  name="current_status"
                  className="form-control"
                  value={formData.current_status}
                  onChange={handleChange}
                /> */}
                <select
  className="form-control"
  name="current_status"
  value={formData.current_status}
  onChange={handleChange}
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Active">
    {getTranslation("Active / एक्टिव", lang)}
  </option>

  <option value="Non Active">
    {getTranslation("Non Active / नॉन एक्टिव", lang)}
  </option>

  <option value="Passed Away">
    {getTranslation("Passed Away / निधन हो गया", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग हो गया", lang)}
  </option>

  <option value="Others">
    {getTranslation("Others / अन्य", lang)}
  </option>
</select>

              </div>

              {/* Relationship with User */}
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(howWasBonding,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="bonding_relation_with_user"
                    value={formData.bonding_relation_with_user}
                    onChange={handleChange}
                  /> */}

<VoiceTextarea
     className="form-control"
     rows="3"
     name="bonding_relation_with_user"
     value={formData.bonding_relation_with_user}
     onChange={handleChange}
/>

                </FormGroup>
              </div>

              {/* Family Behavior */}
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(familyBehaviorPatient,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="family_behavior_with_patient"
                    value={formData.family_behavior_with_patient}
                    onChange={handleChange}
                  /> */}

<VoiceTextarea
       className="form-control"
       rows="3"
       name="family_behavior_with_patient"
       value={formData.family_behavior_with_patient}
       onChange={handleChange}
/>

                </FormGroup>
              </div>

              {/* Head of Family */}
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(monitoringFamily,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="head_of_family"
                    value={formData.head_of_family}
                    onChange={handleChange}
                  /> */}


<VoiceTextarea
      className="form-control"
      rows="3"
      name="head_of_family"
      value={formData.head_of_family}
      onChange={handleChange}
/>

                </FormGroup>
              </div>

              {/* Relationships with Family */}
              <div className="col-md-12">
                <FormGroup className="mb-0">
                  <Label>{getTranslation(ralationshipFamilyMember,lang)}</Label>
                  {/* <Input
                    type="textarea"
                    className="form-control"
                    rows="3"
                    name="family_relationships"
                    value={formData.family_relationships}
                    onChange={handleChange}
                  /> */}

<VoiceTextarea
     className="form-control"
     rows="3"
     name="family_relationships"
     value={formData.family_relationships}
     onChange={handleChange}
/>

                </FormGroup>
              </div>

              {/* Submit Button & Save Draft */}
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <SaveDraftButton
                  formKey="relationship_family"
                  targetId={selectedUser?.user_id || selectedUser?.id || currentIRFUserId}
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
                    getTranslation("Submit Relationship & Family Status / रिश्ते और पारिवारिक स्थिति",lang)
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </CommonModal>
      {/* IRF create form end */}

      {/* View IRF form data start */}
      <CommonModal
        isOpen={viewIRFModal}
        title={getTranslation(`View ${relationshipFamilyStatus}`,lang)}
        toggler={closeAllmodal}
        maxWidth="1200px"
      >
        <div className="table-responsive p-4" ref={pdfRef} style={{ background: "#f8fafc" }}>
          {viewIRFFormData && <PatientViewHeader data={viewIRFFormData} />}

          <h4
            style={{
              textAlign: "center",
              textDecoration: "underline",
              padding: "20px 0",
            }}
          >
            {getTranslation(relationshipFamilyStatus,lang)}
          </h4>

          <Table size="sm" className="table-auto table-bordered">
            <tbody style={{ fontSize: "14px" }}>
              {isLoading ? (
                <tr>
                  <td colSpan="2" className="text-center">
                    <Spinner
                      className={
                        selectedSpinner?.spinnerClass || "spinner-border"
                      }
                    />
                  </td>
                </tr>
              ) : viewIRFData ? (
                <>
                  {/* User Info */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Name/नाम",lang)}</th>
                    <td className="border p-3">{viewIRFData.name}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Relative Name/रिश्तेदार का नाम",lang)}</th>
                    <td className="border p-3">{viewIRFData.relative_name}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Gender/लिंग",lang)}</th>
                    <td className="border p-3">{viewIRFData.gender}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Phone/फ़ोन",lang)}</th>
                    <td className="border p-3">{viewIRFData.phone}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Email/ईमेल",lang)}</th>
                    <td className="border p-3">{viewIRFData.email}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Date of Birth/जन्म तिथि",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.dob
                        ? new Date(viewIRFData.dob).toLocaleDateString()
                        : ""}
                    </td>
                  </tr>

                  {/* Admission Details */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Admit Date/प्रवेश तिथि",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.admit_date
                        ? new Date(viewIRFData.admit_date).toLocaleDateString()
                        : ""}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Ward Name/वार्ड का नाम",lang)}</th>
                    <td className="border p-3">{viewIRFData.ward_name}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Visit No/विज़िट नं.",lang)}</th>
                    <td className="border p-3">{viewIRFData.visit_no}</td>
                  </tr>

                  {/* Assessment */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Assessment Date/मूल्यांकन तिथि",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.date_of_assessment
                        ? new Date(
                            viewIRFData.date_of_assessment
                          ).toLocaleDateString()
                        : ""}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Relationship Status/रिश्ते की स्थिति",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.relationship_status}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Marriage Arrangement/विवाह व्यवस्था",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.marriage_arrangement}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("After Marriage Status/शादी के बाद की स्थिति",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.after_marriage_status}
                    </td>
                  </tr>

                  {/* Family Members */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Family Members/परिवार के सदस्य",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.family_members?.length > 0 ? (
                        <Table size="sm" bordered>
                          <thead>
                            <tr>
                              <th>{getTranslation("Name/नाम",lang)}</th>
                              <th>{getTranslation("Relation/रिश्ता",lang)}</th>
                              <th>{getTranslation("Age/आयु",lang)}</th>
                              <th>{getTranslation("Living Status/जीवन स्तर",lang)}</th>
                              <th>{getTranslation("Physical Disorder/शारीरिक विकार",lang)}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {viewIRFData.family_members.map((member, i) => (
                              <tr key={i}>
                                <td>{member.name}</td>
                                <td>{member.relation}</td>
                                <td>{member.age}</td>
                                <td>{member.living_status}</td>
                                <td>{member.physical_disorder}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      ) : (
                        getTranslation("No Family Members/कोई पारिवारिक सदस्य नहीं",lang)
                      )}
                    </td>
                  </tr>

                  {/* Family History */}
                  <tr>
                    <th className="text-start p-3">
                     {getTranslation(" Family History (Father Side)/पारिवारिक इतिहास (पिता पक्ष)",lang)}
                    </th>
                    <td className="border p-3">
                      <Table size="sm" bordered>
                        <thead>
                          <tr>
                            <th>{getTranslation("Member/सदस्य",lang)}</th>
                            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
                            <th>{getTranslation("Substance/पदार्थ",lang)}</th>
                            <th>{getTranslation("Psych/साइक",lang)}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(
                            viewIRFData.family_history_details?.father_side ||
                              {}
                          ).map(([key, val]) => (
                            <tr key={key}>
                              <td>{key}</td>
                              <td>{val.alcohol}</td>
                              <td>{val.substance}</td>
                              <td>{val.psych}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                      {getTranslation("Family History (Mother Side)/पारिवारिक इतिहास (मातृ पक्ष)",lang)}
                    </th>
                    <td className="border p-3">
                      <Table size="sm" bordered>
                        <thead>
                          <tr>
                            <th>{getTranslation("Member/सदस्य",lang)}</th>
                            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
                            <th>{getTranslation("Substance/पदार्थ",lang)}</th>
                            <th>{getTranslation("Psych/साइक",lang)}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(
                            viewIRFData.family_history_details?.mother_side ||
                              {}
                          ).map(([key, val]) => (
                            <tr key={key}>
                              <td>{key}</td>
                              <td>{val.alcohol}</td>
                              <td>{val.substance}</td>
                              <td>{val.psych}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </td>
                  </tr>

                  {/* Other Info */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Disorder Description/विकार विवरण",lang)}</th>
                    <td className="border p-3">{viewIRFData.disorder_desc}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                      {getTranslation("Psych Problem Description/मनोवैज्ञानिक समस्या का विवरण",lang)}
                    </th>
                    <td className="border p-3">
                      {viewIRFData.psych_problem_desc}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                      {getTranslation("Any Other Father Side Mention/पिता पक्ष का कोई अन्य उल्लेख",lang)}
                    </th>
                    <td className="border p-3">
                      {viewIRFData.any_other_father_side_mention}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                      {getTranslation("Any Other Mother Side Mention/माँ की ओर से कोई अन्य उल्लेख",lang)}
                    </th>
                    <td className="border p-3">
                      {viewIRFData.any_other_mother_side_mention}
                    </td>
                  </tr>

                  {/* Current Status */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Current Status/वर्तमान स्थिति",lang)}</th>
                    <td className="border p-3">{viewIRFData.current_status}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                     {getTranslation(" Bonding Relation with User/उपयोगकर्ता के साथ संबंध बनाना",lang)}
                    </th>
                    <td className="border p-3">
                      {viewIRFData.bonding_relation_with_user}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">
                     {getTranslation(" Family Behavior with Patient/रोगी के साथ पारिवारिक व्यवहार",lang)}
                    </th>
                    <td className="border p-3">
                      {viewIRFData.family_behavior_with_patient}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Head of Family/परिवार का मुखिया",lang)}</th>
                    <td className="border p-3">{viewIRFData.head_of_family}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Family Relationships/पारिवारिक रिश्ते",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.family_relationships}
                    </td>
                  </tr>

                  {/* Meta */}
                  <tr>
                    <th className="text-start p-3">{getTranslation("Status/स्थिति",lang)}</th>
                    <td className="border p-3">{viewIRFData.status}</td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Created At/बनाया गया",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.created_at
                        ? new Date(viewIRFData.created_at).toLocaleString()
                        : ""}
                    </td>
                  </tr>
                  <tr>
                    <th className="text-start p-3">{getTranslation("Updated At/अपडेट किया गया",lang)}</th>
                    <td className="border p-3">
                      {viewIRFData.updated_at
                        ? new Date(viewIRFData.updated_at).toLocaleString()
                        : ""}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan="2" className="text-center">
                   {getTranslation(" No data available/कोई डेटा मौजूद नहीं",lang)}
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>

        <ModalActionButtons
          onClose={closeAllmodal}
          onPrint={handlePrint}
          onDownload={handleDownloadPDF}
          isDownloading={pfaDownload}
          downloadText={getTranslation("Download IRF Report / आईआरएफ रिपोर्ट डाउनलोड करें", lang)}
        />
      </CommonModal>
      {/* View IRF form data end */}

      {/* IRF edit form start */}
      <CommonModal
        isOpen={IRFEditModal}
        title={getTranslation(`Edit ${relationshipFamilyStatus}`,lang)}
        toggler={closeAllmodal}
        maxWidth="1200px"
      >
        {IRFEditData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={IRFEditData} />
          </div>
        )}

<div className="row px-3 pt-4 pb-3">
        <form onSubmit={(e)=>{
          e.preventDefault();
          handleIRFUpdate();
        }}>
  <div className="row">
    {/* Date of Assessment */}
    <div className="col-md-12 mb-3">
      <Label className="col-sm-12 col-form-label col-xl-6">
        {getTranslation(dateOfAssessment,lang)}
      </Label>
      <Col xl="5" sm="12">
        <div className="input-group">
          <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
            className="form-control digits"
            selected={safeDate(IRFEditData?.date_of_assessment)}
            onChange={(date) =>
              setIRFEditData((prev) => ({ ...prev, date_of_assessment: date }))
            }
          />
        </div>
      </Col>
    </div>

    {/* Relationship Status */}
    <div className="col-md-6">
      <Label>{getTranslation(relationshipStatus,lang)}</Label>
      {/* <Input
        type="textarea"
        rows="3"
        value={IRFEditData?.relationship_status || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({
            ...prev,
            relationship_status: e.target.value,
          }))
        }
      /> */}

{/* <VoiceTextarea
      rows="3"
      value={IRFEditData?.relationship_status || ""}
      onChange={(e) =>
        setIRFEditData((prev) => ({
          ...prev,
          relationship_status: e.target.value,
        }))
      }
/> */}

<select
  className="form-control"
  name="relationship_status"
  value={IRFEditData?.relationship_status || ""}
  onChange={(e) =>
    setIRFEditData((prev) => ({
      ...prev,
      relationship_status: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Single">
    {getTranslation("Single / सिंगल", lang)}
  </option>

  <option value="Married">
    {getTranslation("Married / शादीशुदा", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग", lang)}
  </option>

  <option value="Widower">
    {getTranslation("Widower / विधवा", lang)}
  </option>

  <option value="Commited">
    {getTranslation("Commited / कमिटेड", lang)}
  </option>

  <option value="Broked up">
    {getTranslation("Broked up / ब्रेक अप", lang)}
  </option>
</select>


    </div>

    {/* Marriage Arrangement */}
    <div className="col-md-6">
      <FormGroup className="mb-0">
        <Label>{getTranslation(MarriageArrangement,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.marriage_arrangement || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({
              ...prev,
              marriage_arrangement: e.target.value,
            }))
          }
        /> */}

{/* <VoiceTextarea
     rows="3"
     value={IRFEditData?.marriage_arrangement || ""}
     onChange={(e) =>
       setIRFEditData((prev) => ({
         ...prev,
         marriage_arrangement: e.target.value,
       }))
     }
/> */}

<select
  className="form-control"
  name="marriage_arrangement"
  value={IRFEditData?.marriage_arrangement || ""}
  onChange={(e) =>
    setIRFEditData((prev) => ({
      ...prev,
      marriage_arrangement: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="NA">
    {getTranslation("NA / ना", lang)}
  </option>

  <option value="Arrange">
    {getTranslation("Arrange / व्यवस्था", lang)}
  </option>

  <option value="Love">
    {getTranslation("Love / प्यार", lang)}
  </option>

  <option value="Love Cum Arrange">
    {getTranslation("Love Cum Arrange / प्यार सह व्यवस्था", lang)}
  </option>
</select>


      </FormGroup>
    </div>

    {/* After Marriage Life */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(afterMerriageLife,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.after_marriage_status || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({
              ...prev,
              after_marriage_status: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
    rows="3"
    value={IRFEditData?.after_marriage_status || ""}
    onChange={(e) =>
      setIRFEditData((prev) => ({
        ...prev,
        after_marriage_status: e.target.value,
      }))
    }
/>

      </FormGroup>
    </div>

    {/* Members Table */}
    <div className="col-md-12">
      <h5 className="fw-bold mb-2">{getTranslation("Family Details / परिवार का विवरण", lang)}</h5>
      <div className="table-responsive">
        <Table bordered>
          <thead>
            <tr>
              <th>{getTranslation(nameisThere,lang)}</th>
              <th>{getTranslation(relationisThere,lang)}</th>
              <th>{getTranslation(relationisAge,lang)}</th>
              <th>{getTranslation(livingStatus,lang)}</th>
              <th>{getTranslation(AnyPhysicalDisorder,lang)}</th>
              <th>{getTranslation(cheifAction,lang)}</th>
            </tr>
          </thead>
          <tbody>
            {IRFEditData?.family_members?.map((inter, index) => (
              <tr key={index}>
                {["name", "relation", "age", "living_status", "physical_disorder"].map((field) => (
                  <td key={field}>
                    <Input
                      type="text"
                      value={inter[field] || ""}
                      onChange={(e) => {
                        const updated = [...IRFEditData.family_members];
                        updated[index][field] = e.target.value;
                        setIRFEditData((prev) => ({
                          ...prev,
                          family_members: updated,
                        }));
                      }}
                    />
                  </td>
                ))}
                <td>
                  {index > 0 && (
                    <Button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        const updated = IRFEditData.family_members.filter((_, i) => i !== index);
                        setIRFEditData((prev) => ({
                          ...prev,
                          family_members: updated,
                        }));
                      }}
                    >
                      {getTranslation("Remove/निकालना",lang)}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Button
          type="button"
          className="btn btn-secondary mt-4 mb-3"
          onClick={() =>
            setIRFEditData((prev) => ({
              ...prev,
              family_members: [
                ...prev.family_members,
                { name: "", relation: "", age: "", living_status: "", physical_disorder: "" },
              ],
            }))
          }
        >
         {getTranslation("+ Add More/+ और जोड़ें",lang)}
        </Button>
      </div>

      <FormGroup className="mb-0">
      <Label>{getTranslation(ifAnyDisorder,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.disorder_desc || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({ ...prev, disorder_desc: e.target.value }))
          }
        /> */}

<VoiceTextarea
  rows="3"
  value={IRFEditData?.disorder_desc || ""}
  onChange={(e) =>
    setIRFEditData((prev) => ({ ...prev, disorder_desc: e.target.value }))
  }
/>

      </FormGroup>
    </div>

    {/* Family History Substance Abuse */}
    <div className="col-md-12 mb-4">
      <div className="table-responsive">
        <p className="mt-3 mb-3">{getTranslation(familyHistorySubstanceAbuse,lang)}</p>
        <Table bordered>
          <thead>
            <tr>
            <th>{getTranslation("Mother Side/मातृ पक्ष",lang)}</th>
            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
            <th>{getTranslation("substance/पदार्थ",lang)}</th>
            <th>{getTranslation("Psych/साइक",lang)}</th>
            <th>{getTranslation("Father Side/पिता पक्ष",lang)}</th>
            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
            <th>{getTranslation("substance/पदार्थ",lang)}</th>
            <th>{getTranslation("Psych/साइक",lang)}</th>
            </tr>
          </thead>
          <tbody>
  {["grandmother", "grandfather", "mother", "aunt", "uncle"].map((relative) => (
    <tr key={`mother-${relative}`}>
      {/* Mother side */}
      <td>{relative}</td>
      {["alcohol", "substance", "psych"].map((field) => (
        <td key={`mother-${relative}-${field}`}>
          <Input
            type="checkbox"
              className="checkbox_animated"
            checked={IRFEditData?.family_history_details?.mother_side?.[relative]?.[field] === "Yes"}
            onChange={(e) =>
              setIRFEditData((prev) => ({
                ...prev,
                family_history_details: {
                  ...prev.family_history_details,
                  mother_side: {
                    ...prev.family_history_details.mother_side,
                    [relative]: {
                      ...(prev.family_history_details?.mother_side?.[relative] || {}),
                      [field]: e.target.checked ? "Yes" : "No",
                    },
                  },
                },
              }))
            }
          />
        </td>
      ))}

      {/* Father side */}
      <td>{relative === "mother" ? "father" : relative}</td>
      {["alcohol", "substance", "psych"].map((field) => (
        <td key={`father-${relative}-${field}`}>
          <Input
            type="checkbox"
            className="checkbox_animated"
            checked={IRFEditData?.family_history_details?.father_side?.[relative === "mother" ? "father" : relative]?.[field] === "Yes"}
            onChange={(e) =>
              setIRFEditData((prev) => ({
                ...prev,
                family_history_details: {
                  ...prev.family_history_details,
                  father_side: {
                    ...prev.family_history_details.father_side,
                    [relative === "mother" ? "father" : relative]: {
                      ...(prev.family_history_details?.father_side?.[relative === "mother" ? "father" : relative] || {}),
                      [field]: e.target.checked ? "Yes" : "No",
                    },
                  },
                },
              }))
            }
          />
        </td>
      ))}
    </tr>
  ))}
  {/* Any Other */}
  <tr>
    {/* Mother side */}
    <td>{getTranslation(anyOtherPlsMention,lang)}</td>
    <td colSpan={3}>
      <Input
        type="text"
        value={IRFEditData?.any_other_mother_side_mention || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({
            ...prev,
            any_other_mother_side_mention: e.target.value, // ✅ keep at root
          }))
        }
      />
    </td>

    {/* Father side */}
    <td>{getTranslation(anyOtherPlsMention,lang)}</td>
    <td colSpan={3}>
      <Input
        type="text"
        value={IRFEditData?.any_other_father_side_mention || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({
            ...prev,
            any_other_father_side_mention: e.target.value, // ✅ keep at root
          }))
        }
      />
    </td>
  </tr>
</tbody>



        </Table>
      </div>
    </div>

    {/* Psychological Problem */}
    <div className="col-md-12 mt-3">
      <Label>{getTranslation(anyOtherPlsMention1,lang)}</Label>
      {/* <Input
        type="textarea"
        rows="3"
        value={IRFEditData?.psych_problem_desc || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({ ...prev, psych_problem_desc: e.target.value }))
        }
      /> */}

<VoiceTextarea
   rows="3"
   value={IRFEditData?.psych_problem_desc || ""}
   onChange={(e) =>
     setIRFEditData((prev) => ({ ...prev, psych_problem_desc: e.target.value }))
   }
/>

    </div>

    {/* Current Status */}
    <div className="col-md-12 mt-3 mb-3">
      <Label>{getTranslation(currentStatus,lang)}</Label>
      {/* <Input
        type="text"
        value={IRFEditData?.current_status || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({ ...prev, current_status: e.target.value }))
        }
      /> */}
      <select
  className="form-control"
  name="current_status"
  value={IRFEditData?.current_status || ""}
  onChange={(e) =>
    setIRFEditData((prev) => ({
      ...prev,
      current_status: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Active">
    {getTranslation("Active / एक्टिव", lang)}
  </option>

  <option value="Non Active">
    {getTranslation("Non Active / नॉन एक्टिव", lang)}
  </option>

  <option value="Passed Away">
    {getTranslation("Passed Away / निधन हो गया", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग हो गया", lang)}
  </option>

  <option value="Others">
    {getTranslation("Others / अन्य", lang)}
  </option>
</select>

    </div>

    {/* Relationship with User */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(howWasBonding,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.bonding_relation_with_user || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({
              ...prev,
              bonding_relation_with_user: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
     rows="3"
     value={IRFEditData?.bonding_relation_with_user || ""}
     onChange={(e) =>
       setIRFEditData((prev) => ({
         ...prev,
         bonding_relation_with_user: e.target.value,
       }))
     }
/>

      </FormGroup>
    </div>

    {/* Family Behavior */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(familyBehaviorPatient,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.family_behavior_with_patient || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({
              ...prev,
              family_behavior_with_patient: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
    rows="3"
    value={IRFEditData?.family_behavior_with_patient || ""}
    onChange={(e) =>
      setIRFEditData((prev) => ({
        ...prev,
        family_behavior_with_patient: e.target.value,
      }))
    }
/>

      </FormGroup>
    </div>

    {/* Head of Family */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(monitoringFamily,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.head_of_family || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({ ...prev, head_of_family: e.target.value }))
          }
        /> */}

<VoiceTextarea
   rows="3"
   value={IRFEditData?.head_of_family || ""}
   onChange={(e) =>
     setIRFEditData((prev) => ({ ...prev, head_of_family: e.target.value }))
   }
/>

      </FormGroup>
    </div>

    {/* Relationships with Family */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(ralationshipFamilyMember,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFEditData?.family_relationships || ""}
          onChange={(e) =>
            setIRFEditData((prev) => ({
              ...prev,
              family_relationships: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
     rows="3"
     value={IRFEditData?.family_relationships || ""}
     onChange={(e) =>
       setIRFEditData((prev) => ({
         ...prev,
         family_relationships: e.target.value,
       }))
     }
/>

      </FormGroup>
    </div>

    {/* Submit */}
    <div className="d-flex gap-3">
      <Button color="primary" type="submit" disabled={isLoading}>
        {isLoading ? (
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        ) : (
          getTranslation("Submit Relationship & Family Status / रिश्ते और पारिवारिक स्थिति",lang)
        )}
      </Button>
    </div>
  </div>
</form>

        </div>
        
      </CommonModal>

      {/* IRF edit form end */}



       {/* IRF Prefill form start */}
<CommonModal
  isOpen={IRFPrefillModal}
  title={getTranslation(`Readmission ${relationshipFamilyStatus}`,lang)}
  toggler={closeAllmodal}
  maxWidth="1200px"
>
        {IRFPrefillData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={IRFPrefillData} />
          </div>
        )}
  <div className="row px-3 pt-4 pb-3">
    <form
      onSubmit={SubmitIRFReadmissionFormHandler}
    >
      <div className="row">
        {/* Date of Assessment */}
        <div className="col-md-12 mb-3">
          <Label className="col-sm-12 col-form-label col-xl-6">
            {getTranslation(dateOfAssessment,lang)}
          </Label>
          <Col xl="5" sm="12">
            <div className="input-group">
              <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
                className="form-control digits"
                selected={safeDate(IRFPrefillData?.date_of_assessment)}
                onChange={(date) =>
                  setIRFPrefillData((prev) => ({
                    ...prev,
                    date_of_assessment: date,
                  }))
                }
              />
            </div>
          </Col>
        </div>

        {/* Relationship Status */}
        <div className="col-md-6">
          <Label>{getTranslation(relationshipStatus,lang)}</Label>
          {/* <Input
            type="textarea"
            rows="3"
            value={IRFPrefillData?.relationship_status || ""}
            onChange={(e) =>
              setIRFPrefillData((prev) => ({
                ...prev,
                relationship_status: e.target.value,
              }))
            }
          /> */}

{/* <VoiceTextarea
      rows="3"
      value={IRFPrefillData?.relationship_status || ""}
      onChange={(e) =>
        setIRFPrefillData((prev) => ({
          ...prev,
          relationship_status: e.target.value,
        }))
      }
/> */}

<select
  className="form-control"
  name="relationship_status"
  value={IRFPrefillData?.relationship_status || ""}
  onChange={(e) =>
    setIRFPrefillData((prev) => ({
      ...prev,
      relationship_status: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Single">
    {getTranslation("Single / सिंगल", lang)}
  </option>

  <option value="Married">
    {getTranslation("Married / शादीशुदा", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग", lang)}
  </option>

  <option value="Widower">
    {getTranslation("Widower / विधवा", lang)}
  </option>

  <option value="Commited">
    {getTranslation("Commited / कमिटेड", lang)}
  </option>

  <option value="Broked up">
    {getTranslation("Broked up / ब्रेक अप", lang)}
  </option>
</select>


        </div>

        {/* Marriage Arrangement */}
        <div className="col-md-6">
          <FormGroup className="mb-0">
            <Label>{getTranslation(MarriageArrangement,lang)}</Label>
            {/* <Input
              type="textarea"
              rows="3"
              value={IRFPrefillData?.marriage_arrangement || ""}
              onChange={(e) =>
                setIRFPrefillData((prev) => ({
                  ...prev,
                  marriage_arrangement: e.target.value,
                }))
              }
            /> */}

{/* <VoiceTextarea
     rows="3"
     value={IRFPrefillData?.marriage_arrangement || ""}
     onChange={(e) =>
       setIRFPrefillData((prev) => ({
         ...prev,
         marriage_arrangement: e.target.value,
       }))
     }
/> */}

<select
  className="form-control"
  name="marriage_arrangement"
  value={IRFPrefillData?.marriage_arrangement || ""}
  onChange={(e) =>
    setIRFPrefillData((prev) => ({
      ...prev,
      marriage_arrangement: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="NA">
    {getTranslation("NA / ना", lang)}
  </option>

  <option value="Arrange">
    {getTranslation("Arrange / व्यवस्था", lang)}
  </option>

  <option value="Love">
    {getTranslation("Love / प्यार", lang)}
  </option>

  <option value="Love Cum Arrange">
    {getTranslation("Love Cum Arrange / प्यार सह व्यवस्था", lang)}
  </option>
</select>


          </FormGroup>
        </div>

        {/* After Marriage Life */}
        <div className="col-md-12">
          <FormGroup className="mb-0">
            <Label>{getTranslation(afterMerriageLife,lang)}</Label>
            {/* <Input
              type="textarea"
              rows="3"
              value={IRFPrefillData?.after_marriage_status || ""}
              onChange={(e) =>
                setIRFPrefillData((prev) => ({
                  ...prev,
                  after_marriage_status: e.target.value,
                }))
              }
            /> */}

<VoiceTextarea
     rows="3"
     value={IRFPrefillData?.after_marriage_status || ""}
     onChange={(e) =>
       setIRFPrefillData((prev) => ({
         ...prev,
         after_marriage_status: e.target.value,
       }))
     }
/>

          </FormGroup>
        </div>

        {/* Members Table */}
        <div className="col-md-12">
          <h5 className="fw-bold mb-2">{getTranslation("Family Details / परिवार का विवरण", lang)}</h5>
          <div className="table-responsive">
            <Table bordered>
              <thead>
                <tr>
                <th scope="col">{getTranslation(nameisThere,lang)}</th>
                <th scope="col">{getTranslation(relationisThere,lang)}</th>
                <th scope="col">{getTranslation(relationisAge,lang)}</th>
                <th scope="col">{getTranslation(livingStatus,lang)}</th>
                <th scope="col">{getTranslation(AnyPhysicalDisorder,lang)}</th>
                <th scope="col">{getTranslation(cheifAction,lang)}</th>
                </tr>
              </thead>
              <tbody>
                {IRFPrefillData?.family_members?.map((inter, index) => (
                  <tr key={index}>
                    {[
                      "name",
                      "relation",
                      "age",
                      "living_status",
                      "physical_disorder",
                    ].map((field) => (
                      <td key={field}>
                        <Input
                          type="text"
                          value={inter[field] || ""}
                          onChange={(e) => {
                            const updated = [
                              ...IRFPrefillData.family_members,
                            ];
                            updated[index][field] = e.target.value;
                            setIRFPrefillData((prev) => ({
                              ...prev,
                              family_members: updated,
                            }));
                          }}
                        />
                      </td>
                    ))}
                    <td>
                      {index > 0 && (
                        <Button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => {
                            const updated =
                              IRFPrefillData.family_members.filter(
                                (_, i) => i !== index
                              );
                            setIRFPrefillData((prev) => ({
                              ...prev,
                              family_members: updated,
                            }));
                          }}
                        >
                          {getTranslation("Remove/निकालना",lang)}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Button
              type="button"
              className="btn btn-secondary mt-4 mb-3"
              onClick={() =>
                setIRFPrefillData((prev) => ({
                  ...prev,
                  family_members: [
                    ...(prev.family_members || []),
                    {
                      name: "",
                      relation: "",
                      age: "",
                      living_status: "",
                      physical_disorder: "",
                    },
                  ],
                }))
              }
            >
              {getTranslation("+ Add More/+ और जोड़ें",lang)}
            </Button>
          </div>
        </div>

        {/* ...apply same pattern for rest of fields... */}
        <FormGroup className="mb-0">
        <Label>{getTranslation(ifAnyDisorder,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFPrefillData?.disorder_desc || ""}
          onChange={(e) =>
            setIRFPrefillData((prev) => ({ ...prev, disorder_desc: e.target.value }))
          }
        /> */}

<VoiceTextarea
   rows="3"
   value={IRFPrefillData?.disorder_desc || ""}
   onChange={(e) =>
     setIRFPrefillData((prev) => ({ ...prev, disorder_desc: e.target.value }))
   }
/>

      </FormGroup>


      {/* Family History Substance Abuse */}
    <div className="col-md-12 mb-4">
      <div className="table-responsive">
        <p className="mt-3 mb-3">{getTranslation(familyHistorySubstanceAbuse,lang)}</p>
        <Table bordered>
          <thead>
            <tr>
            <th>{getTranslation("Mother Side/मातृ पक्ष",lang)}</th>
            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
            <th>{getTranslation("substance/पदार्थ",lang)}</th>
            <th>{getTranslation("Psych/साइक",lang)}</th>
            <th>{getTranslation("Father Side/पिता पक्ष",lang)}</th>
            <th>{getTranslation("NA / लागू नहीं", lang)}</th>
            <th>{getTranslation("substance/पदार्थ",lang)}</th>
            <th>{getTranslation("Psych/साइक",lang)}</th>
            </tr>
          </thead>
          <tbody>
  {["grandmother", "grandfather", "mother", "aunt", "uncle"].map((relative) => (
    <tr key={`mother-${relative}`}>
      {/* Mother side */}
      <td>{relative}</td>
      {["alcohol", "substance", "psych"].map((field) => (
        <td key={`mother-${relative}-${field}`}>
          <Input
            type="checkbox"
              className="checkbox_animated"
            checked={IRFPrefillData?.family_history_details?.mother_side?.[relative]?.[field] === "Yes"}
            onChange={(e) =>
              setIRFPrefillData((prev) => ({
                ...prev,
                family_history_details: {
                  ...prev.family_history_details,
                  mother_side: {
                    ...prev.family_history_details.mother_side,
                    [relative]: {
                      ...(prev.family_history_details?.mother_side?.[relative] || {}),
                      [field]: e.target.checked ? "Yes" : "No",
                    },
                  },
                },
              }))
            }
          />
        </td>
      ))}

      {/* Father side */}
      <td>{relative === "mother" ? "father" : relative}</td>
      {["alcohol", "substance", "psych"].map((field) => (
        <td key={`father-${relative}-${field}`}>
          <Input
            type="checkbox"
            className="checkbox_animated"
            checked={IRFPrefillData?.family_history_details?.father_side?.[relative === "mother" ? "father" : relative]?.[field] === "Yes"}
            onChange={(e) =>
              setIRFPrefillData((prev) => ({
                ...prev,
                family_history_details: {
                  ...prev.family_history_details,
                  father_side: {
                    ...prev.family_history_details.father_side,
                    [relative === "mother" ? "father" : relative]: {
                      ...(prev.family_history_details?.father_side?.[relative === "mother" ? "father" : relative] || {}),
                      [field]: e.target.checked ? "Yes" : "No",
                    },
                  },
                },
              }))
            }
          />
        </td>
      ))}
    </tr>
  ))}
  {/* Any Other */}
  <tr>
    {/* Mother side */}
    <td>{getTranslation(anyOtherPlsMention,lang)}</td>
    <td colSpan={3}>
      <Input
        type="text"
        value={IRFPrefillData?.any_other_mother_side_mention || ""}
        onChange={(e) =>
          setIRFPrefillData((prev) => ({
            ...prev,
            any_other_mother_side_mention: e.target.value, // ✅ keep at root
          }))
        }
      />
    </td>

    {/* Father side */}
    <td>{getTranslation(anyOtherPlsMention,lang)}</td>
    <td colSpan={3}>
      <Input
        type="text"
        value={IRFEditData?.any_other_father_side_mention || ""}
        onChange={(e) =>
          setIRFEditData((prev) => ({
            ...prev,
            any_other_father_side_mention: e.target.value, // ✅ keep at root
          }))
        }
      />
    </td>
  </tr>
</tbody>



        </Table>
      </div>
    </div>



     {/* Psychological Problem */}
     <div className="col-md-12 mt-3">
      <Label>{getTranslation(anyOtherPlsMention1,lang)}</Label>
      {/* <Input
        type="textarea"
        rows="3"
        value={IRFPrefillData?.psych_problem_desc || ""}
        onChange={(e) =>
          setIRFPrefillData((prev) => ({ ...prev, psych_problem_desc: e.target.value }))
        }
      /> */}

<VoiceTextarea
    rows="3"
    value={IRFPrefillData?.psych_problem_desc || ""}
    onChange={(e) =>
      setIRFPrefillData((prev) => ({ ...prev, psych_problem_desc: e.target.value }))
    }
/>

    </div>

    {/* Current Status */}
    <div className="col-md-12 mt-3 mb-3">
      <Label>{getTranslation(currentStatus,lang)}</Label>
      {/* <Input
        type="text"
        value={IRFPrefillData?.current_status || ""}
        onChange={(e) =>
          setIRFPrefillData((prev) => ({ ...prev, current_status: e.target.value }))
        }
      /> */}
      <select
  className="form-control"
  name="current_status"
  value={IRFPrefillData?.current_status || ""}
  onChange={(e) =>
    setIRFPrefillData((prev) => ({
      ...prev,
      current_status: e.target.value,
    }))
  }
>
  <option value="">{getTranslation("Select / चुनें", lang)}</option>

  <option value="Active">
    {getTranslation("Active / एक्टिव", lang)}
  </option>

  <option value="Non Active">
    {getTranslation("Non Active / नॉन एक्टिव", lang)}
  </option>

  <option value="Passed Away">
    {getTranslation("Passed Away / निधन हो गया", lang)}
  </option>

  <option value="Seprated">
    {getTranslation("Seprated / अलग हो गया", lang)}
  </option>

  <option value="Others">
    {getTranslation("Others / अन्य", lang)}
  </option>
</select>

    </div>

    {/* Relationship with User */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(howWasBonding,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFPrefillData?.bonding_relation_with_user || ""}
          onChange={(e) =>
            setIRFPrefillData((prev) => ({
              ...prev,
              bonding_relation_with_user: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
     rows="3"
     value={IRFPrefillData?.bonding_relation_with_user || ""}
     onChange={(e) =>
       setIRFPrefillData((prev) => ({
         ...prev,
         bonding_relation_with_user: e.target.value,
       }))
     }
/>

      </FormGroup>
    </div>

    {/* Family Behavior */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(familyBehaviorPatient,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFPrefillData?.family_behavior_with_patient || ""}
          onChange={(e) =>
            setIRFPrefillData((prev) => ({
              ...prev,
              family_behavior_with_patient: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
    rows="3"
    value={IRFPrefillData?.family_behavior_with_patient || ""}
    onChange={(e) =>
      setIRFPrefillData((prev) => ({
        ...prev,
        family_behavior_with_patient: e.target.value,
      }))
    }
/>

      </FormGroup>
    </div>

    {/* Head of Family */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(monitoringFamily,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFPrefillData?.head_of_family || ""}
          onChange={(e) =>
            setIRFPrefillData((prev) => ({ ...prev, head_of_family: e.target.value }))
          }
        /> */}

<VoiceTextarea
    rows="3"
    value={IRFPrefillData?.head_of_family || ""}
    onChange={(e) =>
      setIRFPrefillData((prev) => ({ ...prev, head_of_family: e.target.value }))
    }
/>

      </FormGroup>
    </div>

    {/* Relationships with Family */}
    <div className="col-md-12">
      <FormGroup className="mb-0">
        <Label>{getTranslation(ralationshipFamilyMember,lang)}</Label>
        {/* <Input
          type="textarea"
          rows="3"
          value={IRFPrefillData?.family_relationships || ""}
          onChange={(e) =>
            setIRFPrefillData((prev) => ({
              ...prev,
              family_relationships: e.target.value,
            }))
          }
        /> */}

<VoiceTextarea
      rows="3"
      value={IRFPrefillData?.family_relationships || ""}
      onChange={(e) =>
        setIRFPrefillData((prev) => ({
          ...prev,
          family_relationships: e.target.value,
        }))
      }
/>

      </FormGroup>
    </div>

        {/* Submit */}
        <div className="d-flex gap-3">
          <Button color="primary" type="submit" disabled={isLoading}>
            {isLoading ? (
              <span
                className="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              ></span>
            ) : (
              getTranslation("Readmission Relationship & Family Status / रिश्ते और पारिवारिक स्थिति",lang)
            )}
          </Button>
        </div>
      </div>
    </form>
  </div>
</CommonModal>
{/* IRF Prefill form end */}

      {/* View user details modal */}
      <UserDetailsModal
        isOpen={viewUserDetailsModal}
        userId={selectedViewUserId}
        toggler={() => setViewUserDetailsModal(false)}
      />

    </Fragment>
  );
}

export default RelationshipFamily;
