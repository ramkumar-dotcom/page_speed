# ⚡ SpeedBoost - Website Performance Optimization Platform

SpeedBoost is a complete platform for improving website loading speeds. It consists of:

1. **Platform (Frontend)** - React-based dashboard for user management and configuration
2. **API (Backend)** - Node.js server with SQLite database
3. **Tool Script** - Injectable JavaScript for website optimization

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### 1. Start the Backend Server

```bash
cd backend
npm install
npm run dev
```

The API server will start at `http://localhost:5001`

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will start at `http://localhost:5173`

### 3. Usage

1. Open `http://localhost:5173` in your browser
2. Sign up for a new account
3. Go to the **Integration** page to get your script tag
4. Add the script tag to your website's `<head>` section
5. Configure optimization settings from the **Settings** page

## 📁 Project Structure

```
speedboost/
├── backend/                    # Node.js API Server
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js    # SQLite database configuration
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── settingsController.js
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT authentication middleware
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Settings.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── settings.js
│   │   │   └── tool.js
│   │   └── server.js          # Express server entry point
│   ├── data/                   # SQLite database storage
│   ├── package.json
│   └── .env
│
├── frontend/                   # React Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Settings.jsx
│   │   │   └── Integration.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
│
└── tool/                       # Optimization Script & Demo
    ├── speedboost.js          # Main optimization script
    ├── demo.html              # Heavy demo page for testing
    └── package.json           # Run `npm run serve` for local server
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/regenerate-api-key` - Generate new API key

### Settings
- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings
- `GET /api/settings/script-status` - Get script activity status (based on pings)
- `POST /api/settings/verify-installation` - Verify script installation (fetches website)
- `GET /api/settings/public?key=API_KEY` - Get settings (for tool script)

### Tool
- `GET /api/tool/speedboost.js?key=API_KEY` - Get optimization script
- `GET /api/tool/demo?key=API_KEY` - Get demo page with settings pre-loaded
- `POST /api/tool/ping` - Script ping endpoint (called by tool to report status)

## ⚙️ Configuration Options

| Setting | Description | Default |
|---------|-------------|---------|
| `enabled` | Master switch for all optimizations | `true` |
| `lazyLoadImages` | Lazy load images | `true` |
| `lazyLoadVideos` | Lazy load videos and iframes | `true` |
| `deferJs` | Defer non-critical JavaScript | `false` |
| `scriptWhitelist` | Scripts to exclude from deferring | `[]` |
| `preconnectOrigins` | Origins to preconnect | `[]` |
| `cacheDuration` | Config cache duration (seconds) | `3600` |

## 📜 Defer JavaScript Feature

The **Defer JavaScript** feature improves initial page load by delaying the execution of JavaScript files until after the page has rendered.

### How It Works

1. SpeedBoost intercepts scripts as they're added to the DOM using a MutationObserver
2. Matched scripts are blocked from executing (type changed to `text/speedboost-blocked`)
3. After the page loads, scripts are executed in order

### Script Whitelist

Some scripts are critical and shouldn't be deferred. Use the **Script Whitelist** to exclude them:

**Pattern examples:**
- `jquery` - Matches any URL containing "jquery"
- `*analytics*` - Wildcard match for analytics scripts
- `cdn.example.com` - Match scripts from a specific CDN

**Automatically excluded:**
- SpeedBoost's own script
- Scripts with `data-speedboost-ignore` attribute
- Scripts that are already `async` or `defer`
- Scripts with `type="module"` (already deferred by nature)
- Inline scripts (no `src`)

### Important Notes

⚠️ **SpeedBoost script must be the FIRST script in your `<head>` tag** for defer to work properly:

```html
<head>
  <!-- SpeedBoost MUST be first! -->
  <script src="https://yourserver.com/api/tool/speedboost.js?key=YOUR_KEY"></script>
  
  <!-- Other scripts will be deferred -->
  <script src="jquery.min.js"></script>
  <script src="app.js"></script>
</head>
```

If SpeedBoost loads after other scripts, it cannot defer them.

## 🛠️ Development

### Backend Development

```bash
cd backend
npm run dev    # Start with auto-reload
```

### Frontend Development

```bash
cd frontend
npm run dev    # Start Vite dev server
```

### Testing the Tool

The `tool/` directory includes a script-heavy demo page that simulates a real website with performance issues.

**Start the servers:**

```bash
# Terminal 1 - Backend API (serves the demo page too)
cd backend && npm run dev

# Terminal 2 - Frontend Dashboard  
cd frontend && npm run dev
```

The demo page is now served directly from the backend at `/api/tool/demo?key=YOUR_KEY`, so no separate server is needed!

**Test flow:**
1. Sign up at http://localhost:5173
2. Go to **Playground** from the navigation menu
3. Toggle settings on the left panel
4. Click **"Reload Demo"** to see your changes in action
5. The demo is embedded directly in the dashboard - no separate server needed!

**Demo page features:**
- 10+ render-blocking scripts (jQuery, Lodash, Bootstrap, etc.)
- Multiple CSS frameworks (Bootstrap, Font Awesome, AOS)
- 14+ high-resolution images
- 2 embedded videos (YouTube, Vimeo)
- Simulated analytics scripts
- Heavy synchronous JavaScript computations
- Third-party widgets

## 🧪 Playground

The platform includes a built-in **Playground** where users can test their SpeedBoost settings:

- **Embedded Demo**: A script-heavy demo page is embedded in the dashboard
- **Live Settings Panel**: Toggle optimization settings on the left side
- **Instant Feedback**: Click "Reload Demo" to see changes immediately
- **No Setup Required**: Demo is served directly from the backend

Access via: Dashboard → Playground (in navigation menu)

## 📡 Script Status Verification

The platform includes a built-in script verification system with **two methods**:

### 1. Instant Verification (Recommended)
Click **"Verify Now"** on the Dashboard to immediately check if the script is installed:
- Backend fetches your website and checks for the script tag
- Works instantly without waiting for visitors
- Shows clear status: ✅ Installed, ⚠️ Wrong Key, ❌ Not Found

### 2. Activity Monitoring
The script sends "pings" to track ongoing activity:
- 🟢 **Active**: Script pinged in the last 5 minutes
- 🟡 **Recent**: Script pinged recently  
- 🟠 **Inactive**: Script hasn't pinged in over an hour
- 🔴 **Stale**: Script hasn't pinged in over 24 hours
- ⚪ **No Activity**: No pings received yet

### Dashboard Stats
- Total pings received
- Pings in the last 24 hours
- Unique domains where the script is installed
- Last ping time and location

## 📝 Environment Variables

### Backend (.env)
```
PORT=5000
JWT_SECRET=your-secret-key
NODE_ENV=development
```

## 🔐 Security

- Passwords are hashed using bcrypt
- JWT tokens expire after 7 days
- API keys are unique per user
- CORS is configured for local development

## 📄 License

MIT