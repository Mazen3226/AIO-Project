# GitHub Repository & Credentials Configuration

This document contains repository links, authentication methods, and setup guides for the **STA × AIO SignSpeaker Project**.

---

## 📌 Repository Information

- **Project Name:** STA × AIO SignSpeaker Project
- **Owner / Username:** `mo7amedmaher28-byte`
- **Repository Name:** `STA-AIO-SignSpeaker-project`

### Remote URLs:
- **HTTPS URL:**
  ```text
  https://github.com/mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
  ```
- **SSH URL:**
  ```text
  git@github.com:mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
  ```

---

## 🔑 Authentication Options

### Option 1: SSH Authentication (Recommended)

1. **Check for existing SSH keys:**
   ```bash
   ls -la ~/.ssh
   ```
2. **Generate a new SSH key (if not already created):**
   ```bash
   ssh-keygen -t ed25519 -C "mo7amedmaher28@gmail.com"
   ```
3. **Copy your public key to clipboard:**
   ```powershell
   Get-Content ~/.ssh/id_ed25519.pub | Set-Clipboard
   ```
4. **Add to GitHub:**
   - Go to [GitHub Settings → SSH and GPG keys](https://github.com/settings/keys)
   - Click **New SSH Key**, paste your key, and save.
5. **Set Git remote to SSH:**
   ```bash
   git remote set-url origin git@github.com:mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
   ```
6. **Test connection:**
   ```bash
   ssh -T git@github.com
   ```

---

### Option 2: HTTPS Authentication (with Personal Access Token)

1. **Generate a Personal Access Token (Classic):**
   - Go to [GitHub Settings → Developer Settings → Personal access tokens → Tokens (classic)](https://github.com/settings/tokens)
   - Click **Generate new token (classic)**.
   - Select scopes: `repo` (Full control of private repositories).
   - Copy the generated token (`ghp_...`).
2. **Set Git remote to HTTPS:**
   ```bash
   git remote set-url origin https://github.com/mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
   ```
3. **Pushing:**
   - When prompted for **Password**, paste your **Personal Access Token** (not your GitHub account password).
   - Git Credential Manager will cache this token securely in the Windows Credential Store.

---

## 🚀 Quick Commands

### Check Current Remote:
```bash
git remote -v
```

### Switch to SSH Remote:
```bash
git remote set-url origin git@github.com:mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
```

### Switch to HTTPS Remote:
```bash
git remote set-url origin https://github.com/mo7amedmaher28-byte/STA-AIO-SignSpeaker-project.git
```

### Push to Main Branch:
```bash
git branch -M main
git push -u origin main
```
