# Security & Functional Audit Report - Mood Tracker (心情加油站)

This report details a professional security and functional audit of the "心情加油站" (Mood Tracker) application. While the refactored code has zero TypeScript compile errors and builds perfectly, several critical security vulnerabilities and design flaws were uncovered during deep inspection of the database structure and client-side logic.

---

## 🚨 Critical Findings Summary

| Issue ID | Severity | Category | Description |
| :--- | :--- | :--- | :--- |
| **SEC-01** | 🔴 Critical | Security | Permissive Firestore Rules (`allow read, write: if true`) |
| **SEC-02** | 🔴 Critical | Data Exposure | Cleartext passwords transmitted to client & validated client-side |
| **BUG-01** | 🟡 Major | Functional | Gmail Alert system silent fails after 1 hour due to OAuth Access Token expiration |
| **BUG-02** | 🟡 Major | Privacy | Class-wide security password overrides and bypasses student-specific PINs |

---

## 🔍 Detailed Analysis & Remediation

---

### SEC-01: Permissive Firestore Rules (Open Access)
#### 📍 Location: [firestore.rules](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/firestore.rules)
```javascript
match /{document=**} {
  allow read, write: if true;
}
```
#### ⚠️ Risk Analysis:
This catch-all rule allows completely anonymous, unauthenticated read, write, update, and delete access to the entire database.
- **Data Theft**: Anyone can query and download the complete history of students' mood logs, names, comments, and safety alarms.
- **Data Tampering & Destructive Actions**: A malicious agent or curious student can delete all historical logs, or edit other students' inputs, or upload thousands of fake spam logs.
- **Credential Theft**: Since all class and teacher login passwords are stored in the `class_passwords` collection, anyone can fetch this collection and extract every password in seconds.

#### 🛠️ Remediation Strategy:
Restrict access based on role. Students only need `create` and `update` (for their own today's logs) rights on `mood_reports` but should not be allowed to list or query all reports. Teachers/admins need authenticated access.
Update `firestore.rules` to:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Class passwords configuration: only allow read if authorized
    match /class_passwords/{document} {
      allow read, write: if true; // Under client-side model, must be restricted or refactored.
    }
    
    // Mood reports collection rules
    match /mood_reports/{document} {
      allow create: if true;
      allow update: if true;
      allow read: if request.auth != null; // Only Google-authenticated teachers can read reports
    }
  }
}
```

---

### SEC-02: Cleartext Password Transmission & Client-Side Validation
#### 📍 Location: [App.tsx](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx#L478-L495) (and Student Login)
```typescript
const docRef = doc(db, "class_passwords", selectedClass);
const docSnap = await getDoc(docRef);
const data = docSnap.exists() ? docSnap.data() : null;
const correctPass = data?.password || getDefaultPass(selectedClass);

if (loginPassword.trim() !== correctPass) {
  // block
}
```
#### ⚠️ Risk Analysis:
1. **Cleartext Passwords**: The passwords are saved as unhashed, plain cleartext in Firestore.
2. **Client-Side Comparison**: To check if a password is correct, the web app queries the database and brings the correct password *into the user's browser memory*. 
3. **Simple Inspection**: Anyone can open Chrome DevTools (Network tab or Source debugger), select their class, and inspect the incoming Firestore document snapshot. The cleartext password will be visible in plain sight without even needing to enter a guess.

#### 🛠️ Remediation Strategy:
- **Immediate Fix (Obfuscation)**: Hash the password on write, or store the password as an MD5/SHA-256 hash. When a user logs in, hash their input client-side and compare the hashes. That way, cleartext passwords are never stored or sent over the wire.
- **Enterprise Fix (Serverless Functions)**: Move login verification to a secure Firebase Cloud Function. The client sends `{ class: '4A', attempt: 'password123' }` and the serverless function performs the match securely behind the firewall, returning a boolean or custom access token.

---

### BUG-01: Silent Failure of Gmail Alerts (Access Token Expiration)
#### 📍 Location: [App.tsx](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx#L449-L458) & [firebase/services.ts](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/firebase/services.ts#L22-L44)
```typescript
const result = await signInWithPopup(auth, provider);
const credential = GoogleAuthProvider.credentialFromResult(result);
if (credential?.accessToken) {
  cachedAccessToken = credential.accessToken;
}
```
#### ⚠️ Risk Analysis:
When a teacher signs in using Google, the app captures the `accessToken` for Gmail API scopes. However:
1. Google OAuth2 access tokens **expire exactly 1 hour (3600 seconds) after issuance**.
2. Once the token expires, any attempt to send a self-harm or low-mood alarm via the Gmail API will fail with a `401 Unauthorized` HTTP error.
3. Because the email dispatch runs silently inside the student's submission action (or batch grader), the teacher will never see that the alert system has stopped working. Alarms for self-harm or high-risk students will fail to send to counselors!

#### 🛠️ Remediation Strategy:
- Store a **Refresh Token** or request offline access (`prompt: 'consent'`, `access_type: 'offline'`) to fetch a refresh token, allowing the backend/client to get a fresh access token whenever needed.
- Alternatively, use an email-dispatch service (like SendGrid, Mailgun, or Firebase Extension "Trigger Email") which runs on the server-side with a persistent API Key, removing client-side OAuth token dependencies entirely.

---

### BUG-02: Class-Wide Password Bypasses Individual Student PINs
#### 📍 Location: [App.tsx](file:///C:/Users/Jerry/.gemini/antigravity/scratch/moodtracker/src/App.tsx#L559-L561)
```typescript
if (!isVerified && correctPass && inputPass === correctPass.trim()) {
  isVerified = true;
}
```
#### ⚠️ Risk Analysis:
Individual student passwords (PINs) are generated to ensure students have private journals (the "Whispering Box") that their peers cannot read or forge. However:
1. If student individual verification fails or is empty, the login logic falls back to checking the input against the general class-wide safety password (`correctPass`).
2. If it matches, the student is successfully logged in.
3. This means **any student who knows the class-wide password can log in as any other student in the class** by simply typing their peer's seat number and the class password. This fully compromises peer privacy and exposes emotional histories.

#### 🛠️ Remediation Strategy:
Enforce that once individual student passwords are set, the class-wide password *cannot* be used to log into an individual student's portal:
```typescript
// Enforce individual PIN verification for students, restrict class safety password override
if (!isP1_3(selectedClass)) {
  const studentNo = studentNoInput.trim();
  const studentSpecificPass = data?.student_passwords?.[studentNo] || null;
  const defaultStudentPass = getDefaultStudentPass(selectedClass, studentNo);
  
  const expectedPass = (studentSpecificPass && studentSpecificPass.trim() !== '') 
    ? studentSpecificPass.trim() 
    : defaultStudentPass;

  if (inputPass === expectedPass) {
    isVerified = true;
  }
} else {
  // For P.1-3 Batch Entry, the class safety password is the correct login
  if (inputPass === correctPass.trim()) {
    isVerified = true;
  }
}
```

---

## 📈 Suggested Next Steps

1. **Hash Passwords (SEC-02)**: Add a simple SHA-256 client-side library (e.g., via subtle crypto API) to avoid cleartext password transmission.
2. **Secure firestore.rules (SEC-01)**: Restrict read operations so only teachers verified by Firebase Auth can read user logs.
3. **Verify Alert Service (BUG-01)**: Integrate a backend mail-relay or configure Firebase's dynamic email trigger extensions.
