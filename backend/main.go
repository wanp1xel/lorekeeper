package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// ВСТАВ СВІЙ КЛЮЧ TMDB ТУТ (для Steam ключ для пошуку не потрібен):
const TMDB_API_KEY = "ТВІЙ_КЛЮЧ_TMDB_СЮДИ"

type MediaItem struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Type       string `json:"type"`
	Collection string `json:"collection"`
	Comment    string `json:"comment"`
	PosterURL  string `json:"posterUrl"`
}

var mediaStore = []MediaItem{}

func corsMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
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

	tmdbURL := fmt.Sprintf("https://api.themoviedb.org/3/search/multi?api_key=%s&query=%s&language=uk-UA", TMDB_API_KEY, url.QueryEscape(query))
	resp, err := http.Get(tmdbURL)
	if err != nil {
		http.Error(w, "Помилка сервера TMDB", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	io.Copy(w, resp.Body)
}

// НОВЕ: Пошук ігор через Steam Store API
func searchSteamHandler(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" {
		http.Error(w, "Порожній запит", http.StatusBadRequest)
		return
	}

	// Звертаємося до відкритого API магазину Steam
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

func mediaHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	if r.Method == http.MethodGet {
		json.NewEncoder(w).Encode(mediaStore)
		return
	}

	if r.Method == http.MethodPost {
		var newItem MediaItem
		if err := json.NewDecoder(r.Body).Decode(&newItem); err != nil {
			http.Error(w, "Помилка формату", http.StatusBadRequest)
			return
		}
		newItem.ID = fmt.Sprintf("%d", time.Now().UnixMilli())
		mediaStore = append(mediaStore, newItem)

		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(newItem)
		return
	}

	if r.Method == http.MethodDelete {
		id := strings.TrimPrefix(r.URL.Path, "/api/media/")
		for i, item := range mediaStore {
			if item.ID == id {
				mediaStore = append(mediaStore[:i], mediaStore[i+1:]...)
				w.WriteHeader(http.StatusOK)
				fmt.Fprint(w, `{"message":"Видалено"}`)
				return
			}
		}
		http.Error(w, "Не знайдено", http.StatusNotFound)
		return
	}
}

func main() {
	http.HandleFunc("/api/media/", corsMiddleware(mediaHandler))
	http.HandleFunc("/api/media", corsMiddleware(mediaHandler))

	// Два окремі маршрути для пошуку
	http.HandleFunc("/api/search/tmdb", corsMiddleware(searchTMDBHandler))
	http.HandleFunc("/api/search/steam", corsMiddleware(searchSteamHandler))

	fmt.Println("Бекенд LoreKeeper API запущено на http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
