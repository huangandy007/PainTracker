package main

import (
	"fmt"
	"log"
	"os"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"

	"paintracker/internal/auth"
	"paintracker/internal/db"
	"paintracker/internal/pain"
	"paintracker/internal/tag"
	authmw "paintracker/internal/middleware"
)

func main() {
	// Resolve DB path from environment or default.
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "data/paintracker.db"
	}

	// Open SQLite (auto-creates file + tables).
	database, err := db.Open(dbPath)
	if err != nil {
		log.Fatalf("failed to open database: %v", err)
	}
	defer database.Close()

	// Wire auth dependencies.
	authStore := auth.NewStore(database)
	authSvc := auth.NewService(authStore)
	authHandler := auth.NewHandler(authSvc)

	// Create Echo instance.
	e := echo.New()

	// Middleware stack.
	e.Use(middleware.Logger())
	e.Use(middleware.Recover())
	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins:     []string{"http://localhost:3000", "http://127.0.0.1:3000"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	// Health check (no auth required).
	e.GET("/api/health", func(c echo.Context) error {
		return c.JSON(200, map[string]string{"status": "ok"})
	})

	// Auth routes (no middleware — these are the unlock endpoints).
	authGroup := e.Group("/api/auth")
	authHandler.RegisterRoutes(authGroup)

	// Wire tag dependencies first (needed by pain service for tag sync).
	tagStore := tag.NewStore(database)
	tagSvc := tag.NewService(tagStore)
	tagHandler := tag.NewHandler(tagSvc)

	// Wire pain dependencies (inject tagStore for F5↔F8 tag sync).
	painStore := pain.NewStore(database, "data/pains")
	painSvc := pain.NewService(painStore, tagStore)
	painHandler := pain.NewHandler(painSvc)

	// Protected routes (require unlocked session).
	protected := e.Group("/api")
	protected.Use(authmw.RequireUnlock(authSvc))
	protected.GET("/protected-test", func(c echo.Context) error {
		return c.JSON(200, map[string]string{"message": "已解锁"})
	})
	tagGroup := protected.Group("/tags")
	tagHandler.RegisterRoutes(tagGroup)

	// Pain routes (F2: quick capture; F3-F8 will extend).
	painGroup := protected.Group("/pains")
	painHandler.RegisterRoutes(painGroup)

	// Start server.
	port := os.Getenv("BACKEND_PORT")
	if port == "" {
		port = "57080"
	}
	addr := fmt.Sprintf(":%s", port)
	log.Printf("painTracker API starting on %s", addr)
	if err := e.Start(addr); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
