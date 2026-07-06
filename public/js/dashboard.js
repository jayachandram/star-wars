/**
 * dashboard.js — Dashboard Page Logic
 *
 * Handles:
 * - Checking authentication (redirects to login if no token)
 * - Loading data from the selected resource API
 * - Rendering data in a table with Edit and Delete buttons
 * - Search and pagination
 * - Add New and Edit record forms (dynamically generated per resource)
 * - Delete confirmation
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const API_BASE = '/api';

// ─── State Variables ──────────────────────────────────────────────────────────

let currentResource = 'people'; // Currently selected resource
let currentPage = 1;            // Current pagination page
let totalPages = 1;             // Total pages from server
let editingId = null;           // ID of record being edited (null = adding new)
let deleteTargetId = null;      // ID of record to delete

// ─── Auth Guard ───────────────────────────────────────────────────────────────

// Get token from localStorage — if missing, redirect to login
const token = localStorage.getItem('sw_token');
if (!token) {
  window.location.href = '/';
}

// Show logged-in username in navbar
const username = localStorage.getItem('sw_user') || 'Admin';
document.getElementById('nav-username').textContent = `Logged in as: ${username}`;

// ─── Resource Definitions ─────────────────────────────────────────────────────

/**
 * Define the fields for each resource.
 * This drives:
 * 1. Which columns appear in the table (tableColumns)
 * 2. Which form fields appear in the Add/Edit modal (formFields)
 *
 * formFields: { name, label, type ('text'|'number'|'textarea'), required }
 */
const resourceConfig = {
  people: {
    label: 'People',
    // Columns to show in the table
    tableColumns: ['name', 'gender', 'birth_year', 'height', 'mass', 'eye_color'],
    // Form fields for add/edit modal
    formFields: [
      { name: 'name',       label: 'Name',        type: 'text',   required: true  },
      { name: 'height',     label: 'Height (cm)',  type: 'text',   required: false },
      { name: 'mass',       label: 'Mass (kg)',    type: 'text',   required: false },
      { name: 'hair_color', label: 'Hair Color',   type: 'text',   required: false },
      { name: 'skin_color', label: 'Skin Color',   type: 'text',   required: false },
      { name: 'eye_color',  label: 'Eye Color',    type: 'text',   required: false },
      { name: 'birth_year', label: 'Birth Year',   type: 'text',   required: false },
      { name: 'gender',     label: 'Gender',       type: 'text',   required: false },
      { name: 'homeworld',  label: 'Homeworld',    type: 'text',   required: false },
    ],
  },
  planets: {
    label: 'Planets',
    tableColumns: ['name', 'climate', 'terrain', 'population', 'diameter'],
    formFields: [
      { name: 'name',            label: 'Name',             type: 'text', required: true  },
      { name: 'climate',         label: 'Climate',          type: 'text', required: false },
      { name: 'terrain',         label: 'Terrain',          type: 'text', required: false },
      { name: 'diameter',        label: 'Diameter (km)',     type: 'text', required: false },
      { name: 'gravity',         label: 'Gravity',          type: 'text', required: false },
      { name: 'population',      label: 'Population',       type: 'text', required: false },
      { name: 'rotation_period', label: 'Rotation Period',  type: 'text', required: false },
      { name: 'orbital_period',  label: 'Orbital Period',   type: 'text', required: false },
      { name: 'surface_water',   label: 'Surface Water %',  type: 'text', required: false },
    ],
  },
  films: {
    label: 'Films',
    tableColumns: ['title', 'episode_id', 'director', 'release_date', 'producer'],
    formFields: [
      { name: 'title',         label: 'Title',           type: 'text',     required: true  },
      { name: 'episode_id',    label: 'Episode ID',      type: 'number',   required: true  },
      { name: 'director',      label: 'Director',        type: 'text',     required: true  },
      { name: 'producer',      label: 'Producer',        type: 'text',     required: false },
      { name: 'release_date',  label: 'Release Date',    type: 'text',     required: false },
      { name: 'opening_crawl', label: 'Opening Crawl',   type: 'textarea', required: false },
    ],
  },
  starships: {
    label: 'Starships',
    tableColumns: ['name', 'model', 'manufacturer', 'starship_class', 'crew'],
    formFields: [
      { name: 'name',                   label: 'Name',                   type: 'text', required: true  },
      { name: 'model',                  label: 'Model',                  type: 'text', required: false },
      { name: 'manufacturer',           label: 'Manufacturer',           type: 'text', required: false },
      { name: 'starship_class',         label: 'Starship Class',         type: 'text', required: false },
      { name: 'cost_in_credits',        label: 'Cost in Credits',        type: 'text', required: false },
      { name: 'length',                 label: 'Length (m)',              type: 'text', required: false },
      { name: 'crew',                   label: 'Crew',                   type: 'text', required: false },
      { name: 'passengers',             label: 'Passengers',             type: 'text', required: false },
      { name: 'hyperdrive_rating',      label: 'Hyperdrive Rating',      type: 'text', required: false },
      { name: 'max_atmosphering_speed', label: 'Max Atmosphering Speed', type: 'text', required: false },
    ],
  },
  vehicles: {
    label: 'Vehicles',
    tableColumns: ['name', 'model', 'manufacturer', 'vehicle_class', 'crew'],
    formFields: [
      { name: 'name',                   label: 'Name',                   type: 'text', required: true  },
      { name: 'model',                  label: 'Model',                  type: 'text', required: false },
      { name: 'manufacturer',           label: 'Manufacturer',           type: 'text', required: false },
      { name: 'vehicle_class',          label: 'Vehicle Class',          type: 'text', required: false },
      { name: 'cost_in_credits',        label: 'Cost in Credits',        type: 'text', required: false },
      { name: 'length',                 label: 'Length (m)',              type: 'text', required: false },
      { name: 'crew',                   label: 'Crew',                   type: 'text', required: false },
      { name: 'passengers',             label: 'Passengers',             type: 'text', required: false },
      { name: 'cargo_capacity',         label: 'Cargo Capacity',         type: 'text', required: false },
      { name: 'max_atmosphering_speed', label: 'Max Atmosphering Speed', type: 'text', required: false },
    ],
  },
  species: {
    label: 'Species',
    tableColumns: ['name', 'classification', 'designation', 'language', 'average_lifespan'],
    formFields: [
      { name: 'name',             label: 'Name',             type: 'text', required: true  },
      { name: 'classification',   label: 'Classification',   type: 'text', required: false },
      { name: 'designation',      label: 'Designation',      type: 'text', required: false },
      { name: 'average_height',   label: 'Average Height',   type: 'text', required: false },
      { name: 'average_lifespan', label: 'Average Lifespan', type: 'text', required: false },
      { name: 'language',         label: 'Language',         type: 'text', required: false },
      { name: 'skin_colors',      label: 'Skin Colors',      type: 'text', required: false },
      { name: 'hair_colors',      label: 'Hair Colors',      type: 'text', required: false },
      { name: 'eye_colors',       label: 'Eye Colors',       type: 'text', required: false },
      { name: 'homeworld',        label: 'Homeworld',        type: 'text', required: false },
    ],
  },
};

// ─── DOM Element References ───────────────────────────────────────────────────

const resourceSelect   = document.getElementById('resource-select');
const searchInput      = document.getElementById('search-input');
const loadBtn          = document.getElementById('load-btn');
const addBtn           = document.getElementById('add-btn');
const dashboardAlert   = document.getElementById('dashboard-alert');
const tableLoading     = document.getElementById('table-loading');
const tableEmpty       = document.getElementById('table-empty');
const dataTable        = document.getElementById('data-table');
const tableHead        = document.getElementById('table-head');
const tableBody        = document.getElementById('table-body');
const pagination       = document.getElementById('pagination');
const prevBtn          = document.getElementById('prev-btn');
const nextBtn          = document.getElementById('next-btn');
const pageInfo         = document.getElementById('page-info');
const logoutBtn        = document.getElementById('logout-btn');

// Modal elements
const modalOverlay     = document.getElementById('modal-overlay');
const modalTitle       = document.getElementById('modal-title');
const modalClose       = document.getElementById('modal-close');
const cancelBtn        = document.getElementById('cancel-btn');
const recordForm       = document.getElementById('record-form');
const formFields       = document.getElementById('form-fields');
const saveBtn          = document.getElementById('save-btn');

// Delete modal elements
const deleteModalOverlay  = document.getElementById('delete-modal-overlay');
const deleteModalClose    = document.getElementById('delete-modal-close');
const deleteCancelBtn     = document.getElementById('delete-cancel-btn');
const deleteConfirmBtn    = document.getElementById('delete-confirm-btn');

// ─── Event Listeners ──────────────────────────────────────────────────────────

// Logout — clear token and go to login
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('sw_token');
  localStorage.removeItem('sw_user');
  window.location.href = '/';
});

// When resource dropdown changes, update current resource and reset page
resourceSelect.addEventListener('change', () => {
  currentResource = resourceSelect.value;
  currentPage = 1;
  searchInput.value = '';
  loadData();
});

// Load button click
loadBtn.addEventListener('click', () => {
  currentPage = 1;
  loadData();
});

// Search — trigger on Enter key
searchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    currentPage = 1;
    loadData();
  }
});

// Add New button — open modal for adding
addBtn.addEventListener('click', () => {
  openModal(null);
});

// Pagination
prevBtn.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage--;
    loadData();
  }
});

nextBtn.addEventListener('click', () => {
  if (currentPage < totalPages) {
    currentPage++;
    loadData();
  }
});

// Close modals
modalClose.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
deleteModalClose.addEventListener('click', closeDeleteModal);
deleteCancelBtn.addEventListener('click', closeDeleteModal);

// Close modal when clicking outside
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
deleteModalOverlay.addEventListener('click', (e) => {
  if (e.target === deleteModalOverlay) closeDeleteModal();
});

// Handle form submission (Add or Edit)
recordForm.addEventListener('submit', handleFormSubmit);

// Handle delete confirmation
deleteConfirmBtn.addEventListener('click', handleDeleteConfirm);

// ─── Data Loading ─────────────────────────────────────────────────────────────

/**
 * Fetch data from the API for the current resource.
 * Applies search and pagination query params.
 */
async function loadData() {
  currentResource = resourceSelect.value;

  // Show loading indicator, hide table
  showLoading();

  // Build the API URL with query parameters
  const search = searchInput.value.trim();
  let url = `${API_BASE}/${currentResource}?page=${currentPage}&limit=10`;
  if (search) {
    url += `&search=${encodeURIComponent(search)}`;
  }

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      showAlert('error', data.message || 'Failed to load data.');
      showEmpty();
      return;
    }

    // Update pagination state
    totalPages = data.pages || 1;

    if (!data.data || data.data.length === 0) {
      showEmpty();
      updatePagination(data.total || 0);
      return;
    }

    // Render the table
    renderTable(data.data);
    updatePagination(data.total);

  } catch (err) {
    showAlert('error', 'Network error. Is the server running?');
    showEmpty();
    console.error(err);
  }
}

// ─── Table Rendering ──────────────────────────────────────────────────────────

/**
 * Render the data table for the current resource.
 * Columns are determined by resourceConfig[currentResource].tableColumns.
 */
function renderTable(records) {
  const config = resourceConfig[currentResource];
  const cols = config.tableColumns;

  // Build table header
  let headerHTML = '<tr>';
  cols.forEach((col) => {
    // Format column name: replace underscores with spaces, capitalize
    const label = col.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    headerHTML += `<th>${label}</th>`;
  });
  headerHTML += '<th>Actions</th></tr>';
  tableHead.innerHTML = headerHTML;

  // Build table rows
  let bodyHTML = '';
  records.forEach((record) => {
    bodyHTML += '<tr>';
    cols.forEach((col) => {
      // Handle films which use "title" instead of "name"
      const value = record[col] !== undefined ? record[col] : '-';
      bodyHTML += `<td title="${value}">${value}</td>`;
    });
    // Action buttons
    bodyHTML += `
      <td>
        <button class="btn-action btn-edit" onclick="openModal('${record._id}', ${JSON.stringify(record).replace(/"/g, '&quot;')})">Edit</button>
        <button class="btn-action btn-delete" onclick="openDeleteModal('${record._id}')">Delete</button>
      </td>
    `;
    bodyHTML += '</tr>';
  });
  tableBody.innerHTML = bodyHTML;

  // Show the table
  tableLoading.style.display = 'none';
  tableEmpty.style.display = 'none';
  dataTable.style.display = 'table';
}

// ─── Pagination UI ────────────────────────────────────────────────────────────

function updatePagination(total) {
  pagination.style.display = 'flex';
  pageInfo.textContent = `Page ${currentPage} of ${totalPages} (${total} total)`;
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
}

// ─── Loading/Empty State Helpers ──────────────────────────────────────────────

function showLoading() {
  tableLoading.style.display = 'block';
  tableEmpty.style.display = 'none';
  dataTable.style.display = 'none';
  pagination.style.display = 'none';
  dashboardAlert.style.display = 'none';
}

function showEmpty() {
  tableLoading.style.display = 'none';
  tableEmpty.style.display = 'block';
  dataTable.style.display = 'none';
}

// ─── Alert Helper ─────────────────────────────────────────────────────────────

/**
 * Show a feedback alert above the table.
 * type: 'error' | 'success' | 'info'
 */
function showAlert(type, message) {
  dashboardAlert.className = `alert alert-${type}`;
  dashboardAlert.textContent = message;
  dashboardAlert.style.display = 'block';
  // Auto-hide after 4 seconds
  setTimeout(() => {
    dashboardAlert.style.display = 'none';
  }, 4000);
}

// ─── Add / Edit Modal ─────────────────────────────────────────────────────────

/**
 * Open the Add/Edit modal.
 * @param {string|null} id - Record ID if editing, null if adding
 * @param {object|null} record - Existing record data if editing
 */
function openModal(id, record = null) {
  editingId = id;
  const config = resourceConfig[currentResource];

  // Set modal title
  modalTitle.textContent = id ? `Edit ${config.label.slice(0, -1)}` : `Add New ${config.label.slice(0, -1)}`;

  // Build form fields dynamically from config
  let fieldsHTML = '';
  config.formFields.forEach((field) => {
    const value = record ? (record[field.name] || '') : '';
    const required = field.required ? 'required' : '';
    const requiredMark = field.required ? ' *' : '';

    if (field.type === 'textarea') {
      fieldsHTML += `
        <div class="form-group">
          <label for="field-${field.name}">${field.label}${requiredMark}</label>
          <textarea id="field-${field.name}" name="${field.name}" ${required}>${value}</textarea>
        </div>
      `;
    } else {
      fieldsHTML += `
        <div class="form-group">
          <label for="field-${field.name}">${field.label}${requiredMark}</label>
          <input
            type="${field.type}"
            id="field-${field.name}"
            name="${field.name}"
            value="${value}"
            ${required}
          />
        </div>
      `;
    }
  });

  formFields.innerHTML = fieldsHTML;
  modalOverlay.style.display = 'flex';
}

function closeModal() {
  modalOverlay.style.display = 'none';
  editingId = null;
  recordForm.reset();
}

// ─── Form Submission (Create / Update) ───────────────────────────────────────

async function handleFormSubmit(e) {
  e.preventDefault();

  // Collect all form field values into an object
  const config = resourceConfig[currentResource];
  const body = {};

  config.formFields.forEach((field) => {
    const el = document.getElementById(`field-${field.name}`);
    if (el) {
      let val = el.value.trim();
      // Convert number fields
      if (field.type === 'number' && val !== '') {
        val = Number(val);
      }
      body[field.name] = val;
    }
  });

  // Determine if we're adding or editing
  const isEditing = editingId !== null;
  const url = isEditing
    ? `${API_BASE}/${currentResource}/${editingId}`
    : `${API_BASE}/${currentResource}`;
  const method = isEditing ? 'PUT' : 'POST';

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`, // Send JWT token
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      closeModal();
      showAlert('success', data.message || 'Record saved successfully!');
      loadData(); // Refresh table
    } else {
      // Show validation errors or server error
      const errMsg = data.errors
        ? data.errors.map((e) => e.msg).join(', ')
        : data.message || 'Failed to save record.';
      showAlert('error', errMsg);
    }
  } catch (err) {
    showAlert('error', 'Network error. Please try again.');
    console.error(err);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save';
  }
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

function openDeleteModal(id) {
  deleteTargetId = id;
  deleteModalOverlay.style.display = 'flex';
}

function closeDeleteModal() {
  deleteModalOverlay.style.display = 'none';
  deleteTargetId = null;
}

async function handleDeleteConfirm() {
  if (!deleteTargetId) return;

  deleteConfirmBtn.disabled = true;
  deleteConfirmBtn.textContent = 'Deleting...';

  try {
    const response = await fetch(`${API_BASE}/${currentResource}/${deleteTargetId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`, // Send JWT token
      },
    });

    const data = await response.json();

    if (response.ok && data.success) {
      closeDeleteModal();
      showAlert('success', 'Record deleted successfully!');
      loadData(); // Refresh table
    } else {
      closeDeleteModal();
      showAlert('error', data.message || 'Failed to delete record.');
    }
  } catch (err) {
    closeDeleteModal();
    showAlert('error', 'Network error. Please try again.');
    console.error(err);
  } finally {
    deleteConfirmBtn.disabled = false;
    deleteConfirmBtn.textContent = 'Delete';
  }
}

// ─── Initial Load ─────────────────────────────────────────────────────────────

// Load data for the default resource when page first opens
loadData();
