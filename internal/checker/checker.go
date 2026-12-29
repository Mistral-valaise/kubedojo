// Package checker grades a question by running its checks inside the sandbox.
package checker

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/sandbox"
	"github.com/Mistral-valaise/kubedojo/internal/span"
)

// Runner executes a script on a sandbox machine identified by role.
type Runner func(ctx context.Context, role, script string) (sandbox.ExecResult, error)

type CheckResult struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	Points   int    `json:"points"`
	Passed   bool   `json:"passed"`
	Expected string `json:"expected"`
	Observed string `json:"observed"`
	Explain  string `json:"explain"`
	Command  string `json:"command"`
	// Debug data: how the command ended, on which machine, and how long the
	// grader waited. Observed output and stderr are clipped and redacted.
	On         string `json:"on"`
	ExitCode   int    `json:"exitCode"`
	Stderr     string `json:"stderr,omitempty"`
	DurationMs int64  `json:"durationMs"`
	Attempts   int    `json:"attempts"`
	TimedOut   bool   `json:"timedOut,omitempty"`
	Guard      bool   `json:"guard,omitempty"`
}

// How a check can end. A check that failed or ran out of time says something
// about the learner's work. A grader error says the check could not be
// evaluated at all (the sandbox did not take the command), which is a fault
// of the server and the only outcome a trace marks as an error.
const (
	OutcomePassed      = "passed"
	OutcomeFailed      = "failed"
	OutcomeTimedOut    = "timed_out"
	OutcomeGraderError = "grader_error"
)

// graderError starts what a check that could not be evaluated observed.
const graderError = "grader error: "

// Outcome says how the check ended, as one of the Outcome constants.
func (c CheckResult) Outcome() string {
	switch {
	case c.Passed:
		return OutcomePassed
	case c.TimedOut:
		return OutcomeTimedOut
	case strings.HasPrefix(c.Observed, graderError):
		return OutcomeGraderError
	}
	return OutcomeFailed
}

// GraderErrors counts the checks of the result that could not be evaluated.
func (r Result) GraderErrors() int {
	n := 0
	for _, c := range r.Checks {
		if c.Outcome() == OutcomeGraderError {
			n++
		}
	}
	return n
}

type Result struct {
	QuestionID string        `json:"questionId"`
	Score      int           `json:"score"`
	Max        int           `json:"max"`
	Passed     bool          `json:"passed"`
	Checks     []CheckResult `json:"checks"`
	At         time.Time     `json:"at"`
}

func shQuote(s string) string { return "'" + strings.ReplaceAll(s, "'", `'\''`) + "'" }

// Command renders the shell command a check runs.
func Command(c *catalog.Check) string {
	switch c.Type {
	case "resource":
		cmd := "kubectl get " + shQuote(c.Resource)
		if c.Namespace != "" {
			cmd += " -n " + shQuote(c.Namespace)
		}
		if c.JSONPath != "" {
			cmd += " -o jsonpath=" + shQuote(c.JSONPath)
		} else {
			cmd += " -o name"
		}
		return cmd
	case "file":
		return "cat " + shQuote(c.Path)
	default:
		return strings.TrimSpace(c.Run)
	}
}

// Run grades all checks of q.
func Run(ctx context.Context, q *catalog.Question, run Runner) Result {
	return RunSettled(ctx, q, run, 0)
}

// RunOnce grades like Run, but looks only once at the checks once selects,
// whatever their retry says. The content proof uses it for checks it expects
// to fail: waiting out a retry there only delays a known answer.
func RunOnce(ctx context.Context, q *catalog.Question, run Runner, once func(*catalog.Check) bool) Result {
	res := Result{QuestionID: q.ID, Max: q.Points, At: time.Now().UTC()}
	for _, c := range q.Checks {
		if once != nil && once(c) && c.RetryD > 0 {
			single := *c
			single.RetryD = 0
			c = &single
		}
		res.Checks = append(res.Checks, tracedCheck(ctx, c, run))
	}
	score(q, &res)
	return res
}

// RunSettled grades all checks of q and then keeps re-running the ones that
// failed until they pass or settle has elapsed.
func RunSettled(ctx context.Context, q *catalog.Question, run Runner, settle time.Duration) Result {
	res := Result{QuestionID: q.ID, Max: q.Points, At: time.Now().UTC()}
	for _, c := range q.Checks {
		res.Checks = append(res.Checks, tracedCheck(ctx, c, run))
	}
	score(q, &res)
	end := time.Now().Add(settle)
	for settle > 0 && !res.Passed && time.Now().Add(retryPause).Before(end) && sleepCtx(ctx, retryPause) == nil {
		res = Recheck(ctx, q, run, res)
	}
	return res
}

// Recheck runs the failed checks of an earlier result again and keeps the
// passed ones. Exam grading uses it: a Deployment fixed seconds before the
// deadline is still rolling out, and a single look would grade the rollout
// instead of the answer. A pass can never turn into a failure this way.
//
// A re-check starts no span: an exam full of open answers is looked at again
// every few seconds, and a span per check and round would bury the trace. The
// caller records the round instead.
func Recheck(ctx context.Context, q *catalog.Question, run Runner, prev Result) Result {
	res := Result{QuestionID: q.ID, Max: q.Points, At: time.Now().UTC(), Checks: SanitizedChecks(prev.Checks)}
	for i, c := range q.Checks {
		if i >= len(res.Checks) || res.Checks[i].Passed || ctx.Err() != nil {
			continue
		}
		old := res.Checks[i]
		cr := runCheck(ctx, c, run, nil)
		cr.Attempts += old.Attempts
		cr.DurationMs += old.DurationMs
		res.Checks[i] = cr
	}
	score(q, &res)
	return res
}

// score adds up the points of the passed checks. Guards only count once a
// check that needs work has passed: a guard holds on the untouched
// environment ("the service still runs", "the base was not edited"), so on
// its own it says nothing was broken, not that anything was done. Without
// this an exam would pay for tasks nobody opened.
func score(q *catalog.Question, res *Result) {
	res.Score = 0
	worked, guards := false, 0
	for i, c := range q.Checks {
		if i >= len(res.Checks) || !res.Checks[i].Passed {
			continue
		}
		if c.Guard {
			guards += c.Points
		} else {
			worked = true
			res.Score += c.Points
		}
	}
	if worked {
		res.Score += guards
	}
	res.Passed = res.Score == res.Max
}

// retryPause is the wait between two attempts of a retried check.
var retryPause = 2 * time.Second

func sleepCtx(ctx context.Context, d time.Duration) error {
	t := time.NewTimer(d)
	defer t.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-t.C:
		return nil
	}
}

// attemptEvents is how many attempts of a retried check its span keeps as
// events from the start. The last attempt is always kept as well.
const attemptEvents = 5

// commandAttrLimit clips the command of a check on its span.
const commandAttrLimit = 500

// tracedCheck runs one check as the span check.run. The span says what was
// asked (the command the content defines, the machine) and how it ended; each
// attempt of a retried check is an event. What the command printed stays out
// of the trace: it can quote what the learner wrote, and the API response has
// it under the same check id.
func tracedCheck(ctx context.Context, c *catalog.Check, run Runner) CheckResult {
	ctx, sp := span.Start(ctx, "check.run",
		span.String("kubedojo.check.id", c.ID),
		span.String("kubedojo.check.command", clipRunes(Command(c), commandAttrLimit)),
		span.Int("kubedojo.check.points", c.Points),
		span.Bool("kubedojo.check.guard", c.Guard),
		span.String("kubedojo.exec.target", target(c)))
	event := func(cr CheckResult) {
		sp.Event("attempt", span.Int("n", cr.Attempts), span.Int("exit_code", cr.ExitCode), span.Bool("passed", cr.Passed))
	}
	cr := runCheck(ctx, c, run, func(cr CheckResult) {
		if cr.Attempts <= attemptEvents {
			event(cr)
		}
	})
	if cr.Attempts > attemptEvents {
		event(cr)
	}
	outcome := cr.Outcome()
	sp.Set(span.Bool("kubedojo.check.passed", cr.Passed),
		span.String("kubedojo.check.outcome", outcome),
		span.Int("kubedojo.check.attempts", cr.Attempts),
		span.Bool("kubedojo.check.timed_out", cr.TimedOut),
		span.Int("process.exit.code", cr.ExitCode))
	if outcome != OutcomeGraderError {
		sp.End(nil)
		return cr
	}
	sp.Set(span.String("error.type", OutcomeGraderError))
	sp.End(errors.New(strings.TrimPrefix(cr.Observed, graderError)))
	return cr
}

// target is the machine a check runs on.
func target(c *catalog.Check) string {
	if c.On == "" {
		return "control-plane"
	}
	return c.On
}

// runCheck runs one check, repeating it while it fails when the check asks
// for that with retry. each, if not nil, sees the result of every attempt.
func runCheck(ctx context.Context, c *catalog.Check, run Runner, each func(CheckResult)) CheckResult {
	start := time.Now()
	end := start.Add(c.RetryD)
	var cr CheckResult
	for n := 1; ; n++ {
		cr = attempt(ctx, c, run)
		cr.Attempts = n
		if each != nil {
			each(cr)
		}
		if cr.Passed || c.RetryD == 0 || time.Now().Add(retryPause).After(end) || sleepCtx(ctx, retryPause) != nil {
			break
		}
	}
	cr.DurationMs = time.Since(start).Milliseconds()
	return cr
}

func attempt(ctx context.Context, c *catalog.Check, run Runner) CheckResult {
	cr := CheckResult{ID: c.ID, Title: c.Title, Points: c.Points, Explain: strings.TrimSpace(c.Explain),
		Command: Command(c), Expected: describe(c), Guard: c.Guard}
	cr.On = target(c)
	timeout := c.TimeoutD
	if timeout <= 0 {
		timeout = catalog.DefaultCheckTimeout
	}
	cctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	out, err := run(cctx, cr.On, cr.Command+"\n")
	cr.ExitCode = out.ExitCode
	cr.Stderr = clip(Redact(strings.TrimSpace(out.Stderr)))
	// A command that outlived its budget is reported as such, whatever the
	// runner made of the killed process (an error or exit code -1).
	if cctx.Err() == context.DeadlineExceeded && ctx.Err() == nil {
		cr.TimedOut = true
		cr.Observed = fmt.Sprintf("the check did not finish within %s", timeout)
		return cr
	}
	if err != nil {
		cr.Observed = graderError + clip(Redact(err.Error()))
		return cr
	}
	stdout := strings.TrimSpace(out.Stdout)

	// Existence semantics for resource/file checks without matchers.
	if c.Type == "resource" && c.Absent {
		cr.Passed = out.ExitCode != 0 && strings.Contains(out.Stderr, "NotFound")
		if cr.Passed {
			cr.Observed = "not found"
		} else if out.ExitCode == 0 {
			cr.Observed = "still exists"
		} else {
			cr.Observed = cr.Stderr
		}
		return cr
	}
	wantExit := 0
	if c.Expect != nil && c.Expect.ExitCode != nil {
		wantExit = *c.Expect.ExitCode
	}
	if out.ExitCode != wantExit {
		msg := cr.Stderr
		if msg == "" {
			msg = clip(Redact(stdout))
		}
		switch {
		case c.Type == "resource" && strings.Contains(msg, "NotFound"):
			cr.Observed = "resource not found"
		case c.Type == "file":
			cr.Observed = "file not found or unreadable"
		case strings.Contains(msg, "array index out of bounds"):
			// kubectl's jsonpath error for "the list is empty" is long and cryptic.
			cr.Observed = "no matching object found"
		default:
			cr.Observed = fmt.Sprintf("exit code %d: %s", out.ExitCode, msg)
		}
		return cr
	}
	ok, why := match(c.Expect, stdout)
	cr.Passed = ok
	if stdout == "" {
		cr.Observed = "(empty)"
	} else {
		// Grade the raw output, but expose only sanitized diagnostics.
		cr.Observed = clip(Redact(stdout))
	}
	if !ok && why != "" {
		cr.Observed += "\n→ " + Redact(why)
	}
	return cr
}

var redactions = []*regexp.Regexp{
	// PEM blocks (keys and certificates).
	regexp.MustCompile(`(?s)-----BEGIN [A-Z ]+-----.*?(-----END [A-Z ]+-----|$)`),
	// JSON Web Tokens (ServiceAccount tokens).
	regexp.MustCompile(`eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*`),
	// Authorization headers.
	regexp.MustCompile(`(?i)(bearer|basic)\s+[A-Za-z0-9._~+/=-]{8,}`),
	// Anthropic API keys (even without a key= prefix).
	regexp.MustCompile(`\bsk-ant-[A-Za-z0-9_-]+`),
	// OpenAI-style API keys (even without a key= prefix).
	regexp.MustCompile(`\bsk-[A-Za-z0-9_-]{20,}`),
}

const credentialKey = `(?i)\b([a-z0-9_.-]*(password|passwd|secret|token|api[_-]?key|client-key-data|private[_-]?key)[a-z0-9_.-]*)("?[ \t]*[:=][ \t]*)`

var (
	doubleQuotedValueRe = regexp.MustCompile(credentialKey + `"(?:\\.|[^"\\\r\n])*(?:"|$)`)
	singleQuotedValueRe = regexp.MustCompile(credentialKey + `\x27[^\x27\r\n]*(?:\x27|$)`)
	keyValueRe          = regexp.MustCompile(credentialKey + `[^\s"\x27,;]+`)
)

// Redact masks recognizable credentials in grader debug output before it is
// stored or shown. This is best-effort, not a general secret detector.
func Redact(s string) string {
	for _, re := range redactions {
		s = re.ReplaceAllString(s, "[redacted]")
	}
	s = doubleQuotedValueRe.ReplaceAllString(s, `${1}${3}"[redacted]"`)
	s = singleQuotedValueRe.ReplaceAllString(s, `${1}${3}'[redacted]'`)
	return keyValueRe.ReplaceAllString(s, "${1}${3}[redacted]")
}

// SanitizedChecks returns a copy with observed output and stderr redacted.
// This also protects results written by older versions when reading them back.
// Grading metadata is left unchanged.
func SanitizedChecks(checks []CheckResult) []CheckResult {
	out := append([]CheckResult(nil), checks...)
	for i := range out {
		out[i].Observed = Redact(out[i].Observed)
		out[i].Stderr = Redact(out[i].Stderr)
	}
	return out
}

func clip(s string) string {
	const max = 600
	if len(s) > max {
		return s[:max] + " …"
	}
	return s
}

// clipRunes cuts s to at most max characters, never inside one.
func clipRunes(s string, max int) string {
	if r := []rune(s); len(r) > max {
		return string(r[:max]) + " …"
	}
	return s
}

func normLines(s string) []string {
	var out []string
	for _, l := range strings.Split(s, "\n") {
		if l = strings.TrimSpace(l); l != "" {
			out = append(out, l)
		}
	}
	sort.Strings(out)
	return out
}

func sameSet(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func match(e *catalog.Expect, got string) (bool, string) {
	if e == nil {
		return true, ""
	}
	if e.Equals != nil && got != strings.TrimSpace(*e.Equals) {
		return false, "value differs from the expected one"
	}
	if e.NotEquals != nil && got == strings.TrimSpace(*e.NotEquals) {
		return false, "value must not be " + strconv.Quote(*e.NotEquals)
	}
	for _, s := range e.Contains {
		if !strings.Contains(got, s) {
			return false, "missing " + strconv.Quote(s)
		}
	}
	for _, s := range e.NotContains {
		if strings.Contains(got, s) {
			return false, "must not contain " + strconv.Quote(s)
		}
	}
	if e.Matches != "" {
		if ok, _ := regexp.MatchString(e.Matches, got); !ok {
			return false, "does not match pattern " + e.Matches
		}
	}
	if len(e.OneOf) > 0 {
		found := false
		for _, s := range e.OneOf {
			if got == s {
				found = true
			}
		}
		if !found {
			return false, "not one of the accepted values"
		}
	}
	if len(e.SameLines) > 0 {
		want := normLines(strings.Join(e.SameLines, "\n"))
		if !sameSet(want, normLines(got)) {
			return false, "lines differ from the expected set"
		}
	}
	if len(e.SameItems) > 0 {
		want := append([]string(nil), e.SameItems...)
		sort.Strings(want)
		have := strings.Fields(got)
		sort.Strings(have)
		if !sameSet(want, have) {
			return false, "items differ from the expected set"
		}
	}
	if e.Gte != nil || e.Lte != nil {
		n, err := strconv.ParseFloat(strings.TrimSpace(got), 64)
		if err != nil {
			return false, "not a number"
		}
		if e.Gte != nil && n < *e.Gte {
			return false, fmt.Sprintf("must be ≥ %v", *e.Gte)
		}
		if e.Lte != nil && n > *e.Lte {
			return false, fmt.Sprintf("must be ≤ %v", *e.Lte)
		}
	}
	if e.NotEmpty && got == "" {
		return false, "must not be empty"
	}
	return true, ""
}

func describe(c *catalog.Check) string {
	if c.Type == "resource" && c.Absent {
		return "resource must not exist"
	}
	e := c.Expect
	if e == nil {
		switch c.Type {
		case "resource":
			return "resource exists"
		case "file":
			return "file exists"
		default:
			return "command succeeds (exit code 0)"
		}
	}
	var parts []string
	if e.Equals != nil {
		if v := strings.TrimSpace(*e.Equals); strings.Contains(v, "\n") {
			// A value of several lines is shown as it is: quoted, its line
			// breaks would read as a literal \n.
			parts = append(parts, "equals:\n"+v)
		} else {
			parts = append(parts, "equals "+strconv.Quote(v))
		}
	}
	if e.NotEquals != nil {
		parts = append(parts, "not "+strconv.Quote(*e.NotEquals))
	}
	if len(e.Contains) > 0 {
		parts = append(parts, "contains "+strings.Join(quoteAll(e.Contains), ", "))
	}
	if len(e.NotContains) > 0 {
		parts = append(parts, "does not contain "+strings.Join(quoteAll(e.NotContains), ", "))
	}
	if e.Matches != "" {
		parts = append(parts, "matches /"+e.Matches+"/")
	}
	if len(e.OneOf) > 0 {
		parts = append(parts, "one of "+strings.Join(quoteAll(e.OneOf), ", "))
	}
	if len(e.SameLines) > 0 {
		parts = append(parts, "exactly these lines (any order): "+strings.Join(e.SameLines, " | "))
	}
	if len(e.SameItems) > 0 {
		parts = append(parts, "exactly these items (any order): "+strings.Join(e.SameItems, " "))
	}
	if e.Gte != nil {
		parts = append(parts, fmt.Sprintf("≥ %v", *e.Gte))
	}
	if e.Lte != nil {
		parts = append(parts, fmt.Sprintf("≤ %v", *e.Lte))
	}
	if e.NotEmpty {
		parts = append(parts, "not empty")
	}
	if e.ExitCode != nil {
		parts = append(parts, fmt.Sprintf("exit code %d", *e.ExitCode))
	}
	return strings.Join(parts, "; ")
}

func quoteAll(in []string) []string {
	out := make([]string, len(in))
	for i, s := range in {
		out[i] = strconv.Quote(s)
	}
	return out
}
