import os
from settings import SURCHARGES, WAGES, MINIMUM

def hourly_rate(mode, amount, weekly_hours):
    if mode == "1":
        return amount / 25 * 6 / weekly_hours
    elif mode == "2":
        return amount * 6 / weekly_hours
    else:
        return amount

def night_hours(start_min, end_min):
    night = 0
    overlap = min(end_min, 6 * 60) - max(start_min, 0)
    if overlap > 0:
        night = night + overlap
    overlap = min(end_min, 30 * 60) - max(start_min, 22 * 60)
    if overlap > 0:
        night = night + overlap
    return night / 60

def sunday_hours(start_special, next_special, start_min, end_min):
    hours = 0
    if start_special:
        hours = hours + (min(end_min, 24 * 60) - start_min) / 60
    if next_special and end_min > 24 * 60:
        hours = hours + (end_min - 24 * 60) / 60
    return hours
        
def ask_number(message):
    while True:
        try:
            return float(input(message))
        except ValueError:
            print("Γράψε αριθμό (π.χ. 7 ή 6.5).")

def ask_time(message):
    while True:
        text = input(message)
        try:
            h, m = text.split(":")
            if 0 <= int(h) <= 23 and 0 <= int(m) <= 59:
                return text
        except ValueError:
            pass
        print("Γράψε ώρα σαν 18:30 (από 00:00 έως 23:59).")

def ask_yes_no(message):
    while True:
        answer = input(message)
        if answer == "ν" or answer == "n":
            return True
        if answer == "ο" or answer == "o":
            return False
        print("Γράψε ν (ναι) ή ο (όχι).")

def shift_pay(start_min, end_min, rate, legal_rate, sunday_hrs, sixth, sixth_rate):
    hours = (end_min - start_min) / 60
    pay = hours * rate
    pay = pay + sunday_hrs * legal_rate * SURCHARGES["sunday"]
    night = night_hours(start_min, end_min)
    pay = pay + night * legal_rate * SURCHARGES["night"]
    if sixth:
        pay = pay + hours * rate * sixth_rate
    return pay

def main():
    if os.path.exists("shifts.csv"):
        print("Αποθηκευμένες βάρδιες:")
        with open("shifts.csv", encoding="utf-8") as file:
            for line in file:
                parts = line.strip().split(",")
                print(f"{parts[0]} - {parts[1]}: {parts[2]} ώρες - {parts[3]} €")
        print()
    print("Τρόπος αμοιβής: 1 = μηνιαίος μισθός, 2 = ημερομίσθιο, 3 = ωρομίσθιο")
    mode = input("Επιλογή (1/2/3): ")
    while mode != "1" and mode != "2" and mode != "3":
        mode = input("Λάθος επιλογή. Γράψε 1, 2 ή 3: ")
    if mode == "1":
        amount = ask_number("Μηνιαίος μισθός (€): ")
    elif mode == "2":
        amount = ask_number("Ημερομίσθιο (€): ")
    else:
        amount = ask_number("Ωρομίσθιο (€): ")
    weekly_hours = 40
    if mode == "1" or mode == "2":
        weekly_hours = ask_number("Εβδομαδιαίο ωράριο (π.χ. 40): ")
    rate = hourly_rate(mode, amount, weekly_hours)
    print(f"Ωρομίσθιο: {round(rate, 2)} €")
    print("Κλάδος: 1 = Επισιτισμός (ΣΣΕ), 2 = Χωρίς ΣΣΕ (εθνικός κατώτατος)")
    sector = input("Επιλογή (1/2): ")
    while sector != "1" and sector != "2":
        sector = input("Λάθος επιλογή. Γράψε 1 ή 2: ")
    if sector == "1":
        jobs = list(WAGES)
        for i in range(len(jobs)):
            print(f"{i + 1} = {jobs[i]}")
        choice = int(ask_number("Ειδικότητα (αριθμός): "))
        while choice < 1 or choice > len(jobs):
            choice = int(ask_number(f"Λάθος αριθμός. Γράψε από 1 έως {len(jobs)}: "))
        job = jobs[choice - 1]
        legal_rate = hourly_rate("1", WAGES[job], 40)
        sixth_rate = SURCHARGES["rest_day_catering"]
    else:
        continuous = ask_yes_no("Επιχείρηση συνεχούς λειτουργίας με βάρδιες; (ν/ο): ")
        if continuous:
            sixth_rate = SURCHARGES["sixth_day"]
        else:
            sixth_rate = SURCHARGES["sixth_day_other"]
        worker = input("1 = υπάλληλος (μισθός), 2 = εργάτης (ημερομίσθιο): ")
        while worker != "1" and worker != "2":
            worker = input("Λάθος επιλογή. Γράψε 1 ή 2: ")
        if worker == "1":
            job = "Υπάλληλος"
            legal_rate = hourly_rate("1", MINIMUM["monthly"], 40)
        else:
            job = "Εργάτης"
            legal_rate = hourly_rate("2", MINIMUM["daily"], 40)
    print(f"{job}: νόμιμο ωρομίσθιο {round(legal_rate, 2)} €")
    if rate < legal_rate:
        print("Προσοχή: παίρνεις λιγότερα από το κατώτατο!")
    count = int(ask_number("Πόσες βάρδιες; "))
    total_hours = 0
    total_pay = 0
    week_hours = 0
    for i in range(count):
        start = ask_time("Ώρα έναρξης (π.χ. 18:30): ")
        end = ask_time("Ώρα λήξης (π.χ. 23:00): ")
        start_special = ask_yes_no("Η βάρδια ξεκινάει Κυριακή ή αργία; (ν/ο): ")
        sixth = ask_yes_no("Δούλεψες ρεπό (6η μέρα); (ν/ο): ")
        start_h, start_m = start.split(":")
        end_h, end_m = end.split(":")
        start_min = int(start_h) * 60 + int(start_m)
        end_min = int(end_h) * 60 + int(end_m)
        if end_min < start_min:
            end_min = end_min + 24 * 60
        next_special = False
        if end_min > 24 * 60:
            next_special = ask_yes_no("Η επόμενη μέρα είναι Κυριακή ή αργία; (ν/ο): ")
        sunday_hrs = sunday_hours(start_special, next_special, start_min, end_min)
        hours = (end_min - start_min) / 60
        day_rate = sixth_rate
        if sunday_hrs > 0 and sector == "1":
            day_rate = 0
        pay = shift_pay(start_min, end_min, rate, legal_rate, sunday_hrs, sixth, day_rate)
        print(f"Βάρδια {i + 1}: {round(hours, 2)} ώρες - {round(pay, 2)} €")
        total_hours = total_hours + hours
        if not sixth:
            week_hours = week_hours + hours
        total_pay = total_pay + pay
        with open("shifts.csv", "a", encoding="utf-8") as file:
            file.write(f"{start},{end},{round(hours, 2)},{round(pay, 2)}\n")
    overwork = 0
    overtime = 0
    if week_hours > 45:
        overwork = 5
        overtime = week_hours - 45
    elif week_hours > 40:
        overwork = week_hours - 40
    total_pay = total_pay + overwork * rate * SURCHARGES["overwork"]
    total_pay = total_pay + overtime * rate * SURCHARGES["overtime"]
    print(f"Υπερεργασία: {round(overwork, 2)} ώρες - Υπερωρία: {round(overtime, 2)} ώρες")
    print(f"Σύνολο: {round(total_hours, 2)} ώρες - {round(total_pay, 2)} €")

if __name__ == "__main__":
    main()