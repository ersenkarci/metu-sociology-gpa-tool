const STORAGE_KEY = "metu-sociology-gpa-tool-v1";

const semesterList = document.getElementById("semesterList");
const gpaValue = document.getElementById("gpaValue");
const creditValue = document.getElementById("creditValue");
const pointValue = document.getElementById("pointValue");
const toast = document.getElementById("toast");
const startupNotice = document.getElementById("startupNotice");
const courseTemplate = document.getElementById("courseRowTemplate");
const saveBadge = document.getElementById("saveBadge");

let saveTimer = null;
let calculateTimer = null;

function showToast(message, type = "normal") {
    toast.textContent = message;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");

    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}

function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0";
    return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

function getSemesterCards() {
    return [...document.querySelectorAll(".semester-card")];
}

function serializeState() {
    return getSemesterCards().map((card) => ({
        semester: card.dataset.semester,
        open: card.open,
        courses: [...card.querySelectorAll(".course-row")].map((row) => ({
            name: row.querySelector(".course-name").value,
            credit: row.querySelector(".course-credit").value,
            grade: row.querySelector(".course-grade").value,
        })),
    }));
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState()));
        saveBadge.textContent = "Saved on this device";
    } catch {
        saveBadge.textContent = "Could not save locally";
    }
}

function scheduleSave() {
    saveBadge.textContent = "Saving…";
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveState, 350);
}

function createCourseRow(course = {}) {
    const fragment = courseTemplate.content.cloneNode(true);
    const row = fragment.querySelector(".course-row");

    row.querySelector(".course-name").value = course.name ?? "New Course";
    row.querySelector(".course-credit").value = course.credit ?? "0";
    row.querySelector(".course-grade").value = course.grade ?? "";

    attachRowEvents(row);
    return row;
}

function restoreState() {
    let state = null;

    try {
        state = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
        state = null;
    }

    if (!Array.isArray(state)) return;

    const cardsByName = new Map(
        getSemesterCards().map((card) => [card.dataset.semester, card])
    );

    state.forEach((semester) => {
        const card = cardsByName.get(semester.semester);
        if (!card || !Array.isArray(semester.courses)) return;

        card.open = Boolean(semester.open);
        const rowsContainer = card.querySelector("[data-course-rows]");
        rowsContainer.innerHTML = "";

        semester.courses.forEach((course) => {
            rowsContainer.appendChild(createCourseRow(course));
        });
    });
}

function collectCourses() {
    return [...document.querySelectorAll(".course-row")].map((row) => ({
        name: row.querySelector(".course-name").value.trim(),
        credit: row.querySelector(".course-credit").value,
        grade: row.querySelector(".course-grade").value,
    }));
}


function calculateLocally(courses) {
    const gradePoints = {
        AA: 4.0,
        BA: 3.5,
        BB: 3.0,
        CB: 2.5,
        CC: 2.0,
        DC: 1.5,
        DD: 1.0,
        FD: 0.5,
        FF: 0.0,
    };

    let totalPoints = 0;
    let totalCredits = 0;

    for (const course of courses) {
        const grade = String(course.grade || "").trim().toUpperCase();
        if (grade === "" || grade === "W") continue;

        const credit = Number(String(course.credit ?? "0").replace(",", "."));
        const courseName = String(course.name || "").trim() || "Unnamed course";

        if (!Number.isFinite(credit)) {
            throw new Error(`Credit value is invalid for ${courseName}.`);
        }
        if (credit < 0) {
            throw new Error("Credit cannot be negative.");
        }
        if (!(grade in gradePoints)) {
            throw new Error(`Unknown grade: ${grade}`);
        }

        totalPoints += credit * gradePoints[grade];
        totalCredits += credit;
    }

    return {
        gpa: totalCredits === 0 ? null : totalPoints / totalCredits,
        counted_credits: totalCredits,
        total_points: totalPoints,
    };
}

async function calculate({ showSuccess = false } = {}) {
    const courses = collectCourses();

    try {
        const response = await fetch("/api/calculate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ courses }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Calculation failed.");
        }

        gpaValue.textContent =
            result.gpa === null ? "—" : Number(result.gpa).toFixed(2);
        creditValue.textContent = formatNumber(result.counted_credits);
        pointValue.textContent = Number(result.total_points).toFixed(2);

        updateSemesterProgress();
        scheduleSave();

        if (showSuccess) {
            showToast("GPA calculated.");
            document.querySelector(".stats").scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }
    } catch (error) {
        try {
            const result = calculateLocally(courses);

            gpaValue.textContent =
                result.gpa === null ? "—" : Number(result.gpa).toFixed(2);
            creditValue.textContent = formatNumber(result.counted_credits);
            pointValue.textContent = Number(result.total_points).toFixed(2);

            updateSemesterProgress();
            scheduleSave();

            if (showSuccess) {
                showToast("GPA calculated on this device.");
                document.querySelector(".stats").scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
            }
        } catch (localError) {
            showToast(localError.message || error.message || "Something went wrong.", "error");
        }
    }
}

function scheduleCalculate() {
    window.clearTimeout(calculateTimer);
    calculateTimer = window.setTimeout(() => calculate(), 280);
}

function updateSemesterProgress() {
    getSemesterCards().forEach((card) => {
        const rows = [...card.querySelectorAll(".course-row")];
        const gradedCount = rows.filter((row) => {
            const grade = row.querySelector(".course-grade").value;
            return grade && grade !== "W";
        }).length;

        const progress = card.querySelector("[data-progress]");
        progress.textContent = `${gradedCount} graded`;
    });
}

function attachRowEvents(row) {
    row.querySelectorAll("input, select").forEach((control) => {
        control.addEventListener("input", () => {
            scheduleSave();
            scheduleCalculate();
        });

        control.addEventListener("change", () => {
            scheduleSave();
            scheduleCalculate();
        });
    });

    row.querySelector(".remove-button").addEventListener("click", () => {
        const courseName =
            row.querySelector(".course-name").value.trim() || "this course";

        row.remove();
        scheduleSave();
        calculate();
        showToast(`${courseName} removed.`);
    });
}

function attachInitialEvents() {
    document.querySelectorAll(".course-row").forEach(attachRowEvents);

    document.querySelectorAll("[data-add-course]").forEach((button) => {
        button.addEventListener("click", () => {
            const card = button.closest(".semester-card");
            const rowsContainer = card.querySelector("[data-course-rows]");
            const row = createCourseRow();

            rowsContainer.appendChild(row);
            card.open = true;
            row.querySelector(".course-name").focus();

            scheduleSave();
            updateSemesterProgress();
        });
    });

    getSemesterCards().forEach((card) => {
        card.addEventListener("toggle", scheduleSave);
    });

    ["calculateTop", "calculateBottom"].forEach((id) => {
        document.getElementById(id).addEventListener("click", () => {
            calculate({ showSuccess: true });
        });
    });

    ["resetGradesTop", "resetGradesBottom"].forEach((id) => {
        document.getElementById(id).addEventListener("click", resetGrades);
    });

    document.getElementById("closeNotice").addEventListener("click", () => {
        startupNotice.close();
    });
}

function resetGrades() {
    document.querySelectorAll(".course-grade").forEach((select) => {
        select.value = "";
    });

    calculate();
    saveState();
    showToast("All grades were reset.");
}

function showStartupNotice() {
    if (typeof startupNotice.showModal === "function") {
        startupNotice.showModal();
    }
}

function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("/service-worker.js").catch(() => {
                // The calculator still works without offline caching.
            });
        });
    }
}

restoreState();
attachInitialEvents();
updateSemesterProgress();
calculate();
showStartupNotice();
registerServiceWorker();
