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
    sud,
    consent,
    signature,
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


//viewSUD download PDF library
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import html2pdf from "html2pdf.js";

import { substanceList } from '../../Constant/index';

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

function SUD() {

      const { lang } = useLang(); // get current language from context

     //Branches selection
        const { selectedBranch } = useBranch();
        const [viewUserDetailsModal, setViewUserDetailsModal] = useState(false);
        const [selectedViewUserId, setSelectedViewUserId] = useState(null);

        const handleViewUserDetails = (userId) => {
            setSelectedViewUserId(userId);
            setViewUserDetailsModal(true);
        };
    
    //Download view SUD form data into PDF 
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
        const token = localStorage.getItem("Authorization");
         //Branches selection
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
                const users = res.data || [];

                const formatted = users.map((user) => {
                    const admitDate = user.recent_admit_date
                        ? new Date(user.recent_admit_date)
                        : null;
                    const FDADate = user.recent_fda_date
                        ? new Date(user.recent_fda_date)
                        : null;

                    let userStatus = <p className="badge bg-warning text-dark p-2">{getTranslation("Pending/लंबित",lang)}</p>;
                    if (admitDate && FDADate && admitDate > FDADate) {
                        userStatus = <p className="badge bg-success p-2">{getTranslation("Completed/पुरा होना।",lang)}</p>;
                    }

                    const dischargeStatus = user.discharge_status_text || "Unknown";

                    return {
                        id: user.user_id,
                        gks_id: user.gks_id || "N/A",
                        name: user.name,
                        status: userStatus,
                        dischargeStatus: user.discharge_status,
                        dischargeStatusText: dischargeStatus,
                        isReadmission: user.is_readmission,
                        // recent_sda_id: user.recent_sda_id,
                        recent_sda_id: user.recent_sda_id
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

                        {row.dischargeStatus === 0 && row.isReadmission === 1 && (
                            <TableActionButton
                                type="edit"
                                onClick={() => handleSUDPreFill(row.recent_sda_id)}
                                title={getTranslation("Readmission FDA Form/पुनः प्रवेश FDA फॉर्म", lang)}
                            />
                        )}

                        {row.dischargeStatus === 0 && row.isReadmission === 0 && (
                            <TableActionButton
                                type="create"
                                onClick={() => createSUD(row.id)}
                                title={getTranslation("Create PDA/पीडीए बनाएं", lang)}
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

        fetch(`https://gks-yjdc.onrender.com/api/sda/all-sda-entries?branch_id=${selectedBranch}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `${token}`,
            },
        })
            .then((response) => {
                if (!response.ok) throw new Error("Failed to fetch SDA entries");
                return response.json();
            })
            .then((res) => {
                const entries = Array.isArray(res?.entries)
                    ? res.entries
                    : Array.isArray(res?.data)
                    ? res.data
                    : Array.isArray(res?.data?.entries)
                    ? res.data.entries
                    : [];

                console.log("SDA Response =>", res);

                const formatted = entries
                    .map((entry) => {
                        const isCompleted =
                            Boolean(entry.sda_id) ||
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
                            entry.discharge_status ?? entry.entry?.discharge_status ?? 0;
                        const dischargeStatusText =
                            dischargeStatusVal === 1
                                ? getTranslation("Discharged/छुट्टी दे दी गई", lang)
                                : getTranslation("Not Discharged/छुट्टी नहीं दी गई", lang);

                        return {
                            id: entry.user_id || entry.user?.user_id,
                            gks_id: entry.gks_id || entry.user?.gks_id || "N/A",
                            name: entry.user_name || entry.user?.name || entry.name || entry.patient_name || "N/A",
                            status: userStatus,
                            dischargeStatus: dischargeStatusVal,
                            dischargeStatusText: dischargeStatusText,
                            isReadmission: false,
                            recent_sda_id: entry.sda_id,
                            ward: entry.ward_name || entry.entry?.ward_name || "N/A",
                            phone: entry.phone || entry.user?.phone,
                            email: entry.email || entry.user?.email,
                            sda_id: entry.sda_id || "N/A",
                        };
                    })
                    .sort((a, b) => (Number(b.sda_id) || 0) - (Number(a.sda_id) || 0));

                setDataSecondTbl(formatted);
                setFilteredSecondTblData(formatted);
                setstillLoading(false);
            })
            .catch((error) => {
                console.error("Error fetching SDA entries:", error);
                setstillLoading(false);
            });
    }, [selectedBranch, refreshTrigger]);


    //Getting registred patient data into table row 
    const tableColumnsSecoundTbl = [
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
                        onClick={() => viewSUDdataHandler(row.sda_id)}
                        title={getTranslation("View/देखना", lang)}
                    />
                    <TableActionButton
                        type="edit"
                        onClick={() => handleSUDEdit(row.sda_id)}
                        title={getTranslation("Edit/संपादन करना", lang)}
                    />
            <TableActionButton
              type="delete"
              onClick={() =>
                confirmAndSoftDelete({
                  moduleKey: "sda",
                  branchId: selectedBranch,
                  row,
                  deleteUrl: `https://gks-yjdc.onrender.com/api/sda/delete-assessment/${row.sda_id}?branch_id=${selectedBranch}`,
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


    //Create SUD form handler
    const [draftTimestamp, setDraftTimestamp] = useState(null);
    const [currentSUDUserId, setCurrentSUDUserId] = useState(null);

    const getInitialSubstances = () =>
        substanceList.map((name, index) => ({
            substance_id: index + 1,
            substance_name: getTranslation(name, lang),
            ever_used: "",
            duration: "",
            current_use: "",
            current_use_pattern: "",
            usual_dose: "",
            remarks: "",
        }));

    const initialSUDFormData = {
        sudDateOfAssessment: new Date(),
        consent: "No", // or "Yes" if checked by default
        SUDsignature: "",
    };

    const createSUD = async (userId = null) => {
        setModal(true);
        const targetId = userId || currentSUDUserId;
        if (userId) setCurrentSUDUserId(userId);

        if (targetId) {
            const saved = loadDraft("sud", targetId);
            if (saved && saved.data) {
                if (saved.data.formData) setformData(saved.data.formData);
                if (saved.data.substances) setSubstances(saved.data.substances);
                setDraftTimestamp(saved.savedAt);
            } else {
                setformData(initialSUDFormData);
                setSubstances(getInitialSubstances());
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

    //Close all modal handler
    const closePFAModal = () => {
        setModal(false);
    };

    const [substances, setSubstances] = useState(getInitialSubstances());

    const handleSubstances = (index, field, value) => {
        const updated = [...substances];
        const prevRow = updated[index] || {};
        if (field === "ever_used") {
            if (value === "No") {
                updated[index] = {
                    ...prevRow,
                    ever_used: "No",
                    duration: "No",
                    current_use: "No",
                    current_use_pattern: "No",
                    usual_dose: "No",
                    remarks: "No",
                };
            } else {
                updated[index] = {
                    ...prevRow,
                    ever_used: value,
                    duration: prevRow.duration === "No" ? "" : prevRow.duration,
                    current_use: prevRow.current_use === "No" ? "" : prevRow.current_use,
                    current_use_pattern: prevRow.current_use_pattern === "No" ? "" : prevRow.current_use_pattern,
                    usual_dose: prevRow.usual_dose === "No" ? "" : prevRow.usual_dose,
                    remarks: prevRow.remarks === "No" ? "" : prevRow.remarks,
                };
            }
        } else {
            updated[index] = {
                ...prevRow,
                [field]: value,
            };
        }
        setSubstances(updated);
    };

    const [formData, setformData] = useState(initialSUDFormData);
    // const handleChanges = (e) => {
    //     const { name, value } = e.target.value;
    //     setformData((prev) => ({
    //         ...prev,
    //         [name]: value,
    //     }));
    // }
    const handleAssesmentDateChange = (name, date) => {
        setformData((prev) => ({
            ...prev,
            [name]: date,
        }));
    };
    const handleSubmitSUD = async (e) => {
        e.preventDefault();

        const compulsoryFieldDefinitions = [
            {
                label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
                value: formData.sudDateOfAssessment,
            },
            {
                label: getTranslation("Consent / सहमति", lang),
                value: formData.consent,
            },
        ];

        if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
            return;
        }

        setIsLoading(true); // Start loader

        const resolvedUserObj = Array.isArray(selectedUser) ? selectedUser[0] : selectedUser;
        const resolvedUserId =
            resolvedUserObj?.user_id ||
            resolvedUserObj?.id ||
            currentSUDUserId;

        const formattedDate =
            formData.sudDateOfAssessment instanceof Date && !isNaN(formData.sudDateOfAssessment.getTime())
                ? formData.sudDateOfAssessment.toISOString().split("T")[0]
                : formData.sudDateOfAssessment;

        const payload = {
            user_id: resolvedUserId ? Number(resolvedUserId) : undefined,
            date_of_assessment: formattedDate,
            patient_name: resolvedUserObj?.name || resolvedUserObj?.patient_name || "",
            substance_details: substances,
            consent: formData.consent,
            signature: formData.SUDsignature || "",
        };

        console.log("Submitting data to API:", payload);

        try {
            const token = localStorage.getItem("Authorization");
            const branch_id = selectedBranch;

            const response = await fetch(`https://gks-yjdc.onrender.com/api/sda/create-assessment?branch_id=${branch_id}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            console.log("API Response:", result);

            if (!response.ok) {
                setIsLoading(false);
                showApiErrorAlert(
                    result,
                    lang,
                    getTranslation("SUD Submission Failed / एसयूडी सबमिशन विफल", lang)
                );
                return;
            }

            // ✅ Success Case
            setIsLoading(false);
            const userTargetId = selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentSUDUserId;
            clearDraft("sud", userTargetId);
            setDraftTimestamp(null);
            setRefreshTrigger((prev) => prev + 1);

            Swal.fire({
                icon: "success",
                title: getTranslation("SUD Created Successfully/SUD सफलतापूर्वक बनाया गया",lang),
                text: getTranslation("The SUD assessment was submitted successfully./एसयूडी मूल्यांकन सफलतापूर्वक प्रस्तुत किया गया।",lang),
            }).then(() => {
                // This runs after the user clicks "OK"
                setModal(false);
            });
        } catch (error) {
            console.error("Submission error:", error);
            setIsLoading(false);
            Swal.fire({
                icon: "error",
                title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि",lang),
                text: error?.message || getTranslation("SUD failed! Unknown error occurred./SUD विफल! अज्ञात त्रुटि हुई.",lang),
            });
        }
    };



    //On click pencil icon like edit icon on form will open where all pre fill data to your form by recent_sda_id. 
    const [SUDeditModal, setSUDeditModal] = useState(false);
    const [SUDselectedUser, setSUDselectedUser] = useState(null);

    const handleSUDPreFill = async (recentSUDID) => {
        setSUDeditModal(true);

        if (typeof recentSUDID === "object" && recentSUDID !== null) {
            recentSUDID = recentSUDID.recent_sda_id;
        }

        if (!recentSUDID) {
            console.error("Invalid recentSUDID provided");
            return;
        }

        console.log("recentSUDID =>", recentSUDID);

        const token = localStorage.getItem("Authorization");
        const branch_id = selectedBranch;

        try {
            const response = await fetch(
                `https://gks-yjdc.onrender.com/api/sda/assessment/${recentSUDID}?branch_id=${branch_id}`,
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

            console.log("SUD => ", latestAssessment);

            if (!latestAssessment) {
                console.warn("No assessment found for this SUD ID.");
                return;
            }

            setSUDselectedUser({
                user_id: latestAssessment.user_id,
                date_of_assessment: new Date(), // Always default readmission to current date
                substance_details: latestAssessment.substance_details.map((item) => ({
                    substance_id: item.substance_id,
                    substance_name: item.substance_name,
                    ever_used: item.ever_used,
                    duration: item.duration,
                    current_use: item.current_use,
                    current_use_pattern: item.current_use_pattern,
                    usual_dose: item.usual_dose,
                    remarks: item.remarks,
                })),
                consent: latestAssessment.consent,
                signature: latestAssessment.signature
            });

            console.log("signature=>", SUDselectedUser.signature)
            console.log("consent=>", SUDselectedUser.consent)

        } catch (error) {
            console.error("Fetch error:", error);
        }
    };


    //close view data modal
    const closeSUDmodal = () => {
        setSUDeditModal(false);
        setviewSUDmodal(false);
        setSUDindiviualEditmodal(false);
    };

    


    //Readmission SUD form handler
    //🔧 Convert DD/MM/YYYY to Date Object:
    const parseDateString = (dateStr) => {
        if (!dateStr) return null;

        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? null : date;
    };

    const handleEditSubstances = (index, field, value) => {
        const updatedUser = { ...SUDselectedUser };
        updatedUser.substance_details = [...updatedUser.substance_details];
        const prevRow = updatedUser.substance_details[index] || {};
        if (field === "ever_used") {
            if (value === "No") {
                updatedUser.substance_details[index] = {
                    ...prevRow,
                    ever_used: "No",
                    duration: "No",
                    current_use: "No",
                    current_use_pattern: "No",
                    usual_dose: "No",
                    remarks: "No",
                };
            } else {
                updatedUser.substance_details[index] = {
                    ...prevRow,
                    ever_used: value,
                    duration: prevRow.duration === "No" ? "" : prevRow.duration,
                    current_use: prevRow.current_use === "No" ? "" : prevRow.current_use,
                    current_use_pattern: prevRow.current_use_pattern === "No" ? "" : prevRow.current_use_pattern,
                    usual_dose: prevRow.usual_dose === "No" ? "" : prevRow.usual_dose,
                    remarks: prevRow.remarks === "No" ? "" : prevRow.remarks,
                };
            }
        } else {
            updatedUser.substance_details[index] = {
                ...prevRow,
                [field]: value,
            };
        }
        setSUDselectedUser(updatedUser);
    };


    const handleSUDReadmission = async () => {
        const compulsoryFieldDefinitions = [
            {
                label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
                value: SUDselectedUser?.date_of_assessment,
            },
            {
                label: getTranslation("Consent / सहमति", lang),
                value: SUDselectedUser?.consent,
            },
        ];

        if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
            return;
        }

        setIsLoading(true);

        const payload = {
            user_id: SUDselectedUser?.user_id,
            date_of_assessment: SUDselectedUser?.date_of_assessment,
            // patient_name: SUDselectedUser?.name,
            substance_details: SUDselectedUser?.substance_details?.map((item) => ({
                substance_id: item.substance_id,
                substance_name: item.substance_name,
                ever_used: item.ever_used,
                duration: item.duration,
                current_use: item.current_use,
                current_use_pattern: item.current_use_pattern,
                usual_dose: item.usual_dose,
                remarks: item.remarks,
            })),
            consent: SUDselectedUser?.consent,
            signature: SUDselectedUser?.signature,
        };


        console.log("POST Readmission SUD payload =>", payload);


        // Now you can send the payload
        try {
            const token = localStorage.getItem("Authorization");
            const branch_id = selectedBranch;

            const response = await fetch(`https://gks-yjdc.onrender.com/api/sda/create-assessment?branch_id=${branch_id}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            console.log("POST Readmission SUD result =>", result);


            if (!response.ok) {
                showApiErrorAlert(
                    result,
                    lang,
                    getTranslation("SUD Readmission Failed / एसयूडी पुनः प्रवेश विफल", lang)
                );
                return;
            } else {
                setRefreshTrigger((prev) => prev + 1);
                Swal.fire({
                    icon: "success",
                    title: getTranslation("SUD Readmission Success/एसयूडी पुनः प्रवेश सफलता",lang),
                    text: getTranslation("The SUD readmission has been successfully created./एसयूडी पुनः प्रवेश सफलतापूर्वक बनाया गया है।",lang),
                }).then(() => {
                    // This runs after the user clicks "OK"
                    setModal(false);
                    setSUDeditModal(false);
                });
                console.log("SUD Readmission Data =>", result);
            }
        } catch (error) {
            console.error("Fetch error:", error);
            Swal.fire({
                icon: "error",
                title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
                text: error?.message || getTranslation("SUD Readmission Failed/एसयूडी पुनः प्रवेश विफल", lang),
            });
        } finally {
            setIsLoading(false);
        }
    };



    // View INDIVIDUAL SDA DATA VIEW
    const [viewSUDData, setViewSUDData] = useState([]);
    const [viewSUDmodal, setviewSUDmodal] = useState(false);
    const [SUDindiviualEditmodal, setSUDindiviualEditmodal] = useState(false);

    useBilingualCreate(modal, formData, setformData, lang);
    useBilingualEdit(SUDeditModal || SUDindiviualEditmodal, SUDselectedUser, setSUDselectedUser, lang, "sud");
    useBilingualView(viewSUDmodal, viewSUDData, setViewSUDData, lang, "sud_view");

    const viewSUDdataHandler = async (sda_id) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("Authorization");
            const branch_id = selectedBranch;

            const response = await fetch(
                `https://gks-yjdc.onrender.com/api/sda/assessment/${sda_id}?branch_id=${branch_id}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch user details");
            }

            const data = await response.json();
            console.log("View SUD single entry data:", data);

            setViewSUDData(data.assessment || data.data || data); // Save the fetched data to state
            setviewSUDmodal(true); // Open the modal
        } catch (error) {
            console.error("Error fetching user details:", error);
            Swal.fire({
                icon: "error",
                title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
                text: error?.message || "Failed to fetch user details",
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Pre-fill data by SDA_ID on edit icon click
    const handleSUDEdit = async (sda_id) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("Authorization");
            const branch_id = selectedBranch;

            const response = await fetch(
                `https://gks-yjdc.onrender.com/api/sda/assessment/${sda_id}?branch_id=${branch_id}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch SUD details");
            }

            const data = await response.json();
            const assessmentData = data.assessment || data.data || data;

            setSUDselectedUser({
                sda_id: assessmentData.sda_id || assessmentData.id || sda_id,
                user_id: assessmentData.user_id,
                patient_name: assessmentData.patient_name || assessmentData.name,
                date_of_assessment: assessmentData.date_of_assessment
                    ? parseDateString(assessmentData.date_of_assessment)
                    : "",
                substance_details: (assessmentData.substance_details || assessmentData.substances || []).map((item) => ({
                    substance_id: item.substance_id,
                    substance_name: item.substance_name,
                    ever_used: item.ever_used,
                    duration: item.duration,
                    current_use: item.current_use,
                    current_use_pattern: item.current_use_pattern,
                    usual_dose: item.usual_dose,
                    remarks: item.remarks,
                })),
                consent: assessmentData.consent,
                signature: assessmentData.signature,
            });
            setSUDindiviualEditmodal(true);
        } catch (error) {
            console.error("Error fetching SUD details:", error);
            Swal.fire({
                icon: "error",
                title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
                text: error?.message || "Failed to fetch SUD details",
            });
        } finally {
            setIsLoading(false);
        }
    };

    // After pre-fill update the individual SDA assessment
    const handleEditIndividualSUD = async () => {
        const compulsoryFieldDefinitions = [
            {
                label: getTranslation("Date of Assessment / मूल्यांकन की तिथि", lang),
                value: SUDselectedUser?.date_of_assessment,
            },
            {
                label: getTranslation("Consent / सहमति", lang),
                value: SUDselectedUser?.consent,
            },
        ];

        if (!validateCompulsoryFields(compulsoryFieldDefinitions, lang)) {
            return;
        }

        setIsLoading(true);

        const payload = {
            user_id: SUDselectedUser?.user_id,
            date_of_assessment: SUDselectedUser?.date_of_assessment,
            patient_name: SUDselectedUser?.patient_name,
            substance_details: SUDselectedUser?.substance_details?.map((item) => ({
                substance_id: item.substance_id,
                substance_name: item.substance_name,
                ever_used: item.ever_used,
                duration: item.duration,
                current_use: item.current_use,
                current_use_pattern: item.current_use_pattern,
                usual_dose: item.usual_dose,
                remarks: item.remarks,
            })),
            consent: SUDselectedUser?.consent,
            signature: SUDselectedUser?.signature,
        };

        console.log("Updated SUD form payload... =>", payload);

        try {
            const token = localStorage.getItem("Authorization");
            const branch_id = selectedBranch;
            const sdaId = SUDselectedUser?.sda_id;

            const response = await fetch(`https://gks-yjdc.onrender.com/api/sda/update-assessment/${sdaId}?branch_id=${branch_id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            console.log("Updated SUD form result =>", result);

            if (!response.ok) {
                showApiErrorAlert(
                    result,
                    lang,
                    getTranslation("SUD Update Failed / एसयूडी अद्यतन विफल", lang)
                );
                return;
            } else {
                setRefreshTrigger((prev) => prev + 1);
                Swal.fire({
                    icon: "success",
                    title: getTranslation("SUD update Success/SUD अद्यतन सफल", lang),
                    text: getTranslation("The SUD update has been successfully created./SUD अद्यतन सफलतापूर्वक बनाया गया है.", lang),
                }).then(() => {
                    // This runs after the user clicks "OK"
                    setSUDindiviualEditmodal(false);
                });
                console.log("SUD updated Data: =>", result);
            }
        } catch (error) {
            console.error("Fetch error:", error);
            Swal.fire({
                icon: "error",
                title: getTranslation("Unexpected Error/अप्रत्याशित त्रुटि", lang),
                text: error?.message || getTranslation("SUD update failed!/एसयूडी अद्यतन विफल!", lang),
            });
        } finally {
            setIsLoading(false);
        }
    };



    //PDf view download pdf code handler
        const [pfaDownload, setpfaDownload] = useState(false);
        const handleDownloadPDF = () => {
          const element = pdfRef.current;
          setpfaDownload(true);
      
          // Add a temporary class to scale fonts if needed
          element.classList.add("pdf-scale");
      
          const patientName = viewSUDData?.assessment?.name || viewSUDData?.name || viewSUDData?.patient_name || "Patient";
          const gksId = viewSUDData?.assessment?.gks_id || viewSUDData?.assessment?.custom_code || viewSUDData?.gks_id || viewSUDData?.custom_code || viewSUDData?.uid || viewSUDData?.user_id || "";
          const safeName = String(patientName).trim().replace(/\s+/g, "_");
          const safeId = String(gksId).trim().replace(/\s+/g, "_");

          const opt = {
            margin: [10, 10, 10, 10], // top, left, bottom, right
            filename: `patient_${safeName}_${safeId || "sud_report"}.pdf`,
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


          //Print viewable form data handler
                     const handlePrint = () => printElementAsPdf(pdfRef.current);


                        const EXCLUDED_KEYS = [
                            "substance_details",
                            "created_at",
                            "updated_at",
                            "created_by",
                            "updated_by",
                            "branch_id",
                            "user_id",
                            "entry_id",
                            "sda_id",
                            "isActive",
                            "Branch_id"
                          ];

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
                                                data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(dataSecondTbl, "sda", selectedBranch))}
                                                columns={tableColumns}
                                                filename="SUD_Registration_List"
                                                title={getTranslation("Substance Use Dependency Registration List / पदार्थ उपयोग निर्भरता पंजीकरण सूची", lang)}
                                            />
                                        </div>
                                    </div>
                                    {stillLoading ? (
                                        <div className="loading-text">
                                            {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                                        </div>
                                    ) : (
                                        <DataTable
                                            data={filterPendingTopTableRows(filteredData, filterSoftDeletedRows(dataSecondTbl, "sda", selectedBranch))}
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

            {/* SUD all user entries data list into data table start */}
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
                                            title={getTranslation("All Substance Use Dependecny (SUD) Patient Data List/सभी पदार्थ उपयोग निर्भरता (AND) रोगी डेटा सूची",lang)}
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
                                                data={filterSoftDeletedRows(filteredSecondTblData, "sda", selectedBranch)}
                                                columns={tableColumnsSecoundTbl}
                                                filename="All_SUD_Patient_List"
                                                title={getTranslation("All Substance Use Dependency Patient Data List / सभी पदार्थ उपयोग निर्भरता रोगी डेटा सूची", lang)}
                                            />
                                        </div>
                                    </div>
                                    {stillLoading ? (
                                        <div className="loading-text">
                                            {getTranslation("Data is fetching from server. Please wait.../सर्वर से डेटा प्राप्त किया जा रहा है। कृपया प्रतीक्षा करें...",lang)}
                                        </div>
                                    ) : (
                                        <DataTable
                                            data={filterSoftDeletedRows(filteredSecondTblData, "sda", selectedBranch)}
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
            {/* SUD all user entries data list into data table end */}


            <style>{`
                .sud-sticky-table thead th {
                    position: sticky;
                    top: -20px;
                    z-index: 10;
                    background-color: #f8f9fa !important;
                    box-shadow: 0 -2px 0 #f8f9fa, inset 0 1px 0 #dee2e6, inset 0 -2px 0 #dee2e6, 0 2px 6px rgba(0, 0, 0, 0.08);
                }
            `}</style>
            {/* Create SUD form popup modal start */}
            <CommonModal
                isOpen={modal}
                title={getTranslation(sud,lang)}
                toggler={closePFAModal}
                maxWidth="1200px"
            >
                <div className="col-md-12">
                    <DraftNoticeBanner
                        draftTimestamp={draftTimestamp}
                        formKey="sud"
                        targetId={selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentSUDUserId}
                        onDiscard={() => {
                            setformData(initialSUDFormData);
                            setSubstances(getInitialSubstances());
                            setDraftTimestamp(null);
                        }}
                    />
                    <Form noValidate onSubmit={handleSubmitSUD} className="theme-form">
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
                                                selected={safeDate(formData.sudDateOfAssessment)}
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
                        <div className="px-3">
                        <Table className="table table-bordered sud-sticky-table">
                            <thead>
                                <tr>
                                    <th>{getTranslation("Serial No/सीरीयल नम्बर",lang)}</th>
                                    <th>{getTranslation("Substance/मादक पदार्थ",lang)}</th>
                                    <th>{getTranslation("Ever Used/उपयोग किया",lang)}</th>
                                    <th>{getTranslation("Duration/अवधि",lang)}</th>
                                    <th>{getTranslation("Current Use/वर्तमान उपयोग",lang)}</th>
                                    <th>{getTranslation("Current Use Pattern/यूज़ पैटर्न",lang)}</th>
                                    <th>{getTranslation("Usual Dose/मात्रा",lang)}</th>
                                    <th>{getTranslation("Remarks/टिप्पणियाँ",lang)}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {substances.map((item, index) => (
                                    <tr key={index}>
                                        <td>{index + 1}</td>
                                        <td>{item.substance_name}</td>
                                        <td width={'10%'}>
                                            <select
                                                className="form-control"
                                                value={item.ever_used}
                                                onChange={(e) => handleSubstances(index, "ever_used", e.target.value)}
                                            >
                                                <option value="">{getTranslation("Select/चुनना",lang)}</option>
                                                <option value="Yes">{getTranslation("Yes/हाँ",lang)}</option>
                                                <option value="No">{getTranslation("No/नहीं",lang)}</option>
                                            </select>
                                        </td>

                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={item.duration}
                                                onChange={(e) =>
                                                    handleSubstances(index, "duration", e.target.value)
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={item.current_use}
                                                onChange={(e) =>
                                                    handleSubstances(index, "current_use", e.target.value)
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={item.current_use_pattern}
                                                onChange={(e) =>
                                                    handleSubstances(index, "current_use_pattern", e.target.value)
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={item.usual_dose}
                                                onChange={(e) =>
                                                    handleSubstances(index, "usual_dose", e.target.value)
                                                }
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={item.remarks}
                                                onChange={(e) =>
                                                    handleSubstances(index, "remarks", e.target.value)
                                                }
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        </div>


                        <div className="mt-4 mb-3 px-3">
                            <div className="d-flex align-items-center gap-2 p-2 rounded border bg-light">
                                <Input
                                    id="sud_consent_create"
                                    type="checkbox"
                                    className="m-0"
                                    style={{ cursor: "pointer", width: "16px", height: "16px" }}
                                    checked={formData.consent === "Yes"}
                                    onChange={(e) =>
                                        setformData((prev) => ({
                                            ...prev,
                                            consent: e.target.checked ? "Yes" : "No",
                                        }))
                                    }
                                />
                                <Label className="text-dark fw-semibold mb-0" for="sud_consent_create" style={{ cursor: "pointer", fontSize: "13px" }}>
                                    {getTranslation(consent,lang)}
                                </Label>
                            </div>
                        </div>
                        {/* Submit Button & Save Draft */}
                        <div className="d-flex align-items-center gap-3 px-3 pt-3 mt-3 mb-4 border-top flex-wrap">
                            <SaveDraftButton
                                formKey="sud"
                                targetId={selectedUser?.[0]?.user_id || selectedUser?.user_id || selectedUser?.id || currentSUDUserId}
                                formData={{ formData, substances }}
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
                                    getTranslation("Create substance use dependency (SUD)/पदार्थ उपयोग निर्भरता (SUD) बनाएँ",lang)
                                )}
                            </Button>
                        </div>
                    </Form>
                </div>
            </CommonModal>
            {/* Create SUD form popup modal end */}


            {/* Readmission SUD form modal start */}
            <CommonModal
                isOpen={SUDeditModal}
                title={getTranslation("Readmission substance use dependency (SUD)/पुनः प्रवेश पदार्थ उपयोग निर्भरता (SUD)",lang)}
                toggler={closeSUDmodal}
                maxWidth="1200px"
            >
        {SUDselectedUser && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={SUDselectedUser} />
          </div>
        )}
                <form noValidate onSubmit={(e) => {
                    e.preventDefault();
                    handleSUDReadmission();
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
                                            selected={safeDate(SUDselectedUser?.date_of_assessment)}
                                            onChange={(date) =>
                                                setSUDselectedUser((prev) => ({
                                                    ...prev,
                                                    date_of_assessment: date,
                                                }))
                                            }
                                        />
                                    </div>
                                </Col>
                            </FormGroup>

                        </div>


                        <div className="col-md-12">
                            <Table className="table table-bordered sud-sticky-table">
                                <thead>
                                    <tr>
                                    <th>{getTranslation("Serial No/सीरीयल नम्बर",lang)}</th>
                                    <th>{getTranslation("Substance/मादक पदार्थ",lang)}</th>
                                    <th>{getTranslation("Ever Used/उपयोग किया",lang)}</th>
                                    <th>{getTranslation("Duration/अवधि",lang)}</th>
                                    <th>{getTranslation("Current Use/वर्तमान उपयोग",lang)}</th>
                                    <th>{getTranslation("Current Use Pattern/यूज़ पैटर्न",lang)}</th>
                                    <th>{getTranslation("Usual Dose/मात्रा",lang)}</th>
                                    <th>{getTranslation("Remarks/टिप्पणियाँ",lang)}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUDselectedUser?.substance_details?.map((item, index) => (
                                        <tr key={index}>
                                            <td>{index + 1}</td>
                                            <td>{item.substance_name}</td>
                                            <td width="10%">
                                                <select
                                                    className="form-control"
                                                    value={item.ever_used || ""}
                                                    onChange={(e) => handleEditSubstances(index, "ever_used", e.target.value)}
                                                >
                                                    <option value="">{getTranslation("Select/चुनना",lang)}</option>
                                                <option value="Yes">{getTranslation("Yes/हाँ",lang)}</option>
                                                <option value="No">{getTranslation("No/नहीं",lang)}</option>
                                                </select>
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.duration || ""}
                                                    onChange={(e) => handleEditSubstances(index, "duration", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.current_use || ""}
                                                    onChange={(e) => handleEditSubstances(index, "current_use", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.current_use_pattern || ""}
                                                    onChange={(e) => handleEditSubstances(index, "current_use_pattern", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.usual_dose || ""}
                                                    onChange={(e) => handleEditSubstances(index, "usual_dose", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.remarks || ""}
                                                    onChange={(e) => handleEditSubstances(index, "remarks", e.target.value)}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                            <div className="col-md-12 mt-4 mb-3">
                                <div className="d-flex align-items-center gap-2 p-2 rounded border bg-light">
                                    <Input
                                        id="sud_consent_readm"
                                        type="checkbox"
                                        className="m-0"
                                        style={{ cursor: "pointer", width: "16px", height: "16px" }}
                                        checked={SUDselectedUser?.consent === "Yes"}
                                        onChange={(e) =>
                                            setSUDselectedUser({
                                                ...SUDselectedUser,
                                                consent: e.target.checked ? "Yes" : "No",
                                            })
                                        }
                                    />
                                    <Label className="text-dark fw-semibold mb-0" for="sud_consent_readm" style={{ cursor: "pointer", fontSize: "13px" }}>
                                        {getTranslation(consent,lang)}
                                    </Label>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <div className="d-flex align-items-center gap-3 pt-3 mt-3 mb-4 border-top flex-wrap">
                                <Button color="primary" type="submit" disabled={isLoading}>
                                    {isLoading ? (
                                        <span
                                            className="spinner-border spinner-border-sm"
                                            role="status"
                                            aria-hidden="true"
                                        ></span>
                                    ) : (
                                        getTranslation("Create Readmission SUD/पुनः प्रवेश SUD बनाएँ",lang)
                                    )}
                                </Button>
                            </div>

                        </div>
                    </div>
                </form>
            </CommonModal>
            {/* Readmission SUD form modal end */}


            {/* View SUD data modal start */}
            <CommonModal
              isOpen={viewSUDmodal}
              title={getTranslation(
                "View Substance Use Dependency (SUD) / पदार्थ उपयोग निर्भरता देखें",
                lang
              )}
              toggler={closeSUDmodal}
              maxWidth="1100px"
            >
              <div className="p-3 p-md-4 print-area" ref={pdfRef} style={{ background: "#f8fafc" }}>
                {isLoading ? (
                  <ModalLoading message={getTranslation("Loading SUD details... / विवरण लोड हो रहा है...", lang)} />
                ) : (
                  (() => {
                    const sudData = viewSUDData?.assessment || viewSUDData;
                    if (!sudData) {
                      return (
                        <div className="text-center py-5">
                          <p className="text-muted mb-0">
                            {getTranslation("No data available / कोई डेटा मौजूद नहीं", lang)}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div>
                        <PatientViewHeader data={sudData} />

                        {/* Card 1: Patient Information */}
                        <div
                          className="card shadow-sm border-0 mb-4"
                          style={{
                            borderRadius: "14px",
                            overflow: "hidden",
                            border: "1px solid #e2e8f0",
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
                              👤 {getTranslation("Patient Information / रोगी की जानकारी", lang)}
                            </h6>
                            <Badge color="light" className="text-muted border px-2 py-1">
                              📅 {sudData.date_of_assessment ? new Date(sudData.date_of_assessment).toLocaleDateString() : "-"}
                            </Badge>
                          </div>
                          <div className="card-body p-3 p-md-4">
                            <div className="row g-3">
                              {Object.entries(sudData)
                                .filter(
                                  ([key]) =>
                                    key !== "substance_details" &&
                                    !["id", "sda_id", "entry_id", "user_id", "created_at", "updated_at", "is_active"].includes(key)
                                )
                                .map(([key, value]) => {
                                  let valStr = "-";
                                  if (value !== null && value !== undefined && value !== "null") {
                                    if (typeof value === "string" && value.match(/^\d{4}-\d{2}-\d{2}T/)) {
                                      valStr = new Date(value).toLocaleDateString();
                                    } else {
                                      valStr = String(value);
                                    }
                                  }
                                  return (
                                    <div key={key} className="col-12 col-sm-6 col-lg-4">
                                      <div className="p-2 px-3 rounded-3 bg-light border" style={{ minHeight: "60px" }}>
                                        <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: "11px" }}>
                                          {getTranslation(key.replace(/_/g, " "), lang)}
                                        </div>
                                        <div className="fw-semibold text-dark mt-1" style={{ fontSize: "13.5px" }}>
                                          {valStr}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                        </div>

                        {/* Card 2: Substance History Details */}
                        {Array.isArray(sudData.substance_details) && sudData.substance_details.length > 0 && (
                          <div
                            className="card shadow-sm border-0 mb-4"
                            style={{
                              borderRadius: "14px",
                              overflow: "hidden",
                              border: "1px solid #e2e8f0",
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
                                🧪 {getTranslation("Substance Details / पदार्थ विवरण", lang)}
                              </h6>
                              <Badge color="light" className="text-muted border px-2 py-1">
                                {sudData.substance_details.length} Substances
                              </Badge>
                            </div>
                            <div className="card-body p-3 p-md-4">
                              <div className="rounded-3 border">
                                <table className="table table-hover align-middle mb-0 sud-sticky-table">
                                  <thead style={{ backgroundColor: "#f1f5f9" }}>
                                    <tr>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>#</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Substance", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Ever Used", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Duration", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Current Use", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Pattern", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Dose", lang)}</th>
                                      <th className="py-2 px-3 text-secondary text-uppercase fw-semibold" style={{ fontSize: "12px" }}>{getTranslation("Remarks", lang)}</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sudData.substance_details.map((sub, idx) => (
                                      <tr key={idx}>
                                        <td className="py-2 px-3 fw-semibold text-muted">{idx + 1}</td>
                                        <td className="py-2 px-3 fw-semibold text-dark">{getTranslation(sub.substance_name, lang) || "-"}</td>
                                        <td className="py-2 px-3">
                                          <Badge
                                            color={
                                              sub.ever_used === "Yes" || sub.ever_used === "हाँ"
                                                ? "success"
                                                : sub.ever_used === "No" || sub.ever_used === "नहीं"
                                                ? "danger"
                                                : "light"
                                            }
                                            className="border"
                                          >
                                            {sub.ever_used || "-"}
                                          </Badge>
                                        </td>
                                        <td className="py-2 px-3">{sub.duration || "-"}</td>
                                        <td className="py-2 px-3">{sub.current_use || "-"}</td>
                                        <td className="py-2 px-3">{sub.current_use_pattern || "-"}</td>
                                        <td className="py-2 px-3">{sub.usual_dose || "-"}</td>
                                        <td className="py-2 px-3">{sub.remarks || "-"}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Modal Footer Actions */}
              <ModalActionButtons
                onClose={closeSUDmodal}
                onPrint={handlePrint}
                onDownload={handleDownloadPDF}
                isDownloading={pfaDownload}
                downloadText={getTranslation("Download PDF / डाउनलोड करें", lang)}
              />
            </CommonModal>
            {/* View SUD data modal end */}


             {/* Edit SUD individual form modal start */}
             <CommonModal
                isOpen={SUDindiviualEditmodal}
                title={getTranslation("Edit Substance Use Dependency (SUD)/पदार्थ उपयोग निर्भरता (SUD) संपादित करें",lang)}
                toggler={closeSUDmodal}
                maxWidth="1200px"
            >
        {SUDselectedUser && (
          <div className="px-3 pt-3">
            <PatientCommonInfo selectedUser={SUDselectedUser} />
          </div>
        )}
                <form noValidate onSubmit={(e) => {
                    e.preventDefault();
                    handleEditIndividualSUD();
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
                                            selected={safeDate(SUDselectedUser?.date_of_assessment)}
                                            onChange={(date) =>
                                                setSUDselectedUser((prev) => ({
                                                    ...prev,
                                                    date_of_assessment: date,
                                                }))
                                            }
                                        />
                                    </div>
                                </Col>
                            </FormGroup>

                        </div>


                        <div className="col-md-12">
                            <Table className="table table-bordered sud-sticky-table">
                                <thead>
                                    <tr>
                                    <th>{getTranslation("Serial No/सीरीयल नम्बर",lang)}</th>
                                    <th>{getTranslation("Substance/मादक पदार्थ",lang)}</th>
                                    <th>{getTranslation("Ever Used/उपयोग किया",lang)}</th>
                                    <th>{getTranslation("Duration/अवधि",lang)}</th>
                                    <th>{getTranslation("Current Use/वर्तमान उपयोग",lang)}</th>
                                    <th>{getTranslation("Current Use Pattern/यूज़ पैटर्न",lang)}</th>
                                    <th>{getTranslation("Usual Dose/मात्रा",lang)}</th>
                                    <th>{getTranslation("Remarks/टिप्पणियाँ",lang)}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SUDselectedUser?.substance_details?.map((item, index) => (
                                        <tr key={index}>
                                            <td>{index + 1}</td>
                                            <td>{getTranslation(item.substance_name,lang)}</td>
                                            <td width="10%">
                                                <select
                                                    className="form-control"
                                                    value={item.ever_used || ""}
                                                    onChange={(e) => handleEditSubstances(index, "ever_used", e.target.value)}
                                                >
                                                     <option value="">{getTranslation("Select/चुनना",lang)}</option>
                                                <option value="Yes">{getTranslation("Yes/हाँ",lang)}</option>
                                                <option value="No">{getTranslation("No/नहीं",lang)}</option>
                                                </select>
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.duration || ""}
                                                    onChange={(e) => handleEditSubstances(index, "duration", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.current_use || ""}
                                                    onChange={(e) => handleEditSubstances(index, "current_use", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.current_use_pattern || ""}
                                                    onChange={(e) => handleEditSubstances(index, "current_use_pattern", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.usual_dose || ""}
                                                    onChange={(e) => handleEditSubstances(index, "usual_dose", e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={item.remarks || ""}
                                                    onChange={(e) => handleEditSubstances(index, "remarks", e.target.value)}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                            <div className="col-md-12 mt-4 mb-3">
                                <div className="d-flex align-items-center gap-2 p-2 rounded border bg-light">
                                    <Input
                                        id="sud_consent_edit"
                                        type="checkbox"
                                        className="m-0"
                                        style={{ cursor: "pointer", width: "16px", height: "16px" }}
                                        checked={SUDselectedUser?.consent === "Yes"}
                                        onChange={(e) =>
                                            setSUDselectedUser({
                                                ...SUDselectedUser,
                                                consent: e.target.checked ? "Yes" : "No",
                                            })
                                        }
                                    />
                                    <Label className="text-dark fw-semibold mb-0" for="sud_consent_edit" style={{ cursor: "pointer", fontSize: "13px" }}>
                                        {getTranslation(consent,lang)}
                                    </Label>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <div className="d-flex align-items-center gap-3 pt-3 mt-3 mb-4 border-top flex-wrap">
                                <Button color="primary" type="submit" disabled={isLoading}>
                                    {isLoading ? (
                                        <span
                                            className="spinner-border spinner-border-sm"
                                            role="status"
                                            aria-hidden="true"
                                        ></span>
                                    ) : (
                                        getTranslation("Update Substance Use Dependency (SUD) Data/पदार्थ उपयोग निर्भरता (SUD) डेटा अपडेट करें",lang)
                                    )}
                                </Button>
                            </div>

                        </div>
                    </div>
                </form>
            </CommonModal>
            {/* Edit SUD individual form modal end */}

            {/* View user details modal */}
            <UserDetailsModal
                isOpen={viewUserDetailsModal}
                userId={selectedViewUserId}
                toggler={() => setViewUserDetailsModal(false)}
            />

        </Fragment>
    )
}
export default SUD;