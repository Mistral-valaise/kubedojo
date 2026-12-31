# Sandbox host for hosted mode: one Docker-in-Docker daemon per session, with
# the kubedojo node, terminal and linux images preloaded so sessions start
# without pulling gigabytes from a registry.
#
# Build with `make sandbox-host` (it exports the three images next to this file).
# Pinned by digest: the entrypoint relies on how this image starts dockerd.
FROM docker:29.10.2-dind@sha256:2e5afaf0dca61bfd7da2939d4d446772b9fdcd2f9da0d18a4613d4a454dfb30c
COPY node.tar terminal.tar linux.tar /images/
COPY entrypoint.sh /usr/local/bin/kubedojo-sandbox-host
RUN chmod 0755 /usr/local/bin/kubedojo-sandbox-host
# The daemon requires mutual TLS on TCP 2376 with certificates mounted at
# /certs (ca.pem, server-cert.pem, server-key.pem) by kubedojo's k8shost
# provider, and is additionally fenced by a NetworkPolicy; see the Helm chart.
ENV KUBEDOJO_TLS_CERTDIR="/certs"
EXPOSE 2376
ENTRYPOINT ["kubedojo-sandbox-host"]
