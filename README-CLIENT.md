# VyaparFlow - Business Management System

## 🚀 Quick Start Guide

### For Clients - How to Run the Application

**SIMPLE METHOD: Just double-click the file below**

```
📁 start-vyapar.bat
```

That's it! The application will start automatically.

---

## 📋 What You Need

1. **Windows Computer** (Windows 7 or later)
2. **Node.js** installed (if not installed, download from [nodejs.org](https://nodejs.org))
3. **Internet connection** (only for first-time setup)

---

## 🎯 How to Use

### Step 1: Start the Application
1. Double-click `start-vyapar.bat`
2. Wait for the application to start (30-60 seconds)
3. **The web application will automatically open in your default browser**
4. If it doesn't open automatically, go to the URL shown in the command window

### Step 2: Use VyaparFlow
- **Add Clients**: Manage customer information
- **Manage Stock**: Track inventory items
- **Create Bills**: Generate invoices and bills
- **Track Payments**: Record customer payments
- **View Dashboard**: See business metrics

### Step 3: Stop the Application
- Go back to the black command window
- Press any key to stop the application

---

## 💾 Data Storage

- **All your data is saved automatically**
- **Data persists after closing/reopening the app**
- **Database file**: `vyapar-backend/vyapar.db`
- **Backup this file** to keep your data safe

---

## 🌐 Access URLs

When running:
- **Main Application**: http://localhost:8080
- **API Backend**: http://localhost:3003

---

## ❓ Troubleshooting

### Problem: "Node.js is not installed"
**Solution**: Download and install Node.js from https://nodejs.org

### Problem: Application won't start
**Solution**: 
1. Close all browser windows
2. Run `start-vyapar.bat` again
3. Wait longer for startup (up to 2 minutes)

### Problem: Browser doesn't open automatically
**Solution**:
1. Look at the command window for the URL (usually http://localhost:8080)
2. Copy and paste this URL into your browser
3. The application tries multiple methods to open your browser automatically

### Problem: Can't access the website
**Solution**:
1. Check if the black command window is still open
2. Try refreshing your browser
3. Go to http://localhost:8080 manually

### Problem: Data disappeared
**Solution**: 
- Your data is stored in `vyapar-backend/vyapar.db`
- If this file exists, your data is safe
- Restart the application using `start-vyapar.bat`

---

## 📞 Support

If you need help:
1. Check that `start-vyapar.bat` is in the same folder as `vyapar-backend` and `vyapar-flow-main`
2. Make sure you have internet connection for first-time setup
3. Contact your developer for technical support

---

## 📁 File Structure

```
VyaparFlow/
├── start-vyapar.bat          ← Double-click this file
├── vyapar-backend/           ← Backend server files
│   └── vyapar.db            ← Your database (backup this!)
├── vyapar-flow-main/         ← Frontend web files
└── README-CLIENT.md          ← This file
```

---

## ⚠️ Important Notes

1. **Keep the command window open** while using the application
2. **Don't delete** the `vyapar.db` file (your data is stored here)
3. **Backup** the `vyapar.db` file regularly
4. **Close the application properly** by pressing any key in the command window

---

## 🎉 Enjoy VyaparFlow!

Your business management system is ready to use. All features work offline after the initial setup.