# Car Multiplayer Game

## Overview

Game balap multiplayer real-time di mana pemain dapat bergabung ke berbagai room dan berkompetisi dengan mengontrol mobil di papan permainan bersama. Aplikasi menggunakan teknologi WebSocket untuk memungkinkan sinkronisasi langsung antara beberapa pemain dalam room yang sama dengan latensi rendah.

## User Preferences

Preferred communication style: Bahasa Indonesia sederhana, bahasa sehari-hari.

## Game Features

### Core Gameplay
- **Real-time Multiplayer**: Pemain dapat melihat dan berinteraksi dengan mobil pemain lain secara real-time
- **Room System**: Pemain dapat memilih atau membuat room custom untuk bermain
- **Health System**: Setiap pemain memiliki 100 HP yang berkurang saat menabrak mobil lain
- **Collision Detection**: Sistem deteksi tabrakan dengan cooldown 1 detik per lawan
- **Four-Directional Controls**: Kontrol atas/bawah/kiri/kanan untuk gerakan mobil
- **Win/Lose Conditions**: 
  - Menang: Bertahan selama 60 detik
  - Kalah: HP mencapai 0

### UI Components
- Room selection screen dengan quick-join buttons
- Health bar visual yang berubah sesuai HP
- Game over overlay dengan pesan menang/kalah
- Mobile-optimized controls dengan tombol touch responsif

## System Architecture

### Frontend Architecture

**Single-Page Application (SPA) Design**
- Vanilla HTML/CSS/JavaScript tanpa framework
- **Problem addressed**: Kebutuhan interface game multiplayer yang ringan dan cepat
- **Chosen solution**: Vanilla JavaScript dengan inline styles dan manipulasi DOM langsung
- **Rationale**: Overhead minimal, tidak perlu build process, waktu loading lebih cepat

**Room-Based Navigation**
- Alur dua layar: pemilihan room → gameplay aktif
- **Problem addressed**: Mengelola sesi game konkuren yang banyak
- **Chosen solution**: Arsitektur berbasis room di mana pemain memilih/membuat room sebelum bermain
- **Rationale**: Mengizinkan beberapa sesi game terisolasi berjalan bersamaan tanpa interferensi
- **Implementation**: Toggle visibilitas berbasis CSS antara room selection dan game container

**Game Rendering & Mechanics**
- Absolute positioning untuk elemen game dalam area tetap (300x550px)
- **Problem addressed**: Render dan update posisi banyak mobil secara real-time dengan deteksi collision
- **Chosen solution**: 
  - CSS absolute positioning dengan inline styles yang dikontrol JavaScript
  - Bounding-box collision detection
  - Per-opponent collision cooldown tracking
- **Rationale**: Pendekatan sederhana dan performa untuk mekanik game 2D top-down
- **Game Loop**: setInterval 30ms untuk update movement, collision check, dan network sync

### Backend Architecture

**Express.js HTTP Server**
- Static file serving untuk HTML, CSS, dan client-side JavaScript
- **Problem addressed**: Perlu serve game assets dan establish koneksi WebSocket
- **Chosen solution**: Express.js v5 dengan static middleware
- **Rationale**: Framework ringan yang sudah established dengan konfigurasi minimal
- **Server binding**: Listen di `0.0.0.0:5000` untuk menerima koneksi dari network interface manapun

**WebSocket Communication Layer**
- Menggunakan library `ws` untuk implementasi WebSocket server
- **Problem addressed**: Komunikasi bidirectional real-time untuk sinkronisasi game state
- **Chosen solution**: WebSocket protocol via HTTP upgrade
- **Rationale**: Latensi rendah, efisien untuk update kecil yang sering (posisi mobil)

**Room Management System**
- Server-side Map data structure untuk track rooms dan connected clients
- **Problem addressed**: Isolasi sesi game dan manajemen koneksi pemain
- **Chosen solution**: `Map<roomName, Map<WebSocket, clientId>>` nested structure
- **Rationale**: Lookup efisien untuk broadcasting ke room members, cleanup otomatis
- **Key features**:
  - Automatic room creation saat pemain pertama join
  - Automatic room deletion saat pemain terakhir leave
  - Client ID assignment menggunakan incrementing counter
  - Room switching support dengan notifikasi disconnect ke room lama
  - Isolation antara rooms (players di room berbeda tidak saling lihat)

**Message Protocol**
- JSON-based message structure via WebSocket
- **Problem addressed**: Komunikasi terstruktur antara client dan server
- **Chosen solution**: Type-based message system (`type` field menentukan action)
- **Message types**:
  - `join`: Client request join room
  - `joined`: Server confirm join success
  - `move`: Broadcast posisi mobil (x, y coordinates)
  - `disconnect`: Server notifikasi saat player leave

**State Management**
- Server maintains minimal state: room membership only
- **Problem addressed**: Koordinasi game state di banyak clients
- **Chosen solution**: Server sebagai message relay; clients maintain game state sendiri
- **Rationale**: Mengurangi kompleksitas server, delegasi rendering ke clients
- **Game State**:
  - Client-side: Health, collision tracking, game timer, local position
  - Server-side: Room membership, client IDs

### Game Mechanics

**Health System**
- Starting health: 100 HP
- Damage per collision: 10 HP
- Cooldown: 1 second per opponent (prevents spam damage)
- Visual feedback: Animated health bar gradient

**Collision Detection**
- Bounding box algorithm: `!(x1 + width < x2 || x1 > x2 + width || y1 + height < y2 || y1 > y2 + height)`
- Car dimensions: 50px width × 80px height
- Checked every game loop iteration (30ms)
- Per-opponent cooldown tracking prevents damage stacking

**Movement System**
- Speed: 5px per iteration (30ms interval)
- Boundaries:
  - X: 0 to 250px (game area width 300px - car width 50px)
  - Y: 0 to 470px (game area height 550px - car height 80px)
- Continuous movement while button held
- Four-directional controls with grid button layout

**Win/Lose Conditions**
- Win: Survive 60 seconds (60000ms) with HP > 0
- Lose: HP reaches 0
- Game timer starts on room join
- Game ends when either condition met

### Error Handling and Connection Management

**WebSocket Lifecycle**
- Connection tracking dengan unique client IDs
- **Problem addressed**: Identifikasi dan manajemen koneksi client individual
- **Chosen solution**: Server-assigned incrementing integer IDs
- **Cleanup mechanism**: 
  - Room membership cleanup on disconnect
  - Broadcast disconnect notification ke remaining players di room
  - Notifikasi ke old room saat switch rooms

**Game State Reset**
- On room join/switch: Clear opponents, reset health to 100, reset timer
- On game over: Disable controls, show overlay
- On reload: Full application reset

## External Dependencies

### NPM Packages

**express (v5.1.0)**
- Purpose: HTTP server dan static file serving
- Usage: Serve game frontend dan handle WebSocket upgrade requests
- Justification: Industry-standard lightweight web framework

**ws (v8.18.3)**
- Purpose: WebSocket server implementation
- Usage: Real-time bidirectional communication untuk game state
- Justification: Mature, performant, minimal abstraction over WebSocket protocol

### Runtime Environment

**Node.js**
- Required untuk Express.js dan ws server execution
- Minimum version: Node 18+ (inferred dari dependency requirements)

### Third-Party Services

None. Aplikasi berjalan sepenuhnya self-contained tanpa external API dependencies, authentication services, atau cloud platforms.

### Database

No database. Semua game state ephemeral dan disimpan in-memory menggunakan JavaScript Map objects. Room dan player data hilang saat server restart.

## Recent Changes

**October 31, 2025**
- Ditambahkan health system dengan collision detection
- Ditambahkan kontrol 4-arah (up/down/left/right)
- Ditambahkan win/lose conditions (60 detik survival vs HP = 0)
- Ditambahkan game over UI dengan pesan menang/kalah
- Update server untuk handle posisi Y dengan benar
- Ditambahkan visual health bar dengan animasi
- Implementasi collision cooldown system
- Grid-based control layout untuk mobile
