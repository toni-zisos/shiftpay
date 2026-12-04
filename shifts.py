import os

def hourly_rate(mode, amount, weekly_hours):
    if mode == "1":
        return amount / 25 * 6 / weekly_hours
    elif mode == "2":
        return amount * 6 / weekly_hours
    else:
        return amount

if os.path.exists("shifts.csv"):
    print("Αποθηκευμένες βάρδιες:")
    with open("shifts.csv", encoding="utf-8") as file:
        for line in file:
            parts = line.strip().split(",")
            print(f"{parts[0]} - {parts[1]}: {parts[2]} ώρες - {parts[3]} €")
    print()
print("Τρόπος αμοιβής: 1 = μηνιαίος μισθός, 2 = ημερομίσθιο, 3 = ωρομίσθιο")
mode = input("Επιλογή (1/2/3): ")
amount = float(input("Ποσό: "))
weekly_hours = 40
if mode == "1" or mode == "2":
    weekly_hours = float(input("Εβδομαδιαίο ωράριο (π.χ. 40): "))
rate = hourly_rate(mode, amount, weekly_hours)
print(f"Ωρομίσθιο: {rate} €")
count = int(input("Πόσες βάρδιες; "))
total_hours = 0
total_pay = 0
for i in range(count):
    start = input("Ώρα έναρξης (π.χ. 18:30): ")
    end = input("Ώρα λήξης (π.χ. 23:00): ")
    start_h, start_m = start.split(":")
    end_h, end_m = end.split(":")
    start_min = int(start_h) * 60 + int(start_m)
    end_min = int(end_h) * 60 + int(end_m)
    if end_min < start_min:
        end_min = end_min + 24 * 60
    hours = (end_min - start_min) / 60
    pay = hours * rate
    print(f"Βάρδια {i + 1}: {hours} ώρες - {pay} €")
    total_hours = total_hours + hours
    total_pay = total_pay + pay
    with open("shifts.csv", "a", encoding="utf-8") as file:
        file.write(f"{start},{end},{hours},{pay}\n")
print(f"Σύνολο: {total_hours} ώρες - {total_pay} €")