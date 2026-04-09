import React, { useState } from 'react';
import { Link } from 'react-router-dom';

function Library({ mediaItems, onDelete }) {
    // Стейт для відкритих папок (категорій та франшиз)
    const [openNodes, setOpenNodes] = useState({});

    const toggleNode = (path) => {
        setOpenNodes(prev => ({ ...prev, [path]: !prev[path] }));
    };

    // Мапа для гарних назв типів
    const typeLabels = {
        game: "🎮 Ігри",
        movie: "🎬 Фільми",
        series: "📺 Серіали",
        anime: "⛩️ Аніме",
        cartoon: "🧸 Мультфільми",
        book: "📚 Книги"
    };

    // КРОК 1: Створюємо деревовидну структуру
    // Структура буде такою: { "game": { "The Witcher": [...], "Інше": [...] }, "movie": {...} }
    const tree = mediaItems.reduce((acc, item) => {
        const type = item.type || 'other';
        const collection = item.collection || 'Окремі тайтли';

        if (!acc[type]) acc[type] = {};
        if (!acc[type][collection]) acc[type][collection] = [];
        
        acc[type][collection].push(item);
        return acc;
    }, {});

    return (
        <section className="section">
            <h2 className="section-title">Мій Медіа-Архіваріус</h2>

            {Object.keys(tree).sort().map(type => (
                <div key={type} className="category-block" style={{ marginBottom: '30px' }}>
                    
                    {/* РІВЕНЬ 1: Головна категорія (Ігри, Фільми...) */}
                    <div 
                        onClick={() => toggleNode(type)}
                        style={{ 
                            padding: '15px', background: '#e50914', color: 'white', 
                            borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold',
                            display: 'flex', justifyContent: 'space-between'
                        }}
                    >
                        <span>{typeLabels[type] || type}</span>
                        <span>{openNodes[type] ? '▲' : '▼'}</span>
                    </div>

                    {openNodes[type] && (
                        <div className="sub-folders" style={{ padding: '10px 0 0 20px' }}>
                            
                            {/* РІВЕНЬ 2: Франшизи всередині категорії */}
                            {Object.keys(tree[type]).sort().map(colName => {
                                const path = `${type}-${colName}`;
                                return (
                                    <div key={path} style={{ marginBottom: '10px' }}>
                                        <div 
                                            onClick={() => toggleNode(path)}
                                            style={{ 
                                                padding: '10px', background: '#1a1a1a', 
                                                borderLeft: '4px solid #e50914', cursor: 'pointer',
                                                display: 'flex', justifyContent: 'space-between'
                                            }}
                                        >
                                            <span>📁 {colName}</span>
                                            <span style={{color: '#666'}}>{tree[type][colName].length}</span>
                                        </div>

                                        {openNodes[path] && (
                                            <div className="grid-layout" style={{ marginTop: '15px' }}>
                                                {tree[type][colName].map(item => (
                                                    <article className="poster-card" key={item.id}>
                                                        <img src={item.posterUrl} alt={item.title} crossOrigin="anonymous" />
                                                        <div className="poster-overlay">
                                                            <h3 className="poster-title">{item.title}</h3>
                                                            <div style={{fontSize: '11px', color: '#e50914'}}>{item.status}</div>
                                                            <Link to={`/edit/${item.id}`} className="btn-primary" style={{fontSize: '11px', marginTop: '5px'}}>Редагувати</Link>
                                                            <button className="btn-delete" onClick={() => onDelete(item.id)}>Видалити</button>
                                                        </div>
                                                    </article>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ))}
        </section>
    );
}

export default Library;