import openpyxl
import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\2627學生名單.xlsx"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\inspect_new_list.txt"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(f"Total rows: {len(rows)}\n")
        f.write("Printing first 25 rows of the sheet:\n")
        for idx, r in enumerate(rows[:25]):
            f.write(f"Row {idx+1}: {list(r)}\n")
            
    print("SUCCESS")
except Exception as e:
    print(f"Error: {e}")
