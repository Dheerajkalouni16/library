import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/books";

const emptyForm = {
  title: "",
  author: "",
  category: "",
  year: "",
  available: ""
};

function App() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // Small status message (replaces alert popups)
  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  // Fetch all books
  const fetchBooks = async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to fetch books");
      }

      const data = await response.json();
      setBooks(data);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
    return () => clearTimeout(toastTimer.current);
  }, []);

  // Handle form inputs
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // Reset form
  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  // Add book
  const addBook = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          available: Number(form.available)
        })
      });

      if (!response.ok) {
        throw new Error("Could not add book");
      }

      showToast("Book added");
      resetForm();
      fetchBooks();
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // Get book by ID for editing
  const editBook = async (id) => {
    try {
      const response = await fetch(`${API_URL}/${id}`);

      if (!response.ok) {
        throw new Error("Book not found");
      }

      const book = await response.json();

      setForm({
        title: book.title,
        author: book.author,
        category: book.category,
        year: book.year,
        available: book.available
      });

      setEditingId(id);

      window.location.hash = "book-form";
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // Update book
  const updateBook = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API_URL}/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          available: Number(form.available)
        })
      });

      if (!response.ok) {
        throw new Error("Could not update book");
      }

      showToast("Changes saved");
      resetForm();
      fetchBooks();
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // Delete book
  const deleteBook = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Could not delete book");
      }

      showToast("Book deleted");
      if (editingId === id) resetForm();
      fetchBooks();
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // Search books
  const filteredBooks = books.filter((book) =>
    `${book.title} ${book.author} ${book.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalCopies = books.reduce(
    (total, book) => total + Number(book.available),
    0
  );
  const categoryCount = new Set(books.map((book) => book.category)).size;

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="brand">Library</h1>
        <a className="btn btn-primary" href="#book-form" onClick={resetForm}>
          Add book
        </a>
      </header>

      <main className="layout">
        <div className="main-col">
          <dl className="stats">
            <div>
              <dd>{books.length}</dd>
              <dt>Books</dt>
            </div>
            <div>
              <dd>{totalCopies}</dd>
              <dt>Copies available</dt>
            </div>
            <div>
              <dd>{categoryCount}</dd>
              <dt>Categories</dt>
            </div>
          </dl>

          <section id="books">
            <div className="list-head">
              <h2>All books</h2>
              <input
                type="search"
                className="search"
                placeholder="Search title, author or category"
                aria-label="Search books"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Category</th>
                    <th className="num">Year</th>
                    <th className="num">Copies</th>
                    <th aria-label="Actions"></th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="empty">
                        Loading books…
                      </td>
                    </tr>
                  ) : filteredBooks.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="empty">
                        {books.length === 0
                          ? "No books yet. Add your first book."
                          : "No books match your search."}
                      </td>
                    </tr>
                  ) : (
                    filteredBooks.map((book) => (
                      <tr
                        key={book.id}
                        className={editingId === book.id ? "is-editing" : ""}
                      >
                        <td className="title-cell">{book.title}</td>
                        <td>{book.author}</td>
                        <td>
                          <span className="tag">{book.category}</span>
                        </td>
                        <td className="num">{book.year}</td>
                        <td className="num">
                          <span
                            className={
                              Number(book.available) === 0
                                ? "stock out"
                                : "stock"
                            }
                          >
                            {book.available}
                          </span>
                        </td>
                        <td className="actions">
                          <button
                            className="link-btn"
                            onClick={() => editBook(book.id)}
                          >
                            Edit
                          </button>
                          <button
                            className="link-btn danger"
                            onClick={() => deleteBook(book.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="panel" id="book-form">
          <h2>{editingId ? "Edit book" : "New book"}</h2>

          <form onSubmit={editingId ? updateBook : addBook}>
            <div className="field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="author">Author</label>
              <input
                id="author"
                type="text"
                name="author"
                value={form.author}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <input
                id="category"
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="year">Year</label>
                <input
                  id="year"
                  type="number"
                  name="year"
                  min="1"
                  value={form.year}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="available">Copies</label>
                <input
                  id="available"
                  type="number"
                  name="available"
                  min="0"
                  value={form.available}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-buttons">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Save changes" : "Add book"}
              </button>

              {editingId && (
                <button type="button" className="btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </aside>
      </main>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;