import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

function EditMedia({ mediaItems, onUpdate }) {
    const { id } = useParams();
    const navigate = useNavigate();
    
    // Знаходимо потрібний елемент у списку
    const item = mediaItems.find(i => i.id === id);
    
    const [formData, setFormData] = useState({
        comment: '',
        status: 'В планах'
    });

    useEffect(() => {
        if (item) {
            setFormData({
                comment: item.comment || '',
                status: item.status || 'В планах'
            });
        }
    }, [item]);

    if (!item) return <h2 className="section-title">Запис не знайдено</h2>;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Шлемо PUT запит на бекенд для оновлення
            const response = await axios.put(`http://localhost:8080/api/media/${id}`, {
                ...item,
                comment: formData.comment,
                status: formData.status
            });
            
            onUpdate(response.data); // Оновлюємо стан в App.jsx
            
            // --- НОВА РОЗУМНА НАВІГАЦІЯ ---
            if (item.collection && item.collection.trim() !== '') {
                // Якщо гра лежить у папці/франшизі, повертаємось прямо всередину неї
                navigate(`/category/${item.type}?folder=${encodeURIComponent(item.collection)}`);
            } else {
                // Якщо це одиночна гра, повертаємось у корінь категорії (напр. /category/game)
                navigate(`/category/${item.type}`);
            }
            
        } catch (err) {
            alert("Помилка при оновленні запису");
        }
    };

    return (
        <section className="section form-section">
            <h2 className="section-title">Редагування: {item.title}</h2>
            
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <img src={item.posterUrl} alt="" style={{ width: '150px', borderRadius: '8px' }} />
            </div>

            <form onSubmit={handleSubmit} className="add-form">
                <div className="form-group">
                    <label>Статус</label>
                    <select 
                        value={formData.status} 
                        onChange={(e) => setFormData({...formData, status: e.target.value})}
                    >
                        <option value="В планах">📝 В планах</option>
                        <option value="В процесі">🔥 В процесі / Дивлюсь</option>
                        <option value="Пройдено">✅ Пройдено / Подивився</option>
                        <option value="Кинуто">❌ Відкладено / Кинуто</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Твої нотатки</label>
                    <textarea 
                        rows="5" 
                        value={formData.comment} 
                        onChange={(e) => setFormData({...formData, comment: e.target.value})}
                        required
                    ></textarea>
                </div>

                <button type="submit" className="btn-primary btn-block">Зберегти зміни</button>
                <button type="button" onClick={() => navigate('/')} className="btn-delete" style={{backgroundColor: '#444'}}>Скасувати</button>
            </form>
        </section>
    );
}

export default EditMedia;