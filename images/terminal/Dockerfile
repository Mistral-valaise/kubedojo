# kubedojo terminal image: the `candidate@terminal` jump host the browser
# terminal attaches to. From here the candidate reaches every exam host via ssh.
FROM debian:trixie-slim

# Raise this whenever the image gets new contents; see images/node/Dockerfile.
LABEL dev.kubedojo.image-rev="1"

ARG TARGETARCH
ARG K8S_VERSION=v1.37.0
ARG KUBECTL_SHA256_amd64=6129359f4e1f3848a5572ccb0b26cf28b8ca08cef38c95a765b2f64a2c961a2f
ARG KUBECTL_SHA256_arm64=922df28df248cc00a9e025f947704f1d1482de64ece54cfe57e61f19eaf1eef3
ARG HELM_VERSION=v3.22.1
ARG HELM_SHA256_amd64=896cf63684a42a723d61c980369d6e588330927deb13676ca0d85006dd6da0ea
ARG HELM_SHA256_arm64=4c29e286b279d170fa048ddfc3e4e83dcd069ca9c52102766ba672d7149e694d
ARG KUSTOMIZE_VERSION=v5.8.3
ARG KUSTOMIZE_SHA256_amd64=cb9e31198d3f63b44848bd0afc4c8efc56e6cfef9c93a4a39a211940e6decd61
ARG KUSTOMIZE_SHA256_arm64=9867b76482cfc6d25b546abc1d2b5a32bd137505aba640649b4b378f64f6d68f
ARG YQ_VERSION=v4.54.3
ARG YQ_SHA256_amd64=129534601871538efe0ba4c5e62a34fb1d5f469bcb975c4fddeb467d82974973
ARG YQ_SHA256_arm64=89f69310b61b68d1245065a1241d1fc843f7a36cd6103ffd77ad987613bd1b67
ARG TRIVY_VERSION=0.76.2
ARG TRIVY_SHA256_amd64=bc0fc726e017b8927a62b2d3531d7a84ee01769daf5c99ed866dced54089fdbf
ARG TRIVY_SHA256_arm64=ab9d51f86e6a5fb936f605faff6b593ac51bc378fff4d3e8b9d58358b9c367c3

RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      bash bash-completion openssh-client sudo vim nano tmux less jq curl wget git \
      ca-certificates iproute2 iputils-ping dnsutils netcat-openbsd procps openssl \
      man-db tree \
 && rm -rf /var/lib/apt/lists/*

RUN set -eu \
 && curl -fsSLo /usr/local/bin/kubectl "https://dl.k8s.io/release/${K8S_VERSION}/bin/linux/${TARGETARCH}/kubectl" \
 && eval "sum=\$KUBECTL_SHA256_${TARGETARCH}" \
 && echo "${sum}  /usr/local/bin/kubectl" | sha256sum -c - \
 && curl -fsSLo /tmp/helm.tar.gz "https://get.helm.sh/helm-${HELM_VERSION}-linux-${TARGETARCH}.tar.gz" \
 && eval "sum=\$HELM_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/helm.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/helm.tar.gz -C /usr/local/bin --strip-components=1 "linux-${TARGETARCH}/helm" \
 && curl -fsSLo /tmp/kustomize.tar.gz "https://github.com/kubernetes-sigs/kustomize/releases/download/kustomize%2F${KUSTOMIZE_VERSION}/kustomize_${KUSTOMIZE_VERSION}_linux_${TARGETARCH}.tar.gz" \
 && eval "sum=\$KUSTOMIZE_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/kustomize.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/kustomize.tar.gz -C /usr/local/bin kustomize \
 && curl -fsSLo /usr/local/bin/yq "https://github.com/mikefarah/yq/releases/download/${YQ_VERSION}/yq_linux_${TARGETARCH}" \
 && eval "sum=\$YQ_SHA256_${TARGETARCH}" \
 && echo "${sum}  /usr/local/bin/yq" | sha256sum -c - \
 && TRIVY_ARCH=$([ "$TARGETARCH" = "arm64" ] && echo ARM64 || echo 64bit) \
 && curl -fsSLo /tmp/trivy.tar.gz "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_Linux-${TRIVY_ARCH}.tar.gz" \
 && eval "sum=\$TRIVY_SHA256_${TARGETARCH}" \
 && echo "${sum}  /tmp/trivy.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/trivy.tar.gz -C /usr/local/bin trivy \
 && rm -f /tmp/helm.tar.gz /tmp/kustomize.tar.gz /tmp/trivy.tar.gz \
 && chmod 0755 /usr/local/bin/kubectl /usr/local/bin/helm /usr/local/bin/kustomize /usr/local/bin/yq /usr/local/bin/trivy

RUN useradd -m -s /bin/bash candidate \
 && echo 'candidate ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/candidate \
 && chmod 0440 /etc/sudoers.d/candidate \
 && install -d -m 0700 -o candidate -g candidate /home/candidate/.ssh /home/candidate/.kube

COPY profile.sh /etc/profile.d/kubedojo.sh
COPY vimrc /home/candidate/.vimrc
COPY tmux.conf /home/candidate/.tmux.conf
RUN echo '. /etc/profile.d/kubedojo.sh' >> /etc/bash.bashrc \
 && chown candidate:candidate /home/candidate/.vimrc /home/candidate/.tmux.conf

USER candidate
WORKDIR /home/candidate
ENV TERM=xterm-256color LANG=C.UTF-8
CMD ["sleep", "infinity"]
