




"use strict";

// =====================================
// GADGET POS - ZAMBOANGA CITY
// =====================================

// DEMO LOGIN
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin123";

// DEFAULT PRODUCTS
const defaultProducts = [
    {id: 1, barcode: "100001", name: "Samsung A15", category: "Cellphone", price: 8500, stock: 10},
    {id: 2, barcode: "100002", name: "iPhone 13", category: "Cellphone", price: 22000, stock: 5},
    {id: 3, barcode: "100003", name: "Redmi Note 13", category: "Cellphone", price: 9500, stock: 8},
    {id: 4, barcode: "100004", name: "Bluetooth Earphones", category: "Accessories", price: 500, stock: 20},
    {id: 5, barcode: "100005", name: "Power Bank", category: "Accessories", price: 850, stock: 15},
    {id: 6, barcode: "100006", name: "Charger", category: "Accessories", price: 250, stock: 30},
    {id: 7, barcode: "100007", name: "Smart Watch", category: "Gadgets", price: 1500, stock: 12}
];

// STORAGE
function loadData(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (error) {
        console.error("Storage error:", error);
        return fallback;
    }
}

let products = loadData("gadget_products", defaultProducts);
let customers = loadData("gadget_customers", []);
let sales = loadData("gadget_sales", []);
let cart = [];

// SAVE
function saveData() {
    try {
        localStorage.setItem("gadget_products", JSON.stringify(products));
        localStorage.setItem("gadget_customers", JSON.stringify(customers));
        localStorage.setItem("gadget_sales", JSON.stringify(sales));
        return true;
    } catch (error) {
        alert("Unable to save data. Browser storage may be full.");
        console.error(error);
        return false;
    }
}

// MONEY FORMAT
function money(amount) {
    return "₱" + Number(amount).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// SAFE HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

// =====================================
// LOGIN SYSTEM
// =====================================

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    if (username === DEMO_USERNAME && password === DEMO_PASSWORD) {
        sessionStorage.setItem("gadget_logged_in", "true");
        openSystem();
    } else {
        document.getElementById("loginError").textContent =
            "Incorrect username or password!";
    }
});

function openSystem() {
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    initializePOS();
}

function logout() {
    sessionStorage.removeItem("gadget_logged_in");
    cart = [];

    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("loginForm").reset();
}

if (sessionStorage.getItem("gadget_logged_in") === "true") {
    openSystem();
}

// =====================================
// NAVIGATION
// =====================================

function showSection(sectionId, button) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(sectionId).classList.remove("hidden");

    document.querySelectorAll(".sidebar button").forEach(btn => {
        btn.classList.remove("active");
    });

    if (button) button.classList.add("active");

    renderAll();
}

// =====================================
// PRODUCT MANAGEMENT
// =====================================

function addProduct() {
    const barcode = document.getElementById("productBarcode").value.trim();
    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value.trim();
    const priceText = document.getElementById("productPrice").value;
    const stockText = document.getElementById("productStock").value;

    const price = Number(priceText);
    const stock = Number(stockText);

    if (!barcode || !name || !category ||
        priceText === "" || stockText === "" ||
        !Number.isFinite(price) || !Number.isInteger(stock) ||
        price <= 0 || stock < 0) {
        alert("Please enter valid product information.");
        return;
    }

    if (products.some(p => p.barcode === barcode)) {
        alert("Barcode already exists!");
        return;
    }

    products.push({
        id: Date.now(),
        barcode,
        name,
        category,
        price,
        stock
    });

    if (!saveData()) {
        products.pop();
        return;
    }

    document.getElementById("productBarcode").value = "";
    document.getElementById("productName").value = "";
    document.getElementById("productCategory").value = "";
    document.getElementById("productPrice").value = "";
    document.getElementById("productStock").value = "";

    renderAll();
    alert("Product successfully added!");
}

function renderProducts() {
    const table = document.getElementById("productTable");
    if (!table) return;

    const search = document.getElementById("productSearch").value.toLowerCase();

    table.innerHTML = products
        .filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.category.toLowerCase().includes(search) ||
            p.barcode.includes(search)
        )
        .map(p => `
            <tr>
                <td>${escapeHTML(p.barcode)}</td>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>${money(p.price)}</td>
                <td>${p.stock}</td>
                <td>
                    <button class="delete-btn"
                        onclick="deleteProduct(${p.id})">Delete</button>
                </td>
            </tr>
        `).join("");
}

function deleteProduct(id) {
    if (cart.some(item => item.id === id)) {
        alert("Remove this product from the cart first.");
        return;
    }

    if (!confirm("Delete this product?")) return;

    const oldProducts = products;
    products = products.filter(p => p.id !== id);

    if (!saveData()) {
        products = oldProducts;
        return;
    }

    renderAll();
}

// =====================================
// BARCODE SCANNER
// =====================================

function scanBarcode() {
    const code = document.getElementById("barcodeInput").value.trim();

    if (!code) {
        alert("Please scan or enter a barcode.");
        return;
    }

    const product = products.find(p => p.barcode === code);

    if (!product) {
        alert("Product barcode not found!");
        return;
    }

    addToCart(product.id);

    document.getElementById("barcodeInput").value = "";
    document.getElementById("barcodeInput").focus();
}

document.getElementById("barcodeInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        scanBarcode();
    }
});

// =====================================
// POINT OF SALE
// =====================================

function renderPOS() {
    const container = document.getElementById("posProducts");
    if (!container) return;

    const search = document.getElementById("posSearch").value.toLowerCase();

    container.innerHTML = products
        .filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.category.toLowerCase().includes(search) ||
            p.barcode.includes(search)
        )
        .map(p => `
            <div class="product-card">
                <h3>${escapeHTML(p.name)}</h3>
                <p>${money(p.price)}</p>
                <small>Barcode: ${escapeHTML(p.barcode)}</small><br>
                <small>Stock: ${p.stock}</small>
                <button onclick="addToCart(${p.id})"
                    ${p.stock <= 0 ? "disabled" : ""}>
                    ${p.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                </button>
            </div>
        `).join("");
}

function addToCart(id) {
    const product = products.find(p => p.id === id);

    if (!product || product.stock <= 0) {
        alert("Product is out of stock!");
        return;
    }

    const existing = cart.find(item => item.id === id);

    if (existing) {
        if (existing.quantity >= product.stock) {
            alert("Not enough stock!");
            return;
        }
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    renderCart();
}

function renderCart() {
    const container = document.getElementById("cartItems");
    if (!container) return;

    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${escapeHTML(item.name)}</strong><br>
                ${money(item.price)} x ${item.quantity}
            </div>
            <div>
                ${money(item.price * item.quantity)}
                <br>
                <button onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        </div>
    `).join("");

    document.getElementById("cartTotal").textContent = money(getTotal());
    calculateChange();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    renderCart();
}

function getTotal() {
    return cart.reduce((sum, item) =>
        sum + item.price * item.quantity, 0
    );
}

function calculateChange() {
    const cashInput = document.getElementById("cashReceived");
    if (!cashInput) return;

    const cash = Number(cashInput.value) || 0;
    const change = cash - getTotal();

    document.getElementById("change").textContent =
        money(Math.max(0, change));
}

function clearCart() {
    cart = [];
    document.getElementById("cashReceived").value = "";
    renderCart();
}

// =====================================
// CUSTOMER MANAGEMENT
// =====================================

function addCustomer() {
    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();

    if (!name || !phone) {
        alert("Customer name and phone are required.");
        return;
    }

    customers.push({
        id: Date.now(),
        name,
        phone,
        address
    });

    if (!saveData()) {
        customers.pop();
        return;
    }

    document.getElementById("customerName").value = "";
    document.getElementById("customerPhone").value = "";
    document.getElementById("customerAddress").value = "";

    renderAll();
    alert("Customer added successfully!");
}

function renderCustomers() {
    const table = document.getElementById("customerTable");
    if (!table) return;

    table.innerHTML = customers.map(c => `
        <tr>
            <td>${escapeHTML(c.name)}</td>
            <td>${escapeHTML(c.phone)}</td>
            <td>${escapeHTML(c.address || "-")}</td>
            <td>
                <button class="delete-btn"
                    onclick="deleteCustomer(${c.id})">Delete</button>
            </td>
        </tr>
    `).join("");

    const select = document.getElementById("customerSelect");
    const selected = select.value;

    select.innerHTML = '<option value="">Walk-in Customer</option>' +
        customers.map(c =>
            `<option value="${c.id}">${escapeHTML(c.name)}</option>`
        ).join("");

    if (customers.some(c => String(c.id) === selected)) {
        select.value = selected;
    }
}

function deleteCustomer(id) {
    if (!confirm("Delete this customer?")) return;

    const oldCustomers = customers;
    customers = customers.filter(c => c.id !== id);

    if (!saveData()) {
        customers = oldCustomers;
        return;
    }

    renderCustomers();
    updateDashboard();
}

// =====================================
// INVENTORY MANAGEMENT
// =====================================

function renderInventory() {
    const table = document.getElementById("inventoryTable");
    if (!table) return;

    table.innerHTML = products.map(p => {
        const low = p.stock <= 5;

        return `
            <tr>
                <td>${escapeHTML(p.barcode)}</td>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>${p.stock}</td>
                <td class="${low ? "low-stock" : "available"}">
                    ${p.stock === 0 ? "OUT OF STOCK" :
                      low ? "LOW STOCK" : "AVAILABLE"}
                </td>
            </tr>
        `;
    }).join("");

    const select = document.getElementById("stockProduct");

    select.innerHTML = products.map(p =>
        `<option value="${p.id}">${escapeHTML(p.name)} - Stock: ${p.stock}</option>`
    ).join("");

    const lowProducts = products.filter(p => p.stock <= 5);

    document.getElementById("lowStockAlert").innerHTML =
        lowProducts.length
        ? `<div class="panel low-stock">
            Warning! ${lowProducts.length} product(s) have low stock.
           </div>`
        : "";
    
    document.getElementById("dashboardLowStock").innerHTML =
        lowProducts.length
        ? lowProducts.map(p =>
            `<p class="low-stock">${escapeHTML(p.name)} - ${p.stock} left</p>`
          ).join("")
        : "<p>All products have sufficient stock.</p>";
}

function addStock() {
    const id = Number(document.getElementById("stockProduct").value);
    const quantityText = document.getElementById("stockQuantity").value;
    const quantity = Number(quantityText);

    const product = products.find(p => p.id === id);

    if (!product || quantityText === "" ||
        !Number.isInteger(quantity) || quantity <= 0) {
        alert("Select a product and enter a valid quantity.");
        return;
    }

    const oldStock = product.stock;
    product.stock += quantity;

    if (!saveData()) {
        product.stock = oldStock;
        return;
    }

    document.getElementById("stockQuantity").value = "";

    renderAll();
    alert("Inventory successfully updated!");
}

// =====================================
// CHECKOUT AND RECEIPT
// =====================================

function checkout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Check inventory before payment
    for (const item of cart) {
        const product = products.find(p => p.id === item.id);

        if (!product || product.stock < item.quantity) {
            alert("Insufficient stock: " + item.name);
            return;
        }
    }

    const total = getTotal();
    const cash = Number(document.getElementById("cashReceived").value);

    if (!Number.isFinite(cash) || cash < total) {
        alert("Insufficient cash payment!");
        return;
    }

    const customerId = document.getElementById("customerSelect").value;
    const customer = customers.find(c => String(c.id) === customerId);

    const transaction = {
        id: "TRX-" + Date.now(),
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleString("en-PH"),
        customer: customer ? customer.name : "Walk-in Customer",
        items: cart.map(item => ({...item})),
        total,
        cash,
        change: cash - total
    };

    const oldProducts = JSON.stringify(products);

    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        product.stock -= item.quantity;
    });

    sales.push(transaction);

    if (!saveData()) {
        products = JSON.parse(oldProducts);
        sales.pop();
        return;
    }

    printReceipt(transaction);

    cart = [];
    document.getElementById("cashReceived").value = "";
    document.getElementById("customerSelect").value = "";

    renderCart();
    renderAll();

    alert("Payment successful!");
}

function printReceipt(transaction) {
    const receipt = window.open("", "_blank", "width=400,height=650");

    if (!receipt) {
        alert("Allow pop-ups to print the receipt.");
        return;
    }

    const rows = transaction.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>${money(item.price * item.quantity)}</td>
        </tr>
    `).join("");

    receipt.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Gadget POS Receipt</title>
            <style>
                body {font-family:Arial;padding:20px;color:black;}
                h2,p {text-align:center;}
                table {width:100%;border-collapse:collapse;}
                td,th {padding:8px 3px;border-bottom:1px dashed #aaa;text-align:left;}
                .right {text-align:right;}
                button {padding:10px;width:100%;margin-top:15px;}
            </style>
        </head>
        <body>
            <h2>GADGET POS</h2>
            <p>Zamboanga City</p>
            <hr>
            <p>Transaction: ${escapeHTML(transaction.id)}</p>
            <p>${escapeHTML(transaction.date)}</p>
            <p>Customer: ${escapeHTML(transaction.customer)}</p>
            <hr>
            <table>
                <tr><th>Product</th><th>Qty</th><th>Amount</th></tr>
                ${rows}
            </table>
            <hr>
            <p class="right">Total: ${money(transaction.total)}</p>
            <p class="right">Cash: ${money(transaction.cash)}</p>
            <p class="right">Change: ${money(transaction.change)}</p>
            <hr>
            <p>Thank you for shopping!</p>
            <p>Come Again!</p>
            <button onclick="window.print()">PRINT RECEIPT</button>
        </body>
        </html>
    `);

    receipt.document.close();
}

function reprintReceipt(id) {
    const transaction = sales.find(s => s.id === id);
    if (!transaction) return;

    printReceipt(transaction);
}

// =====================================
// SALES HISTORY
// =====================================

function renderSales() {
    const table = document.getElementById("salesTable");
    if (!table) return;

    table.innerHTML = [...sales].reverse().map(s => `
        <tr>
            <td>${escapeHTML(s.id)}</td>
            <td>${escapeHTML(s.date)}</td>
            <td>${escapeHTML(s.customer || "Walk-in Customer")}</td>
            <td>${money(s.total)}</td>
            <td>${money(s.cash)}</td>
            <td>${money(s.change)}</td>
            <td>
                <button onclick="reprintReceipt('${escapeHTML(s.id)}')">
                    Print
                </button>
            </td>
        </tr>
    `).join("");
}

// =====================================
// DAILY AND MONTHLY SALES REPORTS
// =====================================

function generateReport() {
    const start = document.getElementById("reportStart").value;
    const end = document.getElementById("reportEnd").value;

    if (start && end && start > end) {
        alert("Start date cannot be later than end date.");
        return;
    }

    const filtered = sales.filter(s => {
        const date = s.timestamp.slice(0, 10);

        return (!start || date >= start) &&
               (!end || date <= end);
    });

    const total = filtered.reduce((sum, s) => sum + s.total, 0);
    const transactions = filtered.length;
    const items = filtered.reduce((sum, s) =>
        sum + s.items.reduce((n, item) => n + item.quantity, 0), 0
    );

    document.getElementById("reportTotal").textContent = money(total);
    document.getElementById("reportTransactions").textContent = transactions;
    document.getElementById("reportItems").textContent = items;

    document.getElementById("reportTable").innerHTML =
        [...filtered].reverse().map(s => `
            <tr>
                <td>${escapeHTML(s.date)}</td>
                <td>${escapeHTML(s.id)}</td>
                <td>${escapeHTML(s.customer || "Walk-in Customer")}</td>
                <td>${money(s.total)}</td>
            </tr>
        `).join("");
}

function printReport() {
    const content = document.getElementById("reports").innerHTML;
    const reportWindow = window.open("", "_blank", "width=900,height=700");

    if (!reportWindow) {
        alert("Please allow pop-ups to print the report.");
        return;
    }

    reportWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Gadget POS Sales Report</title>
            <style>
                body {font-family:Arial;padding:25px;}
                h2,h3 {margin-bottom:15px;}
                .panel {margin-bottom:20px;}
                table {width:100%;border-collapse:collapse;}
                th,td {border:1px solid #ccc;padding:10px;text-align:left;}
                th {background:#eee;}
                button,input,select {display:none;}
                .stats {display:flex;gap:15px;}
                .stat-card {padding:10px;border:1px solid #ccc;}
            </style>
        </head>
        <body>
            <h1>GADGET POS - ZAMBOANGA CITY</h1>
            <h2>Sales Report</h2>
            ${content}
            <p>Generated: ${new Date().toLocaleString("en-PH")}</p>
        </body>
        </html>
    `);

    reportWindow.document.close();
    reportWindow.onload = () => reportWindow.print();
}

// =====================================
// DASHBOARD
// =====================================

function updateDashboard() {
    document.getElementById("totalProducts").textContent = products.length;

    const total = sales.reduce((sum, s) => sum + s.total, 0);

    document.getElementById("totalSales").textContent = money(total);
    document.getElementById("totalTransactions").textContent = sales.length;
    document.getElementById("totalCustomers").textContent = customers.length;
}

// =====================================
// INITIALIZATION
// =====================================

function renderAll() {
    updateDashboard();
    renderProducts();
    renderPOS();
    renderCart();
    renderCustomers();
    renderInventory();
    renderSales();
}

function initializePOS() {
    renderAll();

    // Default report: current month
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    document.getElementById("reportStart").value =
        monthStart.toLocaleDateString("en-CA");

    document.getElementById("reportEnd").value =
        today.toLocaleDateString("en-CA");

    generateReport();
}
