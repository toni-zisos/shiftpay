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

function shiftPay(startMinm, endMin, rate, legalRate, sunday, sixth, sixthRate) {
    const hours = (endMin - startMinm) / 60;
    let pay = hours * rate;
    if (sunday) {
        pay = pay + hours * legalRate * SURCHARGES.sunday;
    }
    pay = pay + nightHours(startMinm, endMin) * legalRate * SURCHARGES.night;
    if (sixth) {
        pay = pay + hours * rate * sixthRate;
    }
    return pay;
}

const jobSelect = document.getElementById("job");

for (const job in WAGES) {
    const option = document.createElement("option");
    option.value = job;
    option.textContent = job;
    jobSelect.appendChild(option);
}

const form = document.getElementById("shift-form");
const result = document.getElementById("result");
const shiftList = document.getElementById("shift-list");
const shifts = [];

function toMinutes(time) {
    const parts = time.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
}

function showShifts() {
    shiftList.textContent = "";
    for (let i = 0; i < shifts.length; i++) {
        const item = document.createElement("li");
        item.textContent = "Βάρδια " + (i + 1) + ": " + shifts[i].hours.toFixed(2) + " ώρες - " + shifts[i].pay.toFixed(2) + " €";
        shiftList.appendChild(item);
    }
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
    const sunday = document.getElementById("sunday").checked;
    const sixth = document.getElementById("sixth").checked;
    let dayRate = sixthRate;
    if (sunday && sector === "1") {
        dayRate = 0;
    }

    const hours = (endMin - startMin) / 60;
    const pay = shiftPay(startMin, endMin, rate, legalRate, sunday, sixth, dayRate);
    let text = hours.toFixed(2) + " ώρες - " + pay.toFixed(2) + " €";
    if (rate < legalRate) {
        text = text + " · Προσοχή: παίρνεις λιγότερα από το κατώτατο!";
    }
    result.textContent = text;
    result.style.animation = "none";
    result.offsetWidth;
    result.style.animation = "";
    shifts.push({ hours: hours, pay: pay, sixth: sixth });
    showShifts();
});