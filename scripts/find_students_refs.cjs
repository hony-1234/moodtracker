const fs = require('fs');
const path = require('path');
function searchDir(dir) {
  fs.readdirSync(dir).forEach(file => {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) {
      if (file !== 'node_modules' && file !== 'dist') searchDir(full);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js')) {
      const c = fs.readFileSync(full, 'utf8');
      if (c.includes("'students'") || c.includes('"students"')) {
        console.log(full);
      }
    }
  });
}
searchDir('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src');
