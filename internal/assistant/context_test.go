package assistant

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/checker"
	"github.com/Mistral-valaise/kubedojo/internal/session"
)

func TestPromptContextSanitizesLegacyCheckResults(t *testing.T) {
	// A legacy session can contain unredacted diagnostics. Sanitize its copy
	// before JSON encoding (in particular, before PEM newlines are escaped).
	const canary = "training-canary-legacy"
	s := &Service{cfg: Config{Catalog: &catalog.Catalog{}, Render: func(text, _ string) string { return text }}}
	q := &catalog.Question{ID: "question", Title: "Exercise"}
	qs := &session.QState{Last: &checker.Result{Score: 1, Max: 1, Passed: true,
		Checks: []checker.CheckResult{{
			ID: "check", Passed: true, Points: 1,
			Observed: "-----BEGIN PRIVATE KEY-----\n" + canary + "\n-----END PRIVATE KEY-----",
			Stderr:   "password=" + canary,
		}},
	}}
	pc := s.promptContext(&session.Session{}, q, qs)
	if pc.Checks == nil || pc.Checks.Score != 1 || !pc.Checks.Passed || strings.Contains(pc.Checks.JSON, canary) {
		t.Fatal("prompt must preserve grade metadata and exclude legacy credentials")
	}
	var checks []checker.CheckResult
	if err := json.Unmarshal([]byte(pc.Checks.JSON), &checks); err != nil || len(checks) != 1 || !checks[0].Passed {
		t.Fatalf("invalid check context JSON: %v", err)
	}
	if !strings.Contains(qs.Last.Checks[0].Observed, canary) {
		t.Fatal("prompt rendering mutated the session")
	}
}
