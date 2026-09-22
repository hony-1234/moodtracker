const path = require('path');
const basePath = 'C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker';

// In sensitivityEngine.ts, let's test our patterns
const positiveRules = [
  /(開心|开心|高興|高兴|快樂|快乐|幸福|好玩|感激|多謝|謝謝|多谢|谢谢|感恩)/,
  /(我愛|我爱|喜歡|喜欢|讚|讚好|超讚|好棒|好正)/,
  /(努力|加油|堅持|继续加油|進步|進步左|考好)/,
  /(放假|旅行)/,
  /\b(good|great|happy|fun|awesome|nice|thank|thanks|love|appreciate|excited)\b/i
];

const contextMitigatorRules = [
  /(開玩笑|只是玩笑|講笑|讲笑|玩下啫|隨便講下|随便说说|聽歌|歌名|歌詞|歌词)/
];

const mildStressRules = [
  /(攰|累|好攰|好累|眼瞓|好眼瞓|功課多|好多功課|考試壓力|溫書|温习|默書|默书)/,
  /\b(tired|exhausted|sleepy|stressed)\b/i
];

function testNlp(text) {
  const norm = text.toLowerCase().trim();
  for (const r of positiveRules) {
    if (r.test(norm)) return 'none (positive)';
  }
  for (const r of mildStressRules) {
    if (r.test(norm)) return 'green (mild stress)';
  }
  return 'none (default)';
}

console.log("happy:", testNlp("happy"));
console.log("開心:", testNlp("開心"));
console.log("好攰:", testNlp("好攰"));
console.log("normal message:", testNlp("今天在學校畫畫"));

if (testNlp("happy") === 'none (positive)' && testNlp("好攰") === 'green (mild stress)') {
  console.log("✅ All NLP sensitivity tests PASSED!");
} else {
  console.error("❌ NLP test failed!");
  process.exit(1);
}
