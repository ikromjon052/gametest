import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 3000 });
let players = {};

wss.on("connection", (ws) => {
  const id = Date.now().toString();
  players[id] = { x: 0, y: 0.9, z: 0 };

  // yangi o‘yinchiga mavjud o‘yinchilarni yuborish
  ws.send(JSON.stringify({ type: "init", myId: id, players }));

  // hammaga yangi o‘yinchi haqida xabar berish
  broadcast({ type: "newPlayer", id, pos: players[id] }, ws);

  ws.on("message", (msg) => {
    const data = JSON.parse(msg);
    if (data.type === "move") {
      players[id] = data.pos;
      broadcast({ type: "move", id, pos: data.pos }, ws);
    }
  });

  ws.on("close", () => {
    delete players[id];
    broadcast({ type: "removePlayer", id });
  });
});

function broadcast(msg, exclude) {
  const json = JSON.stringify(msg);
  wss.clients.forEach((client) => {
    if (client !== exclude && client.readyState === 1) {
      client.send(json);
    }
  });
}

console.log("Server 3000-portda ishlayapti 🚀");
