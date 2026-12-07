const jobSelect = document.getElementById("job");

for (const job in WAGES) {
    const option = document.createElement("option");
    option.value = job;
    option.textContent = job;
    jobSelect.appendChild(option);
}