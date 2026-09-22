const fs = require('fs');

const teacherLoginPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\components\\Portals\\TeacherLogin.tsx';

let content = fs.readFileSync(teacherLoginPath, 'utf8');

// 1. Remove getDefaultPass import
content = content.replace("import { getDefaultPass } from '../../utils/dateHelpers';\n", "");
content = content.replace("import { getDefaultPass } from '../../utils/dateHelpers';", "");

// 2. Remove defaultPassHint variable
content = content.replace(/\s*const defaultPassHint = selectedClass \? getDefaultPass\(selectedClass\) : '4a4a';\n/, "\n");

// 3. Update error message
content = content.replace(
  "setErrorMsg(`請輸入 ${selectedClass} 班密碼（預設為 ${defaultPassHint}）！`);",
  "setErrorMsg(`請輸入 ${selectedClass} 班安全密碼！`);"
);

// 4. Update helper note under password input
content = content.replace(
  "💡 密碼不區分大小寫（英文大小寫皆可接受）。",
  "🔒 請輸入學校配置之班級專屬安全密碼；若忘記密碼請聯絡系統管理員。"
);

fs.writeFileSync(teacherLoginPath, content, 'utf8');

console.log("TeacherLogin.tsx updated successfully without password hints!");
