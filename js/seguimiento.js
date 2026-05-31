document.addEventListener("DOMContentLoaded", async () => {
    // Capturar el ID de la URL
    const urlParams = new URLSearchParams(window.location.search);
    const idPedido = urlParams.get('id');
    
    // Si no hay ID en la URL, mostrar error visual
    if (!idPedido) {
        document.getElementById("id-pedido-display").textContent = "Error: ID no encontrado";
        return;
    }

    // Actualizar el DOM con el ID
    document.getElementById("id-pedido-display").textContent = `#${idPedido}`;

    // 1. Carga inicial del estado
    try {
        const { data: pedido, error } = await supabaseClient
            .from('pedidos')
            .select('estado_pedido')
            .eq('id_pedido', idPedido) // Asegúrate que en tu base de datos la columna se llame id_pedido
            .single();

        if (error) throw error;

        if (pedido) {
            actualizarUI(pedido.estado_pedido);
        }
    } catch (e) {
        console.error("Error al cargar pedido:", e);
        document.getElementById("status-text").textContent = "Pedido no existe";
    }

    // 2. Suscripción a cambios en tiempo real
    supabaseClient
        .channel('seguimiento-pedido')
        .on('postgres_changes', { 
            event: 'UPDATE', 
            schema: 'public', 
            table: 'pedidos',
            filter: `id_pedido=eq.${idPedido}`
        }, (payload) => {
            actualizarUI(payload.new.estado_pedido);
        })
        .subscribe();
});

function actualizarUI(estado) {
    const badge = document.getElementById("status-badge");
    const icon = document.getElementById("status-icon");
    const texto = document.getElementById("status-text");

    // Limpiamos clases
    badge.className = "badge-estado"; 
    
    // Aplicamos estilos según estado
    if (estado === "Pendiente") {
        badge.classList.add("status-pendiente");
        icon.className = "fa-solid fa-clock";
    } else if (estado === "En Cocina") {
        badge.classList.add("status-cocina");
        icon.className = "fa-solid fa-fire";
    } else if (estado === "En Camino") {
        badge.classList.add("status-en-camino");
        icon.className = "fa-solid fa-motorcycle";
    } else if (estado === "Entregado") {
        badge.classList.add("status-entregado");
        icon.className = "fa-solid fa-check-circle";
    }

    texto.textContent = estado;
}