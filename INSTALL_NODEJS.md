# Install Node.js - Quick Guide

Your mobile app needs Node.js to run. Here's how to install it:

## Option 1: Direct Download (Recommended - 5 minutes)

1. **Download Node.js LTS:**
   👉 https://nodejs.org/en/download/

2. **Run the installer:**
   - Click "Download" for Windows
   - Run the `.msi` file
   - Click "Next" through the installer
   - **Important:** Keep the option "Add to PATH" checked
   - Click "Install"

3. **Verify installation:**
   - Open a **new** Command Prompt or PowerShell
   - Type: `node --version`
   - You should see: `v20.x.x` or similar

## Option 2: Using Chocolatey (If you have it)

```powershell
choco install nodejs-lts
```

## Option 3: Using winget (Windows Package Manager)

```powershell
winget install OpenJS.NodeJS.LTS
```

## After Installation

Once Node.js is installed, come back to Claude Code and tell me:
**"Node.js is installed"**

I'll then:
1. Install the mobile app dependencies
2. Start the Expo development server
3. Give you a localhost URL to view your app!

## Quick Test

After installation, open a **NEW** terminal and run:
```bash
node --version
npm --version
```

Both commands should show version numbers.

---

**Note:** If commands don't work, close all terminal windows and open a new one. The PATH needs to refresh.
