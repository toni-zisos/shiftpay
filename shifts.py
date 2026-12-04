import os
if os.path.exists("shifts.csv"):
    print("Αποθηκευμένες βάρδιες:")
    with open("shifts.csv", encoding="utf-8") as file:
        for line in file:
            parts = line.strip().split(",")
            print(f"{parts[0]} - {parts[1]}: {parts[2]} ώρες - {parts[3]} €")
    print()
rate = float(input("Ωρομίσθιο: "))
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