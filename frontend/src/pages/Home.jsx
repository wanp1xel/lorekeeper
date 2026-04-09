import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
    // Налаштування для кожної категорії (можеш змінити картинки на свої улюблені)
    const categories = [
        { id: 'game', title: 'Ігри', image: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&q=80&w=1200', count: 'Steam / Epic' },
        { id: 'movie', title: 'Фільми', image: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&q=80&w=1200', count: 'Кіноархів' },
        { id: 'series', title: 'Серіали', image: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&q=80&w=1200', count: 'Епізоди' },
        { id: 'anime', title: 'Аніме', image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=1200', count: 'Японія' },
        { id: 'cartoon', title: 'Мультфільми', image: 'https://images.unsplash.com/photo-1618519764620-7403abdbdf9c?auto=format&fit=crop&q=80&w=1200', count: 'Анімація' },
        { id: 'book', title: 'Книги', image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&q=80&w=1200', count: 'Бібліотека' }
    ];

    return (
        <section className="section">
            <h2 className="section-title">Що будемо досліджувати сьогодні?</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {categories.map(cat => (
                    <Link 
                        key={cat.id} 
                        to={`/category/${cat.id}`}
                        style={{
                            position: 'relative',
                            height: '180px',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            textDecoration: 'none',
                            color: 'white',
                            boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                            transition: 'transform 0.3s'
                        }}
                        className="category-banner"
                    >
                        {/* Фонова картинка з затемненням */}
                        <div style={{
                            backgroundImage: `url(${cat.image})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            position: 'absolute',
                            top: 0, left: 0, right: 0, bottom: 0,
                            filter: 'brightness(0.4)',
                            transition: 'filter 0.3s'
                        }}></div>
                        
                        {/* Текст поверх картинки */}
                        <div style={{
                            position: 'absolute',
                            bottom: '30px',
                            left: '40px',
                            zIndex: 1
                        }}>
                            <h2 style={{ fontSize: '36px', margin: 0, textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>
                                {cat.title}
                            </h2>
                            <p style={{ margin: '5px 0 0', color: '#ccc', fontSize: '14px' }}>{cat.count}</p>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export default Home;