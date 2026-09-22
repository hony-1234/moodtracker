import os

file_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Replace nameStyle color in leaderboard grids
content = content.replace('nameStyle = "color: #fff; font-weight: 700;";', 'nameStyle = "color: var(--text-main); font-weight: 700;";')
content = content.replace('nameStyle = "color: #fff; font-weight: 600;";', 'nameStyle = "color: var(--text-main); font-weight: 600;";')

# 2. Replace color: #fff in podium-name styles
content = content.replace('class="podium-name" style="font-weight: 700; color: #fff; font-size: 14px;', 'class="podium-name" style="font-weight: 700; color: var(--text-main); font-size: 14px;')
content = content.replace('class="podium-name" style="font-weight: 800; color: #fff; font-size: 16px;', 'class="podium-name" style="font-weight: 800; color: var(--text-main); font-size: 16px;')
content = content.replace('class="podium-name" style="font-weight: 700; color: #fff; font-size: 13px;', 'class="podium-name" style="font-weight: 700; color: var(--text-main); font-size: 13px;')

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Success! Replaced all unreadable white leaderboard names with var(--text-main)")
