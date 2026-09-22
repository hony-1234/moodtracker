const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/components/Dashboards/TeacherDashboard/Index.tsx');
let content = fs.readFileSync(targetFile, 'utf8');

// Normalize to LF for replacement
const isCRLF = content.includes('\r\n');
let normalized = content.replace(/\r\n/g, '\n');

const targetSnippet = `  currentEditClass,
  setCurrentEditClass,
  handleSavePasswords,
  handleSaveStudentPasswords,
      setOauthClientSecret(gmailCredentials.client_secret || '');
    }
  }, [gmailCredentials]);`;

const replacementSnippet = `  currentEditClass,
  setCurrentEditClass,
  handleSavePasswords,
  handleSaveStudentPasswords,
  isSavingPass,

  // AuditLogs child props
  loginHistory,
  handleRefreshLogs,
}) => {
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [showOauthSettings, setShowOauthSettings] = useState(false);
  const [comprehensiveReportStudent, setComprehensiveReportStudent] = useState<string | null>(null);

  // Sync inputs with gmailCredentials prop when loaded
  useEffect(() => {
    if (gmailCredentials) {
      setOauthClientId(gmailCredentials.client_id || '');
      setOauthClientSecret(gmailCredentials.client_secret || '');
    }
  }, [gmailCredentials]);`;

if (normalized.includes(targetSnippet)) {
  normalized = normalized.replace(targetSnippet, replacementSnippet);
  const finalContent = isCRLF ? normalized.replace(/\n/g, '\r\n') : normalized;
  fs.writeFileSync(targetFile, finalContent, 'utf8');
  console.log('TeacherDashboard/Index.tsx successfully restored with CRLF!');
} else {
  console.error('Target snippet not found in normalized content');
}
