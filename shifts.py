start = input("Ώρα έναρξης (π.χ. 18:30): ")
end = input("Ώρα λήξης (π.χ. 23:00): ")
rate = float(input("Ωρομίσθιο: "))
start_h, start_m = start.split(":")
end_h, end_m = end.split(":")
start_min = int(start_h) * 60 + int(start_m)
end_min = int(end_h) * 60 + int(end_m)
if end_min < start_min:
    end_min = end_min + 24 * 60
hours = (end_min - start_min) / 60
pay = hours * rate
print(f"Ώρες: {hours} - Αμοιβή: {pay} €")