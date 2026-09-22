import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\walkthrough.md"

if os.path.exists(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    count = content.count("能量星")
    if count > 0:
        new_content = content.replace("能量星", "積點")
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Replaced {count} instances in walkthrough.md!")
    else:
        print("No instances found in walkthrough.md!")
else:
    print("walkthrough.md not found!")
