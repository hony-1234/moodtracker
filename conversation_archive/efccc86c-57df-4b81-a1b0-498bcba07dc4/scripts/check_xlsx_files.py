import openpyxl
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')

# Search for Excel files in the project
excel_files = ["2627學生名單.xlsx", "credit account.xlsx"]

for filename in excel_files:
    filepath = os.path.join(r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system", filename)
    if not os.path.exists(filepath):
        print(f"File {filename} does not exist.")
        continue
    
    print(f"\nAnalyzing Excel file: {filename}...")
    try:
        wb = openpyxl.load_workbook(filepath, read_only=True)
        sheet = wb.active
        print(f"Active sheet: {sheet.title}")
        
        # Read rows
        rows = list(sheet.iter_rows(values_only=True))
        print(f"Total rows: {len(rows)}")
        
        # Print header
        if rows:
            headers = rows[0]
            print(f"Headers: {headers}")
            
            # Find class column. Let's find index where header matches "班別", "班級", "class", "Class"
            class_idx = -1
            for idx, h in enumerate(headers):
                if h and any(word in str(h).lower() for word in ["班別", "班級", "class"]):
                    class_idx = idx
                    break
            
            if class_idx != -1:
                print(f"Found class column at index {class_idx}: '{headers[class_idx]}'")
                class_counts = {}
                student_count = 0
                for row in rows[1:]:
                    cls = row[class_idx]
                    if cls:
                        cls_str = str(cls).strip()
                        class_counts[cls_str] = class_counts.get(cls_str, 0) + 1
                        student_count += 1
                
                print(f"Total non-empty student rows with class: {student_count}")
                print("Class student counts:")
                for cls in sorted(class_counts.keys()):
                    print(f"Class {cls}: {class_counts[cls]} students")
            else:
                print("Could not find class column in headers.")
    except Exception as e:
        print(f"Error reading {filename}: {e}")
