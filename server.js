const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(express.static('.'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

const wss = new WebSocketServer({ server });

const rooms = new Map();
let clientIdCounter = 0;

wss.on('connection', (ws) => {
  const clientId = clientIdCounter++;
  let currentRoom = null;
  
  console.log(`Client ${clientId} connected`);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'join') {
        if (currentRoom && rooms.has(currentRoom)) {
          rooms.get(currentRoom).forEach((id, client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'disconnect',
                id: clientId
              }));
            }
          });
          
          rooms.get(currentRoom).delete(ws);
          if (rooms.get(currentRoom).size === 0) {
            rooms.delete(currentRoom);
          }
        }
        
        currentRoom = data.room;
        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Map());
        }
        rooms.get(currentRoom).set(ws, clientId);
        console.log(`Client ${clientId} joined room: ${currentRoom}`);
        
        ws.send(JSON.stringify({
          type: 'joined',
          room: currentRoom,
          id: clientId
        }));
      } else if (data.type === 'move' && currentRoom && rooms.has(currentRoom)) {
        rooms.get(currentRoom).forEach((id, client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'move',
              id: clientId,
              x: data.x,
              y: data.y
            }));
          }
        });
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  ws.on('close', () => {
    console.log(`Client ${clientId} disconnected`);
    
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).forEach((id, client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'disconnect',
            id: clientId
          }));
        }
      });
      
      rooms.get(currentRoom).delete(ws);
      if (rooms.get(currentRoom).size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });

  ws.on('error', (error) => {
    console.error(`WebSocket error for client ${clientId}:`, error);
  });
});
