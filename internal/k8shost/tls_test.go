package k8shost

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	mobyclient "github.com/moby/moby/client"

	"github.com/Mistral-valaise/kubedojo/internal/dockerhost"
)

func decodeSecretKey(t *testing.T, secret map[string]any, key string) []byte {
	t.Helper()
	data, ok := secret["data"].(map[string]any)
	if !ok {
		t.Fatalf("secret has no data map: %#v", secret)
	}
	raw, ok := data[key].(string)
	if !ok {
		t.Fatalf("secret missing key %q", key)
	}
	b, err := base64.StdEncoding.DecodeString(raw)
	if err != nil {
		t.Fatalf("decode %q: %v", key, err)
	}
	return b
}

func TestMTLSHandshakeAndVerification(t *testing.T) {
	cfg := valid()
	cfg.Instance, cfg.OwnerDeployment = "rel", "kubedojo"
	a, p := newAPI(t, cfg)
	if err := p.AdoptOwner(context.Background()); err != nil {
		t.Fatal(err)
	}
	logf, _ := logs()
	host, err := p.Acquire(context.Background(), "abc", logf)
	if err != nil {
		t.Fatal(err)
	}

	sec, ok := a.secrets[tlsSecretName("abc")]
	if !ok {
		t.Fatalf("expected TLS secret %q to be created", tlsSecretName("abc"))
	}
	data := sec["data"].(map[string]any)
	if _, leaked := data["ca-key.pem"]; leaked {
		t.Fatal("per-Pod TLS secret must NOT contain ca-key.pem")
	}
	caPEM := decodeSecretKey(t, sec, "ca.pem")
	serverCertPEM := decodeSecretKey(t, sec, "server-cert.pem")
	serverKeyPEM := decodeSecretKey(t, sec, "server-key.pem")

	serverCert, err := tls.X509KeyPair(serverCertPEM, serverKeyPEM)
	if err != nil {
		t.Fatalf("parse server cert: %v", err)
	}
	clientCAs := x509.NewCertPool()
	if !clientCAs.AppendCertsFromPEM(caPEM) {
		t.Fatal("failed to parse CA cert")
	}

	// Emulate dockerd --tlsverify on 127.0.0.1 (a Pod IP not known at cert minting time).
	srv := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Api-Version", "1.47")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("OK"))
	}))
	srv.TLS = &tls.Config{
		Certificates: []tls.Certificate{serverCert},
		ClientAuth:   tls.RequireAndVerifyClientCert,
		ClientCAs:    clientCAs,
		MinVersion:   tls.VersionTLS12,
	}
	srv.StartTLS()
	defer srv.Close()
	addr := srv.Listener.Addr().String()

	// 1. Valid mTLS handshake with matching ServerName succeeds even when dialing by IP.
	conn, err := tls.Dial("tcp", addr, host.TLSConfig.Clone())
	if err != nil {
		t.Fatalf("valid mTLS handshake failed: %v", err)
	}
	_ = conn.Close()

	// 2. End-to-end through dockerhost.Host.Client() succeeds over mTLS.
	dhost := dockerhost.Host{
		Endpoint:  "tcp://" + addr,
		CertPath:  host.CertPath,
		TLSConfig: host.TLSConfig,
	}
	cli, err := dhost.Client()
	if err != nil {
		t.Fatalf("dockerhost Client(): %v", err)
	}
	defer cli.Close()
	if _, err := cli.Ping(context.Background(), mobyclient.PingOptions{}); err != nil {
		t.Fatalf("dockerhost Ping over mTLS failed: %v", err)
	}

	// 3. Handshake with NO client cert fails (mTLS enforced by server).
	noClient := host.TLSConfig.Clone()
	noClient.Certificates = nil
	if c, err := tls.Dial("tcp", addr, noClient); err == nil {
		// In TLS 1.3 the client certificate alert arrives on the first read.
		buf := make([]byte, 1)
		_, rerr := c.Read(buf)
		_ = c.Close()
		if rerr == nil {
			t.Fatal("handshake without client cert unexpectedly succeeded")
		}
	}

	// 4. Handshake with a client cert signed by a different CA fails.
	otherCA, err := newCA(time.Now().UTC())
	if err != nil {
		t.Fatal(err)
	}
	wrongClient := host.TLSConfig.Clone()
	wrongClient.Certificates = []tls.Certificate{otherCA.clientCert}
	if c, err := tls.Dial("tcp", addr, wrongClient); err == nil {
		buf := make([]byte, 1)
		_, rerr := c.Read(buf)
		_ = c.Close()
		if rerr == nil {
			t.Fatal("handshake with client cert from untrusted CA unexpectedly succeeded")
		}
	}

	// 5. Handshake with mismatched ServerName fails (prevents cross-session MITM).
	wrongName := host.TLSConfig.Clone()
	wrongName.ServerName = "kd-sandbox-other"
	if c, err := tls.Dial("tcp", addr, wrongName); err == nil {
		_ = c.Close()
		t.Fatal("handshake with mismatched ServerName unexpectedly succeeded")
	}
}

func TestPodManifestMountsTLSSecretAndSubdomain(t *testing.T) {
	cfg := valid()
	cfg.Subdomain = "kubedojo-sandbox"
	a, p := newAPI(t, cfg)
	logf, _ := logs()
	host, err := p.Acquire(context.Background(), "abc", logf)
	if err != nil {
		t.Fatal(err)
	}
	wantFQDN := "kd-sandbox-abc.kubedojo-sandbox.kubedojo.svc.cluster.local"
	if host.Endpoint != "tcp://"+wantFQDN+":2376" {
		t.Errorf("endpoint = %q, want tcp://%s:2376", host.Endpoint, wantFQDN)
	}
	if host.TLSConfig == nil || host.TLSConfig.ServerName != wantFQDN {
		t.Errorf("TLSConfig.ServerName = %q, want %q", host.TLSConfig.ServerName, wantFQDN)
	}
	// Client certs written for DOCKER_CERT_PATH with restrictive permissions.
	for _, f := range []string{"ca.pem", "cert.pem", "key.pem"} {
		st, err := os.Stat(filepath.Join(host.CertPath, f))
		if err != nil {
			t.Fatalf("missing client cert file %s: %v", f, err)
		}
		if mode := st.Mode().Perm(); mode != 0o600 {
			t.Errorf("%s mode = %o, want 600", f, mode)
		}
	}

	// Inspect rendered Pod manifest.
	raw, err := json.Marshal(a.created[0])
	if err != nil {
		t.Fatal(err)
	}
	var pod struct {
		Spec struct {
			Hostname   string `json:"hostname"`
			Subdomain  string `json:"subdomain"`
			Containers []struct {
				Ports []struct {
					ContainerPort int `json:"containerPort"`
				} `json:"ports"`
				VolumeMounts []struct {
					Name      string `json:"name"`
					MountPath string `json:"mountPath"`
					ReadOnly  bool   `json:"readOnly"`
				} `json:"volumeMounts"`
			} `json:"containers"`
			Volumes []struct {
				Name   string `json:"name"`
				Secret *struct {
					SecretName  string `json:"secretName"`
					DefaultMode int    `json:"defaultMode"`
				} `json:"secret"`
			} `json:"volumes"`
		} `json:"spec"`
	}
	if err := json.Unmarshal(raw, &pod); err != nil {
		t.Fatal(err)
	}
	if pod.Spec.Hostname != "kd-sandbox-abc" || pod.Spec.Subdomain != "kubedojo-sandbox" {
		t.Errorf("hostname=%q subdomain=%q", pod.Spec.Hostname, pod.Spec.Subdomain)
	}
	if len(pod.Spec.Containers[0].Ports) != 1 || pod.Spec.Containers[0].Ports[0].ContainerPort != 2376 {
		t.Errorf("container ports = %+v, want 2376", pod.Spec.Containers[0].Ports)
	}
	foundMount := false
	for _, m := range pod.Spec.Containers[0].VolumeMounts {
		if m.Name == "tls" && m.MountPath == "/certs" && m.ReadOnly {
			foundMount = true
		}
	}
	if !foundMount {
		t.Errorf("missing read-only /certs volume mount: %+v", pod.Spec.Containers[0].VolumeMounts)
	}
	foundVol := false
	for _, v := range pod.Spec.Volumes {
		if v.Name == "tls" && v.Secret != nil && v.Secret.SecretName == tlsSecretName("abc") && v.Secret.DefaultMode == 0o400 {
			foundVol = true
		}
	}
	if !foundVol {
		t.Errorf("missing tls secret volume with mode 0400: %+v", pod.Spec.Volumes)
	}
}

func TestReleaseAndReconcileCleanUpTLSSecrets(t *testing.T) {
	cfg := valid()
	cfg.Instance = "rel"
	a, p := newAPI(t, cfg)
	logf, _ := logs()
	for _, id := range []string{"released", "dangling"} {
		if _, err := p.Acquire(context.Background(), id, logf); err != nil {
			t.Fatal(err)
		}
	}
	if err := p.Release(context.Background(), "released"); err != nil {
		t.Fatal(err)
	}
	if _, ok := a.secrets[tlsSecretName("released")]; ok {
		t.Fatal("Release did not delete per-session TLS secret")
	}

	// Simulate an orphaned Secret whose Pod was already deleted.
	a.mu.Lock()
	delete(a.pods, podName("dangling"))
	a.secrets[tlsSecretName("dangling")]["metadata"].(map[string]any)["creationTimestamp"] =
		time.Now().Add(-10 * time.Minute).UTC().Format(time.RFC3339)
	a.mu.Unlock()

	if _, err := p.Reconcile(context.Background(), func(string) bool { return false }); err != nil {
		t.Fatal(err)
	}
	if _, ok := a.secrets[tlsSecretName("dangling")]; ok {
		t.Fatal("Reconcile did not remove orphaned TLS secret")
	}
	// The installation CA Secret must remain untouched.
	if _, ok := a.secrets[p.caSecretName()]; !ok {
		t.Fatal("Reconcile removed the installation CA secret")
	}
}

func TestCAReusedAcrossProviderRestarts(t *testing.T) {
	cfg := valid()
	cfg.Instance = "rel"
	a, p1 := newAPI(t, cfg)
	logf, _ := logs()
	if _, err := p1.Acquire(context.Background(), "surviving", logf); err != nil {
		t.Fatal(err)
	}
	// Simulate a server restart with a fresh Provider instance pointing at the same cluster.
	cfg2 := cfg
	cfg2.CertDir = t.TempDir()
	p2 := newProvider(cfg2, p1.api, p1.client, p1.token)
	if err := p2.InitTLS(context.Background()); err != nil {
		t.Fatal(err)
	}
	host2, ok, err := p2.Lookup(context.Background(), "surviving")
	if err != nil || !ok {
		t.Fatalf("Lookup after restart = (%v, %v)", ok, err)
	}
	// Verify p2's reloaded CA trusts the surviving Pod's server cert.
	sec := a.secrets[tlsSecretName("surviving")]
	serverCert, err := parseCertPEM(decodeSecretKey(t, sec, "server-cert.pem"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := serverCert.Verify(x509.VerifyOptions{
		DNSName: "kd-sandbox-surviving",
		Roots:   host2.TLSConfig.RootCAs,
	}); err != nil {
		t.Fatalf("restarted server CA failed to verify surviving sandbox cert: %v", err)
	}
	if !strings.HasSuffix(host2.Endpoint, ":2376") {
		t.Errorf("endpoint %q does not use port 2376", host2.Endpoint)
	}
}
