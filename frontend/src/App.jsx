import React, { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import axios from 'axios';
import Home from './pages/Home'; 
import CategoryView from './pages/CategoryView'; 
import AddMedia from './pages/AddMedia';
import EditMedia from './pages/EditMedia';

function App() {
  const [mediaItems, setMediaItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    try {
      const response = await axios.get('http://localhost:8080/api/media');
      setMediaItems(response.data || []);
    } catch (err) {
      setError("Помилка з'єднання з сервером. Перевірте, чи запущено LoreKeeper API (Go).");
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = (newItem) => {
    setMediaItems([...mediaItems, newItem]);
  };

  const handleDeleteItem = async (id) => {
    try {
      await axios.delete(`http://localhost:8080/api/media/${id}`);
      setMediaItems(mediaItems.filter(item => item.id !== id));
    } catch (err) {
      alert('Не вдалося видалити запис');
    }
  };

  const handleUpdateItem = (updatedItem) => {
    setMediaItems(prevItems => 
        prevItems.map(item => item.id === updatedItem.id ? updatedItem : item)
    );
  };

  const refreshData = async () => {
    const res = await axios.get('http://localhost:8080/api/media');
    setMediaItems(res.data);
  };

  return (
    <>
      <header className="header">
        <div className="container header-content">
          <Link to="/" style={{textDecoration: 'none'}}><h1 className="logo">LoreKeeper.wt</h1></Link>
          <nav className="nav-menu">
            <Link to="/">Сховище</Link>
            <Link to="/add" className="btn-primary">Додати запис</Link>
          </nav>
        </div>
      </header>

      <main className="container">
        {loading && <h2 style={{ textAlign: 'center', marginTop: '50px' }}>Завантаження архівів...</h2>}
        {error && <h2 style={{ color: '#e50914', textAlign: 'center', marginTop: '50px' }}>{error}</h2>}
        
        {!loading && !error && (
          <Routes>
              <Route path="/" element={<Home refreshData={refreshData} />} />
              {/* ЗАЛИШИЛИ ТІЛЬКИ ОДИН ПРАВИЛЬНИЙ МАРШРУТ ДЛЯ КАТЕГОРІЙ */}
              <Route path="/category/:type" element={<CategoryView mediaItems={mediaItems} onUpdate={handleUpdateItem} onDelete={handleDeleteItem} refreshData={refreshData} />} />
              <Route path="/add" element={<AddMedia onAdd={handleAddItem} mediaItems={mediaItems} refreshData={refreshData} />} />
              <Route path="/edit/:id" element={<EditMedia mediaItems={mediaItems} onUpdate={handleUpdateItem} refreshData={refreshData} />} />
          </Routes>
        )}
      </main>

      <footer className="footer">
        <p>© 2026 LoreKeeper.wt — Твій особистий архів медіа.</p>
      </footer>
    </>
  );
}

export default App;