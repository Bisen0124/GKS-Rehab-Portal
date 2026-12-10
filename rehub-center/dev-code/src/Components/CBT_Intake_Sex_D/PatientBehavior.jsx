import { React, useState, useEffect, Fragment, useRef } from "react";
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
import { consent, dateOfAssessment, prepared, signature } from "../../Constant";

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

const attitudeOptions = [
  "Cooperative / सहयोगी",
  "Confident / आत्मविश्वासी",
  "Interested / दिलचस्पी रखने वाला",
  "Attentive / चौकस",
  "Frank / स्पष्टवादी",
  "Playful / चंचल",
  "Ingratiating / कृपालु",
  "Suspicious / संदेह",
  "Seductive / मोहक",
  "Defensive / रक्षात्मक",
  "Secretive / गुप्त",
  "Uncooperative / असहयोगी",
  "Evasive / टालमटोल करने वाला",
  "Inhibited / संकोची",
  "Shy / शर्मीला",
  "Childish / बचकाना",
  "Guarded / सतर्क",
  "Attention-seeking / ध्यान आकर्षित करने वाला",
  "Exhibitionistic / प्रदर्शनकारी",
  "Hostile / शत्रुतापूर्ण",
];

const silentBehaviorOptions = [
  "Anger / क्रोध",
  "Perfectionism / पूर्णतावाद",
  "Dishonesty / बेईमानी",
  "Jealousy / ईर्ष्या",
  "Self-pity / आत्म-दया",
  "Self-justification / आत्म-औचित्य",
  "Codependence / सह-निर्भरता",
  "Resentment / नाराजगी",
  "Egotism / अहंकारवाद",
  "Defensiveness / रक्षात्मकता",
  "Impatience / अधीरता",
  "Fear / डर",
  "Selfishness / स्वार्थ",
  "Close mindedness / संकीर्ण मानसिकता",
  "Blaming / दोष लगाना",
  "Denial / अस्वीकार",
];

const questions = [
  { en: "Do ever use Substance alone? / क्या अकेले मादक पदार्थ उपयोग करते हैं?" },
  { en: "Moody personality? / मूडी व्यक्तित्व?" },
  { en: "Always worried? / हमेशा चिंतित रहते हैं?" },
  { en: "Always Sad? / हमेशा उदास रहते हैं?" },
  { en: "Lack of confidence? / आत्मविश्वास की कमी?" },
  { en: "Stubborn nature? / जिद्दी स्वभाव?" },
  { en: "Instant and too much aggressive? / तत्काल और बहुत अधिक आक्रामक?" },
  { en: "Uses Slang language? (Bad words) / अपशब्दों का प्रयोग करता है? (बुरे शब्द)" },
  { en: "Disrespects parents? (does not agree to anything) / माता-पिता का अनादर करता है?" },
  { en: "Vandalizes the house? / घर में तोड़फोड़ करते हैं?" },
  { en: "Does fight at home? (with mother, father, wife, children, brother, sister) / क्या घर पर झगड़ते हैं? (मातापिता, पत्नीबच्चों, भाईबहन के साथ)" },
  { en: "Tells lies? / क्या झूठ बोलते हैं ?" },
  { en: "Is it too expensive? (not value money) / क्या बहुत खर्चीले हैं? (पैसे की कीमत नहीं)" },
  { en: "Steals Theft? / क्या चोरी की है?" },
  { en: "Borrows? / क्या उधार लिया है?" },
  { en: "Do gambles/speculate? / क्या जुआ खेलते हैं / सट्टा खेलते हैं?" },
  { en: "Did you Bluff the people? / क्या लोगों को झांसा (ब्लफ) दिया?" },
  { en: "Admit mistakes? / क्या अपनी गलती स्वीकार करते हैं?" },
  { en: "There is no sense of responsibility? / क्या जिम्मेदारी का कोई अहसास नहीं है?" },
  { en: "Do Compassion and sympathy for anyone? / किसी के प्रति दया और सहानुभूति है?" },
  { en: "Are lazy/slacker/careless? / क्या आप आलसी/सुस्त/लापरवाह हैं?" },
  { en: "Do negative thoughts about others? / क्या दूसरों के बारे में नकारात्मक विचार रखते हैं?" },
  { en: "Is of criminal nature? / क्या आपराधिक प्रवृत्ति के हैं?" },
  { en: "Substance affected sexual relation? / मादक पदार्थ से आपके यौन संबंधों पर असर पड़ा है?" },
  { en: "Can you get nervous & anxiety without getting Substance ? / क्या आपको बिना मादक पदार्थ लेने घबराहट, चिड़चिड़ाहट और चिंता होती हैं?" },
  { en: "Do you feel that you better concentrate on work after using substance? / क्या आपको लगता है कि पदार्थ लेने के बाद आप काम पर बेहतर ध्यान केंद्रित करते हैं?" },
  { en: "Do you believe that you better feel feelings after using substance? / क्या आप मानते हैं कि मादक पदार्थ लेने के बाद आप बेहतर भावनाओं को महसूस करते हैं?" },
  { en: "Do you put the purchase of Substance ahead of your financial Responsibility? / क्या आप मादक पदार्थ की खरीद को अपनी वित्तीय जिम्मेदारियों से आगे रखते हैं?" },
  { en: "Have you ever felt defensive, guilty, or ashamed about your substance abuse? / क्या आपने कभी अपने मादक पदार्थ उपयोग के बारे में रक्षात्मक, दोषी या शर्म महसूस की है?" },
  { en: "Do you avoid type of people or places? who dislike your Substance addiction. / क्या ऐसे लोगों या स्थानों से बचते हैं जो आपकी मादक पदार्थ लत को नापसंद करते हैं?" },
  { en: "Do Substance abuse making life sad? / क्या मादक पदार्थों के सेवन से जीवन उदास हो रहा है?" },
  { en: "Did Substance abuse problems in sleeping and eating? / क्या मादक पदार्थ के सेवन से सोने और खाने में समस्या होती है?" },
  { en: "Did tried to stop or control using Substance abuse? / क्या मादक पदार्थ उपयोग को रोकने या नियंत्रित करने का प्रयास किया?" },
  { en: "Knowing bad result did you abuse Substance ? / क्या बुरे परिणाम जानते हुए भी आपने मादक पदार्थ का प्रयोग किया?" },
  { en: "Ever talked about or tried suicide? / क्या कभी आत्महत्या की बात की या कोशिश की?" },
  { en: "Do ever think that you're Substance dependent? / क्या आपको कभी लगता है कि आप मादक पदार्थ पर निर्भर हैं?" },
];




function PatientBehavior() {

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
          const recentPBDate = user.recent_intake_patient_behavior_date
            ? new Date(user.recent_intake_patient_behavior_date)
            : null;

            let isPBCompleted = false;

          let userStatus = (
            <p className="badge bg-warning text-dark p-2">{getTranslation("Pending/लंबित",lang)}</p>
          );
          if (admitDate && recentPBDate && admitDate > recentPBDate) {
            isPBCompleted = true;
            userStatus = <p className="badge bg-success p-2">{getTranslation("Completed/पुरा होना।",lang)}</p>;
          }

          const dischargeStatus = user.discharge_status_text || "Unknown";

          return {
            id: user.user_id,
            gks_id: user.gks_id || "N/A",
            name: user.name,
            recentPBIds: user.recent_intake_patient_behavior_id,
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
                onClick={() => handlePatientBehaviourPreFill(row.recent_intake_patient_behavior_id)}
                title={getTranslation("Readmission Patient Behaviour Form/पुनः प्रवेश रोगी व्यवहार प्रपत्र", lang)}
              />
            )}

            {row.dischargeStatus === 0 && row.isReadmission === 0 && (
              <TableActionButton
                type="create"
                onClick={() => createPatientBehaviour(row.id)}
                title={getTranslation("Create PB Form/पीबी फॉर्म बनाएं", lang)}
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
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/all-entries?branch_id=${selectedBranch}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      }
    )
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch IPB entries list");
        return response.json();
      })
      .then((res) => {
        const ipbEntries = res.data || [];
  
        const formattedPatients = ipbEntries.map((item) => ({
          // top level
          ipb_id: item.ipb_id,
          status: item.status,
  
          // user details
          user_id: item.user_id || null,
          name: item.name || "",
          phone: item.phone || "",
          email: item.email || "",
          gks_id: item.gks_id || "",
          dob: item.dob || null,
          gender: item.gender || "",
  
          // branch & ward
          branch_name: item.branch_name || "",
          ward_name: item.ward_name || "",
          custom_code: item.custom_code || "",
  
          // entry details
          entry_id: item.entry_id || null,
          visit_no: item.visit_no || null,
          admit_date: item.admit_date || null,
  
          // assessment details
          date_of_assessment: item.date_of_assessment || null,
          most_important_thing_life: item.most_important_thing_life || "",
          life_aim: item.life_aim || "",
  
          // consent & footer
          consent: item.consent || "No",
          prepared_by: item.prepared_by || "",
          substance_dependent_think: item.substance_dependent_think || "No",
  
          // audit
          created_at: item.created_at || null,
          updated_at: item.updated_at || null,
        }));
  
        // Deduplicate by admission (entry_id) or ipb_id so accidental duplicate rows don't repeat in Completed table
        const seenKeys = new Map();
        formattedPatients.forEach((rec) => {
          const dedupKey = rec.entry_id
            ? `entry_${rec.entry_id}`
            : rec.user_id
            ? `user_${rec.user_id}_${rec.visit_no || 1}`
            : `ipb_${rec.ipb_id}`;
          const existing = seenKeys.get(dedupKey);
          if (!existing || Number(rec.ipb_id || 0) > Number(existing.ipb_id || 0)) {
            seenKeys.set(dedupKey, rec);
          }
        });
        const uniquePatients = Array.from(seenKeys.values());

        console.log("Formatted IPB Patients:", uniquePatients);
  
        setTimeout(() => {
          setfdaData(uniquePatients);
          setFilteredDataone(uniquePatients);
          setstillLoading(false);
        }, 500);
      })
      .catch((error) => {
        console.error("Error fetching IPB entries:", error);
        setstillLoading(true);
      });
  }, [selectedBranch]);
  

  const tableColumnsFDAList = [
    {
      name: `${getTranslation('Patient Behaviour ID/रोगी व्यवहार आईडी' , lang)}`,
      selector: (row) => row.ipb_id,
      sortable: true,
      center: true,
    },
    // { name: "GKS ID", selector: (row) => row.gks_id, sortable: true, center: true },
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
          <p className="badge bg-success p-2">PB {row.status}</p>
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
            onClick={() => viewPBFormData(row.ipb_id)}
            title={getTranslation("View/देखना", lang)}
          />
          <TableActionButton
            type="edit"
            onClick={() => handlePBIndividualEdit(row.ipb_id)}
            title={getTranslation("Edit/संपादन करना", lang)}
          />
            <TableActionButton
              type="delete"
              onClick={() =>
                confirmAndSoftDelete({
                  moduleKey: "patient_behavior",
                  branchId: selectedBranch,
                  row,
                  deleteUrl: `https://gks-yjdc.onrender.com/api/intake-patient-behavior/delete-assessment/${row.ipb_id}?branch_id=${selectedBranch}`,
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

  const handleMentalStageChange = (stage) => {
    setFormData((prevState) => {
      const isSelected = prevState.mentalStage.includes(stage);
      const updated = isSelected
        ? prevState.mentalStage.filter((item) => item !== stage)
        : [...prevState.mentalStage, stage];

      return { ...prevState, mentalStage: updated };
    });
  };

  const initialPBFormData = {
    dateOfAssessment: new Date(),
    lifeAim: "",
    mostImportantThingLife: "",
    mentalStatus: "",
    dischargePlan: "",
    familyExpectations: "",
    attitude: [],
    silentBehaviors: [],
    mentalStage: [],
    questions: {},
    consent: "Yes",
    prepared_by: "",
    signature: "",
  };

  const [formData, setFormData] = useState(initialPBFormData);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCheckboxChange = (field, option) => {
    setFormData((prevState) => {
      const selected = prevState[field];
      const isSelected = selected.includes(option);
      const updated = isSelected
        ? selected.filter((item) => item !== option)
        : [...selected, option];
      return { ...prevState, [field]: updated };
    });
  };

  // ✅ Handle Yes/No selection
  const handleQuestionChange = (qIndex, value) => {
    setFormData((prevState) => ({
      ...prevState,
      questions: { ...prevState.questions, [qIndex]: value },
    }));
  };

  const handleAssesmentDateChange = (name, date) => {
    setFormData((prev) => ({
      ...prev,
      [name]: date,
    }));
  };

  //Create Patient form function start
  const [isPatientBehaviourModalOpen, setIsPatientBehaviourModalOpen] =
    useState(false);
  const [draftTimestamp, setDraftTimestamp] = useState(null);
  const [currentPBUserId, setCurrentPBUserId] = useState(null);

  const createPatientBehaviour = async (userId = null) => {
    setIsPatientBehaviourModalOpen(true);
    const targetId = userId || currentPBUserId;
    if (userId) setCurrentPBUserId(userId);

    if (targetId) {
      const saved = loadDraft("patient_behavior", targetId);
      if (saved && saved.data) {
        setFormData(saved.data);
        setDraftTimestamp(saved.savedAt);
      } else {
        setFormData(initialPBFormData);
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
  //Create Patient from function end

  //Loading spinner
  //spinner extract from other file
    const selectedSpinner = Data.find(
      (item) => item.spinnerClass === "loader-37"
    );
  const [isLoading, setIsLoading] = useState(false);
// ✅ Submit patient behaviour form handler

// ✅ Normalize function for DB format
const normalizeValue = (item) => {
  return item
    .split("/")[0]        // take English part
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_"); // replace spaces or hyphens with underscore
};

const handlePBFormSubmit = async (e) => {
  e.preventDefault();
  if (isLoading) return;

  const compulsoryFieldDefinitions = [
    {
      label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
      value: formData.dateOfAssessment,
    },
    {
      label: getTranslation("Most Important Thing in Life / जीवन में सबसे महत्वपूर्ण चीज", lang),
      value: formData.mostImportantThingLife,
    },
    {
      label: getTranslation("Life Aim / जीवन का लक्ष्य", lang),
      value: formData.lifeAim,
    },
    {
      label: getTranslation("Current Mental Status / वर्तमान मानसिक स्थिति", lang),
      value: formData.mentalStatus,
    },
    {
      label: getTranslation("Discharge Plan / डिस्चार्ज के बाद की योजना", lang),
      value: formData.dischargePlan,
    },
    {
      label: getTranslation("Family Expectations / परिवार की अपेक्षाएं", lang),
      value: formData.familyExpectations,
    },
    {
      label: getTranslation("Attitude During Interview / साक्षात्कार के दौरान रवैया", lang),
      value: formData.attitude,
    },
    {
      label: getTranslation("Patient Mental Stage / रोगी की मानसिक अवस्था", lang),
      value: formData.mentalStage,
    },
    {
      label: getTranslation("Prepared By / द्वारा तैयार", lang),
      value: formData.prepared_by,
    },
  ];

  if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
    return;
  }

  setIsLoading(true);
  console.log("Form Data:", formData);

  // 🛠️ Construct payload in correct format (matching API structure)
  const payload = {
    user_id: selectedUser?.user_id,
    date_of_assessment: formData.dateOfAssessment
      ?.toISOString()
      .split("T")[0] || "", // "YYYY-MM-DD"
  
    // ✅ Map fields properly
    most_important_thing_life: formData.mostImportantThingLife || "",
    life_aim: formData.lifeAim || "",
    current_mental_status_center: formData.mentalStatus || "",
    planned_after_discharge: formData.dischargePlan || "",
    family_expectations_after_discharge: formData.familyExpectations || "",
  
    attitude_during_interview: (formData.attitude || []).map(normalizeValue),
    silent_behavior_observations: (formData.silentBehaviors || []).map(normalizeValue),
    patient_mental_stage: (formData.mentalStage || []).map(normalizeValue),
  
    // ✅ Questions → Yes/No mapping
    uses_alone: formData.questions[1] || "No",
    moody: formData.questions[2] || "No",
    always_worried: formData.questions[3] || "No",
    always_sad: formData.questions[4] || "No",
    lack_of_confidence: formData.questions[5] || "No",
    stubborn_nature: formData.questions[6] || "No",
    instant_aggressive: formData.questions[7] || "No",
    uses_slang_language: formData.questions[8] || "No",
    disrespects_parents: formData.questions[9] || "No",
    vandalizes_house: formData.questions[10] || "No",
    fights_at_home: formData.questions[11] || "No",
    tells_lies: formData.questions[12] || "No",
    too_expensive: formData.questions[13] || "No",
    steals_theft: formData.questions[14] || "No",
    borrows_money: formData.questions[15] || "No",
    gambles_speculates: formData.questions[16] || "No",
    bluffs_people: formData.questions[17] || "No",
    admits_mistakes: formData.questions[18] || "No",
    sense_of_responsibility: formData.questions[19] || "No",
    compassion_sympathy: formData.questions[20] || "No",
    lazy_careless: formData.questions[21] || "No",
    negative_thoughts_others: formData.questions[22] || "No",
    criminal_nature: formData.questions[23] || "No",
    substance_affected_sexual_relation: formData.questions[24] || "No",
    nervous_anxiety_without_substance: formData.questions[25] || "No",
    concentrate_work_after_substance: formData.questions[26] || "No",
    better_feelings_after_substance: formData.questions[27] || "No",
    financial_responsibility_ahead: formData.questions[28] || "No",
    guilty_ashamed_substance_abuse: formData.questions[29] || "No",
    avoid_people_places: formData.questions[30] || "No",
    substance_making_life_sad: formData.questions[31] || "No",
    sleeping_eating_problems: formData.questions[32] || "No",
    stop_control_substance_abuse: formData.questions[33] || "No",
    bad_result_abuse_substance: formData.questions[34] || "No",
    talked_tried_suicide: formData.questions[35] || "No",
    substance_dependent_think: formData.questions[36] || "No",
  
    // ✅ Footer fields
    consent: formData.consent || "No",
    prepared_by: formData.prepared_by || "",
    signature: formData.signature || "",
  };
  

  console.log("📦 Final Payload:", payload);

  try {
    const token = localStorage.getItem("Authorization");
    const branch_id = selectedBranch;

    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/create-assessment?branch_id=${branch_id}`,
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
        getTranslation("Failed to submit Patient Behaviour. Check console for error./रोगी व्यवहार प्रपत्र बनाएँ सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.", lang)
      );
      return;
    }

    setIsLoading(false);
    const userTargetId = selectedUser?.user_id || selectedUser?.id || currentPBUserId;
    clearDraft("patient_behavior", userTargetId);
    setDraftTimestamp(null);

    Swal.fire({
      icon: "success",
      title: getTranslation("Patient Behavior Created Successfully/रोगी व्यवहार सफलतापूर्वक बनाया गया",lang),
      text: getTranslation("The Patient Behavior assessment was submitted successfully./रोगी व्यवहार मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया।",lang),
    }).then(() => setIsPatientBehaviourModalOpen(false));

    console.log("✅ PB Data:", data);
  } catch (err) {
    console.error("❌ PB Submit Error:", err);
    setIsLoading(false);

    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
      text: err?.message || getTranslation("Failed to submit Patient Behaviour. Check console for error./रोगी व्यवहार प्रपत्र बनाएँ सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
    });
  }
};
  //Submit patient behaviour handler end


// ✅ View Patient Behaviour (PB) handler start
const [viewPBData, setViewPBData] = useState(null);
const [viewPBModal, setViewPBModal] = useState(false);

const viewPBFormData = async (pbID) => {
  setViewPBModal(true);
  console.log("PB ID =>", pbID);

  if (typeof pbID === "object" && pbID !== null) {
    pbID = pbID.intake_pb_id; // ✅ correct field for patient behaviour
  }

  if (!pbID) {
    console.error("Invalid PB ID provided");
    return;
  }

  setIsLoading(true);
  const token = localStorage.getItem("Authorization");

  try {
    const branch_id = selectedBranch;
    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/assessment/${pbID}?branch_id=${branch_id}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      }
    );

    const data = await response.json();
    console.log("Raw API Response:", data); // ✅ always log full response

    if (!response.ok) {
      console.error("Fetch error:", data);
      return;
    }

    // ✅ fix: pick from data.data
    const viewPBEntry = data.data || null;
    console.log("Extracted PB Data Entry:", viewPBEntry); // ✅ should show full PB object

    if (!viewPBEntry) {
      console.warn("No PB assessment data found.");
      return;
    }

    setViewPBData(viewPBEntry);
    console.log("PB Data Fetched ID:", viewPBEntry.intake_pb_id);
  } catch (error) {
    console.error("Fetch error:", error);
  } finally {
    setIsLoading(false);
  }
};
// ✅ View PB handler end

// ✅ Edit Patient Behavior form data handler start
const questions = [
  { key: "uses_alone", en: "Do you use substance alone? / क्या आप अकेले मादक पदार्थ का सेवन करते हैं?" },
  { key: "moody", en: "Moody personality? / क्या आप मिज़ाजी स्वभाव के हैं?" },
  { key: "always_worried", en: "Always worried? / क्या आप हमेशा चिंतित रहते हैं?" },
  { key: "always_sad", en: "Always sad? / क्या आप हमेशा उदास रहते हैं?" },
  { key: "lack_of_confidence", en: "Lack of confidence? / क्या आत्मविश्वास की कमी है?" },
  { key: "stubborn_nature", en: "Stubborn nature? / क्या जिद्दी स्वभाव है?" },
  { key: "aggressive", en: "Instant and too much aggressive? / क्या आप तुरंत और अत्यधिक आक्रामक हो जाते हैं?" },
  { key: "slang_language", en: "Uses slang language? (Bad words) / क्या आप गाली-गलौज करते हैं?" },
  { key: "disrespects_parents", en: "Disrespects parents? / क्या आप माता-पिता का अनादर करते हैं?" },
  { key: "vandalizes_house", en: "Vandalizes the house? / क्या आप घर का नुकसान करते हैं?" },
  { key: "fights_at_home", en: "Does fight at home? (with mother, wife, children, brother, sister) / क्या आप घर पर झगड़ा करते हैं? (माता, पत्नी, बच्चे, भाई, बहन के साथ)" }
];

const [PBEditData, setPBEditData] = useState(null);
const [PBEditModal, setPBEditModal] = useState(false);

const handlePBIndividualEdit = async (editPBID = null) => {
  setPBEditModal(true);

  if (typeof editPBID === "object" && editPBID !== null) {
    editPBID = editPBID.ipb_id; // ✅ patient behavior id
  }

  if (!editPBID) {
    console.error("Invalid editPBID provided");
    return;
  }

  console.log("PB ID For Edit:", editPBID);
  const token = localStorage.getItem("Authorization");

  try {
    const branch_id = selectedBranch;
    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/assessment/${editPBID}?branch_id=${branch_id}`,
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
      console.warn("No assessment found for this PB ID.");
      return;
    }

    setSelectedUser(latestAssessment);
    console.log("Selected PB Assessment for edit:", latestAssessment);

    // ✅ Map payload into your PB form structure
    setPBEditData({
      ipb_id: latestAssessment.ipb_id,
      user_id: latestAssessment.user_id,
      entry_id: latestAssessment.entry_id,
      branch_id: latestAssessment.branch_id,
      visit_no: latestAssessment.visit_no,

      date_of_assessment: latestAssessment.date_of_assessment
        ? parseDateString(latestAssessment.date_of_assessment)
        : "",

      most_important_thing_life: latestAssessment.most_important_thing_life,
      life_aim: latestAssessment.life_aim,
      current_mental_status_center: latestAssessment.current_mental_status_center,
      planned_after_discharge: latestAssessment.planned_after_discharge,
      family_expectations_after_discharge: latestAssessment.family_expectations_after_discharge,

      attitude_during_interview: latestAssessment.attitude_during_interview || [],
      silent_behavior_observations: latestAssessment.silent_behavior_observations || [],
      patient_mental_stage: latestAssessment.patient_mental_stage || [],

      uses_alone: latestAssessment.uses_alone,
      moody: latestAssessment.moody,
      always_worried: latestAssessment.always_worried,
      always_sad: latestAssessment.always_sad,
      lack_of_confidence: latestAssessment.lack_of_confidence,
      stubborn_nature: latestAssessment.stubborn_nature,
      instant_aggressive: latestAssessment.instant_aggressive,
      uses_slang_language: latestAssessment.uses_slang_language,
      disrespects_parents: latestAssessment.disrespects_parents,
      vandalizes_house: latestAssessment.vandalizes_house,
      fights_at_home: latestAssessment.fights_at_home,
      tells_lies: latestAssessment.tells_lies,
      too_expensive: latestAssessment.too_expensive,
      steals_theft: latestAssessment.steals_theft,
      borrows_money: latestAssessment.borrows_money,
      gambles_speculates: latestAssessment.gambles_speculates,
      bluffs_people: latestAssessment.bluffs_people,
      admits_mistakes: latestAssessment.admits_mistakes,
      sense_of_responsibility: latestAssessment.sense_of_responsibility,
      compassion_sympathy: latestAssessment.compassion_sympathy,
      lazy_careless: latestAssessment.lazy_careless,
      negative_thoughts_others: latestAssessment.negative_thoughts_others,
      criminal_nature: latestAssessment.criminal_nature,
      substance_affected_sexual_relation: latestAssessment.substance_affected_sexual_relation,
      nervous_anxiety_without_substance: latestAssessment.nervous_anxiety_without_substance,
      concentrate_work_after_substance: latestAssessment.concentrate_work_after_substance,
      better_feelings_after_substance: latestAssessment.better_feelings_after_substance,
      financial_responsibility_ahead: latestAssessment.financial_responsibility_ahead,
      guilty_ashamed_substance_abuse: latestAssessment.guilty_ashamed_substance_abuse,
      avoid_people_places: latestAssessment.avoid_people_places,
      substance_making_life_sad: latestAssessment.substance_making_life_sad,
      sleeping_eating_problems: latestAssessment.sleeping_eating_problems,
      stop_control_substance_abuse: latestAssessment.stop_control_substance_abuse,
      bad_result_abuse_substance: latestAssessment.bad_result_abuse_substance,
      talked_tried_suicide: latestAssessment.talked_tried_suicide,
      substance_dependent_think: latestAssessment.substance_dependent_think,

      consent: latestAssessment.consent,
      prepared_by: latestAssessment.prepared_by,
      signature: latestAssessment.signature,

      status: latestAssessment.status,
      isActive: latestAssessment.isActive,
      created_by: latestAssessment.created_by,
      updated_by: latestAssessment.updated_by,
      created_at: latestAssessment.created_at,
      updated_at: latestAssessment.updated_at,

      // User details
      name: latestAssessment.name,
      relative_name: latestAssessment.relative_name,
      gender: latestAssessment.gender,
      phone: latestAssessment.phone,
      email: latestAssessment.email,
      dob: latestAssessment.dob,
      custom_code: latestAssessment.custom_code,
      discharge_status: latestAssessment.discharge_status,
      address: latestAssessment.address,
      ward_name: latestAssessment.ward_name,
    });

    console.log("Mapped PB Edit Data:", latestAssessment);
  } catch (error) {
    console.error("Fetch error:", error);
  }
};

// ✅ Edit Patient Behavior form data handler end


// ✅ Update PB Assessment Handler start
const handlePBUpdate = async () => {
  if (!PBEditData?.ipb_id) {
    console.error("PB ID is not available yet.");
    return;
  }

  console.log("PB ID for update:", PBEditData.ipb_id);
  setIsLoading(true);

  // ✅ Build payload directly from PBEditData (not questions[])
  const payload = {
    user_id: selectedUser?.user_id,
    date_of_assessment: PBEditData?.date_of_assessment
      ? new Date(PBEditData.date_of_assessment).toISOString().split("T")[0]
      : "",

    // ✅ Map fields properly
    most_important_thing_life: PBEditData?.most_important_thing_life || "",
    life_aim: PBEditData?.life_aim || "",
    current_mental_status_center: PBEditData?.current_mental_status_center || "",
    planned_after_discharge: PBEditData?.planned_after_discharge || "",
    family_expectations_after_discharge:
      PBEditData?.family_expectations_after_discharge || "",

    attitude_during_interview: (PBEditData?.attitude_during_interview || []).map(normalizeValue),
    silent_behavior_observations: (PBEditData?.silent_behavior_observations || []).map(normalizeValue),
    patient_mental_stage: (PBEditData?.patient_mental_stage || []).map(normalizeValue),

    // ✅ Questions (flat keys)
    uses_alone: PBEditData?.uses_alone || "No",
    moody: PBEditData?.moody || "No",
    always_worried: PBEditData?.always_worried || "No",
    always_sad: PBEditData?.always_sad || "No",
    lack_of_confidence: PBEditData?.lack_of_confidence || "No",
    stubborn_nature: PBEditData?.stubborn_nature || "No",
    instant_aggressive: PBEditData?.instant_aggressive || "No",
    uses_slang_language: PBEditData?.uses_slang_language || "No",
    disrespects_parents: PBEditData?.disrespects_parents || "No",
    vandalizes_house: PBEditData?.vandalizes_house || "No",
    fights_at_home: PBEditData?.fights_at_home || "No",
    tells_lies: PBEditData?.tells_lies || "No",
    too_expensive: PBEditData?.too_expensive || "No",
    steals_theft: PBEditData?.steals_theft || "No",
    borrows_money: PBEditData?.borrows_money || "No",
    gambles_speculates: PBEditData?.gambles_speculates || "No",
    bluffs_people: PBEditData?.bluffs_people || "No",
    admits_mistakes: PBEditData?.admits_mistakes || "No",
    sense_of_responsibility: PBEditData?.sense_of_responsibility || "No",
    compassion_sympathy: PBEditData?.compassion_sympathy || "No",
    lazy_careless: PBEditData?.lazy_careless || "No",
    negative_thoughts_others: PBEditData?.negative_thoughts_others || "No",
    criminal_nature: PBEditData?.criminal_nature || "No",
    substance_affected_sexual_relation: PBEditData?.substance_affected_sexual_relation || "No",
    nervous_anxiety_without_substance: PBEditData?.nervous_anxiety_without_substance || "No",
    concentrate_work_after_substance: PBEditData?.concentrate_work_after_substance || "No",
    better_feelings_after_substance: PBEditData?.better_feelings_after_substance || "No",
    financial_responsibility_ahead: PBEditData?.financial_responsibility_ahead || "No",
    guilty_ashamed_substance_abuse: PBEditData?.guilty_ashamed_substance_abuse || "No",
    avoid_people_places: PBEditData?.avoid_people_places || "No",
    substance_making_life_sad: PBEditData?.substance_making_life_sad || "No",
    sleeping_eating_problems: PBEditData?.sleeping_eating_problems || "No",
    stop_control_substance_abuse: PBEditData?.stop_control_substance_abuse || "No",
    bad_result_abuse_substance: PBEditData?.bad_result_abuse_substance || "No",
    talked_tried_suicide: PBEditData?.talked_tried_suicide || "No",
    substance_dependent_think: PBEditData?.substance_dependent_think || "No",

    // ✅ Footer fields
    consent: PBEditData?.consent || "No",
    prepared_by: PBEditData?.prepared_by || "",
    signature: PBEditData?.signature || "",
  };

  try {
    const branch_id = selectedBranch; // from BranchContext
    const token = localStorage.getItem("Authorization");

    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/update-assessment/${PBEditData.ipb_id}?branch_id=${branch_id}`,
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
        getTranslation("Failed to update Patient Behavior assessment. Check console for details./रोगी व्यवहार मूल्यांकन अपडेट करने में विफल। विवरण के लिए कंसोल देखें.", lang)
      );
      return;
    }

    console.log("✅ PB Update Response:", data);
    console.log("📦 PB Update Payload Sent:", payload);

    setIsLoading(false);

    Swal.fire({
      icon: "success",
      title: getTranslation("PB Update Successfully!/पीबी अद्यतन सफलतापूर्वक!",lang),
      text: getTranslation("Patient Behavior assessment has been updated successfully!/रोगी व्यवहार मूल्यांकन सफलतापूर्वक अद्यतन किया गया है!",lang),
    }).then(() => {
      setPBEditModal(false); // ✅ Close modal after success
    });
  } catch (err) {
    console.error("❌ PB Update Error:", err);
    setIsLoading(false);

    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
      text: err?.message || getTranslation("Failed to update Patient Behavior assessment. Check console for details./रोगी व्यवहार मूल्यांकन अपडेट करने में विफल। विवरण के लिए कंसोल देखें.",lang),
    });
  }
};
// ✅ Update PB Assessment Handler end


// Prefill patient behaviour form handler start
const [PBPrefillData, setPBPrefillData] = useState({});
const [PBPrefillModal, setPBPrefillModal] = useState(false);

  useBilingualCreate(isPatientBehaviourModalOpen, formData, setFormData, lang);
  useBilingualEdit(PBEditModal, PBEditData, setPBEditData, lang, "pb_edit");
  useBilingualEdit(PBPrefillModal, PBPrefillData, setPBPrefillData, lang, "pb_prefill");
  useBilingualView(viewPBModal, viewPBData, setViewPBData, lang, "pb_view");

const handlePatientBehaviourPreFill = async (prefillPBID = null) => {
  // Normalize ID if object
  if (typeof prefillPBID === "object" && prefillPBID !== null) {
    prefillPBID = prefillPBID.ipb_id || prefillPBID.entry_id;
  }

  if (!prefillPBID) {
    Swal.fire({
      icon: "warning",
      title: getTranslation("Missing Patient Behavior ID/रोगी व्यवहार आईडी गुम है",lang),
      text: getTranslation("No valid Patient Behavior ID was provided for prefill./प्रीफिल के लिए कोई वैध रोगी व्यवहार आईडी प्रदान नहीं की गई थी।",lang),
    });
    return;
  }

  console.log("Patient Behavior ID For Prefill:", prefillPBID);
  const token = localStorage.getItem("Authorization");

  try {
    const branch_id = selectedBranch;
    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/assessment/${prefillPBID}?branch_id=${branch_id}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${token}`,
        },
      }
    );

    const data = await response.json();
    console.log("Raw Patient Behavior API Response:", data);

    if (!response.ok) {
      Swal.fire({
        icon: "error",
        title: getTranslation("Fetch Failed/प्राप्त करना विफल",lang),
        text:
          data.message ||
          getTranslation("Unable to fetch Patient Behavior data for prefill./प्रीफ़िल के लिए रोगी व्यवहार डेटा प्राप्त करने में असमर्थ.",lang),
      });
      return;
    }

    const latestAssessment = data.data || null;
    if (!latestAssessment) {
      Swal.fire({
        icon: "info",
        title: getTranslation("No Data Found/डाटा प्राप्त नहीं हुआ",lang),
        text: getTranslation("No Patient Behavior data available for this ID./इस आईडी के लिए कोई रोगी व्यवहार डेटा उपलब्ध नहीं है।",lang),
      });
      return;
    }

    // ✅ Open modal only when we have valid data
    setPBPrefillModal(true);

    // ✅ Wrap in array so PatientCommonInfo works
    setSelectedUser([latestAssessment]);

    // ✅ Build mapped data for Patient Behavior
    const mappedData = {
      ipb_id: latestAssessment.ipb_id,
      user_id: latestAssessment.user_id,
      entry_id: latestAssessment.entry_id,
      branch_id: latestAssessment.branch_id,
      visit_no: latestAssessment.visit_no,

      date_of_assessment: new Date(), // Always default readmission to current date

      most_important_thing_life:
        latestAssessment.most_important_thing_life || "",
      life_aim: latestAssessment.life_aim || "",
      current_mental_status_center:
        latestAssessment.current_mental_status_center || "",
      planned_after_discharge:
        latestAssessment.planned_after_discharge || "",
      family_expectations_after_discharge:
        latestAssessment.family_expectations_after_discharge || "",

      // Arrays
      attitude_during_interview:
        latestAssessment.attitude_during_interview || [],
      silent_behavior_observations:
        latestAssessment.silent_behavior_observations || [],
      patient_mental_stage: latestAssessment.patient_mental_stage || [],

      // Yes/No values
      uses_alone: latestAssessment.uses_alone || "No",
      moody: latestAssessment.moody || "No",
      always_worried: latestAssessment.always_worried || "No",
      always_sad: latestAssessment.always_sad || "No",
      lack_of_confidence: latestAssessment.lack_of_confidence || "No",
      stubborn_nature: latestAssessment.stubborn_nature || "No",
      instant_aggressive: latestAssessment.instant_aggressive || "No",
      uses_slang_language: latestAssessment.uses_slang_language || "No",
      disrespects_parents: latestAssessment.disrespects_parents || "No",
      vandalizes_house: latestAssessment.vandalizes_house || "No",
      fights_at_home: latestAssessment.fights_at_home || "No",
      tells_lies: latestAssessment.tells_lies || "No",
      too_expensive: latestAssessment.too_expensive || "No",
      steals_theft: latestAssessment.steals_theft || "No",
      borrows_money: latestAssessment.borrows_money || "No",
      gambles_speculates: latestAssessment.gambles_speculates || "No",
      bluffs_people: latestAssessment.bluffs_people || "No",
      admits_mistakes: latestAssessment.admits_mistakes || "No",
      sense_of_responsibility: latestAssessment.sense_of_responsibility || "No",
      compassion_sympathy: latestAssessment.compassion_sympathy || "No",
      lazy_careless: latestAssessment.lazy_careless || "No",
      negative_thoughts_others: latestAssessment.negative_thoughts_others || "No",
      criminal_nature: latestAssessment.criminal_nature || "No",
      substance_affected_sexual_relation:
        latestAssessment.substance_affected_sexual_relation || "No",
      nervous_anxiety_without_substance:
        latestAssessment.nervous_anxiety_without_substance || "No",
      concentrate_work_after_substance:
        latestAssessment.concentrate_work_after_substance || "No",
      better_feelings_after_substance:
        latestAssessment.better_feelings_after_substance || "No",
      financial_responsibility_ahead:
        latestAssessment.financial_responsibility_ahead || "No",
      guilty_ashamed_substance_abuse:
        latestAssessment.guilty_ashamed_substance_abuse || "No",
      avoid_people_places: latestAssessment.avoid_people_places || "No",
      substance_making_life_sad:
        latestAssessment.substance_making_life_sad || "No",
      sleeping_eating_problems:
        latestAssessment.sleeping_eating_problems || "No",
      stop_control_substance_abuse:
        latestAssessment.stop_control_substance_abuse || "No",
      bad_result_abuse_substance:
        latestAssessment.bad_result_abuse_substance || "No",
      talked_tried_suicide: latestAssessment.talked_tried_suicide || "No",
      substance_dependent_think:
        latestAssessment.substance_dependent_think || "No",

      consent: latestAssessment.consent || "No",
      prepared_by: latestAssessment.prepared_by || "",
      signature: latestAssessment.signature || "",

      status: latestAssessment.status || "Pending",

      // ✅ Patient details
      patient_name: latestAssessment.name || "",
      dob: latestAssessment.dob ? new Date(latestAssessment.dob) : null,
      gender: latestAssessment.gender || "",
      phone: latestAssessment.phone || "",
      email: latestAssessment.email || "",
      admit_date: latestAssessment.admit_date
        ? new Date(latestAssessment.admit_date)
        : null,
      ward_name: latestAssessment.ward_name || "",
      address: latestAssessment.address || "",
      gks_id: latestAssessment.gks_id || "",
    };

    setPBPrefillData(mappedData);

    console.log("Mapped Patient Behavior Prefill Data:", mappedData);
  } catch (error) {
    console.error("Prefill fetch error:", error);
    Swal.fire({
      icon: "error",
      title: getTranslation("Network Error/नेटवर्क त्रुटि",lang),
      text: getTranslation("Unable to fetch Patient Behavior data due to a network issue./नेटवर्क समस्या के कारण रोगी व्यवहार डेटा प्राप्त करने में असमर्थ।",lang),
    });
  }
};
// Prefill patient behaviour form handler end



// Patient behaviour readmission form handler start

const handlePBReadmissionFormSubmit = async (e) => {
  e.preventDefault();
  setIsLoading(true); // Start loader
  console.log("Form Data:", PBPrefillData);

  // 🛠️ Construct payload in correct format (matching API structure)
  const payload = {
    user_id: PBPrefillData?.user_id,
    date_of_assessment: PBPrefillData?.date_of_assessment
      ? new Date(PBPrefillData.date_of_assessment).toISOString().split("T")[0]
      : "", // "YYYY-MM-DD"

    // ✅ Map fields from PBPrefillData
    most_important_thing_life: PBPrefillData?.most_important_thing_life || "",
    life_aim: PBPrefillData?.life_aim || "",
    current_mental_status_center: PBPrefillData?.current_mental_status_center || "",
    planned_after_discharge: PBPrefillData?.planned_after_discharge || "",
    family_expectations_after_discharge: PBPrefillData?.family_expectations_after_discharge || "",

    attitude_during_interview: (PBPrefillData?.attitude_during_interview || []).map(normalizeValue),
    silent_behavior_observations: (PBPrefillData?.silent_behavior_observations || []).map(normalizeValue),
    patient_mental_stage: (PBPrefillData?.patient_mental_stage || []).map(normalizeValue),

    // ✅ Questions → Yes/No mapping
    uses_alone: PBPrefillData?.uses_alone || "No",
    moody: PBPrefillData?.moody || "No",
    always_worried: PBPrefillData?.always_worried || "No",
    always_sad: PBPrefillData?.always_sad || "No",
    lack_of_confidence: PBPrefillData?.lack_of_confidence || "No",
    stubborn_nature: PBPrefillData?.stubborn_nature || "No",
    instant_aggressive: PBPrefillData?.instant_aggressive || "No",
    uses_slang_language: PBPrefillData?.uses_slang_language || "No",
    disrespects_parents: PBPrefillData?.disrespects_parents || "No",
    vandalizes_house: PBPrefillData?.vandalizes_house || "No",
    fights_at_home: PBPrefillData?.fights_at_home || "No",
    tells_lies: PBPrefillData?.tells_lies || "No",
    too_expensive: PBPrefillData?.too_expensive || "No",
    steals_theft: PBPrefillData?.steals_theft || "No",
    borrows_money: PBPrefillData?.borrows_money || "No",
    gambles_speculates: PBPrefillData?.gambles_speculates || "No",
    bluffs_people: PBPrefillData?.bluffs_people || "No",
    admits_mistakes: PBPrefillData?.admits_mistakes || "No",
    sense_of_responsibility: PBPrefillData?.sense_of_responsibility || "No",
    compassion_sympathy: PBPrefillData?.compassion_sympathy || "No",
    lazy_careless: PBPrefillData?.lazy_careless || "No",
    negative_thoughts_others: PBPrefillData?.negative_thoughts_others || "No",
    criminal_nature: PBPrefillData?.criminal_nature || "No",
    substance_affected_sexual_relation: PBPrefillData?.substance_affected_sexual_relation || "No",
    nervous_anxiety_without_substance: PBPrefillData?.nervous_anxiety_without_substance || "No",
    concentrate_work_after_substance: PBPrefillData?.concentrate_work_after_substance || "No",
    better_feelings_after_substance: PBPrefillData?.better_feelings_after_substance || "No",
    violent_towards_others: PBPrefillData?.violent_towards_others || "No",
    breaks_promises: PBPrefillData?.breaks_promises || "No",
    steals: PBPrefillData?.steals || "No",
    lies: PBPrefillData?.lies || "No",
    cheats: PBPrefillData?.cheats || "No",
    suspicious_nature: PBPrefillData?.suspicious_nature || "No",
    remorse_after_misbehavior:
      PBPrefillData?.remorse_after_misbehavior || "No",
    impulsive_actions: PBPrefillData?.impulsive_actions || "No",
    blames_others: PBPrefillData?.blames_others || "No",
    avoids_responsibilities:
      PBPrefillData?.avoids_responsibilities || "No",
    overspending: PBPrefillData?.overspending || "No",
    gambling: PBPrefillData?.gambling || "No",
    bad_result_abuse_substance:
      PBPrefillData?.bad_result_abuse_substance || "No",
    talked_tried_suicide: PBPrefillData?.talked_tried_suicide || "No",
    substance_dependent_think:
      PBPrefillData?.substance_dependent_think || "No",

    // ✅ Footer fields
    consent: PBPrefillData?.consent || "No",
    prepared_by: PBPrefillData?.prepared_by || "",
    signature: PBPrefillData?.signature || "",
  };

  console.log("📦 Final Payload:", payload);

  try {
    const token = localStorage.getItem("Authorization");
    const branch_id = selectedBranch;

    const response = await fetch(
      `https://gks-yjdc.onrender.com/api/intake-patient-behavior/create-assessment?branch_id=${branch_id}`,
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
        getTranslation("Failed to submit Readmission Form. Check console for error./पुनः प्रवेश फ़ॉर्म सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.", lang)
      );
      return;
    }

    setIsLoading(false);

    Swal.fire({
      icon: "success",
      title: getTranslation("Patient Behavior Readmission Created Successfully/रोगी व्यवहार पुनः प्रवेश सफलतापूर्वक बनाया गया", lang),
      text: getTranslation("The patient readmission behavior assessment was submitted successfully./रोगी पुनः प्रवेश व्यवहार मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया था।", lang),
    }).then(() => setPBPrefillModal(false));

    console.log("✅ Readmission Data:", data);
  } catch (err) {
    console.error("❌ Readmission Submit Error:", err);
    setIsLoading(false);

    Swal.fire({
      icon: "error",
      title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
      text: err?.message || getTranslation("Failed to submit Readmission Form. Check console for error./पुनः प्रवेश फ़ॉर्म सबमिट करने में विफल. त्रुटि के लिए कंसोल की जाँच करें.",lang),
    });
  }
};

// Patient behaviour readmission form handler end



  //Close all modal handler
  const closeAllmodal = () => {
    setIsPatientBehaviourModalOpen(false);
    setViewPBModal(false);
    setPBEditModal(false);
    setPBPrefillModal(false);
  };
  //PDf view download pdf code handler
    const [pfaDownload, setpfaDownload] = useState(false);
    const handleDownloadPDF = () => {
      const element = pdfRef.current;
      setpfaDownload(true);
  
      // Add a temporary class to scale fonts if needed
      element.classList.add("pdf-scale");
  
      const patientName = viewPBData?.name || viewPBData?.patient_name || "Patient";
      const gksId = viewPBData?.gks_id || viewPBData?.custom_code || viewPBData?.uid || viewPBData?.user_id || "";
      const safeName = String(patientName).trim().replace(/\s+/g, "_");
      const safeId = String(gksId).trim().replace(/\s+/g, "_");

      const opt = {
        margin: [10, 10, 10, 10], // top, left, bottom, right
        filename: `patient_${safeName}_${safeId || "patient_behavior_report"}.pdf`,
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

    //🔧 Convert DD/MM/YYYY to Date Object:
  const parseDateString = (dateStr) => {
    if (!dateStr) return null;

    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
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
                        data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "patient_behavior", selectedBranch))}
                        columns={tableColumns}
                        filename="Patient_Behavior_Registration_List"
                        title={getTranslation("Patient Behavior Registration List / रोगी व्यवहार पंजीकरण सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(getfdaData, "patient_behavior", selectedBranch))}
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
                    <HeaderCard title={getTranslation("All Patient behavior Data List",lang)} className="p-0" />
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
                        data={filterSoftDeletedRows(filteredDataone, "patient_behavior", selectedBranch)}
                        columns={tableColumnsFDAList}
                        filename="All_Patient_Behavior_List"
                        title={getTranslation("All Patient Behavior Data List / सभी रोगी व्यवहार डेटा सूची", lang)}
                      />
                    </div>
                  </div>
                  {stillLoading ? (
                    <div className="loading-text">
                      {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                    </div>
                  ) : (
                    <DataTable
                      data={filterSoftDeletedRows(filteredDataone, "patient_behavior", selectedBranch)}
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

      {/* Patient behaviour create form start */}
      <CommonModal
        isOpen={isPatientBehaviourModalOpen}
        title={getTranslation("Create Patient behavior form / रोगी व्यवहार प्रपत्र बनाएँ",lang)}
        toggler={closeAllmodal}
        maxWidth="1200px"
      >
        <DraftNoticeBanner
          draftTimestamp={draftTimestamp}
          formKey="patient_behavior"
          targetId={selectedUser?.user_id || selectedUser?.id || currentPBUserId}
          onDiscard={() => {
            setFormData(initialPBFormData);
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
          <form className="container mt-2 mb-2" onSubmit={handlePBFormSubmit}>
            <div class="col-md-6 mb-3">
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

            <div className="row align-items-baseline">
            <div class="col-md-6">
                <div className="mb-3">
                  <label htmlFor="mostImportantThingLife" className="form-label">
                 {getTranslation(" What is the most important thing in life? / जीवन में सबसे महत्वपूर्ण चीज़ क्या है?",lang)}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="mostImportantThingLife"
                    name="mostImportantThingLife"
                    value={formData.mostImportantThingLife}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              <div class="col-md-6">
                <div className="mb-3">
                  <label htmlFor="lifeAim" className="form-label">
                  {getTranslation("Life's Aim / जिंदगी का लक्ष्य",lang)}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="lifeAim"
                    name="lifeAim"
                    value={formData.lifeAim}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              <div class="col-md-6">
                <div className="mb-3">
                  <label htmlFor="mentalStatus" className="form-label">
                    {getTranslation("Current Mental Status here in center / (वर्तमान मानसिक स्थिति यहाँ केंद्र में)",lang)}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="mentalStatus"
                    name="mentalStatus"
                    value={formData.mentalStatus}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="col-md-6">
                <div className="mb-3">
                  <label htmlFor="dischargePlan" className="form-label">
                   {getTranslation("What is planned after discharge from center / (डिस्चार्ज के बाद क्या सोचता है?)",lang)}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="dischargePlan"
                    name="dischargePlan"
                    value={formData.dischargePlan}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="col-md-6">
                <div className="mb-4">
                  <label htmlFor="familyExpectations" className="form-label">
                    {getTranslation("What Expectations do you have for family after discharge? / (छुट्टी के बाद परिवार से आपकी क्या उम्मीदें हैं?)",lang)}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="familyExpectations"
                    name="familyExpectations"
                    value={formData.familyExpectations}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            <fieldset className="mb-4 border rounded p-3">
              <legend className="fs-5 fw-bold">
                {getTranslation("ATTITUDE DURING INTERVIEW / साक्षात्कार के दौरान रवैया",lang)}
              </legend>
              <div className="row">
                {attitudeOptions.map((option, idx) => (
                  <div className="col-md-3 col-sm-6 mb-2" key={idx}>
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input checkbox_animated"
                        id={`attitude-${idx}`}
                        checked={formData.attitude.includes(option)}
                        onChange={() =>
                          handleCheckboxChange("attitude", option)
                        }
                      />
                      <label
                        className="form-check-label"
                        htmlFor={`attitude-${idx}`}
                      >
                        {getTranslation(option,lang)}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <fieldset className="mb-4 border rounded p-3">
              <legend className="fs-5 fw-bold">
               {getTranslation(" Silent Behavior Observations / रोगी मौन का व्यवहार अवलोकन",lang)}
              </legend>
              <div className="row">
                {silentBehaviorOptions.map((option, idx) => (
                  <div className="col-md-3 col-sm-6 mb-2" key={idx}>
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input checkbox_animated"
                        id={`silent-${idx}`}
                        checked={formData.silentBehaviors.includes(option)}
                        onChange={() =>
                          handleCheckboxChange("silentBehaviors", option)
                        }
                      />
                      <label
                        className="form-check-label"
                        htmlFor={`silent-${idx}`}
                      >
                        {getTranslation(option,lang)}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="container mt-4">
              <h5 className="mt-4 mb-3">
                {getTranslation("Patient's Mental Stage of Patient as per Interviewer (Tick on orrect) / साक्षात्कारकर्ता के अनुसार रोगी की मानसिक अवस्था (सही पर टिक करें)",lang)}
              </h5>
              <table className="table table-bordered text-center">
                <thead className="table-light">
                  <tr>
                    <th>
                     {getTranslation("Pre Contemplation / पूर्वचिंतन",lang)}
                    </th>
                    <th>
                      {getTranslation("Contemplation / चिंतन",lang)}
                    </th>
                    <th>
                      {getTranslation("Preparation / तैयारी",lang)}
                    </th>
                    <th>
                     {getTranslation("Action / कार्यवाही",lang)}
                    </th>
                    <th>
                      {getTranslation("Maintenance /रखरखाव",lang)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {[
                      "Pre Contemplation",
                      "Contemplation",
                      "Preparation",
                      "Action",
                      "Maintenance",
                    ].map((stage) => (
                      <td key={stage}>
                        <input
                          type="checkbox"
                          className="form-check-input checkbox_animated"
                          name="mentalStage"
                          value={stage}
                          checked={formData.mentalStage.includes(stage)}
                          onChange={() => handleMentalStageChange(stage)}
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="table-responsive mb-4">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "70%" }}>
                      {getTranslation("Patient behavior (According to him) / रोगी का व्यवहार (उनके अनुसार)",lang)}
                    </th>
                    <th className="text-center" style={{ width: "30%" }}>
                     {getTranslation("Yes Or No / हां या नहीं",lang)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q, index) => (
                    <tr key={index}>
                      <td>
                        <strong>{getTranslation(q.en,lang)}</strong>
                        <br />
                        <span className="text-muted">{q.hi}</span>
                      </td>
                      <td className="text-center d-flex gap-4 justify-content-center">
                        <div className="form-check form-check-inline">
                          <input
                            className="form-check-input radio_animated"
                            type="radio"
                            name={`q${index}`}
                            id={`q${index}Yes`}
                            value="Yes"
                            checked={formData.questions[index] === "Yes"}
                            onChange={() => handleQuestionChange(index, "Yes")}
                          />
                          <label
                            className="form-check-label"
                            htmlFor={`q${index}Yes`}
                          >
                           {getTranslation("Yes / हां",lang)}
                          </label>
                        </div>
                        <div className="form-check form-check-inline">
                          <input
                            className="form-check-input radio_animated"
                            type="radio"
                            name={`q${index}`}
                            id={`q${index}No`}
                            value="No"
                            checked={formData.questions[index] === "No"}
                            onChange={() => handleQuestionChange(index, "No")}
                          />
                          <label
                            className="form-check-label"
                            htmlFor={`q${index}No`}
                          >
                            {getTranslation("No / नहीं",lang)}
                          </label>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="col-md-12 mt-3 mb-3">
              <div className="checkbox ms-3">
                <Input
                  id="checkbox1"
                  type="checkbox"
                  checked={formData?.consent === "Yes"}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      consent: e.target.checked ? "Yes" : "No",
                    }))
                  }
                />
                <Label className="text-muted" for="checkbox1">
                  {getTranslation(consent,lang)}
                </Label>
              </div>
            </div>

            {/*Content section start*/}
            <div className="row mt-3 mb-3">
              {/* <div className="col-md-4">
                <Label>{getTranslation(signature,lang)}</Label>
                <Input
                  type="text"
                  placeholder="Signature"
                  name="signature"
                  value={formData.signature}
                  onChange={handleInputChange}
                />
              </div> */}

              <div className="col-md-12 mt-3 mb-3">
                <Label>{getTranslation(prepared,lang)}</Label>
                <Input
                  type="text"
                  placeholder="Prepared By"
                  name="prepared_by"
                  value={formData.prepared_by}
                  onChange={handleInputChange}
                />
              </div>
            </div>

           {/* Submit Button & Save Draft */}
           <div className="d-flex align-items-center gap-3 flex-wrap">
             <SaveDraftButton
               formKey="patient_behavior"
               targetId={selectedUser?.user_id || selectedUser?.id || currentPBUserId}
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
                 getTranslation("Create Patient Behaviour Form/रोगी व्यवहार प्रपत्र बनाएँ",lang)
               )}
             </Button>
           </div>
          </form>
        </div>
      </CommonModal>
      {/* Patient behaviour create form end */}

      {/* View Patient Behaviour data into modal start */}
<CommonModal
  isOpen={viewPBModal}
  title={getTranslation("Patient Behaviour Assessment Form/रोगी व्यवहार मूल्यांकन प्रपत्र",lang)}
  toggler={closeAllmodal}
  maxWidth="1200px"
>
  <div className="table-responsive p-4" ref={pdfRef} style={{ background: "#f8fafc" }}>
    {viewPBData && <PatientViewHeader data={viewPBData} />}

    <h4
      style={{
        textAlign: "center",
        textDecoration: "underline",
        padding: "20px 0",
      }}
    >
      {getTranslation("Patient Behaviour / रोगी व्यवहार मूल्यांकन",lang)}
    </h4>

    <Table size="sm" className="table-auto table-bordered">
      <tbody style={{ fontSize: "14px" }}>
        {isLoading ? (
          <tr>
            <td colSpan="2" className="text-center">
              <div className="loader-box">
                <Spinner
                  className={selectedSpinner?.spinnerClass || "spinner-border"}
                />
              </div>
            </td>
          </tr>
        ) : viewPBData ? (
          <>
            <tr>
              <th className="text-start p-3">{getTranslation("Name/नाम",lang)}</th>
              <td className="border p-3">{viewPBData.name}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Phone/फ़ोन",lang)}</th>
              <td className="border p-3">{viewPBData.phone}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Email/ईमेल",lang)}</th>
              <td className="border p-3">{viewPBData.email}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Gender/लिंग",lang)}</th>
              <td className="border p-3">{viewPBData.gender}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Date Of Birth/जन्म तिथि",lang)}</th>
              <td className="border p-3">
                {viewPBData.dob
                  ? new Date(viewPBData.dob).toLocaleDateString()
                  : ""}
              </td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Branch/शाखा",lang)}</th>
              <td className="border p-3">{viewPBData.branch_name}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Ward/वार्ड",lang)}</th>
              <td className="border p-3">{viewPBData.ward_name}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Assessment Date/मूल्यांकन तिथि",lang)}</th>
              <td className="border p-3">
                {viewPBData.date_of_assessment
                  ? new Date(viewPBData.date_of_assessment).toLocaleDateString()
                  : ""}
              </td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Most Important Thing in Life/जीवन में सबसे महत्वपूर्ण चीज़",lang)}</th>
              <td className="border p-3">{viewPBData.most_important_thing_life}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Life Aim/जीवन का लक्ष्य",lang)}</th>
              <td className="border p-3">{viewPBData.life_aim}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Current Mental Status/वर्तमान मानसिक स्थिति",lang)}</th>
              <td className="border p-3">{viewPBData.current_mental_status_center}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Planned After Discharge/छुट्टी के बाद की योजना",lang)}</th>
              <td className="border p-3">{viewPBData.planned_after_discharge}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Family Expectations After Discharge/छुट्टी के बाद परिवार की अपेक्षाएँ",lang)}</th>
              <td className="border p-3">{viewPBData.family_expectations_after_discharge}</td>
            </tr>

            {/* Arrays */}
            <tr>
              <th className="text-start p-3">{getTranslation("Attitude During Interview/साक्षात्कार के दौरान रवैया",lang)}</th>
              <td className="border p-3">
                {(viewPBData.attitude_during_interview || []).join(", ")}
              </td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Silent Behaviour Observations/मौन व्यवहार अवलोकन",lang)}</th>
              <td className="border p-3">
                {(viewPBData.silent_behavior_observations || []).join(", ")}
              </td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Patient Mental Stage/रोगी की मानसिक अवस्था",lang)}</th>
              <td className="border p-3">
                {(viewPBData.patient_mental_stage || []).join(", ")}
              </td>
            </tr>

            {/* Yes/No fields */}
            <tr>
              <th className="text-start p-3">{getTranslation("Uses Alone/अकेले उपयोग",lang)}</th>
              <td className="border p-3">{viewPBData.uses_alone}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Moody/तुनकमिज़ाज",lang)}</th>
              <td className="border p-3">{viewPBData.moody}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Always Worried/हमेशा चिंतित",lang)}</th>
              <td className="border p-3">{viewPBData.always_worried}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Always Sad/हमेशा उदास",lang)}</th>
              <td className="border p-3">{viewPBData.always_sad}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Lack of Confidence/आत्मविश्वास की कमी",lang)}</th>
              <td className="border p-3">{viewPBData.lack_of_confidence}</td>
            </tr>

            {/* Add all remaining Yes/No boolean style fields */}
            <tr>
              <th className="text-start p-3">{getTranslation("Substance Dependent Think/पदार्थ पर निर्भर सोच",lang)}</th>
              <td className="border p-3">{viewPBData.substance_dependent_think}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Consent/सहमति",lang)}</th>
              <td className="border p-3">{viewPBData.consent}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Prepared By/द्वारा तैयार",lang)}</th>
              <td className="border p-3">{viewPBData.prepared_by}</td>
            </tr>
            <tr>
              <th className="text-start p-3">{getTranslation("Status/स्थिति",lang)}</th>
              <td className="border p-3">{viewPBData.status}</td>
            </tr>
          </>
        ) : (
          <tr>
            <td colSpan="2" className="text-center">
              {getTranslation("No data available/कोई डेटा मौजूद नहीं",lang)}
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
    downloadText={getTranslation("Download Patient Behaviour / रोगी व्यवहार डाउनलोड करें", lang)}
  />
</CommonModal>
{/* View Patient Behaviour data into modal end */}

{/* Patient edit behaviour form start */}
<CommonModal
  isOpen={PBEditModal}
  title={getTranslation("Edit Patient behavior / रोगी व्यवहार प्रपत्र संपादित करें",lang)}
  toggler={closeAllmodal}
  maxWidth="1200px"
>
        {PBEditData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={PBEditData} />
          </div>
        )}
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

  <div className="row px-3 pt-4 pb-3">
    <form className="container mt-2 mb-2" onSubmit={(e)=>{
      e.preventDefault();
      handlePBUpdate();
    }}>
      
      {/* Assessment Date */}
      <div className="col-md-6 mb-3">
        <Label className="col-sm-12 col-form-label col-xl-6">
          {getTranslation(dateOfAssessment,lang)}
        </Label>
        <Col xl="5" sm="12">
          <div className="input-group">
            <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
              className="form-control digits"
              selected={safeDate(PBEditData?.date_of_assessment)}
              onChange={(date) =>
                setPBEditData((prev) => ({
                  ...prev,
                  date_of_assessment: date,
                }))
              }
            />
          </div>
        </Col>
      </div>

      {/* Example fields */}
      <div className="row align-items-baseline">
        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="mostImportantThingLife" className="form-label">
              {getTranslation("What is the most important thing in life? / जीवन में सबसे महत्वपूर्ण चीज़ क्या है?",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="mostImportantThingLife"
              value={PBEditData?.most_important_thing_life || ""}
              onChange={(e) =>
                setPBEditData((prev) => ({
                  ...prev,
                  most_important_thing_life: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="lifeAim" className="form-label">
              {getTranslation("Life's Aim / जिंदगी का लक्ष्य",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="lifeAim"
              value={PBEditData?.life_aim || ""}
              onChange={(e) =>
                setPBEditData((prev) => ({
                  ...prev,
                  life_aim: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="mentalStatus" className="form-label">
              {getTranslation("Current Mental Status here in center / (वर्तमान मानसिक स्थिति यहाँ केंद्र में)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="current_mental_status_center"
              value={PBEditData?.current_mental_status_center || ""}
              onChange={(e) =>
                setPBEditData((prev) => ({
                  ...prev,
                  current_mental_status_center: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="planned_after_discharge" className="form-label">
              {getTranslation("What is planned after discharge from center / (डिस्चार्ज के बाद क्या सोचता है?)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="planned_after_discharge"
              value={PBEditData?.planned_after_discharge || ""}
              onChange={(e) =>
                setPBEditData((prev) => ({
                  ...prev,
                  planned_after_discharge: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-4">
            <label htmlFor="family_expectations_after_discharge" className="form-label">
              {getTranslation("What Expectations do you have for family after discharge?/ (छुट्टी के बाद परिवार से आपकी क्या उम्मीदें हैं?)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="family_expectations_after_discharge"
              value={PBEditData?.family_expectations_after_discharge || ""}
              onChange={(e) =>
                setPBEditData((prev) => ({
                  ...prev,
                  family_expectations_after_discharge: e.target.value,
                }))
              }
            />
          </div>
        </div>
      </div>

      {/* ✅ Attitude Checkboxes Prefill */}
      <fieldset className="mb-4 border rounded p-3">
        <legend className="fs-5 fw-bold">{getTranslation("ATTITUDE DURING INTERVIEW / साक्षात्कार के दौरान रवैया",lang)}</legend>
        <div className="row">
          {attitudeOptions.map((option, idx) => (
            <div className="col-md-3 col-sm-6 mb-2" key={idx}>
              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input checkbox_animated"
                  id={`attitude-${idx}`}
                  checked={
                    PBEditData?.attitude_during_interview?.includes(
                      option.split("/")[0].trim().toLowerCase().replace(/\s+/g, "_")
                    ) || false
                  }
                  onChange={() =>
                    setPBEditData((prev) => {
                      const current = prev.attitude_during_interview || [];
                      const formattedOption = option
                        .split("/")[0]
                        .trim()
                        .toLowerCase()
                        .replace(/\s+/g, "_");
                  
                      return {
                        ...prev,
                        attitude_during_interview: current.includes(formattedOption)
                          ? current.filter((o) => o !== formattedOption)
                          : [...current, formattedOption],
                      };
                    })
                  }
                  
                />
                <label className="form-check-label" htmlFor={`attitude-${idx}`}>
                  {getTranslation(option,lang)}
                </label>
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      {/* ✅ Silent Behaviour Prefill */}
<fieldset className="mb-4 border rounded p-3">
  <legend className="fs-5 fw-bold">
    {getTranslation("Silent Behavior Observations / रोगी मौन का व्यवहार अवलोकन",lang)}
  </legend>
  <div className="row">
    {silentBehaviorOptions.map((option, idx) => {
      const slug = option.split("/")[0].trim().toLowerCase().replace(/\s+/g, "_");

      return (
        <div className="col-md-3 col-sm-6 mb-2" key={idx}>
          <div className="form-check">
            <input
              type="checkbox"
              className="form-check-input checkbox_animated"
              id={`silent-${idx}`}
              checked={PBEditData?.silent_behavior_observations?.includes(slug) || false}
              onChange={() =>
                setPBEditData((prev) => {
                  const current = prev.silent_behavior_observations || [];
                  return {
                    ...prev,
                    silent_behavior_observations: current.includes(slug)
                      ? current.filter((o) => o !== slug)
                      : [...current, slug],
                  };
                })
              }
            />
            <label className="form-check-label" htmlFor={`silent-${idx}`}>
              {getTranslation(option,lang)}
            </label>
          </div>
        </div>
      );
    })}
  </div>
</fieldset>


      {/* ✅ Mental Stage Prefill */}
      <div className="container mt-4">
        <h5 className="mt-4 mb-3">
          {getTranslation("Patient's Mental Stage of Patient as per Interviewer (Tick on Correct) / साक्षात्कारकर्ता के अनुसार रोगी की मानसिक अवस्था (सही पर टिक करें)",lang)}
        </h5>
        <table className="table table-bordered text-center">
          <thead className="table-light">
            <tr>
              {["Pre Contemplation","Contemplation","Preparation","Action","Maintenance"].map(stage => (
                <th key={stage}>{stage}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {["pre_contemplation","contemplation","preparation","action","maintenance"].map(stageKey => (
                <td key={stageKey}>
                  <input
                    type="checkbox"
                    className="form-check-input checkbox_animated"
                    checked={PBEditData?.patient_mental_stage?.includes(stageKey) || false}
                    onChange={() =>
                      setPBEditData((prev) => {
                        const current = prev.patient_mental_stage || [];
                        return {
                          ...prev,
                          patient_mental_stage: current.includes(stageKey)
                            ? current.filter((s) => s !== stageKey)
                            : [...current, stageKey],
                        };
                      })
                    }
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

     {/* ✅ Patient Behavior Questions Prefill + Update */}
<div className="table-responsive mb-4">
  <table className="table table-bordered align-middle">
    <thead className="table-light">
      <tr>
        <th style={{ width: "70%" }}>
          {getTranslation("Patient behavior (According to him) / रोगी का व्यवहार (उनके अनुसार)",lang)}
        </th>
        <th className="text-center" style={{ width: "30%" }}>
          {getTranslation("Yes Or No / हां या नहीं",lang)}
        </th>
      </tr>
    </thead>
    <tbody>
    {questions.map((q, index) => (
  <tr key={index}>
    <td>
    <strong>{getTranslation(q.en,lang)}</strong>
      <br />
      <span className="text-muted">{q.hi}</span>
    </td>
    <td className="text-center d-flex gap-4 justify-content-center">
      {/* ✅ Yes Option */}
      <div className="form-check form-check-inline">
        <input
          className="form-check-input radio_animated"
          type="radio"
          name={q.key}
          id={`${q.key}Yes`}
          value="Yes"
          checked={PBEditData?.[q.key] === "Yes"}
          onChange={() =>
            setPBEditData((prev) => ({
              ...prev,
              [q.key]: "Yes",
            }))
          }
        />
        <label className="form-check-label" htmlFor={`${q.key}Yes`}>
          {getTranslation("Yes / हां",lang)}
        </label>
      </div>

      {/* ✅ No Option */}
      <div className="form-check form-check-inline">
        <input
          className="form-check-input radio_animated"
          type="radio"
          name={q.key}
          id={`${q.key}No`}
          value="No"
          checked={PBEditData?.[q.key] === "No"}
          onChange={() =>
            setPBEditData((prev) => ({
              ...prev,
              [q.key]: "No",
            }))
          }
        />
        <label className="form-check-label" htmlFor={`${q.key}No`}>
         {getTranslation(" No / नहीं",lang)}
        </label>
      </div>
    </td>
  </tr>
))}

    </tbody>
  </table>
</div>


      {/* ✅ Consent, Signature, Prepared By */}
      <div className="col-md-12 mt-3 mb-3">
        <div className="checkbox ms-3">
          <Input
            id="checkbox1"
            type="checkbox"
            checked={PBEditData?.consent === "Yes"}
            onChange={(e) =>
              setPBEditData((prev) => ({
                ...prev,
                consent: e.target.checked ? "Yes" : "No",
              }))
            }
          />
          <Label className="text-muted" for="checkbox1">
            {getTranslation(consent,lang)}
          </Label>
        </div>
      </div>

      <div className="row mt-3 mb-3">
        {/* <div className="col-md-4">
          <Label>{getTranslation(signature,lang)}</Label>
          <Input
            type="text"
            placeholder="Signature"
            value={PBEditData?.signature || ""}
            onChange={(e) =>
              setPBEditData((prev) => ({
                ...prev,
                signature: e.target.value,
              }))
            }
          />
        </div> */}

        <div className="col-md-12 mt-3 mb-3">
          <Label>{getTranslation(prepared,lang)}</Label>
          <Input
            type="text"
            placeholder="Prepared By"
            value={PBEditData?.prepared_by || ""}
            onChange={(e) =>
              setPBEditData((prev) => ({
                ...prev,
                prepared_by: e.target.value,
              }))
            }
          />
        </div>
      </div>

      {/* Submit Button */}
      <div className="d-flex gap-3">
        <Button color="primary" type="submit" disabled={isLoading}>
          {isLoading ? (
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          ) : PBEditData ? getTranslation("Update Patient Behaviour Form/रोगी व्यवहार प्रपत्र अपडेट करें",lang) : getTranslation("Create Patient Behaviour Form/रोगी व्यवहार प्रपत्र बनाएँ",lang)}
        </Button>
      </div>
    </form>
  </div>
</CommonModal>
{/* Patient edit behaviour form end */}



{/* Patient readmission behaviour form start */}
<CommonModal
  isOpen={PBPrefillModal}
  title={getTranslation("Readmission Patient behavior / रोगी का व्यवहार",lang)}
  toggler={closeAllmodal}
  maxWidth="1200px"
>
        {PBPrefillData && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={PBPrefillData} />
          </div>
        )}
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

  <div className="row px-3 pt-4 pb-3">
    <form
      className="container mt-2 mb-2"
     onSubmit={handlePBReadmissionFormSubmit}
    >
      {/* Assessment Date */}
      <div className="col-md-6 mb-3">
        <Label className="col-sm-12 col-form-label col-xl-6">
          {getTranslation(dateOfAssessment,lang)}
        </Label>
        <Col xl="5" sm="12">
          <div className="input-group">
            <DatePicker showMonthDropdown showYearDropdown dropdownMode="select"
              className="form-control digits"
              selected={safeDate(PBPrefillData?.date_of_assessment)}
              onChange={(date) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  date_of_assessment: date,
                }))
              }
            />
          </div>
        </Col>
      </div>

      {/* Example fields */}
      <div className="row align-items-baseline">
        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="mostImportantThingLife" className="form-label">
             {getTranslation(" What is the most important thing in life? / जीवन में सबसे महत्वपूर्ण चीज़ क्या है?",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="mostImportantThingLife"
              value={PBPrefillData?.most_important_thing_life || ""}
              onChange={(e) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  most_important_thing_life: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="lifeAim" className="form-label">
             {getTranslation(" Life's Aim / जिंदगी का लक्ष्य",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="lifeAim"
              value={PBPrefillData?.life_aim || ""}
              onChange={(e) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  life_aim: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="mentalStatus" className="form-label">
              {getTranslation("Current Mental Status here in center / (वर्तमान मानसिक स्थिति यहाँ केंद्र में)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="current_mental_status_center"
              value={PBPrefillData?.current_mental_status_center || ""}
              onChange={(e) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  current_mental_status_center: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-3">
            <label htmlFor="planned_after_discharge" className="form-label">
              {getTranslation("What is planned after discharge from center / (डिस्चार्ज के बाद क्या सोचता है?)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="planned_after_discharge"
              value={PBPrefillData?.planned_after_discharge || ""}
              onChange={(e) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  planned_after_discharge: e.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="mb-4">
            <label htmlFor="family_expectations_after_discharge" className="form-label">
              {getTranslation("What Expectations do you have for family after discharge? / (छुट्टी के बाद परिवार से आपकी क्या उम्मीदें हैं?)",lang)}
            </label>
            <input
              type="text"
              className="form-control"
              id="family_expectations_after_discharge"
              value={PBPrefillData?.family_expectations_after_discharge || ""}
              onChange={(e) =>
                setPBPrefillData((prev) => ({
                  ...prev,
                  family_expectations_after_discharge: e.target.value,
                }))
              }
            />
          </div>
        </div>
      </div>

      {/* ✅ Attitude Checkboxes Prefill */}
      <fieldset className="mb-4 border rounded p-3">
        <legend className="fs-5 fw-bold">{getTranslation("ATTITUDE DURING INTERVIEW / साक्षात्कार के दौरान रवैया",lang)}</legend>
        <div className="row">
          {attitudeOptions.map((option, idx) => {
            const slug = option
              .split("/")[0]
              .trim()
              .toLowerCase()
              .replace(/\s+/g, "_");
            return (
              <div className="col-md-3 col-sm-6 mb-2" key={idx}>
                <div className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input checkbox_animated"
                    id={`attitude-${idx}`}
                    checked={PBPrefillData?.attitude_during_interview?.includes(slug) || false}
                    onChange={() =>
                      setPBPrefillData((prev) => {
                        const current = prev.attitude_during_interview || [];
                        return {
                          ...prev,
                          attitude_during_interview: current.includes(slug)
                            ? current.filter((o) => o !== slug)
                            : [...current, slug],
                        };
                      })
                    }
                  />
                  <label className="form-check-label" htmlFor={`attitude-${idx}`}>
                    {getTranslation(option,lang)}
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* ✅ Silent Behaviour Prefill */}
      <fieldset className="mb-4 border rounded p-3">
        <legend className="fs-5 fw-bold">
          {getTranslation("Silent Behavior Observations / रोगी मौन का व्यवहार अवलोकन",lang)}
        </legend>
        <div className="row">
          {silentBehaviorOptions.map((option, idx) => {
            const slug = option.split("/")[0].trim().toLowerCase().replace(/\s+/g, "_");
            return (
              <div className="col-md-3 col-sm-6 mb-2" key={idx}>
                <div className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input checkbox_animated"
                    id={`silent-${idx}`}
                    checked={PBPrefillData?.silent_behavior_observations?.includes(slug) || false}
                    onChange={() =>
                      setPBPrefillData((prev) => {
                        const current = prev.silent_behavior_observations || [];
                        return {
                          ...prev,
                          silent_behavior_observations: current.includes(slug)
                            ? current.filter((o) => o !== slug)
                            : [...current, slug],
                        };
                      })
                    }
                  />
                  <label className="form-check-label" htmlFor={`silent-${idx}`}>
                    {getTranslation(option,lang)}
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* ✅ Mental Stage Prefill */}
      <div className="container mt-4">
        <h5 className="mt-4 mb-3">
          {getTranslation("Patient's Mental Stage of Patient as per Interviewer (Tick on Correct) /साक्षात्कारकर्ता के अनुसार रोगी की मानसिक अवस्था (सही पर टिक करें)",lang)}
          <br />
          
        </h5>
        <table className="table table-bordered text-center">
          <thead className="table-light">
            <tr>
              {["Pre Contemplation", "Contemplation", "Preparation", "Action", "Maintenance"].map((stage) => (
                <th key={stage}>{stage}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {["pre_contemplation", "contemplation", "preparation", "action", "maintenance"].map((stageKey) => (
                <td key={stageKey}>
                  <input
                    type="checkbox"
                    className="form-check-input checkbox_animated"
                    checked={PBPrefillData?.patient_mental_stage?.includes(stageKey) || false}
                    onChange={() =>
                      setPBPrefillData((prev) => {
                        const current = prev.patient_mental_stage || [];
                        return {
                          ...prev,
                          patient_mental_stage: current.includes(stageKey)
                            ? current.filter((s) => s !== stageKey)
                            : [...current, stageKey],
                        };
                      })
                    }
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* ✅ Patient Behavior Questions Prefill */}
      <div className="table-responsive mb-4">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th style={{ width: "70%" }}>
                {getTranslation("Patient behavior (According to him) / रोगी का व्यवहार (उनके अनुसार)",lang)}
              </th>
              <th className="text-center" style={{ width: "30%" }}>
                {getTranslation("Yes Or No / हां या नहीं",lang)}
              </th>
            </tr>
          </thead>
          <tbody>
            {questions.map((q, index) => (
              <tr key={index}>
                <td>
                <strong>{getTranslation(q.en,lang)}</strong>
                  <br />
                  <span className="text-muted">{q.hi}</span>
                </td>
                <td className="text-center d-flex gap-4 justify-content-center">
                  {/* ✅ Yes Option */}
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input radio_animated"
                      type="radio"
                      name={q.key}
                      id={`${q.key}Yes`}
                      value="Yes"
                      checked={PBPrefillData?.[q.key] === "Yes"}
                      onChange={() =>
                        setPBPrefillData((prev) => ({
                          ...prev,
                          [q.key]: "Yes",
                        }))
                      }
                    />
                    <label className="form-check-label" htmlFor={`${q.key}Yes`}>
                     {getTranslation(" Yes / हां",lang)}
                    </label>
                  </div>

                  {/* ✅ No Option */}
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input radio_animated"
                      type="radio"
                      name={q.key}
                      id={`${q.key}No`}
                      value="No"
                      checked={PBPrefillData?.[q.key] === "No"}
                      onChange={() =>
                        setPBPrefillData((prev) => ({
                          ...prev,
                          [q.key]: "No",
                        }))
                      }
                    />
                    <label className="form-check-label" htmlFor={`${q.key}No`}>
                     {getTranslation(" No / नहीं",lang)}
                    </label>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ✅ Consent, Signature, Prepared By */}
      <div className="col-md-12 mt-3 mb-3">
        <div className="checkbox ms-3">
          <Input
            id="checkbox1"
            type="checkbox"
            checked={PBPrefillData?.consent === "Yes"}
            onChange={(e) =>
              setPBPrefillData((prev) => ({
                ...prev,
                consent: e.target.checked ? "Yes" : "No",
              }))
            }
          />
          <Label className="text-muted" for="checkbox1">
            {getTranslation(consent,lang)}
          </Label>
        </div>
      </div>

      <div className="row mt-3 mb-3">
        {/* <div className="col-md-4">
          <Label>{getTranslation(signature,lang)}</Label>
          <Input
            type="text"
            placeholder="Signature"
            value={PBPrefillData?.signature || ""}
            onChange={(e) =>
              setPBPrefillData((prev) => ({
                ...prev,
                signature: e.target.value,
              }))
            }
          />
        </div> */}

        <div className="col-md-12 mt-3 mb-3">
          <Label>{getTranslation(prepared,lang)}</Label>
          <Input
            type="text"
            placeholder="Prepared By"
            value={PBPrefillData?.prepared_by || ""}
            onChange={(e) =>
              setPBPrefillData((prev) => ({
                ...prev,
                prepared_by: e.target.value,
              }))
            }
          />
        </div>
      </div>

      {/* Submit Button */}
      <div className="d-flex gap-3">
        <Button color="primary" type="submit" disabled={isLoading}>
          {isLoading ? (
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          ) : PBPrefillData ? getTranslation("Readmission Patient Behaviour Form/पुनः प्रवेश रोगी व्यवहार प्रपत्र",lang) : getTranslation("Create Patient Behaviour Form/रोगी व्यवहार प्रपत्र बनाएँ",lang)}
        </Button>
      </div>
    </form>
  </div>
</CommonModal>
{/* Patient readmission behaviour form end */}

      {/* View user details modal */}
      <UserDetailsModal
        isOpen={viewUserDetailsModal}
        userId={selectedViewUserId}
        toggler={() => setViewUserDetailsModal(false)}
      />

    </Fragment>
  );
}

export default PatientBehavior;
