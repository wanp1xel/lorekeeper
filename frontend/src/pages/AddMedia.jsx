import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// ДОДАНО: refreshData в пропси
function AddMedia({ onAdd, mediaItems, refreshData }) {
    const navigate = useNavigate();

    const [searchQuery, setSearchQuery] = useState('');
    const [formData, setFormData] = useState({ type: 'game', collection: '', comment: '' });
    
    const [searchResults, setSearchResults] = useState([]);
    const [selectedItems, setSelectedItems] = useState([]); 
    
    const [isSearching, setIsSearching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [steamId, setSteamId] = useState('');
    const [isImporting, setIsImporting] = useState(false);

    const existingCollections = [...new Set(mediaItems.map(item => item.collection).filter(Boolean))];

    const handleFormChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        if (e.target.name === 'type') {
            setSearchResults([]);
            setSelectedItems([]); 
        }
    };

    // --- ЛОГІКА ПОШУКУ ---
    const searchAPI = async () => {
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        try {
            if (['movie', 'series', 'anime', 'cartoon'].includes(formData.type)) {
                const res = await axios.get(`http://localhost:8080/api/search/tmdb?q=${searchQuery}`);
                const mapped = (res.data.results || []).map(item => ({
                    id: item.id.toString(), 
                    title: item.title || item.name, 
                    date: item.release_date || item.first_air_date || 'Невідомо',
                    thumb: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : '',
                    posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : ''
                }));
                setSearchResults(mapped);
            } 
            else if (formData.type === 'game') {
                const res = await axios.get(`http://localhost:8080/api/search/steam?q=${searchQuery}`);
                const mapped = (res.data.items || []).map(item => ({
                    id: item.id.toString(), 
                    title: item.name, 
                    date: 'Гра (Steam)', 
                    thumb: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_600x900.jpg`,
                    posterUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_600x900.jpg`
                }));
                setSearchResults(mapped);
            }
            else if (formData.type === 'book') {
                const res = await axios.get(`http://localhost:8080/api/search/books?q=${searchQuery}`);
                const mapped = (res.data.items || []).map(item => {
                    const info = item.volumeInfo;
                    let image = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
                    if (image.startsWith('http://')) image = image.replace('http://', 'https://');
                    if (image) image += "&fife=w600-h900";
                    return {
                        id: item.id,
                        title: info.title,
                        date: `${info.authors ? info.authors.join(', ') : 'Автор невідомий'} (${info.publishedDate?.split('-')[0] || '?'})`,
                        thumb: image,
                        posterUrl: image
                    };
                });
                setSearchResults(mapped);
            }
        } catch (error) {
            console.error("Помилка пошуку", error);
        } finally {
            setIsSearching(false);
        }
    };

    const toggleSelection = (item) => {
        const isSelected = selectedItems.find(i => i.id === item.id);
        if (isSelected) {
            setSelectedItems(selectedItems.filter(i => i.id !== item.id));
        } else {
            setSelectedItems([...selectedItems, item]);
        }
    };

    // --- МАСОВЕ ЗБЕРЕЖЕННЯ ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (selectedItems.length === 0) {
            alert("Виберіть хоча б один тайтл з результатів пошуку!");
            return;
        }

        setIsSubmitting(true);
        try {
            const promises = selectedItems.map(item => {
                const newItemData = {
                    title: item.title,
                    type: formData.type,
                    collection: formData.collection.trim(),
                    comment: formData.comment.trim(),
                    posterUrl: item.posterUrl,
                    status: 'В планах' 
                };
                return axios.post('http://localhost:8080/api/media', newItemData);
            });

            // Чекаємо, поки всі збережуться в Go
            await Promise.all(promises);
            
            // СИНХРОНІЗАЦІЯ: Примусово тягнемо всі дані з бекенду
            if (refreshData) {
                await refreshData();
            }
            
            navigate('/'); 
        } catch (error) {
            alert('Деякі записи могли не зберегтися. Можливо, вони вже є в базі.');
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- АВТО-ІМПОРТ STEAM ---
    const handleSteamImport = async () => {
        if (steamId.trim() === '') { alert('Введіть ваш SteamID64'); return; }
        setIsImporting(true);
        try {
            await axios.post('http://localhost:8080/api/import/steam', { steamId: steamId });
            
            // СИНХРОНІЗАЦІЯ: Примусово оновлюємо базу після імпорту
            if (refreshData) {
                await refreshData();
            }
            
            alert(`Бібліотеку Steam успішно оновлено!`);
            navigate('/');
        } catch (error) {
            alert('Помилка імпорту.');
        } finally {
            setIsImporting(false);
        }
    };

    return (
        <section className="section form-section" style={{ maxWidth: '800px' }}>
            
            <div style={{ background: '#1F4E79', padding: '20px', borderRadius: '8px', marginBottom: '40px', border: '1px solid #2a6496' }}>
                <h2 style={{ fontSize: '20px', margin: '0 0 10px', color: '#fff' }}>🎮 Авто-імпорт зі Steam</h2>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input type="text" value={steamId} onChange={(e) => setSteamId(e.target.value)} placeholder="SteamID64" style={{ flex: 1, padding: '10px', borderRadius: '4px', border: 'none' }} />
                    <button type="button" onClick={handleSteamImport} disabled={isImporting} className="btn-primary" style={{ background: 'white', color: '#1F4E79' }}>
                        {isImporting ? 'Імпортуємо...' : 'Завантажити бібліотеку'}
                    </button>
                </div>
            </div>

            <h2 className="section-title">Додати нові записи</h2>
            
            <div className="add-form" style={{ marginBottom: '20px' }}>
                <div className="form-group">
                    <label>Категорія контенту</label>
                    <select name="type" value={formData.type} onChange={handleFormChange}>
                        <option value="game">🎮 Гра</option>
                        <option value="movie">🎬 Фільм</option>
                        <option value="series">📺 Серіал</option>
                        <option value="anime">⛩️ Аніме</option>
                        <option value="cartoon">🧸 Мультфільм</option>
                        <option value="book">📚 Книга</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Знайти тайтли</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <input 
                            type="text" 
                            value={searchQuery} 
                            onChange={(e) => setSearchQuery(e.target.value)} 
                            placeholder="Введіть назву..." 
                            onKeyDown={(e) => e.key === 'Enter' && searchAPI()}
                        />
                        <button type="button" className="btn-primary" onClick={searchAPI} disabled={isSearching}>
                            {isSearching ? 'Шукаю...' : 'Знайти'}
                        </button>
                    </div>
                </div>

                {/* РЕЗУЛЬТАТИ ПОШУКУ (Покращений дизайн) */}
                {searchResults.length > 0 && (
                    <div style={{ background: '#222', padding: '15px', borderRadius: '8px', maxHeight: '450px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '15px' }}>
                        {searchResults.map(item => {
                            const isSelected = selectedItems.find(i => i.id === item.id);
                            return (
                                <div 
                                    key={item.id} 
                                    onClick={() => toggleSelection(item)}
                                    style={{ 
                                        position: 'relative',
                                        background: '#111', 
                                        borderRadius: '8px', 
                                        cursor: 'pointer', 
                                        border: isSelected ? '3px solid #e50914' : '3px solid transparent',
                                        transition: 'border 0.2s',
                                        overflow: 'hidden'
                                    }}
                                >
                                    {isSelected && (
                                        <div style={{ position: 'absolute', top: '5px', right: '5px', background: '#e50914', color: 'white', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', zIndex: 10 }}>✓</div>
                                    )}
                                    
                                    {/* ВИСОТА КАРТИНКИ ТЕПЕР 220px */}
                                    <div style={{ height: '220px', overflow: 'hidden' }}>
                                        {item.thumb ? (
                                            <img src={item.thumb} alt="poster" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isSelected ? 1 : 0.7 }} />
                                        ) : (
                                            <div style={{ width: '100%', height: '100%', background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: '12px' }}>Немає фото</div>
                                        )}
                                    </div>
                                    
                                    {/* ТЕКСТ З ПЕРЕНОСОМ НА 2 РЯДКИ */}
                                    <div style={{ padding: '10px' }}>
                                        <strong style={{ 
                                            display: '-webkit-box', 
                                            WebkitLineClamp: 2, 
                                            WebkitBoxOrient: 'vertical', 
                                            overflow: 'hidden', 
                                            textOverflow: 'ellipsis',
                                            fontSize: '13px',
                                            lineHeight: '1.3',
                                            marginBottom: '4px'
                                        }}>
                                            {item.title}
                                        </strong>
                                        <small style={{ color: '#aaa', display: 'block' }}>{item.date}</small>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            {selectedItems.length > 0 && (
                <form onSubmit={handleSubmit} className="add-form" style={{ border: '2px solid #e50914' }}>
                    <h3 style={{ margin: '0 0 20px', color: '#e50914' }}>Вибрано {selectedItems.length} записів</h3>
                    
                    <div className="form-group">
                        <label htmlFor="collection">Додати їх у Папку / Франшизу (необов'язково)</label>
                        <input 
                            type="text" 
                            id="collection"
                            name="collection" 
                            list="collections-list" 
                            value={formData.collection} 
                            onChange={handleFormChange} 
                            autoComplete="off"
                            placeholder="Наприклад: Marvel Cinematic Universe"
                        />
                        <datalist id="collections-list">
                            {existingCollections.map(col => <option key={col} value={col} />)}
                        </datalist>
                    </div>

                    <div className="form-group">
                        <label htmlFor="comment">Спільні нотатки (необов'язково)</label>
                        <textarea 
                            id="comment" 
                            name="comment" 
                            rows="2" 
                            value={formData.comment} 
                            onChange={handleFormChange}
                            placeholder="Можна залишити порожнім..."
                        ></textarea>
                    </div>
                    
                    <button type="submit" className="btn-primary btn-block" style={{ fontSize: '18px', padding: '15px' }} disabled={isSubmitting}>
                        {isSubmitting ? 'Зберігаємо...' : `💾 Зберегти (${selectedItems.length}) в архів`}
                    </button>
                </form>
            )}
        </section>
    );
}

export default AddMedia;