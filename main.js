const STORAGE_KEY = 'bookshelf_data_v1';
let books = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let searchQuery = '';

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

function generateId() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 7);
}

let toastTimer;
function showToast(msg, icon = '✓') {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s])
  );
}

function highlight(text, query) {
  if (!query) return escapeHtml(text);
  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escapeHtml(text).replace(new RegExp(`(${safe})`, 'gi'), '<mark>$1</mark>');
}

function createBookElement(book) {
  const div = document.createElement('div');
  div.setAttribute('data-bookid', book.id);
  div.setAttribute('data-testid', 'bookItem');

  const isCompleteBtnLabel = book.isComplete ? 'Pindah ke Belum Dibaca' : 'Tandai Selesai';

  div.innerHTML = `
    <div class="book-info">
      <h3 data-testid="bookItemTitle">${highlight(book.title, searchQuery)}</h3>
      <p data-testid="bookItemAuthor"><strong>Penulis:</strong> ${highlight(book.author, searchQuery)}</p>
      <p data-testid="bookItemYear"><strong>Tahun:</strong> ${escapeHtml(String(book.year))}</p>
    </div>
    <div class="book-actions">
      <button data-testid="bookItemIsCompleteButton">${isCompleteBtnLabel}</button>
      <button data-testid="bookItemEditButton">Edit</button>
      <button data-testid="bookItemDeleteButton">Hapus</button>
    </div>
  `;

  div.querySelector('[data-testid="bookItemIsCompleteButton"]').addEventListener('click', () => toggleComplete(book.id));
  div.querySelector('[data-testid="bookItemEditButton"]').addEventListener('click', () => openEditModal(book.id));
  div.querySelector('[data-testid="bookItemDeleteButton"]').addEventListener('click', () => deleteBook(book.id));

  return div;
}

function render() {
  const incompleteList = document.getElementById('incompleteBookList');
  const completeList   = document.getElementById('completeBookList');
  incompleteList.innerHTML = '';
  completeList.innerHTML   = '';

  const filtered = searchQuery
    ? books.filter(b => b.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : books;

  const incomplete = filtered.filter(b => !b.isComplete);
  const complete   = filtered.filter(b =>  b.isComplete);

  if (incomplete.length === 0) {
    incompleteList.innerHTML = `<div class="empty-state"><span class="es-icon">🕮</span>${searchQuery ? 'Tidak ada hasil ditemukan.' : 'Rak kosong. Tambahkan buku yang sedang kamu baca!'}</div>`;
  } else {
    incomplete.forEach(b => incompleteList.appendChild(createBookElement(b)));
  }

  if (complete.length === 0) {
    completeList.innerHTML = `<div class="empty-state"><span class="es-icon">🏆</span>${searchQuery ? 'Tidak ada hasil ditemukan.' : 'Belum ada buku yang diselesaikan.'}</div>`;
  } else {
    complete.forEach(b => completeList.appendChild(createBookElement(b)));
  }

  const allIncomplete = books.filter(b => !b.isComplete).length;
  const allComplete   = books.filter(b =>  b.isComplete).length;
  document.getElementById('badgeIncomplete').textContent = allIncomplete;
  document.getElementById('badgeComplete').textContent   = allComplete;
  document.getElementById('statTotal').textContent       = books.length;
  document.getElementById('statDone').textContent        = allComplete;
}

const bookForm    = document.getElementById('bookForm');
const checkboxEl  = document.getElementById('bookFormIsComplete');
const submitLabel = document.getElementById('submitLabel');

checkboxEl.addEventListener('change', () => {
  submitLabel.textContent = checkboxEl.checked ? 'Selesai dibaca' : 'Belum dibaca';
});

bookForm.addEventListener('submit', e => {
  e.preventDefault();
  const title      = document.getElementById('bookFormTitle').value.trim();
  const author     = document.getElementById('bookFormAuthor').value.trim();
  const year       = parseInt(document.getElementById('bookFormYear').value);
  const isComplete = checkboxEl.checked;

  books.push({ id: generateId(), title, author, year, isComplete });
  saveBooks();
  render();
  bookForm.reset();
  submitLabel.textContent = 'Belum dibaca';
  showToast(`"${title}" berhasil ditambahkan!`, '📖');
});

function toggleComplete(id) {
  const book = books.find(b => b.id === id);
  if (!book) return;
  book.isComplete = !book.isComplete;
  saveBooks();
  render();
  showToast(book.isComplete ? 'Dipindah ke Selesai Dibaca!' : 'Dipindah ke Belum Dibaca', book.isComplete ? '🎉' : '📖');
}

function deleteBook(id) {
  const book = books.find(b => b.id === id);
  if (!book) return;
  if (!confirm(`Hapus buku "${book.title}"?`)) return;
  books = books.filter(b => b.id !== id);
  saveBooks();
  render();
  showToast('Buku dihapus.', '🗑️');
}

function openEditModal(id) {
  const book = books.find(b => b.id === id);
  if (!book) return;
  document.getElementById('editBookId').value        = book.id;
  document.getElementById('editTitle').value         = book.title;
  document.getElementById('editAuthor').value        = book.author;
  document.getElementById('editYear').value          = book.year;
  document.getElementById('editIsComplete').checked  = book.isComplete;
  document.getElementById('editModal').classList.add('open');
}

document.getElementById('modalCancel').addEventListener('click', () => {
  document.getElementById('editModal').classList.remove('open');
});

document.getElementById('editModal').addEventListener('click', e => {
  if (e.target === document.getElementById('editModal'))
    document.getElementById('editModal').classList.remove('open');
});

document.getElementById('modalSave').addEventListener('click', () => {
  const id         = document.getElementById('editBookId').value;
  const title      = document.getElementById('editTitle').value.trim();
  const author     = document.getElementById('editAuthor').value.trim();
  const year       = parseInt(document.getElementById('editYear').value);
  const isComplete = document.getElementById('editIsComplete').checked;

  if (!title || !author || isNaN(year)) {
    showToast('Lengkapi semua field!', '⚠️');
    return;
  }

  const book = books.find(b => b.id === id);
  if (book) {
    book.title      = title;
    book.author     = author;
    book.year       = year;
    book.isComplete = isComplete;
  }

  saveBooks();
  render();
  document.getElementById('editModal').classList.remove('open');
  showToast('Buku berhasil diperbarui!', '✎');
});

document.getElementById('searchBook').addEventListener('submit', e => {
  e.preventDefault();
  searchQuery = document.getElementById('searchBookTitle').value.trim();
  render();
});

document.getElementById('resetSearch').addEventListener('click', () => {
  document.getElementById('searchBookTitle').value = '';
  searchQuery = '';
  render();
});

render();
