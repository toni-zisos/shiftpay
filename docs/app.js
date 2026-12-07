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
        pay = pay + hours *rate * sixthRate;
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