package session_test

import (
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/checker"
	"github.com/Mistral-valaise/kubedojo/internal/session"
)

func TestRestoredSessionRedactsLegacyDiagnostics(t *testing.T) {
	z := newQuiz(t, 3)
	const canary = "training-canary-persisted"
	now := time.Now().UTC()
	legacy := &session.Session{
		ID: "legacy", Track: "lab", Mode: session.ModePractice, Status: session.StatusReady,
		CreatedAt: now, TouchedAt: now,
		Questions: []*session.QState{{
			ID: "t", Status: "ready",
			Last: &checker.Result{Score: 1, Max: 1, Passed: true,
				Checks: []checker.CheckResult{{
					ID: "c", Points: 1, Passed: true, Observed: "token=" + canary,
					Stderr: "password=" + canary,
				}},
			},
		}},
	}
	if err := z.st.SaveSession(legacy.ID, legacy.Mode, legacy.Track, legacy.Status, now, legacy); err != nil {
		t.Fatal(err)
	}
	next := z.manager(t, 3)
	got, err := next.View(legacy.ID)
	if err != nil {
		t.Fatal(err)
	}
	data, err := json.Marshal(got)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), canary) || !got.Questions[0].Last.Passed || got.Questions[0].Last.Score != 1 {
		t.Fatal("restored session must expose sanitized diagnostics and preserve its grade")
	}
}
