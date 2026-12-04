start = int(input("Ώρα έναρξης: "))
end = int(input("Ώρα λήξης: "))
rate = float(input("Ωρομίσθιο: "))
hours = end - start
pay = hours * rate
print(f"Ώρες: {hours} - Αμοιβή: {pay} €")