import pandas as pd

file_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\2627學生名單.xlsx"
xls = pd.ExcelFile(file_path)
print("Sheet names:", xls.sheet_names)

for sheet in xls.sheet_names[:1]:
    df = pd.read_excel(file_path, sheet_name=sheet)
    print(f"\n--- First 5 rows of sheet: {sheet} ---")
    print(df.head())
    print("\nColumns:", df.columns.tolist())
