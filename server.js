// server.js — SSH Management Server
// Express + Socket.IO hub for real-time agent command control

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// Serve dashboard static files
app.use(express.static(path.join(__dirname, 'public')));

// ─── Connected agents registry ───────────────────────────────────────────────
// { socketId: { id, hostname, username, os, platform, connectedAt } }
const agents = {};

// ─── Broadcast updated agent list to all dashboard clients ───────────────────
function broadcastAgents() {
  io.emit('agents:list', Object.values(agents));
}

// ─── Socket.IO connection handler ────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // ── Send current agent list to newly connected client (dashboard) ────────
  socket.emit('agents:list', Object.values(agents));

  // ── Agent registers itself ──────────────────────────────────────────────
  socket.on('agent:register', (info) => {
    agents[socket.id] = {
      id: socket.id,
      hostname: info.hostname || 'Unknown',
      username: info.username || 'Unknown',
      os: info.os || 'Unknown',
      platform: info.platform || 'Unknown',
      connectedAt: new Date().toISOString()
    };
    console.log(`[Agent] Registered: ${agents[socket.id].username}@${agents[socket.id].hostname}`);
    broadcastAgents();
  });

  // ── Agent sends back command output ────────────────────────────────────
  socket.on('agent:output', (data) => {
    // data: { commandId, stdout, stderr, exitCode, async }
    io.emit('command:output', {
      agentId: socket.id,
      ...data
    });
  });

  // ── Dashboard sends command to one or all agents ────────────────────────
  // data: { targets: ['all'] or [socketId, ...], command: '...', commandId: '...' }
  socket.on('dashboard:sendCommand', (data) => {
    const { targets, command, commandId } = data;
    const isAsync = command.trim().toLowerCase().startsWith('async:');
    const cleanCommand = isAsync
      ? command.trim().slice(6).trim()
      : command.trim();

    const payload = { command: cleanCommand, commandId, async: isAsync };

    if (targets.includes('all')) {
      // Broadcast to all registered agents
      Object.keys(agents).forEach((agentId) => {
        io.to(agentId).emit('exec:command', payload);
      });
      console.log(`[CMD] Broadcast → all | async:${isAsync} | cmd: ${cleanCommand}`);
    } else {
      // Send to specific agents
      targets.forEach((agentId) => {
        if (agents[agentId]) {
          io.to(agentId).emit('exec:command', payload);
          console.log(`[CMD] → ${agents[agentId].username}@${agents[agentId].hostname} | async:${isAsync} | cmd: ${cleanCommand}`);
        }
      });
    }
  });

  // ── Disconnect: remove agent from registry ──────────────────────────────
  socket.on('disconnect', () => {
    if (agents[socket.id]) {
      console.log(`[-] Disconnected agent: ${agents[socket.id].username}@${agents[socket.id].hostname}`);
      delete agents[socket.id];
      broadcastAgents();
    } else {
      console.log(`[-] Disconnected dashboard: ${socket.id}`);
    }
  });
});

// ─── Start server ─────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║   SSH Management Server Running      ║`);
  console.log(`║   http://localhost:${PORT}               ║`);
  console.log(`╚══════════════════════════════════════╝\n`);
});
