import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data.json");

function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    } catch (e) {
      console.error("Error loading data:", e);
    }
  }
  return null;
}

function saveData(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Error saving data:", e);
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  const persisted = loadData();

  // Store current state to sync new clients
  let currentSignals: any[] = persisted?.signals || [];
  let currentEdu: any[] = persisted?.edu || [
    { id: '1', title: 'Forex Basics', type: 'video', url: 'https://www.youtube.com/embed/qW-vX_0756U', description: 'Learn the fundamentals of Forex trading.', timestamp: Date.now() },
    { id: '2', title: 'Risk Management', type: 'article', description: 'How to protect your capital while trading.', timestamp: Date.now() }
  ];
  let currentLogs: any[] = persisted?.logs || [];
  let currentUsers: any[] = persisted?.users || [
    { id: 'user1', name: 'Mushfiq Trader', email: 'mushfiq@example.com', status: 'approved', lastActive: Date.now(), joinDate: Date.now() - 86400000 * 10 },
    { id: 'user2', name: 'Alex Forex', email: 'alex@example.com', status: 'approved', lastActive: Date.now() - 3600000, joinDate: Date.now() - 86400000 * 5 },
    { id: 'user3', name: 'Sarah Pip', email: 'sarah@example.com', status: 'blocked', lastActive: Date.now() - 86400000, joinDate: Date.now() - 86400000 * 2 }
  ];
  let currentTickets: any[] = persisted?.tickets || [
    { id: 't1', userId: 'user1', userName: 'Mushfiq Trader', subject: 'Withdrawal Issue', status: 'open', messages: [{ sender: 'user', text: 'I am having trouble with my withdrawal.', timestamp: Date.now() - 3600000 }] }
  ];
  let scheduledSignals: any[] = persisted?.scheduled || [];
  let currentMessages: any[] = persisted?.messages || [];
  let currentBroadcast: any = persisted?.broadcast || null;
  let pairStats: Record<string, number> = persisted?.pairStats || {};

  // Map<signalId, Map<userId, reactionType>>
  const userReactions = new Map<string, Map<string, string>>();
  if (persisted?.userReactions) {
    Object.entries(persisted.userReactions).forEach(([signalId, userMap]: [string, any]) => {
      userReactions.set(signalId, new Map(Object.entries(userMap)));
    });
  }

  function syncToDisk() {
    const reactionsObj: Record<string, Record<string, string>> = {};
    userReactions.forEach((map, signalId) => {
      reactionsObj[signalId] = Object.fromEntries(map);
    });

    saveData({
      signals: currentSignals,
      edu: currentEdu,
      logs: currentLogs,
      users: currentUsers,
      tickets: currentTickets,
      scheduled: scheduledSignals,
      messages: currentMessages,
      broadcast: currentBroadcast,
      pairStats: pairStats,
      userReactions: reactionsObj
    });
  }

  // Periodically check for scheduled signals
  setInterval(() => {
    const now = Date.now();
    const toPublish = scheduledSignals.filter(s => s.publishAt <= now);
    if (toPublish.length > 0) {
      toPublish.forEach(s => {
        const { publishAt, ...signalData } = s;
        currentSignals = [signalData, ...currentSignals].slice(0, 50);
        currentLogs = [{ id: Math.random().toString(36), action: 'SIGNAL_AUTO_PUBLISHED', admin: 'SYSTEM', target: signalData.pair, timestamp: now }, ...currentLogs].slice(0, 100);
      });
      scheduledSignals = scheduledSignals.filter(s => s.publishAt > now);
      broadcast({ type: 'SIGNAL_UPDATE', signals: currentSignals });
      broadcast({ type: 'SCHEDULED_UPDATE', scheduled: scheduledSignals });
      broadcast({ type: 'LOG_UPDATE', logs: currentLogs });
    }
  }, 5000);

  wss.on("connection", (ws) => {
    console.log("Client connected");
    
    // Send initial state
    ws.send(JSON.stringify({ 
      type: 'INIT', 
      signals: currentSignals, 
      edu: currentEdu,
      logs: currentLogs,
      users: currentUsers,
      tickets: currentTickets,
      scheduled: scheduledSignals,
      messages: currentMessages,
      broadcast: currentBroadcast,
      pairStats: pairStats,
      activeUsers: wss.clients.size
    }));

    broadcast({ type: 'ANALYTICS_UPDATE', activeUsers: wss.clients.size, pairStats });

    ws.on("close", () => {
      broadcast({ type: 'ANALYTICS_UPDATE', activeUsers: wss.clients.size, pairStats });
    });

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        // Handle admin actions
        if (message.type === 'NEW_SIGNAL') {
          currentSignals = [message.signal, ...currentSignals].slice(0, 50);
          broadcast({ type: 'SIGNAL_UPDATE', signals: currentSignals });
          syncToDisk();
        } else if (message.type === 'SET_SIGNALS') {
          currentSignals = message.signals;
          broadcast({ type: 'SIGNAL_UPDATE', signals: currentSignals });
          syncToDisk();
        } else if (message.type === 'SCHEDULE_SIGNAL') {
          scheduledSignals = [...scheduledSignals, message.signal];
          broadcast({ type: 'SCHEDULED_UPDATE', scheduled: scheduledSignals });
          syncToDisk();
        } else if (message.type === 'UPDATE_SIGNAL') {
          currentSignals = currentSignals.map(s => s.id === message.signal.id ? message.signal : s);
          broadcast({ type: 'SIGNAL_UPDATE', signals: currentSignals, result: message.result });
          syncToDisk();
        } else if (message.type === 'UPDATE_EDU') {
          currentEdu = message.edu;
          broadcast({ type: 'EDU_UPDATE', edu: currentEdu });
          syncToDisk();
        } else if (message.type === 'LOG_ACTION') {
          currentLogs = [message.log, ...currentLogs].slice(0, 100);
          broadcast({ type: 'LOG_UPDATE', logs: currentLogs });
          syncToDisk();
        } else if (message.type === 'SET_USERS') {
          currentUsers = message.users;
          broadcast({ type: 'USER_UPDATE', users: currentUsers });
          syncToDisk();
        } else if (message.type === 'UPDATE_USER_STATUS') {
          currentUsers = currentUsers.map(u => u.id === message.userId ? { ...u, status: message.status } : u);
          broadcast({ type: 'USER_UPDATE', users: currentUsers });
          syncToDisk();
        } else if (message.type === 'REPLY_TICKET') {
          currentTickets = currentTickets.map(t => t.id === message.ticketId ? { 
            ...t, 
            status: message.status || t.status,
            messages: [...t.messages, message.reply] 
          } : t);
          broadcast({ type: 'TICKET_UPDATE', tickets: currentTickets });
          syncToDisk();
        } else if (message.type === 'NEW_TICKET') {
          currentTickets = [message.ticket, ...currentTickets];
          broadcast({ type: 'TICKET_UPDATE', tickets: currentTickets });
          syncToDisk();
        } else if (message.type === 'REACTION') {
          const { signalId, userId, reactionType } = message;
          if (!signalId || !userId) return;

          if (!userReactions.has(signalId)) {
            userReactions.set(signalId, new Map());
          }

          const signalMap = userReactions.get(signalId)!;
          const previousReaction = signalMap.get(userId);

          if (previousReaction === reactionType) {
            // Toggle off
            signalMap.delete(userId);
          } else {
            // Set new reaction (automatically replaces old one for this user)
            signalMap.set(userId, reactionType);
          }

          // Recalculate counts for this signal
          const counts = { thumbsUp: 0, fire: 0, rocket: 0, money: 0 };
          signalMap.forEach((type) => {
            if (type in counts) {
              (counts as any)[type]++;
            }
          });

          // Update signal in memory
          currentSignals = currentSignals.map(s => {
            if (s.id === signalId) {
              return { ...s, reactions: counts };
            }
            return s;
          });

          broadcast({ type: 'SIGNAL_UPDATE', signals: currentSignals });
          syncToDisk();
        } else if (message.type === 'CHAT_MESSAGE') {
          const newMessage = {
            id: Math.random().toString(36),
            ...message.payload,
            timestamp: Date.now()
          };
          currentMessages = [...currentMessages, newMessage].slice(-100);
          broadcast({ type: 'CHAT_UPDATE', messages: currentMessages });
          syncToDisk();
        } else if (message.type === 'DELETE_CHAT_MESSAGE') {
          currentMessages = currentMessages.filter(m => m.id !== message.messageId);
          broadcast({ type: 'CHAT_UPDATE', messages: currentMessages });
          syncToDisk();
        } else if (message.type === 'SET_BROADCAST') {
          currentBroadcast = message.broadcast;
          broadcast({ type: 'BROADCAST_UPDATE', broadcast: currentBroadcast });
          syncToDisk();
        } else if (message.type === 'TRACK_PAIR') {
          const { pair } = message;
          pairStats[pair] = (pairStats[pair] || 0) + 1;
          broadcast({ type: 'ANALYTICS_UPDATE', activeUsers: wss.clients.size, pairStats });
          syncToDisk();
        }
      } catch (e) {
        console.error("Error parsing message:", e);
      }
    });
  });

  function broadcast(data: any) {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
