import openpyxl
import json
import urllib.request
import urllib.error

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"
project_id = "credit12345"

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
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    students = []
    for idx, r in enumerate(rows):
        if len(r) > 2 and r[1] is not None and r[2] is not None:
            card_id = str(r[1]).strip()
            student_no = str(r[2]).strip()
            class_name = str(r[3]).strip() if r[3] is not None else "1A"
            
            # Normalize class 5c to uppercase 5C
            if class_name == "5c":
                class_name = "5C"
                
            year = get_year_by_class(class_name)
            
            students.append({
                "id": card_id,
                "name": student_no,
                "class": class_name,
                "points": 0,
                "redeemed": 0,
                "year": year
            })
            
    print(f"Parsed {len(students)} students from Excel.")
    
    print("Uploading to Firestore via Google Cloud REST API...")
    success_count = 0
    fail_count = 0
    
    for i, s in enumerate(students):
        doc_id = s["id"]
        # Firestore REST API URL for document creation/update
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{doc_id}"
        
        # Build Firestore REST fields payload
        payload = {
            "fields": {
                "id": {"stringValue": s["id"]},
                "name": {"stringValue": s["name"]},
                "class": {"stringValue": s["class"]},
                "points": {"integerValue": "0"},
                "redeemed": {"integerValue": "0"},
                "year": {"stringValue": s["year"]}
            }
        }
        
        data = json.dumps(payload).encode("utf-8")
        
        # We use PATCH with override query param to create or merge the document
        req = urllib.request.Request(
            url + "?currentDocument.exists=false" if False else url, 
            data=data,
            headers={"Content-Type": "application/json"},
            method="PATCH"
        )
        
        try:
            with urllib.request.urlopen(req) as response:
                success_count += 1
        except urllib.error.HTTPError as e:
            # If it fails, print the error
            # Try again without strict options or log it
            fail_count += 1
            if fail_count <= 5:
                print(f"Failed to upload {doc_id}: {e.read().decode('utf-8')}")
                
        if (i + 1) % 50 == 0 or (i + 1) == len(students):
            print(f"Progress: {i + 1}/{len(students)} uploaded. Success: {success_count}, Fail: {fail_count}")
            
    print(f"\nFinal Seeding Report:\nTotal Records: {len(students)}\nUploaded Successfully: {success_count}\nFailed: {fail_count}")
    
except Exception as e:
    print(f"Error: {e}")
