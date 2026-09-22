import openpyxl
import re

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\chinese_results.txt"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("Searching for Chinese characters in any cell:\n")
        found = 0
        for idx, r in enumerate(rows):
            for c_idx, val in enumerate(r):
                if val is not None and isinstance(val, str) and re.search(r'[\u4e00-\u9fff]', val):
                    f.write(f"Row {idx+1}, Col {c_idx}: '{val}'\n")
                    found += 1
        f.write(f"Total cells with Chinese characters: {found}\n")
    print("Search completed successfully. Saved to chinese_results.txt.")
except Exception as e:
    print(f"Error: {e}")
