package main

import (
	"database/sql"
	_ "embed"
	"errors"
	"log"
	"os"

	"github.com/gin-gonic/gin"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

var db *sql.DB
var secret []byte
var demo bool

//go:embed schema.sql
var schemaSQL string

//go:embed demo.sql
var demoSQL string

func main() {
	if err := godotenv.Load(); err != nil && !os.IsNotExist(err) {
		log.Fatal("Could not load backend/.env. Check the file format.")
	}
	for _, name := range []string{"PGHOST", "PGDATABASE", "PGUSER", "PGPASSWORD"} {
		if os.Getenv(name) == "" {
			log.Fatalf("Missing %s. Check backend/.env.", name)
		}
	}
	secret = []byte(os.Getenv("JWT_SECRET"))
	demo = os.Getenv("DEMO") == "true"
	if len(secret) < 32 {
		log.Fatal("Set JWT_SECRET to at least 32 characters")
	}
	var err error
	// pgx reads the Neon connection settings from the PG* environment variables.
	db, err = sql.Open("pgx", "")
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatal("PostgreSQL connection failed: ", err)
	}
	log.Println("Connected to PostgreSQL")
	runSQL(schemaSQL)
	if demo {
		var count int
		if err := db.QueryRow("SELECT COUNT(*) FROM users").Scan(&count); err != nil {
			log.Fatal(err)
		}
		if count == 0 {
			runSQL(demoSQL)
		}
	}
	address := "127.0.0.1:8080"
	if port := os.Getenv("PORT"); port != "" {
		address = ":" + port
	}
	log.Println("Listening on", address)
	log.Fatal(routes().Run(address))
}

func runSQL(script string) {
	if _, err := db.Exec(script); err != nil {
		log.Fatal(err)
	}
}

func routes() *gin.Engine {
	r := gin.Default()
	r.SetTrustedProxies(nil)
	if os.Getenv("VERCEL") == "1" {
		r.GET("/", func(c *gin.Context) {
			c.JSON(200, gin.H{"service": "IssueDesk API"})
		})
	} else {
		r.StaticFile("/", "../frontend/dist/index.html")
		r.StaticFile("/signup", "../frontend/dist/index.html")
		r.Static("/assets", "../frontend/dist/assets")
	}

	r.Use(func(c *gin.Context) {
		c.Header("Cache-Control", "private, no-store")
		c.Next()
	})
	r.GET("/api/config", func(c *gin.Context) {
		c.JSON(200, gin.H{"demo": demo})
	})
	r.POST("/api/signup", signup)
	r.POST("/api/login", login)
	r.POST("/api/logout", logout)

	api := r.Group("/api", requireLogin)
	api.GET("/me", func(c *gin.Context) {
		c.JSON(200, currentUser(c))
	})
	api.GET("/agents", listAgents)
	api.GET("/tickets", listTickets)
	api.POST("/tickets", createTicket)

	// Every route below checks access to this particular ticket first.
	ticket := api.Group("/tickets/:id", requireTicket)
	ticket.PATCH("", updateTicket)
	ticket.GET("/comments", listComments)
	ticket.POST("/comments", addComment)
	ticket.GET("/files", listFiles)
	ticket.POST("/files", uploadFile)
	ticket.GET("/files/:file", downloadFile)
	return r
}

func fail(c *gin.Context, code int, message string) {
	c.AbortWithStatusJSON(code, gin.H{"error": message})
}

func databaseError(c *gin.Context, err error) {
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 404, "Record not found")
		return
	}
	log.Println(err)
	fail(c, 500, "Database error. Please try again.")
}
