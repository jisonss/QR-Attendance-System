

    let students = [];

    let attendanceRecords = [];

    let excusedStudents = {};

    let attendanceTitle = "";

    let attendanceDate = "";

    let startTime = "";

    let lateTime = "";

    let scanner = null;
    let scannerStarting = false;
    let lastUnknownScanId = "";
    let lastUnknownScanTime = 0;

// ==========================================
// SAVE ATTENDANCE DATA
// ==========================================

const STORAGE_KEY = "qrAttendanceData";
let restoredStep = "setup";

function getCurrentStep() {
    if (!document.getElementById("finishedSection").classList.contains("hidden")) return "finished";
    if (!document.getElementById("scannerSection").classList.contains("hidden")) return "scanner";
    if (!document.getElementById("excusedSection").classList.contains("hidden")) return "excused";
    return "setup";
}

function saveData() {
    try {
        const data = {
            students,
            attendanceRecords,
            excusedStudents,
            attendanceTitle,
            attendanceDate,
            startTime,
            lateTime,
            currentStep: getCurrentStep()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error("Could not save attendance data:", error);
        alert("Your device could not save the latest attendance data. Please export your records when possible.");
    }
}

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return false;

    try {
        const data = JSON.parse(saved);
        students = data.students || [];
        attendanceRecords = data.attendanceRecords || [];
        excusedStudents = data.excusedStudents || {};
        attendanceTitle = data.attendanceTitle || "";
        attendanceDate = data.attendanceDate || "";
        startTime = data.startTime || "";
        lateTime = data.lateTime || "";
        restoredStep = data.currentStep || "setup";
        return true;
    } catch (error) {
        console.error("Could not load saved data:", error);
        return false;
    }
}

    // ==========================================
    // SET TODAY'S DATE
    // ==========================================
    

    const today = new Date();

    const yyyy = today.getFullYear();

    const mm = String(today.getMonth() + 1).padStart(2, "0");

    const dd = String(today.getDate()).padStart(2, "0");

    document.getElementById("attendanceDate").value =
        `${yyyy}-${mm}-${dd}`;


    // ==========================================
    // LOAD STUDENTS FROM EXCEL
    // ==========================================

    function loadStudentsAndContinue() {

        attendanceTitle =
            document.getElementById("attendanceTitle").value.trim();

        attendanceDate =
            document.getElementById("attendanceDate").value;

        startTime =
            document.getElementById("startTime").value;

        lateTime =
            document.getElementById("lateTime").value;

        const file =
            document.getElementById("studentFile").files[0];


        if (!attendanceTitle) {

            alert("Please enter the attendance title.");

            return;
        }


        if (!attendanceDate) {

            alert("Please select the date.");

            return;
        }


        if (!lateTime) {

            alert("Please set the late time.");

            return;
        }


        if (!file) {

            alert("Please upload the student Excel file.");

            return;
        }


        const reader = new FileReader();


        reader.onload = function(e) {

            try {

                const data =
                    new Uint8Array(e.target.result);

                const workbook =
                    XLSX.read(data, { type: "array" });

                const firstSheet =
                    workbook.Sheets[workbook.SheetNames[0]];

                const rows =
                    XLSX.utils.sheet_to_json(firstSheet);


                students = rows.map(row => {

                    return {

                        id: String(
                            row["Student ID"] ??
                            row["student_id"] ??
                            row["ID"] ??
                            row["id"] ??
                            ""
                        ).trim(),

                        name: String(
                            row["Student Name"] ??
                            row["Name"] ??
                            row["name"] ??
                            ""
                        ).trim()

                    };

                }).filter(student => {

                    return student.id && student.name;

                });


                if (students.length === 0) {

                    alert(
                        "No students found. Make sure your Excel file has columns named 'Student ID' and 'Student Name'."
                    );

                    return;
                }


                document.getElementById(
                    "setupSection"
                ).classList.add("hidden");


                document.getElementById(
                    "excusedSection"
                ).classList.remove("hidden");

                saveData();

            }

            catch(error) {

                console.error(error);

                alert(
                    "Could not read the Excel file."
                );

            }

        };


        reader.readAsArrayBuffer(file);

    }


    // ==========================================
    // ADD EXCUSED STUDENT
    // ==========================================

    function addExcusedStudent() {

        const id =
            document
                .getElementById("excusedStudentId")
                .value
                .trim();


        const reason =
            document
                .getElementById("excusedReason")
                .value
                .trim();


        if (!id) {

            alert("Please enter a Student ID.");

            return;
        }


        const student =
            students.find(s => s.id === id);


        if (!student) {

            alert(
                "Student ID was not found in the student list."
            );

            return;
        }


        excusedStudents[id] = {

            name: student.name,

            reason: reason

        };


        document.getElementById(
            "excusedStudentId"
        ).value = "";


        document.getElementById(
            "excusedReason"
        ).value = "";


        displayExcusedStudents();
        saveData();

    }


    // ==========================================
    // DISPLAY EXCUSED STUDENTS
    // ==========================================

    function displayExcusedStudents() {

        const container =
            document.getElementById("excusedList");


        container.innerHTML = "";


        Object.keys(excusedStudents).forEach(id => {

            const student =
                excusedStudents[id];


            const div =
                document.createElement("div");


            div.className =
                "excused-item";


            div.innerHTML = `
                <strong>${escapeHtml(student.name)}</strong>
                (${escapeHtml(id)})
                ${
                    student.reason
                    ? " - " + escapeHtml(student.reason)
                    : ""
                }
            `;


            container.appendChild(div);

        });


        updateStats();

    }


    // ==========================================
    // START ATTENDANCE
    // ==========================================

    async function startAttendance() {

        // Prevent accidentally creating more than one camera scanner.
        if (scanner || scannerStarting) {
            return;
        }

        scannerStarting = true;

        document.getElementById(
            "displayTitle"
        ).textContent = attendanceTitle;


        document.getElementById(
            "displayDate"
        ).textContent = attendanceDate;


        document.getElementById(
            "displayLateTime"
        ).textContent = formatTime(lateTime);


        document.getElementById(
            "excusedSection"
        ).classList.add("hidden");


        document.getElementById(
            "scannerSection"
        ).classList.remove("hidden");


        try {

            scanner = new Html5Qrcode("reader");

            await scanner.start(

                {
                    facingMode: "environment"
                },

                {
                    fps: 10,

                    qrbox: {
                        width: 250,
                        height: 250
                    }

                },

                onScanSuccess,

                onScanError

            );

            saveData();

        }

        catch(error) {

            console.error("Camera start failed:", error);

            // Release the scanner instance if startup did not complete.
            if (scanner) {
                try {
                    await scanner.clear();
                } catch (clearError) {
                    console.warn("Scanner cleanup failed:", clearError);
                }
            }

            scanner = null;

            alert(
                "Unable to start the camera. Please allow camera permission."
            );

        } finally {
            scannerStarting = false;
        }

    }


    // ==========================================
    // QR SCAN SUCCESS
    // ==========================================

    function onScanSuccess(decodedText) {

        const studentId =
            String(decodedText).trim();


        const student =
            students.find(
                s => s.id === studentId
            );


        // Student does not exist

        if (!student) {

            // A QR code can be decoded repeatedly while it stays in view.
            // Limit repeated messages for the same unknown code.
            const nowMs = Date.now();

            if (
                studentId === lastUnknownScanId &&
                nowMs - lastUnknownScanTime < 3000
            ) {
                return;
            }

            lastUnknownScanId = studentId;
            lastUnknownScanTime = nowMs;

            showScanMessage(
                "UNKNOWN STUDENT",
                studentId,
                "Not found",
                "ERROR"
            );

            return;

        }


        // Already scanned

        const alreadyScanned =
            attendanceRecords.find(
                record =>
                    record.studentId === studentId
            );


        if (alreadyScanned) {

            // Ignore repeated decodes of a student already recorded.
            return;

        }


        // Get current time

        const now =
            new Date();


        const currentTime =
            now.toTimeString().slice(0,5);


        // Determine status

        let status;


        if (currentTime <= lateTime) {

            status = "Present";

        }

        else {

            status = "Late";

        }


        // Create record

        const record = {

            studentId: student.id,

            name: student.name,

            time: currentTime,

            status: status,

            remarks: ""

        };


        attendanceRecords.push(record);


        // Display result

        showScanMessage(

            student.name,

            student.id,

            currentTime,

            status.toUpperCase()

        );


        updateAttendanceTable();

        updateStats();
        saveData();

    }


    // ==========================================
    // QR SCAN ERROR
    // ==========================================

    function onScanError(errorMessage) {

        // Ignore continuous camera scan errors.
        // They happen normally while looking for a QR code.

    }


    // ==========================================
    // SHOW SCAN RESULT
    // ==========================================

    function showScanMessage(
        name,
        id,
        time,
        status
    ) {

        const result =
            document.getElementById("scanResult");


        result.classList.remove("hidden");


        document.getElementById(
            "scannedName"
        ).textContent = name;


        document.getElementById(
            "scannedId"
        ).textContent = id;


        document.getElementById(
            "scannedTime"
        ).textContent = time;


        document.getElementById(
            "scannedStatus"
        ).textContent = status;


        // Do not auto-scroll on every camera decode.
        // Repeated scrolling can make the interface sluggish over time.

    }


    // ==========================================
    // UPDATE TABLE
    // ==========================================

    function updateAttendanceTable() {

        const table =
            document.getElementById(
                "attendanceTable"
            );


        table.innerHTML = "";


        attendanceRecords.forEach(record => {

            const row =
                document.createElement("tr");


            let statusClass =
                record.status.toLowerCase();


            row.innerHTML = `

                <td>
                    ${escapeHtml(record.studentId)}
                </td>

                <td>
                    ${escapeHtml(record.name)}
                </td>

                <td>
                    ${escapeHtml(record.time)}
                </td>

                <td class="${statusClass}">
                    ${escapeHtml(record.status)}
                </td>

            `;


            table.appendChild(row);

        });

    }


    // ==========================================
    // UPDATE STATISTICS
    // ==========================================

    function updateStats() {

        const present =
            attendanceRecords.filter(
                r => r.status === "Present"
            ).length;


        const late =
            attendanceRecords.filter(
                r => r.status === "Late"
            ).length;


        document.getElementById(
            "scannedCount"
        ).textContent =
            attendanceRecords.length;


        document.getElementById(
            "presentCount"
        ).textContent =
            present;


        document.getElementById(
            "lateCount"
        ).textContent =
            late;


        document.getElementById(
            "excusedCount"
        ).textContent =
            Object.keys(excusedStudents).length;

    }


// ==========================================
// END ATTENDANCE
// ==========================================

async function endAttendance() {

    const confirmEnd =
        confirm(
            "Are you sure you want to end attendance? Students who did not scan will be marked Absent."
        );

    if (!confirmEnd) {
        return;
    }

    // Stop scanner
    if (scanner) {

        try {
            await scanner.stop();
        } catch(error) {
            console.warn("Camera stop warning:", error);
        }

        try {
            await scanner.clear();
        } catch(error) {
            console.warn("Camera cleanup warning:", error);
        }

        scanner = null;
    }

    // Create final attendance
    const finalRecords = [];

    students.forEach(student => {

        const scanned =
            attendanceRecords.find(
                record =>
                    record.studentId === student.id
            );

        // Student scanned
        if (scanned) {

            finalRecords.push({

                "Attendance Title":
                    attendanceTitle,

                "Student ID":
                    student.id,

                "Student Name":
                    student.name,

                "Date":
                    attendanceDate,

                "Time In":
                    scanned.time,

                "Status":
                    scanned.status,

                "Remarks":
                    ""

            });

            return;
        }

        // Student is excused
        if (excusedStudents[student.id]) {

            finalRecords.push({

                "Attendance Title":
                    attendanceTitle,

                "Student ID":
                    student.id,

                "Student Name":
                    student.name,

                "Date":
                    attendanceDate,

                "Time In":
                    "",

                "Status":
                    "Excused",

                "Remarks":
                    excusedStudents[student.id].reason

            });

            return;
        }

        // Student did not scan
        finalRecords.push({

            "Attendance Title":
                attendanceTitle,

            "Student ID":
                student.id,

            "Student Name":
                student.name,

            "Date":
                attendanceDate,

            "Time In":
                "",

            "Status":
                "Absent",

            "Remarks":
                ""

        });

    });


    // ==========================================
    // EXPORT TEST
    // ==========================================


    await exportToExcel(finalRecords);

    // ==========================================
    // SHOW FINISHED SECTION
    // ==========================================

    document.getElementById(
        "scannerSection"
    ).classList.add("hidden");

    document.getElementById(
        "finishedSection"
    ).classList.remove("hidden");

    saveData();

}



    // ==========================================
    // EXPORT EXCEL
    // ==========================================

// ==========================================
// EXPORT EXCEL
// ==========================================

async function exportToExcel(finalRecords) {


    try {

        // Create Excel worksheet
        const worksheet =
            XLSX.utils.json_to_sheet(
                finalRecords
            );


        // Create workbook
        const workbook =
            XLSX.utils.book_new();


        // Add worksheet
        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Attendance"
        );




        // Create Excel Base64
        const excelBase64 =
            XLSX.write(
                workbook,
                {
                    bookType: "xlsx",
                    type: "base64"
                }
            );



        const fileName =
            `Attendance_${attendanceTitle || "Record"}_${attendanceDate}.xlsx`;


        // ==========================================
        // ANDROID
        // ==========================================

        if (
            window.Capacitor &&
            window.Capacitor.isNativePlatform()
        ) {



            const Filesystem =
                Capacitor.Plugins.Filesystem;


            if (!Filesystem) {

                alert(
                    "Filesystem plugin was NOT found."
                );

                return;
            }


            const result =
                await Filesystem.writeFile({

                    path:
                        `Download/${fileName}`,

                    data:
                        excelBase64,

                    directory:
                        "EXTERNAL_STORAGE",

                    recursive:
                        true

                });


            console.log(
                "File saved:",
                result
            );


        }


        // ==========================================
        // NORMAL BROWSER
        // ==========================================

        else {

            alert(
                "Android not detected. Browser export."
            );


            XLSX.writeFile(
                workbook,
                fileName
            );


            alert(
                "Browser download started."
            );

        }

    }

    catch (error) {

        console.error(
            "Export failed:",
            error
        );


        alert(
            "EXPORT ERROR:\n\n" +
            error.message
        );

    }

}


    // ==========================================
    // FORMAT TIME
    // ==========================================

    function formatTime(time) {

        if (!time) {

            return "";

        }


        const [hour, minute] =
            time.split(":");


        const date =
            new Date();


        date.setHours(
            Number(hour)
        );


        date.setMinutes(
            Number(minute)
        );


        return date.toLocaleTimeString(
            [],
            {
                hour: "numeric",
                minute: "2-digit"
            }
        );

    }


    // ==========================================
    // HTML ESCAPE
    // ==========================================

    function escapeHtml(value) {

        return String(value)

            .replace(/&/g, "&amp;")

            .replace(/</g, "&lt;")

            .replace(/>/g, "&gt;")

            .replace(/"/g, "&quot;")

            .replace(/'/g, "&#039;");

    }



// ==========================================
// RESTORE SAVED SESSION ON APP OPEN
// ==========================================

function restoreSavedSession() {
    if (!loadData()) return;

    document.getElementById("attendanceTitle").value = attendanceTitle;
    document.getElementById("attendanceDate").value = attendanceDate || document.getElementById("attendanceDate").value;
    document.getElementById("startTime").value = startTime;
    document.getElementById("lateTime").value = lateTime;

    if (!students.length) return;

    if (restoredStep === "excused") {
        document.getElementById("setupSection").classList.add("hidden");
        document.getElementById("excusedSection").classList.remove("hidden");
        displayExcusedStudents();
    } else if (restoredStep === "scanner") {
        document.getElementById("setupSection").classList.add("hidden");
        document.getElementById("excusedSection").classList.add("hidden");
        document.getElementById("scannerSection").classList.remove("hidden");
        document.getElementById("displayTitle").textContent = attendanceTitle;
        document.getElementById("displayDate").textContent = attendanceDate;
        document.getElementById("displayLateTime").textContent = formatTime(lateTime);
        updateAttendanceTable();
        updateStats();
        const resumeButton = document.getElementById("resumeScannerButton");
        if (resumeButton) resumeButton.classList.remove("hidden");
        const resumeNotice = document.getElementById("resumeNotice");
        if (resumeNotice) resumeNotice.classList.remove("hidden");
    } else if (restoredStep === "finished") {
        document.getElementById("setupSection").classList.add("hidden");
        document.getElementById("finishedSection").classList.remove("hidden");
    }
}

function resumeScanner() {
    const resumeButton = document.getElementById("resumeScannerButton");
    const resumeNotice = document.getElementById("resumeNotice");
    if (resumeButton) resumeButton.classList.add("hidden");
    if (resumeNotice) resumeNotice.classList.add("hidden");
    startAttendance();
}

restoreSavedSession();


function startNewAttendance() {
    const confirmed = confirm("Start a new attendance session? The saved session on this device will be cleared.");
    if (!confirmed) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
}
