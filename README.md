# SSH Control Center

A real-time SSH command management system with a beautiful web dashboard.

## 📁 Structure

```
Project-virus2/
├── server.js           # Main server (Node.js + Socket.IO)
├── package.json
├── .env.example        # Copy to .env and edit
├── public/
│   ├── index.html      # Web dashboard (3-screen UI)
│   ├── style.css
│   └── app.js
└── agent/
    ├── agent.py        # Python agent (run on target machine)
    └── requirements.txt
```

## 🚀 Quick Start

### 1. Start the Server

```bash
cd Project-virus2
npm install
node server.js
```

Open **http://localhost:3000** in your browser.

### 2. Start the Agent (on target machine)

```bash
cd Project-virus2/agent
pip install -r requirements.txt
python agent.py --server http://SERVER_IP:3000
```

The agent will appear in the dashboard automatically.

---

## 🖥️ Dashboard Flow

1. **Language Screen** — choose English or Russian
2. **Agent Selection** — click agent cards to select (one or multiple), then click "Connect →"
3. **SSH Terminal** — run commands, see real-time output

---

## ⚡ Async Mode

To launch an application **without the SSH session hanging**, use the `async:` prefix:

| Type | Example |
|------|---------|
| Regular command | `whoami` |
| Launch app (async) | `async: notepad.exe` |
| Launch app (async) | `async: firefox` |

You can also enable the **Async toggle** switch in the terminal UI — it automatically adds `async:` to any command you run.

---

## 🔑 Features

- 🌐 Language selector: **English / Russian**
- 📡 Real-time agent list (auto-updates on connect/disconnect)
- ✅ Select **one** agent or **all** agents
- ⚡ `async:` prefix for non-blocking app launches
- 📜 Command history (↑↓ arrow keys)
- 🚀 Quick command buttons: `whoami`, `hostname`, `ipconfig`, `dir`, `ps`, `uptime`
- 🖥️ Terminal output shows agent hostname, stdout, stderr, exit code
