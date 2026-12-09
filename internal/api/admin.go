package api

import (
	"net/http"
	"sort"
	"strings"
	"time"
	"unicode"
)

// registerAdmin registers hosted-mode administrator endpoints. Every endpoint
// enforces s.isAdmin(r) and returns 403 Forbidden for non-admins.
func (s *Server) registerAdmin(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/admin/sessions", s.adminListSessions)
	mux.HandleFunc("DELETE /api/admin/sessions/{id}", s.adminDeleteSession)
	mux.HandleFunc("GET /api/admin/ratings", s.adminRatings)
}

func (s *Server) isHosted() bool {
	return s.Hosted || s.UserHeader != ""
}

// isAdmin reports whether the caller has hosted administrator privileges.
// It is strictly false in hosted mode unless the user matches AdminUsers or
// the AdminGroupHeader contains AdminGroup.
func (s *Server) isAdmin(r *http.Request) bool {
	if !s.isHosted() {
		return false
	}
	user := s.owner(r)
	if user != "" {
		for _, allowed := range s.AdminUsers {
			if strings.TrimSpace(allowed) == user {
				return true
			}
		}
	}
	hdr := strings.TrimSpace(s.AdminGroupHeader)
	wantGroup := strings.TrimSpace(s.AdminGroup)
	if hdr != "" && wantGroup != "" {
		for _, raw := range r.Header.Values(hdr) {
			for _, g := range strings.FieldsFunc(raw, func(c rune) bool { return c == ',' || unicode.IsSpace(c) }) {
				if g == wantGroup {
					return true
				}
			}
		}
	}
	return false
}

func (s *Server) requireAdmin(w http.ResponseWriter, r *http.Request) bool {
	if s.isAdmin(r) {
		return true
	}
	writeErr(w, http.StatusForbidden, "forbidden")
	return false
}

type adminSessionSummary struct {
	ID          string     `json:"id"`
	Owner       string     `json:"owner"`
	Track       string     `json:"track"`
	Mode        string     `json:"mode"`
	Status      string     `json:"status"`
	CreatedAt   time.Time  `json:"createdAt"`
	StartedAt   *time.Time `json:"startedAt,omitempty"`
	IdleSeconds int64      `json:"idleSeconds"`
}

func (s *Server) adminListSessions(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	now := time.Now()
	all := s.Sessions.ListAll()
	out := make([]adminSessionSummary, 0, len(all))
	for _, v := range all {
		ref := v.TouchedAt
		if ref.IsZero() {
			ref = v.CreatedAt
		}
		idle := max(int64(now.Sub(ref).Seconds()), 0)
		out = append(out, adminSessionSummary{
			ID:          v.ID,
			Owner:       v.Owner,
			Track:       v.Track,
			Mode:        v.Mode,
			Status:      v.Status,
			CreatedAt:   v.CreatedAt.UTC(),
			StartedAt:   v.StartedAt,
			IdleSeconds: idle,
		})
	}
	used, limit := s.Sessions.Capacity()
	writeJSON(w, http.StatusOK, map[string]any{
		"sessions": out,
		"capacity": map[string]int{"used": used, "limit": limit},
	})
}

func (s *Server) adminDeleteSession(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := r.PathValue("id")
	if _, err := s.Sessions.View(id); err != nil {
		s.fail(w, r, err)
		return
	}
	if err := s.Sessions.DestroyLater(r.Context(), id); err != nil {
		s.fail(w, r, err)
		return
	}
	if s.Log != nil {
		s.Log.InfoContext(r.Context(), "admin terminated session", "admin", s.owner(r), "session", id)
	}
	writeJSON(w, http.StatusAccepted, map[string]string{"status": "destroying"})
}

type adminRatingComment struct {
	Stars   int       `json:"stars"`
	Comment string    `json:"comment"`
	At      time.Time `json:"at"`
}

type adminRatingSummary struct {
	Track      string               `json:"track"`
	QuestionID string               `json:"questionId"`
	Average    float64              `json:"average"`
	Count      int                  `json:"count"`
	Comments   []adminRatingComment `json:"comments"`
}

func (s *Server) adminRatings(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	rs, err := s.Store.Ratings(strings.TrimSpace(r.URL.Query().Get("track")))
	if err != nil {
		s.fail(w, r, err)
		return
	}
	type agg struct {
		track    string
		question string
		sum      int
		count    int
		comments []adminRatingComment
	}
	byKey := map[string]*agg{}
	var list []*agg
	for _, item := range rs {
		k := item.Track + "/" + item.QuestionID
		a := byKey[k]
		if a == nil {
			a = &agg{track: item.Track, question: item.QuestionID}
			byKey[k] = a
			list = append(list, a)
		}
		a.sum += item.Stars
		a.count++
		if item.Comment != "" {
			a.comments = append(a.comments, adminRatingComment{
				Stars:   item.Stars,
				Comment: item.Comment,
				At:      item.At.UTC(),
			})
		}
	}
	sort.Slice(list, func(i, j int) bool {
		ai := float64(list[i].sum) / float64(list[i].count)
		aj := float64(list[j].sum) / float64(list[j].count)
		if ai != aj {
			return ai < aj
		}
		if list[i].track != list[j].track {
			return list[i].track < list[j].track
		}
		return list[i].question < list[j].question
	})
	out := make([]adminRatingSummary, 0, len(list))
	for _, a := range list {
		comments := a.comments
		if comments == nil {
			comments = []adminRatingComment{}
		}
		out = append(out, adminRatingSummary{
			Track:      a.track,
			QuestionID: a.question,
			Average:    float64(a.sum) / float64(a.count),
			Count:      a.count,
			Comments:   comments,
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"ratings": out,
		"total":   len(rs),
	})
}
