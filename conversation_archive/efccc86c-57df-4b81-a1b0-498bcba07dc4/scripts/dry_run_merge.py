import openpyxl
import json
import urllib.request
import os

project_id = "credit12345"
excel_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\2627學生名單.xlsx"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\dry_run_report.txt"

def get_year_by_class(class_name):
    first_char = class_name[0] if class_name else ""
    if first_char == "1": return "一年級"
    elif first_char == "2": return "二年級"
    elif first_char == "3": return "三年級"
    elif first_char == "4": return "四年級"
    elif first_char == "5": return "五年級"
    elif first_char == "6": return "六年級"
    else: return "其他"

try:
    # 1. Fetch ALL current students from Firestore (handling pagination)
    print("Fetching current students from Firestore (handling pagination)...")
    current_students = []
    page_token = ""
    
    while True:
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students?pageSize=300"
        if page_token:
            url += f"&pageToken={page_token}"
            
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as response:
            res_data = json.loads(response.read().decode("utf-8"))
            if "documents" in res_data:
                for doc in res_data["documents"]:
                    fields = doc["fields"]
                    s_id = fields["id"]["stringValue"]
                    s_name = fields["name"]["stringValue"]
                    s_class = fields["class"]["stringValue"]
                    s_points = int(fields["points"]["integerValue"])
                    s_redeemed = int(fields["redeemed"].get("integerValue", 0))
                    s_year = fields["year"]["stringValue"]
                    
                    current_students.append({
                        "id": s_id,
                        "name": s_name,
                        "class": s_class,
                        "points": s_points,
                        "redeemed": s_redeemed,
                        "year": s_year
                    })
            
            page_token = res_data.get("nextPageToken", "")
            if not page_token:
                break
                
    print(f"Fetched {len(current_students)} current students from Firestore.")
    
    # Map current students by name (student_no)
    current_map = {s["name"]: s for s in current_students}
    
    # 2. Parse new Excel
    wb = openpyxl.load_workbook(excel_path, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    new_students = []
    for r in rows[1:]:
        if len(r) >= 3 and r[2] is not None:
            class_name = str(r[0]).strip()
            class_num = str(r[1]).strip()
            student_no = str(r[2]).strip()
            new_students.append({
                "class": class_name,
                "class_num": class_num,
                "student_no": student_no
            })
            
    print(f"Parsed {len(new_students)} students from the new Excel roster.")
    
    # Dry-run merge analysis
    matched_count = 0
    new_count = 0
    graduated_students = []
    
    new_student_nos = set(s["student_no"] for s in new_students)
    
    for s in new_students:
        s_no = s["student_no"]
        if s_no in current_map:
            matched_count += 1
        else:
            new_count += 1
            
    for s in current_students:
        if s["name"] not in new_student_nos and s["class"] != "TEST":
            graduated_students.append(s)
            
    # Write report to UTF-8 file
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("Dry-Run Merge Analysis Report:\n")
        f.write(f"Total Current Students in Database: {len(current_students)}\n")
        f.write(f"Total Students in New Excel Roster: {len(new_students)}\n\n")
        f.write(f"Matched & Class-Updated Students (Points Retained): {matched_count}\n")
        f.write(f"Brand New Students (Enrolled, starting at 0): {new_count}\n")
        f.write(f"Graduated/Left Students (To be marked as '已畢業'): {len(graduated_students)}\n\n")
        
        if graduated_students:
            f.write("Sample of Graduated/Left Students:\n")
            for s in graduated_students[:20]:
                f.write(f"  - Card: {s['id']}, Username: {s['name']}, Last Class: {s['class']}, Current Points: {s['points']}\n")
                
    print("SUCCESS")
except Exception as e:
    print(f"Error: {e}")
