const grades = [
  { year: 1, grade: 50, weight: 0},
  { year: 2, grade: 60, weight: 20},
  { year: 3, grade: 68.45, weight: 40},
  { year: 4, grade: null, weight: 40}
];

import { modules } from "./modules.js";

const elements = {
    gradeContainer: document.querySelector("#grade-table-container"),
    courseContainer: document.querySelector("#course-grade-container"),
    yearContainer: document.querySelector("#year-grade-container"),
    year4CoursePlotContainer: document.querySelector("#year4-course-plot-container"),
    timetableContainer: document.querySelector("#timetable"),
    moduleContainer: document.querySelector("#module-container"),
    slidersContainer: document.querySelector("#year4-sliders"),
    targetsContainer: document.querySelector("#y4-targets-container"),
    deadlinesContainer: document.querySelector("#approaching-deadlines-container")
};

function updateProgressStats() {
    
    grades[3].grade = getYear4Total().toFixed(2);
    const year4 = grades[3].grade
    const total = grades.reduce(
        (sum, y) => sum + (y.grade * y.weight/100),
        0
    );
    elements.gradeContainer.innerHTML = `
        <table>
            <tr>
                ${grades.map(y => `<th>Year ${y.year}</th>`).join("")}
            </tr>
            <tr>
                ${grades.map(y => `<td>Grade: ${y.grade}%</td>`).join("")}
            </tr>
            <tr>
                ${grades.map(y => `<td>Weight: ${y.weight}%</td>`).join("")}
            </tr>
            <tr>
                ${grades.map(y => `<td>Contribution: ${(y.grade * y.weight/100).toFixed(1)}%</td>`).join("")}
            </tr>
        </table>
        <div class="progress wrapper">
            <span>Course Total:${total.toFixed(1)}%</span>
            <progress value="${total}" max="100" class="course-progress"></progress>
        </div>
        <div>
            <span>Year Total:${year4}%</span>
            <progress value="${year4}" max="100" class="course-progress"></progress>
        
        </div>
    `;
}

function getLecturesForDay(day) {
    return modules.flatMap(module =>
        module.lectureDays
            .filter(l => l.day === day)
            .map(l => ({
                module: module.name,
                start: l.start,
                end: l.end
            }))
    )
    .sort((a, b) => a.start.localeCompare(b.start));
    
}

function generateTimetable() {

    elements.timetableContainer.innerHTML = `
        <table class="uni-timetable">
            <tr>
                ${weekdays.map(day => `<th>${day}</th>`).join("")}
            </tr>
            <tr>
                ${weekdays.map(day => `
                    <td class="uni-timetable">
                        ${
                        getLecturesForDay(day)
                        .map(l => `${l.module}<br>${l.start}-${l.end}`)
                        .join("<hr>")
                        }
                    </td>
                `).join("")}
            </tr>
        </table>
    `;
}

function renderYear4Sliders() {
    elements.slidersContainer.innerHTML = modules.map((mod, mIndex) => `
        <div class="card">
            <h3>${mod.name}</h3>
            
            <div class="slider-group">
                ${mod.components
                    .map((c, cIndex) => ({ c, cIndex }))
                    .filter(({ c }) => !c.completed)
                    .map(({ c, cIndex }) => `
                    <div class="slider-row">
                        <label>
                            ${c.name}: 
                            <span id="m${mIndex}-c${cIndex}">${c.value}</span>%
                        </label>

                        <input 
                            type="range"
                            min="0"
                            max="100"
                            value="${c.value}"
                            data-m="${mIndex}"
                            data-c="${cIndex}"
                            class="year4-slider"
                        />
                    </div>
                `).join("")}
            </div>
        </div>
    `).join("");
}

function getModuleGrade(module, actualOnly = false) {
    return module.components.reduce((sum, c) => {
        if (actualOnly && !c.completed) return sum;

        const mark = c.completed
            ? (c.achieved ?? 0)
            : c.value;

        return sum + mark * c.weight / 100;
    }, 0);
}

function getYear4Total() {

    return modules.reduce((yearTotal, mod) => {

        const moduleScore = getModuleGrade(mod);
        const weightedModule = moduleScore * (mod.weight );
        
        return yearTotal + weightedModule;

    }, 0);
}

function generateModuleDescription() {
    elements.moduleContainer.innerHTML = 
    modules.map((module, mIndex) => {
        const actualGrade = getModuleGrade(module, true);
        const completedWeight = module.components.reduce( (sum, c) => sum + (c.completed ? c.weight : 0), 0);

        const rows = module.components.map((component, cIndex) => {
        
            const dueDate = new Date(component.due);
            const daysRemaining = ((dueDate - new Date()) / (1000 * 60 * 60 * 24)) + 1;
            const dueClass = daysRemaining < 5 ? "urgent" : daysRemaining < 14 ? "close" : "safe";
            return `
                <tr>
                    <td style="width: 35%;">
                    <label>
                        <input
                            type="checkbox"
                            class="assignment-complete"
                            data-module="${mIndex}"
                            data-component="${cIndex}"
                            ${component.completed ? "checked" : ""}
                        >${component.name}</label>
                        </td>
                    <td style="width: 5%;">
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value="${component.achieved ?? ""}"
                            class="achieved"
                            data-module="${mIndex}"
                            data-component="${cIndex}"
                        />
                    </td>
                    <td style="width: 5%; text-align: center">${component.weight}%</td>
                    <td style="width: 50%; text-align: right;">Due:
                        <input
                            type="date"
                            value="${component.due}"
                            class="due-date"
                            data-module="${mIndex}"
                            data-component="${cIndex}"
                        />
                        <br><span class="${dueClass}">${daysRemaining.toFixed(0)} Days Left</span>
                    </td>
                </tr>
            `;
        }).join("");

        return `
            <div class="card module-description">
                <h3>${module.name}</h3>
                <h4>${module.lecturer}</h4>
                
                <p> Current Grade: ${actualGrade.toFixed(1)}% </p>
                <p> Completed: ${completedWeight}% </p>
                <p>Days: ${module.lectureDays[0].day}, ${module.lectureDays[1].day}</p>
                
                <h3 style="text-align: left">Assignments:</h3>
                <table class="module-assignment-table">
                    ${rows}
                </table>
            </div>
        `;
    }).join("");
}

function getYear4ScenarioGrade(remainingMark) {

    return modules.reduce((yearTotal, mod) => {
        const moduleScore = mod.components.reduce((sum, c) => {
            const mark =
                c.completed
                    ? c.achieved
                    : remainingMark;

            return sum + (mark * c.weight/100);

        }, 0);
        return yearTotal + moduleScore * (mod.weight);

    }, 0);

}

function getCourseScenarioGrade(mark) {

    const year4 = getYear4ScenarioGrade(mark);

    return (
        grades[1].grade * grades[1].weight/100 +
        grades[2].grade * grades[2].weight/100 +
        year4 * grades[3].weight/100
    );

}

function getRequiredYear4Mark(target) {

    // Existing contribution from Year 2 and Year 3
    const y2Tot = grades[1].grade*grades[1].weight / 100
    const y3Tot = grades[2].grade*grades[2].weight / 100
    const previousTotal = y2Tot + y3Tot

    let completedContribution = 0;
    let remainingWeight = 0;

    modules.forEach(mod => {
        mod.components.forEach(c => {
            // Include the module's weighting and assignment weighting
            const overallWeight = (mod.weight * c.weight / 100) * (grades[3].weight / 100);

            if (c.completed) {
                completedContribution += (c.achieved ?? 0) * overallWeight;
            } else {
                remainingWeight += overallWeight;
            }
        });

    });

    // Total contribution already secured
    const currentTotal = previousTotal + completedContribution;

    // No outstanding assignments
    if (remainingWeight === 0) {return "Not achievable";}

    // Average required across outstanding assignments
    const required = (target - currentTotal) / remainingWeight;

    return required > 100
        ? `${required.toFixed(2)}% (not achievable)`
        : `${required.toFixed(2)}%`;
}

function generateY4Targets() {
    
    const worst = getCourseScenarioGrade(40);
    const best = getCourseScenarioGrade(100);

    const y2Tot = grades[1].grade*grades[1].weight / 100
    const y3Tot = grades[2].grade*grades[2].weight / 100
    const total = y2Tot + y3Tot

    elements.targetsContainer.innerHTML = `
        <table class="targets-table" style="color: black">
            <tr>
                <td style="font-weight: 700; border-bottom: 1px solid;">Current:</td>
                <td style="text-align: right; border-bottom: 1px solid;">${total.toFixed(2)}%</td>
            </tr>
            <tr>
                <td style="font-weight: 700; border-bottom: 1px solid;">Best Case:</td>
                <td style="text-align: right; border-bottom: 1px solid;">${best.toFixed(2)}%</td>
            </tr>
            <tr>
                <td style="font-weight: 700; border-bottom: 1px solid;">Worst Case:</td>
                <td style="text-align: right; border-bottom: 1px solid;">${worst.toFixed(2)}%</td>
            </tr>
        </table>
        <table class="targets-table">
            
            ${[70, 60, 50, 40] .map(target => `
                <tr>
                    <td>${target}%</td>
                    <td>Requires:</td>
                    <td>${getRequiredYear4Mark(target)}%</td>
                </tr>
            `)
            .join("")}
        </table>
    `;
}

function getYear4AssignmentAverage(remainingMark) {
    let totalMarks = 0;
    let assignmentCount = 0;

    modules.forEach(mod => {
        mod.components.forEach(c => {
            if (!c.completed) {
                totalMarks += remainingMark;
                assignmentCount++;
            }
        });
    });

    return assignmentCount === 0 ? 0 : totalMarks / assignmentCount;
}

function getCurrentSliderScenario() {
    let year4Grade = 0;
    let outstandingMarks = 0;
    let outstandingWeight = 0;

    modules.forEach(mod => {
        mod.components.forEach(c => {

            // Combined module and component weighting
            const weight = mod.weight * (c.weight / 100);

            const mark = c.completed
                ? Number(c.achieved ?? 0)
                : Number(c.value ?? 0);

            // Calculate the weighted Year 4 grade
            year4Grade += mark * (weight / 100);

            // Only outstanding assignments contribute to the X-axis average
            if (!c.completed) {
                outstandingMarks += mark * weight;
                outstandingWeight += weight;
            }
        });
    });

    const average = outstandingWeight === 0
        ? 0
        : outstandingMarks / outstandingWeight;

    // Calculate the overall degree grade
    const courseGrade = grades.reduce((total, year, index) => {
        if (index === 3) {return total + year4Grade * (year.weight / 100);}
        return total + (year.grade ?? 0) * (year.weight / 100);
    }, 0);

    return {average, year4: year4Grade, course: courseGrade};
}

function generateYear4CoursePlot() {

    const points = Array.from({ length: 101 }, (_, mark) => ({
        average: getYear4AssignmentAverage(mark),
        course: getCourseScenarioGrade(mark)
    }));
    const current = getCurrentSliderScenario();
    const hasRemaining = modules.some(mod => mod.components.some(c => !c.completed));

    if (!hasRemaining) {
        const finalGrade = getCourseScenarioGrade(0);

        elements.year4CoursePlotContainer.innerHTML =
            `<p>All assignments completed. Your overall degree grade
            is ${finalGrade.toFixed(2)}%.</p>`;
        return;
    }

    // Graph dimensions
    const width = 700;
    const height = 145;
    const margin = { top: 5, right: 10, bottom: 30, left: 40 };

    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;

    // X-axis: average mark across outstanding assignments
    const xMin = 0;
    const xMax = 100;

    // Y-axis: overall degree grade, rounded to nearest multiple of 5
    const yMin = Math.floor(Math.min(...points.map(p => p.course)) / 5) * 5;
    const yMax = Math.ceil(Math.max(...points.map(p => p.course)) / 5) * 5;

    const safeYMin = yMin === yMax ? yMin - 5 : yMin;
    const safeYMax = yMin === yMax ? yMax + 5 : yMax;

    const scaleX = value => margin.left + ((value - xMin) / (xMax - xMin)) * plotWidth;
    const scaleY = value => margin.top + ((safeYMax - value) / (safeYMax - safeYMin)) * plotHeight;

    const markerX = scaleX(current.average);
    const markerY = scaleY(getCourseScenarioGrade(current.average));

    console.log("scale:",scaleX, scaleY, "markers:", markerX, markerY)

    // Generate graph line
    const linePoints = points.map(p => `${scaleX(p.average)},${scaleY(p.course)}`).join(" ");

    // Generate gridlines and labels
    let grid = "";

    // X-axis ticks every 20%
    for (let value = 0; value <= 100; value += 20) {
        const x = scaleX(value);

        grid += `
            <line
                x1="${x}" y1="${margin.top}"
                x2="${x}" y2="${margin.top + plotHeight}"
                stroke="currentColor"
                opacity="0.1"
            />

            <text
                x="${x}"
                y="${margin.top + plotHeight + 10}"
                text-anchor="middle"
                font-size="8"
            >${value}%</text>
        `;
    }

    // Y-axis ticks fixed at multiples of 5
    for (let value = safeYMin; value <= safeYMax; value += 5) {
        const y = scaleY(value);

        grid += `
            <line
                x1="${margin.left}" y1="${y}"
                x2="${margin.left + plotWidth}" y2="${y}"
                stroke="currentColor"
                opacity="0.1"
            />

            <text
                x="${margin.left - 5}"
                y="${y + 4}"
                text-anchor="end"
                fill="currentColor"
                font-size="8"
            >${value}%</text>
        `;
    }

    // Render graph
    elements.year4CoursePlotContainer.innerHTML = `
        <svg
            viewBox="0 0 ${width} ${height}"
            style="width:100%; height:auto; display:block;"
        >
            ${grid}

            <polyline
                points="${linePoints}"
                stroke="#16bb00"
                stroke-width="1"
            />

            <circle
                cx="${markerX}"
                cy="${markerY}"
                r="2"
                fill="#3b82f6"
                stroke="white"
                stroke-width="2"
            />

            <line
                x1="${markerX - 2}"
                y1="${markerY}"
                x2="${markerX + 2}"
                y2="${markerY}"
                stroke="#000000"
                stroke-width="1"
            />

            <line
                x1="${markerX}"
                y1="${markerY - 2}"
                x2="${markerX}"
                y2="${markerY + 2}"
                stroke="#000000"
                stroke-width="1"
            />

            <text
                x="${margin.left + plotWidth / 2}"
                y="${height - 5}"
                text-anchor="middle"
                font-size="10"
            >Average Outstanding Assignment Mark (%)</text>

            <text
                y="${margin.left - 45}"
                transform="translate(16, ${margin.top + plotHeight / 2}) rotate(-90)"
                text-anchor="middle"
                font-size="10"
            >Overall Degree Grade (%)</text>
        </svg>

        <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            font-size: 0.85em;
            margin-top: 8px;
        ">
            <span style="
                display: inline-block;
                width: 10px;
                height: 10px;
                background: #3b82f6;
                border: 2px solid white;
                border-radius: 50%;
            "></span>

            <span>
                Current prediction:
                <strong>${current.average.toFixed(1)}%</strong>
                average remaining assignment mark →
                <strong>${getCourseScenarioGrade(current.average).toFixed(1)}%</strong>
                overall degree grade
            </span>
        </div>
    `;
}

function renderDeadlineList(deadlines) {
    return deadlines.map(d => `
        <div>
            <strong>${d.component}</strong>:
            ${Math.ceil(d.daysRemaining)} days
        </div>
    `).join("");
}

function generateDeadlines() {

    const thisWeek = [];
    const nextWeek = [];

    const today = new Date();

    // Monday of current week
    const startOfThisWeek = new Date(today);
    startOfThisWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    startOfThisWeek.setHours(0, 0, 0, 0);

    // Sunday of current week
    const endOfThisWeek = new Date(startOfThisWeek);
    endOfThisWeek.setDate(startOfThisWeek.getDate() + 6);
    endOfThisWeek.setHours(23, 59, 59, 999);

    // Monday of next week
    const startOfNextWeek = new Date(endOfThisWeek);
    startOfNextWeek.setDate(endOfThisWeek.getDate() + 1);
    startOfNextWeek.setHours(0, 0, 0, 0);

    // Sunday of next week
    const endOfNextWeek = new Date(startOfNextWeek);
    endOfNextWeek.setDate(startOfNextWeek.getDate() + 6);
    endOfNextWeek.setHours(23, 59, 59, 999);

    for (const module of modules) {
        for (const component of module.components) {

            if (!component.due) continue;

            const dueDate = new Date(component.due);

            const daysRemaining = (dueDate - today) / (1000 * 60 * 60 * 24);

            const deadline = {
                module: module.name,
                component: component.name,
                due: component.due,
                daysRemaining
            };

            if (dueDate >= startOfThisWeek && dueDate <= endOfThisWeek) {
                thisWeek.push(deadline);
            }
            else if (dueDate >= startOfNextWeek && dueDate <= endOfNextWeek) {
                nextWeek.push(deadline);
            }
        }
    }

    thisWeek.sort((a, b) => new Date(a.due) - new Date(b.due));
    nextWeek.sort((a, b) => new Date(a.due) - new Date(b.due));

    elements.deadlinesContainer.innerHTML = `
        <div class="card deadlineWeek">
            <h3>Due This Week</h3>
            ${renderDeadlineList(thisWeek)}
        </div>

        <div class="card deadlineWeek">
            <h3>Due Next Week</h3>
            ${renderDeadlineList(nextWeek)}
        </div>
    `;
}

document.addEventListener("input", async (e) => {
    if (e.target.classList.contains("year4-slider")) {

        const m = Number(e.target.dataset.m);
        const c = Number(e.target.dataset.c);

        const value = Number(e.target.value);

        modules[m].components[c].value = value;

        document.getElementById(`m${m}-c${c}`).textContent = value;

        await refreshGrades();
    }
});

document.addEventListener("change", async e => {

    const m = Number(e.target.dataset.module);
    const c = Number(e.target.dataset.component);

    if(e.target.classList.contains("assignment-complete")) {
        modules[m].components[c].completed = e.target.checked;
    }

    if(e.target.classList.contains("achieved")) {
        modules[m].components[c].achieved = Number(e.target.value);
    }

    if (e.target.classList.contains("due-date")) {
        modules[m].components[c].due = e.target.value;
    }

    generateDeadlines();
    await refreshGrades();
    generateModuleDescription();
    renderYear4Sliders();
});

async function saveUniData() {

    const savedData = await loadDashboardData() || {};

    savedData.uniData = {
        modules
    };

    const success = await saveDashboardData(savedData);

    if (!success) {
        console.error("Failed to save university data.");
    }
}

async function loadUniData() {

    const savedData = await loadDashboardData();

    if (!savedData || !savedData.uniData) {
        return;
    }

    const savedModules = savedData.uniData.modules;

    modules.forEach((module, mIndex) => {

        module.components.forEach((component, cIndex) => {

            if (
                savedModules[mIndex] &&
                savedModules[mIndex].components[cIndex]
            ) {
                Object.assign(
                    component,
                    savedModules[mIndex].components[cIndex]
                );
            }
        });
    });

    console.log("University data loaded from Supabase.");
}

async function refreshGrades() {
    updateProgressStats();
    generateY4Targets();
    generateYear4CoursePlot();
    await saveUniData();
}

function updateUniPage() {
    refreshGrades();
    generateTimetable();
    generateDeadlines();
    renderYear4Sliders();
    generateModuleDescription();
}

async function initUniPage() {

    await loadUniData();

    updateUniPage();
}

async function startUniPage() {

    const loggedIn = await requireLogin();

    if (!loggedIn) return;

    await initUniPage();
}

startUniPage();