package k8shost

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/base64"
	"encoding/pem"
	"fmt"
	"math/big"
	"net"
	"os"
	"path/filepath"
	"time"
)

const (
	dockerTLSPort = "2376"
	// tlsMountPath is where the per-session TLS Secret is mounted inside the
	// sandbox Pod, matching images/sandbox-host/entrypoint.sh.
	tlsMountPath = "/certs"
	// tlsSecretMode is 0400 (owner read-only) for the mounted TLS Secret files.
	tlsSecretMode = 0o400
)

// caBundle holds the installation's sandbox mTLS Certificate Authority and the
// server's client certificate signed by it.
type caBundle struct {
	caCert     *x509.Certificate
	caKey      *ecdsa.PrivateKey
	caPEM      []byte
	caKeyPEM   []byte
	clientCert tls.Certificate
	clientPEM  []byte
	clientKey  []byte
	rootPool   *x509.CertPool
}

func randomSerial() (*big.Int, error) {
	limit := new(big.Int).Lsh(big.NewInt(1), 128)
	n, err := rand.Int(rand.Reader, limit)
	if err != nil {
		return nil, err
	}
	if n.Sign() == 0 {
		n.SetInt64(1)
	}
	return n, nil
}

func marshalPrivateKeyPEM(key *ecdsa.PrivateKey) ([]byte, error) {
	der, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		return nil, err
	}
	return pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der}), nil
}

func parseECPrivateKeyPEM(pemBytes []byte) (*ecdsa.PrivateKey, error) {
	blk, _ := pem.Decode(pemBytes)
	if blk == nil {
		return nil, fmt.Errorf("invalid private key PEM")
	}
	if k, err := x509.ParsePKCS8PrivateKey(blk.Bytes); err == nil {
		ec, ok := k.(*ecdsa.PrivateKey)
		if !ok {
			return nil, fmt.Errorf("unexpected private key type %T", k)
		}
		return ec, nil
	}
	return x509.ParseECPrivateKey(blk.Bytes)
}

func parseCertPEM(pemBytes []byte) (*x509.Certificate, error) {
	blk, _ := pem.Decode(pemBytes)
	if blk == nil {
		return nil, fmt.Errorf("invalid certificate PEM")
	}
	return x509.ParseCertificate(blk.Bytes)
}

// newCA generates a fresh self-signed ECDSA P-256 CA and a matching mTLS
// client certificate for the kubedojo server.
func newCA(now time.Time) (*caBundle, error) {
	caKey, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate sandbox CA key: %w", err)
	}
	serial, err := randomSerial()
	if err != nil {
		return nil, fmt.Errorf("generate sandbox CA serial: %w", err)
	}
	caTmpl := &x509.Certificate{
		SerialNumber:          serial,
		Subject:               pkix.Name{CommonName: "kubedojo-sandbox-ca"},
		NotBefore:             now.Add(-5 * time.Minute),
		NotAfter:              now.Add(365 * 24 * time.Hour),
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign,
		BasicConstraintsValid: true,
		IsCA:                  true,
		MaxPathLenZero:        true,
	}
	caDER, err := x509.CreateCertificate(rand.Reader, caTmpl, caTmpl, &caKey.PublicKey, caKey)
	if err != nil {
		return nil, fmt.Errorf("sign sandbox CA cert: %w", err)
	}
	caPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: caDER})
	caKeyPEM, err := marshalPrivateKeyPEM(caKey)
	if err != nil {
		return nil, fmt.Errorf("marshal sandbox CA key: %w", err)
	}
	caCert, err := x509.ParseCertificate(caDER)
	if err != nil {
		return nil, err
	}

	clientKey, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate sandbox client key: %w", err)
	}
	cSerial, err := randomSerial()
	if err != nil {
		return nil, fmt.Errorf("generate sandbox client serial: %w", err)
	}
	clientTmpl := &x509.Certificate{
		SerialNumber: cSerial,
		Subject:      pkix.Name{CommonName: "kubedojo-server"},
		NotBefore:    now.Add(-5 * time.Minute),
		NotAfter:     now.Add(365 * 24 * time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageClientAuth},
	}
	clientDER, err := x509.CreateCertificate(rand.Reader, clientTmpl, caCert, &clientKey.PublicKey, caKey)
	if err != nil {
		return nil, fmt.Errorf("sign sandbox client cert: %w", err)
	}
	clientPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: clientDER})
	clientKeyPEM, err := marshalPrivateKeyPEM(clientKey)
	if err != nil {
		return nil, fmt.Errorf("marshal sandbox client key: %w", err)
	}
	return loadCA(caPEM, caKeyPEM, clientPEM, clientKeyPEM)
}

// loadCA reconstructs a caBundle from PEM-encoded CA and client key material.
func loadCA(caPEM, caKeyPEM, clientPEM, clientKeyPEM []byte) (*caBundle, error) {
	caCert, err := parseCertPEM(caPEM)
	if err != nil {
		return nil, fmt.Errorf("parse sandbox CA cert: %w", err)
	}
	caKey, err := parseECPrivateKeyPEM(caKeyPEM)
	if err != nil {
		return nil, fmt.Errorf("parse sandbox CA key: %w", err)
	}
	clientCert, err := tls.X509KeyPair(clientPEM, clientKeyPEM)
	if err != nil {
		return nil, fmt.Errorf("parse sandbox client keypair: %w", err)
	}
	pool := x509.NewCertPool()
	if !pool.AppendCertsFromPEM(caPEM) {
		return nil, fmt.Errorf("append sandbox CA to cert pool")
	}
	return &caBundle{
		caCert:     caCert,
		caKey:      caKey,
		caPEM:      caPEM,
		caKeyPEM:   caKeyPEM,
		clientCert: clientCert,
		clientPEM:  clientPEM,
		clientKey:  clientKeyPEM,
		rootPool:   pool,
	}, nil
}

// issueServerCert mints an ephemeral per-Pod server certificate signed by this CA.
// The certificate binds the Pod's identity via SAN DNS names so the server can
// verify the exact session Pod without knowing its dynamic IP ahead of time.
func (b *caBundle) issueServerCert(name, subdomain, namespace string, now time.Time) (certPEM, keyPEM []byte, err error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, nil, fmt.Errorf("generate sandbox server key: %w", err)
	}
	serial, err := randomSerial()
	if err != nil {
		return nil, nil, fmt.Errorf("generate sandbox server serial: %w", err)
	}
	dnsNames := []string{name, "localhost"}
	if namespace != "" {
		dnsNames = append(dnsNames, name+"."+namespace+".svc")
	}
	if subdomain != "" {
		dnsNames = append(dnsNames, name+"."+subdomain)
		if namespace != "" {
			dnsNames = append(dnsNames,
				name+"."+subdomain+"."+namespace+".svc",
				name+"."+subdomain+"."+namespace+".svc.cluster.local",
			)
		}
	}
	tmpl := &x509.Certificate{
		SerialNumber: serial,
		Subject:      pkix.Name{CommonName: name},
		NotBefore:    now.Add(-5 * time.Minute),
		NotAfter:     now.Add(7 * 24 * time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		DNSNames:     dnsNames,
		IPAddresses:  []net.IP{net.IPv4(127, 0, 0, 1), net.IPv6loopback},
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, b.caCert, &key.PublicKey, b.caKey)
	if err != nil {
		return nil, nil, fmt.Errorf("sign sandbox server cert: %w", err)
	}
	certPEM = pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})
	keyPEM, err = marshalPrivateKeyPEM(key)
	if err != nil {
		return nil, nil, fmt.Errorf("marshal sandbox server key: %w", err)
	}
	return certPEM, keyPEM, nil
}

// clientTLSConfig returns an mTLS tls.Config pinned to this CA and client cert,
// verifying the sandbox Pod's certificate against serverName.
func (b *caBundle) clientTLSConfig(serverName string) *tls.Config {
	return &tls.Config{
		RootCAs:      b.rootPool,
		Certificates: []tls.Certificate{b.clientCert},
		ServerName:   serverName,
		MinVersion:   tls.VersionTLS12,
	}
}

// writeClientDir writes ca.pem, cert.pem and key.pem (for DOCKER_CERT_PATH)
// into dir with restrictive permissions (0700 dir, 0600 files).
func (b *caBundle) writeClientDir(dir string) error {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return fmt.Errorf("create docker client cert dir: %w", err)
	}
	files := map[string][]byte{
		"ca.pem":   b.caPEM,
		"cert.pem": b.clientPEM,
		"key.pem":  b.clientKey,
	}
	for name, data := range files {
		if err := os.WriteFile(filepath.Join(dir, name), data, 0o600); err != nil {
			return fmt.Errorf("write %s: %w", name, err)
		}
	}
	return nil
}

func tlsSecretName(sessionID string) string { return podName(sessionID) + "-tls" }

func (p *Provider) caSecretName() string {
	if p.cfg.Instance != "" {
		return "kd-sandbox-ca-" + p.cfg.Instance
	}
	return "kd-sandbox-ca"
}

func (p *Provider) tlsSecretSelector() string {
	sel := "app.kubernetes.io/name=kubedojo,app.kubernetes.io/component=sandbox-tls,app.kubernetes.io/managed-by=kubedojo"
	if p.cfg.Instance != "" {
		sel += ",app.kubernetes.io/instance=" + p.cfg.Instance
	}
	return sel
}

func (p *Provider) caSecretManifest(b *caBundle) map[string]any {
	labels := map[string]string{
		"app.kubernetes.io/name":       "kubedojo",
		"app.kubernetes.io/component":  "sandbox-ca",
		"app.kubernetes.io/managed-by": "kubedojo",
	}
	if p.cfg.Instance != "" {
		labels["app.kubernetes.io/instance"] = p.cfg.Instance
	}
	meta := map[string]any{"name": p.caSecretName(), "labels": labels}
	if p.ownerUID != "" {
		meta["ownerReferences"] = []any{map[string]any{
			"apiVersion": "apps/v1", "kind": "Deployment", "name": p.cfg.OwnerDeployment, "uid": p.ownerUID,
		}}
	}
	return map[string]any{
		"apiVersion": "v1",
		"kind":       "Secret",
		"type":       "Opaque",
		"metadata":   meta,
		"data": map[string]string{
			"ca.pem":     base64.StdEncoding.EncodeToString(b.caPEM),
			"ca-key.pem": base64.StdEncoding.EncodeToString(b.caKeyPEM),
			"cert.pem":   base64.StdEncoding.EncodeToString(b.clientPEM),
			"key.pem":    base64.StdEncoding.EncodeToString(b.clientKey),
		},
	}
}

func (p *Provider) podSecretManifest(sessionID string, caPEM, serverCertPEM, serverKeyPEM []byte) map[string]any {
	labels := map[string]string{
		"app.kubernetes.io/name":       "kubedojo",
		"app.kubernetes.io/component":  "sandbox-tls",
		"app.kubernetes.io/managed-by": "kubedojo",
		sessionLabel:                   sessionID,
	}
	if p.cfg.Instance != "" {
		labels["app.kubernetes.io/instance"] = p.cfg.Instance
	}
	meta := map[string]any{"name": tlsSecretName(sessionID), "labels": labels}
	if p.ownerUID != "" {
		meta["ownerReferences"] = []any{map[string]any{
			"apiVersion": "apps/v1", "kind": "Deployment", "name": p.cfg.OwnerDeployment, "uid": p.ownerUID,
		}}
	}
	// Never place ca-key.pem in a sandbox Pod's Secret: only the public CA cert
	// (to verify client certs) and this Pod's own server cert/key.
	return map[string]any{
		"apiVersion": "v1",
		"kind":       "Secret",
		"type":       "Opaque",
		"metadata":   meta,
		"data": map[string]string{
			"ca.pem":          base64.StdEncoding.EncodeToString(caPEM),
			"server-cert.pem": base64.StdEncoding.EncodeToString(serverCertPEM),
			"server-key.pem":  base64.StdEncoding.EncodeToString(serverKeyPEM),
		},
	}
}
