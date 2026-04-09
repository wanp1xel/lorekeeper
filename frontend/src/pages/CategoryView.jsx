import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

function CategoryView({ mediaItems, onUpdate, onDelete, refreshData }) {
    const { type } = useParams();
    const navigate = useNavigate();
    
    const [searchParams, setSearchParams] = useSearchParams();
    const activeFolder = searchParams.get('folder');

    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    
    // --- УСІ ПОТРІБНІ СТЕЙТИ ТУТ ---
    const [activeMenuId, setActiveMenuId] = useState(null);
    const [activeStatusId, setActiveStatusId] = useState(null);
    const [activeRatingId, setActiveRatingId] = useState(null); // ЦЬОГО НЕ ВИСТАЧАЛО

    const [coverModalFolder, setCoverModalFolder] = useState(null);
    const [customCoverInput, setCustomCoverInput] = useState('');
    const [folderCovers, setFolderCovers] = useState({});

    useEffect(() => {
        const savedCovers = JSON.parse(localStorage.getItem('lorekeeper_covers')) || {};
        setFolderCovers(savedCovers);
    }, []);

    const setActiveFolder = (folderName) => {
        const newParams = new URLSearchParams(searchParams);
        if (folderName) newParams.set('folder', folderName);
        else newParams.delete('folder');
        setSearchParams(newParams);
    };

    // Фільтрація
    let categoryItems = mediaItems.filter(item => item.type === type);
    if (searchTerm) {
        categoryItems = categoryItems.filter(item => 
            item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
            (item.collection && item.collection.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }

    // Групування
    const { folders, singles } = useMemo(() => {
        const f = {};
        const s = [];
        categoryItems.forEach(item => {
            if (item.collection && item.collection.trim() !== '') {
                if (!f[item.collection]) f[item.collection] = [];
                f[item.collection].push(item);
            } else {
                s.push(item);
            }
        });
        return { folders: f, singles: s };
    }, [categoryItems]);

    const existingFolders = Object.keys(folders).sort();

    const sortArray = (arr) => {
        return [...arr].sort((a, b) => {
            if (sortBy === 'alphabet') return a.title.localeCompare(b.title);
            return b.id.localeCompare(a.id); 
        });
    };

    // --- ФУНКЦІЇ ОНОВЛЕННЯ ---
    const handleMove = async (itemId, targetFolder) => {
        try {
            const response = await axios.patch(`http://localhost:8080/api/media/${itemId}`, { collection: targetFolder });
            if (onUpdate) onUpdate(response.data); 
            if (refreshData) refreshData();
            setActiveMenuId(null);
        } catch (err) { alert('Помилка при переміщенні'); }
    };

    const handleQuickUpdate = async (item, updates) => {
        try {
            const updatedItem = { ...item, ...updates };
            const response = await axios.put(`http://localhost:8080/api/media/${item.id}`, updatedItem);
            if (onUpdate) onUpdate(response.data);
            if (refreshData) refreshData();
            setActiveStatusId(null);
            setActiveRatingId(null);
        } catch (err) { alert('Помилка при оновленні'); }
    };

    const handleDeleteClick = async (itemId) => {
        if(window.confirm('Точно видалити?')) {
            try {
                await axios.delete(`http://localhost:8080/api/media/${itemId}`);
                if(onDelete) onDelete(itemId);
                setActiveMenuId(null);
            } catch (err) { alert('Помилка видалення'); }
        }
    };

    const handleRenameFolder = async () => {
        const newName = window.prompt(`Перейменувати папку "${activeFolder}" на:`, activeFolder);
        if (newName && newName.trim() !== '' && newName !== activeFolder) {
            try {
                await axios.post('http://localhost:8080/api/rename-folder', {
                    oldName: activeFolder,
                    newName: newName.trim(),
                    type: type
                });
                setActiveFolder(newName.trim());
                if(refreshData) refreshData();
            } catch (err) { alert('Помилка при перейменуванні'); }
        }
    };

    const handleSaveCover = (folderName, url) => {
        const newCovers = { ...folderCovers, [folderName]: url };
        setFolderCovers(newCovers);
        localStorage.setItem('lorekeeper_covers', JSON.stringify(newCovers));
        setCoverModalFolder(null);
        setCustomCoverInput('');
    };

    const getStatusClass = (status) => {
        if (['Пройдено', 'Переглянуто', 'Прочитано', 'Подивився'].includes(status)) return 'status-completed';
        if (['В процесі', 'Дивлюсь', 'Граю', 'Читаю'].includes(status)) return 'status-process';
        if (status === 'Кинуто') return 'status-dropped';
        return 'status-planned';
    };

    const getStatusesForType = (contentType) => {
        if (contentType === 'game') return ['В планах', 'Граю', 'Пройдено', 'Кинуто'];
        if (contentType === 'book') return ['В планах', 'Читаю', 'Прочитано', 'Кинуто'];
        return ['В планах', 'Дивлюсь', 'Переглянуто', 'Кинуто'];
    };

    // --- РЕНДЕР КАРТКИ ---
    const renderCard = (item) => {
        const getPlaceholder = (title) => {
            const shortTitle = title.length > 25 ? title.substring(0, 25) + '...' : title;
            return `https://placehold.co/300x450/1a1a1a/e50914?text=${encodeURIComponent(shortTitle)}`;
        };
        
        const isMenuOpen = activeMenuId === item.id;
        const isStatusOpen = activeStatusId === item.id;
        const isRatingOpen = activeRatingId === item.id;

        return (
            <article 
                className="poster-card" 
                key={item.id} 
                onClick={() => navigate(`/edit/${item.id}`)} 
                style={{ overflow: (isMenuOpen || isStatusOpen || isRatingOpen) ? 'visible' : 'hidden' }}
            >
                <img 
                    src={item.posterUrl || getPlaceholder(item.title)} 
                    alt={item.title} 
                    onError={(e) => {
                        if (item.type === 'game' && item.id.startsWith('steam_')) {
                            const appId = item.id.replace('steam_', '');
                            const backupBanner = `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;
                            if (e.target.src !== backupBanner) { e.target.src = backupBanner; return; }
                        }
                        e.target.src = getPlaceholder(item.title);
                    }}
                />
                
                {/* СТАТУС */}
                <div 
                    className={`status-badge ${getStatusClass(item.status)}`}
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        setActiveStatusId(isStatusOpen ? null : item.id);
                        setActiveMenuId(null);
                        setActiveRatingId(null);
                    }}
                >
                    {item.status || 'В планах'} ▾
                </div>

                {isStatusOpen && (
                    <div className="status-dropdown" onClick={(e) => e.stopPropagation()}>
                        {getStatusesForType(item.type).map(opt => (
                            <button key={opt} className="menu-btn" onClick={() => handleQuickUpdate(item, { status: opt })} style={{ color: item.status === opt ? '#e50914' : 'white' }}>
                                {opt}
                            </button>
                        ))}
                    </div>
                )}

                {/* ТРИ КРАПКИ */}
                <button className="menu-dots" onClick={(e) => { 
                    e.stopPropagation(); 
                    setActiveMenuId(isMenuOpen ? null : item.id); 
                    setActiveStatusId(null); 
                    setActiveRatingId(null);
                }}>⋮</button>

                {isMenuOpen && (
                    <div className="context-menu" onClick={(e) => e.stopPropagation()}>
                        <h4 style={{ margin: '0 0 10px', fontSize: '12px', color: '#aaa', borderBottom: '1px solid #444', paddingBottom: '5px' }}>Перемістити до:</h4>
                        {item.collection && <button className="menu-btn" onClick={() => handleMove(item.id, "")}>🏠 Зробити окремим</button>}
                        {existingFolders.filter(f => f !== item.collection).map(folder => (
                            <button key={folder} className="menu-btn" onClick={() => handleMove(item.id, folder)}>🗂️ {folder}</button>
                        ))}
                        <button className="menu-btn" style={{ color: '#4caf50' }} onClick={() => {
                            const newFolder = window.prompt("Назва нової Франшизи:");
                            if(newFolder) handleMove(item.id, newFolder.trim());
                        }}>+ Нова папка...</button>
                        <div style={{ borderTop: '1px solid #444', margin: '10px 0' }}></div>
                        <button className="menu-btn" style={{ color: '#e50914' }} onClick={() => handleDeleteClick(item.id)}>🗑️ Видалити</button>
                    </div>
                )}
                
                {/* РЕЙТИНГ ТА НАЗВА */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '20px 10px 10px', background: 'linear-gradient(transparent, rgba(0,0,0,0.95))' }}>
                    <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                        <div className="rating-badge" onClick={() => {
                            setActiveRatingId(isRatingOpen ? null : item.id);
                            setActiveMenuId(null); setActiveStatusId(null);
                        }}>
                            ⭐ {item.rating ? `${item.rating} / 10` : 'Оцінити'}
                        </div>
                        {isRatingOpen && (
                            <div className="rating-dropdown">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                                    <button key={num} className="rating-btn" style={{ background: item.rating === num ? '#e50914' : '#333' }} onClick={() => handleQuickUpdate(item, { rating: num })}>
                                        {num}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <h3 style={{ margin: 0, fontSize: '14px', color: 'white', textShadow: '1px 1px 3px black' }}>{item.title}</h3>
                </div>
            </article>
        );
    };

    return (
        <section className="section" onClick={() => { setActiveMenuId(null); setActiveStatusId(null); setActiveRatingId(null); }}>
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
                <div>
                    <Link to="/" style={{ color: '#aaa', textDecoration: 'none' }}>🏠 Головна</Link> 
                    <span style={{ margin: '0 10px', color: '#555' }}>/</span> 
                    <strong style={{ color: '#fff', fontSize: '20px', textTransform: 'capitalize' }}>
                        {activeFolder ? (
                            <><span onClick={() => setActiveFolder(null)} style={{cursor: 'pointer', color: '#aaa'}}>{type}</span> <span style={{ margin: '0 10px', color: '#555' }}>/</span> 📂 {activeFolder}</>
                        ) : type }
                    </strong>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input type="text" placeholder="Пошук тут..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ padding: '8px', borderRadius: '4px', border: 'none', background: '#222', color: 'white' }} />
                    <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: '8px', borderRadius: '4px', border: 'none', background: '#222', color: 'white' }}>
                        <option value="newest">🕒 Спочатку нові</option>
                        <option value="alphabet">А-Я Алфавіт</option>
                    </select>
                </div>
            </div>

            {activeFolder ? (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <h2 style={{ margin: 0 }}>🗂️ {activeFolder}</h2>
                            <button onClick={handleRenameFolder} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#666' }}>✏️</button>
                        </div>
                        <button onClick={() => setCoverModalFolder(activeFolder)} style={{ padding: '8px 15px', background: '#333', color: 'white', borderRadius: '6px', cursor: 'pointer', border: '1px solid #555' }}>🖼️ Обкладинка</button>
                    </div>
                    <div className="grid-layout">
                        {folders[activeFolder] ? sortArray(folders[activeFolder]).map(item => renderCard(item)) : <p>Порожньо</p>}
                    </div>
                </>
            ) : (
                <>
                    {Object.keys(folders).length > 0 && (
                        <div style={{ marginBottom: '40px' }}>
                            <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '10px', color: '#ccc' }}>🗂️ Франшизи</h3>
                            <div className="grid-layout" style={{ marginTop: '20px' }}>
                                {Object.keys(folders).sort().map(folderName => {
                                    const coverImage = folderCovers[folderName] || folders[folderName][0].posterUrl;
                                    return (
                                        <article className="poster-card" key={folderName} onClick={() => setActiveFolder(folderName)} style={{ border: '2px solid #333' }}>
                                            <img src={coverImage} alt={folderName} style={{ filter: 'brightness(0.6)' }} />
                                            <div className="folder-badge">🗂️ {folders[folderName].length}</div>
                                            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '15px', background: 'linear-gradient(transparent, rgba(0,0,0,1))' }}>
                                                <h3 style={{ margin: 0, fontSize: '18px', color: 'white', textAlign: 'center' }}>{folderName}</h3>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    {sortArray(singles).length > 0 && (
                        <div>
                            <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '10px', color: '#ccc' }}>📌 Окремі тайтли</h3>
                            <div className="grid-layout" style={{ marginTop: '20px' }}>
                                {sortArray(singles).map(item => renderCard(item))}
                            </div>
                        </div>
                    )}
                </>
            )}

            {coverModalFolder && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <div style={{ background: '#1a1a1a', padding: '30px', borderRadius: '12px', maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto', border: '1px solid #333' }}>
                        <h2>Обкладинка для "{coverModalFolder}"</h2>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            <input type="text" value={customCoverInput} onChange={e => setCustomCoverInput(e.target.value)} placeholder="URL картинки..." style={{ flex: 1, padding: '10px', background: '#333', color: 'white', border: '1px solid #555' }} />
                            <button onClick={() => handleSaveCover(coverModalFolder, customCoverInput)} className="btn-primary">OK</button>
                        </div>
                        <div className="grid-layout" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                            {folders[coverModalFolder]?.map(item => (
                                <img key={item.id} src={item.posterUrl} style={{ width: '100%', cursor: 'pointer', border: folderCovers[coverModalFolder] === item.posterUrl ? '3px solid #e50914' : 'none' }} onClick={() => handleSaveCover(coverModalFolder, item.posterUrl)} alt="" />
                            ))}
                        </div>
                        <button onClick={() => setCoverModalFolder(null)} style={{ width: '100%', marginTop: '20px', padding: '10px', background: '#444', color: 'white', border: 'none' }}>Скасувати</button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default CategoryView;