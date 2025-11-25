// URLS EXTERNAS
const API_PRODUTOS = "https://ae770223-9c26-41a2-853f-9f88fccc166c-00-2ygc5paggqgi1.kirk.replit.dev/produtos";
const API_POST = "https://jsonplaceholder.typicode.com/posts";

// cache dos produtos (normalizados)
let productsCache = [];

// ============================
// CARREGAR LISTA DE PRODUTOS
// ============================
async function loadProducts() {
    try {
        const res = await fetch(API_PRODUTOS);
        const produtos = await res.json();

        // normaliza o formato dos produtos para evitar erros quando a API
        // usar nomes de campos diferentes (ex: 'valor'/'produto' em vez de 'preco'/'nome')
        productsCache = produtos.map(p => ({
            id: p.id,
            nome: p.nome || p.produto || p.name || 'Sem Nome',
            preco: Number(p.preco ?? p.valor ?? p.price ?? 0),
            imagem: p.imagem || p.image || ''
        }));

        const container = document.getElementById("lista-produtos");
        container.innerHTML = "";

        productsCache.forEach(p => {
            container.innerHTML += `
                <div class="card">
                    <img src="${p.imagem}" alt="${p.nome}">
                    <h3>${p.nome}</h3>
                    <p>R$ ${p.preco.toFixed(2)}</p>
                    <button class="btn" onclick="addToCart(${p.id})">
                        Adicionar ao Carrinho
                    </button>
                </div>
            `;
        });
    } catch (err) {
        alert("Erro ao carregar produtos");
    }
}

// ============================
// ADICIONAR AO CARRINHO
// ============================
function addToCart(produtoOrId) {
    let produto = produtoOrId;

    // se recebeu apenas o id, busca no cache
    if (typeof produtoOrId === 'number' || typeof produtoOrId === 'string') {
        produto = productsCache.find(p => String(p.id) === String(produtoOrId));
        if (!produto) {
            alert('Produto não encontrado');
            return;
        }
    }

    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    const existente = cart.find(item => item.id === produto.id);

    if (existente) {
        existente.quantidade++;
        existente.subtotal = existente.quantidade * existente.preco;
    } else {
        cart.push({
            id: produto.id,
            nome: produto.nome,
            preco: produto.preco,
            quantidade: 1,
            imagem: produto.imagem,
            subtotal: produto.preco
        });
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    alert("Produto adicionado ao carrinho!");
}

// ============================
// CARREGAR CARRINHO
// ============================
function loadCarrinho() {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");
    let container = document.getElementById("carrinho");

    if (cart.length === 0) {
        container.innerHTML = "<h3>Carrinho vazio</h3>";
        return;
    }

    container.innerHTML = "";
    cart.forEach(item => {
        container.innerHTML += `
            <div class="cart-item" style="display:flex;align-items:center;justify-content:space-between;padding:8px;border-bottom:1px solid #eee">
                <div style="display:flex;align-items:center">
                    ${item.imagem ? `<img src="${item.imagem}" alt="${item.nome}" style="width:64px;height:64px;object-fit:cover;margin-right:12px;border:1px solid #ddd" onerror="this.style.display='none'">` : ''}
                    <div>
                        <h3 style="margin:0">${item.nome}</h3>
                        <p style="margin:4px 0">Qtd: ${item.quantidade} &nbsp;•&nbsp; R$ ${Number(item.preco).toFixed(2)}</p>
                        <p style="margin:4px 0"><strong>Subtotal:</strong> R$ ${Number(item.subtotal).toFixed(2)}</p>
                    </div>
                </div>
                <div>
                    <button class="btn" onclick="removerDoCarrinho('${item.id}')">Remover</button>
                </div>
            </div>
        `;
    });

}

// Remove um item do carrinho pelo id e atualiza a exibição
function removerDoCarrinho(id) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const novo = cart.filter(item => String(item.id) !== String(id));
    localStorage.setItem('cart', JSON.stringify(novo));
    loadCarrinho();
}

// ============================
// CONSULTAR CEP (VIACEP)
// ============================
let enderecoSalvo = null;

async function buscarCEP() {
    const cep = document.getElementById("cep").value;

    if (cep.length !== 8) {
        alert("Digite um CEP válido (apenas números).");
        return;
    }

    const url = `https://viacep.com.br/ws/${cep}/json/`;

    try {
        const res = await fetch(url);
        const dados = await res.json();

        if (dados.erro) {
            alert("CEP não encontrado.");
            return;
        }

        enderecoSalvo = dados;
        document.getElementById("endereco").innerHTML = `
            <h3>Endereço encontrado:</h3>
            <p>${dados.logradouro}, ${dados.bairro}</p>
            <p>${dados.localidade} - ${dados.uf}</p>
        `;

        document.getElementById("btnConfirmar").disabled = false;

    } catch (err) {
        alert("Erro ao buscar CEP.");
    }
}

// ============================
// CONFIRMAR PEDIDO (POST JSON)
// ============================
async function confirmarPedido() {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    const pedido = {
        cart: cart,
        endereco: enderecoSalvo,
        subtotal: cart.reduce((acc, item) => acc + item.subtotal, 0),
        data: new Date().toISOString()
    };

    try {
        const res = await fetch(API_POST, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pedido)
        });

        const resposta = await res.json();

        localStorage.setItem("lastOrder", JSON.stringify(resposta));
        window.location = "confirmacao.html";

    } catch (err) {
        alert("Erro ao confirmar pedido.");
    }
}

// ============================
// PÁGINA DE CONFIRMAÇÃO
// ============================
function loadConfirmacao() {
    let dados = null;
    try {
        dados = JSON.parse(localStorage.getItem("lastOrder"));
    } catch (e) {
        dados = null;
    }

    const div = document.getElementById("resumo");

    if (!dados) {
        div.innerHTML = `
            <h2>Resumo do Pedido</h2>
            <p>Nenhum pedido encontrado.</p>
        `;
        return;
    }

    // Header com metadados
    const pedidoId = dados.id ?? '';
    const dataStr = dados.data ? new Date(dados.data).toLocaleString() : '';

    let html = `
        <h2>Resumo do Pedido</h2>
        <div class="order-meta">
            <p><strong>Pedido:</strong> ${pedidoId}</p>
            <p><strong>Data:</strong> ${dataStr}</p>
        </div>
    `;

    // Itens do carrinho
    if (Array.isArray(dados.cart) && dados.cart.length > 0) {
        html += `<div class="order-items">`;
        dados.cart.forEach(item => {
            const preco = Number(item.preco ?? 0).toFixed(2);
            const subtotal = Number(item.subtotal ?? (item.quantidade * (item.preco ?? 0))).toFixed(2);
            const imagem = item.imagem || '';

            html += `
                <div class="order-item">
                    <img src="${imagem}" alt="${item.nome}" style="width:80px;height:80px;object-fit:cover;margin-right:12px;border:1px solid #ddd" onerror="this.style.display='none'">
                    <div class="order-item-info">
                        <h3 style="margin:0">${item.nome}</h3>
                        <p style="margin:4px 0">Qtd: ${item.quantidade} &nbsp;•&nbsp; R$ ${preco}</p>
                        <p style="margin:4px 0"><strong>Subtotal:</strong> R$ ${subtotal}</p>
                    </div>
                </div>
            `;
        });
        html += `</div>`;
    } else {
        html += `<p>O carrinho está vazio.</p>`;
    }

    // Endereço
    if (dados.endereco) {
        const e = dados.endereco;
        html += `
            <div class="order-address">
                <h3>Endereço de Entrega</h3>
                <p>${e.logradouro || ''} ${e.complemento || ''}</p>
                <p>${e.bairro || ''} - ${e.localidade || ''} / ${e.uf || ''}</p>
                <p>CEP: ${e.cep || ''}</p>
            </div>
        `;
    }

    // Totais
    const subtotalNum = Number(dados.subtotal ?? (Array.isArray(dados.cart) ? dados.cart.reduce((acc, it) => acc + (Number(it.subtotal ?? 0)), 0) : 0));
    html += `
        <div class="order-total">
            <p><strong>Subtotal:</strong> R$ ${subtotalNum.toFixed(2)}</p>
        </div>
    `;

    div.innerHTML = html;
}

// Limpa o carrinho e inicia um novo pedido
function novoPedido() {
    const ok = confirm('Deseja limpar o carrinho e iniciar um novo pedido?');
    if (!ok) return;

    localStorage.removeItem('cart');
    localStorage.removeItem('lastOrder');
    alert('Carrinho limpo. Você será redirecionado para a loja.');
    window.location = 'index.html';
}
