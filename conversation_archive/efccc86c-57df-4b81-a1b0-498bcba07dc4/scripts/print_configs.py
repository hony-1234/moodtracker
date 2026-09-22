# -*- coding: utf-8 -*-
import re

with open(r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\firebase_credentials.txt", "r", encoding="utf-8") as f:
    content = f.read()

# Search for any project configs
pattern = r'(apiKey|projectId|appId):\s*"([^"]+)"'
matches = re.findall(pattern, content)

configs = set()
for k, v in matches:
    configs.add((k, v))

for k, v in sorted(configs):
    print(f"{k}: {v}")
