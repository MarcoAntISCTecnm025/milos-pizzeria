// js/menu.js
document.addEventListener("DOMContentLoaded", async () => {
    const menuContainer = document.getElementById("menu-container");

    // Función auxiliar para actualizar el contador visual del header
    function actualizarContadorHeader() {
        const contadorElemento = document.getElementById("contador-carrito");
        if (!contadorElemento) return;

        const carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
        const totalProductos = carrito.reduce((acum, item) => acum + item.cantidad, 0);
        contadorElemento.textContent = totalProductos;
    }

    actualizarContadorHeader();

    // Consultamos los productos UNA SOLA VEZ
    const { data: productos, error } = await supabaseClient
        .from('productos')
        .select('*')
        .eq('disponible', true);

    if (error) {
        console.error("Error consultando catálogo:", error);
        menuContainer.innerHTML = "<p>Ocurrió un error al sincronizar el menú de la nube.</p>";
        return;
    }

    if (!productos || productos.length === 0) {
        menuContainer.innerHTML = "<p>No hay productos activos por el momento.</p>";
        return;
    }

    menuContainer.innerHTML = ""; // Limpiar mensaje de carga

    // Renderizado de tarjetas
    productos.forEach(prod => {
        const imgUrl = prod.url_imagen || "img/pizza-default.jpg";
        const idProducto = prod.id_producto || prod.id;

        const card = document.createElement("article");
        card.className = "pizza-card";
        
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

    // Delegación de eventos para agregar elementos al carrito
    menuContainer.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-agregar-carrito")) {
            const id = e.target.getAttribute("data-id");
            const nombre = e.target.getAttribute("data-nombre");
            const precio = parseFloat(e.target.getAttribute("data-precio"));

            let carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
            const index = carrito.findIndex(item => item.id === id);

            if (index !== -1) {
                carrito[index].cantidad += 1;
            } else {
                carrito.push({ id, nombre, precio, cantidad: 1 });
            }

            localStorage.setItem("carrito_milos", JSON.stringify(carrito));
            actualizarContadorHeader();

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