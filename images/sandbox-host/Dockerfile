# Sandbox host for hosted mode: one Docker-in-Docker daemon per session, with
# the kubedojo node, terminal and linux images preloaded so sessions start
# without pulling gigabytes from a registry.
#
# Build with `make sandbox-host` (it exports the three images next to this file).
# Pinned by digest: the entrypoint relies on how this image starts dockerd.
FROM docker:29.10.1-dind@sha256:788c403e819858c41171119a6fa32ac79431d3ea5b50596a9712a5a7db5a1679
COPY node.tar terminal.tar linux.tar /images/
COPY entrypoint.sh /usr/local/bin/kubedojo-sandbox-host
RUN chmod 0755 /usr/local/bin/kubedojo-sandbox-host
# The daemon requires mutual TLS on TCP 2376 with certificates mounted at
# /certs (ca.pem, server-cert.pem, server-key.pem) by kubedojo's k8shost
# provider, and is additionally fenced by a NetworkPolicy; see the Helm chart.
ENV KUBEDOJO_TLS_CERTDIR="/certs"
EXPOSE 2376
ENTRYPOINT ["kubedojo-sandbox-host"]
