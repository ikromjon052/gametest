import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.module.js";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gameCanvas") });
renderer.setSize(window.innerWidth, window.innerHeight);

// --- YER va YORUG‘LIK ---
const groundGeo = new THREE.PlaneGeometry(50, 50);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x228822 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(10, 10, 5);
scene.add(light);
scene.add(new THREE.AmbientLight(0x404040));

// --- MENING PLAYER ---
const playerGeo = new THREE.BoxGeometry(1, 1.8, 0.5);
const playerMat = new THREE.MeshStandardMaterial({ color: 0x00aaff });
const player = new THREE.Mesh(playerGeo, playerMat);
player.position.set(0, 0.9, 0);
scene.add(player);

camera.position.set(0, 2, 5);
camera.lookAt(player.position);

// --- MULTIPLAYER SOCKET ---
const socket = new WebSocket("ws://localhost:3000");
let otherPlayers = {};
let myId = null;

socket.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === "init") {
    myId = data.myId;
    for (const id in data.players) {
      if (id !== myId) spawnOtherPlayer(id, data.players[id]);
    }
  }

  if (data.type === "newPlayer") {
    if (data.id !== myId) spawnOtherPlayer(data.id, data.pos);
  }

  if (data.type === "move") {
    const op = otherPlayers[data.id];
    if (op) op.position.set(data.pos.x, data.pos.y, data.pos.z);
  }

  if (data.type === "removePlayer") {
    if (otherPlayers[data.id]) {
      scene.remove(otherPlayers[data.id]);
      delete otherPlayers[data.id];
    }
  }
};

function spawnOtherPlayer(id, pos) {
  const geo = new THREE.BoxGeometry(1, 1.8, 0.5);
  const mat = new THREE.MeshStandardMaterial({ color: 0xff4444 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos.x, pos.y, pos.z);
  scene.add(mesh);
  otherPlayers[id] = mesh;
}

function sendMyPosition() {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({
      type: "move",
      pos: { 
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
      }
    }));
  }
}

// --- HARAKAT (WASD) ---
const keys = {};
window.addEventListener("keydown", (e) => keys[e.key.toLowerCase()] = true);
window.addEventListener("keyup", (e) => keys[e.key.toLowerCase()] = false);

// --- O‘YIN LOOP ---
function animate() {
  requestAnimationFrame(animate);

  let speed = 0.05;
  if (keys["w"]) player.position.z -= speed;
  if (keys["s"]) player.position.z += speed;
  if (keys["a"]) player.position.x -= speed;
  if (keys["d"]) player.position.x += speed;

  camera.position.x = player.position.x;
  camera.position.z = player.position.z + 5;
  camera.lookAt(player.position);

  sendMyPosition();
  renderer.render(scene, camera);
}

animate();
