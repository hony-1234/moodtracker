const fs = require('fs');
const path = require('path');
const file = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/firebase/services.ts');
let content = fs.readFileSync(file, 'utf8');

const target = `    case 'auth/user-disabled':
      return '此帳號已被管理員停用，請聯繫學校管理員。';
 * Sign in using Google / Gmail OAuth Popup`;

const replacement = `    case 'auth/user-disabled':
      return '此帳號已被管理員停用，請聯繫學校管理員。';
    case 'auth/too-many-requests':
      return '登入失敗次數過多，系統已暫時鎖定，請稍後再試。';
    case 'auth/network-request-failed':
      return '網路連線失敗，請檢查網路狀態。';
    case 'auth/popup-closed-by-user':
      return 'Google 登入視窗已關閉，請重新點擊進行驗證。';
    case 'auth/cancelled-popup-request':
      return '已取消先前的登入請求。';
    case 'auth/unauthorized-domain': {
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '當前網域';
      return \`⚠️ 當前網域 [ \${currentHost} ] 尚未在 Firebase 授權網域清單中。請在 Firebase Console > Authentication > 設定 > 授權網域中加入「\${currentHost}」。\`;
    }
    default:
      return error?.message || '身份驗證失敗，請重試。';
  }
};

/**
 * Sign in using Google / Gmail OAuth Popup`;

content = content.replace(target, replacement);
fs.writeFileSync(file, content, 'utf8');
console.log('Successfully restored services.ts!');
