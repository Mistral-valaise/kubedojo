package assistant

import (
	"context"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/ai"
	"github.com/Mistral-valaise/kubedojo/internal/ai/settings"
	"github.com/Mistral-valaise/kubedojo/internal/session"
	"github.com/Mistral-valaise/kubedojo/internal/telemetry/teltest"
)

func TestPlanToolAllowlistAndGuards(t *testing.T) {
	t.Run("valid tools build quoted read-only commands", func(t *testing.T) {
		cases := []struct {
			name        string
			tc          ai.ToolCall
			hostOnly    bool
			wantSummary string
			wantContain []string
		}{
			{
				name:        "kubectl_get basic",
				tc:          ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods","namespace":"shop","name":"web-1","output":"wide"}`)},
				wantSummary: "pods/web-1 -n shop",
				wantContain: []string{"kubectl get 'pods' 'web-1' -n 'shop' -o 'wide' 2>&1"},
			},
			{
				name:        "kubectl_describe",
				tc:          ai.ToolCall{Name: toolKubectlDescribe, Arguments: json.RawMessage(`{"kind":"Pod","name":"web","namespace":"app"}`)},
				wantSummary: "pod/web -n app",
				wantContain: []string{"kubectl describe 'pod' 'web' -n 'app' 2>&1"},
			},
			{
				name:        "kubectl_logs clamps tail and passes previous",
				tc:          ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web","namespace":"shop","container":"nginx","tail_lines":999,"previous":true}`)},
				wantSummary: "pod/web -n shop -c nginx",
				wantContain: []string{"kubectl logs 'web' -n 'shop' -c 'nginx' --previous --tail=200 2>&1"},
			},
			{
				name:        "kubectl_logs defaults tail to 50",
				tc:          ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web"}`)},
				wantSummary: "pod/web",
				wantContain: []string{"kubectl logs 'web' --tail=50 2>&1"},
			},
			{
				name:        "kubectl_logs clamps negative tail to 1",
				tc:          ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web","tail_lines":0}`)},
				wantSummary: "pod/web",
				wantContain: []string{"kubectl logs 'web' --tail=1 2>&1"},
			},
			{
				name:        "read_file default max_lines 80",
				tc:          ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/opt/course/q/app.yaml"}`)},
				hostOnly:    true,
				wantSummary: "/opt/course/q/app.yaml",
				wantContain: []string{"'/opt/course/q/app.yaml'", "head -n 80"},
			},
			{
				name:        "read_file clamps max_lines to 200",
				tc:          ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/opt/course/q/app.yaml","max_lines":500}`)},
				wantSummary: "/opt/course/q/app.yaml",
				wantContain: []string{"head -n 200"},
			},
			{
				name:        "list_dir",
				tc:          ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/opt/course/q"}`)},
				hostOnly:    true,
				wantSummary: "/opt/course/q",
				wantContain: []string{"ls -la -- '/opt/course/q' 2>&1 | head -n 100"},
			},
			{
				name:        "list_dir root",
				tc:          ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/"}`)},
				wantSummary: "/",
				wantContain: []string{"ls -la -- '/' 2>&1 | head -n 100"},
			},
		}
		for _, tc := range cases {
			t.Run(tc.name, func(t *testing.T) {
				sum, script, err := planTool(tc.tc, tc.hostOnly)
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if sum != tc.wantSummary {
					t.Errorf("summary = %q, want %q", sum, tc.wantSummary)
				}
				for _, want := range tc.wantContain {
					if !strings.Contains(script, want) {
						t.Errorf("script = %q, want substring %q", script, want)
					}
				}
			})
		}
	})

	t.Run("denied tools and injection attempts are rejected", func(t *testing.T) {
		denied := []struct {
			name     string
			tc       ai.ToolCall
			hostOnly bool
		}{
			{"unknown tool", ai.ToolCall{Name: "bash", Arguments: json.RawMessage(`{"cmd":"id"}`)}, false},
			{"kubectl_get secret", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"secret"}`)}, false},
			{"kubectl_get secrets", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"SECRETS"}`)}, false},
			{"kubectl_get secrets.v1", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"secrets.v1"}`)}, false},
			{"kubectl_get bad output", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods","output":"jsonpath={.*}"}`)}, false},
			{"kubectl_get shell injection kind", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods; id"}`)}, false},
			{"kubectl_get shell injection name", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods","name":"web$(id)"}`)}, false},
			{"kubectl_get shell injection ns", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods","namespace":"default;rm -rf /"}`)}, false},
			{"kubectl_get on linux host", ai.ToolCall{Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods"}`)}, true},
			{"kubectl_describe secret", ai.ToolCall{Name: toolKubectlDescribe, Arguments: json.RawMessage(`{"kind":"secret","name":"db-pass"}`)}, false},
			{"kubectl_describe missing name", ai.ToolCall{Name: toolKubectlDescribe, Arguments: json.RawMessage(`{"kind":"pod"}`)}, false},
			{"kubectl_describe on linux host", ai.ToolCall{Name: toolKubectlDescribe, Arguments: json.RawMessage(`{"kind":"pod","name":"web"}`)}, true},
			{"kubectl_logs injection pod", ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web | cat /etc/shadow"}`)}, false},
			{"kubectl_logs injection container", ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web","container":"c;id"}`)}, false},
			{"kubectl_logs on linux host", ai.ToolCall{Name: toolKubectlLogs, Arguments: json.RawMessage(`{"pod":"web"}`)}, true},
			{"read_file relative path", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"etc/passwd"}`)}, false},
			{"read_file traversal", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/opt/course/../etc/passwd"}`)}, false},
			{"read_file double slash", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/etc//shadow"}`)}, false},
			{"read_file dot segment", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/etc/./shadow"}`)}, false},
			{"read_file /etc/shadow", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/etc/shadow"}`)}, false},
			{"read_file kubeconfig", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/root/.kube/config"}`)}, false},
			{"read_file pki key", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/etc/kubernetes/pki/ca.key"}`)}, false},
			{"read_file admin.conf", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/etc/kubernetes/admin.conf"}`)}, false},
			{"read_file proc environ", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/proc/1/environ"}`)}, false},
			{"read_file ssh key", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/root/.ssh/id_ed25519"}`)}, false},
			{"read_file secret name", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{"path":"/opt/course/my-secret.txt"}`)}, false},
			{"list_dir /proc", ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/proc"}`)}, false},
			{"list_dir /.kube", ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/root/.kube"}`)}, false},
			{"list_dir pki", ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/etc/kubernetes/pki"}`)}, false},
			{"list_dir traversal", ai.ToolCall{Name: toolListDir, Arguments: json.RawMessage(`{"path":"/opt/.."}`)}, false},
			{"malformed json", ai.ToolCall{Name: toolReadFile, Arguments: json.RawMessage(`{bad`)}, false},
		}
		for _, tc := range denied {
			t.Run(tc.name, func(t *testing.T) {
				if _, _, err := planTool(tc.tc, tc.hostOnly); err == nil {
					t.Errorf("expected error for %s, got nil", tc.name)
				}
			})
		}
	})
}

func TestToolsOfferedByEnvironment(t *testing.T) {
	f := newFixture(t, settings.Inputs{})
	ready := &session.QState{ID: "q", Status: "ready"}
	pending := &session.QState{ID: "q", Status: "pending"}

	if got := toolsFor(f.cat, f.question("k", "q"), ready, f.sandbox); len(got) != 5 {
		t.Errorf("cluster question got %d tools, want 5", len(got))
	}
	if got := toolsFor(f.cat, f.question("l", "q"), ready, f.sandbox); len(got) != 2 {
		t.Errorf("linux host question got %d tools, want 2", len(got))
	}
	if got := toolsFor(f.cat, f.question("z", "c1"), ready, f.sandbox); len(got) != 0 {
		t.Errorf("theory MCQ question got %d tools, want 0", len(got))
	}
	if got := toolsFor(f.cat, f.question("k", "q"), pending, f.sandbox); len(got) != 0 {
		t.Errorf("non-ready question got %d tools, want 0", len(got))
	}
}

func TestToolLoopExecutesRedactsAndTraces(t *testing.T) {
	f := newFixture(t, settings.Inputs{})
	rec := teltest.New()
	q := f.question("k", "q")
	v := practice("s1", "k")
	qs := &session.QState{ID: "q", Status: "ready"}

	// Sandbox returns output containing a sensitive Bearer token and large text.
	huge := "CrashLoopBackOff\nAuthorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig\n" + strings.Repeat("x", maxToolOutputBytes+1024)
	f.sandbox.answers = map[string]string{
		"kubectl describe 'pod' 'web' -n 'shop'": huge,
	}

	round := 0
	f.provider.Handler = func(ctx context.Context, req ai.Request, onDelta func(string) error) (ai.Result, error) {
		round++
		if round == 1 {
			if len(req.Tools) != 5 {
				t.Errorf("round 1: expected 5 tools, got %d", len(req.Tools))
			}
			return ai.Result{
				ID:           "r1",
				Model:        "fake-1",
				FinishReason: "tool_calls",
				Usage:        ai.Usage{InputTokens: 100, OutputTokens: 15},
				ToolCalls: []ai.ToolCall{
					{ID: "call_1", Name: toolKubectlDescribe, Arguments: json.RawMessage(`{"kind":"pod","name":"web","namespace":"shop"}`)},
					{ID: "call_2", Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"secret","name":"super-secret-db"}`)},
				},
			}, nil
		}
		// Round 2: verify redacted/clipped tool output and denied secret result.
		var sawDescribe, sawDenied bool
		for _, m := range req.Messages {
			if m.ToolResult == nil {
				continue
			}
			switch m.ToolResult.ToolCallID {
			case "call_1":
				sawDescribe = true
				if strings.Contains(m.ToolResult.Content, "eyJhbGciOiJIUzI1NiJ9") {
					t.Errorf("tool output was not redacted: %q", m.ToolResult.Content[:200])
				}
				if !strings.Contains(m.ToolResult.Content, "[redacted]") {
					t.Errorf("expected [redacted] in tool output")
				}
				if len(m.ToolResult.Content) > maxToolOutputBytes+32 {
					t.Errorf("tool output not clipped: len=%d", len(m.ToolResult.Content))
				}
			case "call_2":
				sawDenied = true
				if !m.ToolResult.IsError || !strings.Contains(m.ToolResult.Content, "Denied:") {
					t.Errorf("expected denied tool result for secret, got %+v", m.ToolResult)
				}
			}
		}
		if !sawDescribe || !sawDenied {
			t.Fatalf("missing tool results in round 2: describe=%v denied=%v", sawDescribe, sawDenied)
		}
		_ = onDelta("The web pod is in CrashLoopBackOff.")
		return ai.Result{
			ID:           "r2",
			Model:        "fake-1",
			FinishReason: "stop",
			Usage:        ai.Usage{InputTokens: 200, OutputTokens: 10},
		}, nil
	}

	ctx, end := request(rec)
	events, err := f.collect(ctx, v, q, qs, Input{Message: "Why is web failing?"})
	if err != nil {
		t.Fatal(err)
	}
	reqSpan := end()

	// Verify Tool SSE events: running -> done for describe, denied with safe summary for secret.
	var toolEvs []Tool
	var doneEv Done
	for _, ev := range events {
		switch e := ev.(type) {
		case Tool:
			toolEvs = append(toolEvs, e)
		case Done:
			doneEv = e
		}
	}
	if len(toolEvs) != 3 {
		t.Fatalf("got %d tool events (%+v), want 3", len(toolEvs), toolEvs)
	}
	if toolEvs[0] != (Tool{Name: toolKubectlDescribe, Summary: "pod/web -n shop", Status: ToolStatusRunning}) ||
		toolEvs[1] != (Tool{Name: toolKubectlDescribe, Summary: "pod/web -n shop", Status: ToolStatusDone}) ||
		toolEvs[2] != (Tool{Name: toolKubectlGet, Summary: "blocked", Status: ToolStatusDenied}) {
		t.Errorf("unexpected tool events: %+v", toolEvs)
	}
	if strings.Contains(toolEvs[2].Summary, "super-secret-db") {
		t.Errorf("denied tool summary leaked secret name: %q", toolEvs[2].Summary)
	}
	// Aggregated usage across both rounds.
	if doneEv.Usage.InputTokens != 300 || doneEv.Usage.OutputTokens != 25 {
		t.Errorf("aggregated usage = %+v, want input=300 output=25", doneEv.Usage)
	}

	// Verify OTel execute_tool spans exist with GenAI attributes.
	spans := teltest.InTrace(rec.Ended(), reqSpan.SpanContext().TraceID())
	descSpan := only(t, spans, "execute_tool kubectl_describe")
	da := teltest.Attrs(descSpan)
	if da["gen_ai.operation.name"].AsString() != "execute_tool" ||
		da["gen_ai.tool.name"].AsString() != toolKubectlDescribe ||
		da["gen_ai.tool.type"].AsString() != "function" ||
		da["gen_ai.tool.call.id"].AsString() != "call_1" ||
		da["kubedojo.assistant.tool.status"].AsString() != ToolStatusDone {
		t.Errorf("unexpected execute_tool span attrs: %v", da)
	}
	deniedSpan := only(t, spans, "execute_tool kubectl_get")
	if teltest.Attrs(deniedSpan)["kubedojo.assistant.tool.status"].AsString() != ToolStatusDenied {
		t.Errorf("denied span status = %q", teltest.Attrs(deniedSpan)["kubedojo.assistant.tool.status"].AsString())
	}
}

func TestToolBudgetEnforcesMaxFourCallsPerTurn(t *testing.T) {
	f := newFixture(t, settings.Inputs{})
	q := f.question("k", "q")
	v := practice("s1", "k")
	qs := &session.QState{ID: "q", Status: "ready"}
	f.sandbox.answers = map[string]string{"kubectl get": "NAME\nweb"}

	rounds := 0
	f.provider.Handler = func(ctx context.Context, req ai.Request, onDelta func(string) error) (ai.Result, error) {
		rounds++
		if rounds == 1 {
			// Request 6 calls in one turn; only 4 may execute.
			var calls []ai.ToolCall
			for i := range 6 {
				calls = append(calls, ai.ToolCall{
					ID:        "c" + string(rune('1'+i)),
					Name:      toolKubectlGet,
					Arguments: json.RawMessage(`{"kind":"pods"}`),
				})
			}
			return ai.Result{ID: "r1", FinishReason: "tool_calls", ToolCalls: calls}, nil
		}
		if len(req.Tools) != 0 {
			t.Errorf("round 2: tools should be stripped once budget is exhausted, got %d", len(req.Tools))
		}
		_ = onDelta("Done checking.")
		return ai.Result{ID: "r2", FinishReason: "stop"}, nil
	}

	events, err := f.collect(context.Background(), v, q, qs, Input{Message: "check pods"})
	if err != nil {
		t.Fatal(err)
	}
	doneCount, deniedCount := 0, 0
	for _, ev := range events {
		if te, ok := ev.(Tool); ok {
			switch te.Status {
			case ToolStatusDone:
				doneCount++
			case ToolStatusDenied:
				deniedCount++
			}
		}
	}
	if doneCount != maxToolCallsPerTurn || deniedCount != 2 {
		t.Errorf("done=%d denied=%d, want done=%d denied=2", doneCount, deniedCount, maxToolCallsPerTurn)
	}
}

func TestToolExecTimeout(t *testing.T) {
	f := newFixture(t, settings.Inputs{})
	f.svc.toolTimeout = 20 * time.Millisecond
	f.sandbox.delay = 100 * time.Millisecond
	q := f.question("k", "q")
	v := practice("s1", "k")
	qs := &session.QState{ID: "q", Status: "ready"}

	round := 0
	f.provider.Handler = func(ctx context.Context, req ai.Request, onDelta func(string) error) (ai.Result, error) {
		round++
		if round == 1 {
			return ai.Result{
				ID: "r1", FinishReason: "tool_calls",
				ToolCalls: []ai.ToolCall{{ID: "c1", Name: toolKubectlGet, Arguments: json.RawMessage(`{"kind":"pods"}`)}},
			}, nil
		}
		last := req.Messages[len(req.Messages)-1]
		if last.ToolResult == nil || !last.ToolResult.IsError || !strings.Contains(last.ToolResult.Content, "timed out") {
			t.Errorf("expected timeout tool result, got %+v", last.ToolResult)
		}
		_ = onDelta("The command timed out.")
		return ai.Result{ID: "r2", FinishReason: "stop"}, nil
	}

	if _, err := f.collect(context.Background(), v, q, qs, Input{Message: "check"}); err != nil {
		t.Fatal(err)
	}
}

func TestAssistantStillBlockedDuringExamWithTools(t *testing.T) {
	f := newFixture(t, settings.Inputs{})
	exam := &session.Session{ID: "e1", Mode: session.ModeExam, Track: "k", Status: session.StatusRunning}
	_, err := f.collect(context.Background(), exam, f.question("k", "q"), &session.QState{ID: "q", Status: "ready"}, Input{Message: "inspect pod"})
	if err == nil {
		t.Fatal("expected exam refusal")
	}
	if len(f.sandbox.scripts()) != 0 {
		t.Errorf("sandbox should not be called during exam: %+v", f.sandbox.scripts())
	}
}
