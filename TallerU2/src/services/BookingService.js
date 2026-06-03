class BookingService {
    constructor() {
        // Estado inicial de los tickets (simulando base de datos)
        this.tickets = [
            { id: 1, name: "Concierto VIP", status: "AVAILABLE", bookedBy: null },
            { id: 2, name: "Concierto General", status: "AVAILABLE", bookedBy: null },
            { id: 3, name: "Teatro Premium", status: "AVAILABLE", bookedBy: null }
        ];
        
        // Bloqueo simple para simular control de concurrencia
        this.lock = false;
    }

    getState() {
        return this.tickets;
    }

    // Método para reservar con control de concurrencia básico
    bookTicket(ticketId, userId) {
        if (this.lock) {
            return { success: false, message: "Sistema ocupado, intente nuevamente." };
        }

        try {
            this.lock = true; // Adquirir el 'lock'

            const ticketIndex = this.tickets.findIndex(t => t.id === ticketId);
            
            if (ticketIndex === -1) {
                return { success: false, message: "Ticket no encontrado." };
            }

            const ticket = this.tickets[ticketIndex];

            // Validar consistencia: el ticket debe estar disponible
            if (ticket.status !== "AVAILABLE") {
                return { success: false, message: "El ticket ya fue reservado o no está disponible." };
            }

            // Realizar reserva (Transacción)
            ticket.status = "BOOKED";
            ticket.bookedBy = userId;

            return { success: true, message: "Reserva exitosa.", ticket };
        } finally {
            this.lock = false; // Liberar el 'lock' siempre
        }
    }
}

// Exportamos una instancia única (Singleton) para mantener estado compartido
module.exports = new BookingService();
