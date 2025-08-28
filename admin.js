const loginDiv = document.getElementById('loginDiv');
const adminUI = document.getElementById('adminUI');
const loginBtn = document.getElementById('loginBtn');
const loginMsg = document.getElementById('loginMsg');

const refreshBtn = document.getElementById('refreshBtn');
const addNewBtn = document.getElementById('addNewBtn'); // NEW: Add button
const productList = document.getElementById('productList');
const productForm = document.getElementById('productForm');

let ADMIN_TOKEN = localStorage.getItem('admin_token') || null;
let currentEditingId = null; // Track what we're editing

// show admin UI if token exists
if (ADMIN_TOKEN) {
  showAdmin();
}

// Login flow
loginBtn.addEventListener('click', async () => {
  const password = document.getElementById('adminPass').value.trim();
  if (!password) { loginMsg.textContent = 'Enter password'; return; }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (data.ok && data.token) {
      ADMIN_TOKEN = data.token;
      localStorage.setItem('admin_token', ADMIN_TOKEN);
      showAdmin();
    } else {
      loginMsg.textContent = data.error || 'Login failed';
    }
  } catch (err) {
    console.error(err);
    loginMsg.textContent = 'Network error';
  }
});

function showAdmin() {
  loginDiv.style.display = 'none';
  adminUI.style.display = 'block';
  resetForm(); // Reset form to "add new" mode
  refreshProducts();
}

// NEW: Reset form to "add new" mode
function resetForm() {
  currentEditingId = null;
  productForm.reset();
  document.getElementById('prodId').value = '';
  document.getElementById('formTitle').textContent = 'Add New Product';
  document.getElementById('prodName').focus();
}

// Fetch & show products
async function refreshProducts() {
  productList.innerHTML = 'Loading...';
  const res = await fetch('/api/products');
  const list = await res.json();
  productList.innerHTML = '';
  
  list.forEach(p => {
    const el = document.createElement('div');
    el.style.border = '1px solid #ddd';
    el.style.padding = '12px';
    el.style.margin = '10px 0';
    el.style.borderRadius = '8px';
    el.style.cursor = 'pointer'; // Make whole div clickable
    el.classList.add('product-item');
    
    el.innerHTML = `
      <div style="display: flex; align-items: center; gap: 15px;">
        <img src="${p.imageUrl || 'https://via.placeholder.com/80'}" 
             style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
        <div style="flex-grow: 1;">
          <strong>${p.name}</strong><br>
          ${p.brand ? `${p.brand} • ` : ''}${p.size ? `Size: ${p.size} • ` : ''}
          <span style="color: #e67e22; font-weight: bold;">${p.price} TZS</span>
        </div>
        <div>
          <button data-id="${p._id}" class="editBtn" style="background: #3498db;">Edit</button>
          <button data-id="${p._id}" class="delBtn" style="background: #e74c3c;">Delete</button>
        </div>
      </div>
    `;
    
    // Make entire product item clickable for editing
    el.addEventListener('click', (e) => {
      if (!e.target.classList.contains('delBtn')) {
        editProduct(p._id);
      }
    });
    
    productList.appendChild(el);
  });

  // attach delete actions
  document.querySelectorAll('.delBtn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); // Prevent triggering the parent click
    deleteProduct(e.target.dataset.id);
  }));
}

// Edit product: fill form
async function editProduct(id) {
  const res = await fetch('/api/products/' + id);
  const p = await res.json();
  
  currentEditingId = p._id;
  document.getElementById('prodId').value = p._id;
  document.getElementById('prodName').value = p.name;
  document.getElementById('prodBrand').value = p.brand || '';
  document.getElementById('prodSize').value = p.size || '';
  document.getElementById('prodPrice').value = p.price || 0;
  document.getElementById('prodDesc').value = p.description || '';
  document.getElementById('prodImageUrl').value = p.imageUrl || '';
  
  // Change form title to edit mode
  document.getElementById('formTitle').textContent = 'Edit Product';
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Delete product
async function deleteProduct(id) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  await fetch('/api/products/' + id, { 
    method: 'DELETE', 
    headers: { 'x-admin-token': ADMIN_TOKEN } 
  });
  refreshProducts();
}

// Handle product form submit
productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const id = document.getElementById('prodId').value || null;
  const name = document.getElementById('prodName').value.trim();
  const brand = document.getElementById('prodBrand').value.trim();
  const size = document.getElementById('prodSize').value.trim();
  const price = Number(document.getElementById('prodPrice').value) || 0;
  const description = document.getElementById('prodDesc').value.trim();
  const imageUrlField = document.getElementById('prodImageUrl');

  let imageUrl = imageUrlField.value.trim();

  // Validate required fields
  if (!name || !price) {
    alert('Product name and price are required!');
    return;
  }

  // If a file was selected, upload it
  const fileInput = document.getElementById('prodImageFile');
  if (fileInput.files && fileInput.files[0]) {
    const fd = new FormData();
    fd.append('image', fileInput.files[0]);
    try {
      const upl = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'x-admin-token': ADMIN_TOKEN },
        body: fd
      });
      const uplData = await upl.json();
      if (uplData.ok && uplData.url) {
        imageUrl = uplData.url;
      } else {
        alert('Image upload failed');
        return;
      }
    } catch (err) {
      alert('Image upload error: ' + err.message);
      return;
    }
  }

  const payload = { name, brand, size, price, description, imageUrl };

  try {
    let res;
    if (id) {
      // Update existing product
      res = await fetch('/api/products/' + id, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json', 
          'x-admin-token': ADMIN_TOKEN 
        },
        body: JSON.stringify(payload)
      });
    } else {
      // Create new product
      res = await fetch('/api/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'x-admin-token': ADMIN_TOKEN 
        },
        body: JSON.stringify(payload)
      });
    }
    
    if (res.ok) {
      alert('Product saved successfully!');
      resetForm(); // NEW: Reset form after save
      refreshProducts();
    } else {
      const err = await res.json();
      alert('Error: ' + (err.error || 'Unknown error'));
    }
  } catch (err) {
    console.error(err);
    alert('Network error. Please check your connection.');
  }
});

// NEW: Add button functionality
addNewBtn.addEventListener('click', resetForm);

// Refresh button
refreshBtn.addEventListener('click', refreshProducts);

// NEW: Keyboard shortcut - Escape to cancel edit
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && currentEditingId) {
    resetForm();
  }
});