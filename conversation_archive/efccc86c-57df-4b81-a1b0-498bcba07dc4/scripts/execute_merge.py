import openpyxl
import json
import urllib.request
import urllib.error
import os
from concurrent.futures import ThreadPoolExecutor, as_completed

project_id = "credit12345"
excel_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\2627學生名單.xlsx"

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
    # 1. Fetch current database
    print("Fetching current students from Firestore...")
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
                
    print(f"Loaded {len(current_students)} students from database.")
    current_map = {s["name"]: s for s in current_students}
    
    # 2. Parse new excel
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
            
    print(f"Parsed {len(new_students)} students from Excel.")
    new_student_nos = set(s["student_no"] for s in new_students)
    
    # 3. Formulate merge tasks
    students_to_upload = []
    
    # 3.1 Handle Excel roster (Matched & New)
    for s in new_students:
        s_no = s["student_no"]
        class_name = s["class"]
        year = get_year_by_class(class_name)
        
        if s_no in current_map:
            # Matched existing student: Retain points!
            existing = current_map[s_no]
            students_to_upload.append({
                "id": existing["id"],
                "name": s_no,
                "class": class_name,
                "year": year,
                "points": existing["points"],
                "redeemed": existing["redeemed"]
            })
        else:
            # Brand new student: Construct RFID card ID, start at 0
            new_card_id = "20" + str(s_no)[1:]
            students_to_upload.append({
                "id": new_card_id,
                "name": s_no,
                "class": class_name,
                "year": year,
                "points": 0,
                "redeemed": 0
            })
            
    # 3.2 Handle graduated/left students (not in new roster)
    grad_count = 0
    for s in current_students:
        if s["name"] not in new_student_nos and s["class"] != "TEST" and s["class"] != "已畢業":
            # Archive graduated student
            students_to_upload.append({
                "id": s["id"],
                "name": s["name"],
                "class": "已畢業",
                "year": "已畢業",
                "points": s["points"],
                "redeemed": s["redeemed"]
            })
            grad_count += 1
            
    print(f"Formulated {len(students_to_upload)} total update operations (Graduated archived: {grad_count}).")
    
    # 4. Perform Firestore writes using ThreadPoolExecutor for lightning speed!
    def upload_student(student):
        doc_id = student["id"]
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{doc_id}"
        
        payload = {
            "fields": {
                "id": {"stringValue": student["id"]},
                "name": {"stringValue": student["name"]},
                "class": {"stringValue": student["class"]},
                "points": {"integerValue": str(student["points"])},
                "redeemed": {"integerValue": str(student["redeemed"])},
                "year": {"stringValue": student["year"]}
            }
        }
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="PATCH")
        
        try:
            with urllib.request.urlopen(req) as response:
                return True, doc_id
        except urllib.error.HTTPError as e:
            return False, f"Failed {doc_id}: {e.read().decode('utf-8')}"
        except Exception as e:
            return False, f"Error {doc_id}: {str(e)}"

    print("Beginning lightning bulk write to Firestore...")
    success_count = 0
    fail_count = 0
    
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = {executor.submit(upload_student, s): s for s in students_to_upload}
        for future in as_completed(futures):
            success, info = future.result()
            if success:
                success_count += 1
            else:
                fail_count += 1
                if fail_count <= 5:
                    print(info)
                    
            completed = success_count + fail_count
            if completed % 100 == 0 or completed == len(students_to_upload):
                print(f"Progress: {completed}/{len(students_to_upload)} complete. Success: {success_count}, Fail: {fail_count}")
                
    print(f"\nFinal Sync Summary:\nSuccessfully Updated/Created: {success_count}\nFailed: {fail_count}")
    
except Exception as e:
    print(f"Error: {e}")
