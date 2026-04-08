import React from 'react';

function Library({ mediaItems, onDelete }) {
    // Групуємо елементи по папках (франшизах)
    const groupedMedia = mediaItems.reduce((acc, item) => {
        const folderName = item.collection && item.collection.trim() !== '' 
            ? item.collection 
            : 'Окремі тайтли';
            
        if (!acc[folderName]) {
            acc[folderName] = [];
        }
        acc[folderName].push(item);
        return acc;
    }, {});

    return (
        <section className="section">
            <h2 className="section-title">Архів записів</h2>
            
            {mediaItems.length === 0 && (
                <p style={{ textAlign: 'center', color: '#888' }}>Сховище порожнє. Додайте свій перший запис.</p>
            )}

            {Object.keys(groupedMedia).map((folderName) => (
                <div key={folderName} style={{ marginBottom: '50px' }}>
                    
                    <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '10px', marginBottom: '20px', color: '#ccc' }}>
                        📁 {folderName} <span style={{fontSize: '14px', color: '#666'}}>({groupedMedia[folderName].length})</span>
                    </h3>
                    
                    <div className="grid-layout">
                        {groupedMedia[folderName].map((item) => {
                            const bgColor = item.type === 'game' ? '1F4E79' : '8e44ad';
                            const imgText = encodeURIComponent(item.title);
                            
                            return (
                                <article className="poster-card" key={item.id}>
                                    <img src={`https://via.placeholder.com/300x450/${bgColor}/FFFFFF?text=${imgText}`} alt={item.title} />
                                    <div className="poster-overlay">
                                        <h3 className="poster-title">{item.title}</h3>
                                        <p className="poster-note">{item.comment}</p>
                                        
                                        <button 
                                            className="btn-delete"
                                            onClick={() => onDelete(item.id)}
                                        >
                                            Видалити
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                </div>
            ))}
        </section>
    );
}

export default Library;