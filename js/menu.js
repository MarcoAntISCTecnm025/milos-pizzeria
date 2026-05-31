// js/menu.js
document.addEventListener("DOMContentLoaded", async () => {
    const menuContainer = document.getElementById("menu-container");

    // Función auxiliar para actualizar el contador visual del header (badge)
    function actualizarContadorHeader() {
        const contadorElemento = document.getElementById("contador-carrito");
        if (!contadorElemento) return;

        const carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
        // Sumamos las cantidades de todos los ítems agregados
        const totalProductos = carrito.reduce((acum, item) => acum + item.cantidad, 0);
        contadorElemento.textContent = totalProductos;
    }

    // Inicializar el contador en cuanto se monta la página
    actualizarContadorHeader();

    // Consultar todos los productos disponibles en la BD
    const { data: productos, error } = await supabaseClient
        .from('productos')
        .select('*')
        .eq('disponible', true);

    if (error) {
        console.error("Error consultando catálogo:", error);
        menuContainer.innerHTML = "<p>Ocurrió un error al sincronizar el menú de la nube.</p>";
        return;
    }

    if (productos && productos.length === 0) {
        menuContainer.innerHTML = "<p>No hay productos activos por el momento.</p>";
        return;
    }

    menuContainer.innerHTML = ""; // Limpiar mensaje de carga

    productos.forEach(prod => {
        // Usamos la columna url_imagen de la base de datos, 
        // y si viene vacía o nula, usamos la imagen por defecto.
        const imgUrl = prod.url_imagen || "img/pizza-default.jpg";

        const idProducto = prod.id_producto || prod.id;

        const card = document.createElement("article");
        card.className = "pizza-card";
        
        // Fíjate qué limpio queda el template ahora
        card.innerHTML = `
            <div class="pizza-card-media">
                <img src="${imgUrl}" alt="${prod.nombre}" class="pizza-img" 
                    onerror="this.src='https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=400'">
                <span class="price">$${Number(prod.precio).toFixed(2)}</span>
            </div>
            <div class="pizza-card-info">
                <h3>${prod.nombre}</h3>
                <p>${prod.descripcion || 'Elaborado con ingredientes frescos de la región.'}</p>
                <button class="btn btn-agregar-carrito" 
                        data-id="${idProducto}" 
                        data-nombre="${prod.nombre}" 
                        data-precio="${prod.precio}">
                    <i class="fa-solid fa-plus"></i> Agregar al Carrito
                </button>
            </div>
        `;
        
        menuContainer.appendChild(card);
    });
    // Delegación de eventos para agregar elementos al carrito en LocalStorage
    menuContainer.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-agregar-carrito")) {
            const id = e.target.getAttribute("data-id");
            const nombre = e.target.getAttribute("data-nombre");
            const precio = parseFloat(e.target.getAttribute("data-precio"));

            let carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
            
            // Buscar si ya existía ese mismo producto en la orden acumulada
            const index = carrito.findIndex(item => item.id === id);

            if (index !== -1) {
                carrito[index].cantidad += 1;
            } else {
                carrito.push({ id, nombre, precio, cantidad: 1 });
            }

            localStorage.setItem("carrito_milos", JSON.stringify(carrito));
            
            // 1. Sincronizar la burbuja del header instantáneamente
            actualizarContadorHeader();

            // 2. Notificación visual ligera en el botón
            const btnOriginal = e.target.textContent;
            e.target.textContent = "¡Añadido! ✓";
            e.target.style.backgroundColor = "#25D366";
            setTimeout(() => {
                e.target.textContent = btnOriginal;
                e.target.style.backgroundColor = "#E31B13";
            }, 1000);
        }
    });
});