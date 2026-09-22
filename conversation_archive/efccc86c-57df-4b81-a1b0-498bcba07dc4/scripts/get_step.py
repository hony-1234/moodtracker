# -*- coding: utf-8 -*-
import json

log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\.system_generated\logs\transcript_full.jsonl"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\step_1031.txt"

with open(log_path, "r", encoding="utf-8") as f:
    for line in f:
        obj = json.loads(line)
        if obj.get("step_index") == 1030 or obj.get("step_index") == 1031 or obj.get("step_index") == 770:
            with open(out_path, "a", encoding="utf-8") as out:
                out.write(f"--- STEP {obj.get('step_index')} ---\n")
                out.write(json.dumps(obj, indent=2, ensure_ascii=False) + "\n\n")

print("Finished writing steps!")
