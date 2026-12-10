# kubedojo node image: a real kubeadm node (kindest/node) made exam-like:
# sshd, a `candidate` user with passwordless sudo, etcdctl and common tools.
ARG K8S_VERSION=v1.37.0
FROM kindest/node:${K8S_VERSION}

# Raise this whenever the image gets new contents: the tag only names the
# Kubernetes version, so `kubedojo doctor` rebuilds a local image by this number.
LABEL dev.kubedojo.image-rev="2"

ARG TARGETARCH
ARG ETCD_VERSION=v3.6.16
ARG ETCD_SHA256_amd64=c8c0d96d8292ef085deabbf735e9561d3d396768e4d606df005aa25964f21911
ARG ETCD_SHA256_arm64=ad756ff27ba21e3488cfb84d00f3f4ad8d9b60a93e20f5be5b230a4aab1dc053
ARG HELM_VERSION=v3.22.1
ARG HELM_SHA256_amd64=896cf63684a42a723d61c980369d6e588330927deb13676ca0d85006dd6da0ea
ARG HELM_SHA256_arm64=4c29e286b279d170fa048ddfc3e4e83dcd069ca9c52102766ba672d7149e694d
ARG KUSTOMIZE_VERSION=v5.8.3
ARG KUSTOMIZE_SHA256_amd64=cb9e31198d3f63b44848bd0afc4c8efc56e6cfef9c93a4a39a211940e6decd61
ARG KUSTOMIZE_SHA256_arm64=9867b76482cfc6d25b546abc1d2b5a32bd137505aba640649b4b378f64f6d68f
ARG TRIVY_VERSION=0.76.2
ARG TRIVY_SHA256_amd64=bc0fc726e017b8927a62b2d3531d7a84ee01769daf5c99ed866dced54089fdbf
ARG TRIVY_SHA256_arm64=ab9d51f86e6a5fb936f605faff6b593ac51bc378fff4d3e8b9d58358b9c367c3

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      openssh-server sudo vim less jq curl ca-certificates bash-completion \
      iproute2 iputils-ping dnsutils netcat-openbsd procps psmisc openssl \
      podman buildah \
 && rm -rf /var/lib/apt/lists/* \
 # podman ships a CNI network of its own. The node's container runtime reads
 # the first file in /etc/cni/net.d, so it would wire Pods to podman's bridge
 # until kindnet writes its configuration. Builds here use the host network.
 && rm -f /etc/cni/net.d/*podman*

RUN set -eu \
 && curl -fsSLo /tmp/etcd.tar.gz "https://github.com/etcd-io/etcd/releases/download/${ETCD_VERSION}/etcd-${ETCD_VERSION}-linux-${TARGETARCH}.tar.gz" \
 && eval "sum=\$ETCD_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/etcd.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/etcd.tar.gz -C /usr/local/bin --strip-components=1 \
      "etcd-${ETCD_VERSION}-linux-${TARGETARCH}/etcdctl" \
      "etcd-${ETCD_VERSION}-linux-${TARGETARCH}/etcdutl" \
 && rm -f /tmp/etcd.tar.gz

# Tools the candidate uses directly on the exam hosts.
RUN set -eu \
 && curl -fsSLo /tmp/helm.tar.gz "https://get.helm.sh/helm-${HELM_VERSION}-linux-${TARGETARCH}.tar.gz" \
 && eval "sum=\$HELM_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/helm.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/helm.tar.gz -C /usr/local/bin --strip-components=1 "linux-${TARGETARCH}/helm" \
 && curl -fsSLo /tmp/kustomize.tar.gz "https://github.com/kubernetes-sigs/kustomize/releases/download/kustomize%2F${KUSTOMIZE_VERSION}/kustomize_${KUSTOMIZE_VERSION}_linux_${TARGETARCH}.tar.gz" \
 && eval "sum=\$KUSTOMIZE_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/kustomize.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/kustomize.tar.gz -C /usr/local/bin kustomize \
 && TRIVY_ARCH=$([ "$TARGETARCH" = "arm64" ] && echo ARM64 || echo 64bit) \
 && curl -fsSLo /tmp/trivy.tar.gz "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_Linux-${TRIVY_ARCH}.tar.gz" \
 && eval "sum=\$TRIVY_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/trivy.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/trivy.tar.gz -C /usr/local/bin trivy \
 && rm -f /tmp/helm.tar.gz /tmp/kustomize.tar.gz /tmp/trivy.tar.gz

RUN useradd -m -s /bin/bash candidate \
 && echo 'candidate ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/candidate \
 && chmod 0440 /etc/sudoers.d/candidate \
 && install -d -m 0700 -o candidate -g candidate /home/candidate/.ssh \
 && install -d -m 0700 /root/.ssh \
 && systemctl enable ssh

COPY sshd_kubedojo.conf /etc/ssh/sshd_config.d/kubedojo.conf
COPY containers.conf /etc/containers/containers.conf
COPY profile.sh /etc/profile.d/kubedojo.sh
COPY kubedojo-node-init /usr/local/bin/kubedojo-node-init
RUN chmod 0755 /usr/local/bin/kubedojo-node-init \
 && echo '. /etc/profile.d/kubedojo.sh' >> /etc/bash.bashrc
