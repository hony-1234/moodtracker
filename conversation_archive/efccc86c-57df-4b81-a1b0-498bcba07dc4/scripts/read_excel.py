import openpyxl
import json
import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"

if not os.path.exists(filepath):
    print(json.dumps({"error": f"File not found: {filepath}"}))
    exit(1)

try:
    wb = openpyxl.load_workbook(filepath, read_only=True)
    sheets = wb.sheetnames
    
    result = {
        "sheets": sheets,
        "details": {}
    }
    
    for name in sheets:
        sheet = wb[name]
        # Get first few rows
        rows = list(sheet.iter_rows(values_only=True))
        if not rows:
            result["details"][name] = {"rows_count": 0, "headers": []}
            continue
            
        headers = [str(cell) for cell in rows[0] if cell is not None]
        # count total rows (excluding empty rows)
        total_rows = sum(1 for r in rows if any(cell is not None for cell in r))
        
        sample_rows = []
        for r in rows[1:6]:
            if any(cell is not None for cell in r):
                sample_rows.append([str(c) if c is not None else "" for c in r])
                
        result["details"][name] = {
            "rows_count": total_rows,
            "headers": headers,
            "sample_rows": sample_rows
        }
        
    print(json.dumps(result, indent=2, ensure_ascii=False))
except Exception as e:
    print(json.dumps({"error": str(e)}))
