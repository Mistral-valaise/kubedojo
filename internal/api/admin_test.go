package api_test

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/ai"
	"github.com/Mistral-valaise/kubedojo/internal/ai/aitest"
	"github.com/Mistral-valaise/kubedojo/internal/ai/netguard"
	"github.com/Mistral-valaise/kubedojo/internal/ai/providers"
	"github.com/Mistral-valaise/kubedojo/internal/ai/settings"
	"github.com/Mistral-valaise/kubedojo/internal/api"
	"github.com/Mistral-valaise/kubedojo/internal/assistant"
	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/sandbox/sandboxtest"
	"github.com/Mistral-valaise/kubedojo/internal/session"
	"github.com/Mistral-valaise/kubedojo/internal/store"
)

type adminHarness struct {
	t      *testing.T
	url    string
	dir    string
	store  *store.Store
	mgr    *session.Manager
	fakeAt string
}

func newAdminHarness(t *testing.T, adminUsers []string, groupHeader, adminGroup string) *adminHarness {
	t.Helper()
	dir := t.TempDir()
	fake := &aitest.Fake{}
	upstream := httptest.NewServer(fake)
	t.Cleanup(upstream.Close)
	fakeAt := upstream.URL + "/v1"

	f := func(s string) *fstest.MapFile { return &fstest.MapFile{Data: []byte(s)} }
	head := "exam: {durationMinutes: 10, passPercent: 50, questions: 1}\ndomains: [{id: a, title: A, weight: 100}]\n"
	cat, err := catalog.Load(fstest.MapFS{
		"quiz/track.yaml":        f("title: Quiz\nshort: QZ\nkind: theory\ndocs: [{title: C, url: \"https://example.org/c\"}]\n" + head),
		"quiz/lessons/a.md":      f("# A"),
		"quiz/questions/a1.yaml": f(quizQuestion("a")),
		"k/track.yaml":           f("title: K\nkubernetesVersion: v1.37\n" + head + "environments: {base: {workers: 1}}\n"),
		"k/lessons/a.md":         f("# A"),
		"k/questions/q1/question.yaml": f("title: T\ndomain: a\ntask: t\nhints: [h]\nchecks:\n" +
			"  - {id: c, title: C, type: exec, run: \"true\", explain: e}\n"),
		"k/questions/q1/setup.sh":    f("true"),
		"k/questions/q1/solution.sh": f("true"),
		"k/questions/q1/solution.md": f("true"),
	})
	if err != nil {
		t.Fatal(err)
	}
	st, err := store.Open(filepath.Join(dir, "kubedojo.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { st.Close() })
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	mgr, err := session.NewManager(session.Config{
		Catalog: cat, Store: st, Driver: &sandboxtest.Driver{}, Logger: log, MaxSessions: 5,
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mgr.Close)

	factory := providers.Factory{Guard: netguard.Policy{}}
	hasAdmins := len(adminUsers) > 0 || (groupHeader != "" && adminGroup != "")
	resolver := settings.New(settings.Inputs{
		Hosted:        true,
		AdminWritable: hasAdmins,
		Dir:           dir,
		CheckURL:      factory.CheckURL,
	})
	holder := ai.NewHolder(factory.Build)
	_ = holder.Apply(resolver.Effective())
	svc := assistant.New(assistant.Config{
		Holder: holder, Settings: resolver, Factory: factory, Store: st, Sessions: mgr, Catalog: cat, Log: log,
	})

	srv := &api.Server{
		Catalog:          cat,
		Sessions:         mgr,
		Store:            st,
		UI:               fstest.MapFS{},
		Log:              log,
		Version:          "test",
		Assistant:        svc,
		UserHeader:       "X-Auth-Request-User",
		Hosted:           true,
		AdminUsers:       adminUsers,
		AdminGroupHeader: groupHeader,
		AdminGroup:       adminGroup,
	}
	httpSrv := httptest.NewServer(srv.Handler())
	t.Cleanup(httpSrv.Close)

	return &adminHarness{t: t, url: httpSrv.URL, dir: dir, store: st, mgr: mgr, fakeAt: fakeAt}
}

func (h *adminHarness) req(method, path, body string, headers map[string]string) (*http.Response, string) {
	h.t.Helper()
	var r io.Reader
	if body != "" {
		r = strings.NewReader(body)
	}
	req, err := http.NewRequest(method, h.url+path, r)
	if err != nil {
		h.t.Fatal(err)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		h.t.Fatal(err)
	}
	raw, _ := io.ReadAll(res.Body)
	res.Body.Close()
	return res, string(raw)
}

func TestHostedAdminAuthorizationAndSettings(t *testing.T) {
	h := newAdminHarness(t, []string{"alice"}, "X-Auth-Request-Groups", "kubedojo-admins")

	bob := map[string]string{"X-Auth-Request-User": "bob"}
	alice := map[string]string{"X-Auth-Request-User": "alice"}
	groupAdmin := map[string]string{"X-Auth-Request-User": "carol", "X-Auth-Request-Groups": "devs, kubedojo-admins ops"}
	groupFake := map[string]string{"X-Auth-Request-User": "dave", "X-Auth-Request-Groups": "kubedojo-admins-extra"}

	// 1. Non-admin (bob) and substring-match group (dave) are strictly forbidden.
	for name, hdr := range map[string]map[string]string{"bob": bob, "dave": groupFake} {
		t.Run("non-admin "+name+" rejected", func(t *testing.T) {
			res, raw := h.req("GET", "/api/config", "", hdr)
			if res.StatusCode != 200 {
				t.Fatalf("config status = %d", res.StatusCode)
			}
			var cfg map[string]any
			_ = json.Unmarshal([]byte(raw), &cfg)
			if cfg["hosted"] != true || cfg["isAdmin"] != false {
				t.Errorf("config = %v", cfg)
			}
			if cfg["assistant"].(map[string]any)["writable"] != false {
				t.Errorf("non-admin assistant.writable should be false: %v", cfg["assistant"])
			}

			res, raw = h.req("GET", "/api/settings", "", hdr)
			if res.StatusCode != 200 {
				t.Fatalf("settings status = %d", res.StatusCode)
			}
			var sv map[string]any
			_ = json.Unmarshal([]byte(raw), &sv)
			if sv["writable"] != false || sv["hosted"] != true {
				t.Errorf("non-admin settings view = %v", sv)
			}

			for _, ep := range []struct{ m, p, b string }{
				{"PUT", "/api/settings", `{"assistant":{"enabled":true}}`},
				{"POST", "/api/settings/test", `{}`},
				{"GET", "/api/admin/sessions", ""},
				{"DELETE", "/api/admin/sessions/does-not-exist", ""},
				{"GET", "/api/admin/ratings", ""},
			} {
				res, _ := h.req(ep.m, ep.p, ep.b, hdr)
				if res.StatusCode != http.StatusForbidden {
					t.Errorf("%s %s as %s: status=%d, want 403", ep.m, ep.p, name, res.StatusCode)
				}
			}
		})
	}

	// 2. Admin user (alice) and group admin (carol) get isAdmin=true and writable settings.
	for name, hdr := range map[string]map[string]string{"alice": alice, "carol-group": groupAdmin} {
		res, raw := h.req("GET", "/api/config", "", hdr)
		if res.StatusCode != 200 {
			t.Fatalf("config as %s: %d", name, res.StatusCode)
		}
		var cfg map[string]any
		_ = json.Unmarshal([]byte(raw), &cfg)
		if cfg["hosted"] != true || cfg["isAdmin"] != true || cfg["assistant"].(map[string]any)["writable"] != true {
			t.Errorf("admin config (%s) = %v", name, cfg)
		}
	}

	// 3. Hosted admin updates assistant settings with an API key; key stays strictly write-only (no last4!).
	patch := `{"assistant":{"enabled":true,"provider":"openai","model":"fake-admin","baseURL":"` + h.fakeAt + `","apiKey":"` + secretKey + `"}}`
	res, raw := h.req("PUT", "/api/settings", patch, alice)
	if res.StatusCode != 200 {
		t.Fatalf("admin PUT /api/settings: status=%d body=%s", res.StatusCode, raw)
	}
	if strings.Contains(raw, secretKey) || strings.Contains(raw, secretKey[len(secretKey)-4:]) {
		t.Fatalf("API key or its last4 leaked in PUT response: %s", raw)
	}
	var updated map[string]any
	_ = json.Unmarshal([]byte(raw), &updated)
	as := updated["assistant"].(map[string]any)
	ak := as["apiKey"].(map[string]any)
	if updated["writable"] != true || updated["hosted"] != true || as["configured"] != true || ak["set"] != true || ak["last4"] != nil {
		t.Errorf("unexpected updated settings view: %v", updated)
	}
	// Persisted to settings.json in data dir.
	if _, err := os.Stat(filepath.Join(h.dir, settings.FileName)); err != nil {
		t.Errorf("settings.json was not written: %v", err)
	}

	// 4. Group admin (carol) can run POST /api/settings/test.
	res, raw = h.req("POST", "/api/settings/test", `{}`, groupAdmin)
	if res.StatusCode != 200 {
		t.Fatalf("admin POST /api/settings/test: status=%d body=%s", res.StatusCode, raw)
	}
	var testRes map[string]any
	_ = json.Unmarshal([]byte(raw), &testRes)
	if testRes["ok"] != true {
		t.Errorf("settings test failed: %v", testRes)
	}
}

func TestHostedAdminSessionsAndRatings(t *testing.T) {
	h := newAdminHarness(t, []string{"alice"}, "", "")
	alice := map[string]string{"X-Auth-Request-User": "alice"}
	bob := map[string]string{"X-Auth-Request-User": "bob"}

	// Create sessions owned by bob and alice.
	res, raw := h.req("POST", "/api/sessions", `{"mode":"practice","track":"quiz"}`, bob)
	if res.StatusCode != 201 {
		t.Fatalf("create bob session: %d %s", res.StatusCode, raw)
	}
	var bobSes map[string]any
	_ = json.Unmarshal([]byte(raw), &bobSes)
	bobID := bobSes["id"].(string)

	res, raw = h.req("POST", "/api/sessions", `{"mode":"practice","track":"quiz"}`, alice)
	if res.StatusCode != 201 {
		t.Fatalf("create alice session: %d %s", res.StatusCode, raw)
	}

	// Admin lists all active sessions across owners, without secrets.
	res, raw = h.req("GET", "/api/admin/sessions", "", alice)
	if res.StatusCode != 200 {
		t.Fatalf("GET /api/admin/sessions: %d %s", res.StatusCode, raw)
	}
	if strings.Contains(raw, "keys") || strings.Contains(raw, "PRIVATE KEY") {
		t.Fatalf("admin sessions response must not include keys: %s", raw)
	}
	var listBody struct {
		Sessions []struct {
			ID          string `json:"id"`
			Owner       string `json:"owner"`
			Track       string `json:"track"`
			Mode        string `json:"mode"`
			Status      string `json:"status"`
			IdleSeconds int64  `json:"idleSeconds"`
		} `json:"sessions"`
	}
	if err := json.Unmarshal([]byte(raw), &listBody); err != nil {
		t.Fatal(err)
	}
	if len(listBody.Sessions) != 2 {
		t.Fatalf("got %d active sessions, want 2: %s", len(listBody.Sessions), raw)
	}

	// Admin terminates bob's session.
	res, raw = h.req("DELETE", "/api/admin/sessions/"+bobID, "", alice)
	if res.StatusCode != http.StatusAccepted {
		t.Fatalf("DELETE /api/admin/sessions/%s: %d %s", bobID, res.StatusCode, raw)
	}
	// Wait briefly for DestroyLater goroutine to mark session destroyed.
	deadline := time.Now().Add(2 * time.Second)
	for time.Now().Before(deadline) {
		v, err := h.mgr.View(bobID)
		if err == nil && v.Status == session.StatusDestroyed {
			break
		}
		time.Sleep(10 * time.Millisecond)
	}
	res, raw = h.req("GET", "/api/admin/sessions", "", alice)
	if res.StatusCode != http.StatusOK {
		t.Fatalf("GET /api/admin/sessions after delete: %d %s", res.StatusCode, raw)
	}
	_ = json.Unmarshal([]byte(raw), &listBody)
	if len(listBody.Sessions) != 1 || listBody.Sessions[0].Owner != "alice" {
		t.Fatalf("expected only alice's session remaining, got: %+v", listBody.Sessions)
	}

	// Unknown session returns 404.
	res, _ = h.req("DELETE", "/api/admin/sessions/missing-id", "", alice)
	if res.StatusCode != 404 {
		t.Errorf("DELETE missing session status = %d, want 404", res.StatusCode)
	}

	// Ratings overview matches kubedojo ratings (worst average first, optional track filter).
	now := time.Now().UTC()
	_ = h.store.AddRating(store.Rating{Track: "quiz", QuestionID: "a1", Owner: "bob", Stars: 2, Comment: "Tricky wording", At: now})
	_ = h.store.AddRating(store.Rating{Track: "quiz", QuestionID: "a1", Owner: "carol", Stars: 4, Comment: "Good question", At: now})
	_ = h.store.AddRating(store.Rating{Track: "k", QuestionID: "q1", Owner: "bob", Stars: 1, Comment: "Flaky check", At: now})

	res, raw = h.req("GET", "/api/admin/ratings", "", alice)
	if res.StatusCode != 200 {
		t.Fatalf("GET /api/admin/ratings: %d %s", res.StatusCode, raw)
	}
	if strings.Contains(raw, `"bob"`) || strings.Contains(raw, `"carol"`) {
		t.Errorf("admin ratings should not expose learner owner IDs: %s", raw)
	}
	var ratingsBody struct {
		Total   int `json:"total"`
		Ratings []struct {
			Track      string  `json:"track"`
			QuestionID string  `json:"questionId"`
			Average    float64 `json:"average"`
			Count      int     `json:"count"`
			Comments   []struct {
				Stars   int    `json:"stars"`
				Comment string `json:"comment"`
			} `json:"comments"`
		} `json:"ratings"`
	}
	if err := json.Unmarshal([]byte(raw), &ratingsBody); err != nil {
		t.Fatal(err)
	}
	if ratingsBody.Total != 3 || len(ratingsBody.Ratings) != 2 {
		t.Fatalf("unexpected ratings body: %+v", ratingsBody)
	}
	// Worst average first: k/q1 (1.0) before quiz/a1 (3.0).
	if ratingsBody.Ratings[0].Track != "k" || ratingsBody.Ratings[0].Average != 1.0 ||
		ratingsBody.Ratings[1].Track != "quiz" || ratingsBody.Ratings[1].Average != 3.0 || len(ratingsBody.Ratings[1].Comments) != 2 {
		t.Errorf("unexpected ratings ordering/aggregation: %+v", ratingsBody.Ratings)
	}

	// Track filter.
	res, raw = h.req("GET", "/api/admin/ratings?track=quiz", "", alice)
	if res.StatusCode != 200 {
		t.Fatalf("GET /api/admin/ratings?track=quiz: %d %s", res.StatusCode, raw)
	}
	_ = json.Unmarshal([]byte(raw), &ratingsBody)
	if ratingsBody.Total != 2 || len(ratingsBody.Ratings) != 1 || ratingsBody.Ratings[0].Track != "quiz" {
		t.Errorf("unexpected filtered ratings: %+v", ratingsBody)
	}
}
