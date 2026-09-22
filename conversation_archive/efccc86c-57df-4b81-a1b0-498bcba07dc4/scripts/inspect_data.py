import openpyxl
import json
import os
import re

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    total_rows = len(rows)
    print(f"Total rows found: {total_rows}")
    
    # Analyze columns
    num_cols = max(len(r) for r in rows) if rows else 0
    print(f"Number of columns: {num_cols}")
    
    col_analyses = []
    for c_idx in range(num_cols):
        values = []
        for r in rows:
            if c_idx < len(r) and r[c_idx] is not None:
                values.append(r[c_idx])
                
        unique_vals = list(set(values))
        non_empty_count = len(values)
        
        # Check type and sample
        sample = [str(x) for x in values[:10]]
        
        # Detect Chinese characters (potential student name)
        chinese_count = sum(1 for x in values if isinstance(x, str) and re.search(r'[\u4e00-\u9fff]', x))
        
        # Detect email
        email_count = sum(1 for x in values if isinstance(x, str) and '@' in x)
        
        # Detect numbers
        numeric_count = sum(1 for x in values if isinstance(x, (int, float)))
        
        col_analyses.append({
            "col_index": c_idx,
            "non_empty_count": non_empty_count,
            "unique_count": len(unique_vals),
            "chinese_count": chinese_count,
            "email_count": email_count,
            "numeric_count": numeric_count,
            "sample": sample
        })
        
    for col in col_analyses:
        print(f"\nColumn {col['col_index']}:")
        print(f"  Non-empty rows: {col['non_empty_count']} / {total_rows}")
        print(f"  Unique values: {col['unique_count']}")
        print(f"  Chinese characters count: {col['chinese_count']}")
        print(f"  Email count: {col['email_count']}")
        print(f"  Numeric count: {col['numeric_count']}")
        print(f"  Sample: {col['sample']}")
        
except Exception as e:
    print(f"Error: {e}")
