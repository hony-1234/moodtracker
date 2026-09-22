import csv
import sys

# Set standard output encoding to utf-8
sys.stdout.reconfigure(encoding='utf-8')

roster_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\expected_roster.csv"

class_counts = {}
total_students = 0

with open(roster_path, "r", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        total_students += 1
        cls = row.get("班別") or "Unknown"
        class_counts[cls] = class_counts.get(cls, 0) + 1

print(f"Total students count in expected_roster.csv: {total_students}")
print("\nClass counts in expected_roster.csv:")
for cls in sorted(class_counts.keys()):
    print(f"Class {cls}: {class_counts[cls]} students")
