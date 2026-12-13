function hourlyRate(mode, amount, weeklyHours) {
    if (mode === "1") {
        return amount / 25 * 6 / weeklyHours;
    } else if (mode === "2") {
        return amount * 6 / weeklyHours;
    } else {
        return amount;
    }
}

function nightHours(startMin, endMin) {
    let night = 0;
    let overlap = Math.min(endMin, 6 * 60) - Math.max(startMin, 0);
    if (overlap > 0) {
        night = night + overlap;
    }
    overlap = Math.min(endMin, 30 * 60) - Math.max(startMin, 22 * 60);
    if (overlap > 0) {
        night = night + overlap;
    }
    return night / 60;
}

function sundayHours(startSpecial, nextSpecial, startMin, endMin) {
    let hours = 0;
    if (startSpecial) {
        hours = hours + (Math.min(endMin, 24 * 60) - startMin) / 60;
    }
    if (nextSpecial && endMin > 24 * 60) {
        hours = hours + (endMin - 24 * 60) / 60;
    }
    return hours;
}

function shiftPay(startMinm, endMin, rate, legalRate, sundayHrs, sixth, sixthRate) {
    const hours = (endMin - startMinm) / 60;
    const parts = {
        base: hours * rate,
        sunday: sundayHrs * legalRate * SURCHARGES.sunday,
        night: nightHours(startMinm, endMin) * legalRate * SURCHARGES.night,
        sixth: 0
    };
    if (sixth) {
        parts.sixth = hours * rate * sixthRate;
    }
    return parts;
}

const jobSelect = document.getElementById("job");
const JOB_EMOJI = {
    "Αρχιμάγειρας": "👨‍🍳",
    "Μάγειρας Α/Β": "🍳",
    "Μάγειρας Γ": "🥘",
    "Μπάρμαν": "🍸",
    "Βοηθός μπάρμαν": "🧊",
    "Σερβιτόρος": "🍽️",
    "Βοηθός σερβιτόρου": "🥤",
    "Ταμίας": "💶",
    "Γενικών καθηκόντων": "🧹",
    "Μπουφετζής": "☕",
    "Ψήστης / Πιτσαδόρος": "🍕",
    "Λαντζιέρης": "🧽",
    "Διανομέας": "🛵",
};

for (const job in WAGES) {
    const option = document.createElement("option");
    option.value = job;
    option.textContent = JOB_EMOJI[job] + " " + job;
    jobSelect.appendChild(option);
}

const form = document.getElementById("shift-form");
const result = document.getElementById("result");
const shiftList = document.getElementById("shift-list");
const weekTotal = document.getElementById("week-total");
const summary = document.getElementById("summary");
const shifts = JSON.parse(localStorage.getItem("shifts")) || [];
const paid = JSON.parse(localStorage.getItem("paid")) || {};
const paidBox = document.getElementById("paid-box");
const paidInput = document.getElementById("paid");
const paidDiff = document.getElementById("paid-diff");
const toast = document.getElementById("toast");
let removed = null;
let toastTimer = null;
let appVersion = null;
const submitButton = document.getElementById("submit-button");
let editIndex = -1;

function cancelEdit() {
    editIndex = -1;
    submitButton.textContent = "➕ Πρόσθεσε βάρδια";
}

function saveShifts() {
    localStorage.setItem("shifts", JSON.stringify(shifts));
}

const DAYS = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];
const SHORT_DAYS = ["ΚΥΡ", "ΔΕΥ", "ΤΡΙ", "ΤΕΤ", "ΠΕΜ", "ΠΑΡ", "ΣΑΒ"];
const MONTHS = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
const monthFilter = document.getElementById("month-filter");

function fillMonths() {
    const chosen = monthFilter.value;
    monthFilter.textContent = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = "Όλοι οι μήνες";
    monthFilter.appendChild(all);
    const months = [];
    for (const shift of shifts) {
        const month = shift.date.slice(0, 7);
        if (!months.includes(month)) {
            months.push(month);
        }
    }
    months.sort();
    for (const month of months) {
        const option = document.createElement("option");
        option.value = month;
        option.textContent = MONTHS[Number(month.slice(5)) - 1] + " " + month.slice(0, 4);
        monthFilter.appendChild(option);
    }
    monthFilter.value = chosen;
    if (monthFilter.value !== chosen) {
        monthFilter.value = "";
    }
}

function inMonth(shift) {
    return monthFilter.value === "" || shift.date.startsWith(monthFilter.value);
}

function toMinutes(time) {
    const parts = time.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
}
function addTag(parent, text, kind) {
    const tag = document.createElement("span");
    tag.className = "tag " + kind;
    tag.textContent = text;
    parent.appendChild(tag);
}
function showShifts() {
    shifts.sort(function (a, b) {
        return (a.date + (a.start || "")).localeCompare(b.date + (b.start || ""));
    });
    shiftList.textContent = "";
    fillMonths();
    for (let i = 0; i < shifts.length; i++) {
        if (!inMonth(shifts[i])) {
            continue;
        }
        const item = document.createElement("li");
        const s = shifts[i];
        const parts = s.parts || {};
        const d = new Date(s.date + "T00:00");
        const day = document.createElement("div");
        day.className = "day";
        day.innerHTML = "<small>" + SHORT_DAYS[d.getDay()] + "</small><b>" + d.getDate() + "</b>";
        const info = document.createElement("div");
        info.className = "info";
        const time = document.createElement("div");
        time.className = "time";
        time.textContent = (s.start || "") + " – " + (s.end || "");
        if (s.leave) {
            time.textContent = "Μέρα άδειας";
        }
        const tags = document.createElement("div");
        tags.className = "tags";
        tags.textContent = s.hours.toFixed(2) + " ώρες";
        if (parts.night > 0) {
            addTag(tags, "🌙 Νύχτα", "night");
        }
        if (parts.sunday > 0) {
            addTag(tags, "☀️ Κυριακή/Αργία", "sunday");
        }
        if (s.sixth) {
            addTag(tags, "⭐ Ρεπό", "sixth");
        }
        if (s.leave) {
            addTag(tags, "🏖️ Άδεια", "leave");
        }
        info.appendChild(time);
        info.appendChild(tags);
        const amount = document.createElement("div");
        amount.className = "amount";
        amount.textContent = s.pay.toFixed(2) + " €";
        item.appendChild(day);
        item.appendChild(info);
        item.appendChild(amount);
        const remove = document.createElement("button");
        remove.textContent = "✕";
        remove.className = "remove";
        remove.addEventListener("click", function () {
            removed = shifts[i];
            shifts.splice(i, 1);
            showToast("🗑️ Η βάρδια σβήστηκε");
            cancelEdit();
            saveShifts();
            showShifts();
            showWeeks();
        });
        const edit = document.createElement("button");
        edit.textContent = "✎";
        edit.className = "edit";
        edit.addEventListener("click", function () {
            const s = shifts[i];
            document.getElementById("date").value = s.date;
            document.getElementById("date").dispatchEvent(new Event("change"));
            document.getElementById("start").value = s.start || "";
            document.getElementById("end").value = s.end || "";
            document.getElementById("break").value = s.breakMin || 0;
            document.getElementById("holiday").checked = s.holiday || false;
            document.getElementById("sixth").checked = s.sixth;
            editIndex = i;
            submitButton.textContent = "✏️ Αποθήκευσε αλλαγές";
            form.scrollIntoView({ behavior: "smooth" });
        });
        const buttons = document.createElement("span");
        buttons.className = "actions";
        if (!s.leave) {
            buttons.appendChild(edit);
        }
        buttons.appendChild(remove);
        item.appendChild(buttons);
        shiftList.appendChild(item);
    }
    drawStrip();
    drawQuickTimes();
}

function drawQuickTimes() {
    const box = document.getElementById("quick-times");
    box.textContent = "";
    const counts = {};
    for (const shift of shifts) {
        if (shift.leave || !shift.start) {
            continue;
        }
        const key = shift.start + "-" + shift.end;
        counts[key] = (counts[key] || 0) + 1;
    }
    const keys = Object.keys(counts).sort(function (a, b) {
        return counts[b] - counts[a];
    }).slice(0, 3);
    for (const key of keys) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = key;
        button.addEventListener("click", function () {
            const times = key.split("-");
            document.getElementById("start").value = times[0];
            document.getElementById("end").value = times[1];
        });
        box.appendChild(button);
    }
}

function mondayOf(date) {
    const d = new Date(date + "T00:00");
    const back = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - back);
    return d;
}

function showWeeks() {
    const sum = { hours: 0, base: 0, sunday: 0, night: 0, sixth: 0, overwork: 0, overtime: 0, extra: 0 };
    const weeks = {};
    const sorted = shifts.slice().sort(function (a, b) {
        if (a.date < b.date) {
            return -1;
        }
        return 1;
    });
    for (const shift of sorted) {
        const monday = mondayOf(shift.date);
        const key = toDateText(monday);
        if (!(key in weeks)) {
            weeks[key] = { label: monday.getDate() + "/" + (monday.getMonth() + 1), hours: 0, pay: 0, workHours: 0, rate: shift.rate, first: shift, show: false };
        }
        weeks[key].hours = weeks[key].hours + shift.hours;
        weeks[key].pay = weeks[key].pay + shift.pay;
        if (!shift.sixth && !shift.leave) {
            weeks[key].workHours = weeks[key].workHours + shift.hours;
        }
        if (inMonth(shift)) {
            weeks[key].show = true;
            sum.hours = sum.hours + shift.hours;
            for (const part in shift.parts) {
                sum[part] = sum[part] + shift.parts[part];
            }
        }
    }
    weekTotal.textContent = "";
    let limit = 45;
    if (document.getElementById("system").value === "6") {
        limit = 48;
    }
    const contract = Number(document.getElementById("weekly-hours").value);
    for (const key in weeks) {
        const week = weeks[key];
        if (!week.show) {
            continue;
        }
        let overwork = 0;
        let overtime = 0;
        if (week.workHours > limit) {
            overwork = limit - 40;
            overtime = week.workHours - limit;
        } else if (week.workHours > 40) {
            overwork = week.workHours - 40;
        }
        const extra = Math.max(Math.min(week.workHours, 40) - contract, 0);
        const total = week.pay + overwork * week.rate * SURCHARGES.overwork + overtime * week.rate * SURCHARGES.overtime + extra * week.rate * SURCHARGES.part_time_extra;
        if (inMonth(week.first)) {
            sum.overwork = sum.overwork + overwork * week.rate * SURCHARGES.overwork;
            sum.overtime = sum.overtime + overtime * week.rate * SURCHARGES.overtime;
            sum.extra = sum.extra + extra * week.rate * SURCHARGES.part_time_extra;
        }
        const card = document.createElement("div");
        card.className = "week";
        const top = document.createElement("div");
        top.className = "week-top";
        const title = document.createElement("span");
        title.textContent = "📅 Εβδομάδα " + week.label;
        const money = document.createElement("span");
        money.textContent = total.toFixed(2) + " €";
        top.appendChild(title);
        top.appendChild(money);
        const bar = document.createElement("div");
        bar.className = "bar";
        const fill = document.createElement("i");
        fill.style.width = Math.min(week.workHours / 40, 1) * 100 + "%";
        if (overtime > 0) {
            fill.className = "overtime";
        } else if (overwork > 0) {
            fill.className = "overwork";
        }
        bar.appendChild(fill);
        let status = (40 - week.workHours).toFixed(2) + " ώρες ως την υπερεργασία";
        if (overtime > 0) {
            status = "Υπερεργασία " + overwork.toFixed(2) + " · Υπερωρία " + overtime.toFixed(2) + " ώρες";
        } else if (overwork > 0) {
            status = "Υπερεργασία " + overwork.toFixed(2) + " ώρες";
        }
        const label = document.createElement("div");
        label.className = "week-label";
        label.textContent = week.hours.toFixed(2) + " ώρες · " + status;
        card.appendChild(top);
        card.appendChild(bar);
        card.appendChild(label);
        if (extra > 0) {
            const note = document.createElement("div");
            note.className = "week-extra";
            note.textContent = "➕ Πρόσθετες " + extra.toFixed(2) + " ώρες (+12%)";
            card.appendChild(note);
        }
        weekTotal.appendChild(card);
    }
    const grandTotal = sum.base + sum.sunday + sum.night + sum.sixth + sum.overwork + sum.overtime + sum.extra;
    let period = "Όλοι οι μήνες";
    if (monthFilter.value) {
        period = monthFilter.options[monthFilter.selectedIndex].textContent;
    }
    summary.textContent =
        "📊 Σύνολο: " + period + "\n\n" +
        "Ώρες: " + sum.hours.toFixed(2) + "\n" +
        "Βασική αμοιβή: " + sum.base.toFixed(2) + " €\n" +
        "Κυριακές/αργίες: " + sum.sunday.toFixed(2) + " €\n" +
        "Νυχτερινά: " + sum.night.toFixed(2) + " €\n" +
        "Ρεπό: " + sum.sixth.toFixed(2) + " €\n" +
        "Υπερεργασία: " + sum.overwork.toFixed(2) + " €\n" +
        "Υπερωρία: " + sum.overtime.toFixed(2) + " €\n" +
        "Πρόσθετες ώρες (+12%): " + sum.extra.toFixed(2) + " €\n" +
        "Σύνολο: " + grandTotal.toFixed(2) + " €";
    showPaid(grandTotal);
}

function showPaid(total) {
    paidBox.hidden = summary.hidden || monthFilter.value === "";
    const value = paid[monthFilter.value];
    if (value === undefined) {
        paidInput.value = "";
        paidDiff.textContent = "Γράψε τι σου πλήρωσε ο εργοδότης αυτόν τον μήνα.";
        paidDiff.className = "";
        return;
    }
    paidInput.value = value;
    const diff = value - total;
    if (Math.abs(diff) < 0.01) {
        paidDiff.textContent = "✅ Πληρώθηκες σωστά!";
        paidDiff.className = "ok";
    } else if (diff < 0) {
        paidDiff.textContent = "⚠️ Λείπουν " + (-diff).toFixed(2) + " €";
        paidDiff.className = "missing";
    } else {
        paidDiff.textContent = "➕ Πήρες " + diff.toFixed(2) + " € παραπάνω";
        paidDiff.className = "more";
    }
}

function easterMonday(year) {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    const monday = new Date(year, month - 1, day + 14);
    return String(monday.getMonth() + 1).padStart(2, "0") + "-" + String(monday.getDate()).padStart(2, "0");
}

function isHoliday(date) {
    const monthDay = date.slice(5);
    const year = Number(date.slice(0, 4));
    return HOLIDAYS.includes(monthDay) || monthDay === easterMonday(year);
}

document.getElementById("date").addEventListener("change", function (event) {
    const day = new Date(event.target.value + "T00:00").getDay();
    let text = DAYS[day];
    if (isHoliday(event.target.value)) {
        text = text + " · Αργία (+75%)";
    }
    document.getElementById("day-name").textContent = text;
});

function toDateText(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function suggestDate() {
    if (editIndex >= 0) {
        return;
    }
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayText = toDateText(yesterday);
    let date = toDateText(now);
    const last = shifts[shifts.length - 1];
    if (last && last.end < last.start && now.getHours() < 12) {
        date = yesterdayText;
        for (const shift of shifts) {
            if (shift.date === yesterdayText) {
                date = toDateText(now);
            }
        }
    }
    const dateInput = document.getElementById("date");
    dateInput.value = date;
    dateInput.dispatchEvent(new Event("change"));
}

function shiftRange(date, start, end) {
    const day = new Date(date + "T00:00Z").getTime() / 60000;
    const startMin = toMinutes(start);
    let endMin = toMinutes(end);
    if (endMin < startMin) {
        endMin = endMin + 24 * 60;
    }
    return { from: day + startMin, to: day + endMin };
}

function findOverlap(date, start, end) {
    const range = shiftRange(date, start, end);
    for (let i = 0; i < shifts.length; i++) {
        if (i === editIndex || !shifts[i].start) {
            continue;
        }
        const other = shiftRange(shifts[i].date, shifts[i].start, shifts[i].end);
        if (range.from < other.to && other.from < range.to) {
            return shifts[i];
        }
    }
    return null;
}

function addColon(event) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
    if (digits.length > 2) {
        event.target.value = digits.slice(0, 2) + ":" + digits.slice(2);
    } else {
        event.target.value = digits;
    }
}

document.getElementById("start").addEventListener("input", addColon);
document.getElementById("end").addEventListener("input", addColon);

form.addEventListener("submit", function (event) {
    event.preventDefault();

    const mode = document.getElementById("mode").value;
    const amount = Number(document.getElementById("amount").value);
    if (!amount) {
        openMenu();
        document.getElementById("amount").focus();
        result.textContent = "Βάλε πρώτα το ποσό σου στο μενού ☰ (Ρυθμίσεις).";
        return;
    }
    const weeklyHours = Number(document.getElementById("weekly-hours").value);
    const rate = hourlyRate(mode, amount, weeklyHours);

    const sector = document.getElementById("sector").value;
    let legalRate;
    let sixthRate;
    if (sector === "1") {
        legalRate = hourlyRate("1", WAGES[jobSelect.value], 40);
        sixthRate = SURCHARGES.rest_day_catering;
    } else {
        const worker = document.getElementById("worker").value;
        if (worker === "1") {
            legalRate = hourlyRate("1", MINIMUM.monthly, 40);
        } else {
            legalRate = hourlyRate("2", MINIMUM.daily, 40);
        }
        if (document.getElementById("continuous").checked) {
            sixthRate = SURCHARGES.sixth_day;
        } else {
            sixthRate = SURCHARGES.sixth_day_other;
        }
    }

    const startMin = toMinutes(document.getElementById("start").value);
    let endMin = toMinutes(document.getElementById("end").value);
    if (endMin < startMin) {
        endMin = endMin + 24 * 60;
    }
    const date = document.getElementById("date").value;
    const day = new Date(date + "T00:00").getDay();
    const holiday = document.getElementById("holiday").checked;
    const startSpecial = day === 0 || holiday || isHoliday(date);
    const next = new Date(date + "T00:00");
    next.setDate(next.getDate() + 1);
    const nextDate = toDateText(next);
    const nextSpecial = next.getDay() === 0 || isHoliday(nextDate);
    const sundayHrs = sundayHours(startSpecial, nextSpecial, startMin, endMin);
    const sixth = document.getElementById("sixth").checked;
    let dayRate = sixthRate;
    if (sundayHrs > 0 && sector === "1") {
        dayRate = 0;
    }

    const breakMin = Number(document.getElementById("break").value);
    const allHours = (endMin - startMin) / 60;
    const hours = allHours - breakMin / 60;
    if (hours <= 0) {
        result.textContent = "Το διάλειμμα δεν μπορεί να είναι όσο ή πιο μεγάλο από τη βάρδια.";
        return;
    }
    const clash = findOverlap(date, document.getElementById("start").value, document.getElementById("end").value);
    if (clash) {
        const d = new Date(clash.date + "T00:00");
        const question = "Αυτή η βάρδια πέφτει πάνω στη βάρδια " + DAYS[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1) + " (" + clash.start + "–" + clash.end + "). Να προστεθεί κι αυτή;";
        if (!confirm(question)) {
            return;
        }
    }
    const parts = shiftPay(startMin, endMin, rate, legalRate, sundayHrs, sixth, dayRate);
    const factor = hours / allHours;
    for (const part in parts) {
        parts[part] = parts[part] * factor;
    }
    const pay = parts.base + parts.sunday + parts.night + parts.sixth;
    let text = hours.toFixed(2) + " ώρες - " + pay.toFixed(2) + " €";
    if (rate < legalRate) {
        text = text + " · Προσοχή: παίρνεις λιγότερα από το κατώτατο!";
    }
    result.textContent = text;
    result.style.animation = "none";
    result.offsetWidth;
    result.style.animation = "";
    const shift = {
        date: date,
        start: document.getElementById("start").value,
        end: document.getElementById("end").value,
        breakMin: breakMin,
        holiday: holiday,
        hours: hours,
        pay: pay,
        sixth: sixth,
        rate: rate,
        parts: parts
    };
    if (editIndex >= 0) {
        shifts[editIndex] = shift;
        cancelEdit();
    } else {
        shifts.push(shift);
    }
    saveShifts();
    showShifts();
    showWeeks();
    suggestDate();
});

document.getElementById("leave-button").addEventListener("click", function () {
    const mode = document.getElementById("mode").value;
    const amount = Number(document.getElementById("amount").value);
    if (!amount) {
        openMenu();
        document.getElementById("amount").focus();
        result.textContent = "Βάλε πρώτα το ποσό σου στο μενού ☰ (Ρυθμίσεις).";
        return;
    }
    const weeklyHours = Number(document.getElementById("weekly-hours").value);
    const rate = hourlyRate(mode, amount, weeklyHours);
    const days = Number(document.getElementById("system").value);
    const hours = weeklyHours / days;
    const pay = hours * rate;
    const date = document.getElementById("date").value;
    for (const shift of shifts) {
        if (shift.date === date) {
            if (!confirm("Έχεις ήδη βάρδια αυτή τη μέρα. Να προστεθεί κι η άδεια;")) {
                return;
            }
            break;
        }
    }
    shifts.push({
        date: date,
        start: "",
        end: "",
        breakMin: 0,
        holiday: false,
        hours: hours,
        pay: pay,
        sixth: false,
        rate: rate,
        parts: { base: pay, sunday: 0, night: 0, sixth: 0 },
        leave: true
    });
    result.textContent = "🏖️ Άδεια: " + hours.toFixed(2) + " ώρες - " + pay.toFixed(2) + " €";
    cancelEdit();
    saveShifts();
    showShifts();
    showWeeks();
});

function showToast(text) {
    document.getElementById("toast-text").textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.hidden = true;
        removed = null;
    }, 6000);
}

document.getElementById("toast-undo").addEventListener("click", function () {
    if (removed) {
        shifts.push(removed);
        removed = null;
        saveShifts();
        showShifts();
        showWeeks();
    }
    toast.hidden = true;
});

function checkVersion() {
    fetch("version.json", { cache: "no-store" })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            if (appVersion === null) {
                appVersion = data.version;
            } else if (data.version !== appVersion) {
                document.getElementById("update-bar").hidden = false;
            }
        })
        .catch(function () { });
}

document.getElementById("update-button").addEventListener("click", function () {
    location.reload();
});

showShifts();
showWeeks();
suggestDate();
checkVersion();

document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
        suggestDate();
        checkVersion();
    }
});

monthFilter.addEventListener("change", function () {
    showShifts();
    showWeeks();
});

document.getElementById("summary-button").addEventListener("click", function () {
    summary.hidden = !summary.hidden;

    showWeeks();
});

paidInput.addEventListener("change", function () {
    if (paidInput.value === "") {
        delete paid[monthFilter.value];
    } else {
        paid[monthFilter.value] = Number(paidInput.value);
    }
    localStorage.setItem("paid", JSON.stringify(paid));
    showWeeks();
});

const SETTING_FIELDS = ["mode", "amount", "weekly-hours", "sector", "job", "worker", "continuous", "break", "system"];

function saveSettings() {
    const settings = {};
    for (const id of SETTING_FIELDS) {
        const field = document.getElementById(id);
        if (field.type === "checkbox") {
            settings[id] = field.checked;
        } else {
            settings[id] = field.value;
        }
    }
    localStorage.setItem("settings", JSON.stringify(settings));
}

function loadSettings() {
    const settings = JSON.parse(localStorage.getItem("settings")) || {};
    for (const id in settings) {
        const field = document.getElementById(id);
        if (field.type === "checkbox") {
            field.checked = settings[id];
        } else {
            field.value = settings[id];
        }
    }
}

loadSettings();
for (const id of SETTING_FIELDS) {
    document.getElementById(id).addEventListener("change", saveSettings);
}

function updateFields() {
    const mode = document.getElementById("mode").value;
    const sector = document.getElementById("sector").value;
    document.getElementById("job-field").hidden = sector !== "1";
    document.getElementById("worker-field").hidden = sector !== "2";
    document.getElementById("continuous-field").hidden = sector !== "2";
}

document.getElementById("mode").addEventListener("change", updateFields);
document.getElementById("sector").addEventListener("change", updateFields);
updateFields();
document.getElementById("system").addEventListener("change", showWeeks);
document.getElementById("weekly-hours").addEventListener("change", showWeeks);
showWeeks();

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
}

document.getElementById("clear-button").addEventListener("click", function () {
    if (confirm("Σίγουρα θέλεις να σβήσεις όλες τις βάρδιες;")) {
        shifts.length = 0;
        cancelEdit();
        saveShifts();
        showShifts();
        showWeeks();
    }
});

document.getElementById("export-button").addEventListener("click", function () {
    const data = JSON.stringify({ shifts: shifts, paid: paid }, null, 2);
    const file = new Blob([data], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "shiftpay-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
});

const importFile = document.getElementById("import-file");

document.getElementById("import-button").addEventListener("click", function () {
    importFile.click();
});

importFile.addEventListener("change", function () {
    const file = importFile.files[0];
    if (!file) {
        return;
    }
    file.text().then(function (text) {
        try {
            let data = JSON.parse(text);
            let newPaid = null;
            if (!Array.isArray(data)) {
                newPaid = data.paid;
                data = data.shifts;
            }
            if (!Array.isArray(data)) {
                throw new Error("not a list");
            }
            if (confirm("Οι βάρδιες σου θα αντικατασταθούν με " + data.length + " βάρδιες από το αρχείο. Συνέχεια;")) {
                shifts.length = 0;
                for (const shift of data) {
                    shifts.push(shift);
                }
                if (newPaid) {
                    for (const month in paid) {
                        delete paid[month];
                    }
                    for (const month in newPaid) {
                        paid[month] = newPaid[month];
                    }
                    localStorage.setItem("paid", JSON.stringify(paid));
                }
                cancelEdit();
                saveShifts();
                showShifts();
                showWeeks();
            }
        } catch (error) {
            alert("Αυτό το αρχείο δεν είναι αντίγραφο του ShiftPay.");
        }
        importFile.value = "";
    });
});

const menu = document.getElementById("menu");
const menuBackdrop = document.getElementById("menu-backdrop");

function openMenu() {
    menu.classList.add("open");
    menuBackdrop.hidden = false;
}

function closeMenu() {

    menu.classList.remove("open");
    menuBackdrop.hidden = true;
}

document.getElementById("menu-button").addEventListener("click", openMenu);
document.getElementById("menu-close").addEventListener("click", closeMenu);
menuBackdrop.addEventListener("click", closeMenu);

if (!document.getElementById("amount").value) {
    openMenu();
}

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isInstalled = navigator.standalone === true;
const iosTip = document.getElementById("ios-tip");

if (isIOS && !isInstalled && localStorage.getItem("iosTipClosed") !== "yes") {
    iosTip.hidden = false;
}

document.getElementById("ios-tip-close").addEventListener("click", function () {
    iosTip.hidden = true;
    localStorage.setItem("iosTipClosed", "yes");
});

function movePill(group) {
    const pill = group.querySelector(".pill");
    const on = group.querySelector("button.on");
    if (pill && on) {
        pill.style.left = on.offsetLeft + "px";
        pill.style.width = on.offsetWidth + "px";
    }
}

function syncChoices() {
    for (const group of document.querySelectorAll("[data-for]")) {
        const select = document.getElementById(group.dataset.for);
        for (const button of group.querySelectorAll("button")) {
            button.classList.toggle("on", button.dataset.value === select.value);
        }
        movePill(group);
    }
}

for (const group of document.querySelectorAll("[data-for]")) {
    const select = document.getElementById(group.dataset.for);
    if (group.classList.contains("seg")) {
        const pill = document.createElement("span");
        pill.className = "pill";
        group.prepend(pill);
    }
    for (const button of group.querySelectorAll("button")) {
        button.addEventListener("click", function () {
            select.value = button.dataset.value;
            select.dispatchEvent(new Event("change"));
            syncChoices();
        });
    }
}

syncChoices();
window.addEventListener("resize", syncChoices);

function updateWorkerEmoji() {
    const emoji = document.getElementById("worker-emoji");
    if (document.getElementById("worker").value === "2") {
        emoji.textContent = "👷";
    } else {
        emoji.textContent = "💼";
    }
    emoji.style.animation = "none";
    emoji.offsetWidth;
    emoji.style.animation = "bounce 0.5s ease";
}

document.getElementById("worker").addEventListener("change", updateWorkerEmoji);
updateWorkerEmoji();

function updateJobEmoji() {
    const emoji = document.getElementById("job-emoji");
    emoji.textContent = JOB_EMOJI[jobSelect.value];
    emoji.style.animation = "none";
    emoji.offsetWidth;
    emoji.style.animation = "bounce 0.5s ease";
}

jobSelect.addEventListener("change", updateJobEmoji);
updateJobEmoji();

function drawStrip() {
    const dateInput = document.getElementById("date");
    if (!dateInput.value) {
        return;
    }
    const STRIP_DAYS = ["ΚΥΡ", "ΔΕΥ", "ΤΡΙ", "ΤΕΤ", "ΠΕΜ", "ΠΑΡ", "ΣΑΒ"];
    const strip = document.getElementById("week-strip");
    const monday = mondayOf(dateInput.value);
    const today = toDateText(new Date());
    strip.textContent = "";
    for (let i = 0; i < 7; i++) {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        const text = toDateText(day);
        const button = document.createElement("button");
        button.type = "button";
        button.innerHTML = "<small>" + STRIP_DAYS[day.getDay()] + "</small><b>" + day.getDate() + "</b>";
        button.classList.toggle("today", text === today);
        button.classList.toggle("selected", text === dateInput.value);
        button.classList.toggle("special", day.getDay() === 0 || isHoliday(text));
        for (const shift of shifts) {
            if (shift.date === text) {
                button.classList.add("has-shift");
            }
        }
        button.addEventListener("click", function () {
            dateInput.value = text;
            dateInput.dispatchEvent(new Event("change"));
        });
        strip.appendChild(button);
    }
    const chosen = new Date(dateInput.value + "T00:00");
    document.getElementById("strip-month").textContent = MONTHS[chosen.getMonth()] + " " + chosen.getFullYear();
}

function moveWeek(days) {
    const dateInput = document.getElementById("date");
    const day = new Date(dateInput.value + "T00:00");
    day.setDate(day.getDate() + days);
    dateInput.value = toDateText(day);
    dateInput.dispatchEvent(new Event("change"));
}

document.getElementById("date").addEventListener("change", drawStrip);
document.getElementById("prev-week").addEventListener("click", function () {
    moveWeek(-7);
});
document.getElementById("next-week").addEventListener("click", function () {
    moveWeek(7);
});
drawStrip();
const SEASONS = [
    ["❄️", "linear-gradient(135deg, #1e3a5f, #0f1f33)"],
    ["💘", "linear-gradient(135deg, #5b1f3a, #2a1020)"],
    ["🌱", "linear-gradient(135deg, #1f4d2e, #10261a)"],
    ["🌸", "linear-gradient(135deg, #5b2a4d, #2a1424)"],
    ["🌼", "linear-gradient(135deg, #4d4a1f, #26240f)"],
    ["🍉", "linear-gradient(135deg, #5f2a2a, #2a1414)"],
    ["☀️", "linear-gradient(135deg, #6b4a0f, #33230a)"],
    ["🏖️", "linear-gradient(135deg, #0f4d5f, #0a2630)"],
    ["🍇", "linear-gradient(135deg, #3d1f5b, #1f1030)"],
    ["🍂", "linear-gradient(135deg, #6b3410, #331a08)"],
    ["🌧️", "linear-gradient(135deg, #2e3640, #171b20)"],
    ["🎄", "linear-gradient(135deg, #1f4d2a, #4d1414)"],
];
const calBack = document.getElementById("cal-back");
let calView = new Date();

function drawCalendar(slide) {
    const dateInput = document.getElementById("date");
    const grid = document.getElementById("cal-grid");
    const year = calView.getFullYear();
    const month = calView.getMonth();
    const today = toDateText(new Date());
    document.getElementById("cal-title").textContent = MONTHS[month] + " " + year;
    const season = SEASONS[month];
    const emoji = document.getElementById("cal-emoji");
    emoji.textContent = season[0];
    emoji.style.animation = "none";
    emoji.offsetWidth;
    emoji.style.animation = "";
    document.querySelector(".cal-head").style.background = season[1];
    grid.textContent = "";
    grid.classList.remove("slide-left", "slide-right");
    grid.offsetWidth;
    if (slide) {
        grid.classList.add(slide);
    }
    for (const name of ["ΔΕ", "ΤΡ", "ΤΕ", "ΠΕ", "ΠΑ", "ΣΑ", "ΚΥ"]) {
        const cell = document.createElement("span");
        cell.className = "weekday";
        cell.textContent = name;
        grid.appendChild(cell);
    }
    const empty = (new Date(year, month, 1).getDay() + 6) % 7;
    for (let i = 0; i < empty; i++) {
        grid.appendChild(document.createElement("span"));
    }
    const days = new Date(year, month + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
        const day = new Date(year, month, n);
        const text = toDateText(day);
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = n;
        button.style.setProperty("--i", n);
        button.classList.toggle("special", day.getDay() === 0 || isHoliday(text));
        button.classList.toggle("today", text === today);
        button.classList.toggle("selected", text === dateInput.value);
        for (const shift of shifts) {
            if (shift.date === text) {
                button.classList.add("has-shift");
            }
        }
        button.addEventListener("click", function () {
            dateInput.value = text;
            dateInput.dispatchEvent(new Event("change"));
            button.classList.add("picked");
            setTimeout(closeCalendar, 250);
        });
        grid.appendChild(button);
    }
}

function openCalendar() {
    const value = document.getElementById("date").value;
    if (value) {
        calView = new Date(value + "T00:00");
    } else {
        calView = new Date();
    }
    calView.setDate(1);
    drawCalendar();
    calBack.hidden = false;
}

function closeCalendar() {
    calBack.classList.add("closing");
    setTimeout(function () {
        calBack.hidden = true;
        calBack.classList.remove("closing");
    }, 200);
}

function showCalValue() {
    const value = document.getElementById("date").value;
    const day = new Date(value + "T00:00");
    document.getElementById("cal-value").textContent = day.getDate() + "/" + (day.getMonth() + 1) + "/" + day.getFullYear();
}

document.getElementById("cal-open").addEventListener("click", openCalendar);
document.getElementById("cal-prev").addEventListener("click", function () {
    calView.setMonth(calView.getMonth() - 1);
    drawCalendar("slide-right");
});
document.getElementById("cal-next").addEventListener("click", function () {
    calView.setMonth(calView.getMonth() + 1);
    drawCalendar("slide-left");
});
document.getElementById("cal-today").addEventListener("click", function () {
    const dateInput = document.getElementById("date");
    dateInput.value = toDateText(new Date());
    dateInput.dispatchEvent(new Event("change"));
    closeCalendar();
});
calBack.addEventListener("click", function (event) {
    if (event.target === calBack) {
        closeCalendar();
    }
});
document.getElementById("date").addEventListener("change", showCalValue);
showCalValue();

function money(value) {
    return value.toFixed(2).replace(".", ",");
}

document.getElementById("csv-button").addEventListener("click", function () {
    const sorted = shifts.slice().sort(function (a, b) {
        if (a.date < b.date) {
            return -1;
        }
        return 1;
    });

    let limit = 45;
    if (document.getElementById("system").value === "6") {
        limit = 48;
    }
    const contract = Number(document.getElementById("weekly-hours").value);
    const weeks = {};
    for (const shift of sorted) {
        const key = toDateText(mondayOf(shift.date));
        if (!(key in weeks)) {
            weeks[key] = { workHours: 0, rate: shift.rate, month: shift.date.slice(0, 7) };
        }
        if (!shift.sixth && !shift.leave) {
            weeks[key].workHours = weeks[key].workHours + shift.hours;
        }
    }
    const extras = {};
    for (const key in weeks) {
        const week = weeks[key];
        let overwork = 0;
        let overtime = 0;
        if (week.workHours > limit) {
            overwork = limit - 40;
            overtime = week.workHours - limit;
        } else if (week.workHours > 40) {
            overwork = week.workHours - 40;
        }
        const extra = Math.max(Math.min(week.workHours, 40) - contract, 0);
        if (!(week.month in extras)) {
            extras[week.month] = { overwork: 0, overtime: 0, extra: 0 };
        }
        extras[week.month].overwork = extras[week.month].overwork + overwork * week.rate * SURCHARGES.overwork;
        extras[week.month].overtime = extras[week.month].overtime + overtime * week.rate * SURCHARGES.overtime;
        extras[week.month].extra = extras[week.month].extra + extra * week.rate * SURCHARGES.part_time_extra;
    }

    const months = [];
    for (const shift of sorted) {
        const month = shift.date.slice(0, 7);
        if (!months.includes(month)) {
            months.push(month);
        }
    }

    const lines = ["ShiftPay - Αναλυτικά ανά μήνα", ""];
    for (const month of months) {
        lines.push(MONTHS[Number(month.slice(5)) - 1] + " " + month.slice(0, 4));
        lines.push("Ημερομηνία;Μέρα;Έναρξη;Λήξη;Διάλειμμα (λεπτά);Ώρες;Βασική (€);Κυριακή/Αργία (€);Νυχτερινά (€);Ρεπό (€);Σύνολο βάρδιας (€)");
        const total = { hours: 0, base: 0, sunday: 0, night: 0, sixth: 0, pay: 0 };
        for (const shift of sorted) {
            if (shift.date.slice(0, 7) !== month) {
                continue;
            }
            const parts = shift.parts || {};
            const base = parts.base || 0;
            const sunday = parts.sunday || 0;
            const night = parts.night || 0;
            const sixth = parts.sixth || 0;
            let start = shift.start || "";
            if (shift.leave) {
                start = "Άδεια";
            }
            const d = new Date(shift.date + "T00:00");
            const row = [
                d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear(),
                DAYS[d.getDay()],
                start,
                shift.end || "",
                shift.breakMin || 0,
                money(shift.hours),
                money(base),
                money(sunday),
                money(night),
                money(sixth),
                money(shift.pay)
            ];
            lines.push(row.join(";"));
            total.hours = total.hours + shift.hours;
            total.base = total.base + base;
            total.sunday = total.sunday + sunday;
            total.night = total.night + night;
            total.sixth = total.sixth + sixth;
            total.pay = total.pay + shift.pay;
        }
        const extra = extras[month] || { overwork: 0, overtime: 0, extra: 0 };
        const monthTotal = total.pay + extra.overwork + extra.overtime + extra.extra;
        lines.push(";;;;Σύνολο βαρδιών;" + money(total.hours) + ";" + money(total.base) + ";" + money(total.sunday) + ";" + money(total.night) + ";" + money(total.sixth) + ";" + money(total.pay));
        lines.push(";;;;Υπερεργασία;;;;;;" + money(extra.overwork));
        lines.push(";;;;Υπερωρία;;;;;;" + money(extra.overtime));
        lines.push(";;;;Πρόσθετες ώρες (+12%);;;;;;" + money(extra.extra));
        lines.push(";;;;ΣΥΝΟΛΟ ΜΗΝΑ;;;;;;" + money(monthTotal));
        lines.push("");
    }

    const file = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "shiftpay-analytika-" + toDateText(new Date()) + ".csv";
    link.click();
});