import openpyxl

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    missing_c10 = []
    for idx, r in enumerate(rows):
        if len(r) > 2 and r[1] is not None and r[2] is not None:
            # This is a student row
            val10 = r[10] if len(r) > 10 else None
            if val10 is None:
                missing_c10.append((idx + 1, r[1], r[2], r[3]))
                
    print(f"Total students with missing Column 10: {len(missing_c10)}")
    for row_num, c1, c2, c3 in missing_c10:
        print(f"Row {row_num}: Col1={c1}, Col2={c2}, Col3={c3}")
except Exception as e:
    print(f"Error: {e}")
