const fs = require('fs');

const indexPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\components\\Dashboards\\TeacherDashboard\\Index.tsx';

let content = fs.readFileSync(indexPath, 'utf8');

// 1. Remove getActiveMascot, setActiveMascot, subscribeActiveMascot, MascotId import
content = content.replace(
  "import { getActiveMascot, setActiveMascot, subscribeActiveMascot, MascotId } from '../../../firebase/services';\n",
  ""
);
content = content.replace(
  "import { getActiveMascot, setActiveMascot, subscribeActiveMascot, MascotId } from '../../../firebase/services';",
  ""
);

// 2. Remove getPublicAssetUrl import if not needed
content = content.replace(
  "import { getPublicAssetUrl } from '../../../utils/assetHelper';\n",
  ""
);
content = content.replace(
  "import { getPublicAssetUrl } from '../../../utils/assetHelper';",
  ""
);

// 3. Remove mascot states and handlers
const mascotLogicRegex = /\s*\/\/ Mascot state\s*const \[currentMascot, setCurrentMascot\] = useState<MascotId>\('enen'\);\s*const \[mascotUpdateMsg, setMascotUpdateMsg\] = useState<string \| null>\(null\);[\s\S]*?setTimeout\(\(\) => setMascotUpdateMsg\(null\), 4000\);\s*};/m;

content = content.replace(mascotLogicRegex, '');

// 4. Remove the mascot UI block
const mascotUiRegex = /\s*{\/\* Integrated Campus Mascot Controller inside Safety Centre \*\/}[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*(?=\s*<\/div>\s*<div)/m;

// Let's do a more precise replacement of the UI block
const startMarker = "          {/* Integrated Campus Mascot Controller inside Safety Centre */}";
const endMarker = "          </div>\n        </div>\n      )}";

if (content.includes(startMarker)) {
  const startIndex = content.indexOf(startMarker);
  const searchSlice = content.substring(startIndex);
  // We want to remove from startMarker up to just before the closing </div>\n      )} of the outer container
  const targetEndStr = "        </div>\n      )}";
  const endIndex = content.indexOf(targetEndStr, startIndex);
  if (endIndex !== -1) {
    content = content.substring(0, startIndex) + content.substring(endIndex);
  }
}

fs.writeFileSync(indexPath, content, 'utf8');
console.log("TeacherDashboard/Index.tsx mascot controller removed successfully!");
