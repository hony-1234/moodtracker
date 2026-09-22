const fs = require('fs');

const indexPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\components\\Dashboards\\TeacherDashboard\\Index.tsx';

let content = fs.readFileSync(indexPath, 'utf8');

// 1. Remove imports if present
content = content.replace(/import\s*\{\s*getActiveMascot,\s*setActiveMascot,\s*subscribeActiveMascot,\s*MascotId\s*\}\s*from\s*['"][^'"]+['"];?\r?\n?/g, '');
content = content.replace(/import\s*\{\s*getPublicAssetUrl\s*\}\s*from\s*['"][^'"]+['"];?\r?\n?/g, '');

// 2. Remove state and methods
const stateStart = "// Mascot state";
const stateEnd = "setTimeout(() => setMascotUpdateMsg(null), 4000);\n  };";

if (content.includes(stateStart)) {
  const sIdx = content.indexOf(stateStart);
  const eIdx = content.indexOf(stateEnd);
  if (eIdx !== -1) {
    content = content.substring(0, sIdx) + content.substring(eIdx + stateEnd.length);
  }
}

// 3. Remove UI Block
const uiStart = "          {/* Integrated Campus Mascot Controller inside Safety Centre */}";
const uiEndMarker = "            </div>\n          </div>\n        </div>\n      )}";

// Let's find uiStart
if (content.includes(uiStart)) {
  const uStartIdx = content.indexOf(uiStart);
  // Find where the GCCPS alert section begins
  const nextSectionMarker = "      {/* === GCCPS AUTOMATED ALERTS SETTINGS === */}";
  const nextSectionIdx = content.indexOf(nextSectionMarker, uStartIdx);
  if (nextSectionIdx !== -1) {
    // Before nextSectionMarker, we just need `        </div>\n      )}\n\n`
    content = content.substring(0, uStartIdx) + "        </div>\n      )}\n\n" + content.substring(nextSectionIdx);
  }
}

fs.writeFileSync(indexPath, content, 'utf8');
console.log("TeacherDashboard/Index.tsx cleanly updated!");
