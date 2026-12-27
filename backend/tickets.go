package main

import (
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type Ticket struct {
	ID          int        `json:"id"`
	Title       string     `json:"title"`
	Description string     `json:"description"`
	Priority    string     `json:"priority"`
	Status      string     `json:"status"`
	Requester   string     `json:"requester"`
	AssigneeID  *int       `json:"assigneeId"`
	Assignee    string     `json:"assignee"`
	CreatedAt   time.Time  `json:"createdAt"`
	ResolvedAt  *time.Time `json:"resolvedAt"`
}

func listTickets(c *gin.Context) {
	user := currentUser(c)
	rows, err := db.Query(`
        SELECT t.id, t.title, t.description, t.priority, t.status,
               requester.name, t.assignee_id, COALESCE(agent.name, ''),
               t.created_at, t.resolved_at
        FROM tickets t
        JOIN users requester ON requester.id = t.requester_id
        LEFT JOIN users agent ON agent.id = t.assignee_id
        WHERE $1 = 'agent' OR t.requester_id = $2
        ORDER BY t.created_at DESC, t.id DESC`, user.Role, user.ID)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer rows.Close()

	tickets := []Ticket{}
	for rows.Next() {
		var t Ticket
		err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Priority, &t.Status,
			&t.Requester, &t.AssigneeID, &t.Assignee, &t.CreatedAt, &t.ResolvedAt)
		if err != nil {
			databaseError(c, err)
			return
		}
		tickets = append(tickets, t)
	}
	if rows.Err() != nil {
		databaseError(c, rows.Err())
		return
	}
	c.JSON(200, tickets)
}

func createTicket(c *gin.Context) {
	var input struct {
		Title       string `json:"title" binding:"required,max=120"`
		Description string `json:"description" binding:"required,max=3000"`
		Priority    string `json:"priority" binding:"oneof=Low Medium High"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, 400, "Check the title, description and priority")
		return
	}
	title := strings.TrimSpace(input.Title)
	description := strings.TrimSpace(input.Description)
	if title == "" || description == "" {
		fail(c, 400, "Title and description are required")
		return
	}
	var id int
	err := db.QueryRow(`
        INSERT INTO tickets (title, description, priority, requester_id)
        VALUES ($1, $2, $3, $4) RETURNING id`,
		title, description, input.Priority, currentUser(c).ID).Scan(&id)
	if err != nil {
		databaseError(c, err)
		return
	}
	c.JSON(201, gin.H{"id": id})
}

func requireTicket(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id < 1 {
		fail(c, 400, "Invalid ticket number")
		return
	}
	var requester int
	err = db.QueryRow("SELECT requester_id FROM tickets WHERE id=$1", id).Scan(&requester)
	if err != nil {
		databaseError(c, err)
		return
	}
	user := currentUser(c)
	if user.Role != "agent" && user.ID != requester {
		fail(c, 403, "This ticket belongs to another employee")
		return
	}
	c.Set("ticketID", id)
	c.Next()
}

func updateTicket(c *gin.Context) {
	if currentUser(c).Role != "agent" {
		fail(c, 403, "Only agents can update tickets")
		return
	}
	var input struct {
		Priority   string `json:"priority" binding:"oneof=Low Medium High"`
		Status     string `json:"status" binding:"oneof=Open 'In progress' Resolved"`
		AssigneeID *int   `json:"assigneeId"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, 400, "Invalid priority, status or assignee")
		return
	}
	if input.AssigneeID != nil {
		var isAgent bool
		err := db.QueryRow("SELECT EXISTS(SELECT 1 FROM users WHERE id=$1 AND role='agent')",
			*input.AssigneeID).Scan(&isAgent)
		if err != nil {
			databaseError(c, err)
			return
		}
		if !isAgent {
			fail(c, 400, "Select a support agent")
			return
		}
	}

	// Keep the original resolution time on edits. Reopening clears it.
	_, err := db.Exec(`
        UPDATE tickets SET priority=$1, status=$2, assignee_id=$3,
            resolved_at = CASE WHEN $2='Resolved' THEN COALESCE(resolved_at, now())
                               ELSE NULL END
        WHERE id=$4`, input.Priority, input.Status, input.AssigneeID, c.GetInt("ticketID"))
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Status(204)
}
