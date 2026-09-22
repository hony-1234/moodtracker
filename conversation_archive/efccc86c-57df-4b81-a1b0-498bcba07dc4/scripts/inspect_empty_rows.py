import openpyxl
import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    print("Printing some rows that have Column 1 Empty but Column 11 NOT Empty:")
    printed = 0
    for idx, r in enumerate(rows):
        col1 = r[1]
        col11 = r[11] if len(r) > 11 else None
        if col1 is None and col11 is not None:
            # Print row index and non-empty cells
            non_empty = {i: val for i, val in enumerate(r) if val is not None}
            print(f"Row {idx+1}: {non_empty}")
            printed += 1
            if printed >= 15:
                break
except Exception as e:
    print(f"Error: {e}")
