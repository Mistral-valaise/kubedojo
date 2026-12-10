package api_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/Mistral-valaise/kubedojo/content"
	"github.com/Mistral-valaise/kubedojo/internal/api"
	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/sandbox/sandboxtest"
	"github.com/Mistral-valaise/kubedojo/internal/session"
	"github.com/Mistral-valaise/kubedojo/internal/store"
)

func TestCreateExamCapsMinutes(t *testing.T) {
	f := newFixture(t, 4)

	post := func(body string) (int, string) {
		t.Helper()
		req, err := http.NewRequest("POST", f.srv.URL+"/api/sessions", strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("Content-Type", "application/json")
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		raw, _ := io.ReadAll(res.Body)
		return res.StatusCode, string(raw)
	}

	// Excessive duration (e.g. 1 year) cannot bypass idleTTL.
	if code, body := post(`{"mode":"exam","track":"cka","minutes":525600}`); code != http.StatusBadRequest {
		t.Errorf("minutes=525600: status %d (%s), want 400", code, body)
	}
	if code, body := post(`{"mode":"exam","track":"cka","minutes":241}`); code != http.StatusBadRequest {
		t.Errorf("minutes=241: status %d (%s), want 400", code, body)
	}
	if code, body := post(`{"mode":"exam","track":"cka","minutes":-1}`); code != http.StatusBadRequest {
		t.Errorf("minutes=-1: status %d (%s), want 400", code, body)
	}
	// Upper bound (MaxExamMinutes) and default (0) are accepted.
	if code, body := post(`{"mode":"exam","track":"cka","minutes":240}`); code != http.StatusCreated {
		t.Errorf("minutes=240: status %d (%s), want 201", code, body)
	}
	if code, body := post(`{"mode":"exam","track":"cka","minutes":0}`); code != http.StatusCreated {
		t.Errorf("minutes=0: status %d (%s), want 201", code, body)
	}
}

func TestUserHeaderRequiredOnAPI(t *testing.T) {
	cat, err := catalog.Load(content.FS)
	if err != nil {
		t.Fatal(err)
	}
	st, err := store.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = st.Close() })
	mgr, err := session.NewManager(session.Config{Catalog: cat, Store: st, Driver: &sandboxtest.Driver{}})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)

	s := &api.Server{
		Catalog:    cat,
		Sessions:   mgr,
		Store:      st,
		UI:         fstest.MapFS{"index.html": {Data: []byte("<html>ok</html>")}},
		Log:        slog.New(slog.NewTextHandler(io.Discard, nil)),
		Version:    "test",
		UserHeader: "X-Forwarded-Email",
	}
	srv := httptest.NewServer(s.Handler())
	t.Cleanup(srv.Close)

	get := func(path, user string) int {
		t.Helper()
		req, err := http.NewRequest("GET", srv.URL+path, nil)
		if err != nil {
			t.Fatal(err)
		}
		if user != "" {
			req.Header.Set("X-Forwarded-Email", user)
		}
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res.StatusCode
	}

	// Unauthenticated API endpoints are rejected with 401.
	for _, path := range []string{"/api/config", "/api/sessions", "/api/tracks"} {
		if code := get(path, ""); code != http.StatusUnauthorized {
			t.Errorf("GET %s without header = %d, want 401", path, code)
		}
		if code := get(path, "   "); code != http.StatusUnauthorized {
			t.Errorf("GET %s with blank header = %d, want 401", path, code)
		}
		if code := get(path, "alice@example.com"); code != http.StatusOK {
			t.Errorf("GET %s with user header = %d, want 200", path, code)
		}
	}

	// Probes and static SPA assets remain accessible without user headers.
	for _, path := range []string{"/api/health", "/api/ready", "/"} {
		if code := get(path, ""); code != http.StatusOK {
			t.Errorf("GET %s without header = %d, want 200", path, code)
		}
	}
}

func TestInternalServerErrorsAreSanitized(t *testing.T) {
	cat, err := catalog.Load(fstest.MapFS{
		"cka/track.yaml":   {Data: []byte("title: CKA\nkubernetesVersion: v1.37\nexam: {durationMinutes: 10, passPercent: 50, questions: 1}\ndomains: [{id: d, title: D, weight: 100}]\n")},
		"cka/lessons/d.md": {Data: []byte("# Lesson\n")},
		// Track has no questions for the driver -> NewExamContext returns an unclassified error (500).
	})
	if err != nil {
		t.Fatal(err)
	}
	st, err := store.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = st.Close() })
	var logs bytes.Buffer
	log := slog.New(slog.NewTextHandler(&logs, nil))
	mgr, err := session.NewManager(session.Config{Catalog: cat, Store: st, Driver: &sandboxtest.Driver{}})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)

	s := &api.Server{Catalog: cat, Sessions: mgr, Store: st, UI: fstest.MapFS{}, Log: log, Version: "test"}
	srv := httptest.NewServer(s.Handler())
	t.Cleanup(srv.Close)

	req, err := http.NewRequest("POST", srv.URL+"/api/sessions", strings.NewReader(`{"mode":"exam","track":"cka"}`))
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Content-Type", "application/json")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", res.StatusCode)
	}
	var body map[string]string
	if err := json.NewDecoder(res.Body).Decode(&body); err != nil {
		t.Fatal(err)
	}
	if body["error"] != "internal server error" {
		t.Errorf("500 response leaked internal error: %q", body["error"])
	}
	if !strings.Contains(logs.String(), "has no questions for driver") {
		t.Errorf("expected real error in server logs, got: %s", logs.String())
	}
}
