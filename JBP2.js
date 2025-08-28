// ==============================
// STEP 1: Select main elements
// ==============================
const productsContainer = document.getElementById('products');
const buyBtn = document.getElementById('buyBtn');
const checkoutSection = document.getElementById('checkout');
const totalPriceElement = document.getElementById('totalPrice');
const confirmBtn = document.getElementById('confirmBtn');
const confirmationSection = document.getElementById('confirmation');

// ==============================
// STEP 2: Load products from MongoDB via backend API
// ==============================
fetch("/api/products")
    .then(res => res.json())
    .then(products => {
        products.forEach(p => {
            const image = p.imageUrl || "https://via.placeholder.com/150?text=No+Image";
            const name = p.name || "Unnamed";
            const brand = p.brand || "Unknown";
            const price = p.price || 0;
            const description = p.description || ""; // ✅ include description if available

            const productDiv = document.createElement("div");
            productDiv.classList.add("product");

            productDiv.innerHTML = `
                <div class="product-image">
                    <img src="${image}" alt="${name}" loading="lazy"
                         referrerpolicy="no-referrer"
                         onerror="this.onerror=null; this.src='https://via.placeholder.com/150?text=No+Image';">
                </div>
                <div class="product-info">
                    <p><strong>${name}</strong></p>
                    <p>Brand: ${brand}</p>
                    <p>Price: ${price} Shillings</p>
                    <p>${description}</p> <!-- ✅ show description -->
                </div>
                <div class="product-select">
                    <label>
                        <input type="checkbox" value="${price}" data-name="${name}">
                        Select
                    </label>
                </div>
            `;

            productsContainer.appendChild(productDiv);
        });
    })
    .catch(err => console.error("Error loading products:", err));

// ==============================
// STEP 3: Handle "Buy" button
// ==============================
buyBtn.addEventListener('click', () => {
    const productCheckboxes = document.querySelectorAll('#products input[type="checkbox"]');
    let total = 0;

    productCheckboxes.forEach(checkbox => {
        if (checkbox.checked) {
            total += parseFloat(checkbox.value);
        }
    });

    if (total === 0) {
        alert('Please select at least one product before buying.');
        return;
    }

    totalPriceElement.textContent = `Total Price: ${total} Shillings`;
    checkoutSection.style.display = 'block';
    checkoutSection.scrollIntoView({ behavior: 'smooth' });
});

// ==============================
// STEP 4: Handle confirming purchase
// ==============================
confirmBtn.addEventListener('click', () => {
    const phone = document.getElementById('phone').value;
    const location = document.getElementById('location').value;
    const payment = document.getElementById('payment').value;

    if (phone === '' || location === '') {
        alert('Please enter your phone number and delivery location.');
        return;
    }

    // ✅ WhatsApp integration
    const message = `New Order:
- Phone: ${phone}
- Location: ${location}
- Payment: ${payment}
- ${totalPriceElement.textContent}`;

    // Replace with your real WhatsApp number (with country code, no "+")
    const whatsappNumber = "255712393685";
    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");

    checkoutSection.style.display = 'none';
    confirmationSection.style.display = 'block';

    console.log(`Order confirmed! Message sent to WhatsApp.`);
});