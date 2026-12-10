// kubedojo — hands-on training for the Kubernetes certifications and the Linux skills they assume.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log/slog"
	"net"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/Mistral-valaise/kubedojo/content"
	"github.com/Mistral-valaise/kubedojo/internal/catalog"
	"github.com/Mistral-valaise/kubedojo/internal/export"
	"github.com/Mistral-valaise/kubedojo/internal/observability"
	"github.com/Mistral-valaise/kubedojo/internal/sandbox"
	"github.com/Mistral-valaise/kubedojo/internal/session"
	"github.com/Mistral-valaise/kubedojo/internal/store"
	"github.com/Mistral-valaise/kubedojo/internal/telemetry"
)

var version = "dev"

const usage = `kubedojo — hands-on training for the Kubernetes certifications (KCNA, CKAD, CKA, KCSA, CKS)
and the Linux skills they assume

Usage:
  kubedojo up        Start kubedojo locally and open it in your browser
  kubedojo serve     Run the server only (containers, Kubernetes)
  kubedojo doctor    Check that this machine can run sandboxes
                     (--kubernetes: check a cluster before installing kubedojo into it)
  kubedojo down      Remove every sandbox kubedojo created
  kubedojo ratings   Show the feedback learners left on questions
  kubedojo backup    Write a consistent copy of the progress database (the server may run)
  kubedojo restore   Replace the progress database by a backup (stop the server first)
  kubedojo observability up | status | stop | reset
                     The local Grafana stack of "kubedojo up --observability"
  kubedojo content lint          Validate the content
  kubedojo content test          Prove every question is solvable (needs Docker, except for theory tracks)
  kubedojo content export        Export questions as Killercoda scenarios
  kubedojo version

Run "kubedojo <command> -h" for flags.
`

func main() {
	if len(os.Args) < 2 {
		fmt.Print(usage)
		os.Exit(2)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	var err error
	switch os.Args[1] {
	case "up":
		err = cmdServe(ctx, os.Args[2:], true)
	case "serve":
		err = cmdServe(ctx, os.Args[2:], false)
	case "doctor":
		err = cmdDoctor(ctx, os.Args[2:])
	case "down":
		err = cmdDown(ctx, os.Args[2:])
	case "ratings":
		err = cmdRatings(os.Args[2:])
	case "observability":
		err = cmdObservability(ctx, os.Args[2:])
	case "backup":
		err = cmdBackup(ctx, os.Args[2:])
	case "restore":
		err = cmdRestore(ctx, os.Args[2:])
	case "content":
		if len(os.Args) < 3 {
			fmt.Print(usage)
			os.Exit(2)
		}
		switch os.Args[2] {
		case "lint":
			err = cmdLint(os.Args[3:])
		case "test":
			err = cmdTest(ctx, os.Args[3:])
		case "export":
			err = cmdExport(os.Args[3:])
		default:
			fmt.Print(usage)
			os.Exit(2)
		}
	case "version", "--version", "-v":
		fmt.Println("kubedojo", version)
	case "help", "-h", "--help":
		fmt.Print(usage)
	default:
		fmt.Print(usage)
		os.Exit(2)
	}
	if err != nil && !errors.Is(err, flag.ErrHelp) {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

// common holds flags shared by commands that touch sandboxes or content.
type common struct {
	contentDir string
	dataDir    string
	k8sVersion string
	nodeImage  string
	termImage  string
	linuxImage string
	regCache   bool
	regMirror  string
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func envInt(key string, def int) int {
	if n, err := strconv.Atoi(os.Getenv(key)); err == nil {
		return n
	}
	return def
}

func envDuration(key string, def time.Duration) time.Duration {
	if d, err := time.ParseDuration(os.Getenv(key)); err == nil {
		return d
	}
	return def
}

func splitCSV(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if part = strings.TrimSpace(part); part != "" {
			out = append(out, part)
		}
	}
	return out
}

func defaultDataDir() string {
	home, _ := os.UserHomeDir()
	return filepath.Join(home, ".kubedojo")
}

func (c *common) register(fs *flag.FlagSet) {
	fs.StringVar(&c.contentDir, "content", env("KUBEDOJO_CONTENT", ""), "load content from this directory instead of the built-in content")
	fs.StringVar(&c.dataDir, "data", env("KUBEDOJO_DATA", defaultDataDir()), "directory for the database")
	fs.StringVar(&c.k8sVersion, "kubernetes-version", env("KUBEDOJO_K8S_VERSION", "v1.37.0"), "Kubernetes version of the sandbox clusters")
	fs.StringVar(&c.nodeImage, "node-image", env("KUBEDOJO_NODE_IMAGE", ""), "node image (default kubedojo/node:<kubernetes-version>)")
	fs.BoolVar(&c.regCache, "registry-cache", env("KUBEDOJO_REGISTRY_CACHE", "true") != "false", "run a local pull-through cache for Docker Hub images")
	fs.StringVar(&c.regMirror, "registry-mirror", env("KUBEDOJO_REGISTRY_MIRROR", ""), "use this existing Docker Hub mirror instead of a local cache")
	fs.StringVar(&c.termImage, "terminal-image", env("KUBEDOJO_TERMINAL_IMAGE", ""), "terminal image (default kubedojo/terminal:<kubernetes-version>)")
	fs.StringVar(&c.linuxImage, "linux-image", env("KUBEDOJO_LINUX_IMAGE", defaultLinuxImage), "image of the Linux host in tracks without a cluster")
}

func (c *common) driver() *sandbox.Kind {
	if c.nodeImage == "" {
		c.nodeImage = "kubedojo/node:" + c.k8sVersion
	}
	if c.termImage == "" {
		c.termImage = "kubedojo/terminal:" + c.k8sVersion
	}
	return &sandbox.Kind{NodeImage: c.nodeImage, TerminalImage: c.termImage, LinuxImage: c.linuxImage,
		RegistryCache: c.regCache, RegistryMirror: c.regMirror}
}

func (c *common) contentFS() fs.FS {
	if c.contentDir != "" {
		return os.DirFS(c.contentDir)
	}
	return content.FS
}

func (c *common) openStore() (*store.Store, error) {
	if err := secureDataDir(c.dataDir); err != nil {
		return nil, err
	}
	return store.Open(filepath.Join(c.dataDir, "kubedojo.db"))
}

func cmdServe(ctx context.Context, args []string, local bool) error {
	fl := flag.NewFlagSet("serve", flag.ContinueOnError)
	var c common
	c.register(fl)
	addr := fl.String("addr", env("KUBEDOJO_ADDR", "127.0.0.1:4400"), "listen address")
	noOpen := fl.Bool("no-open", false, "do not open the browser")
	maxSessions := fl.Int("max-sessions", envInt("KUBEDOJO_MAX_SESSIONS", 3), "maximum number of live sessions")
	maxTerminals := fl.Int("max-terminals", envInt("KUBEDOJO_MAX_TERMINALS", session.DefaultMaxTerminals), "maximum number of terminal tabs one session may have open")
	userHeader := fl.String("user-header", env("KUBEDOJO_USER_HEADER", ""), "trusted header carrying the user name (behind an OIDC proxy)")
	adminUsers := fl.String("admin-users", env("KUBEDOJO_ADMIN_USERS", ""), "comma-separated user IDs granted admin privileges in hosted mode (matches --user-header)")
	adminGroupHeader := fl.String("admin-group-header", env("KUBEDOJO_ADMIN_GROUP_HEADER", ""), "trusted header carrying user groups for hosted admin checks (e.g. X-Auth-Request-Groups)")
	adminGroup := fl.String("admin-group", env("KUBEDOJO_ADMIN_GROUP", ""), "group name required in --admin-group-header for hosted admin privileges")
	hosts := fl.String("sandbox-host", env("KUBEDOJO_SANDBOX_HOST", "local"), "where sandboxes run: local | kubernetes")
	idleTTL := fl.Duration("idle-ttl", envDuration("KUBEDOJO_IDLE_TTL", 0), "remove sandboxes that were not used for this long (0 = never)")
	grace := fl.Duration("shutdown-grace", envDuration("KUBEDOJO_SHUTDOWN_GRACE", 25*time.Second), "on shutdown, wait this long for running operations (grading, provisioning) before cancelling them")
	var obs obsFlags
	obs.register(fl, true)
	aiFl := registerAIFlags(fl)
	sec := registerSecFlags(fl)
	devOrigin := fl.String("dev-origin", env("KUBEDOJO_DEV_ORIGIN", ""), "extra allowed WebSocket origin (UI dev server)")
	if err := fl.Parse(args); err != nil {
		return err
	}
	log := slog.New(slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: slog.LevelInfo}))
	if !local {
		log = slog.New(slog.NewJSONHandler(os.Stderr, nil))
	}

	// What can fail on a flag or on the environment fails first, before
	// anything is started.
	var stack *observability.Stack
	if *obs.enabled {
		var err error
		if stack, err = obs.stack(c.dataDir); err != nil {
			return fmt.Errorf("observability: %w", err)
		}
		if err := observability.CheckEndpoints(os.Getenv, stack.Endpoint()); err != nil {
			return fmt.Errorf("observability: %w", err)
		}
	}
	ln, err := net.Listen("tcp", *addr)
	if err != nil {
		return fmt.Errorf("%w; choose another address with --addr", err)
	}
	defer ln.Close()

	cat, err := catalog.Load(c.contentFS())
	if err != nil {
		if len(cat.Tracks) == 0 {
			return fmt.Errorf("content: %w", err)
		}
		log.Warn("content has problems; run `kubedojo content lint`", "err", err)
	}
	drv := c.driver()
	if local {
		if err := preflight(ctx, drv, true, everything); err != nil {
			return err
		}
	}
	// After the preflight: it explains a Docker that is not running better
	// than a failed `docker run` does.
	if stack != nil {
		if err := stack.Up(ctx); err != nil {
			return fmt.Errorf("observability: %w", err)
		}
		// Checked above: no other destination is configured.
		os.Setenv("OTEL_EXPORTER_OTLP_ENDPOINT", stack.Endpoint())
		// A stack that is up but drops a signal would go unnoticed until
		// somebody misses the data. kubedojo itself works without it.
		for _, c := range observability.Failed(stack.Verify(ctx, 20*time.Second)) {
			fmt.Printf("  ! observability: %s: %v\n", c.Name, c.Err)
		}
		fmt.Printf("  ✓ Grafana: %s/dashboards?tag=kubedojo  (stop with: kubedojo observability stop)\n", stack.GrafanaURL())
	}
	tel, err := telemetry.Setup(ctx, version, log)
	if err != nil {
		return fmt.Errorf("telemetry: %w", err)
	}
	defer tel.Shutdown()
	log = tel.Logger
	if tel.Enabled {
		log.Info("telemetry enabled", "endpoint", telemetry.Endpoint())
	}
	// One server per data directory: two would both believe they own the
	// sessions in it.
	unlock, _, err := store.Lock(c.dataDir)
	if err != nil {
		if errors.Is(err, store.ErrLocked) {
			return fmt.Errorf("%w (%s). Stop it, or use another directory with --data", err, c.dataDir)
		}
		return err
	}
	defer unlock()
	st, err := c.openStore()
	if err != nil {
		return err
	}
	defer st.Close()

	hp, err := hostProvider(ctx, *hosts, log)
	if err != nil {
		return err
	}
	mgr, err := session.NewManager(session.Config{Catalog: cat, Store: st, Driver: drv, Hosts: hp, Logger: log, MaxSessions: *maxSessions, IdleTTL: *idleTTL, Hooks: telemetryHooks(tel)})
	if err != nil {
		return err
	}
	defer mgr.Close()
	mgr.SetMaxTerminals(*maxTerminals)
	tel.ObserveSessions(mgr.ActiveCount)
	tel.ObserveCapacity(mgr.Capacity)
	if tel.Enabled && *hosts == "local" {
		tel.ObserveSandboxes(sampleSandboxes(ctx, drv, log))
	}

	parts := serverParts{catalog: cat, sessions: mgr, store: st, telemetry: tel, log: log,
		userHeader: *userHeader, adminUsers: splitCSV(*adminUsers),
		adminGroupHeader: strings.TrimSpace(*adminGroupHeader), adminGroup: strings.TrimSpace(*adminGroup),
		devOrigin: *devOrigin, ai: aiFl,
		local: local, dataDir: c.dataDir, addr: ln.Addr().String(), sandboxHost: *hosts, localStack: stack != nil}
	srv := newAPIServer(parts)
	hs := newHTTPServer(ln.Addr().String(), sec.wrap(tel.HTTP(srv.Handler()), parts))
	url := "http://" + ln.Addr().String()
	log.Info("kubedojo is running", "url", url, "version", version)
	if local {
		fmt.Printf("\n  kubedojo is running at %s\n  Press Ctrl+C to stop. Sandboxes stay until you end the session or run `kubedojo down`.\n\n", url)
		if !*noOpen {
			openBrowser(url)
		}
	}
	errc := make(chan error, 1)
	go func() { errc <- hs.Serve(ln) }()
	select {
	case <-ctx.Done():
	case err := <-errc:
		return err
	}
	// Shut down in the order of dependence: no new requests, then the running
	// operations, and only then (deferred above) telemetry and the database.
	srv.Drain()
	// A second Ctrl+C or SIGTERM ends the process at once.
	signal.Reset(os.Interrupt, syscall.SIGTERM)
	sctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := hs.Shutdown(sctx); err != nil {
		_ = hs.Close()
	}
	if n := mgr.Running(); n > 0 {
		log.Info("waiting for running operations", "operations", n, "grace", grace.String())
		if local {
			fmt.Printf("\n  Waiting up to %s for %d running operation(s). Press Ctrl+C again to stop now.\n", *grace, n)
		}
	}
	gctx, gcancel := context.WithTimeout(context.Background(), *grace)
	defer gcancel()
	if err := mgr.Shutdown(gctx); err != nil {
		log.Warn("shutdown", "err", err)
	}
	return nil
}

func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", url)
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	_ = cmd.Start()
}

func cmdLint(args []string) error {
	fl := flag.NewFlagSet("content lint", flag.ContinueOnError)
	var c common
	c.register(fl)
	strict := fl.Bool("strict", false, "treat warnings about fragile checks as errors")
	if err := fl.Parse(args); err != nil {
		return err
	}
	cat, err := catalog.Load(c.contentFS())
	for _, t := range cat.List() {
		perDomain := map[string]int{}
		for _, q := range t.Questions {
			perDomain[q.Domain]++
		}
		fmt.Printf("%s — %s (%s): %d questions\n", t.ID, t.Title, t.Kind, len(t.Questions))
		for _, d := range t.Domains {
			fmt.Printf("  %-28s %3d%%  %2d questions\n", d.ID, d.Weight, perDomain[d.ID])
		}
	}
	if err != nil {
		return fmt.Errorf("content is invalid:\n%w", err)
	}
	for _, t := range cat.List() {
		if t.Draft() {
			fmt.Printf("note: %s is a draft: it has placeholder lessons, and the size rules for a finished track are not applied to it yet\n", t.ID)
		}
	}
	warnings := 0
	for _, t := range cat.List() {
		for _, q := range t.Questions {
			for _, w := range q.Warnings {
				warnings++
				fmt.Printf("warning: %s/%s: %s\n", t.ID, q.ID, w)
			}
		}
	}
	if warnings > 0 && *strict {
		return fmt.Errorf("%d warning(s) with --strict", warnings)
	}
	fmt.Println("content is valid")
	return nil
}

// cmdRatings prints the feedback learners left, worst questions first.
func cmdRatings(args []string) error {
	fl := flag.NewFlagSet("ratings", flag.ContinueOnError)
	var c common
	c.register(fl)
	track := fl.String("track", "", "only this track")
	if err := fl.Parse(args); err != nil {
		return err
	}
	st, err := c.openStore()
	if err != nil {
		return err
	}
	defer st.Close()
	rs, err := st.Ratings(*track)
	if err != nil {
		return err
	}
	if len(rs) == 0 {
		fmt.Println("no ratings yet")
		return nil
	}
	type agg struct {
		key      string
		sum, n   int
		comments []string
	}
	by := map[string]*agg{}
	var order []*agg
	for _, r := range rs {
		k := r.Track + "/" + r.QuestionID
		a := by[k]
		if a == nil {
			a = &agg{key: k}
			by[k] = a
			order = append(order, a)
		}
		a.sum += r.Stars
		a.n++
		if r.Comment != "" {
			a.comments = append(a.comments, fmt.Sprintf("%d★ %s", r.Stars, r.Comment))
		}
	}
	sort.Slice(order, func(i, j int) bool {
		return float64(order[i].sum)/float64(order[i].n) < float64(order[j].sum)/float64(order[j].n)
	})
	for _, a := range order {
		fmt.Printf("%.1f★  %-48s %d rating(s)\n", float64(a.sum)/float64(a.n), a.key, a.n)
		for _, cm := range a.comments {
			fmt.Println("       ", cm)
		}
	}
	return nil
}

// cmdExport writes questions in another platform's format.
func cmdExport(args []string) error {
	fl := flag.NewFlagSet("content export", flag.ContinueOnError)
	var c common
	c.register(fl)
	format := fl.String("format", "killercoda", "target format (killercoda)")
	outDir := fl.String("out", "killercoda", "output directory")
	track := fl.String("track", "", "only this track")
	source := fl.String("source-url", "https://github.com/Mistral-valaise/kubedojo", "project URL shown in the scenarios")
	if err := fl.Parse(args); err != nil {
		return err
	}
	if *format != "killercoda" {
		return fmt.Errorf("unknown format %q", *format)
	}
	cat, err := catalog.Load(c.contentFS())
	if err != nil {
		return fmt.Errorf("content is invalid:\n%w", err)
	}
	res, err := export.Killercoda(cat, *outDir, *track, *source)
	if err != nil {
		return err
	}
	fmt.Printf("exported %d scenarios to %s\n", len(res.Exported), *outDir)
	for _, s := range res.Skipped {
		fmt.Printf("  skipped %s/%s: %s\n", s.Track, s.Question, s.Reason)
	}
	fmt.Println("The scenarios are generated, not tested on Killercoda. Try each one there before publishing.")
	return nil
}
