import urllib.request
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

project_id = "credit12345"
base_url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students?pageSize=300"

documents = []
next_page_token = None

print("Querying Firestore REST API with pagination...")
while True:
    url = base_url
    if next_page_token:
        url += f"&pageToken={next_page_token}"
        
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            docs = data.get("documents", [])
            documents.extend(docs)
            print(f"Retrieved {len(docs)} documents. Cumulative: {len(documents)}")
            
            next_page_token = data.get("nextPageToken")
            if not next_page_token:
                break
    except Exception as e:
        print(f"Error querying Firestore: {e}")
        break

print(f"\nSuccessfully retrieved a total of {len(documents)} student documents from Firestore!")

class_counts = {}
for doc in documents:
    fields = doc.get("fields", {})
    cls_field = fields.get("class", {})
    cls = cls_field.get("stringValue", "Unknown")
    class_counts[cls] = class_counts.get(cls, 0) + 1
    
print("\nFirestore Class Student Counts:")
for cls in sorted(class_counts.keys()):
    print(f"Class {cls}: {class_counts[cls]} students")
