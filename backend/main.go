package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math/rand"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Структура нашого запису
type MediaItem struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Type       string `json:"type"`
	Collection string `json:"collection"`
	Comment    string `json:"comment"`
	PosterURL  string `json:"posterUrl"`
	Status     string `json:"status"`
	Rating     int    `json:"rating"`
}

var mediaStore = []MediaItem{}

// Middleware для CORS
func corsMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		// ДОДАЙ "PUT" У РЯДОК НИЖЧЕ:
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}
		next(w, r)
	}
}

// Пошук фільмів через TMDB
func searchTMDBHandler(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" {
		http.Error(w, "Порожній запит", http.StatusBadRequest)
		return
	}

	// Читаємо ключ з файлу .env під час запиту
	apiKey := os.Getenv("TMDB_API_KEY")
	if apiKey == "" {
		http.Error(w, "API ключ не налаштовано на сервері", http.StatusInternalServerError)
		return
	}

	tmdbURL := fmt.Sprintf("https://api.themoviedb.org/3/search/multi?api_key=%s&query=%s&language=uk-UA", apiKey, url.QueryEscape(query))
	resp, err := http.Get(tmdbURL)
	if err != nil {
		http.Error(w, "Помилка сервера TMDB", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	io.Copy(w, resp.Body)
}

// Пошук книг через Google Books API
func searchBooksHandler(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" {
		http.Error(w, "Query is empty", http.StatusBadRequest)
		return
	}

	// 1. Формуємо правильний URL
	safeQuery := url.QueryEscape(query)
	apiURL := "https://www.googleapis.com/books/v1/volumes?q=" + safeQuery + "&printType=books&maxResults=10"

	// 2. Робимо запит до Google
	resp, err := http.Get(apiURL)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	// 3. Читаємо дані
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		http.Error(w, "Failed to read body", http.StatusInternalServerError)
		return
	}

	// 4. Відправляємо відповідь
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Write(body)
} // <--- ОЦЯ ДУЖКА МАЄ БУТИ ОСТАННЬОЮ В ЦІЙ ФУНКЦІЇ

// Пошук ігор через Steam
func searchSteamHandler(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" {
		http.Error(w, "Порожній запит", http.StatusBadRequest)
		return
	}

	steamURL := fmt.Sprintf("https://store.steampowered.com/api/storesearch/?term=%s&l=ukrainian&cc=UA", url.QueryEscape(query))
	resp, err := http.Get(steamURL)
	if err != nil {
		http.Error(w, "Помилка сервера Steam", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	io.Copy(w, resp.Body)
}

// Структури для парсингу відповіді від Steam
type SteamImportRequest struct {
	SteamID string `json:"steamId"`
}

type SteamOwnedGamesResponse struct {
	Response struct {
		GameCount int `json:"game_count"`
		Games     []struct {
			AppID int    `json:"appid"`
			Name  string `json:"name"`
		} `json:"games"`
	} `json:"response"`
}

// Обробник бази даних (GET, POST, DELETE)
func mediaHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	// --- GET: Отримати всі записи ---
	if r.Method == http.MethodGet {
		json.NewEncoder(w).Encode(mediaStore)
		return
	}

	// --- POST: Додати новий запис ---
	if r.Method == http.MethodPost {
		var newItem MediaItem
		// 1. Читаємо дані з тіла запиту
		if err := json.NewDecoder(r.Body).Decode(&newItem); err != nil {
			http.Error(w, "Помилка формату даних", http.StatusBadRequest)
			return
		}

		// 2. Перевірка на дублікати (ігноруємо регістр)
		for _, item := range mediaStore {
			if strings.EqualFold(item.Title, newItem.Title) {
				w.WriteHeader(http.StatusConflict) // 409 Conflict
				json.NewEncoder(w).Encode(map[string]string{"error": "Цей запис вже є у вашому архіві"})
				return
			}
		}

		// 3. Генерація унікального ID та початкових даних
		// 3. Генерація АБСОЛЮТНО унікального ID (час + випадкове число)
		newItem.ID = fmt.Sprintf("%d_%d", time.Now().UnixNano(), rand.Intn(1000000))
		if newItem.Status == "" {
			newItem.Status = "В планах" // Статус за замовчуванням
		}

		// 4. Додаємо в масив та зберігаємо у файл database.json
		mediaStore = append(mediaStore, newItem)
		saveToFile()

		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(newItem)
		return
	}

	// --- DELETE: Видалити запис ---
	if r.Method == http.MethodDelete {
		id := strings.TrimPrefix(r.URL.Path, "/api/media/")
		for i, item := range mediaStore {
			if item.ID == id {
				mediaStore = append(mediaStore[:i], mediaStore[i+1:]...)
				saveToFile() // Обов'язково зберігаємо зміни після видалення
				w.WriteHeader(http.StatusOK)
				json.NewEncoder(w).Encode(map[string]string{"message": "Запис видалено"})
				return
			}
		}
		http.Error(w, "Запис не знайдено", http.StatusNotFound)
		return
	}

	// --- PUT: Оновити існуючий запис ---
	if r.Method == http.MethodPut {
		id := strings.TrimPrefix(r.URL.Path, "/api/media/")
		var updatedItem MediaItem
		json.NewDecoder(r.Body).Decode(&updatedItem)

		for i, item := range mediaStore {
			if item.ID == id {
				mediaStore[i] = updatedItem
				saveToFile()
				w.WriteHeader(http.StatusOK)
				json.NewEncoder(w).Encode(updatedItem)
				return
			}
		}
		http.Error(w, "Не знайдено", http.StatusNotFound)
		return
	}
	// --- PATCH: Часткове оновлення (для переміщення між папками) ---
	if r.Method == http.MethodPatch {
		id := strings.TrimPrefix(r.URL.Path, "/api/media/")

		var updateData struct {
			Collection string `json:"collection"`
		}
		if err := json.NewDecoder(r.Body).Decode(&updateData); err != nil {
			http.Error(w, "Помилка формату", http.StatusBadRequest)
			return
		}

		for i, item := range mediaStore {
			if item.ID == id {
				mediaStore[i].Collection = updateData.Collection // Оновлюємо тільки папку
				saveToFile()

				w.WriteHeader(http.StatusOK)
				json.NewEncoder(w).Encode(mediaStore[i])
				return
			}
		}
		http.Error(w, "Запис не знайдено", http.StatusNotFound)
		return
	}
}

// Масовий імпорт ігор зі Steam
func importSteamHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Метод не підтримується", http.StatusMethodNotAllowed)
		return
	}

	var reqData SteamImportRequest
	if err := json.NewDecoder(r.Body).Decode(&reqData); err != nil || reqData.SteamID == "" {
		http.Error(w, "Потрібен steamId", http.StatusBadRequest)
		return
	}

	apiKey := os.Getenv("STEAM_API_KEY")
	if apiKey == "" {
		http.Error(w, "API ключ Steam не налаштовано", http.StatusInternalServerError)
		return
	}

	// Звертаємося до Steam Web API (GetOwnedGames)
	steamURL := fmt.Sprintf("http://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key=%s&steamid=%s&format=json&include_appinfo=1", apiKey, reqData.SteamID)

	resp, err := http.Get(steamURL)
	if err != nil {
		http.Error(w, "Помилка сервера Steam", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	var steamData SteamOwnedGamesResponse
	if err := json.NewDecoder(resp.Body).Decode(&steamData); err != nil {
		http.Error(w, "Помилка читання даних Steam", http.StatusInternalServerError)
		return
	}

	var newlyAdded []MediaItem

	// Проходимося по кожній грі і додаємо в нашу базу
	for _, game := range steamData.Response.Games {
		// Перевіряємо, чи немає вже цієї гри в базі (щоб не дублювати)
		exists := false
		for _, existingItem := range mediaStore {
			if strings.EqualFold(existingItem.Title, game.Name) {
				exists = true
				break
			}
		}

		if !exists {
			// 1. Спочатку створюємо посилання на постер як окрему змінну
			verticalPoster := fmt.Sprintf("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/%d/library_600x900.jpg", game.AppID)

			// 2. Тепер створюємо саму структуру і вставляємо туди цю змінну
			newItem := MediaItem{
				ID:         fmt.Sprintf("steam_%d", game.AppID),
				Title:      game.Name,
				Type:       "game",
				Collection: "Steam Library",
				Comment:    "Імпортовано зі Steam",
				PosterURL:  verticalPoster,
			}

			// 3. Додаємо в списки
			mediaStore = append(mediaStore, newItem)
			newlyAdded = append(newlyAdded, newItem)
		}
	}

	// Повертаємо React-у список тільки тих ігор, що були щойно додані
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(newlyAdded)
}

// Функція для збереження масиву у файл database.json
func saveToFile() {
	data, err := json.MarshalIndent(mediaStore, "", "  ")
	if err != nil {
		log.Println("Помилка підготовки даних для запису:", err)
		return
	}
	err = os.WriteFile("database.json", data, 0644)
	if err != nil {
		log.Println("Помилка запису у файл:", err)
	}
}

// Функція для завантаження даних із файлу при старті
func loadFromFile() {
	data, err := os.ReadFile("database.json")
	if err != nil {
		log.Println("Файл бази даних не знайдено, створюємо нову...")
		return
	}
	err = json.Unmarshal(data, &mediaStore)
	if err != nil {
		log.Println("Помилка читання файлу:", err)
	}
}

// Масове перейменування папки
func renameFolderHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Метод не підтримується", http.StatusMethodNotAllowed)
		return
	}

	var data struct {
		OldName string `json:"oldName"`
		NewName string `json:"newName"`
		Type    string `json:"type"`
	}

	if err := json.NewDecoder(r.Body).Decode(&data); err != nil {
		http.Error(w, "Помилка формату", http.StatusBadRequest)
		return
	}

	updatedCount := 0
	for i, item := range mediaStore {
		// Змінюємо назву тільки для потрібного типу (ігри, фільми тощо)
		if item.Type == data.Type && item.Collection == data.OldName {
			mediaStore[i].Collection = data.NewName
			updatedCount++
		}
	}

	if updatedCount > 0 {
		saveToFile()
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"message": "Папку перейменовано",
			"count":   updatedCount,
		})
	} else {
		http.Error(w, "Папку не знайдено", http.StatusNotFound)
	}
}

func main() {
	// Завантажуємо змінні з файлу .env
	err := godotenv.Load()
	if err != nil {
		log.Println("Попередження: Файл .env не знайдено.")
	}
	loadFromFile()

	http.HandleFunc("/api/media/", corsMiddleware(mediaHandler))
	http.HandleFunc("/api/media", corsMiddleware(mediaHandler))

	http.HandleFunc("/api/search/tmdb", corsMiddleware(searchTMDBHandler))
	http.HandleFunc("/api/search/steam", corsMiddleware(searchSteamHandler))
	http.HandleFunc("/api/import/steam", corsMiddleware(importSteamHandler))
	http.HandleFunc("/api/search/books", corsMiddleware(searchBooksHandler))
	http.HandleFunc("/api/rename-folder", corsMiddleware(renameFolderHandler))

	fmt.Println("Бекенд LoreKeeper API запущено на http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
