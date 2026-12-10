package api

import (
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/assistant"
)

func TestEventStreamSendsToolEvent(t *testing.T) {
	rec := httptest.NewRecorder()
	stream := newEventStream(rec, time.Minute)
	if err := stream.send(assistant.Tool{Name: "kubectl_describe", Summary: "pod/web -n shop", Status: "running"}); err != nil {
		t.Fatal(err)
	}
	if err := stream.send(assistant.Tool{Name: "kubectl_describe", Summary: "pod/web -n shop", Status: "done"}); err != nil {
		t.Fatal(err)
	}
	stream.close()
	body := rec.Body.String()
	wantRunning := "event: tool\ndata: {\"name\":\"kubectl_describe\",\"status\":\"running\",\"summary\":\"pod/web -n shop\"}\n\n"
	wantDone := "event: tool\ndata: {\"name\":\"kubectl_describe\",\"status\":\"done\",\"summary\":\"pod/web -n shop\"}\n\n"
	if !strings.Contains(body, wantRunning) || !strings.Contains(body, wantDone) {
		t.Fatalf("unexpected SSE body:\n%s", body)
	}
}
