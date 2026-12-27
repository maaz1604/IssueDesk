package main

import (
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type Comment struct {
	Author    string    `json:"author"`
	Message   string    `json:"message"`
	CreatedAt time.Time `json:"createdAt"`
}

func listComments(c *gin.Context) {
	rows, err := db.Query(`
        SELECT u.name, c.message, c.created_at
        FROM comments c JOIN users u ON c.author_id = u.id
        WHERE c.ticket_id = $1 ORDER BY c.id`, c.GetInt("ticketID"))
	if err != nil {
		databaseError(c, err)
		return
	}
	defer rows.Close()
	comments := []Comment{}
	for rows.Next() {
		var comment Comment
		if err := rows.Scan(&comment.Author, &comment.Message, &comment.CreatedAt); err != nil {
			databaseError(c, err)
			return
		}
		comments = append(comments, comment)
	}
	if rows.Err() != nil {
		databaseError(c, rows.Err())
		return
	}
	c.JSON(200, comments)
}

func addComment(c *gin.Context) {
	var input struct {
		Message string `json:"message" binding:"required,max=2000"`
	}
	if c.ShouldBindJSON(&input) != nil || strings.TrimSpace(input.Message) == "" {
		fail(c, 400, "Enter a comment of up to 2,000 characters")
		return
	}
	_, err := db.Exec("INSERT INTO comments (ticket_id, author_id, message) VALUES ($1,$2,$3)",
		c.GetInt("ticketID"), currentUser(c).ID, strings.TrimSpace(input.Message))
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Status(201)
}
