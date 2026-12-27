package main

import (
	"io"
	"mime"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type Attachment struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}

func listFiles(c *gin.Context) {
	rows, err := db.Query("SELECT id, filename FROM attachments WHERE ticket_id=$1 ORDER BY id", c.GetInt("ticketID"))
	if err != nil {
		databaseError(c, err)
		return
	}
	defer rows.Close()
	files := []Attachment{}
	for rows.Next() {
		var file Attachment
		if err := rows.Scan(&file.ID, &file.Name); err != nil {
			databaseError(c, err)
			return
		}
		files = append(files, file)
	}
	if rows.Err() != nil {
		databaseError(c, rows.Err())
		return
	}
	c.JSON(200, files)
}

func uploadFile(c *gin.Context) {
	const maxSize = 5 * 1024 * 1024
	// Leave room for the form headers, then check the file itself.
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxSize+65536)
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		fail(c, 400, "Select a file up to 5 MB")
		return
	}
	defer file.Close()
	if header.Size == 0 || header.Size > maxSize {
		fail(c, 400, "Choose a non-empty file up to 5 MB")
		return
	}
	data, err := io.ReadAll(file)
	if err != nil {
		fail(c, 400, "Could not read this file")
		return
	}
	_, err = db.Exec("INSERT INTO attachments (ticket_id, filename, content) VALUES ($1,$2,$3)",
		c.GetInt("ticketID"), header.Filename, data)
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Status(201)
}

func downloadFile(c *gin.Context) {
	fileID, err := strconv.Atoi(c.Param("file"))
	if err != nil {
		fail(c, 400, "Invalid file number")
		return
	}
	var name string
	var content []byte
	err = db.QueryRow("SELECT filename, content FROM attachments WHERE ticket_id=$1 AND id=$2",
		c.GetInt("ticketID"), fileID).Scan(&name, &content)
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Header("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": name}))
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(200, "application/octet-stream", content)
}
