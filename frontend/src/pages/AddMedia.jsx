import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function AddMedia({ onAdd }) {
    const [formData, setFormData] = useState({ title: '', type: 'game', collection: '', comment: '', posterUrl: '' });
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        // Очищаємо результати пошуку, якщо користувач змінив категорію
        if (e.target.name === 'type') setSearchResults([]);
    };

    // Універсальний пошук (Стім або TMDB)
    const searchAPI = async () => {
        if (!formData.title) return;
        setIsSearching(true);
        try {
            if (formData.type === 'movie') {
                const res = await axios.get(`http://localhost:8080/api/search/tmdb?q=${formData.title}`);
                // Приводимо дані TMDB до універсального вигляду
                const mapped = (res.data.results || []).map(item => ({
                    id: item.id,
                    title: item.title || item.name,
                    date: item.release_date || item.first_air_date,
                    // Постер для списку
                    thumb: item.poster_path ? `https://image.tmdb.org/t/p/w92${item.poster_path}` : '',
                    // Великий постер для бази даних
                    posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : ''
                }));
                setSearchResults(mapped);
            } 
            else if (formData.type === 'game') {
                const res = await axios.get(`http://localhost:8080/api/search/steam?q=${formData.title}`);
                // Приводимо дані Steam до універсального вигляду
                const mapped = (res.data.items || []).map(item => ({
                    id: item.id,
                    title: item.name,
                    date: 'Гра (Steam)',
                    thumb: item.tiny_image,
                    // Формуємо посилання на гарний вертикальний постер бібліотеки Steam
                    posterUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_600x900.jpg`
                }));
                setSearchResults(mapped);
            }
        } catch (error) {
            console.error("Помилка пошуку", error);
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectResult = (item) => {
        setFormData({
            ...formData,
            title: item.title,
            posterUrl: item.posterUrl
        });
        setSearchResults([]); // Ховаємо список після вибору
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.title.trim() === '' || formData.comment.trim() === '') return;

        setIsSubmitting(true);
        try {
            const response = await axios.post('http://localhost:8080/api/media', formData);
            onAdd(response.data);
            navigate('/'); 
        } catch (error) {
            alert('Помилка при збереженні в архів.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="section form-section">
            <h2 className="section-title">Поповнити сховище</h2>
            <form onSubmit={handleSubmit} className="add-form">
                
                <div className="form-group">
                    <label htmlFor="type">Категорія (Оберіть перед пошуком)</label>
                    <select id="type" name="type" value={formData.type} onChange={handleChange}>
                        <option value="game">Гра (База Steam)</option>
                        <option value="movie">Фільм / Серіал (База TMDB)</option>
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="title">Пошук за назвою *</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <input type="text" id="title" name="title" value={formData.title} onChange={handleChange} required placeholder="Введіть назву..." />
                        <button type="button" className="btn-primary" onClick={searchAPI} disabled={isSearching}>
                            {isSearching ? '...' : 'Знайти'}
                        </button>
                    </div>
                </div>

                {/* Універсальний блок результатів пошуку */}
                {searchResults.length > 0 && (
                    <div style={{ background: '#222', padding: '10px', borderRadius: '4px', marginBottom: '20px', maxHeight: '300px', overflowY: 'auto' }}>
                        {searchResults.map(item => (
                            <div 
                                key={item.id} 
                                onClick={() => handleSelectResult(item)}
                                style={{ display: 'flex', gap: '15px', padding: '10px', borderBottom: '1px solid #444', cursor: 'pointer', alignItems: 'center' }}
                            >
                                {item.thumb ? (
                                    <img src={item.thumb} alt="poster" style={{width: '60px', borderRadius: '4px'}} />
                                ) : (
                                    <div style={{width: '60px', height: '40px', background: '#444', borderRadius: '4px'}}></div>
                                )}
                                <div>
                                    <strong style={{display: 'block'}}>{item.title}</strong>
                                    <small style={{color: '#aaa'}}>{item.date}</small>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                
                <div className="form-group">
                    <label htmlFor="collection">Серія / Франшиза (необов'язково)</label>
                    <input type="text" id="collection" name="collection" value={formData.collection} onChange={handleChange} placeholder="Наприклад: Cyberpunk, Avengers..." />
                </div>

                <div className="form-group">
                    <label htmlFor="comment">Нотатки Хранителя *</label>
                    <textarea id="comment" name="comment" rows="4" value={formData.comment} onChange={handleChange} required placeholder="Ваші враження..."></textarea>
                </div>
                
                <button type="submit" className="btn-primary btn-block" disabled={isSubmitting}>
                    Зберегти запис
                </button>
            </form>
        </section>
    );
}

export default AddMedia;