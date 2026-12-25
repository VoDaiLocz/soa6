const API = {
    auth: "http://localhost:8080",
    product: "http://localhost:8081",
    order: "http://localhost:8082",
    report: "http://localhost:8083"
};

const COST_RATIO = 0.7;

const state = {
    token: localStorage.getItem("soa6_token") || "",
    userName: localStorage.getItem("soa6_user") || "",
    products: [],
    cart: [],
    orders: [],
    orderReports: [],
    productReports: []
};

function formatMoney(value) {
    return `$${Number(value || 0).toFixed(2)}`;
}

function showToast(message, type = "success") {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.className = `toast ${type}`;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => el.classList.add("hidden"), 4000);
}

function logApi(method, url, status) {
    const list = document.getElementById("apiLog");
    const li = document.createElement("li");
    const time = new Date().toLocaleTimeString("vi-VN");
    li.textContent = `[${time}] ${method} ${url} -> ${status}`;
    list.prepend(li);
}

async function request(method, url, body = null, useAuth = true) {
    const headers = { "Content-Type": "application/json" };
    if (useAuth && state.token) {
        headers.Authorization = `Bearer ${state.token}`;
    }

    const res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    });

    logApi(method, url, res.status);

    const text = await res.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (!res.ok) {
        const msg = (data && data.message) || (typeof data === "string" ? data : `HTTP ${res.status}`);
        throw new Error(msg);
    }

    return data;
}

function renderAuth() {
    const status = document.getElementById("authStatus");
    const loginSection = document.getElementById("loginSection");

    if (state.token) {
        loginSection.classList.add("hidden");
        status.innerHTML = `
            <span class="badge badge-completed">Đã đăng nhập: ${state.userName}</span>
            <button id="logoutBtn" class="btn btn-outline">Đăng xuất</button>
        `;
        document.getElementById("logoutBtn").onclick = logout;
    } else {
        loginSection.classList.remove("hidden");
        status.innerHTML = `<span class="badge badge-pending">Chưa đăng nhập</span>`;
    }
}

function logout() {
    state.token = "";
    state.userName = "";
    localStorage.removeItem("soa6_token");
    localStorage.removeItem("soa6_user");
    renderAuth();
    showToast("Đã đăng xuất");
}

async function handleLogin(e) {
    e.preventDefault();
    const userName = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
        const data = await request("POST", `${API.auth}/login`, { userName, password }, false);
        state.token = data.token;
        state.userName = data.userName;
        localStorage.setItem("soa6_token", state.token);
        localStorage.setItem("soa6_user", state.userName);
        renderAuth();
        showToast("Đăng nhập thành công");
        await Promise.all([loadProducts(), loadOrders(), loadReports()]);
    } catch (err) {
        showToast(`Đăng nhập thất bại: ${err.message}`, "error");
    }
}

async function loadProducts() {
    try {
        state.products = await request("GET", `${API.product}/products`, null, false);
        renderProducts();
    } catch (err) {
        showToast(`Không tải được sản phẩm: ${err.message}`, "error");
    }
}

function renderProducts() {
    const container = document.getElementById("productList");
    if (!state.products.length) {
        container.innerHTML = `<p class="muted">Chưa có sản phẩm nào.</p>`;
        return;
    }

    container.innerHTML = state.products.map(p => `
        <div class="product-item">
            <div>
                <strong>${p.name}</strong>
                <div class="muted">${p.description || ""}</div>
                <div class="product-meta">
                    <span class="price">${formatMoney(p.price)}</span>
                    <span>Tồn kho: <strong>${p.quantity}</strong></span>
                </div>
            </div>
            <div class="qty-control">
                <input id="qty-${p.id}" type="number" min="1" max="${p.quantity}" value="1" ${p.quantity <= 0 ? "disabled" : ""}>
                <button class="btn btn-primary" onclick="addToCart(${p.id})" ${p.quantity <= 0 ? "disabled" : ""}>
                    ${p.quantity > 0 ? "Thêm" : "Hết hàng"}
                </button>
            </div>
        </div>
    `).join("");
}

window.addToCart = function (productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    const qtyInput = document.getElementById(`qty-${productId}`);
    const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);

    const existing = state.cart.find(item => item.productId === productId);
    const totalRequested = (existing ? existing.quantity : 0) + qty;

    if (totalRequested > product.quantity) {
        showToast(`Chỉ còn ${product.quantity} sản phẩm "${product.name}" trong kho`, "error");
        return;
    }

    if (existing) {
        existing.quantity += qty;
    } else {
        state.cart.push({
            productId: product.id,
            productName: product.name,
            unitPrice: product.price,
            quantity: qty
        });
    }

    renderCart();
};

window.removeFromCart = function (productId) {
    state.cart = state.cart.filter(item => item.productId !== productId);
    renderCart();
};

function renderCart() {
    const container = document.getElementById("cartList");
    const totalEl = document.getElementById("cartTotal");

    if (!state.cart.length) {
        container.innerHTML = `<p class="muted">Giỏ hàng trống.</p>`;
        totalEl.textContent = formatMoney(0);
        return;
    }

    let total = 0;
    container.innerHTML = state.cart.map(item => {
        const lineTotal = item.quantity * item.unitPrice;
        total += lineTotal;
        return `
            <div class="cart-item">
                <div>
                    <strong>${item.productName}</strong>
                    <div class="muted">${item.quantity} × ${formatMoney(item.unitPrice)} = ${formatMoney(lineTotal)}</div>
                </div>
                <button class="btn btn-outline" onclick="removeFromCart(${item.productId})">Xóa</button>
            </div>
        `;
    }).join("");

    totalEl.textContent = formatMoney(total);
}

async function handleCheckout(e) {
    e.preventDefault();

    if (!state.token) {
        showToast("Vui lòng đăng nhập trước khi đặt hàng", "error");
        return;
    }

    if (!state.cart.length) {
        showToast("Giỏ hàng đang trống", "error");
        return;
    }

    const customerName = document.getElementById("customerName").value.trim();
    const customerEmail = document.getElementById("customerEmail").value.trim();

    try {
        const order = await request("POST", `${API.order}/orders`, {
            customer_name: customerName,
            customer_email: customerEmail
        });

        for (const item of state.cart) {
            await request("POST", `${API.order}/order_items`, {
                order_id: order.id,
                product_id: item.productId,
                product_name: item.productName,
                quantity: item.quantity,
                unit_price: item.unitPrice
            });

            const product = state.products.find(p => p.id === item.productId);
            const remaining = Math.max(0, product.quantity - item.quantity);

            await request("PUT", `${API.product}/products/${product.id}`, {
                name: product.name,
                description: product.description,
                price: product.price,
                quantity: remaining
            });
        }

        state.cart = [];
        renderCart();
        document.getElementById("checkoutForm").reset();
        await Promise.all([loadProducts(), loadOrders()]);
        showToast(`Đã tạo đơn hàng #${order.id} và cập nhật tồn kho`);
    } catch (err) {
        showToast(`Lỗi đặt hàng: ${err.message}`, "error");
    }
}

async function loadOrders() {
    if (!state.token) return;
    try {
        state.orders = await request("GET", `${API.order}/orders`);
        renderOrders();
    } catch (err) {
        showToast(`Không tải được đơn hàng: ${err.message}`, "error");
    }
}

function renderOrders() {
    const container = document.getElementById("orderList");
    if (!state.orders.length) {
        container.innerHTML = `<p class="muted">Chưa có đơn hàng nào.</p>`;
        return;
    }

    container.innerHTML = [...state.orders].reverse().map(order => {
        const itemsHtml = (order.items || []).map(i =>
            `<li>${i.productName || `SP #${i.productId}`} — SL: ${i.quantity} × ${formatMoney(i.unitPrice)} = ${formatMoney(i.totalPrice)}</li>`
        ).join("");

        const actionsHtml = order.status === "pending" ? `
            <div class="order-actions">
                <button class="btn btn-success" onclick="completeOrder(${order.id})">Hoàn tất thanh toán & Tạo báo cáo</button>
                <button class="btn btn-danger" onclick="cancelOrder(${order.id})">Hủy đơn</button>
            </div>
        ` : "";

        return `
            <div class="order-item">
                <div class="order-top">
                    <div>
                        <strong>Đơn hàng #${order.id}</strong> · ${order.customerName} (${order.customerEmail})
                    </div>
                    <div>
                        <span class="price">${formatMoney(order.totalAmount)}</span>
                        <span class="badge badge-${order.status}">${order.status}</span>
                    </div>
                </div>
                <ul class="order-lines">${itemsHtml || "<li>Chưa có sản phẩm</li>"}</ul>
                ${actionsHtml}
            </div>
        `;
    }).join("");
}

window.completeOrder = async function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;

    try {
        await request("PUT", `${API.order}/orders/${orderId}`, { status: "completed" });

        const reportItems = (order.items || []).map(item => {
            const revenue = Number(item.unitPrice) * Number(item.quantity);
            const cost = Number((revenue * COST_RATIO).toFixed(2));
            return {
                product_id: item.productId,
                product_name: item.productName,
                total_sold: item.quantity,
                revenue,
                cost
            };
        });

        await request("POST", `${API.report}/reports/orders`, {
            order_id: order.id,
            customer_name: order.customerName,
            items: reportItems
        });

        if (reportItems.length > 0) {
            await request("POST", `${API.report}/reports/products`, reportItems);
        }

        await Promise.all([loadOrders(), loadReports()]);
        showToast(`Đơn hàng #${orderId} đã hoàn tất và đồng bộ báo cáo`);
    } catch (err) {
        showToast(`Lỗi hoàn tất đơn: ${err.message}`, "error");
    }
};

window.cancelOrder = async function (orderId) {
    try {
        await request("PUT", `${API.order}/orders/${orderId}`, { status: "cancelled" });
        await loadOrders();
        showToast(`Đã hủy đơn hàng #${orderId}`);
    } catch (err) {
        showToast(`Lỗi hủy đơn: ${err.message}`, "error");
    }
};

async function loadReports() {
    if (!state.token) return;
    try {
        const [orderReports, productReports] = await Promise.all([
            request("GET", `${API.report}/reports/orders`),
            request("GET", `${API.report}/reports/products`)
        ]);
        state.orderReports = orderReports;
        state.productReports = productReports;
        renderKpis();
        renderOrderReports(orderReports);
        renderProductReports(productReports);
    } catch (err) {
        showToast(`Không tải được báo cáo: ${err.message}`, "error");
    }
}

function renderKpis() {
    const totalOrders = state.orderReports.length;
    const totalSold = state.orderReports.reduce((sum, r) => sum + (r.totalSold || 0), 0);
    const totalRevenue = state.orderReports.reduce((sum, r) => sum + (r.revenue || 0), 0);
    const totalProfit = state.orderReports.reduce((sum, r) => sum + (r.profit || 0), 0);

    document.getElementById("kpiGrid").innerHTML = `
        <div class="kpi-card">
            <div class="kpi-label">Đơn đã báo cáo</div>
            <div class="kpi-value">${totalOrders}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Tổng SL đã bán</div>
            <div class="kpi-value">${totalSold}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Tổng doanh thu</div>
            <div class="kpi-value">${formatMoney(totalRevenue)}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Tổng lợi nhuận</div>
            <div class="kpi-value">${formatMoney(totalProfit)}</div>
        </div>
    `;
}

function renderOrderReports(list) {
    const tbody = document.getElementById("orderReportTable");
    if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="muted">Chưa có báo cáo đơn hàng.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>#${r.orderId ?? "-"}</td>
            <td>${r.customerName || "-"}</td>
            <td>${r.totalSold}</td>
            <td>${formatMoney(r.revenue)}</td>
            <td>${formatMoney(r.cost)}</td>
            <td><strong>${formatMoney(r.profit)}</strong></td>
        </tr>
    `).join("");
}

function renderProductReports(list) {
    const tbody = document.getElementById("productReportTable");
    if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="muted">Chưa có báo cáo sản phẩm.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>#${r.productId ?? "-"}</td>
            <td>${r.productName || "-"}</td>
            <td>${r.totalSold}</td>
            <td>${formatMoney(r.revenue)}</td>
            <td>${formatMoney(r.cost)}</td>
            <td><strong>${formatMoney(r.profit)}</strong></td>
        </tr>
    `).join("");
}

async function searchOrderReportById() {
    const id = document.getElementById("orderReportSearchId").value.trim();
    if (!id) return loadReports();
    try {
        const report = await request("GET", `${API.report}/reports/orders/${id}`);
        renderOrderReports([report]);
    } catch (err) {
        renderOrderReports([]);
        showToast(`Không tìm thấy báo cáo đơn hàng #${id}`, "error");
    }
}

async function searchProductReportById() {
    const id = document.getElementById("productReportSearchId").value.trim();
    if (!id) return loadReports();
    try {
        const report = await request("GET", `${API.report}/reports/products/${id}`);
        renderProductReports([report]);
    } catch (err) {
        renderProductReports([]);
        showToast(`Không tìm thấy báo cáo sản phẩm #${id}`, "error");
    }
}

function setupTabs() {
    document.querySelectorAll(".tab").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
            document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");

            if (btn.dataset.tab === "orders") loadOrders();
            if (btn.dataset.tab === "reports") loadReports();
        });
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    setupTabs();
    renderAuth();
    renderCart();

    document.getElementById("loginForm").addEventListener("submit", handleLogin);
    document.getElementById("checkoutForm").addEventListener("submit", handleCheckout);
    document.getElementById("reloadProductsBtn").addEventListener("click", loadProducts);
    document.getElementById("reloadOrdersBtn").addEventListener("click", loadOrders);
    document.getElementById("reloadReportsBtn").addEventListener("click", loadReports);
    document.getElementById("searchOrderReportBtn").addEventListener("click", searchOrderReportById);
    document.getElementById("searchProductReportBtn").addEventListener("click", searchProductReportById);
    document.getElementById("clearLogBtn").addEventListener("click", () => {
        document.getElementById("apiLog").innerHTML = "";
    });

    await loadProducts();
    if (state.token) {
        await Promise.all([loadOrders(), loadReports()]);
    }
});
