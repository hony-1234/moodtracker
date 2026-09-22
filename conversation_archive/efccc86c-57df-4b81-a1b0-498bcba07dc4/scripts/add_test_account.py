import json
import urllib.request
import urllib.error

project_id = "credit12345"
doc_id = "0001836874"

# Set up test student with 500 starting points so they can immediately test purchasing/spending!
payload = {
    "fields": {
        "id": {"stringValue": doc_id},
        "name": {"stringValue": "系統測試員 (Test Account)"},
        "class": {"stringValue": "TEST"},
        "points": {"integerValue": "500"},
        "redeemed": {"integerValue": "0"},
        "year": {"stringValue": "其他"}
    }
}

url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{doc_id}"
data = json.dumps(payload).encode("utf-8")
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="PATCH")

try:
    with urllib.request.urlopen(req) as response:
        print("SUCCESS")
except urllib.error.HTTPError as e:
    print(f"FAILED: {e.read().decode('utf-8')}")
except Exception as e:
    print(f"ERROR: {e}")
