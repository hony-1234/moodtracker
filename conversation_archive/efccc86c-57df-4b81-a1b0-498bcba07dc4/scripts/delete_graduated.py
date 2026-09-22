import json
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

project_id = "credit12345"

try:
    # 1. Fetch current students from Firestore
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
                    
                    current_students.append({
                        "id": s_id,
                        "name": s_name,
                        "class": s_class
                    })
            page_token = res_data.get("nextPageToken", "")
            if not page_token:
                break
                
    print(f"Loaded {len(current_students)} current students from the database.")
    
    # 2. Identify students with class "已畢業"
    graduated_ids = [s["id"] for s in current_students if s["class"] == "已畢業"]
    print(f"Found {len(graduated_ids)} graduated students to remove.")
    
    if not graduated_ids:
        print("No graduated students found. Deletion complete.")
        exit(0)
        
    # 3. Perform deletes in parallel for speed!
    def delete_student(doc_id):
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{doc_id}"
        req = urllib.request.Request(url, method="DELETE")
        try:
            with urllib.request.urlopen(req) as response:
                return True, doc_id
        except urllib.error.HTTPError as e:
            return False, f"Failed {doc_id}: {e.read().decode('utf-8')}"
        except Exception as e:
            return False, f"Error {doc_id}: {str(e)}"
            
    print(f"Beginning lightning deletion of {len(graduated_ids)} graduated students...")
    success_count = 0
    fail_count = 0
    
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = {executor.submit(delete_student, d_id): d_id for d_id in graduated_ids}
        for future in as_completed(futures):
            success, info = future.result()
            if success:
                success_count += 1
            else:
                fail_count += 1
                if fail_count <= 5:
                    print(info)
                    
            completed = success_count + fail_count
            if completed % 50 == 0 or completed == len(graduated_ids):
                print(f"Progress: {completed}/{len(graduated_ids)} complete. Deleted: {success_count}, Failed: {fail_count}")
                
    print(f"\nFinal Deletion Report:\nSuccessfully Deleted: {success_count}\nFailed: {fail_count}")
    
except Exception as e:
    print(f"Error: {e}")
