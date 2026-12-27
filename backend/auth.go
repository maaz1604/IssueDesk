package main

import (
	"database/sql"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
	Role string `json:"role"`
}

func signup(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required,max=80"`
		Email    string `json:"email" binding:"required,email,max=254"`
		Password string `json:"password"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, 400, "Enter your name and a valid email address")
		return
	}
	name := strings.TrimSpace(input.Name)
	email := strings.ToLower(strings.TrimSpace(input.Email))
	if name == "" {
		fail(c, 400, "Enter your name")
		return
	}
	if utf8.RuneCountInString(input.Password) < 8 || strings.TrimSpace(input.Password) == "" {
		fail(c, 400, "Choose a password with at least 8 characters")
		return
	}
	// bcrypt accepts at most 72 bytes, including multi-byte characters.
	if len(input.Password) > 72 {
		fail(c, 400, "Password is too long. Use at most 72 bytes.")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(c, 500, "Could not create account")
		return
	}

	// Only employees can register through the public form.
	var user User
	err = db.QueryRow(`
		INSERT INTO users (name, email, password_hash, role)
		VALUES ($1, $2, $3, 'employee')
		ON CONFLICT (email) DO NOTHING
		RETURNING id, name, role`, name, email, string(hash)).
		Scan(&user.ID, &user.Name, &user.Role)
	if err == sql.ErrNoRows {
		fail(c, 409, "An account with this email already exists. Please sign in.")
		return
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	startSession(c, user, email, http.StatusCreated)
}

func login(c *gin.Context) {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, 400, "Enter an email and password")
		return
	}
	email := strings.ToLower(strings.TrimSpace(input.Email))
	var user User
	var hash string
	err := db.QueryRow("SELECT id, name, role, password_hash FROM users WHERE email=$1", email).
		Scan(&user.ID, &user.Name, &user.Role, &hash)
	if err != nil && err != sql.ErrNoRows {
		databaseError(c, err)
		return
	}
	if err == sql.ErrNoRows || bcrypt.CompareHashAndPassword([]byte(hash), []byte(input.Password)) != nil {
		fail(c, 401, "Incorrect email or password")
		return
	}

	startSession(c, user, email, http.StatusOK)
}

func startSession(c *gin.Context, user User, email string, status int) {
	claims := jwt.RegisteredClaims{
		Subject:   email,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(8 * time.Hour)),
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(secret)
	if err != nil {
		fail(c, 500, "Could not sign in")
		return
	}
	c.SetSameSite(http.SameSiteStrictMode)
	c.SetCookie("session", token, 8*3600, "/", "", false, true)
	c.JSON(status, user)
}

func logout(c *gin.Context) {
	c.SetCookie("session", "", -1, "/", "", false, true)
	c.Status(204)
}

func requireLogin(c *gin.Context) {
	cookie, _ := c.Cookie("session")
	claims := &jwt.RegisteredClaims{}
	_, err := jwt.ParseWithClaims(cookie, claims, func(token *jwt.Token) (any, error) {
		return secret, nil
	}, jwt.WithValidMethods([]string{"HS256"}), jwt.WithExpirationRequired())
	if err != nil {
		fail(c, 401, "Please sign in")
		return
	}

	// Read the role from the database, so a browser cannot choose its own role.
	var user User
	err = db.QueryRow("SELECT id, name, role FROM users WHERE email=$1", claims.Subject).
		Scan(&user.ID, &user.Name, &user.Role)
	if err == sql.ErrNoRows {
		fail(c, 401, "Please sign in")
		return
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Set("user", user)
	c.Next()
}

func currentUser(c *gin.Context) User {
	return c.MustGet("user").(User)
}

func listAgents(c *gin.Context) {
	rows, err := db.Query("SELECT id, name, role FROM users WHERE role='agent' ORDER BY name")
	if err != nil {
		databaseError(c, err)
		return
	}
	defer rows.Close()
	agents := []User{}
	for rows.Next() {
		var agent User
		if err := rows.Scan(&agent.ID, &agent.Name, &agent.Role); err != nil {
			databaseError(c, err)
			return
		}
		agents = append(agents, agent)
	}
	if rows.Err() != nil {
		databaseError(c, rows.Err())
		return
	}
	c.JSON(200, agents)
}
