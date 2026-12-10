package assistant

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"path"
	"strconv"
	"strings"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/ai"
	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/checker"
	"github.com/Mistral-valaise/kubedojo/internal/session"
	"github.com/Mistral-valaise/kubedojo/internal/span"
)

// Guardrails for read-only diagnostic tools requested by the model.
const (
	// maxToolCallsPerTurn is the hard upper bound on tool calls in one answer.
	maxToolCallsPerTurn = 4
	// toolExecTimeout is the maximum time one tool call may run in the sandbox.
	toolExecTimeout = 5 * time.Second
	// maxToolOutputBytes is the maximum output returned to the model per tool call.
	maxToolOutputBytes = 8192

	defaultLogTailLines = 50
	defaultReadMaxLines = 80
	maxLinesLimit       = 200
)

// Status values emitted on SSE tool events.
const (
	ToolStatusRunning = "running"
	ToolStatusDone    = "done"
	ToolStatusDenied  = "denied"
)

// Tool names in the strict read-only allowlist.
const (
	toolKubectlGet      = "kubectl_get"
	toolKubectlDescribe = "kubectl_describe"
	toolKubectlLogs     = "kubectl_logs"
	toolReadFile        = "read_file"
	toolListDir         = "list_dir"
)

var (
	clusterTools = []ai.ToolDef{
		{
			Name:        toolKubectlGet,
			Description: "List or inspect Kubernetes resources (read-only). Secrets are blocked.",
			Parameters: json.RawMessage(`{
				"type": "object",
				"properties": {
					"kind": {"type": "string", "description": "Kubernetes resource kind (e.g. pods, deployments, services, events, configmaps, nodes)."},
					"namespace": {"type": "string", "description": "Optional Kubernetes namespace."},
					"name": {"type": "string", "description": "Optional specific resource name."},
					"output": {"type": "string", "enum": ["wide", "yaml", "json", "name"], "description": "Optional output format."}
				},
				"required": ["kind"]
			}`),
		},
		{
			Name:        toolKubectlDescribe,
			Description: "Describe one Kubernetes resource in detail (read-only). Secrets are blocked.",
			Parameters: json.RawMessage(`{
				"type": "object",
				"properties": {
					"kind": {"type": "string", "description": "Kubernetes resource kind (e.g. pod, deployment, service, ingress)."},
					"name": {"type": "string", "description": "Resource name."},
					"namespace": {"type": "string", "description": "Optional Kubernetes namespace."}
				},
				"required": ["kind", "name"]
			}`),
		},
		{
			Name:        toolKubectlLogs,
			Description: "Read recent logs from a Kubernetes pod container (read-only).",
			Parameters: json.RawMessage(`{
				"type": "object",
				"properties": {
					"pod": {"type": "string", "description": "Pod name."},
					"namespace": {"type": "string", "description": "Optional Kubernetes namespace."},
					"container": {"type": "string", "description": "Optional container name."},
					"tail_lines": {"type": "integer", "minimum": 1, "maximum": 200, "description": "Number of trailing log lines (1-200, default 50)."},
					"previous": {"type": "boolean", "description": "Read logs from the previous terminated container instance."}
				},
				"required": ["pod"]
			}`),
		},
		toolDefReadFile,
		toolDefListDir,
	}

	hostTools = []ai.ToolDef{
		toolDefReadFile,
		toolDefListDir,
	}

	toolDefReadFile = ai.ToolDef{
		Name:        toolReadFile,
		Description: "Read lines from a regular file in the sandbox (read-only). Sensitive credential paths are blocked.",
		Parameters: json.RawMessage(`{
			"type": "object",
			"properties": {
				"path": {"type": "string", "description": "Absolute path to a regular file in the sandbox."},
				"max_lines": {"type": "integer", "minimum": 1, "maximum": 200, "description": "Maximum number of lines to read (1-200, default 80)."}
			},
			"required": ["path"]
		}`),
	}

	toolDefListDir = ai.ToolDef{
		Name:        toolListDir,
		Description: "List entries in a directory in the sandbox (read-only). Sensitive credential paths are blocked.",
		Parameters: json.RawMessage(`{
			"type": "object",
			"properties": {
				"path": {"type": "string", "description": "Absolute path to a directory in the sandbox."}
			},
			"required": ["path"]
		}`),
	}
)

// toolsFor returns the read-only tools allowed for the question, or nil when
// the question has no ready sandbox (for example, theory-only MCQ questions).
func toolsFor(cat *catalog.Catalog, q *catalog.Question, qs *session.QState, sessions Sessions) []ai.ToolDef {
	if sessions == nil || q == nil || q.Type == catalog.TypeChoice || qs == nil || qs.Status != "ready" {
		return nil
	}
	if onHost(cat, q) {
		return hostTools
	}
	return clusterTools
}

func clampLines(v *int, def int) int {
	if v == nil {
		return def
	}
	n := *v
	if n < 1 {
		return 1
	}
	if n > maxLinesLimit {
		return maxLinesLimit
	}
	return n
}

func validateToolPath(raw string, allowRoot bool) (string, error) {
	p := strings.TrimSpace(raw)
	if p == "" {
		return "", errors.New("path is required")
	}
	if !strings.HasPrefix(p, "/") {
		return "", errors.New("path must be absolute")
	}
	if strings.Contains(p, "..") || strings.Contains(p, "//") || strings.Contains(p, "/./") || strings.HasSuffix(p, "/.") {
		return "", errors.New("path traversal is not allowed")
	}
	if !(allowRoot && p == "/") && !pathRe.MatchString(p) {
		return "", errors.New("path contains unsupported characters")
	}
	clean := path.Clean(p)
	if deniedPath(p) || deniedPath(clean) {
		return "", errors.New("access to credential or system secret paths is not allowed")
	}
	return p, nil
}

// planTool validates one model-requested tool call against the strict allowlist
// and returns a safe display summary (never echoing untrusted or secret inputs)
// and a POSIX shell script built purely from validated, shQuoted parameters.
func planTool(tc ai.ToolCall, hostOnly bool) (summary, script string, err error) {
	rawArgs := tc.Arguments
	if len(rawArgs) == 0 {
		rawArgs = json.RawMessage("{}")
	}
	switch tc.Name {
	case toolKubectlGet:
		if hostOnly {
			return "", "", errors.New("kubectl tools are not available on a plain Linux host")
		}
		var args struct {
			Kind      string `json:"kind"`
			Namespace string `json:"namespace"`
			Name      string `json:"name"`
			Output    string `json:"output"`
		}
		if err := json.Unmarshal(rawArgs, &args); err != nil {
			return "", "", errors.New("invalid tool arguments")
		}
		kind := strings.ToLower(strings.TrimSpace(args.Kind))
		if !kindRe.MatchString(kind) {
			return "", "", errors.New("invalid resource kind")
		}
		if secretKind(kind) {
			return "", "", errors.New("reading secrets is not allowed")
		}
		name := strings.TrimSpace(args.Name)
		if name != "" && !nameRe.MatchString(name) {
			return "", "", errors.New("invalid resource name")
		}
		ns := strings.TrimSpace(args.Namespace)
		if ns != "" && !namespaceRe.MatchString(ns) {
			return "", "", errors.New("invalid namespace")
		}
		out := strings.TrimSpace(args.Output)
		switch out {
		case "", "wide", "yaml", "json", "name":
		default:
			return "", "", errors.New("invalid output format (allowed: wide, yaml, json, name)")
		}
		var cmd strings.Builder
		cmd.WriteString("kubectl get ")
		cmd.WriteString(shQuote(kind))
		sum := kind
		if name != "" {
			cmd.WriteString(" ")
			cmd.WriteString(shQuote(name))
			sum += "/" + name
		}
		if ns != "" {
			cmd.WriteString(" -n ")
			cmd.WriteString(shQuote(ns))
			sum += " -n " + ns
		}
		if out != "" {
			cmd.WriteString(" -o ")
			cmd.WriteString(shQuote(out))
		}
		cmd.WriteString(" 2>&1")
		return sum, cmd.String(), nil

	case toolKubectlDescribe:
		if hostOnly {
			return "", "", errors.New("kubectl tools are not available on a plain Linux host")
		}
		var args struct {
			Kind      string `json:"kind"`
			Name      string `json:"name"`
			Namespace string `json:"namespace"`
		}
		if err := json.Unmarshal(rawArgs, &args); err != nil {
			return "", "", errors.New("invalid tool arguments")
		}
		kind := strings.ToLower(strings.TrimSpace(args.Kind))
		if !kindRe.MatchString(kind) {
			return "", "", errors.New("invalid resource kind")
		}
		if secretKind(kind) {
			return "", "", errors.New("describing secrets is not allowed")
		}
		name := strings.TrimSpace(args.Name)
		if !nameRe.MatchString(name) {
			return "", "", errors.New("invalid resource name")
		}
		ns := strings.TrimSpace(args.Namespace)
		if ns != "" && !namespaceRe.MatchString(ns) {
			return "", "", errors.New("invalid namespace")
		}
		var cmd strings.Builder
		cmd.WriteString("kubectl describe ")
		cmd.WriteString(shQuote(kind))
		cmd.WriteString(" ")
		cmd.WriteString(shQuote(name))
		sum := kind + "/" + name
		if ns != "" {
			cmd.WriteString(" -n ")
			cmd.WriteString(shQuote(ns))
			sum += " -n " + ns
		}
		cmd.WriteString(" 2>&1")
		return sum, cmd.String(), nil

	case toolKubectlLogs:
		if hostOnly {
			return "", "", errors.New("kubectl tools are not available on a plain Linux host")
		}
		var args struct {
			Pod       string `json:"pod"`
			Namespace string `json:"namespace"`
			Container string `json:"container"`
			TailLines *int   `json:"tail_lines"`
			Previous  bool   `json:"previous"`
		}
		if err := json.Unmarshal(rawArgs, &args); err != nil {
			return "", "", errors.New("invalid tool arguments")
		}
		pod := strings.TrimSpace(args.Pod)
		if !nameRe.MatchString(pod) {
			return "", "", errors.New("invalid pod name")
		}
		ns := strings.TrimSpace(args.Namespace)
		if ns != "" && !namespaceRe.MatchString(ns) {
			return "", "", errors.New("invalid namespace")
		}
		container := strings.TrimSpace(args.Container)
		if container != "" && !namespaceRe.MatchString(container) {
			return "", "", errors.New("invalid container name")
		}
		tail := clampLines(args.TailLines, defaultLogTailLines)
		var cmd strings.Builder
		cmd.WriteString("kubectl logs ")
		cmd.WriteString(shQuote(pod))
		sum := "pod/" + pod
		if ns != "" {
			cmd.WriteString(" -n ")
			cmd.WriteString(shQuote(ns))
			sum += " -n " + ns
		}
		if container != "" {
			cmd.WriteString(" -c ")
			cmd.WriteString(shQuote(container))
			sum += " -c " + container
		}
		if args.Previous {
			cmd.WriteString(" --previous")
		}
		cmd.WriteString(" --tail=")
		cmd.WriteString(strconv.Itoa(tail))
		cmd.WriteString(" 2>&1")
		return sum, cmd.String(), nil

	case toolReadFile:
		var args struct {
			Path     string `json:"path"`
			MaxLines *int   `json:"max_lines"`
		}
		if err := json.Unmarshal(rawArgs, &args); err != nil {
			return "", "", errors.New("invalid tool arguments")
		}
		p, err := validateToolPath(args.Path, false)
		if err != nil {
			return "", "", err
		}
		maxLines := clampLines(args.MaxLines, defaultReadMaxLines)
		q := shQuote(p)
		script = fmt.Sprintf("if [ -f %s ]; then head -c %d -- %s 2>&1 | head -n %d; else echo 'not a regular file' >&2; exit 1; fi",
			q, maxToolOutputBytes*2, q, maxLines)
		return p, script, nil

	case toolListDir:
		var args struct {
			Path string `json:"path"`
		}
		if err := json.Unmarshal(rawArgs, &args); err != nil {
			return "", "", errors.New("invalid tool arguments")
		}
		p, err := validateToolPath(args.Path, true)
		if err != nil {
			return "", "", err
		}
		q := shQuote(p)
		script = fmt.Sprintf("ls -la -- %s 2>&1 | head -n 100", q)
		return p, script, nil

	default:
		return "", "", errors.New("unknown tool")
	}
}

func (t *Turn) toolTimeout() time.Duration {
	if t.s.toolTimeout > 0 {
		return t.s.toolTimeout
	}
	return toolExecTimeout
}

// runTool validates and executes one read-only tool call in the sandbox.
// It emits SSE Tool events and wraps execution in an OTel GenAI execute_tool span.
func (t *Turn) runTool(ctx context.Context, tc ai.ToolCall, hostOnly bool, send func(Event)) ai.ToolResult {
	spanName := "execute_tool " + tc.Name
	toolCtx, sp := span.Start(ctx, spanName, t.attrs(
		span.String("gen_ai.operation.name", "execute_tool"),
		span.String("gen_ai.tool.name", tc.Name),
		span.String("gen_ai.tool.type", "function"),
		span.String("gen_ai.tool.call.id", tc.ID),
	)...)

	if t.s.cfg.Sessions == nil || t.q.Type == catalog.TypeChoice || t.qs.Status != "ready" {
		sp.Set(span.String("kubedojo.assistant.tool.status", ToolStatusDenied))
		sp.End(nil)
		send(Tool{Name: tc.Name, Summary: "unavailable", Status: ToolStatusDenied})
		return ai.ToolResult{
			ToolCallID: tc.ID,
			Name:       tc.Name,
			Content:    "Denied: no active sandbox is available for this question.",
			IsError:    true,
		}
	}

	summary, script, err := planTool(tc, hostOnly)
	if err != nil {
		sp.Set(span.String("kubedojo.assistant.tool.status", ToolStatusDenied))
		sp.End(nil)
		// Never echo untrusted/secret arguments back in the SSE summary.
		send(Tool{Name: tc.Name, Summary: "blocked", Status: ToolStatusDenied})
		return ai.ToolResult{
			ToolCallID: tc.ID,
			Name:       tc.Name,
			Content:    "Denied: " + err.Error(),
			IsError:    true,
		}
	}

	send(Tool{Name: tc.Name, Summary: summary, Status: ToolStatusRunning})

	execCtx, cancel := context.WithTimeout(toolCtx, t.toolTimeout())
	res, execErr := t.s.cfg.Sessions.Exec(session.WithExecPurpose(execCtx, session.ExecTool), t.v.ID, t.q.ID, "", script)
	cancel()

	if execErr != nil {
		sp.Set(span.String("kubedojo.assistant.tool.status", "error"))
		sp.End(execErr)
		send(Tool{Name: tc.Name, Summary: summary, Status: ToolStatusDone})
		msg := "Tool execution failed."
		if errors.Is(execErr, context.DeadlineExceeded) || errors.Is(execCtx.Err(), context.DeadlineExceeded) {
			msg = "Tool execution timed out."
		}
		return ai.ToolResult{
			ToolCallID: tc.ID,
			Name:       tc.Name,
			Content:    msg,
			IsError:    true,
		}
	}

	text := strings.TrimSpace(res.Stdout)
	if stderr := strings.TrimSpace(res.Stderr); stderr != "" {
		text = strings.TrimSpace(text + "\n" + stderr)
	}
	if text == "" {
		text = "(no output)"
	}
	redacted := clip(checker.Redact(text), maxToolOutputBytes)
	sp.Set(span.String("kubedojo.assistant.tool.status", ToolStatusDone))
	sp.End(nil)
	send(Tool{Name: tc.Name, Summary: summary, Status: ToolStatusDone})

	return ai.ToolResult{
		ToolCallID: tc.ID,
		Name:       tc.Name,
		Content:    redacted,
		IsError:    res.ExitCode != 0,
	}
}
