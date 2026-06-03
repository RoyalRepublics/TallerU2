const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const bookingService = require('./src/services/BookingService');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Notificar a todos los clientes del estado actual
const broadcastState = () => {
    io.emit('stateUpdate', bookingService.getState());
};

// Rutas REST
app.get('/api/tickets', (req, res) => {
    res.json(bookingService.getState());
});

app.post('/api/book', async (req, res) => {
    const { userId, ticketId } = req.body;
    
    // Simular latencia de red/servidor para evidenciar concurrencia (aumentado a 3 segundos)
    await new Promise(resolve => setTimeout(resolve, 3000));

    const result = bookingService.bookTicket(ticketId, userId);
    
    if (result.success) {
        broadcastState(); // Notificar cambio a todos por WS
        res.status(200).json(result);
    } else {
        res.status(409).json(result); // 409 Conflict
    }
});

// WebSocket conexiones
io.on('connection', (socket) => {
    console.log(`Cliente conectado: ${socket.id}`);
    
    // Enviar estado inicial
    socket.emit('stateUpdate', bookingService.getState());

    socket.on('disconnect', () => {
        console.log(`Cliente desconectado: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor escuchando en puerto ${PORT}`);
});
