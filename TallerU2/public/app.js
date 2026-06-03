const socket = io();
const ticketListElement = document.getElementById('ticketList');
const messagesElement = document.getElementById('messages');
const userIdInput = document.getElementById('userId');

// Generar un ID de usuario aleatorio al cargar la página
userIdInput.value = 'Usuario_' + Math.floor(Math.random() * 10000);

// Escuchar actualizaciones de estado desde el servidor mediante WebSocket
socket.on('stateUpdate', (tickets) => {
    renderTickets(tickets);
});

function showMessage(msg, type) {
    messagesElement.textContent = msg;
    messagesElement.className = `messages ${type}`;
    
    if(type !== 'pending') {
        setTimeout(() => {
            messagesElement.style.display = 'none';
        }, 5000);
    }
}

async function bookTicket(ticketId) {
    const userId = userIdInput.value.trim() || 'Anonimo';
    
    // Cambiar estado en UI a 'pendiente' optimista para el usuario actual
    const button = document.getElementById(`btn-${ticketId}`);
    if (button) {
        button.disabled = true;
        button.textContent = 'Procesando...';
    }
    
    showMessage('Solicitando reserva, por favor espere...', 'pending');

    try {
        const response = await fetch('/api/book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId, ticketId })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(data.message, 'success');
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Error de conexión al servidor.', 'error');
        // Revertir estado del botón si hubo error de red
        if (button) {
            button.disabled = false;
            button.textContent = 'Reservar';
        }
    }
}

function renderTickets(tickets) {
    ticketListElement.innerHTML = '';

    tickets.forEach(ticket => {
        const card = document.createElement('div');
        card.className = 'ticket-card';
        
        const isAvailable = ticket.status === 'AVAILABLE';
        const statusClass = isAvailable ? 'status-available' : 'status-booked';
        const statusText = isAvailable ? 'Disponible' : `Reservado por ${ticket.bookedBy}`;
        
        card.innerHTML = `
            <h3>${ticket.name}</h3>
            <p class="${statusClass}">${statusText}</p>
            <button 
                id="btn-${ticket.id}"
                onclick="bookTicket(${ticket.id})" 
                ${!isAvailable ? 'disabled' : ''}
            >
                ${isAvailable ? 'Reservar' : 'No Disponible'}
            </button>
        `;
        
        ticketListElement.appendChild(card);
    });
}
