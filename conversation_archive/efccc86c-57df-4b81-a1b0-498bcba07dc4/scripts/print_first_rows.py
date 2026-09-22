import openpyxl

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\first_rows.txt"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("Printing first 20 rows of Excel:\n")
        for idx, r in enumerate(rows[:20]):
            f.write(f"Row {idx+1}: {list(r)}\n")
            
except Exception as e:
    print(f"Error: {e}")
